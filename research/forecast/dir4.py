import numpy as np,json
from sklearn.linear_model import LogisticRegression
from base import *
Z=np.fromfile('out/dirx.bin').reshape(-1,8);I0=Z[:,0].astype(int);X0=np.clip(Z[:,1:],-4,4);T,O,H,L,C=load('m15');n=len(T);lc=np.log(C);yr=np.array([dt.datetime.fromtimestamp(int(x),dt.timezone.utc).year for x in T]);qk=np.array([(lambda d:d.year*4+(d.month-1)//3)(dt.datetime.fromtimestamp(int(x),dt.timezone.utc)) for x in T]);te=T+900
W={};R={}
for hn,h,need in (('15m',900,1),('1',3600,4),('4',14400,14),('24',86400,80)):
    j=np.searchsorted(T,te[I0]+h,'left');ok=(j-I0-1>=need)&(te[I0]+h<=T[-1]+900);I=I0[ok];X=X0[ok];r=lc[j[ok]-1]-lc[I];y=(r>0).astype(int);nz=r!=0;mu=X.mean(0);sd=X.std(0)+1e-9;Xs=(X-mu)/sd;p=np.full(len(I),np.nan)
    for q in sorted(set(qk[I])):
        if q<2022*4: continue
        a=(qk[I]<q)&(te[I]+h<T[np.flatnonzero(qk==q)[0]])&nz;b=qk[I]==q;p[b]=LogisticRegression(C=1,max_iter=300,fit_intercept=False).fit(Xs[a],y[a]).predict_proba(Xs[b])[:,1]
    v=~np.isnan(p)&nz&(te[I]%3600==0 if hn!='15m' else True);ac=((p>.5)==y);c=np.abs(p-.5);o=[]
    for k in (1,.5,.2,.1): t=np.quantile(c[v],1-k);o.append(f'{int(k*100)}%:{ac[v&(c>=t)].mean()*100:.1f}')
    print(hn,'n',v.sum(),' '.join(o),'yillar',' '.join(f'{Y%100}:{ac[v&(yr[I]==Y)].mean()*100:.1f}' for Y in range(2022,2027)),'| p 10/90 kvantil %.3f %.3f'%tuple(np.quantile(p[v],(.1,.9))))
    m=LogisticRegression(C=1,max_iter=300,fit_intercept=False).fit(Xs[nz],y[nz]);w=m.coef_[0]/sd;b0=-(w*mu).sum();W[hn]=[round(float(b0),5)]+[round(float(x),5) for x in w];R[hn]=dict(n=int(v.sum()),acc=float(ac[v].mean()))
    # foiz boʻyicha kalibrlash
    print('   kalibrlash:',' '.join(f'{a:.2f}-{a+.02:.2f}:{y[v&(p>=a)&(p<a+.02)].mean()*100:.1f}(n{(v&(p>=a)&(p<a+.02)).sum()})' for a in np.arange(.42,.58,.02)))
print(json.dumps(W))
