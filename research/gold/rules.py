"""2) Qoidalar zoʻri: oldindan belgilangan gipotezalar, Judas (supurib qaytish), diapazon breakout, momentum tarmogʻi,
   hafta oxiri gap, FOMC, kunlik trend. Hammasi spreddan keyin, davrlar (train/val/final) boʻyicha.
   DATA=… python3 rules.py [bolim …]   (boʻlimlar: hyp judas brk mom gap fomc trend; boʻsh = hammasi)  →  out/rules.json"""
import sys
from common import *

ONLY = set(sys.argv[1:])
want = lambda k: not ONLY or k in ONLY
df = bars('M15'); S = session_table(df)
RES = json.load(open(os.path.join(OUT, 'rules.json'))) if os.path.exists(os.path.join(OUT, 'rules.json')) else {}

# ---------------------------------------------------------------- 1) gipotezalar (belgi * natija)
def hyp(name, sig, out, store):
    d = np.sign(sig); pnl = d * out; ok = pnl.notna(); x = pnl[ok]; net = x - S.cost[ok]
    g = summ(x, x.index); n_ = summ(net, net.index)
    rng = np.random.default_rng(1); o = out[ok].values; dd = d[ok].values; yy = x.index.year.values
    obs = (dd * o).mean(); cnt = 0; B = 2000; ix = [np.where(yy == y)[0] for y in np.unique(yy)]
    for _ in range(B):
        sh = dd.copy()
        for q in ix: sh[q] = rng.permutation(sh[q])
        cnt += (sh * o).mean() >= obs
    p = (cnt + 1) / (B + 1)
    print(f"{name:42s} n={g['n']:4d} gross={g['mean']:6.2f} (t={g['t']:5.2f}) net={n_['mean']:6.2f} (t={n_['t']:5.2f}) hit={g['hit']:.3f} | tr={n_['train']['mean']:6.2f} va={n_['val']['mean']:6.2f} fi={n_['final']['mean']:6.2f} | yil+ {n_['ypos']}/{n_['ytot']} | perm p={p:.3f}")
    store[name] = dict(n=g['n'], gross=g['mean'], gross_t=g['t'], net=n_['mean'], net_t=n_['t'], hit=g['hit'], tr=n_['train']['mean'], va=n_['val']['mean'], fi=n_['final']['mean'], ypos=n_['ypos'], ytot=n_['ytot'], perm_p=round(p, 4))

if want('hyp'):
    print('=== Gipotezalar (spreddan keyin; perm p — signal belgisini yil ichida aralashtirish, 2000 marta) ===')
    S['alon'] = L(S.n8, S.a0); S['on08'] = L(S.n8, S.prev_close); S['asia'] = L(S.e3, S.a0); S['lon'] = L(S.n8, S.e3)
    S['nyam'] = L(S.n12, S.n8); S['nyd'] = L(S.close, S.n8); S['nypm'] = L(S.close, S.n12)
    S['prevfull'] = L(S.close, S.open).shift(1); S['prevny'] = S.nyd.shift(1)
    S['first30'] = L(S.a30, S.a0); S['last30'] = L(S.close, S.c1630); S['am30'] = L(S.n0830, S.n8)
    S['ny_sofar'] = L(S.c1630, S.n8); S['rest'] = L(S.c1630, S.n0830); S['rest12'] = L(S.n12, S.n0830)
    H = {}
    hyp('H1 Osiyo+London -> NY ertalab (08-12)', S.alon, S.nyam, H)
    hyp('H2 Osiyo+London -> NY kuni (08-17)', S.alon, S.nyd, H)
    hyp('H3 Osiyo -> London (03-08)', S.asia, S.lon, H)
    hyp('H4 oldingi seans -> Osiyo', S.prevfull, S.asia, H)
    hyp('H5 1-chi yarim soat (18:00) -> oxirgi yarim soat', S.first30, S.last30, H)
    hyp('H6 08:00-16:30 -> oxirgi yarim soat', S.ny_sofar, S.last30, H)
    hyp('H7 NY 08:00-08:30 -> 08:30-16:30 (kesishmaydi)', S.am30, S.rest, H)
    hyp('H8 NY ertalab -> NY tushdan keyin', S.nyam, S.nypm, H)
    hyp('H9 Osiyo -> NY kuni', S.asia, S.nyd, H)
    hyp('H10 oldingi kun -> NY kuni', S.prevfull, S.nyd, H)
    sd = S.alon.std()
    for thr in (0.5, 1.0): hyp(f'H1 faqat |Osiyo+London|>{thr}sd', S.alon.where(S.alon.abs() > thr * sd), S.nyam, H)
    RES['hyp'] = H

# ---------------------------------------------------------------- 2) Judas va breakout (diapazon: Osiyo 18:00-03:00 yoki London 03:00-08:00)
df['atr'] = pd.concat([df.h - df.l, (df.h - df.c.shift(1)).abs(), (df.l - df.c.shift(1)).abs()], axis=1).max(axis=1).rolling(14).mean().shift(1)
def rng_trades(rng_lo, rng_hi, win_lo, win_hi, exit_sm, mode, tp, sl_mode='opp', confirm_n=4):
    out = []
    for d, g in df.groupby('tday'):
        sm = g.sm.values
        if len(g) < 60: continue
        ia = (sm >= rng_lo) & (sm < rng_hi)
        if ia.sum() < (rng_hi - rng_lo) / 15 * 0.8: continue
        AH = g.h.values[ia].max(); AL = g.l.values[ia].min(); W = AH - AL
        if W <= 0: continue
        o, h, l, c = g.o.values, g.h.values, g.l.values, g.c.values
        iw = np.where((sm >= win_lo) & (sm < win_hi))[0]; ex = np.where(sm >= exit_sm)[0]
        if len(iw) < 4 or len(ex) == 0: continue
        iex = ex[0]; tr = None
        if mode == 'fade':
            sh = sl_ = None; kh = kl = None
            for k in iw:
                if k >= iex: break
                if sh is None and h[k] > AH: sh, kh = h[k], k
                elif sh is not None: sh = max(sh, h[k])
                if sl_ is None and l[k] < AL: sl_, kl = l[k], k
                elif sl_ is not None: sl_ = min(sl_, l[k])
                if sh is not None and kh <= k <= kh + confirm_n and c[k] < AH: tr = ('S', k + 1, sh); break
                if sl_ is not None and kl <= k <= kl + confirm_n and c[k] > AL: tr = ('L', k + 1, sl_); break
        else:
            for k in iw:
                if k + 1 >= iex: break
                if c[k] > AH: tr = ('L', k + 1, None); break
                if c[k] < AL: tr = ('S', k + 1, None); break
        if tr is None or tr[1] >= iex: continue
        side, ke, ext = tr; entry = o[ke]
        if mode == 'fade':
            sl = ext; risk = (sl - entry) if side == 'S' else (entry - sl)
            tpp = (AH - W / 2 if side == 'S' else AL + W / 2) if tp == 'mid' else (entry - float(tp) * risk if side == 'S' else entry + float(tp) * risk)
            if risk <= 0.2 or (side == 'S' and tpp >= entry) or (side == 'L' and tpp <= entry): continue
        else:
            a = g.atr.values[ke] if np.isfinite(g.atr.values[ke]) else W / 6
            sl = (AL if side == 'L' else AH) if sl_mode == 'opp' else (entry - 1.5 * a if side == 'L' else entry + 1.5 * a)
            risk = (entry - sl) if side == 'L' else (sl - entry)
            if risk <= 0.3: continue
            tpp = None if tp is None else (entry + tp * risk if side == 'L' else entry - tp * risk)
        xp = None
        for k in range(ke, iex):
            if side == 'L':
                if l[k] <= sl: xp = sl; break
                if tpp is not None and h[k] >= tpp: xp = tpp; break
            else:
                if h[k] >= sl: xp = sl; break
                if tpp is not None and l[k] <= tpp: xp = tpp; break
        if xp is None: xp = o[iex]
        pnl = (xp - entry) if side == 'L' else (entry - xp)
        out.append((d, pnl - SPREAD, (pnl - SPREAD) / risk))
    return pd.DataFrame(out, columns=['d', 'net', 'R']).set_index('d')
def rsum(label, T, store):
    if len(T) < 20: return
    n, m, s, t = tstat(T.net.values); nr, mr, sr, tr_ = tstat(T.R.values); sp = split_of(T.index)
    ys = T.groupby(T.index.year).R.mean()
    r = dict(n=int(n), win=round(float((T.net > 0).mean()), 3), net_usd=round(float(m), 2), t_usd=round(float(t), 2), avgR=round(float(mr), 3), t_R=round(float(tr_), 2),
             tr=round(float(T.R[sp == 'train'].mean()), 3), va=round(float(T.R[sp == 'val'].mean()), 3), fi=round(float(T.R[sp == 'final'].mean()), 3), ypos=int((ys > 0).sum()), ytot=int(len(ys)))
    print(f"{label:46s} n={r['n']:4d} win={r['win']:.3f} net$={r['net_usd']:6.2f} t={r['t_usd']:5.2f} avgR={r['avgR']:6.3f} t={r['t_R']:5.2f} | tr/va/fi {r['tr']:5.2f}/{r['va']:5.2f}/{r['fi']:5.2f} | yil+ {r['ypos']}/{r['ytot']}")
    store[label] = r
if want('judas'):
    print('\n=== Judas: diapazonni supurib qaytish (FADE), spreddan keyin ===')
    J = {}
    for nm, args in [('Osiyo->London', (0, 540, 540, 840, 840)), ('London->NY ertalab', (540, 840, 840, 1080, 1080))]:
        for tp in ('mid', 'far' if False else '1', '2'):
            for cn in (1, 4): rsum(f'{nm} FADE tp={tp} tasdiq={cn}', rng_trades(*args, 'fade', tp, confirm_n=cn), J)
    RES['judas'] = J
if want('brk'):
    print('\n=== Breakout davomi (diapazon tashqarisida birinchi yopilish) ===')
    B = {}
    for nm, args in [('Osiyo->London+NY(12:00)', (0, 540, 540, 1080, 1080)), ('London->NY(12:00)', (540, 840, 840, 1080, 1080))]:
        for slm, tp in [('opp', 1.5), ('opp', None), ('atr', 1.5), ('atr', None)]: rsum(f'{nm} BRK sl={slm} tp={tp}', rng_trades(*args, 'brk', tp, slm), B)
    RES['brk'] = B

# ---------------------------------------------------------------- 3) momentum tarmogʻi (hodisaga asoslangan, bitta pozitsiya, spred+sirpanish)
if want('mom'):
    print('\n=== Momentum tarmogʻi: oxirgi L sham (σ-normallashgan) > k  =>  H sham ushlash; tungi tanaffusgacha ===')
    t_ = df.t.values.astype('int64'); o_ = df.o.values; c_ = df.c.values; n_ = len(df); lc = np.log(c_); yr_ = df.et.dt.year.values
    gnext = np.append(np.diff(t_), 10 ** 9); is_last = gnext > 1800
    def mom(Lb, k, Hh):
        r = np.full(n_, np.nan); r[Lb:] = lc[Lb:] - lc[:-Lb]
        sig = pd.Series(r).rolling(2000, min_periods=500).std().shift(1).values; z = r / sig
        cand = np.where((np.abs(z) > k) & np.isfinite(z))[0]; out = []; busy = -1
        for i in cand:
            if i <= busy or i + 2 >= n_ or t_[i] - t_[i - Lb] != Lb * 900 or gnext[i] > 1800: continue
            d = 1 if z[i] > 0 else -1; ke = i + 1; entry = o_[ke]; end = min(n_ - 1, i + Hh); j = ke
            while j < end and not is_last[j]: j += 1
            end = j; net = d * (c_[end] - entry) - SPREAD - 0.1
            out.append((1e4 * net / entry, yr_[ke])); busy = end
        return np.array(out)
    G = []
    for Lb in (16, 32, 64):
        for Hh in (16, 32, 64):
            for k in (0.75, 1.0, 1.5, 2.0):
                a = mom(Lb, k, Hh)
                if len(a) < 100: continue
                x = a[:, 0]; t = x.mean() / (x.std(ddof=1) / np.sqrt(len(x)))
                G.append(dict(L=Lb, H=Hh, k=k, n=int(len(x)), net_bp=round(float(x.mean()), 2), t=round(float(t), 2)))
    Gd = pd.DataFrame(G); print(Gd.sort_values('t', ascending=False).head(6).to_string(index=False))
    print('sozlamalar:', len(Gd), ' net>0:', int((Gd.net_bp > 0).sum()), ' t>2:', int((Gd.t > 2).sum()), ' oʻrtacha t:', round(float(Gd.t.mean()), 2))
    RES['mom'] = dict(n=int(len(Gd)), pos=int((Gd.net_bp > 0).sum()), t2=int((Gd.t > 2).sum()), mean_t=round(float(Gd.t.mean()), 2), best=Gd.sort_values('t', ascending=False).head(3).to_dict('records'))

# ---------------------------------------------------------------- 4) hafta oxiri gap
if want('gap'):
    print('\n=== Hafta oxiri gap: yopilishini kutish (fade), spreddan keyin ===')
    S['p_h1'] = slot_open(df, 60).reindex(S.index); S['p_h3'] = slot_open(df, 180).reindex(S.index)
    S['gapbp'] = L(S.open, S.prev_close); wk = S[S.gapdays >= 3]
    Gp = {'n_weekends': int(len(wk)), 'gap_sd_bp': round(float(wk.gapbp.std()), 1), 'gap_mean_bp': round(float(wk.gapbp.mean()), 2)}
    for thr in (10, 20):
        x = wk[wk.gapbp.abs() > thr]
        for hz, col in (('+1h', 'p_h1'), ('+3h', 'p_h3'), ('+14h(08:00)', 'n8')):
            fade = -np.sign(x.gapbp) * L(x[col], x.open) - x.cost; r = summ(fade, x.index)
            print(f"gap>{thr}bp {hz:12s} n={r['n']:3d} fade net={r['mean']:6.2f}bp t={r['t']:5.2f} | " + ' '.join(f"{k}:{r[k]['mean']:6.2f}(n{r[k]['n']})" for k in ('train', 'val', 'final')))
            Gp[f'gap{thr}_{hz}'] = dict(n=r['n'], net=r['mean'], t=r['t'], tr=r['train']['mean'], va=r['val']['mean'], fi=r['final']['mean'])
    RES['gap'] = Gp

# ---------------------------------------------------------------- 5) FOMC (Fed taqvimi: federalreserve.gov/monetarypolicy/fomccalendars.htm; 2020 — rejali yigʻilishlar)
FOMC = """2020-01-29 2020-04-29 2020-06-10 2020-07-29 2020-09-16 2020-11-05 2020-12-16 2021-01-27 2021-03-17 2021-04-28 2021-06-16 2021-07-28 2021-09-22 2021-11-03 2021-12-15
2022-01-26 2022-03-16 2022-05-04 2022-06-15 2022-07-27 2022-09-21 2022-11-02 2022-12-14 2023-02-01 2023-03-22 2023-05-03 2023-06-14 2023-07-26 2023-09-20 2023-11-01 2023-12-13
2024-01-31 2024-03-20 2024-05-01 2024-06-12 2024-07-31 2024-09-18 2024-11-07 2024-12-18 2025-01-29 2025-03-19 2025-05-07 2025-06-18 2025-07-30 2025-09-17 2025-10-29 2025-12-10
2026-01-28 2026-03-18 2026-04-29 2026-06-17 2026-07-29 2026-09-16 2026-10-28 2026-12-09""".split()
if want('fomc'):
    print('\n=== FOMC (14:00 ET bayonot) ===')
    for k, m in dict(p1345=1185, p1400=1200, p1415=1215, p1600=1320).items(): S[k] = slot_open(df, m).reindex(S.index)
    S['fomc'] = S.index.isin(pd.to_datetime(FOMC) - pd.Timedelta(days=1))
    S['r1'] = L(S.p1415, S.p1400); S['post'] = L(S.p1600, S.p1415); S['post2'] = L(S.close, S.p1415)
    F = S[S.fomc]; N = S[~S.fomc]
    fm = dict(n=int(len(F)), move_fomc=round(float(F.r1.abs().mean()), 1), move_other=round(float(N.r1.abs().mean()), 1))
    for tgt in ('post', 'post2'):
        net = np.sign(F.r1) * F[tgt] - F.cost; n, m, s, t = tstat(net.dropna().values); fm[tgt] = dict(net=round(float(m), 2), t=round(float(t), 2))
    print(fm); RES['fomc'] = fm

# ---------------------------------------------------------------- 6) kunlik trend (savdo kunlari), spred + swap bilan
if want('trend'):
    print('\n=== Kunlik trend tizimlari (savdo kuni; spred + 4%/yil swap) ===')
    D = daily(df); T = {'Buy&Hold': equity(D, pd.Series(1.0, index=D.index))}
    for N, X in ((20, 10), (55, 20), (100, 50)): T[f'Donchian {N}/{X} uzun'] = equity(D, donch(D, N, X))
    T['Narx>SMA100 uzun'] = equity(D, (D.c > D.c.rolling(100).mean()).astype(float))
    T['TSMOM120 uzun'] = equity(D, (D.c.pct_change(120) > 0).astype(float))
    for k, v in T.items(): print(f"{k:22s} yillik={v['annual']:5.1f}% Sharpe={v['sharpe']:5.2f} maxDD={v['maxdd']:6.1f}% pozitsiyada={v['inmkt']:.2f} kirishlar={v['entries']} | " + ' '.join(f"{y%100}:{p:5.0f}%" for y, p in v['years'].items()))
    RES['trend'] = T
    D.to_pickle(os.path.join(OUT, 'D.pkl'))
dump('rules', RES)
