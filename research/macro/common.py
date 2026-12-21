"""Makro omillar tadqiqoti — umumiy qismlar (v48).
Maʼlumot (kunlik yopilish, Twelve Data):  XAU/USD, UUP (dollar), TIP (real foiz), IEF (7–10 yillik obligatsiya), SPY (xavf), EUR/USD.
Fayllar:  MACRO_DATA/<nom>_d.csv  (xau, uup, tip, ief, spy, eur)  — ustunlar: datetime;open;high;low;close[;volume]
Oltinning NY 16:00 yopilishi (ETF bilan bir vaqt) uchun:  DATA/M15.json  (research/gold bilan bir xil).
Davrlar (oldindan belgilangan): train 2008–2019, validation 2020–2023, final 2024 – 2026-12.  Xarajat: aylanma spred $0.4/unsiya (narxga nisbatan).
Ishga tushirish:  python3 drivers.py   (python3 -I EMAS: shu papkadan import qilinadi)
"""
import os, json
import numpy as np, pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
MD = os.environ.get('MACRO_DATA', os.path.join(HERE, 'data'))
GD = os.environ.get('DATA', os.path.join(HERE, '..', 'data'))
OUT = os.path.join(HERE, 'out')
SPREAD = 0.4          # aylanma spred, $/unsiya
NAMES = dict(g='Oltin', u='Dollar (UUP)', t='Real foiz (TIP)', i='Obligatsiya (IEF)', s='Xavf (SPY)')


def csv_close(name):
    df = pd.read_csv(os.path.join(MD, name + '_d.csv'), sep=';', parse_dates=['datetime']).sort_values('datetime')
    s = df.set_index('datetime')['close'].astype(float)
    s = s[~s.index.duplicated(keep='last')]
    return s[s.index.dayofweek < 5]


def gold_1600():
    """Oltinning NY 16:00 dagi narxi (15:45 shamning yopilishi) — ETF yopilishi bilan aynan bir vaqt. 2020 – 2026-12-18."""
    d = np.array(json.load(open(os.path.join(GD, 'M15.json'))), dtype=float)
    df = pd.DataFrame(d, columns=['t', 'o', 'h', 'l', 'c']); df['t'] = df.t.astype('int64')
    et = pd.to_datetime(df.t, unit='s', utc=True).dt.tz_convert('America/New_York')
    sel = (et.dt.hour == 15) & (et.dt.minute == 45)
    s = pd.Series(df.c[sel].values, index=et[sel].dt.tz_localize(None).dt.normalize())
    return s[~s.index.duplicated(keep='last')]


def panel(gold='td'):
    """Umumiy AQSh savdo kunlari boʻyicha yopilish narxlari. gold='td' — Twelve Data kunlik (UTC), 2007-2026; gold='1600' — NY 16:00 (2020-2026)."""
    g = csv_close('xau') if gold == 'td' else gold_1600()
    P = pd.concat({'g': g, 'u': csv_close('uup'), 't': csv_close('tip'), 'i': csv_close('ief'), 's': csv_close('spy')}, axis=1).dropna()
    return P


def logret(P):
    return np.log(P).diff().dropna()


def split_of(idx):
    y = idx.year
    return pd.Series(np.where(y <= 2019, 'train', np.where(y <= 2023, 'val', 'final')), index=idx)


def ols(y, X, const=True):
    """Oddiy eng kichik kvadratlar, White (HC1) ishonchli xatolari. Qaytaradi: koeffitsiyentlar, t, R², qoldiq."""
    y = np.asarray(y, float); X = np.asarray(X, float)
    if X.ndim == 1: X = X[:, None]
    if const: X = np.column_stack([np.ones(len(X)), X])
    b, *_ = np.linalg.lstsq(X, y, rcond=None)
    e = y - X @ b; n, k = X.shape
    r2 = 1 - e.var() / y.var() if y.var() > 0 else np.nan
    XtXi = np.linalg.inv(X.T @ X); Xe = X * e[:, None]
    V = XtXi @ (Xe.T @ Xe) @ XtXi * n / max(n - k, 1)
    se = np.sqrt(np.diag(V))
    return b, b / se, r2, e


def corr_t(x, y):
    x = np.asarray(x, float); y = np.asarray(y, float); n = len(x)
    r = np.corrcoef(x, y)[0, 1]; t = r * np.sqrt((n - 2) / max(1e-12, 1 - r * r))
    return r, t, n


def tstat(x):
    x = np.asarray(x, float); x = x[~np.isnan(x)]; n = len(x)
    if n < 3: return n, np.nan, np.nan, np.nan
    m = x.mean(); s = x.std(ddof=1)
    return n, m, s, (m / (s / np.sqrt(n)) if s > 0 else np.nan)


def r4(v):
    return None if v is None or (isinstance(v, float) and not np.isfinite(v)) else round(float(v), 4)


def dump(name, obj):
    os.makedirs(OUT, exist_ok=True)
    json.dump(obj, open(os.path.join(OUT, name + '.json'), 'w'), ensure_ascii=False, indent=1)
