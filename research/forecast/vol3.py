# Sirpanuvchi moslash: har oy oldingi 40 000 M15 shamda (≈20 oy) oʻqitish, keyingi oyda sinash (2022–2026). Kalibrlash: standartlangan qiymat kvantillari.
import numpy as np,pickle,sys
from base import *
T,O,H,L,C=load('m15');n=len(T);slot,day,dow=nyparts(T)
pc=np.r_[O[0],C[:-1]];gap=np.r_[0,np.diff(T)]>3600;pc=np.where(gap,O,pc);tr=np.maximum(np.log(np.maximum(H,pc)/np.minimum(L,pc)),2e-5)
W=int(sys.argv[1]) if len(sys.argv)>1 else 40000
mo=np.array([(lambda d:d.year*12+d.month-1)(dt.datetime.fromtimestamp(int(x),dt.timezone.utc)) for x in T])
R=pickle.load(open('out/vol2.pkl','rb'));lt=np.log(tr)
def fitS(a,b):
    lv=ema(tr[a:b],920);rel=(tr[a:b]/np.r_[lv[0],lv[:-1]])**2;s=np.zeros(96);sl=slot[a:b]
    for k in range(96):
        m=sl==k;s[k]=np.sqrt(rel[m].mean()) if m.sum()>20 else np.nan
    return np.where(np.isnan(s),np.nanmin(s),s)
P=(.5,.8,.9);out={}
for nm in ('15m','1h','4h','24h'):
    r=R[nm];I,J=r['I'],r['J'];rv=np.r_[0,np.cumsum(tr**2)];rv=.5*np.log(rv[J]-rv[I+1]);sg=np.full(len(I),np.nan);Q=np.full((len(I),6),np.nan);out[nm]=dict(I=I,sg=sg,Q=Q)
for m in range(2022*12,2026*12+12):
    ix=np.flatnonzero(mo==m)
    if not len(ix): continue
    b=ix[0];a=max(0,b-W);S=fitS(a,b);e=min(n,ix[-1]+1);d2=(tr[a:e]/S[slot[a:e]])**2;F=[.5*np.log(ema(d2,h)) for h in (4,23,92,460,2000)];cs=np.r_[0,np.cumsum(S[slot[a:min(n,e+200)]]**2)]
    for nm in out:
        r=R[nm];I,J=r['I'],r['J'];rv=np.r_[0,np.cumsum(tr**2)];y=.5*np.log(rv[J]-rv[I+1])
        A=(I>=a+3000)&(J<=b);B=mo[I]==m
        if nm=='24h': pass
        X=lambda s:np.c_[np.ones(s.sum()),.5*np.log(np.maximum(cs[np.minimum(J[s]-a,len(cs)-1)]-cs[I[s]+1-a],1e-9)),*[f[I[s]-a] for f in F]]
        XA=X(A);co=np.linalg.lstsq(XA,y[A],rcond=None)[0];sA=np.exp(XA@co);sB=np.exp(X(B)@co);o=out[nm];o['sg'][B]=sB
        z1=np.abs(r['rc'][A])/sA;z2=np.maximum(r['up'][A],r['dn'][A])/sA
        o['Q'][B]=np.r_[np.quantile(z1,P),np.quantile(z2,P)]
yr=mo//12
for nm in out:
    r=R[nm];o=out[nm];I=r['I'];v=~np.isnan(o['sg']);z1=np.abs(r['rc'])/o['sg'];z2=np.maximum(r['up'],r['dn'])/o['sg']
    print(f'{nm} (n {v.sum()}) | yopilish:',' '.join(f"{int(p*100)}→{(z1[v]<=o['Q'][v,k]).mean()*100:.1f}" for k,p in enumerate(P)),'| High/Low:',' '.join(f"{int(p*100)}→{(z2[v]<=o['Q'][v,3+k]).mean()*100:.1f}" for k,p in enumerate(P)),'| 80% yopilish yillar:',' '.join(f"{Y%100}:{(z1[v&(yr[I]==Y)]<=o['Q'][v&(yr[I]==Y),1]).mean()*100:.0f}" for Y in range(2022,2027)))
pickle.dump(out,open('out/vol3.pkl','wb'))
