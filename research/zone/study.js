/* v71: daraja tekshiruvi (assets/zone.js) tarixda — «ICT, SMC, Fibonachchi va boshqalar darajaning ishonchliligini koʻrsatadimi?»
   Shamlar server orqali olinadi (/api/td/page, OANDA bid/ask), shuning uchun saytga kirilgan brauzer konsolida yurgiziladi:
     1) shu faylni konsolga joylang;  2) await ZS.fetchAll()  — ≈500 sahifa, 6–8 daqiqa;  3) console.log(ZS.all())
   Node da mahalliy shamlar bilan: ZS.prep(ZS.flat([[t, bid o,h,l,c ×1000, (ask−bid) o,h,l,c ×1000], …])).
   Qoida jonli robotniki: 24 soat tegilmagan daraja, taqiqlangan soatlar, bitta savdo, 30 daqiqa tanaffus; kirish — keyingi sham ochilishi; bir sham ichida SL birinchi, qulf keyingi shamdan amal qiladi. */
(G => {
 const Z = {}, S6 = [['2006–2023 $100', 'M5', 100, 0, 1], ['2006–2023 $50', 'M5', 100, 50, 1], ['2006–2023 $25/$75', 'M5', 50, 25, 1], ['2023–2026 $100', 'M1', 100, 0, 0], ['2023–2026 $50', 'M1', 100, 50, 0], ['2023–2026 $25/$75', 'M1', 50, 25, 0]];
 /* ---- shamlar: M5 2006–2023, M1 2023-oktabrdan ---- */
 Z.R = { M5: [], M1: [] };
 Z.fetchAll = async () => {
  const U = (y, m) => Date.UTC(y, m, 1) / 1e3, J = [], sl = ms => new Promise(r => setTimeout(r, ms));
  for (let y = 2006; y < 2024; y++) J.push(['M5', U(y, 0), U(y + 1, 0)]); for (let y = 2023; y < 2027; y++) for (let q = y === 2023 ? 3 : 0; q < 4; q++) J.push(['M1', U(y, q * 3), Math.min(U(y, q * 3 + 3), Math.floor(Date.now() / 1e3))]);
  const page = async (g, to) => { for (let k = 0; k < 8; k++) { const r = await fetch(`/api/td/page?symbol=XAU/USD&g=${g}&n=5000&to=${to}`, { credentials: 'same-origin' }), j = await r.json().catch(() => null); if (j && j.status === 'ok') return j.rows; await sl(r.status === 429 ? 15e3 : 3e3); } return []; };
  const run = async () => { while (J.length) { const [g, a, b] = J.shift(); for (let to = b; ;) { const R = await page(g, to); if (!R.length) break; Z.R[g].push(...R.filter(x => x[0] >= a).map(x => x.slice(0, 9))); if (R[0][0] <= a || R.length < 50) break; to = R[0][0]; } } };
  await Promise.all([run(), run(), run(), run()]); return { M5: Z.R.M5.length, M1: Z.R.M1.length };
 };
 Z.flat = R => { R = R.slice().sort((a, b) => a[0] - b[0]); const D = { n: 0 }; for (const k of 'tohlcs') D[k] = new Float64Array(R.length); let lt = -1; for (const x of R) { if (x[0] <= lt) continue; lt = x[0]; const i = D.n++; D.t[i] = x[0]; [D.o, D.h, D.l, D.c].forEach((A, k) => { A[i] = (x[1 + k] + x[5 + k] / 2) / 1e3; }); D.s[i] = x[5] / 1e3; } return D; };
 /* katta taymfreymlar: H4 va D1 — NY 17:00 dan; har shamga ATR(M15) */
 Z.prep = D => {
  const off = G.TREND.nyOff, agg = key => { const o = []; let k = null; for (let i = 0; i < D.n; i++) { const q = key(D.t[i]); if (q !== k) { k = q; o.push({ t: q, o: D.o[i], h: D.h[i], l: D.l[i], c: D.c[i] }); } else { const y = o[o.length - 1]; if (D.h[i] > y.h) y.h = D.h[i]; if (D.l[i] < y.l) y.l = D.l[i]; y.c = D.c[i]; } } return o; }, ny = s => t => { const o = off(t) + 25200; return Math.floor((t + o) / s) * s - o; };
  D.M15 = agg(t => Math.floor(t / 900) * 900); D.H1 = agg(t => Math.floor(t / 3600) * 3600); D.H4 = agg(ny(14400)); D.D1 = agg(ny(86400));
  const A = G.SMC.atrA(D.M15); let j = -1; D.a = new Float64Array(D.n); for (let i = 0; i < D.n; i++) { while (j + 1 < D.M15.length && D.M15[j + 1].t + 900 <= D.t[i]) j++; D.a[i] = j >= 20 ? A[j] : 0; } return D;
 };
 /* kesilishlar: step — qadam, of — siljish ($50 lar: 100/50) */
 Z.breaks = (D, step, of) => { const E = [], T = new Map(); for (let i = 0; i < D.n; i++) { if (i && D.t[i] - D.t[i - 1] <= 1800) { const p = D.c[i - 1], b = Math.floor((p - of) / step) * step + of + step, a = Math.ceil((p - of) / step) * step + of - step, s = D.h[i] >= b ? 1 : D.l[i] <= a ? -1 : 0; if (s && D.a[i] > 0) { const L = s > 0 ? b : a, z = T.get(Math.round(L * 1e3)); E.push({ i, t: D.t[i], s, L, age: D.t[i] - (z == null ? D.t[0] : z) }); } } for (let z = Math.ceil((D.l[i] - of) / step) * step + of; z <= D.h[i] + 1e-9; z += step) T.set(Math.round(z * 1e3), D.t[i]); } return E; };
 /* bitta savdo: qulf at → lk, nishon tp, eng koʻpi H soniya. Natija — xarajatsiz harakat */
 const play = (D, j, s, e, sl, at, lk, tp, H) => { const TP = e + s * tp, K = e + s * at; let S = e - s * sl, on = 0, v = null, k = j; for (; k < D.n; k++) { if (D.t[k] - D.t[j] >= H || (k > j && D.t[k] - D.t[k - 1] > 1800)) break; const lo = s > 0 ? D.l[k] : D.h[k], hi = s > 0 ? D.h[k] : D.l[k]; if ((lo - S) * s <= 0) { v = (D.o[k] - S) * s < 0 && k > j ? D.o[k] : S; break; } if ((hi - TP) * s >= 0) { v = TP; break; } if (!on && (hi - K) * s >= 0) { on = 1; S = e + s * lk; } } if (v == null) { k = Math.max(j, k - 1); v = D.c[Math.min(k, D.n - 1)]; } return { m: (v - e) * s, end: D.t[Math.min(k, D.n - 1)] }; };
 /* old — 2006–2023: narx past boʻlgani uchun hamma masofa ATR ga nisbatan (110 pips SL nisbatida), xarajat — haqiqiy spred. r — sof natija SL ulushida */
 Z.trades = (D, E, old) => { const T = G.TREND, X = []; let busy = 0, lt = -1e9; for (const x of E) { if (x.age < 86400 || x.t < busy || x.t - lt < 1800) continue; const m = T.nyMin(x.t), w = T.nyWd(x.t), j = x.i + 1; if (T.quiet(x.t) || w === 6 || (w === 5 && m >= 780) || j >= D.n || D.t[j] - x.t > 900) continue;
  const a = D.a[x.i], sl = old ? 2 * a : Math.min(15, Math.max(5, 2 * a)), c = old ? Math.max(D.s[j], .023 * sl) : .25, u = old ? sl / 110 : .1; if (!old && (D.o[j] - x.L) * x.s > .5 * sl) continue;
  const q = play(D, j, x.s, D.o[j], sl, 30 * u + c, 10 * u + c, old ? 4 * sl : Math.min(4 * sl, 50), T.capOf(x.t) * 60); X.push({ t: x.t, s: x.s, L: x.L, r: (q.m - c) / sl }); busy = q.end + 60; lt = x.t; } return X; };
 const lb = (a, t) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m].t < t) lo = m + 1; else hi = m; } return lo; }, near = (a, t, n) => { const i = lb(a, t); return a.slice(Math.max(0, i - n), i + 1); };
 Z.check = (D, X) => X.filter(x => (x.z = G.ZONE.check({ M15: near(D.M15, x.t, 420), H1: near(D.H1, x.t, 420), H4: near(D.H4, x.t, 280), D1: near(D.D1, x.t, 140) }, x.s, x.L, x.t)));
 const st = a => { const n = a.length, m = a.reduce((x, e) => x + e.r, 0) / n; return { n, m, w: a.filter(e => e.r > 0).length / n * 100, v: a.reduce((x, e) => x + (e.r - m) ** 2, 0) / Math.max(1, n - 1) }; };
 /* shart bajarilgan va bajarilmagan savdolar farqi: har namunada va birga (teskari dispersiya vazni) */
 Z.diff = (S, name, g) => { let w = 0, z = 0; const o = Object.entries(S).map(([k, X]) => { const a = X.filter(g), b = X.filter(x => !g(x)); if (a.length < 5 || b.length < 5) return k + ': kam'; const A = st(a), B = st(b), d = A.m - B.m, v = A.v / A.n + B.v / B.n; w += 1 / v; z += d / v; return `${k}: ${A.n}/${A.w.toFixed(0)}%/${A.m.toFixed(3)} va ${B.n}/${B.w.toFixed(0)}%/${B.m.toFixed(3)}, t ${(d / Math.sqrt(v)).toFixed(1)}`; }); return `${name}: farq ${(z / w).toFixed(3)}R, t ${(z / Math.sqrt(w)).toFixed(2)}\n  ${o.join('\n  ')}`; };
 Z.all = () => { const D = { M5: Z.prep(Z.flat(Z.R.M5)), M1: Z.prep(Z.flat(Z.R.M1)) }, S = {}; for (const [n, g, a, o, old] of S6) S[n] = Z.check(D[g], Z.trades(D[g], Z.breaks(D[g], a, o), old)); Z.S = S;
  return [['3+ rozi', x => x.z.n >= 3], ['4+ rozi', x => x.z.n >= 4], ['5/5', x => x.z.n === 5], ...G.ZONE.KEYS.map((k, i) => [k, x => x.z.ok[i]])].map(([n, f]) => Z.diff(S, n, f)).join('\n'); };
 G.ZS = Z;
})(typeof window !== 'undefined' ? window : globalThis);
