"""3) Robotning Day setaplari (LAB.walkIntra, 6.9 yil): sessiya, yoʻnalish, kunlik trend bilan mosligi.
   WALK=/yoʻl/walk_full.json  (node research/walk_gold.js chiqish.json) ; avval rules.py ishga tushirilgan boʻlsin (out/D.pkl) →  out/robot.json"""
from common import *
W = pd.DataFrame(json.load(open(os.environ['WALK']))); W = W[W.R.notna()].copy()
W['et'] = pd.to_datetime(W.created, unit='ms', utc=True).dt.tz_convert('America/New_York')
W['hr'] = W.et.dt.hour; W['yr'] = W.et.dt.year; W['d'] = np.where(W.dir == 'buy', 1, -1)
W['tday'] = (W.et - pd.Timedelta(hours=18)).dt.tz_localize(None).dt.normalize()
blk = lambda h: 'asia' if (h >= 18 or h < 3) else 'london' if h < 8 else 'nyam' if h < 12 else 'nypm'
W['blk'] = W.hr.map(blk)
def tt(x): return float(x.mean() / (x.std(ddof=1) / np.sqrt(len(x)))) if len(x) > 3 else None
R = {'n': int(len(W)), 'meanR': round(float(W.R.mean()), 3), 't': round(tt(W.R), 2)}
R['dir'] = {k: dict(n=int(len(g)), R=round(float(g.R.mean()), 3), t=round(tt(g.R), 2)) for k, g in W.groupby('dir')}
R['blk'] = {k: dict(n=int(len(g)), R=round(float(g.R.mean()), 3), t=round(tt(g.R), 2)) for k, g in W.groupby('blk')}
R['yr'] = {int(k): dict(n=int(len(g)), R=round(float(g.R.mean()), 3)) for k, g in W.groupby('yr')}
D = pd.read_pickle(os.path.join(OUT, 'D.pkl'))
reg = donch(D, 100, 50, short=True)
idx = D.index
W['st'] = [reg.iloc[idx.searchsorted(td, side='left') - 1] if idx.searchsorted(td, side='left') > 0 else 0 for td in W.tday]
al = W[(W.d == W.st) & (W.st != 0)]; ct = W[(W.d == -W.st) & (W.st != 0)]
R['trend_filter'] = dict(aligned=dict(n=int(len(al)), R=round(float(al.R.mean()), 3), t=round(tt(al.R), 2)), counter=dict(n=int(len(ct)), R=round(float(ct.R.mean()), 3), t=round(tt(ct.R), 2)),
                         aligned_by_split={k: round(float(al.R[al.yr.isin(v)].mean()), 3) for k, v in dict(train=[2020, 2021, 2022, 2023], val=[2024], final=[2025, 2026]).items()},
                         aligned_by_year={int(k): round(float(g.R.mean()), 3) for k, g in al.groupby('yr')})
print(json.dumps(R, ensure_ascii=False)[:1500]); dump('robot', R)
