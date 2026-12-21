"""Makro omillar oltinni «hisoblab» beradimi? — testlar A–H (qoidalar natijaga qarashdan oldin yozilgan).
 A  Bir vaqtdagi tushuntirish: oltin kunlik daromadi ~ dollar + real foiz + obligatsiya + xavf (R², koeffitsiyentlar).
 B  Keyingi kunni bashorat: omillarning bugungi oʻzgarishi → ertangi oltin (in-sample va kengayuvchi oyna OOS R², yoʻnalish, spreddan keyingi natija).
 C  Haftalik va oylik (ustma-ust tushmaydigan) davrlar: bir vaqtdagi R² va keyingi davrni bashorat.
 D  Momentum (TSMOM): oxirgi L kun daromadi ishorasi (L = 21, 63, 126, 252), spreddan keyin; faqat-uzun trend filtri (SMA200).
 E  «Omillar bilan izohlanmagan» harakat (qoldiq) ertasi kuni qaytadimi? Beta faqat oʻtmish 500 kundan.
 H  Robot setaplari (3 569 ta, 6.9 yil): dollar yoki real foiz trendi setap yoʻnalishiga mos boʻlsa natija yaxshiroqmi?  (WALK=/yoʻl/walk_full.json)
Davrlar (A–E): train 2008–2019, val 2020–2023, final 2024 – 2026-12; (H, robot 2020 dan): 2020–23 / 2024 / 2025–26.   Natija: out/drivers.json
"""
from common import *

RES = {}
COST = lambda price: 0.5 * SPREAD / price            # bir tomonga xarajat, log-daromad birligida


def per(idx):
    s = split_of(idx); return {k: (s == k).values for k in ('train', 'val', 'final')}


def fmt(v, d=3): return None if v is None or not np.isfinite(v) else round(float(v), d)


# ---------- ma'lumot ----------
PT = panel('td'); RT = logret(PT)                       # 2007-11 … 2026-12 (oltin — UTC kun, ETF — AQSh yopilishi)
P1 = panel('1600'); P1 = P1[P1.index >= '2020-01-01']; R1 = logret(P1)    # oltin NY 16:00 (aynan bir vaqt)
RES['data'] = dict(td=dict(n=len(RT), from_=str(RT.index[0].date()), to=str(RT.index[-1].date())),
                   ny=dict(n=len(R1), from_=str(R1.index[0].date()), to=str(R1.index[-1].date())))
print('Maʼlumot:', RES['data'])
X_COLS = ['u', 't', 'i', 's']

# ---------- A: bir vaqtdagi tushuntirish ----------
def test_A(R, label):
    out = {}
    msk = per(R.index)
    for nm, m in [('all', np.ones(len(R), bool))] + list(msk.items()):
        if m.sum() < 60: continue
        b, t, r2, _ = ols(R.g.values[m], R[X_COLS].values[m])
        uni = {c: fmt(np.corrcoef(R.g.values[m], R[c].values[m])[0, 1]) for c in X_COLS}
        out[nm] = dict(n=int(m.sum()), r2=fmt(r2), beta={c: fmt(b[i + 1]) for i, c in enumerate(X_COLS)}, t={c: fmt(t[i + 1], 1) for i, c in enumerate(X_COLS)}, corr=uni)
    print(f'[A] {label}: R² ' + ' | '.join(f"{k} {v['r2']} (n={v['n']})" for k, v in out.items()))
    return out

RES['A_td'] = test_A(RT, 'Twelve Data kunlik oltin (2007–2026)')
RES['A_ny'] = test_A(R1, 'Oltin NY 16:00 (2020–2026, aynan bir vaqt)')

# ---------- B: keyingi kunni bashorat ----------
def test_B(R, label, price, start=750):
    y = R.g.values[1:]; X = R[X_COLS].values[:-1]; idx = R.index[1:]; n = len(y)
    out = {}
    b, t, r2, _ = ols(y, X)
    out['insample'] = dict(r2=fmt(r2, 5), t={c: fmt(t[i + 1], 1) for i, c in enumerate(X_COLS)})
    # kengayuvchi oyna OOS
    pred = np.full(n, np.nan); mean_h = np.full(n, np.nan)
    for k in range(start, n):
        bb, _, _, _ = ols(y[:k], X[:k]); pred[k] = bb[0] + X[k] @ bb[1:]; mean_h[k] = y[:k].mean()
    ok = ~np.isnan(pred)
    sse = ((y[ok] - pred[ok]) ** 2).sum(); sst = ((y[ok] - mean_h[ok]) ** 2).sum()
    out['oos_r2'] = fmt(1 - sse / sst, 5)
    nz = ok & (y != 0); hit = (np.sign(pred[nz]) == np.sign(y[nz])).mean()
    z = (hit - 0.5) / np.sqrt(0.25 / nz.sum()); out['oos_hit'] = dict(hit=fmt(hit, 4), n=int(nz.sum()), z=fmt(z, 2))
    # savdo: pozitsiya = ishora(bashorat), xarajat = pozitsiya oʻzgarishi * bir tomonlama spred
    pos = np.where(ok, np.sign(pred), 0.0); gross = pos * y
    pr = price.reindex(R.index[:-1]).values        # oldingi kun narxi (xarajat uchun)
    cost = np.abs(np.diff(np.r_[0.0, pos])) * COST(pr)
    net = gross - cost
    assert np.isfinite(net).all(), 'xarajatda NaN'
    for nm, m in per(idx).items():
        mm = m & ok
        if mm.sum() < 60: continue
        nn, mean, sd, tt = tstat(net[mm]); ng, mg, _, tg = tstat(gross[mm])
        out[nm] = dict(n=int(mm.sum()), gross_bp=fmt(mg * 1e4, 2), net_bp=fmt(mean * 1e4, 2), net_t=fmt(tt, 2), flips=int((np.abs(np.diff(np.r_[0.0, pos]))[mm] > 0).sum()))
    nn, mean, sd, tt = tstat(net[ok]); ng, mg, _, tg = tstat(gross[ok])
    out['all_oos'] = dict(n=int(ok.sum()), gross_bp=fmt(mg * 1e4, 2), gross_t=fmt(tg, 2), net_bp=fmt(mean * 1e4, 2), net_t=fmt(tt, 2))
    print(f"[B] {label}: in-sample R² {out['insample']['r2']}  OOS R² {out['oos_r2']}  hit {out['oos_hit']['hit']} (z {out['oos_hit']['z']})  net {out['all_oos']['net_bp']} bp/kun (t {out['all_oos']['net_t']})")
    return out

RES['B_td'] = test_B(RT, 'Twelve Data kunlik oltin (2007–2026)', PT.g)
RES['B_ny'] = test_B(R1, 'Oltin NY 16:00 (2020–2026)', P1.g, start=500)

# ---------- C: haftalik / oylik ----------
def agg(R, rule):
    return R.groupby(R.index.to_period(rule)).sum()

def test_C(R, rule, label):
    G = agg(R, rule); out = {}
    msk = per(G.index.to_timestamp())
    for nm, m in [('all', np.ones(len(G), bool))] + list(msk.items()):
        if m.sum() < 30: continue
        b, t, r2, _ = ols(G.g.values[m], G[X_COLS].values[m]); out.setdefault('contemp', {})[nm] = dict(n=int(m.sum()), r2=fmt(r2))
    y = G.g.values[1:]; X = G[X_COLS].values[:-1]
    b, t, r2, _ = ols(y, X); out['predict_insample_r2'] = fmt(r2, 4)
    out['predict_t'] = {c: fmt(t[i + 1], 1) for i, c in enumerate(X_COLS)}
    # oltinning oʻz-oʻzidan (momentum) bashorati: oldingi davr daromadi → keyingi
    r, tt, n = corr_t(G.g.values[:-1], G.g.values[1:]); out['own_lag'] = dict(corr=fmt(r), t=fmt(tt, 2), n=int(n))
    # kengayuvchi oyna OOS R² (boshlanish: haftada 200, oyda 60 kuzatuv)
    st = 200 if rule == 'W' else 60; pr = np.full(len(y), np.nan); mh = np.full(len(y), np.nan)
    for k in range(st, len(y)):
        bb, _, _, _ = ols(y[:k], X[:k]); pr[k] = bb[0] + X[k] @ bb[1:]; mh[k] = y[:k].mean()
    o = ~np.isnan(pr); out['oos_r2'] = fmt(1 - ((y[o] - pr[o]) ** 2).sum() / ((y[o] - mh[o]) ** 2).sum(), 4); out['oos_n'] = int(o.sum())
    print(f"[C] {label} {rule}: bir vaqtdagi R² {out['contemp']['all']['r2']} | keyingi davrni bashorat R² {out['predict_insample_r2']} (OOS {out['oos_r2']}, n={out['oos_n']}) | oltin oʻz-oʻzidan corr {out['own_lag']['corr']} (t {out['own_lag']['t']})")
    return out

RES['C'] = {}
for rule, nm in (('W', 'hafta'), ('M', 'oy')):
    RES['C'][nm] = test_C(RT, rule, 'Twelve Data')

# ---------- D: momentum ----------
def equity_pos(R, price, pos):
    """pos[t] — t kun yopilishida olingan pozitsiya, t+1 kun daromadini oladi."""
    p = pos.shift(1).fillna(0.0)
    tc = p.diff().abs().fillna(0.0) * COST(price.shift(1).reindex(R.index).ffill().bfill())
    return (p * R.g - tc)

def stats_curve(net):
    cum = net.cumsum(); yrs = (net.index[-1] - net.index[0]).days / 365.25
    dd = float((cum - cum.cummax()).min())
    return dict(annual=fmt(net.sum() / yrs * 100, 2), sharpe=fmt(net.mean() / net.std() * np.sqrt(252), 2), maxdd=fmt(dd * 100, 1))

def test_D(R, price, label):
    out = {}; bh = R.g
    out['buyhold'] = stats_curve(bh)
    sma = price.rolling(200).mean()
    for L in (21, 63, 126, 252):
        tr = R.g.rolling(L).sum()
        for kind in ('longshort', 'longonly'):
            pos = np.sign(tr) if kind == 'longshort' else (tr > 0).astype(float)
            pos = pos.where(tr.notna(), 0.0)
            net = equity_pos(R, price, pos).iloc[L:]
            d = stats_curve(net); d['t'] = fmt(tstat(net.values)[3], 2)
            d['flips'] = int((pos.diff().abs() > 0).sum()); d['inmkt'] = fmt((pos != 0).mean(), 2)
            sp = per(net.index); d['split_bp'] = {k: fmt(net[m].mean() * 1e4, 2) for k, m in sp.items() if m.sum() > 60}
            d['split_t'] = {k: fmt(tstat(net[m].values)[3], 2) for k, m in sp.items() if m.sum() > 60}
            out[f'L{L}_{kind}'] = d
    pos = (price > sma).astype(float).where(sma.notna(), 0.0)
    net = equity_pos(R, price, pos).iloc[200:]
    d = stats_curve(net); d['t'] = fmt(tstat(net.values)[3], 2); d['flips'] = int((pos.diff().abs() > 0).sum()); d['inmkt'] = fmt((pos != 0).mean(), 2)
    sp = per(net.index); d['split_bp'] = {k: fmt(net[m].mean() * 1e4, 2) for k, m in sp.items() if m.sum() > 60}; d['split_t'] = {k: fmt(tstat(net[m].values)[3], 2) for k, m in sp.items() if m.sum() > 60}
    out['sma200_longonly'] = d
    # buy&hold bir xil davr uchun solishtirma (t va davrlar)
    sp = per(bh.index); out['buyhold']['t'] = fmt(tstat(bh.values)[3], 2); out['buyhold']['split_bp'] = {k: fmt(bh[m].mean() * 1e4, 2) for k, m in sp.items()}
    best = max((k for k in out if k != 'buyhold'), key=lambda k: out[k]['sharpe'] or -9)
    print(f"[D] {label}: buy&hold Sharpe {out['buyhold']['sharpe']}, yiliga {out['buyhold']['annual']}%, maxDD {out['buyhold']['maxdd']}% | eng yaxshisi {best}: Sharpe {out[best]['sharpe']}, yiliga {out[best]['annual']}%, maxDD {out[best]['maxdd']}%")
    return out

RES['D'] = test_D(RT, PT.g, 'Twelve Data kunlik oltin (2007–2026)')

# ---------- E: qoldiq (omillar izohlamagan harakat) ----------
def test_E(R, label, win=500):
    n = len(R); fit = np.full(n, np.nan); res = np.full(n, np.nan)
    Xm = R[X_COLS].values; y = R.g.values
    for k in range(win, n):
        b, _, _, _ = ols(y[k - win:k], Xm[k - win:k]); fit[k] = b[0] * 0 + Xm[k] @ b[1:]; res[k] = y[k] - (b[0] + Xm[k] @ b[1:])
    ok = ~np.isnan(res); ok[-1] = False
    nx = np.r_[res[1:], np.nan]; ny = np.r_[y[1:], np.nan]
    m = ok & ~np.isnan(ny)
    out = {}
    for nm, v in (('residual', res), ('fitted', fit)):
        r, t, nn = corr_t(v[m], ny[m]); out[nm] = dict(corr=fmt(r, 4), t=fmt(t, 2), n=int(nn))
        out[nm]['split'] = {k: fmt(np.corrcoef(v[m & mk], ny[m & mk])[0, 1], 4) for k, mk in per(R.index).items() if (m & mk).sum() > 60}
    print(f"[E] {label}: ertangi daromad bilan korrelyatsiya — qoldiq {out['residual']['corr']} (t {out['residual']['t']}), omil-izohlangan qism {out['fitted']['corr']} (t {out['fitted']['t']})")
    return out

RES['E'] = test_E(RT, 'Twelve Data kunlik oltin')

# ---------- H: robot setaplari ----------
def ema_trend(s, a=20, b=50):
    return (s.ewm(span=a, adjust=False).mean() > s.ewm(span=b, adjust=False).mean()).astype(int) * 2 - 1     # +1 yuqoriga, -1 pastga

def test_H():
    wp = os.environ.get('WALK', '/tmp/walk_full.json')
    if not os.path.exists(wp): print('[H] WALK fayli yoʻq — oʻtkazib yuborildi'); return None
    W = pd.DataFrame(json.load(open(wp))); W = W[W.R.notna()].copy()
    et = pd.to_datetime(W.created, unit='ms', utc=True).dt.tz_convert('America/New_York')
    W['date'] = et.dt.tz_localize(None).dt.normalize(); W['hr'] = et.dt.hour; W['yr'] = et.dt.year
    W['d'] = np.where(W.dir == 'buy', 1, -1)
    Pd = PT.copy()
    tr = {k: ema_trend(Pd[k]) for k in ('u', 't', 's', 'g')}
    idx = Pd.index
    def at(s, date, hr):
        # setap vaqtida maʼlum boʻlgan oxirgi AQSh yopilishi: soat >= 16 boʻlsa — shu kun, aks holda oldingi kun
        j = idx.searchsorted(date, side='right' if hr >= 16 else 'left') - 1
        return s.iloc[j] if j >= 0 else 0
    for k in tr: W['tr_' + k] = [at(tr[k], d, h) for d, h in zip(W.date, W.hr)]
    W['sp'] = np.where(W.yr <= 2023, 'train', np.where(W.yr == 2024, 'val', 'final'))      # robot setaplari 2020-dan: davrlar research/gold bilan bir xil (2020–23 / 2024 / 2025–26)
    out = {'n': int(len(W)), 'meanR': fmt(W.R.mean(), 4)}
    W['mon'] = W.date.dt.to_period('M').astype(str)
    def cmp(mask_a, mask_b):
        a, b = W.R[mask_a], W.R[mask_b]
        if len(a) < 5 or len(b) < 5: return dict(n_a=int(len(a)), n_b=int(len(b)), R_a=None, R_b=None, diff=None, t=None, t_cl=None)
        d = a.mean() - b.mean(); se = np.sqrt(a.var(ddof=1) / len(a) + b.var(ddof=1) / len(b))
        # oylar boʻyicha klaster-ishonchli t: bir oyning setaplari bir-biriga bogʻliq (trend holati oylar davomida oʻzgarmaydi)
        sel = W[mask_a | mask_b].copy(); sel['x'] = mask_a[mask_a | mask_b].astype(float).values; sel['y'] = sel.R - sel.R.mean()
        xc = sel.x - sel.x.mean(); bhat = (xc * sel.y).sum() / (xc ** 2).sum(); u = sel.y - bhat * xc
        g = (xc * u).groupby(sel.mon).sum(); se_cl = np.sqrt((g ** 2).sum()) / (xc ** 2).sum()
        return dict(n_a=int(len(a)), R_a=fmt(a.mean(), 4), n_b=int(len(b)), R_b=fmt(b.mean(), 4), diff=fmt(d, 4), t=fmt(d / se, 2), t_cl=fmt(bhat / se_cl, 2), clusters=int(sel.mon.nunique()))
    # dollar: BUY va dollar pastga / SELL va dollar tepaga = mos
    for key, sign, nm in (('u', -1, 'dollar'), ('t', +1, 'real_foiz')):
        agree = (W['tr_' + key] * sign) == W.d
        r = cmp(agree, ~agree); r['by_split'] = {k: cmp(agree & (W.sp == k), ~agree & (W.sp == k)) for k in ('train', 'val', 'final')}
        out[nm] = r
        print(f"[H] {nm}: mos {r['n_a']} ta R={r['R_a']}, mos emas {r['n_b']} ta R={r['R_b']}, farq {r['diff']} (t {r['t']}, oylar boʻyicha klaster t {r['t_cl']}, {r['clusters']} oy) | davrlar: " + ', '.join(f"{k} {v['diff']} (t {v['t']}, klaster {v['t_cl']})" for k, v in r['by_split'].items()))
    # ikkalasi mos / ikkalasi qarshi
    both = ((W.tr_u * -1) == W.d) & ((W.tr_t) == W.d); none = ((W.tr_u * -1) != W.d) & ((W.tr_t) != W.d)
    out['ikkalasi'] = cmp(both, none)
    print(f"[H] ikkalasi mos {out['ikkalasi']['n_a']} ta R={out['ikkalasi']['R_a']} | ikkalasi qarshi {out['ikkalasi']['n_b']} ta R={out['ikkalasi']['R_b']} (t {out['ikkalasi']['t']})")
    # xavf trendi: SPY yuqoriga / pastga — oltin setaplari natijasi
    up = W.tr_s == 1
    out['xavf'] = cmp(up, ~up); print(f"[H] SPY trendi tepaga {out['xavf']['n_a']} ta R={out['xavf']['R_a']} / pastga {out['xavf']['n_b']} ta R={out['xavf']['R_b']} (t {out['xavf']['t']})")
    return out

RES['H'] = test_H()
dump('drivers', RES)
print('yozildi: out/drivers.json')
