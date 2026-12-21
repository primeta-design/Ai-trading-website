"""Umumiy qismlar: shamlarni yuklash, savdo seanslari (ET 18:00 -> 17:00) va slot narxlari.
Ishga tushirish:  DATA=/yoʻl/gold6 python3 time_of_day.py   (DATA ichida M15.json: [[vaqt_sek, o, h, l, c], …] UTC)
Seans vaqti: sm = ET 18:00 dan boshlab daqiqalar (0=18:00, 540=03:00, 840=08:00, 870=08:30, 1080=12:00, 1380=17:00).
Davrlar (oldindan belgilangan): train 2020–2023, val 2024, final 2025 – 2026-12-18.  Spred: aylanma $0.4/unsiya.
"""
import os, json
import numpy as np, pandas as pd

DATA = os.environ.get('DATA', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data'))
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
SPREAD = 0.4


def load(tf='M15'):
    d = np.array(json.load(open(os.path.join(DATA, tf + '.json'))), dtype=float)
    df = pd.DataFrame(d, columns=['t', 'o', 'h', 'l', 'c'])
    df['t'] = df.t.astype('int64')
    return df


def bars(tf='M15'):
    df = load(tf)
    ts = pd.to_datetime(df.t, unit='s', utc=True)
    df['et'] = ts.dt.tz_convert('America/New_York')
    df['mins'] = df.et.dt.hour * 60 + df.et.dt.minute
    df['sm'] = (df.mins - 18 * 60) % 1440
    df['tday'] = (df.et - pd.Timedelta(hours=18)).dt.tz_localize(None).dt.normalize()
    return df


def slot_open(df, m, win=30):
    """Har seans uchun m-daqiqadan keyingi birinchi sham OCHILISH narxi."""
    sel = df[(df.sm >= m) & (df.sm < m + win)]
    return sel.groupby('tday')['o'].first()


def sessions(df):
    g = df.groupby('tday')
    last = g.tail(1).set_index('tday'); first = g.head(1).set_index('tday')
    S = pd.DataFrame({'open': first.o, 'first_sm': first.sm, 'close': last.c, 'last_sm': last.sm, 'nbars': g.size()})
    S['prev_close'] = S.close.shift(1); S['prev_last_sm'] = S.last_sm.shift(1)
    S['prev_day'] = S.index.to_series().shift(1)
    S['gapdays'] = (S.index.to_series() - S.prev_day).dt.days.astype(float)
    return S


def session_table(df):
    S = sessions(df)
    for k, m in dict(a0=0, a30=30, e3=540, n8=840, n0830=870, n12=1080, n1300=1140, n1330=1170, c1630=1350).items():
        S[k] = slot_open(df, m).reindex(S.index)
    ok = (S.prev_last_sm >= 1350) & (S.first_sm <= 15) & (S.nbars >= 60)
    S = S[ok].copy()
    S['cost'] = SPREAD / S.prev_close * 1e4          # aylanma spred, bp
    return S


L = lambda a, b: 1e4 * np.log(a / b)


def split_of(idx):
    return pd.Series(np.where(idx.year <= 2023, 'train', np.where(idx.year == 2024, 'val', 'final')), index=idx)


def tstat(x):
    x = np.asarray(x, dtype=float); x = x[~np.isnan(x)]; n = len(x)
    if n < 3: return n, np.nan, np.nan, np.nan
    m = x.mean(); s = x.std(ddof=1)
    return n, m, s, (m / (s / np.sqrt(n)) if s > 0 else np.nan)


def summ(x, idx=None):
    """x: bp seriyasi (indeks = seans kuni). Umumiy va davrlar/yillar boʻyicha statistika (JSON uchun)."""
    x = pd.Series(np.asarray(x, dtype=float), index=idx if idx is not None else getattr(x, 'index', None)).dropna()
    n, m, s, t = tstat(x.values)
    sp = split_of(x.index)
    r = dict(n=int(n), mean=round(float(m), 3), sd=round(float(s), 2), t=round(float(t), 2), hit=round(float((x > 0).mean()), 4))
    for k in ('train', 'val', 'final'):
        a = x[sp == k]; nn, mm, ss, tt = tstat(a.values)
        r[k] = dict(n=int(nn), mean=round(float(mm), 3), t=round(float(tt), 2))
    ys = x.groupby(x.index.year).mean()
    r['years'] = {int(y): round(float(v), 2) for y, v in ys.items()}
    r['ypos'] = int((ys > 0).sum()); r['ytot'] = int(len(ys))
    return r


def show(name, r):
    print(f"{name:36s} n={r['n']:5d} mean={r['mean']:7.2f}bp sd={r['sd']:6.1f} t={r['t']:5.2f} hit={r['hit']:.3f} | "
          + ' '.join(f"{k}:{r[k]['mean']:6.2f}(t{r[k]['t']:5.2f},n{r[k]['n']})" for k in ('train', 'val', 'final'))
          + f" | yil+ {r['ypos']}/{r['ytot']}")


def dump(name, obj):
    os.makedirs(OUT, exist_ok=True)
    json.dump(obj, open(os.path.join(OUT, name + '.json'), 'w'), ensure_ascii=False, indent=1)


# ---- kunlik trend yordamchilari ----
def daily(df):
    g = df.groupby('tday'); D = pd.DataFrame({'o': g.o.first(), 'h': g.h.max(), 'l': g.l.min(), 'c': g.c.last(), 'n': g.size()}); D = D[D.n >= 60].copy()
    D['ret'] = np.log(D.c / D.c.shift(1)); return D
def donch(D, N, X, short=False):
    hhN = D.h.rolling(N).max().shift(1); llN = D.l.rolling(N).min().shift(1); hhX = D.h.rolling(X).max().shift(1); llX = D.l.rolling(X).min().shift(1)
    sl = ss = 0; out = []
    for i in range(len(D)):
        c = D.c.iloc[i]
        if np.isfinite(hhN.iloc[i]):
            if sl == 0 and c > hhN.iloc[i]: sl = 1
            elif sl == 1 and c < llX.iloc[i]: sl = 0
            if short:
                if ss == 0 and c < llN.iloc[i]: ss = -1
                elif ss == -1 and c > hhX.iloc[i]: ss = 0
        out.append(sl + ss)
    return pd.Series(out, index=D.index)
def equity(D, pos, swap=0.04):
    pos = pos.shift(1).fillna(0); tc = pos.diff().abs().fillna(0) * SPREAD / D.c.shift(1); sw = np.where(pos > 0, swap / 360, 0) * pos.abs()
    net = (pos * D.ret - tc - sw).dropna(); cum = net.cumsum(); yrs = (net.index[-1] - net.index[0]).days / 365.25
    byy = net.groupby(net.index.year).sum()
    return dict(total=round(float(net.sum()) * 100, 1), annual=round(float(net.sum() / yrs) * 100, 1), sharpe=round(float(net.mean() / net.std() * np.sqrt(252)), 2), maxdd=round(float((cum - cum.cummax()).min()) * 100, 1),
                inmkt=round(float((pos != 0).mean()), 2), entries=int(max((pos.diff().fillna(0) > 0).sum(), 1)), years={int(y): round(float(v) * 100, 1) for y, v in byy.items()})
