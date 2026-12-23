# Yoʻnalish prognozi: walk-forward (har chorak qayta oʻqitish), 1s/4s/24s. Aniqlik koʻrilmagan chorakda.
import numpy as np,pickle,lightgbm as lgb,time,sys
from sklearn.linear_model import LogisticRegression
from base import *
D=pickle.load(open('out/feat.pkl','rb'));T,C,X,names=D['T'],D['C'],D['X'],D['names'];n=len(T);X=np.nan_to_num(X,nan=0,posinf=5,neginf=-5);lc=np.log(C)
Xs=np.clip((X-np.mean(X[:60000],0))/(np.std(X[:60000],0)+1e-9),-5,5)
ym=np.array([dt.datetime.fromtimestamp(int(x),dt.timezone.utc) for x in T]);qk=np.array([y.year*4+(y.month-1)//3 for y in ym]);yr=np.array([y.year for y in ym])
te=T+900;res={}
for nm,h in (('1h',3600),('4h',14400),('24h',86400)):
    j=np.searchsorted(T,te+h,'left');i=np.arange(n);need={'1h':4,'4h':14,'24h':84}[nm];ok=(j-i-1>=need)&(i>6000)&(te+h<=T[-1]+900);I=i[ok];r=lc[j[ok]-1]-lc[I];y=(r>0).astype(int)
    PL=np.full(len(I),np.nan);PG=np.full(len(I),np.nan);t0=time.time()
    for q in sorted(set(qk[I])):
        if q<2022*4: continue
        a=(qk[I]<q)&(te[I]+h<T[np.flatnonzero(qk==q)[0]]);b=qk[I]==q
        if b.sum()<50: continue
        w=np.minimum(np.abs(r[a])/np.median(np.abs(r[a])),3)
        lr=LogisticRegression(C=.002,max_iter=300).fit(Xs[I][a][::2],y[a][::2]);PL[b]=lr.predict_proba(Xs[I][b])[:,1]
        ds=lgb.Dataset(X[I][a],y[a]);g=lgb.train(dict(objective='binary',num_leaves=15,learning_rate=.03,min_data_in_leaf=1500,feature_fraction=.5,bagging_fraction=.6,bagging_freq=1,lambda_l2=50,verbose=-1,num_threads=2,seed=1),ds,120);PG[b]=g.predict(X[I][b])
    v=~np.isnan(PG);print(f'\n{nm}: {v.sum()} ta sinov prognozi, {time.time()-t0:.0f}s; doim BUY aniqligi {y[v].mean()*100:.1f}%')
    for mname,P in (('logistik',PL),('LightGBM',PG),('oʻrtacha',(PL+PG)/2)):
        ac=((P>.5)==y);c=np.abs(P-.5);o=[]
        for k in (1,.5,.2,.1,.05):
            t=np.quantile(c[v],1-k);m=v&(c>=t);o.append(f'eng ishonchli {int(k*100)}%: {ac[m].mean()*100:.1f}%')
        print(' ',mname,' · '.join(o),'| yillar',' '.join(f'{Y%100}:{ac[v&(yr[I]==Y)].mean()*100:.1f}' for Y in range(2022,2027)))
    res[nm]=dict(I=I,r=r,PL=PL,PG=PG)
pickle.dump(res,open('out/dir1.pkl','wb'))
