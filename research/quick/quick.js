'use strict';
/* v56: chiqish rejalari sinovi (OANDA M1 bid/ask). node research/quick/quick.js m1.json
   Fayl: [[t, bo, bh, bl, bc, so, sh, sl], …] — bid OHLC va (ask − bid), 1/1000 $. Hisob oʻrta narxda, xarajat alohida (COST pips). */
const fs = require('fs'), { TREND: T, LAB } = require('../../lib/brain').loadLibs(), COST = 2.5;
const F = process.argv[2]; if (!F) { console.log('usage: node research/quick/quick.js m1.json'); process.exit(1); }
const A = JSON.parse(fs.readFileSync(F)), n = A.length, D = { t: new Float64Array(n), o: new Float64Array(n), h: new Float64Array(n), l: new Float64Array(n), c: new Float64Array(n) };
A.forEach((x, i) => { D.t[i] = x[0]; D.o[i] = (x[1] + x[5] / 2) / 1e3; D.h[i] = (x[2] + x[6] / 2) / 1e3; D.l[i] = (x[3] + x[7] / 2) / 1e3; D.c[i] = (x[4] + (x[8] != null ? x[8] : x[5]) / 2) / 1e3; });
const agg = s => { const o = []; let b = null; for (let i = 0; i < n; i++) { const t = Math.floor(D.t[i] / s) * s; if (!b || b.t !== t) { b = { t, o: D.o[i], h: D.h[i], l: D.l[i], c: D.c[i] }; o.push(b); } else { b.h = Math.max(b.h, D.h[i]); b.l = Math.min(b.l, D.l[i]); b.c = D.c[i]; } } return o; };
const idx = t => { let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (D.t[m] < t) lo = m + 1; else hi = m; } return lo; };
/* hamma M5 tasdiqlari (saytdagi T.trig bilan) */
function signals() {
  const M5 = agg(300), P = T.prep(M5), d1 = T.dirSeries(agg(86400), 86400), h4 = T.dirSeries(agg(14400), 14400), h1 = T.dirSeries(agg(3600), 3600), at = T.atrSeries(agg(900)), out = [];
  for (let i = 300; i < M5.length; i++) { const x = M5[i], t = x.t + 300; if (x.t - M5[i - 12].t > 3900) continue; const g = T.trig(P, i); if (!g || d1(t) !== g.d || h4(t) !== g.d || h1(t) !== g.d || LAB.dayOff(new Date(t * 1e3), 'XAUUSD')) continue;
    const a = at(t), sl = Math.min(150, Math.max(30, a * 15)); if (!(a > 0) || COST / sl > T.K.cost) continue; out.push({ t, d: g.d, e: x.c, sl }); }
  return out;
}
/* bitta savdo, 30 daqiqa tanaffus. o: {at, lk — qulf (pips), tp — hammasini yopish (pips), tpr — nishon (R)} */
function sim(S, o) {
  const X = []; let busy = 0, last = 0;
  for (const s of S) {
    if (s.t < busy || s.t - last < 1800) continue; const i = idx(s.t); if (i >= n || D.t[i] - s.t > 400) continue;
    const TP = s.e + s.d * Math.min(o.tp ? (o.tp + COST) / 10 : (o.tpr || 4) * s.sl / 10, 50), L = o.at ? s.e + s.d * (o.at + COST) / 10 : null; let S0 = s.e - s.d * s.sl / 10, j = i, v = null, lk = 0;
    for (; j < n; j++) { if (D.t[j] - s.t >= 14400 || (j > i && D.t[j] - D.t[j - 1] > 1800)) break; const lo = s.d > 0 ? D.l[j] : D.h[j], hi = s.d > 0 ? D.h[j] : D.l[j];
      if ((lo - S0) * s.d <= 0) { v = (D.o[j] - S0) * s.d < 0 ? D.o[j] : S0; break; } if ((hi - TP) * s.d >= 0) { v = TP; lk = 1; break; } if (L != null && !lk && (hi - L) * s.d >= 0) { lk = 1; S0 = s.e + s.d * (o.lk + COST) / 10; } }
    if (v == null) { j--; v = D.c[j]; } busy = D.t[Math.min(j, n - 1)] + 60; last = s.t; X.push({ t: s.t, p: (v - s.e) * s.d * 10 - COST, lk });
  }
  return X;
}
const S = signals(), row = (nm, o) => { const X = sim(S, o), w = X.filter(x => x.p > 0), l = X.filter(x => x.p <= 0), av = a => a.length ? a.reduce((s, x) => s + x.p, 0) / a.length : 0; console.log(nm.padEnd(22), 'savdo', String(X.length).padStart(5), ' foydada', (100 * w.length / X.length).toFixed(1) + '%', ' oʻrtacha', av(X).toFixed(2), ' yutuq', av(w).toFixed(0), ' zarar', av(l).toFixed(0)); };
row('tez +30→+10', { at: 30, lk: 10 }); row('muvozanatli +60→+10', { at: 60, lk: 10 }); row('sabrli 4R', {}); for (const a of [[15, 5], [20, 10], [40, 10]]) row(`qulf +${a[0]}→+${a[1]}`, { at: a[0], lk: a[1] }); for (const tp of [5, 10, 20, 30, 50, 100]) row(`hammasi +${tp} da`, { tp });
