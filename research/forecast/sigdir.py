import json,numpy as np,pickle,collections
from base import *
J=json.load(open('/home/claude/research51/ws/trend_025.json'));T,O,H,L,C=load('m15');slot,day,dow=nyparts(T)
D5,o5,h5,l5,c5=load('m5')
V=pickle.load(open('out/vol3.pkl','rb'));DR=pickle.load(open('out/dir1.pkl','rb'));r0=J[0];print({k:r0[k] for k in ('t','created','opened','e','sl0','t1','dir','st','ses') if k in r0},{k:r0.get(k) for k in ('R','res','xt','exit')})
t=np.array([x['created']/1000 if x['created']>1e12 else x['created'] for x in J]);d=np.array([1 if x['dir']=='buy' else -1 for x in J]);e=np.array([x['e'] for x in J]);sl=np.array([abs(x['e']-x['sl0']) for x in J]);RR=np.array([x.get('R') if x.get('R') is not None else np.nan for x in J])
print('n',len(J),'R',np.nanmean(RR).round(3),'davr',dt.datetime.fromtimestamp(t[0],dt.timezone.utc),dt.datetime.fromtimestamp(t[-1],dt.timezone.utc))
yr=np.array([dt.datetime.fromtimestamp(x,dt.timezone.utc).year for x in t])
allT=np.r_[D5+300,T+900];allC=np.r_[c5,C];s=np.argsort(allT,kind='stable');aT=allT[s];aC=allC[s]
for nm,h in (('15m',900),('1s',3600),('2s',7200),('4s',14400)):
    k=np.searchsorted(aT,t+h,'right')-1;px=aC[k];fresh=(t+h-aT[k])<1800;mv=(px-e)*d;print(nm,'yoʻnalish toʻgʻri %.1f%% (n %d) | oʻrtacha %+.1f pips'%((mv[fresh]>0).mean()*100,fresh.sum(),mv[fresh].mean()*10),'| yillar',' '.join(f'{Y}:{(mv[fresh&(yr==Y)]>0).mean()*100:.1f}' for Y in (2024,2025,2026)))
# filtrlar: model ehtimoli, kutilgan 4s harakat / SL, soat
i15=np.searchsorted(T+900,t,'right')-1
def at(I,x): 
    m=np.full(len(T),np.nan);m[I]=x;return m[i15]
s4=at(V['4h']['I'],V['4h']['sg'])*C[i15];rat=s4/sl
p1=at(DR['1h']['I'],(DR['1h']['PL']+DR['1h']['PG'])/2);p4=at(DR['4h']['I'],(DR['4h']['PL']+DR['4h']['PG'])/2)
def tab(nm,x,q=4,W=None):
    ok=np.isfinite(x)&np.isfinite(RR);ed=np.quantile(x[ok],np.linspace(0,1,q+1));o=[]
    for a,b in zip(ed[:-1],ed[1:]):
        m=ok&(x>=a)&(x<=b);A=m&(yr<2026);B=m&(yr==2026);o.append(f'[{a:.2f},{b:.2f}] n{m.sum()} {RR[m].mean():+.3f} (24–25 {RR[A].mean():+.3f} | 26 {RR[B].mean():+.3f})')
    print(nm,' · '.join(o))
tab('σ4s/SL',rat);tab('P(1s) tomonda',np.where(d>0,p1,1-p1));tab('P(4s) tomonda',np.where(d>0,p4,1-p4))
hr=slot[np.minimum(i15+1,len(T)-1)]//4
for a,b,n_ in ((18,24,'18–24 NY (Osiyo)'),(0,3,'0–3'),(3,8,'3–8 (London)'),(8,12,'8–12 (NY)'),(12,17,'12–17')):
    m=(hr>=a)&(hr<b)&np.isfinite(RR);print(f'{n_:18s} n{m.sum():4d} R {RR[m].mean():+.3f} (24–25 {RR[m&(yr<2026)].mean():+.3f} | 26 {RR[m&(yr==2026)].mean():+.3f})')
