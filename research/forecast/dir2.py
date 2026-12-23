import numpy as np,pickle
from sklearn.linear_model import LogisticRegression
from base import *
D=pickle.load(open('out/feat.pkl','rb'));T,C,X,names=D['T'],D['C'],D['X'],D['names'];n=len(T);X=np.nan_to_num(X,nan=0,posinf=5,neginf=-5);lc=np.log(C)
use=[i for i,k in enumerate(names) if k not in('slot','dow')];Xs=np.clip((X-X[:60000].mean(0))/(X[:60000].std(0)+1e-9),-5,5)[:,use];nm=[names[i] for i in use]
yr=np.array([dt.datetime.fromtimestamp(int(x),dt.timezone.utc).year for x in T]);te=T+900;hr=D['slot']//4
for hn,h,need in (('15m',900,1),('1h',3600,4),('4h',14400,14)):
    j=np.searchsorted(T,te+h,'left');i=np.arange(n);ok=(j-i-1>=need)&(i>6000)&(te+h<=T[-1]+900);I=i[ok];r=lc[j[ok]-1]-lc[I];y=(r>0).astype(int)
    B=[]
    for a,b in ((2020,2021),(2022,2023),(2024,2026)):
        m=(yr[I]>=a)&(yr[I]<=b);B.append(LogisticRegression(C=.002,max_iter=300).fit(Xs[I][m],y[m]).coef_[0])
    B=np.array(B);s=np.abs(B.mean(0))/(B.std(0)+.004);o=np.argsort(-np.abs(B.mean(0))*(np.sign(B).sum(0).__abs__()==3))[:12]
    print(hn,'barqaror belgilar:',' '.join(f'{nm[k]}({B[0,k]:+.3f},{B[1,k]:+.3f},{B[2,k]:+.3f})' for k in o))
    # soat boʻyicha drift (NY): yillar kesimida
    o=[]
    for g in range(24):
        m=(hr[I]==g)
        if m.sum()<500: continue
        v=[(y[m&(yr[I]>=a)&(yr[I]<=b)]).mean()*100 for a,b in ((2020,2021),(2022,2023),(2024,2026))];o.append((g,v))
    print('   soat (NY) oʻsish %:',' '.join(f"{g}:{v[0]:.0f}/{v[1]:.0f}/{v[2]:.0f}" for g,v in o))
