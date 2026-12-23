import numpy as np,sys,re
src=open('cone.py').read();pre=src[:src.index("print('yangilik shamlari:'")];exec(pre)
import datetime as dt
# ISM: oyning 1- va 3-ish kuni 10:00 (sanab topamiz; bayramlar taxminiy)
hol={'01-01','07-04','12-25','06-19','11-11'}
def bd(y,m,k):
    d=dt.date(y,m,1);c=0
    while True:
        if d.weekday()<5 and d.strftime('%m-%d') not in hol and not(m==9 and d.weekday()==0 and d.day<=7): c+=1
        if c==k: return d.strftime('%Y-%m-%d')
        d+=dt.timedelta(1)
ISM=set(bd(y,m,k) for y in range(2022,2027) for m in range(1,13) for k in (1,3));isi=np.array([d in ISM for d in ny])
lv=ema(tr,920);rel=(tr/np.r_[lv[0],lv[:-1]]);yr=mo//12
def prof(sel,s0,ys,Q=8):
    w=np.flatnonzero(sel&(slot==s0)&np.isin(yr,ys));nv=np.flatnonzero((slot==s0)&~isn&~isf&~isi&np.isin(yr,ys));w=w[w<n-10];nv=nv[nv<n-10]
    return len(w),[np.sqrt((rel[w+q]**2).mean())/np.sqrt((rel[nv+q]**2).mean()) for q in range(Q)]
A,B=(2022,2023),(2024,2025,2026)
for nm,sel,s0,q in (('NFP+CPI',isn,34,10),('FOMC',isf,56,12),('ISM',isi,40,6)):
    for ys in (A,B): print(nm,ys,*(lambda r:(r[0],' '.join('%.2f'%x for x in r[1])))(prof(sel,s0,ys,q)))
# 2022–23 profili bilan 2024–26 oynalarida qamrov
pN=np.maximum(prof(isn,34,A,10)[1],1);pF=np.maximum(prof(isf,56,A,12)[1],1);mult=np.ones(n)
for i in np.flatnonzero(isn&(slot==34)): mult[i:i+10]=np.maximum(mult[i:i+10],pN[:len(mult[i:i+10])])
for i in np.flatnonzero(isf&(slot==56)): mult[i:i+12]=np.maximum(mult[i:i+12],pF[:len(mult[i:i+12])])

endp=np.zeros(n,int)
for i in np.flatnonzero(isn&(slot==34)): endp[i:i+10]=i+10
for i in np.flatnonzero(isf&(slot==56)): endp[i:i+12]=i+12
KS=(1,2,4,8,16,32,64,92);res={k:[] for k in KS};evc=np.r_[0,np.cumsum(ev>0)]
for m in range(2024*12,2026*12+12):
    ix=np.flatnonzero(mo==m)
    if not len(ix): continue
    b=ix[0];a=max(0,b-20000);e=ix[-1]+1;M_=fit(T,H,L,C,slot,tr,a,b);sp=M_.s0[slot[a:]];sm=sp*mult[a:];d2=(tr[a:e]/sp[:e-a])**2;F=np.column_stack([.5*np.log(ema(d2,h)) for h in HL]);cp=np.r_[0,np.cumsum(sp**2)];cm=np.r_[0,np.cumsum(sm**2)]
    for k in KS:
        i=ix[ix+k<n-14];i=i[(T[i+k]-T[i])<=k*900+5400]
        if not len(i): continue
        j=i+k+1;kk=np.full(len(i),k);ss=cm[j-a]-cm[i+1-a];z0=np.minimum(np.maximum(endp[i],i+1),j);ss=ss-(cm[z0-a]-cm[i+1-a])+(cp[z0-a]-cp[i+1-a])
        sg=level(M_,F[i-a],kk)*np.sqrt(ss);up=np.maximum(rmax(lh,i+1,j,np.maximum)-lc[i],0);dn=np.maximum(lc[i]-rmax(ll,i+1,j,np.minimum),0);u,w=wts(np.array([k]));q=M_.qm[u[0]]*(1-w[0])+M_.qm[u[0]+1]*w[0];qq=[np.interp(p,PQ,q) for p in (.5,.8,.9)];z=np.maximum(up,dn)/sg;af=(evc[i+1]-evc[np.maximum(i-15,0)])>0
        res[k].append(np.c_[z<=qq[0],z<=qq[1],z<=qq[2],(evc[j]-evc[i+1])>0,af])
for k in KS:
    Z=np.concatenate(res[k]);N=Z[:,3]>0;f=(Z[:,4]>0)&~N;print(f'{k*15:5d} daq v2: hammasi {Z[:,0].mean()*100:.1f}/{Z[:,1].mean()*100:.1f}/{Z[:,2].mean()*100:.1f}, yangilik oynasi {Z[N,0].mean()*100:.0f}/{Z[N,1].mean()*100:.0f}/{Z[N,2].mean()*100:.0f} (n{N.sum()}), yangilikdan keyin {Z[f,0].mean()*100:.0f}/{Z[f,1].mean()*100:.0f}/{Z[f,2].mean()*100:.0f}')
