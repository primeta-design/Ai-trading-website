import numpy as np
from base import *
def build():
    T,O,H,L,C=load('m15');n=len(T);slot,day,dow=nyparts(T);lc=np.log(C)
    S=np.load('out/season.npy');pc=np.r_[O[0],C[:-1]];gap=np.r_[0,np.diff(T)]>3600;pc=np.where(gap,O,pc)
    tr=np.maximum(np.log(np.maximum(H,pc)/np.minimum(L,pc)),2e-5);d2=(tr/S[slot])**2
    v1=np.sqrt(ema(d2,92));v5=np.sqrt(ema(d2,460));v0=np.sqrt(ema(d2,8));v22=np.sqrt(ema(d2,2000))
    sd=v5*np.mean(S)*.62   # M15 bir sham uchun taxminiy sigma
    X={}
    for k in (1,2,4,8,16,32,64,92,184,460,920,2000):
        r=np.zeros(n);r[k:]=lc[k:]-lc[:-k];X[f'r{k}']=r/(sd*np.sqrt(k))
    for sp in (20,50,200,800,2000,5000): X[f'e{sp}']=(lc-np.log(ema(C,sp/2.885)))/(sd*np.sqrt(sp))
    def rsi(step,p=14):
        # step ta M15 shamdan bitta: sirpanuvchi RSI (EMA bilan)
        r=np.zeros(n);r[step:]=lc[step:]-lc[:-step];u=ema(np.maximum(r,0),p*step*.7);d=ema(np.maximum(-r,0),p*step*.7);return 100*u/(u+d+1e-12)
    for s in (1,4,16,92): X[f'rsi{s}']=rsi(s)
    import pandas as pd
    h=pd.Series(H);l=pd.Series(L)
    for w in (20,92,460,1840):
        hh=h.rolling(w,min_periods=5).max().values;lw=l.rolling(w,min_periods=5).min().values;X[f'pos{w}']=(C-lw)/np.maximum(hh-lw,1e-9)
        X[f'wid{w}']=np.log(np.maximum(hh/lw-1,1e-6)/(sd*np.sqrt(w)))
    # savdo kuni (NY 17:00 dan): bugungi ochilish, kechagi H/L/C
    ny=np.array([nyoff(int(x)//3600) for x in T]);sday=(T+ny+7*3600)//86400
    chg=np.r_[True,sday[1:]!=sday[:-1]];st=np.flatnonzero(chg);en=np.r_[st[1:],n]
    do=np.empty(n);ph=np.empty(n);pl=np.empty(n);pcl=np.empty(n);dh=np.empty(n);dl=np.empty(n)
    PH=PL=PC=np.nan
    for a,b in zip(st,en):
        do[a:b]=O[a];ph[a:b]=PH;pl[a:b]=PL;pcl[a:b]=PC;dh[a:b]=np.maximum.accumulate(H[a:b]);dl[a:b]=np.minimum.accumulate(L[a:b])
        if b-a>20: PH=H[a:b].max();PL=L[a:b].min();PC=C[b-1]
    q=sd*np.sqrt(92)
    X['dopen']=(lc-np.log(do))/q;X['pdh']=(lc-np.log(ph))/q;X['pdl']=(lc-np.log(pl))/q;X['pdc']=(lc-np.log(pcl))/q;X['dpos']=(C-dl)/np.maximum(dh-dl,1e-9);X['drng']=np.log(np.maximum(dh/dl-1,1e-6)/q)
    wk=(sday+3)//7;cw=np.r_[True,wk[1:]!=wk[:-1]];wo=np.where(cw,O,np.nan);wo=pd.Series(wo).ffill().values;X['wopen']=(lc-np.log(wo))/(sd*np.sqrt(460))
    body=(C-O)/np.maximum(H-L,1e-9);X['body']=body;X['clv']=(2*C-H-L)/np.maximum(H-L,1e-9)
    for k in (1,2,3): X[f'clv_{k}']=np.r_[np.zeros(k),X['clv'][:-k]]
    X['vr0']=np.log(v0/v1);X['vr1']=np.log(v1/v5);X['vr5']=np.log(v5/v22)
    X['slot']=slot.astype(float);X['dow']=dow.astype(float)
    X['rnd50']=((C%50)/50);X['rnd10']=((C%10)/10)
    # D1/H4/H1 EMA20/50 yoʻnalishi (yopilgan shamlar)
    for nm,sec in (('h1',3600),('h4',14400),('d1',86400)):
        b=T//sec;last=np.r_[b[1:]!=b[:-1],False];ix=np.flatnonzero(last);cc=C[ix];e=np.sign(ema(cc,20/2.885)-ema(cc,50/2.885))
        p=np.searchsorted(T[ix]+900,T+900,'right')-1;X['td_'+nm]=np.where(p>=60,e[np.maximum(p,0)],0)
    names=list(X);M=np.column_stack([X[k] for k in names]).astype(np.float32)
    return dict(T=T,O=O,H=H,L=L,C=C,slot=slot,dow=dow,sday=sday,X=M,names=names,sd=sd)
if __name__=='__main__':
    D=build();import pickle;pickle.dump(D,open('out/feat.pkl','wb'),protocol=4);print(D['X'].shape,np.isnan(D['X']).sum(),D['names'])
