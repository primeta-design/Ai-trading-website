import numpy as np,time
from base import *
T,O,H,L,C=load('m15');n=len(T);slot,day,dow=nyparts(T)
pc=np.r_[O[0],C[:-1]];gap=np.r_[0,np.diff(T)]>3600;pc=np.where(gap,O,pc)
tr=np.maximum(np.log(np.maximum(H,pc)/np.minimum(L,pc)),2e-5)
yr=np.array([dt.datetime.fromtimestamp(int(x),dt.timezone.utc).year for x in T]);S=np.load('out/season.npy')
d2=(tr/S[slot])**2
F=[.5*np.log(ema(d2,h)) for h in (4,23,92,460,2000)]
te=T+900;HZ={'15m':900,'1h':3600,'4h':14400,'24h':86400}
lc=np.log(C);lh=np.log(H);ll=np.log(L)
cs=np.r_[0,np.cumsum(S[slot]**2)];cv=np.r_[0,np.cumsum(tr**2)]
def rngmax(x,i,j,f):   # sparse table
    k=int(np.floor(np.log2(max(1,(j-i).max()))));tab=[x]
    for p in range(k):
        w=1<<p;tab.append(f(tab[-1][:-w],tab[-1][w:]))
    m=j-i;q=np.floor(np.log2(m)).astype(int);out=np.empty(len(i))
    for p in np.unique(q):
        s=q==p;out[s]=f(tab[p][i[s]],tab[p][j[s]-(1<<p)])
    return out
R={}
for nm,h in HZ.items():
    j=np.searchsorted(T,te+h,'left');i=np.arange(n)     # oyna: [i+1, j)
    need={'15m':1,'1h':4,'4h':14,'24h':84}[nm]
    ok=(j-(i+1)>=need)&(i>4000)&(te+h<=T[-1]);I=i[ok];J=j[ok]
    ss=.5*np.log(cs[J]-cs[I+1]);rv=.5*np.log(cv[J]-cv[I+1])
    up=rngmax(lh,I+1,J,np.maximum)-lc[I];dn=lc[I]-rngmax(ll,I+1,J,np.minimum);rc=lc[J-1]-lc[I]
    up=np.maximum(up,0);dn=np.maximum(dn,0)
    X=np.c_[np.ones(len(I)),ss,*[f[I] for f in F]];y=rv-0
    tr_=yr[I]<=2024;te_=yr[I]>=2025
    b=np.linalg.lstsq(X[tr_],y[tr_],rcond=None)[0];sg=np.exp(X@b)
    # solishtirish: oddiy usul — ATR(14) M15 * sqrt(bars)
    atr=ema(tr,14)[I]*np.sqrt(J-I-1)
    r2=lambda p,m:1-np.var(y[m]-p[m])/np.var(y[m])
    print(f'\n{nm}: n oʻq {tr_.sum()} sinov {te_.sum()} | koef',np.round(b,3),'| R2 log-vol sinov',round(r2(X@b,te_),3),'oddiy ATR',round(r2(np.log(atr),te_),3))
    for name,sx in (('model',sg),('ATR',atr)):
        z=np.abs(rc)/sx;o=[]
        for p in (.5,.8,.9):
            q=np.quantile(z[tr_],p);w=2*q*sx[te_];cov=(z[te_]<=q).mean();o.append(f'{int(p*100)}%→{cov*100:.1f}% (eni {np.mean(w)*3600*10:.0f}p)')
        print(f'  yopilish oraligʻi {name}:',' · '.join(o))
        zz=np.maximum(up,dn)/sx;o=[]
        for p in (.5,.8,.9):
            q=np.quantile(zz[tr_],p);cov=(zz[te_]<=q).mean();o.append(f'{int(p*100)}%→{cov*100:.1f}%')
        print(f'  toʻliq oraliq (High/Low chiqmaydi) {name}:',' · '.join(o))
    R[nm]=dict(I=I,J=J,sg=sg,up=up,dn=dn,rc=rc,b=b)
import pickle;pickle.dump(R,open('out/vol2.pkl','wb'))
