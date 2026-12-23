# Diapazon prognozi: mavsumiylik (NY vaqti, 15 daq) x HAR darajasi. Oʻqitish 2020-2024, sinov 2025-2026 (koʻrilmagan).
import numpy as np,sys,time
from base import *
T,O,H,L,C=load('m15');n=len(T);slot,day,dow=nyparts(T);t0=time.time()
pc=np.r_[O[0],C[:-1]];gap=np.r_[0,np.diff(T)]>900*4   # tanaffusdan keyin: oldingi yopilish emas, ochilish
pc=np.where(gap,O,pc)
tr=np.log(np.maximum(H,pc)/np.minimum(L,pc));tr=np.maximum(tr,1e-6)
yr=np.array([dt.datetime.fromtimestamp(int(x),dt.timezone.utc).year for x in T])
# mavsumiylik: har slot uchun tr / (shu paytgacha 20 kunlik oʻrtacha) ning oʻrtachasi; oʻqitish yillarida
lvl=ema(tr,92*10);rel=tr/np.r_[lvl[0],lvl[:-1]]
def season(mask,fri=False):
    s=np.zeros(96)
    for k in range(96):
        m=mask&(slot==k)
        s[k]=np.sqrt(np.mean(rel[m]**2)) if m.sum()>50 else np.nan
    return s
S=season(yr<=2024);S=np.where(np.isnan(S),np.nanmin(S),S)
S2=season(yr>=2025);ok=~np.isnan(S2)
print('mavsumiylik korrelyatsiyasi 20-24 va 25-26:',np.corrcoef(S[ok],S2[ok])[0,1].round(3));
print('NY soat boʻyicha (20-24):',' '.join(f'{h}:{S[h*4:h*4+4].mean():.2f}' for h in range(24)))
np.save('out/season.npy',S)
