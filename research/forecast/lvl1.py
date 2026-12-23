# Darajaga yetish ehtimoli: P(up ≥ x) = G(x/σ), G — oʻqitish oynasidagi standartlangan harakat taqsimoti (yuqori+past birga). Sinov 2022–2026.
import numpy as np,pickle
from base import *
T,O,H,L,C=load('m15');n=len(T);D=pickle.load(open('out/feat.pkl','rb'));sday=D['sday'];R=pickle.load(open('out/vol2.pkl','rb'));V=pickle.load(open('out/vol3.pkl','rb'))
mo=np.array([(lambda d:d.year*12+d.month-1)(dt.datetime.fromtimestamp(int(x),dt.timezone.utc)) for x in T]);yr=mo//12
chg=np.r_[True,sday[1:]!=sday[:-1]];st=np.flatnonzero(chg);en=np.r_[st[1:],n];dh=np.empty(n);dl=np.empty(n);ph=np.full(n,np.nan);pl=np.full(n,np.nan);PH=PL=np.nan
for a,b in zip(st,en):
    dh[a:b]=np.maximum.accumulate(H[a:b]);dl[a:b]=np.minimum.accumulate(L[a:b]);ph[a:b]=PH;pl[a:b]=PL
    if b-a>20: PH=H[a:b].max();PL=L[a:b].min()
lc=np.log(C);W=20000
for nm in ('1h','4h','24h'):
    r=R[nm];I=r['I'];sg=V[nm]['sg'];ALL=[]
    for m in range(2022*12,2026*12+12):
        ix=np.flatnonzero(mo==m)
        if not len(ix): continue
        b=ix[0];A=(I>=b-W)&(r['J']<=b)&~np.isnan(sg);B=np.flatnonzero((mo[I]==m)&~np.isnan(sg))
        if A.sum()<3000: continue
        z=np.sort(np.r_[r['up'][A]/sg[A],r['dn'][A]/sg[A]]);G=lambda x:1-np.searchsorted(z,x,'left')/len(z)
        i=I[B];s=sg[B];c=C[i]
        for nmL,lev,up in (('bugungi High',dh[i],1),('bugungi Low',dl[i],0),('kechagi High',ph[i],1),('kechagi Low',pl[i],0),('$10 yuqori',np.ceil(c/10+1e-9)*10,1),('$10 past',np.floor(c/10-1e-9)*10,0),('$50 yuqori',np.ceil(c/50+1e-9)*50,1),('$50 past',np.floor(c/50-1e-9)*50,0)):
            x=(np.log(lev)-lc[i])*(1 if up else -1);k=(x>0)&np.isfinite(x);p=G(x[k]/s[k]);y=((r['up'] if up else r['dn'])[B][k]>=x[k]).astype(int);ALL.append(np.c_[p,y,np.full(k.sum(),['bugungi High','bugungi Low','kechagi High','kechagi Low','$10 yuqori','$10 past','$50 yuqori','$50 past'].index(nmL)),yr[i][k]])
    Z=np.concatenate(ALL);p,y=Z[:,0],Z[:,1]
    print(f'\n{nm}: {len(Z)} ta daraja-prognoz. Brier skill {1-np.mean((p-y)**2)/np.var(y):.3f}')
    print('  kalibrlash:',' '.join(f'{int(a*100)}–{int(a*100+10)}%:{y[(p>=a)&(p<a+.1)].mean()*100:.0f}' for a in np.arange(0,1,.1)))
    s=(p>=.8)|(p<=.2);print(f'  ishonchli chaqiriq (≥80% yoki ≤20%): ulushi {s.mean()*100:.0f}%, toʻgʻri {np.where(p[s]>.5,y[s],1-y[s]).mean()*100:.1f}%; 90/10: ulushi {((p>=.9)|(p<=.1)).mean()*100:.0f}%, toʻgʻri {np.where(p[(p>=.9)|(p<=.1)]>.5,y[(p>=.9)|(p<=.1)],1-y[(p>=.9)|(p<=.1)]).mean()*100:.1f}%; hammasi (50% dan) {((p>.5)==y).mean()*100:.1f}%')
    for k,nmL in enumerate(['bugungi High','bugungi Low','kechagi High','kechagi Low','$10 yuqori','$10 past','$50 yuqori','$50 past']):
        q=Z[:,2]==k;print(f'   {nmL:13s} n{q.sum():7d} oʻrtacha P {p[q].mean()*100:.1f} real {y[q].mean()*100:.1f} | 30–70% ichida P {p[q&(p>.3)&(p<.7)].mean()*100:.1f} real {y[q&(p>.3)&(p<.7)].mean()*100:.1f}')
