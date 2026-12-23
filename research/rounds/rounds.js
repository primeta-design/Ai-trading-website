'use strict';
/* v59: yaxlit $100 daraja yorilishi («kuchli signal») sinovi — OANDA M1 bid/ask, ixtiyoriy ravishda S5 bilan aniq kirish vaqti.
   node research/rounds/rounds.js m1.json [s5.json]
   Fayl: [[t, bo, bh, bl, bc, so, sh, sl, sc?], …] — bid OHLC va (ask − bid), 1/1000 $ (`/api/td/page` javobi bilan bir xil tartib). Hisob oʻrta narxda, xarajat alohida (COST pips).
   S5 fayli boʻlsa: kirish — darajaga tekkan 5 soniyalik shamdan N soniya keyin (DELAY), yoʻl ham S5 da. Boʻlmasa: kirish keyingi M1 shamining ochilishida (0–60 s kech). */
const fs = require('fs'), { TREND: T, LAB } = require('../../lib/brain').loadLibs(), COST = 2.5, DAY = 86400;
const [F1, F5] = process.argv.slice(2); if (!F1) { console.log('usage: node research/rounds/rounds.js m1.json [s5.json]'); process.exit(1); }
const read = f => { const A = JSON.parse(fs.readFileSync(f)), n = A.length, D = { n, t: new Float64Array(n), o: new Float64Array(n), h: new Float64Array(n), l: new Float64Array(n), c: new Float64Array(n) }; A.forEach((x, i) => { D.t[i] = x[0]; D.o[i] = (x[1] + x[5] / 2) / 1e3; D.h[i] = (x[2] + x[6] / 2) / 1e3; D.l[i] = (x[3] + x[7] / 2) / 1e3; D.c[i] = (x[4] + (x[8] != null ? x[8] : x[5]) / 2) / 1e3; }); return D; };
const at0 = (D, t) => { let lo = 0, hi = D.n; while (lo < hi) { const m = (lo + hi) >> 1; if (D.t[m] < t) lo = m + 1; else hi = m; } return lo; };
const M = read(F1), S5 = F5 ? read(F5) : null;
const agg = s => { const o = []; let b = null; for (let i = 0; i < M.n; i++) { const t = Math.floor(M.t[i] / s) * s; if (!b || b.t !== t) { b = { t, o: M.o[i], h: M.h[i], l: M.l[i], c: M.c[i] }; o.push(b); } else { b.h = Math.max(b.h, M.h[i]); b.l = Math.min(b.l, M.l[i]); b.c = M.c[i]; } } return o; }, ATR = T.atrSeries(agg(900));
/* darajaga har bir yetish: L = off + k·step; age — shu darajaga oldingi yetishdan beri (s) */
function touches(step, off = 0) {
  const E = [], last = new Map();
  for (let i = 1; i < M.n; i++) { if (M.t[i] - M.t[i - 1] > 1800) continue; const p = M.c[i - 1], a = Math.floor((p - off) / step) * step + off, b = a + step, s = M.h[i] >= b && p < b ? 1 : M.l[i] <= a && p > a ? -1 : 0; if (!s) continue;
    const L = s > 0 ? b : a, k = Math.round(L * 1e3), z = last.get(k); last.set(k, M.t[i]); const atr = ATR(M.t[i]); if (atr > 0) E.push({ i, t: M.t[i], s, L, age: M.t[i] - (z == null ? M.t[0] : z), sl: Math.min(150, Math.max(30, atr * 15)) }); }
  return E;
}
/* bitta savdo: D dagi j-shamdan boshlab, kirish narxi e. o — {at, lk} qulf (pips) yoki yoʻq. Shu sham ichida avval SL, qulf keyingi shamdan amal qiladi */
function run(D, j, s, e, sl, o) {
  const t0 = D.t[j], TP = e + s * Math.min(4 * sl, 500) / 10, K = o.at ? e + s * (o.at + COST) / 10 : null; let S = e - s * sl / 10, lk = 0, v = null, k = j;
  for (; k < D.n; k++) { if (D.t[k] - t0 >= 14400 || (k > j && D.t[k] - D.t[k - 1] > 1800)) break; const lo = s > 0 ? D.l[k] : D.h[k], hi = s > 0 ? D.h[k] : D.l[k];
    if ((lo - S) * s <= 0) { v = (D.o[k] - S) * s < 0 && k > j ? D.o[k] : S; break; } if ((hi - TP) * s >= 0) { v = TP; break; } if (K != null && !lk && (hi - K) * s >= 0) { lk = 1; S = e + s * (o.lk + COST) / 10; } }
  if (v == null) { k = Math.max(j, k - 1); v = D.c[Math.min(k, D.n - 1)]; } return { p: (v - e) * s * 10 - COST, end: D.t[Math.min(k, D.n - 1)] };
}
/* robot qoidasi: bir vaqtda bitta daraja savdosi, 30 daqiqa tanaffus, juma kechqurun va bayram oldidan yoʻq, xarajat SL ning ≤8% i */
function trades(E, o, f = {}) {
  const X = []; let busy = 0, last = -1e9;
  for (const x of E) {
    if (x.age < (f.min == null ? DAY : f.min) || x.age >= (f.max || Infinity) || x.t < busy || x.t - last < 1800 || COST / x.sl > T.K.cost || LAB.dayOff(new Date(x.t * 1e3), 'XAUUSD')) continue;
    let D = M, j = x.i + 1, e;
    if (S5) { D = S5; let k = at0(S5, x.t); if (k >= S5.n || S5.t[k] - x.t > 60) continue; while (k < S5.n && S5.t[k] < x.t + 60 && !(x.s > 0 ? S5.h[k] >= x.L : S5.l[k] <= x.L)) k++; if (k >= S5.n) continue; j = at0(S5, S5.t[k] + 5 + (f.delay == null ? 20 : f.delay)); if (j >= S5.n) continue; e = f.delay === 0 && !f.open ? S5.c[k] : S5.o[j]; }
    else { if (j >= M.n || M.t[j] - x.t > 120) continue; e = M.o[j]; }
    if ((e - x.L) * x.s > .5 * x.sl / 10) continue; const r = run(D, j, x.s, e, x.sl, o); X.push({ t: x.t, p: r.p }); busy = r.end + 60; last = x.t;
  }
  return X;
}
const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0, stat = X => { const p = X.map(x => x.p), m = mean(p), sd = Math.sqrt(mean(p.map(v => (v - m) ** 2)) || 1), w = p.filter(v => v > 0), l = p.filter(v => v <= 0); return { n: p.length, g: p.length ? 100 * w.length / p.length : 0, m, t: p.length > 2 ? m / sd * Math.sqrt(p.length) : 0, w: mean(w), l: mean(l) }; };
const row = (nm, X) => { const s = stat(X); console.log(nm.padEnd(34), 'savdo', String(s.n).padStart(5), ' foydada', s.g.toFixed(1).padStart(5) + '%', ' oʻrtacha', (s.m >= 0 ? '+' : '') + s.m.toFixed(1), 'pips  t', s.t.toFixed(2), ' yutuq/zarar', s.w.toFixed(0) + '/' + s.l.toFixed(0)); };
const Q = { at: 30, lk: 10 }, E = touches(100);
console.log(`M1 ${M.n} sham, ${new Date(M.t[0] * 1e3).toISOString().slice(0, 10)} … ${new Date(M.t[M.n - 1] * 1e3).toISOString().slice(0, 10)}${S5 ? ', S5 ' + S5.n : ' (S5 yoʻq: kirish keyingi M1 da)'}`);
console.log('\n— $100 daraja, ≥24 soat tegilmagan: rejalar'); row('tez +30→+10', trades(E, Q)); row('muvozanatli +60→+10', trades(E, { at: 60, lk: 10 })); row('sabrli 4R', trades(E, {}));
console.log('\n— tegilmagan vaqt (tez reja)'); for (const [a, b] of [[0, 1], [1, 4], [4, 24], [24, 72], [72, 1e6]]) row(`${a}–${b > 1e5 ? '∞' : b} soat`, trades(E, Q, { min: a * 3600, max: b * 3600 }));
console.log('\n— qadam (≥24 soat, tez reja)'); for (const st of [200, 100, 50, 25, 20, 10]) row('$' + st, trades(touches(st), Q));
console.log('\n— tasodifiy panjara: $100 qadam, 5 dollardan siljitilgan (≥24 soat)'); const G = []; for (let k = 0; k < 20; k++) { const s = stat(trades(touches(100, k * 5), Q)); G.push([k * 5, s.m, s.n]); } G.sort((a, b) => b[1] - a[1]); console.log(G.map(g => `+$${g[0]}: ${g[1].toFixed(1)} (${g[2]})`).join(' · ')); console.log(`haqiqiy $100 darajalar oʻrni: ${G.findIndex(g => g[0] === 0) + 1}/20`);
if (S5) { console.log('\n— kirish kechikishi (tez reja)'); for (const d of [0, 5, 10, 20, 30, 45, 60, 120, 180]) row(d + ' s', trades(E, Q, { delay: d })); }
{ console.log('\n— yarim yillar (tez reja)'); const H = {}; for (const x of trades(E, Q)) { const d = new Date(x.t * 1e3), k = d.getUTCFullYear() + (d.getUTCMonth() < 6 ? '-I' : '-II'); (H[k] = H[k] || []).push(x); } for (const k of Object.keys(H).sort()) row(k, H[k]); }
