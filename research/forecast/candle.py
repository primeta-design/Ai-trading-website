import numpy as np,sys
from model import *
T,O,H,L,C,slot,tr=prep();n=len(T);mo=np.array([(lambda d:d.year*12+d.month-1)(dt.datetime.fromtimestamp(int(x),dt.timezone.utc)) for x in T]);W=int(sys.argv[1]) if len(sys.argv)>1 else 20000
res={k:[] for k in ('H1','H4','D1','W1')};SEC={'H1':3600,'H4':14400,'D1':86400,'W1':604800}
lc=np.log(C)
for m in range(2022*12,2026*12+12):
    ix=np.flatnonzero(mo==m)
    if not len(ix): continue
    b=ix[0];a=max(0,b-W);e=ix[-1]+1;M_=fit(T,H,L,C,slot,tr,a,b);d2=(tr[a:e]/M_.s0[slot[a:e]])**2;F=np.column_stack([.5*np.log(ema(d2,h)) for h in HL]);cs=np.r_[0,np.cumsum(M_.s0[slot[a:]]**2)]
    for nm,sec in SEC.items():
        off=4*86400 if nm=='W1' else 0   # hafta: dushanba 00:00 UTC (epoch — payshanba)
        p0=(T-off)//sec;i=ix[::2 if nm!='W1' else 8];i=i[i<n-1];same=p0[i+1]==p0[i];i=i[same]   # sham hali yopilmagan
        op=np.searchsorted(p0,p0[i],'left');cl=np.searchsorted(p0,p0[i],'right')-1;ok=cl<n-1;i,op,cl=i[ok],op[ok],cl[ok];k=cl-i
        sg=level(M_,F[i-a],k)*np.sqrt(cs[cl+1-a]-cs[i+1-a]);x=lc[i]-np.log(O[op]);pc=cdf(M_.qc,np.abs(x)/sg,k);pu=np.where(x>=0,.5+pc/2,.5-pc/2);y=C[cl]>O[op];res[nm].append(np.c_[pu,y,(T[i]+900-(p0[i]*sec+off))/sec,mo[i]//12,np.exp(sg)-1])
for nm,Z in res.items():
    Z=np.concatenate(Z);p,y=Z[:,0],Z[:,1];ac=(p>.5)==y;c=np.maximum(p,1-p)
    print(f'\n{nm}: n {len(Z)} aniqlik {ac.mean()*100:.1f}% | yillar',' '.join(f'{Y%100}:{ac[Z[:,3]==Y].mean()*100:.1f}' for Y in range(2022,2027)))
    print('  kalibrlash (ishonch→toʻgʻri):',' '.join(f'{int(a*100)}–{int(a*100+10)}%:{ac[(c>=a)&(c<a+.1001)].mean()*100:.0f} ({((c>=a)&(c<a+.1001)).mean()*100:.0f}% holat)' for a in (.5,.6,.7,.8,.9)))
    print('  sham vaqti oʻtgan qismi:',' '.join(f'{int(a*100)}–{int(a*100+25)}%:{ac[(Z[:,2]>a)&(Z[:,2]<=a+.25)].mean()*100:.0f}' for a in (0,.25,.5,.75)))
