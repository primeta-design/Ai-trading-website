'use strict';
// Strategiyalar laboratoriyasi: foydalanuvchi bergan roʻyxatdagi HAR BIR strategiya — yo alohida qoida (detektor), yo boshqasining aynan oʻzi (=),
// yo nega sinab boʻlmasligi (!sabab). Har biri tarixda alohida, bir xil sharoitda sinaladi; ballga faqat «isbotlangan»lari qoʻshiladi.
const C = require('./core'), { D } = require('./det');
const FAM = ['pa', 'ict', 'smc', 'ind', 'fib', 'harm', 'chart', 'vol', 'liq', 'trend', 'mr', 'news', 'ses', 'quant', 'other'];
const NEWS = ['News Trading', 'NFP Trading', 'CPI Trading', 'FOMC Trading', 'Interest Rate Decision Trading', 'GDP News Trading', 'Employment Data Trading', 'Inflation Trading', 'Central Bank Policy Trading', 'Fundamental Trend Following', 'Economic Surprise Strategy'];
// [boʻlim, nom (roʻyxatdagidek), detektor | '=boshqa,..' | '!sabab', bayroqlar: v — hajm kerak, p — juftlik instrument kerak]
const LIST = [
  ['pa', 'Support & Resistance', 'pa_sr'], ['pa', 'Trendline Trading', 'pa_tl'], ['pa', 'Breakout Trading', 'pa_bo'], ['pa', 'False Breakout', 'pa_fbo'], ['pa', 'Pullback Trading', 'pa_pb'], ['pa', 'Retest Trading', 'pa_rt'], ['pa', 'Reversal Trading', 'pa_rev'], ['pa', 'Rejection Trading', 'pa_rej'], ['pa', 'Candlestick Pattern Trading', 'pa_cdl'], ['pa', 'Engulfing Strategy', 'pa_eng'], ['pa', 'Pin Bar Strategy', 'pa_pin'], ['pa', 'Inside Bar Strategy', 'pa_ib'], ['pa', 'Outside Bar Strategy', 'pa_obar'], ['pa', 'Break and Retest', '=pa_rt'], ['pa', 'Range Trading', 'pa_rng'], ['pa', 'Channel Trading', 'pa_ch'], ['pa', 'Momentum Trading', 'pa_mom'], ['pa', 'Compression Trading', 'pa_cmp'], ['pa', 'Volatility Expansion', 'pa_vex'], ['pa', 'Market Structure Trading', '=smc_bos'],
  ['ict', 'Fair Value Gap (FVG)', 'ict_fvg'], ['ict', 'Inverse Fair Value Gap (IFVG)', 'ict_ifvg'], ['ict', 'Order Block (OB)', 'ict_ob'], ['ict', 'Breaker Block', 'ict_brk'], ['ict', 'Mitigation Block', 'ict_mit'], ['ict', 'Rejection Block', 'ict_rjb'], ['ict', 'Liquidity Sweep', 'ict_sw'], ['ict', 'Buy Side Liquidity (BSL)', 'ict_bsl'], ['ict', 'Sell Side Liquidity (SSL)', 'ict_ssl'], ['ict', 'Liquidity Grab', '=ict_sw'], ['ict', 'Judas Swing', 'ict_judas'], ['ict', 'Market Structure Shift (MSS)', 'ict_mss'], ['ict', 'Change in State of Delivery (CISD)', 'ict_cisd'], ['ict', 'Break of Structure (BOS)', '=smc_bos'], ['ict', 'Optimal Trade Entry (OTE)', 'ict_ote'], ['ict', 'Power of Three (PO3)', 'ict_po3'], ['ict', 'Silver Bullet', 'ict_sb'], ['ict', 'ICT Unicorn Model', 'ict_uni'], ['ict', 'ICT 2022 Model', 'ict_2022'], ['ict', 'ICT Kill Zones', 'ict_kz'], ['ict', 'ICT Macro Times', 'ict_macro'], ['ict', 'SMT Divergence', 'ict_smt', 'p'], ['ict', 'Displacement Trading', 'ict_disp'], ['ict', 'Consequent Encroachment (CE)', 'ict_ce'], ['ict', 'Balanced Price Range (BPR)', 'ict_bpr'], ['ict', 'Premium & Discount', 'ict_pd'], ['ict', 'Daily Bias', 'ict_dbias'], ['ict', 'Weekly Bias', 'ict_wbias'], ['ict', 'NWOG (New Week Opening Gap)', 'ict_nwog'], ['ict', 'NDOG (New Day Opening Gap)', 'ict_ndog'],
  ['smc', 'Order Block Trading', '=ict_ob'], ['smc', 'Breaker Block Trading', '=ict_brk'], ['smc', 'Mitigation Block Trading', '=ict_mit'], ['smc', 'Fair Value Gap Trading', '=ict_fvg'], ['smc', 'Liquidity Pool Trading', '=liq_eqh,liq_eql'], ['smc', 'Liquidity Sweep', '=ict_sw'], ['smc', 'BOS Strategy', 'smc_bos'], ['smc', 'CHoCH Strategy', 'smc_choch'], ['smc', 'MSS Strategy', '=ict_mss'], ['smc', 'Supply & Demand', 'smc_sd'], ['smc', 'Premium & Discount Zones', '=ict_pd'], ['smc', 'Inducement Trading', 'smc_idm'], ['smc', 'Internal Liquidity', '=smc_idm'], ['smc', 'External Liquidity', '=ict_bsl,ict_ssl'], ['smc', 'Equal Highs & Equal Lows', '=liq_eqh,liq_eql'], ['smc', 'Smart Money Reversal', 'smc_rev'], ['smc', 'Displacement Strategy', '=ict_disp'], ['smc', 'Institutional Order Flow', 'smc_iof'],
  ['ind', 'EMA Crossover', 'ind_emax'], ['ind', 'SMA Crossover', 'ind_smax'], ['ind', 'Golden Cross', 'ind_gc'], ['ind', 'Death Cross', 'ind_dc'], ['ind', 'EMA Pullback', 'ind_emapb'], ['ind', 'MA Ribbon', 'ind_rib'], ['ind', '200 EMA Trend Strategy', 'ind_e200'], ['ind', '50/200 MA Strategy', 'ind_5020'], ['ind', 'RSI Overbought/Oversold', 'ind_rsiob'], ['ind', 'RSI Divergence', 'ind_rsidiv'], ['ind', 'RSI Hidden Divergence', 'ind_rsihd'], ['ind', 'RSI Trendline Break', 'ind_rsitl'], ['ind', 'RSI 50-Level Strategy', 'ind_rsi50'], ['ind', 'RSI Failure Swing', 'ind_rsifs'], ['ind', 'MACD Crossover', 'ind_macdx'], ['ind', 'MACD Divergence', 'ind_macddiv'], ['ind', 'MACD Histogram Strategy', 'ind_macdh'], ['ind', 'MACD Zero-Line Cross', 'ind_macd0'], ['ind', 'Bollinger Bands Squeeze', 'ind_bbsq'], ['ind', 'Bollinger Bands Breakout', 'ind_bbbo'], ['ind', 'Bollinger Bands Mean Reversion', 'ind_bbmr'], ['ind', 'Bollinger Bands Walking the Band', 'ind_bbwalk'], ['ind', 'Stochastic Oscillator', 'ind_stoch'], ['ind', 'Stochastic RSI', 'ind_srsi'], ['ind', 'ADX Trend Strength', 'ind_adx'], ['ind', 'Ichimoku Cloud', 'ind_ichi'], ['ind', 'Parabolic SAR', 'ind_psar'], ['ind', 'Supertrend', 'ind_st'], ['ind', 'VWAP Trading', 'ind_vwap'], ['ind', 'Anchored VWAP', 'ind_avwap'], ['ind', 'ATR-Based Trading', 'ind_atr'], ['ind', 'CCI Strategy', 'ind_cci'], ['ind', 'Williams %R', 'ind_wr'], ['ind', 'Donchian Channel', 'ind_don'], ['ind', 'Keltner Channel', 'ind_kc'], ['ind', 'OBV Strategy', 'ind_obv', 'v'], ['ind', 'MFI Strategy', 'ind_mfi', 'v'], ['ind', 'Fibonacci Indicator Strategy', '=fib_ret'],
  ['fib', 'Fibonacci Retracement', 'fib_ret'], ['fib', 'Fibonacci Extension', 'fib_ext'], ['fib', 'Fibonacci Projection', 'fib_proj'], ['fib', 'Fibonacci Golden Pocket', 'fib_gp'], ['fib', 'Fibonacci 0.618 Strategy', 'fib_618'], ['fib', 'Fibonacci Confluence', 'fib_conf'], ['fib', 'Fibonacci Trend Continuation', 'fib_tc'], ['fib', 'Fibonacci Harmonic Patterns', 'harm_all'],
  ['harm', 'Gartley Pattern', 'harm_gartley'], ['harm', 'Bat Pattern', 'harm_bat'], ['harm', 'Butterfly Pattern', 'harm_butterfly'], ['harm', 'Crab Pattern', 'harm_crab'], ['harm', 'Deep Crab Pattern', 'harm_deepcrab'], ['harm', 'Shark Pattern', 'harm_shark'], ['harm', 'Cypher Pattern', 'harm_cypher'], ['harm', 'AB=CD Pattern', 'harm_abcd'], ['harm', 'Three Drives Pattern', 'harm_3d'],
  ['chart', 'Head and Shoulders', 'ch_hs'], ['chart', 'Inverse Head and Shoulders', 'ch_ihs'], ['chart', 'Double Top', 'ch_dt'], ['chart', 'Double Bottom', 'ch_db'], ['chart', 'Triple Top', 'ch_tt'], ['chart', 'Triple Bottom', 'ch_tb'], ['chart', 'Ascending Triangle', 'ch_at'], ['chart', 'Descending Triangle', 'ch_dtri'], ['chart', 'Symmetrical Triangle', 'ch_st'], ['chart', 'Rising Wedge', 'ch_rw'], ['chart', 'Falling Wedge', 'ch_fw'], ['chart', 'Bull Flag', 'ch_bf'], ['chart', 'Bear Flag', 'ch_bef'], ['chart', 'Bullish Pennant', 'ch_bp'], ['chart', 'Bearish Pennant', 'ch_bep'], ['chart', 'Rectangle Pattern', 'ch_rect'], ['chart', 'Cup and Handle', 'ch_cup'], ['chart', 'Inverse Cup and Handle', 'ch_icup'], ['chart', 'Rounding Bottom', 'ch_rb'], ['chart', 'Diamond Pattern', 'ch_dia'],
  ['vol', 'Volume Spread Analysis (VSA)', 'vol_vsa', 'v'], ['vol', 'Volume Profile', '=vol_poc,vol_vahl,vol_hvn,vol_lvn'], ['vol', 'Fixed Range Volume Profile', 'vol_frvp', 'v'], ['vol', 'Visible Range Volume Profile', 'vol_vrvp', 'v'], ['vol', 'Point of Control (POC)', 'vol_poc', 'v'], ['vol', 'Value Area High/Low (VAH/VAL)', 'vol_vahl', 'v'], ['vol', 'High Volume Node (HVN)', 'vol_hvn', 'v'], ['vol', 'Low Volume Node (LVN)', 'vol_lvn', 'v'], ['vol', 'Cumulative Volume Delta (CVD)', '!flow'], ['vol', 'Delta Divergence', '!flow'], ['vol', 'Volume Climax', 'vol_clim', 'v'], ['vol', 'Absorption Trading', '=vol_vsa'], ['vol', 'Footprint Chart Trading', '!flow'], ['vol', 'Order Flow Trading', '!flow'], ['vol', 'Market Profile (TPO)', 'vol_tpo'],
  ['liq', 'Buy-Side Liquidity Sweep', '=ict_bsl'], ['liq', 'Sell-Side Liquidity Sweep', '=ict_ssl'], ['liq', 'Equal Highs Liquidity', 'liq_eqh'], ['liq', 'Equal Lows Liquidity', 'liq_eql'], ['liq', 'Previous Day High/Low', 'liq_pd'], ['liq', 'Previous Week High/Low', 'liq_pw'], ['liq', 'Previous Month High/Low', 'liq_pm'], ['liq', 'Asian Session Liquidity', '=ses_asw'], ['liq', 'London Session Liquidity', 'liq_lon'], ['liq', 'New York Session Liquidity', 'liq_ny'], ['liq', 'Stop Hunt Reversal', 'liq_sh'], ['liq', 'Liquidity Inducement', '=smc_idm'], ['liq', 'Internal/External Range Liquidity', '=smc_idm,ict_bsl,ict_ssl'],
  ['trend', 'Moving Average Trend Following', 'tr_ma'], ['trend', 'ADX Trend Following', 'tr_adx'], ['trend', 'Supertrend Strategy', '=ind_st'], ['trend', 'Donchian Channel Breakout', '=ind_don'], ['trend', 'Turtle Trading System', 'tr_turtle'], ['trend', 'Parabolic SAR Trend', '=ind_psar'], ['trend', 'Ichimoku Trend Following', 'tr_ichi'], ['trend', 'Momentum Trend Following', 'tr_mom'], ['trend', 'Higher High / Higher Low', 'tr_hhhl'], ['trend', 'Lower High / Lower Low', 'tr_lhll'],
  ['mr', 'RSI Mean Reversion', 'mr_rsi'], ['mr', 'Bollinger Bands Reversion', '=ind_bbmr'], ['mr', 'VWAP Reversion', 'mr_vwap'], ['mr', 'Z-Score Strategy', 'mr_z'], ['mr', 'Statistical Mean Reversion', 'mr_stat'], ['mr', 'Pairs Trading', '!pair'], ['mr', 'Keltner Channel Reversion', 'mr_kc'], ['mr', 'Moving Average Deviation', 'mr_mad'], ['mr', 'Range Reversion', '=pa_rng'],
  ...NEWS.map(n => ['news', n, '!newsh']), ['news', 'Risk-On / Risk-Off Strategy', '!sent'],
  ['ses', 'Asian Session Breakout', 'ses_asbo'], ['ses', 'London Breakout', 'ses_lbo'], ['ses', 'New York Breakout', 'ses_nybo'], ['ses', 'London Open Strategy', 'ses_lo'], ['ses', 'New York Open Strategy', 'ses_nyo'], ['ses', 'London-New York Overlap', 'ses_ov'], ['ses', 'Asian Range Liquidity Sweep', 'ses_asw'], ['ses', 'Opening Range Breakout (ORB)', 'ses_orb'], ['ses', 'Initial Balance Strategy', 'ses_ib'], ['ses', 'Power Hour Trading', 'ses_ph'],
  ['quant', 'Statistical Arbitrage', '!arb'], ['quant', 'Pairs Trading', '!pair'], ['quant', 'Triangular Arbitrage', '!arb'], ['quant', 'Market Making', '!arb'], ['quant', 'High-Frequency Trading (HFT)', '!arb'], ['quant', 'Algorithmic Trading', '!ml'], ['quant', 'Quantitative Trading', '!ml'], ['quant', 'Machine Learning Trading', '!ml'], ['quant', 'AI-Based Trading', '!ml'], ['quant', 'Neural Network Trading', '!ml'], ['quant', 'Reinforcement Learning', '!ml'], ['quant', 'Sentiment Analysis Trading', '!sent'], ['quant', 'Correlation Trading', '=ict_smt'], ['quant', 'Regression Trading', 'q_reg'], ['quant', 'Cointegration Strategy', '!pair'], ['quant', 'Kalman Filter Strategy', 'q_kal'], ['quant', 'Monte Carlo-Based Trading', '!mc'], ['quant', 'Regime Detection', 'q_regime'], ['quant', 'Volatility Arbitrage', '!opt'], ['quant', 'Options Arbitrage', '!opt'],
  ['other', 'Scalping Strategy', '!robot'], ['other', 'Day Trading Strategy', '!robot'], ['other', 'Swing Trading Strategy', '!excl'], ['other', 'Position Trading', '!excl'], ['other', 'Grid Trading', '!danger'], ['other', 'Martingale Strategy', '!danger'], ['other', 'Anti-Martingale Strategy', '!mm'], ['other', 'DCA (Dollar Cost Averaging)', '!mm'], ['other', 'Pyramiding', '!mm'], ['other', 'Hedging', '!hedge'], ['other', 'Copy Trading', '!copy'], ['other', 'News Scalping', '!newsh'], ['other', 'Momentum Scalping', 'sc_mom'], ['other', 'Breakout Scalping', 'sc_bo'], ['other', 'Reversal Scalping', 'sc_rev'], ['other', 'Range Scalping', 'sc_rng'],
];
// Kanonik detektorlar (har biri bitta marta sinaladi) — nomi roʻyxatdagi birinchi uchragan nomi
const CAT = {}; for (const [fam, name, ref, fl] of LIST) if (/^[a-z]/.test(ref) && !CAT[ref]) CAT[ref] = { id: ref, fam, name, v: fl === 'v', p: fl === 'p' };
const IDS = Object.keys(CAT);
for (const id of IDS) if (!D[id]) throw new Error('detektor yoʻq: ' + id);
// Juftlik (SMT): oltin↔kumush, EUR↔GBP … ; inv — teskari bogʻliqlik (USD/CHF ↔ EUR/USD)
const PARTNER = { XAUUSD: ['XAGUSD', 0], XAGUSD: ['XAUUSD', 0], EURUSD: ['GBPUSD', 0], GBPUSD: ['EURUSD', 0], AUDUSD: ['EURUSD', 0], USDCHF: ['EURUSD', 1], GBPJPY: ['EURJPY', 0], EURJPY: ['GBPJPY', 0], BTCUSD: ['ETHUSD', 0], ETHUSD: ['BTCUSD', 0] };
// Bir savdoning taxminiy xarajati (spred + sirpanish), narx birligida. Kriptoda narxning ulushi.
const COST = { XAUUSD: 0.4, XAGUSD: 0.035, EURUSD: 0.00014, GBPUSD: 0.0002, AUDUSD: 0.00016, USDJPY: 0.018, USDCAD: 0.00022, USDCHF: 0.0002, GBPJPY: 0.035, EURJPY: 0.025 };
const costOf = sym => COST[sym] != null ? COST[sym] : e => e * 0.0006;
const RULE = { minN: 30, minAvg: 0.05, minPF: 1.15, q: 0.10, maybeAvg: 0.03, maybeT: 1 };
const HZ = { d: 16, s: 12 };   // vaqt chegarasi (v51, robot bilan bir xil): day trade M15 — 4 soat, skalping M5 — 1 soat (oldin 12 / 3 soat)

function overlap(a, b) {   // bir yoʻnalishda ±2 sham ichida birga kirgan savdolar ulushi
  if (!a.length || !b.length) return 0; let j = 0, m = 0;
  for (const x of a) { while (j < b.length && b[j].i < x.i - 2) j++; for (let k = j; k < b.length && b[k].i <= x.i + 2; k++) if (b[k].d === x.d) { m++; break; } }
  return m / Math.min(a.length, b.length);
}
// Savdolar ketma-ketligi boʻyicha jamlanma natija (R); k tadan koʻp boʻlsa tekis oraliqda tanlab olinadi (oxirgi nuqta doim bor)
function curve(T, k = 40) {
  const m = T.length; let s = 0; const cum = T.map(x => (s += x.R)), r2 = v => Math.round(v * 100) / 100;
  if (m <= k) return cum.map(r2);
  const o = []; for (let j = 0; j < k; j++) o.push(r2(cum[Math.round(j * (m - 1) / (k - 1))])); return o;
}
// B — yopilgan shamlar [{t,o,h,l,c,v}], o: {sym, mode, partner:[{t,h,l}], inv, ids}
function evaluate(B, o = {}) {
  const t0 = Date.now(), X = C.prep(B, o), H = HZ[o.mode] || 48, cost = costOf(o.sym), half = X.n >> 1, rows = [], TT = {};
  for (const id of o.ids || IDS) {
    const m = CAT[id]; if (!m) continue;
    if (m.v && !X.hasV) { rows.push({ id, na: 'vol' }); continue; }
    if (m.p && !(X.partner && X.partner.length)) { rows.push({ id, na: 'partner' }); continue; }
    const S = []; try { D[id](X, S); } catch (e) { rows.push({ id, na: 'err', msg: String(e && e.message || e).slice(0, 120) }); continue; }
    const T = C.sim(X, S, { H, cost }), s = C.stats(T), M = T.filter(x => X.t[x.i] >= X.t[X.n - 1] - 30 * 86400), q = C.stats(M), a = C.stats(T.filter(x => x.i < half)), b = C.stats(T.filter(x => x.i >= half));
    let li = -1, ns = 0; for (let i = X.n - 1; i >= 0; i--) if (S[i]) { ns++; if (li < 0) li = i; }
    const r6 = v => Math.round(v * 1e4) / 1e4;
    rows.push({ id, n: s.n, sig: ns, w: r6(s.w), avg: r6(s.avg), sum: r6(s.sum), pf: r6(s.pf), dd: r6(s.dd), t: r6(s.t), p: s.p, h1: { n: a.n, avg: r6(a.avg) }, h2: { n: b.n, avg: r6(b.avg) }, m: M.length ? [q.n, r6(q.w), r6(q.avg)] : null, last: li >= 0 ? { t: X.t[li], d: S[li].d } : null });
    TT[id] = T;
  }
  // Koʻp sinovda tasodifan «yaxshi» chiqib qolganlarni ajratish: Benjamini–Hochberg (q = 10%)
  const el = rows.filter(r => r.n >= RULE.minN).sort((x, y) => x.p - y.p), m = el.length; let k = 0;
  el.forEach((r, j) => { if (r.p <= (j + 1) / m * RULE.q) k = j + 1; }); el.forEach((r, j) => { r.bh = j < k; });
  for (const r of rows) {
    if (r.na) { r.st = 'na'; continue; }
    const both = r.h1.avg > 0 && r.h2.avg > 0 && r.h1.n >= 5 && r.h2.n >= 5;
    r.st = r.n < 15 ? 'few' : r.n >= RULE.minN && r.avg >= RULE.minAvg && r.pf >= RULE.minPF && both && r.bh ? 'proven' :  r.avg >= RULE.maybeAvg && r.t >= RULE.maybeT && both ? 'maybe' : r.avg < 0 && r.t < -2 ? 'bad' : 'none';
    if (r.st === 'proven' || r.st === 'maybe') { const d = C.mcDD(TT[r.id]); if (d != null) r.mc = Math.round(d * 100) / 100; }
    // Hisobot: jamlanma natija egri chizigʻi (≤40 nuqta) va oxirgi savdolar — faqat sahifada koʻrinadigan holatlar uchun
    if ((r.st === 'proven' || r.st === 'maybe' || r.st === 'bad') && TT[r.id] && TT[r.id].length >= 3) { const T = TT[r.id]; r.eq = curve(T); r.et = [X.t[T[0].i], X.t[T[T.length - 1].i]]; r.tl = T.slice(-6).map(x => [X.t[x.i], x.d, Math.round(x.R * 100) / 100, x.res]); }
  }
  // Bir-biriga bogʻliq strategiyalar guruhi (savdolarining ≥50% bir vaqtda): ballda har guruhdan bittasi hisoblanadi
  const good = rows.filter(r => r.st === 'proven' || r.st === 'maybe'), par = good.map((_, i) => i), f = i => par[i] === i ? i : (par[i] = f(par[i]));
  for (let i = 0; i < good.length; i++) for (let j = i + 1; j < good.length; j++) if (overlap(TT[good[i].id], TT[good[j].id]) >= 0.5) par[f(j)] = f(i);
  const gm = new Map(); good.forEach((r, i) => { const g = f(i); if (!gm.has(g)) gm.set(g, []); gm.get(g).push(r.id); });
  const groups = [...gm.values()].map(ids => ids.sort((x, y) => { const a = rows.find(r => r.id === x), b = rows.find(r => r.id === y); return (b.st === 'proven') - (a.st === 'proven') || b.avg - a.avg; }));
  groups.forEach((g, gi) => g.forEach(id => { rows.find(r => r.id === id).g = gi; }));
  return { v: 4, sym: o.sym || '', mode: o.mode || 'd', bars: X.n, from: X.t[0], to: X.t[X.n - 1], sec: X.sec, hasV: X.hasV, partner: !!(X.partner && X.partner.length), cost: typeof cost === 'number' ? cost : '0.06%', H, rule: RULE, rows, groups, ms: Date.now() - t0 };
}
// Hozir (oxirgi k yopilgan shamda) qaysi strategiyalar signal berdi
function live(B, o = {}, k = 3) {
  const X = C.prep(B, o), out = [];
  for (const id of o.ids || IDS) {
    const m = CAT[id]; if (!m || (m.v && !X.hasV) || (m.p && !(X.partner && X.partner.length))) continue;
    const S = []; try { D[id](X, S); } catch (e) { continue; }
    for (let i = X.n - 1; i >= Math.max(0, X.n - k); i--) if (S[i]) { const s = S[i]; out.push({ id, d: s.d, ago: X.n - 1 - i, t: X.t[i], e: s.e != null ? s.e : null, sl: s.sl != null ? s.sl : null }); break; }
  }
  return out;
}
// Setap yoʻnalishi uchun ball tuzatishi: faqat «isbotlangan» strategiyalar, har bogʻliq guruhdan bittasi; ±5 har guruhga, jami ±10 gacha
function bonus(rep, sigs, dir) {
  if (!rep || !Array.isArray(rep.rows)) return { b: 0, a: [], o: [] };
  const d = dir === 'buy' || dir === 1 ? 1 : -1, R = new Map(rep.rows.map(r => [r.id, r])), ga = new Map(), go = new Map();
  for (const s of sigs || []) { const r = R.get(s.id); if (!r || r.st !== 'proven') continue; const g = r.g != null ? r.g : 'x' + s.id; (s.d === d ? ga : go).set(g, (s.d === d ? ga : go).get(g) || s.id); }
  const a = [], o = []; for (const [g, id] of ga) if (!go.has(g)) a.push(id); for (const [g, id] of go) if (!ga.has(g)) o.push(id);
  return { b: Math.max(-10, Math.min(10, 5 * a.length - 5 * o.length)), a, o };
}
const catalog = () => ({ fam: FAM, list: LIST.map(([fam, name, ref, fl]) => ({ fam, name, id: /^[a-z]/.test(ref) ? ref : null, alias: ref[0] === '=' ? ref.slice(1).split(',') : null, na: ref[0] === '!' ? ref.slice(1) : null, v: fl === 'v', p: fl === 'p' })), ids: IDS, rule: RULE });
module.exports = { evaluate, live, bonus, catalog, CAT, IDS, LIST, PARTNER, COST, RULE, HZ, prep: C.prep };
