import numpy as np, datetime as dt
from zoneinfo import ZoneInfo
NY=ZoneInfo('America/New_York')
def load(n):
    a=np.fromfile(f'/home/claude/research52/{n}.bin').reshape(-1,5);return a[:,0].astype(np.int64),a[:,1],a[:,2],a[:,3],a[:,4]
_c={}
def nyoff(h):
    v=_c.get(h)
    if v is None: v=int(dt.datetime.fromtimestamp(h*3600,NY).utcoffset().total_seconds());_c[h]=v
    return v
def nyparts(t):
    off=np.array([nyoff(int(x)//3600) for x in t],dtype=np.int64);u=t+off
    slot=(u%86400)//900;day=u//86400;dow=(day+3)%7   # 0=Mon
    return slot.astype(int),day,dow.astype(int)
def ema(x,hl):
    a=1-0.5**(1/hl);y=np.empty_like(x);y[0]=x[0]
    for i in range(1,len(x)): y[i]=y[i-1]+a*(x[i]-y[i-1])
    return y
