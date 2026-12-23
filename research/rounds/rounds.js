'use strict';
/* v59–v60: yaxlit $100 daraja yorilishi («kuchli signal») sinovi — OANDA bid/ask shamlari.
   node research/rounds/rounds.js m1.json [s5.json]     — asosiy davr: SL 1.5×ATR(M15), 30–150 pips; xarajat — OANDA ning haqiqiy spredi (kirish va chiqishdagi oʻrtachasi)
   node research/rounds/rounds.js m5_2010_2023.json old — mustaqil eski davr: pipslar R ga masshtablangan (qulf +0.27R → SL +0.09R, xarajat 0.023R)
   Fayl: [[t, bo, bh, bl, bc, so, sh, sl, sc?], …] — bid OHLC va (ask − bid), 1/1000 $ (`/api/td/page` javobi bilan bir xil tartib). Hisob oʻrta narxda, xarajat alohida.
   S5 fayli boʻlsa: kirish — darajaga tekkan 5 soniyalik shamdan N soniya keyin, natija 0–30 soniya boʻyicha oʻrtacha. Boʻlmasa: kirish keyingi shamning ochilishida. */
const fs = require('fs'), { TREND: T, LAB } = require('../../lib/brain').loadLibs();
const [F1, F5] = process.argv.slice(2), OLD = F5 === 'old'; if (!F1) { console.log('usage: node research/rounds/rounds.js m1.json [s5.json | old]'); process.exit(1); }
const read = f => { const A = JSON.parse(fs.readFileSync(f)), n = A.length, D = { n }; for (const k of 'tohlcs') D[k] = new Float64Array(n); A.forEach((x, i) => { D.t[i] = x[0]; D.o[i] = (x[1] + x[5] / 2) / 1e3; D.h[i] = (x[2] + x[6] / 2) / 1e3; D.l[i] = (x[3] + x[7] / 2) / 1e3; D.c[i] = (x[4] + (x[8] != null ? x[8] : x[5]) / 2) / 1e3; D.s[i] = x[5] / 100; }); return D; };   // s — spred, pips
const M = read(F1), S5 = F5 && !OLD ? read(F5) : null, say = console.log;
/*core*/
const DAY = 86400, LC = 2.5, MAXC = .12, at0 = (D, t) => { let lo = 0, hi = D.n; while (lo < hi) { const m = (lo + hi) >> 1; if (D.t[m] < t) lo = m + 1; else hi = m; } return lo; };   // LC — robot qulfidagi spred zaxirasi (pips); MAXC — spred SL ning 12% idan keng boʻlsa signal yoʻq
const agg = s => { const o = []; let b = null; for (let i = 0; i < M.n; i++) { const t = Math.floor(M.t[i] / s) * s; if (!b || b.t !== t) { b = { t, o: M.o[i], h: M.h[i], l: M.l[i], c: M.c[i] }; o.push(b); } else { b.h = Math.max(b.h, M.h[i]); b.l = Math.min(b.l, M.l[i]); b.c = M.c[i]; } } return o; }, ATR = T.atrSeries(agg(900));
/* darajaga har bir yetish: L = off + k·step; age — shu darajaga oldingi yetishdan beri (s); sl — $ da */
function touches(step, off) {
  off = off || 0; const E = [], last = new Map();
  for (let i = 1; i < M.n; i++) { if (M.t[i] - M.t[i - 1] > 1800) continue; const p = M.c[i - 1], a = Math.floor((p - off) / step) * step + off, b = a + step, s = M.h[i] >= b && p < b ? 1 : M.l[i] <= a && p > a ? -1 : 0; if (!s) continue;
    const L = s > 0 ? b : a, k = Math.round(L * 1e3), z = last.get(k), atr = ATR(M.t[i]); last.set(k, M.t[i]); if (atr > 0) E.push({ i, t: M.t[i], s, L, age: M.t[i] - (z == null ? M.t[0] : z), sl: OLD ? 1.5 * atr : Math.min(15, Math.max(3, 1.5 * atr)) }); }
  return E;
}
/* bitta savdo: j — kirish shami, e — narx, sl — $; o.at / o.lk — qulf (pips; OLD da R ulushi). Sham ichida avval SL, qulf keyingi shamdan amal qiladi. Natija pipsda (OLD da R ning foizida) */
function run(D, j, s, e, sl, o) {
  const t0 = D.t[j], c = OLD ? .0227 * sl : LC / 10, u = OLD ? sl : .1, TP = e + s * (OLD ? 4 * sl : Math.min(4 * sl, 50)), K = o.at ? e + s * (o.at * u + c) : null; let S = e - s * sl, lk = 0, v = null, k = j;
  for (; k < D.n; k++) { if (D.t[k] - t0 >= 14400 || (k > j && D.t[k] - D.t[k - 1] > 1800)) break; const lo = s > 0 ? D.l[k] : D.h[k], hi = s > 0 ? D.h[k] : D.l[k];
    if ((lo - S) * s <= 0) { v = (D.o[k] - S) * s < 0 && k > j ? D.o[k] : S; break; } if ((hi - TP) * s >= 0) { v = TP; break; } if (K != null && !lk && (hi - K) * s >= 0) { lk = 1; S = e + s * (o.lk * u + c); } }
  if (v == null) { k = Math.max(j, k - 1); v = D.c[Math.min(k, D.n - 1)]; } k = Math.min(k, D.n - 1);
  return { p: OLD ? 100 * ((v - e) * s - c) / sl : (v - e) * s * 10 - (D.s[j] + D.s[k]) / 2, end: D.t[k] };
}
/* robot qoidasi: bir vaqtda bitta daraja savdosi, 30 daqiqa tanaffus, juma kechqurun va bayram oldidan yoʻq, spred SL ning ≤12% i, narx darajadan 0.5R dan uzoqlashgan boʻlsa — yoʻq */
function trades(E, o, f) {
  f = f || {}; const X = [], min = f.min == null ? DAY : f.min, max = f.max || Infinity; let busy = 0, last = -1e9;
  for (const x of E) {
    if (x.age < min || x.age >= max || x.t < busy || x.t - last < 1800 || LAB.dayOff(new Date(x.t * 1e3), 'XAUUSD')) continue;
    let D = M, j = x.i + 1;
    if (S5) { D = S5; let k = at0(S5, x.t); if (k >= S5.n || S5.t[k] - x.t > 60) continue; while (k < S5.n && S5.t[k] < x.t + 60 && !(x.s > 0 ? S5.h[k] >= x.L : S5.l[k] <= x.L)) k++; if (k >= S5.n) continue;
      const j0 = at0(S5, S5.t[k] + 8); if (j0 >= S5.n || (S5.o[j0] - x.L) * x.s > .5 * x.sl || S5.s[j0] / (x.sl * 10) > MAXC) continue; j = at0(S5, S5.t[k] + 5 + (f.delay || 0)); if (j >= S5.n) continue; }
    else if (j >= M.n || M.t[j] - x.t > 600 || (!OLD && ((M.o[j] - x.L) * x.s > .5 * x.sl || M.s[j] / (x.sl * 10) > MAXC))) continue;
    const r = run(D, j, x.s, D.o[j], x.sl, o); X.push({ t: x.t, p: r.p }); busy = r.end + 60; last = x.t;
  }
  return X;
}
const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0, stat = X => { const p = X.map(x => x.p), m = mean(p), sd = Math.sqrt(mean(p.map(v => (v - m) ** 2)) || 1), w = p.filter(v => v > 0), l = p.filter(v => v <= 0); return { n: p.length, g: p.length ? 100 * w.length / p.length : 0, m, t: p.length > 2 ? m / sd * Math.sqrt(p.length) : 0, w: mean(w), l: mean(l) }; };
/* bir nechta kechikish oʻrtachasi: foiz va yutuq/zarar — kechikishlar boʻyicha, t — har signalning oʻrtacha natijasidan */
function avg(E, o, ds) { const B = new Map(), q = { g: 0, w: 0, l: 0 }; for (const d of ds) { const X = trades(E, o, { delay: d }), s = stat(X); for (const k in q) q[k] += s[k] / ds.length; for (const x of X) { if (!B.has(x.t)) B.set(x.t, []); B.get(x.t).push(x.p); } } const Y = [...B].sort((a, b) => a[0] - b[0]).map(([t, a]) => ({ t, p: mean(a) })); return Object.assign(stat(Y), q, { Y }); }
const U = OLD ? '% R' : ' pips', show = (nm, s) => say(nm.padEnd(14), 'savdo', String(s.n).padStart(5), ' foydada', s.g.toFixed(1).padStart(5) + '%', ' oʻrtacha', (s.m >= 0 ? '+' : '') + s.m.toFixed(1) + U, ' t', s.t.toFixed(2), ' yutuq/zarar', s.w.toFixed(0) + '/' + s.l.toFixed(0));
const Q = OLD ? { at: .273, lk: .091 } : { at: 30, lk: 10 }, B = OLD ? { at: .545, lk: .091 } : { at: 60, lk: 10 }, E = touches(100), D30 = [0, 5, 10, 15, 20, 25, 30], get = o => (S5 ? avg(E, o, D30) : stat(trades(E, o)));
say(`${M.n} sham, ${new Date(M.t[0] * 1e3).toISOString().slice(0, 10)} … ${new Date(M.t[M.n - 1] * 1e3).toISOString().slice(0, 10)}; kirish: ${S5 ? 'S5, 0–30 soniya oʻrtachasi' : 'keyingi sham ochilishi'}`);
say('— $100 daraja, ≥24 soat tegilmagan: rejalar'); show('tez', get(Q)); show('muvozanatli', get(B)); show('sabrli 4R', get({}));
if (S5) { say('— kirish kechikishi (tez reja)'); for (const [n, d] of [['0–5 s', [0, 5]], ['10–20 s', [10, 15, 20]], ['25–35 s', [25, 30, 35]], ['45–60 s', [45, 50, 55, 60]], ['90–180 s', [90, 120, 150, 180]]]) show(n, avg(E, Q, d)); }
else { say('— tegilmagan vaqt (tez reja)'); for (const [a, b] of [[0, 1], [1, 4], [4, 24], [24, 72], [72, 1e6]]) show(`${a}–${b > 1e5 ? '∞' : b} soat`, stat(trades(E, Q, { min: a * 3600, max: b * 3600 })));
  const G = []; for (let k = 0; k < 20; k++) { const s = stat(trades(k ? touches(100, k * 5) : E, Q)); G.push([k * 5, s.m, s.n]); } G.sort((a, b) => b[1] - a[1]); say('— tasodifiy panjara ($100 qadam, siljitilgan): ' + G.map(g => `+$${g[0]} ${g[1].toFixed(1)}`).join(', ')); say(`haqiqiy $100 darajalar oʻrni: ${G.findIndex(g => g[0] === 0) + 1}/20`); }
{ const Y = S5 ? get(Q).Y : trades(E, Q), H = {}, Mo = {}; let c = 0, pk = 0, dd = 0, ls = 0, mx = 0; for (const x of Y) { const d = new Date(x.t * 1e3), k = d.getUTCFullYear() + (OLD ? '' : d.getUTCMonth() < 6 ? '-I' : '-II'), m = d.toISOString().slice(0, 7); (H[k] = H[k] || []).push(x); Mo[m] = (Mo[m] || 0) + x.p; c += x.p; pk = Math.max(pk, c); dd = Math.max(dd, pk - c); if (x.p <= 0) mx = Math.max(mx, ++ls); else ls = 0; }
  say('— davrlar (tez reja)'); for (const k of Object.keys(H).sort()) show(k, stat(H[k])); const mv = Object.entries(Mo).sort((a, b) => a[1] - b[1]); say(`oylar: ${mv.length} tadan ${mv.filter(x => x[1] > 0).length} tasi foydali, eng yomoni ${mv[0][0]} ${mv[0][1].toFixed(0)}${U}; eng katta pasayish ${dd.toFixed(0)}${U}; ketma-ket zarar ${mx} ta`); }
