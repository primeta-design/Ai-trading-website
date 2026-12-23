import numpy as np,pickle
from sklearn.linear_model import LogisticRegression
from base import *
D=pickle.load(open('out/feat.pkl','rb'));T,C,X,names=D['T'],D['C'],D['X'],D['names'];n=len(T);X=np.nan_to_num(X,nan=0,posinf=5,neginf=-5);lc=np.log(C)
yr=np.array([dt.datetime.fromtimestamp(int(x),dt.timezone.utc).year for x in T]);qk=np.array([(lambda d:d.year*4+(d.month-1)//3)(dt.datetime.fromtimestamp(int(x),dt.timezone.utc)) for x in T]);te=T+900
SETS={'A: clv,pos92,pos460,r92':['clv','pos92','pos460','r92'],'B: +e50,clv_1,r460,wopen':['clv','pos92','pos460','r92','e50','clv_1','r460','wopen'],'C: +body,rsi4,pos1840,rnd10':['clv','pos92','pos460','r92','e50','clv_1','r460','wopen','body','rsi4','pos1840','rnd10'],'D: td':['clv','pos92','pos460','r92','td_h1','td_h4','td_d1']}
P={}
for hn,h,need in (('15m',900,1),('1h',3600,4),('4h',14400,14),('24h',86400,84)):
    j=np.searchsorted(T,te+h,'left');i=np.arange(n);ok=(j-i-1>=need)&(i>6000)&(te+h<=T[-1]+900);I=i[ok];r=lc[j[ok]-1]-lc[I];y=(r>0).astype(int);nz=r!=0
    for sn,fs in SETS.items():
        ix=[names.index(f) for f in fs];Z=X[:,ix];Z=np.clip((Z-Z[:60000].mean(0))/(Z[:60000].std(0)+1e-9),-4,4);p=np.full(len(I),np.nan)
        for q in sorted(set(qk[I])):
            if q<2022*4: continue
            a=(qk[I]<q)&(te[I]+h<T[np.flatnonzero(qk==q)[0]])&nz;b=qk[I]==q
            m=LogisticRegression(C=1,max_iter=300,fit_intercept=False).fit(Z[I][a],y[a]);p[b]=m.predict_proba(Z[I][b])[:,1]
        v=~np.isnan(p)&nz;ac=((p>.5)==y);c=np.abs(p-.5);o=[]
        for k in (1,.5,.2,.1):
            t=np.quantile(c[v],1-k);o.append(f'{int(k*100)}%:{ac[v&(c>=t)].mean()*100:.1f}')
        print(f'{hn} {sn:30s}',' '.join(o),'| yillar',' '.join(f'{Y%100}:{ac[v&(yr[I]==Y)].mean()*100:.1f}' for Y in range(2022,2027)),'| p kengligi %.3f'%np.quantile(c[v],.9));P[hn,sn]=(I,p,r)
pickle.dump(P,open('out/dir3.pkl','wb'))
