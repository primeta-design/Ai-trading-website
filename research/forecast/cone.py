import numpy as np,sys
from model import *
T,O,H,L,C,slot,tr=prep();n=len(T);mo=np.array([(lambda d:d.year*12+d.month-1)(dt.datetime.fromtimestamp(int(x),dt.timezone.utc)) for x in T]);W=int(sys.argv[1]) if len(sys.argv)>1 else 20000
KS=(1,2,4,8,16,32,48,64,92);res={k:[] for k in KS};lc=np.log(C);lh=np.log(H);ll=np.log(L)
NF=set('''2022-01-07 2022-02-04 2022-03-04 2022-04-01 2022-05-06 2022-06-03 2022-07-08 2022-08-05 2022-09-02 2022-10-07 2022-11-04 2022-12-02 2023-01-06 2023-02-03 2023-03-10 2023-04-07 2023-05-05 2023-06-02 2023-07-07 2023-08-04 2023-09-01 2023-10-06 2023-11-03 2023-12-08 2024-01-05 2024-02-02 2024-03-08 2024-04-05 2024-05-03 2024-06-07 2024-07-05 2024-08-02 2024-09-06 2024-10-04 2024-11-01 2024-12-06 2025-01-10 2025-02-07 2025-03-07 2025-04-04 2025-05-02 2025-06-06 2025-07-03 2025-08-01 2025-09-05 2025-11-20 2025-12-16'''.split())
CP=set('''2022-01-12 2022-02-10 2022-03-10 2022-04-12 2022-05-11 2022-06-10 2022-07-13 2022-08-10 2022-09-13 2022-10-13 2022-11-10 2022-12-13 2023-01-12 2023-02-14 2023-03-14 2023-04-12 2023-05-10 2023-06-13 2023-07-12 2023-08-10 2023-09-13 2023-10-12 2023-11-14 2023-12-12 2024-01-11 2024-02-13 2024-03-12 2024-04-10 2024-05-15 2024-06-12 2024-07-11 2024-08-14 2024-09-11 2024-10-10 2024-11-13 2024-12-11 2025-01-15 2025-02-12 2025-03-12 2025-04-10 2025-05-13 2025-06-11 2025-07-15 2025-08-12 2025-09-11 2025-12-18'''.split())
FM=set('''2022-01-26 2022-03-16 2022-05-04 2022-06-15 2022-07-27 2022-09-21 2022-11-02 2022-12-14 2023-02-01 2023-03-22 2023-05-03 2023-06-14 2023-07-26 2023-09-20 2023-11-01 2023-12-13 2024-01-31 2024-03-20 2024-05-01 2024-06-12 2024-07-31 2024-09-18 2024-11-07 2024-12-18 2025-01-29 2025-03-19 2025-05-07 2025-06-18 2025-07-30 2025-09-17 2025-10-29 2025-12-10 2026-01-28 2026-03-18 2026-04-29 2026-06-17 2026-07-29 2026-09-16 2026-10-28 2026-12-09'''.split())
ny=np.array([dt.datetime.fromtimestamp(int(x),NY).strftime('%Y-%m-%d') for x in T])
isn=np.array([d in NF or d in CP for d in ny]);isf=np.array([d in FM for d in ny])
ev=np.where(isn&(slot==34),1,np.where(isf&(slot==56),2,0))   # 8:30 va 14:00
print('yangilik shamlari:',(ev==1).sum(),(ev==2).sum())
lv=ema(tr,920);rel=(tr/np.r_[lv[0],lv[:-1]])
for e,s0 in ((1,34),(2,56)):
    w=np.flatnonzero(ev==e);nv=np.flatnonzero((slot==s0)&(ev==0)&(T>T[20000]))
    print('ev',e,'RMS nisbat (yangilik/oddiy) slot +0..+7:',' '.join('%.1f'%(np.sqrt((rel[w+q]**2).mean())/np.sqrt((rel[nv[:-9]+q]**2).mean())) for q in range(8)))
evc=np.r_[0,np.cumsum(ev>0)]
for m in range(2022*12,2026*12+12):
    ix=np.flatnonzero(mo==m)
    if not len(ix): continue
    b=ix[0];a=max(0,b-W);e=ix[-1]+1;M_=fit(T,H,L,C,slot,tr,a,b);d2=(tr[a:e]/M_.s0[slot[a:e]])**2;F=np.column_stack([.5*np.log(ema(d2,h)) for h in HL]);cs=np.r_[0,np.cumsum(M_.s0[slot[a:]]**2)]
    for k in KS:
        i=ix[ix+k<n];i=i[(T[i+k]-T[i])<=k*900+5400]
        if not len(i): continue
        j=i+k+1;kk=np.full(len(i),k);sg=level(M_,F[i-a],kk)*np.sqrt(cs[j-a]-cs[i+1-a]);up=np.maximum(rmax(lh,i+1,j,np.maximum)-lc[i],0);dn=np.maximum(lc[i]-rmax(ll,i+1,j,np.minimum),0);u,w=wts(np.array([k]));q=M_.qm[u[0]]*(1-w[0])+M_.qm[u[0]+1]*w[0];qq=[np.interp(p,PQ,q) for p in (.5,.8,.9)];z=np.maximum(up,dn)/sg
        res[k].append(np.c_[z<=qq[0],z<=qq[1],z<=qq[2],mo[i]//12,(evc[j]-evc[i+1])>0,np.expm1(qq[1]*sg)*C[i]*10,np.expm1(qq[0]*sg)*C[i]*10])
for k,Z in res.items():
    Z=np.concatenate(Z);N=Z[:,4]>0;l=Z[:,3]==2026
    print(f'{k*15:5d} daq n{len(Z):7d} | 50/80/90%: {Z[:,0].mean()*100:.1f} {Z[:,1].mean()*100:.1f} {Z[:,2].mean()*100:.1f} | 80% yillar',' '.join(f'{Z[Z[:,3]==Y,1].mean()*100:.0f}' for Y in range(2022,2027)),f'| yangilik oynasida 80%: {Z[N,1].mean()*100:.0f} (n{N.sum()}), yangiliksiz {Z[~N,1].mean()*100:.1f} | 2026 oʻrtacha ± (80%): {Z[l,5].mean():.0f} pips, (50%) {Z[l,6].mean():.0f}')
