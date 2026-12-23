# Yakuniy model (JS bilan bir xil boʻladigan koʻrinish): fit(a,b) → S[96], koef (langar k=1,4,16,92), kvantil jadvallari; sigma(i,j)
import numpy as np
from base import *
HL=(4,23,92,460,2000);AN=(1,4,16,92);PQ=np.r_[0,np.arange(.05,.951,.05),.975,.99,.995,.999]
class M: pass
def prep():
    T,O,H,L,C=load('m15');slot,day,dow=nyparts(T);pc=np.r_[O[0],C[:-1]];gap=np.r_[0,np.diff(T)]>3600;pc=np.where(gap,O,pc)
    tr=np.maximum(np.log(np.maximum(H,pc)/np.minimum(L,pc)),2e-5);return T,O,H,L,C,slot,tr
def rmax(x,i,j,f):
    m=j-i;q=np.floor(np.log2(np.maximum(m,1))).astype(int);tab=[x]
    for p in range(int(q.max())): w=1<<p;tab.append(f(tab[-1][:-w],tab[-1][w:]))
    out=np.empty(len(i))
    for p in np.unique(q): s=q==p;out[s]=f(tab[p][i[s]],tab[p][j[s]-(1<<p)])
    return out
def fit(T,H,L,C,slot,tr,a,b):
    """a..b-1 shamlarda oʻqitish"""
    lv=ema(tr[a:b],920);rel=(tr[a:b]/np.r_[lv[0],lv[:-1]])**2;sl=slot[a:b];S=np.zeros(96)
    for k in range(96):
        m=sl==k;S[k]=np.sqrt(rel[m].mean()) if m.sum()>=20 else 0
    m=M();m.S=S;s0=np.where(S>0,S,np.min(S[S>0]))
    d2=(tr[a:b]/s0[sl])**2;F=[.5*np.log(ema(d2,h)) for h in HL];cs=np.r_[0,np.cumsum(s0[sl]**2)];cv=np.r_[0,np.cumsum(tr[a:b]**2)];t=T[a:b];lc=np.log(C[a:b]);lh=np.log(H[a:b]);ll=np.log(L[a:b]);n=b-a;m.co=[];m.qc=[];m.qe=[];m.qm=[]
    for k in AN:
        i=np.arange(min(1500,n//4),n-k);i=i[(t[i+k]-t[i])<=k*900+5400];j=i+k+1
        X=np.c_[np.ones(len(i)),*[f[i] for f in F]];y=.5*np.log(cv[j]-cv[i+1])-.5*np.log(cs[j]-cs[i+1]);G=X.T@X+np.eye(6)*len(i)*1e-4;co=np.linalg.solve(G,X.T@y);sg=np.exp(X@co)*np.sqrt(cs[j]-cs[i+1])
        up=np.maximum(rmax(lh,i+1,j,np.maximum)-lc[i],0);dn=np.maximum(lc[i]-rmax(ll,i+1,j,np.minimum),0);rc=np.abs(lc[j-1]-lc[i])
        m.co.append(co);m.qc.append(np.quantile(rc/sg,PQ));m.qe.append(np.quantile(np.r_[up/sg,dn/sg],PQ));m.qm.append(np.quantile(np.maximum(up,dn)/sg,PQ))
    m.co=np.array(m.co);m.qc=np.array(m.qc);m.qe=np.array(m.qe);m.qm=np.array(m.qm);m.s0=s0;return m
LA=np.log(AN)
def wts(k):
    x=np.log(np.clip(k,1,92));u=np.clip(np.searchsorted(LA,x,'right')-1,0,2);w=(x-LA[u])/(LA[u+1]-LA[u]);return u,w
def level(m,F,k):   # F: (n,5), k: savdo slotlari soni
    u,w=wts(k);X=np.c_[np.ones(len(F)),F];l0=(X*m.co[u]).sum(1);l1=(X*m.co[u+1]).sum(1);return np.exp(l0*(1-w)+l1*w)
def cdf(tab,z,k):   # P(Z<=z), jadval kvantillaridan chiziqli
    u,w=wts(k);p=np.empty(len(z));q=tab[u]*(1-w)[:,None]+tab[u+1]*w[:,None]
    for r in range(len(z)): p[r]=np.interp(z[r],q[r],PQ)
    return p
