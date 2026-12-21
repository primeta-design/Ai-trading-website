'use strict';
// Strategiya detektorlari. Har biri: (X, S) => S[i] = {d, sl, tp?, e?} — i-shamda signal (faqat i gacha boʻlgan maʼlumot bilan).
// e — limit kirish narxi (zona/daraja tegilgan shamda). Limit strategiyalarda shu shamning yopilishiga qaralmaydi (kelajakni bilmaslik uchun).
const C = require('./core');
const { TM, inW, memo, E, SM, SD, RSI, HH, LL, ATRp, MACD, BB, KC, STO, SRSI, ADX, PSAR, SUPT, ICHI, CCI, WR, OBV, MFI, VWAP, HTF, SES, PV, lastP, ZZ, STR, obFor, FVG, SR, xUp, xDn, xUpV, xDnV } = C;
const W0 = 60;
const bull = (X, i) => X.c[i] > X.o[i], bear = (X, i) => X.c[i] < X.o[i];
const body = (X, i) => Math.abs(X.c[i] - X.o[i]), rng = (X, i) => X.h[i] - X.l[i];
const put = (S, i, d, sl, x) => { if (i >= 0 && !S[i]) S[i] = Object.assign({ d, sl }, x || null); };
const ok = v => Number.isFinite(v);
const each = (X, f, from = W0) => { for (let i = Math.max(from, 3); i < X.n; i++) if (X.atr[i] > 0) f(i, X.atr[i]); };

// ---------- umumiy hodisalar ----------
// Likvidlik olinishi (sweep): tasdiqlangan pivot darajasidan oʻtib ketish. back — shu sham daraja ortiga qaytib yopildi.
function SWP(X, L) {
  return memo(X, 'swp' + L, () => {
    const pv = PV(X, L), n = X.n, ev = new Array(n).fill(null), act = []; let pi = 0;
    const hh50 = HH(X, 50), ll50 = LL(X, 50);
    for (let i = 0; i < n; i++) {
      while (pi < pv.cnt[i]) { const q = pv.P[pi++]; act.push({ q, maj: q.k === 'H' ? q.p >= hh50[q.i] : q.p <= ll50[q.i] }); }
      for (let k = act.length - 1; k >= 0; k--) {
        const a = act[k], q = a.q; if (i - q.i > 150) { act.splice(k, 1); continue; }
        if (q.k === 'L' && X.l[i] < q.p) { (ev[i] || (ev[i] = [])).push({ i, d: 1, lvl: q.p, ext: X.l[i], back: X.c[i] > q.p, q, maj: a.maj }); act.splice(k, 1); }
        else if (q.k === 'H' && X.h[i] > q.p) { (ev[i] || (ev[i] = [])).push({ i, d: -1, lvl: q.p, ext: X.h[i], back: X.c[i] < q.p, q, maj: a.maj }); act.splice(k, 1); }
      }
    }
    return ev;
  });
}
// Oxirgi impuls (BOS/CHoCH): A — boshlanish ekstremumi, B — eng uzoq nuqta, R — B dan keyingi qaytish ekstremumi
function IMP(X) {
  return memo(X, 'imp', () => {
    const n = X.n, st = STR(X), d = new Int8Array(n), A = new Float64Array(n).fill(NaN), B = new Float64Array(n).fill(NaN), Bi = new Int32Array(n).fill(-1), J = new Int32Array(n).fill(-1), R = new Float64Array(n).fill(NaN), Ri = new Int32Array(n).fill(-1);
    let cur = null;
    for (let i = 0; i < n; i++) {
      const e = st.ev[i];
      if (e) {
        const up = e.dir > 0; let ex = e.from; for (let k = e.from; k <= i; k++) if (up ? X.l[k] < X.l[ex] : X.h[k] > X.h[ex]) ex = k;
        let bi = ex; for (let k = ex; k <= i; k++) if (up ? X.h[k] >= X.h[bi] : X.l[k] <= X.l[bi]) bi = k;
        cur = { d: e.dir, A: up ? X.l[ex] : X.h[ex], B: up ? X.h[bi] : X.l[bi], Bi: bi, J: i, R: NaN, Ri: -1 };
        for (let k = bi + 1; k <= i; k++) { const v = up ? X.l[k] : X.h[k]; if (cur.Ri < 0 || (up ? v < cur.R : v > cur.R)) { cur.R = v; cur.Ri = k; } }
      } else if (cur) {
        const up = cur.d > 0;
        if (up ? X.h[i] > cur.B : X.l[i] < cur.B) { cur.B = up ? X.h[i] : X.l[i]; cur.Bi = i; cur.R = NaN; cur.Ri = -1; }
        else { const v = up ? X.l[i] : X.h[i]; if (cur.Ri < 0 || (up ? v < cur.R : v > cur.R)) { cur.R = v; cur.Ri = i; } }
        if (up ? X.c[i] < cur.A : X.c[i] > cur.A) cur = null;
      }
      if (cur) { d[i] = cur.d; A[i] = cur.A; B[i] = cur.B; Bi[i] = cur.Bi; J[i] = cur.J; R[i] = cur.R; Ri[i] = cur.Ri; }
    }
    return { d, A, B, Bi, J, R, Ri };
  });
}
// Order block zonalari (BOS yoki CHoCH hodisalaridan): birinchi tegish va buzilish shamlari
function OBZ(X, type) {
  return memo(X, 'obz' + type, () => {
    const st = STR(X), out = [];
    for (const e of st.list) {
      if (type && e.type !== type) continue;
      const z = obFor(X, e); let touch = -1, brk = -1;
      for (let k = e.i + 1; k < X.n && k <= e.i + 120; k++) { if (touch < 0 && (z.d > 0 ? X.l[k] <= z.top : X.h[k] >= z.bot)) touch = k; if (z.d > 0 ? X.c[k] < z.bot : X.c[k] > z.top) { brk = k; break; } }
      out.push({ e, z, touch, brk });
    }
    return out;
  });
}
const ext = (X, i, j, up) => { let v = up ? Infinity : -Infinity; for (let k = Math.max(0, i); k <= j; k++) v = up ? Math.min(v, X.l[k]) : Math.max(v, X.h[k]); return v; };
const lvl = (X, i, f) => { const I = IMP(X), up = I.d[i] > 0; return up ? I.B[i] - f * (I.B[i] - I.A[i]) : I.B[i] + f * (I.A[i] - I.B[i]); };

// ================= 1. PRICE ACTION =================
const D = {};
D.pa_sr = (X, S) => { const sr = SR(X); each(X, (i, A) => { for (const v of sr[i] || []) { const p = v.p;
  if (X.c[i - 1] > p && X.l[i] <= p + 0.1 * A && X.l[i] >= p - 0.6 * A && X.c[i] > p && bull(X, i)) { put(S, i, 1, Math.min(X.l[i], p) - 0.25 * A); break; }
  if (X.c[i - 1] < p && X.h[i] >= p - 0.1 * A && X.h[i] <= p + 0.6 * A && X.c[i] < p && bear(X, i)) { put(S, i, -1, Math.max(X.h[i], p) + 0.25 * A); break; } } }); };
D.pa_tl = (X, S) => { const pv = PV(X, 3), used = new Set(); each(X, (i, A) => {
  for (const [k, d] of [['L', 1], ['H', -1]]) {
    const b = lastP(pv, i, k, 1, 200), a = lastP(pv, i, k, 2, 200); if (!a || !b || b.i - a.i < 5) continue;
    if (d > 0 ? !(b.p > a.p) : !(b.p < a.p)) continue;
    const sl = (b.p - a.p) / (b.i - a.i), v = j => a.p + sl * (j - a.i), key = k + a.i + ':' + b.i; if (used.has(key)) continue;
    let broken = false; for (let j = b.i + 1; j < i; j++) if (d > 0 ? X.c[j] < v(j) : X.c[j] > v(j)) { broken = true; break; } if (broken) { used.add(key); continue; }
    if (i - b.i < 4) continue; const lv = v(i);
    if (d > 0 && X.l[i] <= lv + 0.1 * A && X.c[i] > lv && bull(X, i)) { used.add(key); put(S, i, 1, lv - 0.5 * A); }
    if (d < 0 && X.h[i] >= lv - 0.1 * A && X.c[i] < lv && bear(X, i)) { used.add(key); put(S, i, -1, lv + 0.5 * A); }
  } }); };
D.pa_bo = (X, S) => { const sr = SR(X); each(X, (i, A) => { for (const v of sr[i] || []) { const p = v.p, strong = body(X, i) >= 0.5 * rng(X, i);
  if (X.c[i - 1] <= p && X.c[i] > p + 0.1 * A && bull(X, i) && strong) { put(S, i, 1, p - 0.6 * A); break; }
  if (X.c[i - 1] >= p && X.c[i] < p - 0.1 * A && bear(X, i) && strong) { put(S, i, -1, p + 0.6 * A); break; } } }); };
D.pa_fbo = (X, S) => { const sr = SR(X); each(X, (i, A) => { for (const v of sr[i] || []) { const p = v.p;
  if (X.c[i - 2] <= p && X.c[i - 1] > p && X.h[i - 1] - p < 1.5 * A && X.c[i] < p && bear(X, i)) { put(S, i, -1, Math.max(X.h[i], X.h[i - 1]) + 0.1 * A); break; }
  if (X.c[i - 2] >= p && X.c[i - 1] < p && p - X.l[i - 1] < 1.5 * A && X.c[i] > p && bull(X, i)) { put(S, i, 1, Math.min(X.l[i], X.l[i - 1]) - 0.1 * A); break; } } }); };
D.pa_rt = (X, S) => { const sr = SR(X), act = []; each(X, (i, A) => {
  for (let k = act.length - 1; k >= 0; k--) { const b = act[k]; if (i - b.j > 12) { act.splice(k, 1); continue; }
    if (b.d > 0) { if (X.c[i] < b.p - 0.3 * A) { act.splice(k, 1); continue; } if (i - b.j >= 2 && X.l[i] <= b.p + 0.15 * A && X.c[i] > b.p && bull(X, i)) { put(S, i, 1, b.p - 0.5 * A); act.splice(k, 1); } }
    else { if (X.c[i] > b.p + 0.3 * A) { act.splice(k, 1); continue; } if (i - b.j >= 2 && X.h[i] >= b.p - 0.15 * A && X.c[i] < b.p && bear(X, i)) { put(S, i, -1, b.p + 0.5 * A); act.splice(k, 1); } } }
  for (const v of sr[i] || []) { const p = v.p; if (act.some(b => Math.abs(b.p - p) < 0.1 * A)) continue; if (X.c[i - 1] <= p && X.c[i] > p + 0.1 * A) act.push({ p, j: i, d: 1 }); else if (X.c[i - 1] >= p && X.c[i] < p - 0.1 * A) act.push({ p, j: i, d: -1 }); } }); };
D.pa_pb = (X, S) => { const I = IMP(X), used = new Set(); each(X, (i, A) => { const d = I.d[i]; if (!d || I.Ri[i] < 0 || I.Ri[i] >= i) return; const rg = Math.abs(I.B[i] - I.A[i]); if (rg < 1.5 * A) return;
  const dep = d > 0 ? (I.B[i] - I.R[i]) / rg : (I.R[i] - I.B[i]) / rg, key = I.J[i] + ':' + I.Bi[i]; if (dep < 0.382 || dep > 0.786 || used.has(key)) return;
  if (d > 0 ? X.c[i] > X.h[i - 1] && bull(X, i) : X.c[i] < X.l[i - 1] && bear(X, i)) { used.add(key); put(S, i, d, d > 0 ? I.R[i] - 0.2 * A : I.R[i] + 0.2 * A); } }); };
D.pa_rev = (X, S) => { const ll = LL(X, 20), hh = HH(X, 20); let uL = -1, uH = -1; each(X, (i, A) => { if (body(X, i) < 0.6 * A) return;
  for (let k = 1; k <= 2; k++) { const j = i - k; if (bull(X, i) && X.l[j] === ll[j] && j !== uL && X.c[i] > X.h[j]) { uL = j; put(S, i, 1, X.l[j] - 0.1 * A); break; } if (bear(X, i) && X.h[j] === hh[j] && j !== uH && X.c[i] < X.l[j]) { uH = j; put(S, i, -1, X.h[j] + 0.1 * A); break; } } }); };
D.pa_rej = (X, S) => { const sr = SR(X); each(X, (i, A) => { const b = body(X, i), r = rng(X, i), lw = Math.min(X.o[i], X.c[i]) - X.l[i], uw = X.h[i] - Math.max(X.o[i], X.c[i]); if (r < 0.6 * A) return;
  for (const v of sr[i] || []) { const p = v.p; if (X.l[i] < p && X.c[i] > p && lw >= 2 * b && lw >= 0.5 * r) { put(S, i, 1, X.l[i] - 0.1 * A); break; } if (X.h[i] > p && X.c[i] < p && uw >= 2 * b && uw >= 0.5 * r) { put(S, i, -1, X.h[i] + 0.1 * A); break; } } }); };
D.pa_cdl = (X, S) => { const ll = LL(X, 10), hh = HH(X, 10); each(X, (i, A) => {
  const lo = Math.min(X.l[i - 2], X.l[i - 1], X.l[i]), hi = Math.max(X.h[i - 2], X.h[i - 1], X.h[i]), near = (r, j) => Math.abs(X.c[j] - (r > 0 ? X.h[j] : X.l[j])) <= 0.25 * rng(X, j);
  // tong yulduzi / kechki yulduz
  if (bear(X, i - 2) && body(X, i - 2) >= 0.6 * A && body(X, i - 1) <= 0.3 * body(X, i - 2) && bull(X, i) && X.c[i] > (X.o[i - 2] + X.c[i - 2]) / 2 && lo <= ll[i]) return put(S, i, 1, lo - 0.1 * A);
  if (bull(X, i - 2) && body(X, i - 2) >= 0.6 * A && body(X, i - 1) <= 0.3 * body(X, i - 2) && bear(X, i) && X.c[i] < (X.o[i - 2] + X.c[i - 2]) / 2 && hi >= hh[i]) return put(S, i, -1, hi + 0.1 * A);
  // uchta oq askar / uchta qora qargʻa
  if ([i - 2, i - 1, i].every(j => bull(X, j) && body(X, j) >= 0.4 * A && near(1, j)) && X.c[i] > X.c[i - 1] && X.c[i - 1] > X.c[i - 2] && X.l[i - 2] <= ll[i - 2] + 0.5 * A) return put(S, i, 1, X.l[i - 2] - 0.1 * A);
  if ([i - 2, i - 1, i].every(j => bear(X, j) && body(X, j) >= 0.4 * A && near(-1, j)) && X.c[i] < X.c[i - 1] && X.c[i - 1] < X.c[i - 2] && X.h[i - 2] >= hh[i - 2] - 0.5 * A) return put(S, i, -1, X.h[i - 2] + 0.1 * A);
  // teshuvchi chiziq / qora bulut
  if (bear(X, i - 1) && body(X, i - 1) >= 0.5 * A && bull(X, i) && X.o[i] <= X.c[i - 1] && X.c[i] > (X.o[i - 1] + X.c[i - 1]) / 2 && X.c[i] < X.o[i - 1] && Math.min(X.l[i], X.l[i - 1]) <= ll[i]) return put(S, i, 1, Math.min(X.l[i], X.l[i - 1]) - 0.1 * A);
  if (bull(X, i - 1) && body(X, i - 1) >= 0.5 * A && bear(X, i) && X.o[i] >= X.c[i - 1] && X.c[i] < (X.o[i - 1] + X.c[i - 1]) / 2 && X.c[i] > X.o[i - 1] && Math.max(X.h[i], X.h[i - 1]) >= hh[i]) return put(S, i, -1, Math.max(X.h[i], X.h[i - 1]) + 0.1 * A);
  // pinsetlar (tweezer)
  if (bear(X, i - 1) && bull(X, i) && Math.abs(X.l[i] - X.l[i - 1]) <= 0.05 * A && Math.min(X.l[i], X.l[i - 1]) <= ll[i]) return put(S, i, 1, Math.min(X.l[i], X.l[i - 1]) - 0.1 * A);
  if (bull(X, i - 1) && bear(X, i) && Math.abs(X.h[i] - X.h[i - 1]) <= 0.05 * A && Math.max(X.h[i], X.h[i - 1]) >= hh[i]) return put(S, i, -1, Math.max(X.h[i], X.h[i - 1]) + 0.1 * A);
}); };
D.pa_eng = (X, S) => { const ll = LL(X, 10), hh = HH(X, 10); each(X, (i, A) => {
  if (bull(X, i) && bear(X, i - 1) && X.o[i] <= X.c[i - 1] && X.c[i] >= X.o[i - 1] && body(X, i) > body(X, i - 1) && Math.min(X.l[i], X.l[i - 1]) <= ll[i]) put(S, i, 1, Math.min(X.l[i], X.l[i - 1]) - 0.1 * A);
  else if (bear(X, i) && bull(X, i - 1) && X.o[i] >= X.c[i - 1] && X.c[i] <= X.o[i - 1] && body(X, i) > body(X, i - 1) && Math.max(X.h[i], X.h[i - 1]) >= hh[i]) put(S, i, -1, Math.max(X.h[i], X.h[i - 1]) + 0.1 * A); }); };
D.pa_pin = (X, S) => { const ll = LL(X, 10), hh = HH(X, 10); each(X, (i, A) => { const r = rng(X, i); if (r < 0.8 * A) return; const b = body(X, i), lw = Math.min(X.o[i], X.c[i]) - X.l[i], uw = X.h[i] - Math.max(X.o[i], X.c[i]);
  if (lw >= 0.6 * r && b <= 0.3 * r && X.l[i] <= ll[i]) put(S, i, 1, X.l[i] - 0.1 * A); else if (uw >= 0.6 * r && b <= 0.3 * r && X.h[i] >= hh[i]) put(S, i, -1, X.h[i] + 0.1 * A); }); };
D.pa_ib = (X, S) => each(X, (i, A) => { const m = i - 2; if (!(X.h[i - 1] <= X.h[m] && X.l[i - 1] >= X.l[m]) || rng(X, m) < 0.6 * A) return; if (X.c[i] > X.h[m]) put(S, i, 1, X.l[m] - 0.05 * A); else if (X.c[i] < X.l[m]) put(S, i, -1, X.h[m] + 0.05 * A); });
D.pa_obar = (X, S) => each(X, (i, A) => { const r = rng(X, i); if (!(X.h[i] > X.h[i - 1] && X.l[i] < X.l[i - 1]) || r < 1.2 * A) return; if (X.c[i] >= X.h[i] - 0.25 * r) put(S, i, 1, X.l[i] - 0.05 * A); else if (X.c[i] <= X.l[i] + 0.25 * r) put(S, i, -1, X.h[i] + 0.05 * A); });
D.pa_rng = (X, S) => { const ax = ADX(X).adx, hh = HH(X, 40), ll = LL(X, 40); each(X, (i, A) => { if (!(ax[i] < 20)) return; const hi = hh[i - 1], lo = ll[i - 1], w = hi - lo; if (w < 3 * A || w > 10 * A) return;
  if (X.l[i] <= lo + 0.15 * w && X.c[i] > lo && bull(X, i)) put(S, i, 1, lo - 0.5 * A, { tp: (hi + lo) / 2 }); else if (X.h[i] >= hi - 0.15 * w && X.c[i] < hi && bear(X, i)) put(S, i, -1, hi + 0.5 * A, { tp: (hi + lo) / 2 }); }); };
D.pa_ch = (X, S) => { const N = 50; each(X, (i, A) => {
  let sx = 0, sy = 0, sxy = 0, sxx = 0; for (let k = 0; k < N; k++) { const y = X.c[i - N + k]; sx += k; sy += y; sxy += k * y; sxx += k * k; }
  const b = (N * sxy - sx * sy) / (N * sxx - sx * sx), a = (sy - b * sx) / N; let q = 0; for (let k = 0; k < N; k++) { const r = X.c[i - N + k] - (a + b * k); q += r * r; }
  const s = Math.sqrt(q / N), f = a + b * N, up = f + 2 * s, lo = f - 2 * s; if (Math.abs(b) * N < A) return;
  if (b > 0 && X.l[i] <= lo && X.c[i] > lo && bull(X, i)) put(S, i, 1, lo - 0.5 * A, { tp: f + s }); else if (b < 0 && X.h[i] >= up && X.c[i] < up && bear(X, i)) put(S, i, -1, up + 0.5 * A, { tp: f - s }); }, W0); };
D.pa_mom = (X, S) => { const e = E(X, 20); let hc = null; each(X, (i, A) => { const k = [i - 2, i - 1, i];
  let mx = -Infinity, mn = Infinity; for (let j = i - 20; j < i; j++) { mx = Math.max(mx, X.c[j]); mn = Math.min(mn, X.c[j]); }
  if (k.every(j => bull(X, j) && body(X, j) >= 0.5 * A) && X.c[i] > X.c[i - 1] && X.c[i - 1] > X.c[i - 2] && X.c[i] > e[i] && X.c[i] > mx) put(S, i, 1, X.l[i - 2] - 0.1 * A);
  else if (k.every(j => bear(X, j) && body(X, j) >= 0.5 * A) && X.c[i] < X.c[i - 1] && X.c[i - 1] < X.c[i - 2] && X.c[i] < e[i] && X.c[i] < mn) put(S, i, -1, X.h[i - 2] + 0.1 * A); }); };
D.pa_cmp = (X, S) => each(X, (i, A) => { const j = i - 1; let nr = true; for (let k = j - 6; k < j; k++) if (rng(X, k) <= rng(X, j)) { nr = false; break; } if (!nr) return;
  if (X.c[i] > X.h[j]) put(S, i, 1, X.l[j] - 0.1 * A); else if (X.c[i] < X.l[j]) put(S, i, -1, X.h[j] + 0.1 * A); });
D.pa_vex = (X, S) => each(X, (i) => { const A = X.atr[i - 1], r = rng(X, i); if (!(A > 0) || r < 2 * A) return; const m = (X.h[i] + X.l[i]) / 2; if (X.c[i] >= X.h[i] - 0.2 * r) put(S, i, 1, m); else if (X.c[i] <= X.l[i] + 0.2 * r) put(S, i, -1, m); });

// ================= 2–3. ICT / SMC =================
D.smc_bos = (X, S) => { const st = STR(X), pv = PV(X, 3); each(X, (i, A) => { const e = st.ev[i]; if (!e || e.type !== 'BOS') return; const q = lastP(pv, i, e.dir > 0 ? 'L' : 'H'); put(S, i, e.dir, q ? q.p - e.dir * 0.1 * A : null); }); };
D.smc_choch = (X, S) => { const st = STR(X); each(X, (i, A) => { const e = st.ev[i]; if (!e || e.type !== 'CHoCH') return; put(S, i, e.dir, e.dir > 0 ? ext(X, e.from, i, true) - 0.1 * A : ext(X, e.from, i, false) + 0.1 * A); }); };
D.ict_cisd = (X, S) => { const used = new Set(), ll = LL(X, 20), hh = HH(X, 20); each(X, (i, A) => {   // ketma-ket qarama-qarshi shamlar seriyasining ochilishidan oʻtib yopilish
  for (const d of [1, -1]) { const opp = j => d > 0 ? bear(X, j) : bull(X, j); let e = i - 1; while (e > i - 10 && !opp(e)) e--; if (e <= i - 10 || !opp(e)) continue;
    let s = e; while (s > e - 8 && s > 1 && opp(s - 1)) s--; if (e - s < 1) continue; const lv = X.o[s], key = s * d; if (used.has(key)) continue;
    const ex = ext(X, s, i - 1, d > 0); if (d > 0 ? ex > ll[e] + 1e-12 : ex < hh[e] - 1e-12) continue;
    if (d > 0 ? X.c[i] > lv && X.c[i - 1] <= lv : X.c[i] < lv && X.c[i - 1] >= lv) { used.add(key); put(S, i, d, ex - d * 0.1 * A); break; } } }); };
D.ict_mss = (X, S) => { const st = STR(X); each(X, (i, A) => { const e = st.ev[i]; if (!e || e.type !== 'CHoCH') return; const up = e.dir > 0, fv = up ? X.l[i] - X.h[i - 2] > 0.2 * A || X.l[i - 1] - X.h[i - 3] > 0.2 * A : X.l[i - 2] - X.h[i] > 0.2 * A || X.l[i - 3] - X.h[i - 1] > 0.2 * A;
  if (rng(X, i) >= 1.5 * A || fv) put(S, i, e.dir, up ? ext(X, e.from, i, true) - 0.1 * A : ext(X, e.from, i, false) + 0.1 * A); }); };
D.smc_rev = (X, S) => { const st = STR(X), sw = SWP(X, 3); each(X, (i, A) => { const e = st.ev[i]; if (!e || e.type !== 'CHoCH') return; let s = null;
  for (let k = i; k >= i - 20 && k >= 0 && !s; k--) for (const v of sw[k] || []) if (v.d === e.dir) { s = v; break; }
  if (s) put(S, i, e.dir, s.ext - e.dir * 0.1 * A); }); };
D.ict_kz = (X, S) => { const st = STR(X), h = HTF(X), pv = PV(X, 3); each(X, (i, A) => { const e = st.ev[i], tm = X.tm[i]; if (!e || e.type !== 'BOS' || e.dir !== h[i] || !(inW(tm, TM.lkz) || inW(tm, TM.nykz))) return; const q = lastP(pv, i, e.dir > 0 ? 'L' : 'H'); put(S, i, e.dir, q ? q.p - e.dir * 0.1 * A : null); }); };
D.ict_sw = (X, S) => { const sw = SWP(X, 3); each(X, (i, A) => { for (const v of sw[i] || []) if (v.back) { put(S, i, v.d, v.ext - v.d * 0.1 * A); break; } }); };
D.ict_bsl = (X, S) => { const sw = SWP(X, 5); each(X, (i, A) => { for (const v of sw[i] || []) if (v.back && v.d < 0 && v.maj) { put(S, i, -1, v.ext + 0.1 * A); break; } }); };
D.ict_ssl = (X, S) => { const sw = SWP(X, 5); each(X, (i, A) => { for (const v of sw[i] || []) if (v.back && v.d > 0 && v.maj) { put(S, i, 1, v.ext - 0.1 * A); break; } }); };
D.liq_sh = (X, S) => { const sw = SWP(X, 3); each(X, (i, A) => { for (const v of sw[i - 1] || []) { const j = i - 1; if (v.d > 0 && X.c[i] > X.h[j] && bull(X, i)) { put(S, i, 1, X.l[j] - 0.1 * A); break; } if (v.d < 0 && X.c[i] < X.l[j] && bear(X, i)) { put(S, i, -1, X.h[j] + 0.1 * A); break; } } }); };
D.smc_idm = (X, S) => { const sw = SWP(X, 1), st = STR(X); each(X, (i, A) => { for (const v of sw[i] || []) if (v.back && st.tr[i - 1] === v.d) { put(S, i, v.d, v.ext - v.d * 0.1 * A); break; } }); };
D.ict_macro = (X, S) => { const sw = SWP(X, 3); each(X, (i, A) => { if (!TM.macro.some(w => inW(X.tm[i], w))) return; for (const v of sw[i] || []) if (v.back) { put(S, i, v.d, v.ext - v.d * 0.1 * A); break; } }); };
D.ict_ob = (X, S) => { for (const o of OBZ(X, 'BOS')) { const k = o.touch, z = o.z; if (k < 0 || k - o.e.i > 60 || (o.brk >= 0 && o.brk < k)) continue; const A = X.atr[k]; put(S, k, z.d, z.d > 0 ? z.bot - 0.15 * A : z.top + 0.15 * A, { e: z.d > 0 ? z.top : z.bot }); } };
D.ict_mit = (X, S) => { for (const o of OBZ(X, 'CHoCH')) { const k = o.touch, z = o.z; if (k < 0 || k - o.e.i > 60 || (o.brk >= 0 && o.brk < k)) continue; const A = X.atr[k]; put(S, k, z.d, z.d > 0 ? z.bot - 0.15 * A : z.top + 0.15 * A, { e: z.d > 0 ? z.top : z.bot }); } };
function breakers(X) {   // buzilgan OB → qarama-qarshi yoʻnalishdagi breaker
  return memo(X, 'brk', () => OBZ(X, '').filter(o => o.brk >= 0).map(o => { const z = o.z, d = -z.d; let k = -1;
    for (let j = o.brk + 1; j < X.n && j <= o.brk + 60; j++) { if (d < 0 ? X.h[j] >= z.bot : X.l[j] <= z.top) { k = j; break; } if (d < 0 ? X.c[j] > z.top : X.c[j] < z.bot) break; }
    return { z, d, kb: o.brk, k }; }));
}
D.ict_brk = (X, S) => { for (const b of breakers(X)) { if (b.k < 0) continue; const A = X.atr[b.k]; put(S, b.k, b.d, b.d < 0 ? b.z.top + 0.15 * A : b.z.bot - 0.15 * A, { e: b.d < 0 ? b.z.bot : b.z.top }); } };
D.ict_uni = (X, S) => { const fv = FVG(X); for (const b of breakers(X)) {
  const f = fv.find(q => q.d === b.d && q.c >= b.kb - 3 && q.c <= b.kb + 2 && Math.min(q.top, b.z.top) > Math.max(q.bot, b.z.bot)); if (!f) continue;
  const top = Math.min(f.top, b.z.top), bot = Math.max(f.bot, b.z.bot);
  for (let k = Math.max(b.kb, f.c) + 1; k < X.n && k <= b.kb + 60; k++) { if (b.d < 0 ? X.h[k] >= bot : X.l[k] <= top) { const A = X.atr[k]; put(S, k, b.d, b.d < 0 ? b.z.top + 0.15 * A : b.z.bot - 0.15 * A, { e: b.d < 0 ? bot : top }); break; } if (b.d < 0 ? X.c[k] > b.z.top : X.c[k] < b.z.bot) break; } } };
D.ict_rjb = (X, S) => { const pv = PV(X, 3); for (const q of pv.P) { const i = q.i, r = rng(X, i), A = X.atr[i]; if (!(A > 0) || r < 0.8 * A) continue;
  const up = q.k === 'L', w = up ? Math.min(X.o[i], X.c[i]) - X.l[i] : X.h[i] - Math.max(X.o[i], X.c[i]); if (w < 0.5 * r) continue;
  const top = up ? Math.min(X.o[i], X.c[i]) : X.h[i], bot = up ? X.l[i] : Math.max(X.o[i], X.c[i]);
  for (let k = i + 4; k < X.n && k <= i + 60; k++) { if (up ? X.l[k] <= top : X.h[k] >= bot) { const a = X.atr[k]; put(S, k, up ? 1 : -1, up ? bot - 0.1 * a : top + 0.1 * a, { e: up ? top : bot }); break; } if (up ? X.c[k] < bot : X.c[k] > top) break; } } };
D.ict_fvg = (X, S) => { for (const z of FVG(X)) { const k = z.touch; if (k < 0 || k - z.c > 40) continue; const A = X.atr[k]; put(S, k, z.d, z.d > 0 ? z.bot - 0.25 * A : z.top + 0.25 * A, { e: z.d > 0 ? z.top : z.bot }); } };
D.ict_ce = (X, S) => { for (const z of FVG(X)) { const ce = (z.top + z.bot) / 2; for (let k = z.c + 1; k < X.n && k <= z.c + 40; k++) if (z.d > 0 ? X.l[k] <= ce : X.h[k] >= ce) { const A = X.atr[k]; put(S, k, z.d, z.d > 0 ? z.bot - 0.25 * A : z.top + 0.25 * A, { e: ce }); break; } } };
D.ict_ifvg = (X, S) => { for (const z of FVG(X)) { const d = -z.d; let kx = -1;
  for (let k = z.c + 1; k < X.n && k <= z.c + 40; k++) if (d > 0 ? X.c[k] > z.top : X.c[k] < z.bot) { kx = k; break; } if (kx < 0) continue;
  for (let k = kx + 1; k < X.n && k <= kx + 40; k++) { if (d > 0 ? X.l[k] <= z.top : X.h[k] >= z.bot) { const A = X.atr[k]; put(S, k, d, d > 0 ? z.bot - 0.25 * A : z.top + 0.25 * A, { e: d > 0 ? z.top : z.bot }); break; } if (d > 0 ? X.c[k] < z.bot : X.c[k] > z.top) break; } } };
D.ict_bpr = (X, S) => { const fv = FVG(X); for (let b = 0; b < fv.length; b++) { const f2 = fv[b];
  for (let a = b - 1; a >= 0 && f2.c - fv[a].c <= 20; a--) { const f1 = fv[a]; if (f1.d === f2.d) continue; const top = Math.min(f1.top, f2.top), bot = Math.max(f1.bot, f2.bot); if (top <= bot) continue; const d = f2.d;
    for (let k = f2.c + 1; k < X.n && k <= f2.c + 40; k++) { if (d > 0 ? X.l[k] <= top : X.h[k] >= bot) { const A = X.atr[k]; put(S, k, d, d > 0 ? bot - 0.25 * A : top + 0.25 * A, { e: d > 0 ? top : bot }); break; } if (d > 0 ? X.c[k] < bot : X.c[k] > top) break; } break; } } };
D.ict_disp = (X, S) => each(X, (i, A) => { const j = i - 1, r = rng(X, j); if (body(X, j) < 1.5 * A) return; const m = (X.h[j] + X.l[j]) / 2;
  if (bull(X, j) && X.c[j] >= X.h[j] - 0.25 * r && X.l[i] > X.h[i - 2] && X.c[i] >= m) put(S, i, 1, X.l[j] - 0.1 * A); else if (bear(X, j) && X.c[j] <= X.l[j] + 0.25 * r && X.h[i] < X.l[i - 2] && X.c[i] <= m) put(S, i, -1, X.h[j] + 0.1 * A); });
D.ict_sb = (X, S) => { const sw = SWP(X, 3); for (const z of FVG(X)) { if (!TM.sb.some(w => inW(X.tm[z.c], w))) continue; let ok2 = false;
  for (let k = z.c; k >= z.c - 16 && k >= 0 && !ok2; k--) for (const v of sw[k] || []) if (v.d === z.d) { ok2 = true; break; } if (!ok2 || z.touch < 0 || z.touch - z.c > 12) continue;
  const A = X.atr[z.touch]; put(S, z.touch, z.d, z.d > 0 ? z.bot - 0.25 * A : z.top + 0.25 * A, { e: z.d > 0 ? z.top : z.bot }); } };
D.ict_2022 = (X, S) => { const sw = SWP(X, 3), st = STR(X), fv = FVG(X); for (let si = 0; si < X.n; si++) for (const s of sw[si] || []) {
  const ch = st.list.find(e => e.i > si && e.i <= si + 20 && e.dir === s.d && e.type === 'CHoCH'); if (!ch) continue;
  const f = fv.find(q => q.d === s.d && q.c >= si && q.c <= ch.i + 2); if (!f) continue;
  for (let k = Math.max(ch.i, f.c) + 1; k < X.n && k <= ch.i + 30; k++) { if (s.d > 0 ? X.l[k] <= f.top : X.h[k] >= f.bot) { const A = X.atr[k]; put(S, k, s.d, s.ext - s.d * 0.1 * A, { e: s.d > 0 ? f.top : f.bot }); break; } if (s.d > 0 ? X.c[k] < s.ext : X.c[k] > s.ext) break; } } };
D.smc_iof = (X, S) => { const st = STR(X), run = new Int8Array(X.n); let c = 0, d = 0; for (const e of st.list) { if (e.type === 'BOS' && e.dir === d) c++; else { d = e.dir; c = e.type === 'BOS' ? 1 : 0; } if (c >= 2) run[e.i] = d; }
  let cur = 0; const of = new Int8Array(X.n); for (let i = 0; i < X.n; i++) { const e = st.ev[i]; if (e) cur = run[i] || 0; of[i] = cur; }
  for (const z of FVG(X)) { if (of[z.c] !== z.d || z.touch < 0 || z.touch - z.c > 40) continue; const A = X.atr[z.touch]; put(S, z.touch, z.d, z.d > 0 ? z.bot - 0.25 * A : z.top + 0.25 * A, { e: z.d > 0 ? z.top : z.bot }); } };
D.smc_sd = (X, S) => { const zs = []; each(X, (i, A) => {
  for (let m = 1; m <= 3; m++) { const b1 = i - 3, b0 = b1 - m + 1; if (b0 < 1) continue; let lo = Infinity, hi = -Infinity, bt = -Infinity, bb = Infinity, okb = true;
    for (let k = b0; k <= b1; k++) { if (body(X, k) > 0.5 * rng(X, k)) okb = false; lo = Math.min(lo, X.l[k]); hi = Math.max(hi, X.h[k]); bt = Math.max(bt, X.o[k], X.c[k]); bb = Math.min(bb, X.o[k], X.c[k]); }
    if (!okb || hi - lo > 1.2 * A) continue; let mx = -Infinity, mn = Infinity; for (let k = b1 + 1; k <= i; k++) { mx = Math.max(mx, X.c[k]); mn = Math.min(mn, X.c[k]); }
    if (mx - hi >= 1.5 * A && bull(X, b1 + 1) && body(X, b1 + 1) >= 0.6 * A) { zs.push({ d: 1, top: bt, bot: lo, c: i }); break; }
    if (lo - mn >= 1.5 * A && bear(X, b1 + 1) && body(X, b1 + 1) >= 0.6 * A) { zs.push({ d: -1, top: hi, bot: bb, c: i }); break; } } });
  for (const z of zs) for (let k = z.c + 1; k < X.n && k <= z.c + 100; k++) if (z.d > 0 ? X.l[k] <= z.top : X.h[k] >= z.bot) { const A = X.atr[k]; put(S, k, z.d, z.d > 0 ? z.bot - 0.15 * A : z.top + 0.15 * A, { e: z.d > 0 ? z.top : z.bot }); break; } };
D.ict_ote = (X, S) => { const I = IMP(X), used = new Set(); each(X, (i, A) => { const d = I.d[i]; if (!d || I.Ri[i] < 0) return; const rg = Math.abs(I.B[i] - I.A[i]), key = I.J[i] + ':' + I.Bi[i]; if (rg < 1.5 * A || used.has(key)) return;
  const dep = d > 0 ? (I.B[i] - I.R[i]) / rg : (I.R[i] - I.B[i]) / rg; if (dep < 0.62 || dep > 0.79) return;
  if (d > 0 ? X.c[i] > X.o[i] : X.c[i] < X.o[i]) { used.add(key); put(S, i, d, I.A[i] - d * 0.1 * A); } }); };
D.ict_pd = (X, S) => { const pv = PV(X, 5), used = new Set(); each(X, (i, A) => { const H = lastP(pv, i, 'H', 1, 300), L = lastP(pv, i, 'L', 1, 300); if (!H || !L) return; const rg = H.p - L.p; if (rg < 3 * A) return; const key = H.i + ':' + L.i;
  if (X.c[i] < L.p + 0.25 * rg && X.c[i] > L.p && bull(X, i) && X.c[i] > X.h[i - 1] && !used.has(key + 'b')) { used.add(key + 'b'); put(S, i, 1, Math.min(X.l[i], L.p) - 0.2 * A, { tp: L.p + 0.5 * rg }); }
  else if (X.c[i] > H.p - 0.25 * rg && X.c[i] < H.p && bear(X, i) && X.c[i] < X.l[i - 1] && !used.has(key + 's')) { used.add(key + 's'); put(S, i, -1, Math.max(X.h[i], H.p) + 0.2 * A, { tp: L.p + 0.5 * rg }); } }); };
D.ict_dbias = (X, S) => { let last = -1; each(X, (i) => { const di = X.di[i]; if (di === last || di < 1 || X.tm[i] < TM.lon[0] || X.tm[i] >= TM.lon[0] + 60) return; last = di; const p = X.D[di - 1]; if (p.i1 - p.i0 < 20) return;
  const r = p.h - p.l; if (Math.abs(p.c - p.o) < 0.3 * r) return; put(S, i, p.c > p.o ? 1 : -1, null); }); };
D.ict_wbias = (X, S) => { let last = -1; each(X, (i) => { const di = X.di[i], wi = X.wi[i]; if (di === last || wi < 1 || X.tm[i] < TM.lon[0] || X.tm[i] >= TM.lon[0] + 60) return; last = di; const p = X.W[wi - 1]; if (p.i1 - p.i0 < 100) return;
  const r = p.h - p.l; if (Math.abs(p.c - p.o) < 0.3 * r) return; put(S, i, p.c > p.o ? 1 : -1, null); }); };
function gapStrat(X, S, key, gi) {   // ochilish boʻshligʻi (NWOG/NDOG): narx boʻshliq chetiga birinchi qaytganda — tayanch/qarshilik
  for (let g = 1; g < key.length; g++) { const cur = key[g], prev = key[g - 1], i0 = cur.i0, a = X.atr[i0]; if (!(a > 0) || X.t[i0] - X.t[prev.i1] < 2 * X.sec) continue;
    const top = Math.max(prev.c, X.o[i0]), bot = Math.min(prev.c, X.o[i0]); if (top - bot < 0.1 * a) continue; let side = 0;
    for (let k = i0 + 1; k <= Math.min(X.n - 1, i0 + gi); k++) { const A = X.atr[k];
      if (!side) { side = X.c[k] > top ? 1 : X.c[k] < bot ? -1 : 0; continue; }
      if (side > 0 && X.l[k] <= top) { put(S, k, 1, bot - 0.25 * A, { e: top }); break; } if (side < 0 && X.h[k] >= bot) { put(S, k, -1, top + 0.25 * A, { e: bot }); break; } } }
}
D.ict_nwog = (X, S) => gapStrat(X, S, X.W, 5 * 24 * X.k);
D.ict_ndog = (X, S) => gapStrat(X, S, X.D, 20 * X.k);
D.ict_judas = (X, S) => { const se = SES(X), done = new Set(); each(X, (i, A) => { const di = X.di[i], g = se[di], tm = X.tm[i]; if (!inW(tm, TM.lkz) || g.asH == null || g.mo == null || done.has(di)) return;
  let hi = -Infinity, lo = Infinity; for (let k = X.D[di].i0; k <= i; k++) if (X.tm[k] >= TM.midnight) { hi = Math.max(hi, X.h[k]); lo = Math.min(lo, X.l[k]); }
  if (hi > g.asH && X.c[i] < g.mo && X.c[i - 1] >= g.mo) { done.add(di); put(S, i, -1, hi + 0.1 * A); } else if (lo < g.asL && X.c[i] > g.mo && X.c[i - 1] <= g.mo) { done.add(di); put(S, i, 1, lo - 0.1 * A); } }); };
D.ict_po3 = (X, S) => { const se = SES(X), done = new Set(); each(X, (i, A) => { const di = X.di[i], g = se[di], tm = X.tm[i]; if (!inW(tm, TM.nykz) || g.asH == null || g.mo == null || done.has(di)) return;
  let hi = -Infinity, lo = Infinity; for (let k = X.D[di].i0; k < i; k++) if (X.tm[k] >= TM.midnight) { hi = Math.max(hi, X.h[k]); lo = Math.min(lo, X.l[k]); }
  if (lo < g.asL && X.c[i] > g.mo && X.c[i] > X.h[i - 1] && bull(X, i)) { done.add(di); put(S, i, 1, lo - 0.1 * A); } else if (hi > g.asH && X.c[i] < g.mo && X.c[i] < X.l[i - 1] && bear(X, i)) { done.add(di); put(S, i, -1, hi + 0.1 * A); } }); };
D.ict_smt = (X, S) => { const P = X.partner; if (!P || !P.length) return; const m = new Map(P.map(b => [b.t, b])), pv = PV(X, 3), used = new Set(), inv = X.inv;
  const at = (i, f) => { let v = null; for (let k = i - 1; k <= i + 1; k++) { const b = k >= 0 && k < X.n ? m.get(X.t[k]) : null; if (b) v = v == null ? b[f] : f === 'l' ? Math.min(v, b.l) : Math.max(v, b.h); } return v; };
  each(X, (i, A) => { const b = m.get(X.t[i]); if (!b) return;
    const L = lastP(pv, i, 'L', 1, 40); if (L && !used.has('L' + L.i) && X.l[i] < L.p && X.c[i] > L.p) { const r = inv ? at(L.i, 'h') : at(L.i, 'l'); if (r != null && (inv ? b.h < r : b.l > r)) { used.add('L' + L.i); put(S, i, 1, X.l[i] - 0.1 * A); return; } }
    const H = lastP(pv, i, 'H', 1, 40); if (H && !used.has('H' + H.i) && X.h[i] > H.p && X.c[i] < H.p) { const r = inv ? at(H.i, 'l') : at(H.i, 'h'); if (r != null && (inv ? b.l > r : b.h < r)) { used.add('H' + H.i); put(S, i, -1, X.h[i] + 0.1 * A); } } }); };

// ================= 4. INDIKATORLAR =================
const cross = (X, S, a, b, sl) => each(X, (i, A) => { if (!ok(a[i - 1]) || !ok(b[i - 1])) return; if (xUp(a, b, i)) put(S, i, 1, sl ? sl(i, 1, A) : null); else if (xDn(a, b, i)) put(S, i, -1, sl ? sl(i, -1, A) : null); });
D.ind_emax = (X, S) => cross(X, S, E(X, 9), E(X, 21));
D.ind_smax = (X, S) => cross(X, S, SM(X, 20), SM(X, 50));
D.ind_gc = (X, S) => { const a = SM(X, 50), b = SM(X, 200); each(X, (i) => { if (ok(b[i - 1]) && xUp(a, b, i)) put(S, i, 1, null); }, 200); };
D.ind_dc = (X, S) => { const a = SM(X, 50), b = SM(X, 200); each(X, (i) => { if (ok(b[i - 1]) && xDn(a, b, i)) put(S, i, -1, null); }, 200); };
D.ind_emapb = (X, S) => { const e20 = E(X, 20), e50 = E(X, 50); each(X, (i, A) => { const up = e20[i] > e50[i] && e50[i] > e50[i - 5], dn = e20[i] < e50[i] && e50[i] < e50[i - 5];
  if (up && X.l[i] <= e20[i] && X.c[i] > e20[i] && bull(X, i) && X.l[i - 1] > e20[i - 1] && X.l[i - 2] > e20[i - 2]) put(S, i, 1, Math.min(X.l[i], e50[i]) - 0.2 * A);
  else if (dn && X.h[i] >= e20[i] && X.c[i] < e20[i] && bear(X, i) && X.h[i - 1] < e20[i - 1] && X.h[i - 2] < e20[i - 2]) put(S, i, -1, Math.max(X.h[i], e50[i]) + 0.2 * A); }, 100); };
D.ind_rib = (X, S) => { const P = [8, 13, 21, 34, 55].map(p => E(X, p)), al = (i, d) => P.every((e, k) => k === 0 || (d > 0 ? P[k - 1][i] > e[i] : P[k - 1][i] < e[i])); each(X, (i) => { if (al(i, 1) && !al(i - 1, 1)) put(S, i, 1, null); else if (al(i, -1) && !al(i - 1, -1)) put(S, i, -1, null); }, 120); };
D.ind_e200 = (X, S) => { const e = E(X, 200); each(X, (i) => { if (xUp(X.c, e, i)) put(S, i, 1, null); else if (xDn(X.c, e, i)) put(S, i, -1, null); }, 400); };
D.ind_5020 = (X, S) => { const a = SM(X, 50), b = SM(X, 200); each(X, (i) => { if (!ok(b[i])) return; if (a[i] > b[i] && xUp(X.c, a, i)) put(S, i, 1, null); else if (a[i] < b[i] && xDn(X.c, a, i)) put(S, i, -1, null); }, 200); };
D.ind_rsiob = (X, S) => { const r = RSI(X, 14); each(X, (i) => { if (xUpV(r, 30, i)) put(S, i, 1, null); else if (xDnV(r, 70, i)) put(S, i, -1, null); }); };
function divg(X, S, osc, hidden, lo = 40, hi = 60) { const pv = PV(X, 3); let lc = -1; each(X, (i, A) => { const c = pv.cnt[i]; if (c === lc) return; lc = c; const q = pv.P[c - 1]; if (!q || q.i + 3 !== i) return;
  const p = lastP(pv, i, q.k, 2, 80); if (!p || q.i - p.i < 5 || !ok(osc[p.i]) || !ok(osc[q.i])) return;
  if (q.k === 'L') { const div = hidden ? q.p > p.p && osc[q.i] < osc[p.i] - 2 : q.p < p.p && osc[q.i] > osc[p.i] + 2 && osc[p.i] < lo; if (div) put(S, i, 1, q.p - 0.2 * A); }
  else { const div = hidden ? q.p < p.p && osc[q.i] > osc[p.i] + 2 : q.p > p.p && osc[q.i] < osc[p.i] - 2 && osc[p.i] > hi; if (div) put(S, i, -1, q.p + 0.2 * A); } }); }
D.ind_rsidiv = (X, S) => divg(X, S, RSI(X, 14), false);
D.ind_rsihd = (X, S) => divg(X, S, RSI(X, 14), true);
D.ind_rsitl = (X, S) => { const r = RSI(X, 14), n = X.n, ph = [], pl = [], used = new Set(); for (let i = 3; i < n - 3; i++) { if (!ok(r[i - 3])) continue; let H = 1, L = 1; for (let k = 1; k <= 3; k++) { if (!(r[i] > r[i - k] && r[i] >= r[i + k])) H = 0; if (!(r[i] < r[i - k] && r[i] <= r[i + k])) L = 0; } if (H) ph.push(i); if (L) pl.push(i); }
  let a = 0, b = 0; each(X, (i) => { while (a < ph.length && ph[a] + 3 <= i) a++; while (b < pl.length && pl[b] + 3 <= i) b++;
    if (a >= 2) { const p1 = ph[a - 2], p2 = ph[a - 1]; if (r[p2] < r[p1] && i - p2 <= 30 && !used.has('h' + p2)) { const v = j => r[p1] + (r[p2] - r[p1]) / (p2 - p1) * (j - p1); if (r[i - 1] <= v(i - 1) && r[i] > v(i)) { used.add('h' + p2); put(S, i, 1, null); return; } } }
    if (b >= 2) { const p1 = pl[b - 2], p2 = pl[b - 1]; if (r[p2] > r[p1] && i - p2 <= 30 && !used.has('l' + p2)) { const v = j => r[p1] + (r[p2] - r[p1]) / (p2 - p1) * (j - p1); if (r[i - 1] >= v(i - 1) && r[i] < v(i)) { used.add('l' + p2); put(S, i, -1, null); } } } }); };
D.ind_rsi50 = (X, S) => { const r = RSI(X, 14); each(X, (i) => { if (xUpV(r, 50, i)) put(S, i, 1, null); else if (xDnV(r, 50, i)) put(S, i, -1, null); }); };
D.ind_rsifs = (X, S) => { const r = RSI(X, 14); let st = null; each(X, (i) => { const v = r[i]; if (!ok(v)) return;
  if (v < 30) st = { d: 1, x: -Infinity, y: Infinity, ph: 0 }; else if (v > 70) st = { d: -1, x: Infinity, y: -Infinity, ph: 0 };
  if (!st) return;
  if (st.d > 0) { if (st.ph === 0) { if (v > st.x) st.x = v; if (r[i - 1] > v && st.x > 30) st.ph = 1, st.y = v; } else { if (v < 30) { st = null; return; } if (v < st.y) st.y = v; if (v > st.x) { put(S, i, 1, null); st = null; } } }
  else { if (st.ph === 0) { if (v < st.x) st.x = v; if (r[i - 1] < v && st.x < 70) st.ph = 1, st.y = v; } else { if (v > 70) { st = null; return; } if (v > st.y) st.y = v; if (v < st.x) { put(S, i, -1, null); st = null; } } } }); };
D.ind_macdx = (X, S) => { const m = MACD(X); cross(X, S, m.m, m.s); };
D.ind_macddiv = (X, S) => divg(X, S, MACD(X).m, false, Infinity, -Infinity);
D.ind_macdh = (X, S) => { const h = MACD(X).h; each(X, (i) => { let mn = Infinity, mx = -Infinity; for (let k = i - 10; k < i; k++) { mn = Math.min(mn, h[k]); mx = Math.max(mx, h[k]); }
  if (h[i - 1] < 0 && h[i] > h[i - 1] && h[i - 1] <= h[i - 2] && h[i - 1] <= mn) put(S, i, 1, null); else if (h[i - 1] > 0 && h[i] < h[i - 1] && h[i - 1] >= h[i - 2] && h[i - 1] >= mx) put(S, i, -1, null); }); };
D.ind_macd0 = (X, S) => { const m = MACD(X).m; each(X, (i) => { if (xUpV(m, 0, i)) put(S, i, 1, null); else if (xDnV(m, 0, i)) put(S, i, -1, null); }); };
D.ind_bbsq = (X, S) => { const b = BB(X); let arm = -1; each(X, (i) => { let mn = Infinity; for (let k = i - 120; k < i; k++) if (ok(b.w[k])) mn = Math.min(mn, b.w[k]); if (b.w[i - 1] <= mn * 1.02) arm = i;
  if (arm >= 0 && i - arm <= 10) { if (X.c[i] > b.up[i]) { put(S, i, 1, b.m[i]); arm = -1; } else if (X.c[i] < b.lo[i]) { put(S, i, -1, b.m[i]); arm = -1; } } }, 140); };
D.ind_bbbo = (X, S) => { const b = BB(X); each(X, (i) => { if (xUp(X.c, b.up, i)) put(S, i, 1, b.m[i]); else if (xDn(X.c, b.lo, i)) put(S, i, -1, b.m[i]); }); };
D.ind_bbmr = (X, S) => { const b = BB(X); each(X, (i, A) => { if (X.c[i - 1] < b.lo[i - 1] && X.c[i] > b.lo[i]) put(S, i, 1, Math.min(X.l[i], X.l[i - 1]) - 0.2 * A, { tp: b.m[i] }); else if (X.c[i - 1] > b.up[i - 1] && X.c[i] < b.up[i]) put(S, i, -1, Math.max(X.h[i], X.h[i - 1]) + 0.2 * A, { tp: b.m[i] }); }); };
D.ind_bbwalk = (X, S) => { const b = BB(X); each(X, (i) => { const u = j => X.c[j] >= b.up[j] - 0.1 * (b.up[j] - b.m[j]), d = j => X.c[j] <= b.lo[j] + 0.1 * (b.m[j] - b.lo[j]);
  if (u(i) && u(i - 1) && u(i - 2) && !u(i - 3)) put(S, i, 1, b.m[i]); else if (d(i) && d(i - 1) && d(i - 2) && !d(i - 3)) put(S, i, -1, b.m[i]); }); };
D.ind_stoch = (X, S) => { const s = STO(X); each(X, (i) => { if (!ok(s.d[i - 1])) return; if (xUp(s.k, s.d, i) && s.k[i - 1] < 20) put(S, i, 1, null); else if (xDn(s.k, s.d, i) && s.k[i - 1] > 80) put(S, i, -1, null); }); };
D.ind_srsi = (X, S) => { const s = SRSI(X); each(X, (i) => { if (!ok(s.d[i - 1])) return; if (xUp(s.k, s.d, i) && s.k[i - 1] < 20) put(S, i, 1, null); else if (xDn(s.k, s.d, i) && s.k[i - 1] > 80) put(S, i, -1, null); }); };
D.ind_adx = (X, S) => { const a = ADX(X); each(X, (i) => { if (!ok(a.adx[i - 1])) return; if (a.adx[i - 1] < 25 && a.adx[i] >= 25) put(S, i, a.pdi[i] > a.mdi[i] ? 1 : -1, null); }); };
D.ind_ichi = (X, S) => { const k = ICHI(X); each(X, (i) => { if (!ok(k.a[i - 1]) || !ok(k.b[i - 1])) return; const t = j => Math.max(k.a[j], k.b[j]), b = j => Math.min(k.a[j], k.b[j]);
  if (X.c[i] > t(i) && X.c[i - 1] <= t(i - 1) && k.tk[i] > k.kj[i]) put(S, i, 1, null); else if (X.c[i] < b(i) && X.c[i - 1] >= b(i - 1) && k.tk[i] < k.kj[i]) put(S, i, -1, null); }, 100); };
D.ind_psar = (X, S) => { const p = PSAR(X); each(X, (i) => { if (p.dir[i] !== p.dir[i - 1] && p.dir[i - 1]) put(S, i, p.dir[i], p.v[i]); }); };
D.ind_st = (X, S) => { const p = SUPT(X); each(X, (i) => { if (p.dir[i] !== p.dir[i - 1] && p.dir[i - 1]) put(S, i, p.dir[i], p.v[i]); }); };
D.ind_vwap = (X, S) => { const v = VWAP(X).v; each(X, (i, A) => { if (X.tm[i] < TM.midnight || X.dk[i] !== X.dk[i - 1]) return; if (xUp(X.c, v, i) && bull(X, i)) put(S, i, 1, v[i] - 0.5 * A); else if (xDn(X.c, v, i) && bear(X, i)) put(S, i, -1, v[i] + 0.5 * A); }); };
D.ind_avwap = (X, S) => { const pv = PV(X, 5); let anc = { L: -1, H: -1 }, acc = { L: [0, 0], H: [0, 0] }, prev = { L: NaN, H: NaN }, used = new Set();
  each(X, (i, A) => { for (const k of ['L', 'H']) { const q = lastP(pv, i, k, 1, 600); if (!q) continue;
    if (q.i !== anc[k]) { anc[k] = q.i; acc[k] = [0, 0]; for (let j = q.i; j < i; j++) { const tp = (X.h[j] + X.l[j] + X.c[j]) / 3; acc[k][0] += tp * X.v[j]; acc[k][1] += X.v[j]; } prev[k] = acc[k][0] / acc[k][1]; }
    const tp = (X.h[i] + X.l[i] + X.c[i]) / 3; acc[k][0] += tp * X.v[i]; acc[k][1] += X.v[i]; const v = acc[k][0] / acc[k][1], key = k + q.i;
    if (!used.has(key) && i - q.i > 10) { let above = true; for (let j = i - 5; j < i; j++) if (k === 'L' ? X.c[j] <= prev[k] : X.c[j] >= prev[k]) above = false;
      if (above && (k === 'L' ? X.l[i] <= v && X.c[i] > v && bull(X, i) : X.h[i] >= v && X.c[i] < v && bear(X, i))) { used.add(key); put(S, i, k === 'L' ? 1 : -1, k === 'L' ? v - 0.5 * A : v + 0.5 * A); } }
    prev[k] = v; } }); };
D.ind_atr = (X, S) => { const hh = HH(X, 22), ll = LL(X, 22); let d = 0; each(X, (i, A) => { const ls = hh[i - 1] - 3 * X.atr[i - 1], ss = ll[i - 1] + 3 * X.atr[i - 1]; const nd = X.c[i] > ss ? 1 : X.c[i] < ls ? -1 : d; if (d && nd !== d) put(S, i, nd, nd > 0 ? hh[i] - 3 * A : ll[i] + 3 * A); d = nd; }); };
D.ind_cci = (X, S) => { const c = CCI(X); each(X, (i) => { if (xUpV(c, -100, i)) put(S, i, 1, null); else if (xDnV(c, 100, i)) put(S, i, -1, null); }); };
D.ind_wr = (X, S) => { const w = WR(X); each(X, (i) => { if (xUpV(w, -80, i)) put(S, i, 1, null); else if (xDnV(w, -20, i)) put(S, i, -1, null); }); };
D.ind_don = (X, S) => { const hh = HH(X, 20), ll = LL(X, 20), l10 = LL(X, 10), h10 = HH(X, 10); each(X, (i, A) => { if (X.c[i] > hh[i - 1] && X.c[i - 1] <= hh[i - 2]) put(S, i, 1, l10[i] - 0.1 * A); else if (X.c[i] < ll[i - 1] && X.c[i - 1] >= ll[i - 2]) put(S, i, -1, h10[i] + 0.1 * A); }); };
D.ind_kc = (X, S) => { const k = KC(X); each(X, (i) => { if (xUp(X.c, k.up, i)) put(S, i, 1, k.m[i]); else if (xDn(X.c, k.lo, i)) put(S, i, -1, k.m[i]); }); };
D.ind_obv = (X, S) => { const o = OBV(X), hh = HH(X, 20), ll = LL(X, 20); each(X, (i) => { let mx = -Infinity, mn = Infinity; for (let k = i - 20; k < i; k++) { mx = Math.max(mx, o[k]); mn = Math.min(mn, o[k]); }
  if (o[i] > mx && o[i - 1] <= mx && X.c[i] < hh[i - 1] && bull(X, i)) put(S, i, 1, null); else if (o[i] < mn && o[i - 1] >= mn && X.c[i] > ll[i - 1] && bear(X, i)) put(S, i, -1, null); }); };
D.ind_mfi = (X, S) => { const m = MFI(X); each(X, (i) => { if (xUpV(m, 20, i)) put(S, i, 1, null); else if (xDnV(m, 80, i)) put(S, i, -1, null); }); };

// ================= 5. FIBONACCI =================
function fibTouch(X, S, lo, hi, slf, extra) { const I = IMP(X), used = new Set(); each(X, (i, A) => { const d = I.d[i]; if (!d || I.Ri[i] < 0) return; const rg = Math.abs(I.B[i] - I.A[i]), key = I.J[i] + ':' + I.Bi[i]; if (rg < 1.5 * A || used.has(key)) return;
  const dep = d > 0 ? (I.B[i] - I.R[i]) / rg : (I.R[i] - I.B[i]) / rg, di = d > 0 ? (I.B[i] - X.l[i]) / rg : (X.h[i] - I.B[i]) / rg; if (di < lo || dep > hi) return;
  if (extra && !extra(i, d, A)) return; const r = rng(X, i);
  if (d > 0 ? bull(X, i) && X.c[i] >= X.l[i] + 0.5 * r : bear(X, i) && X.c[i] <= X.h[i] - 0.5 * r) { used.add(key); put(S, i, d, slf(i, d, A)); } }); }
D.fib_ret = (X, S) => fibTouch(X, S, 0.382, 0.618, (i, d, A) => lvl(X, i, 0.786) - d * 0.2 * A);
D.fib_gp = (X, S) => fibTouch(X, S, 0.618, 0.70, (i, d, A) => lvl(X, i, 0.786) - d * 0.2 * A);
D.fib_618 = (X, S) => fibTouch(X, S, 0.6, 0.66, (i, d, A) => lvl(X, i, 0.786) - d * 0.2 * A, (i, d, A) => Math.abs((d > 0 ? X.l[i] : X.h[i]) - lvl(X, i, 0.618)) <= 0.15 * A);
D.fib_conf = (X, S) => { const sr = SR(X); fibTouch(X, S, 0.5, 0.7, (i, d, A) => lvl(X, i, 0.786) - d * 0.3 * A, (i, d, A) => { const L = lvl(X, i, 0.618); return (sr[i] || []).some(v => Math.abs(v.p - L) <= 0.3 * A); }); };
D.fib_tc = (X, S) => { const I = IMP(X), used = new Set(); each(X, (i, A) => { const d = I.d[i]; if (!d || I.Ri[i] < 0 || I.Ri[i] >= i) return; const rg = Math.abs(I.B[i] - I.A[i]), key = I.J[i] + ':' + I.Bi[i]; if (rg < 1.5 * A || used.has(key)) return;
  const dep = d > 0 ? (I.B[i] - I.R[i]) / rg : (I.R[i] - I.B[i]) / rg; if (dep < 0.5 || dep > 0.786) return;
  const m = d > 0 ? Math.max(X.h[i - 1], X.h[i - 2], X.h[i - 3]) : Math.min(X.l[i - 1], X.l[i - 2], X.l[i - 3]);
  if (d > 0 ? X.c[i] > m : X.c[i] < m) { used.add(key); put(S, i, d, I.R[i] - d * 0.2 * A); } }); };
D.fib_ext = (X, S) => { const I = IMP(X), used = new Set(); each(X, (i, A) => { const j = i - 1, d = I.d[j]; if (!d || I.Ri[j] < 0) return; const rg = Math.abs(I.B[j] - I.A[j]), key = I.J[j] + ':' + I.Bi[j]; if (rg < 1.5 * A || used.has(key)) return;
  const dep = d > 0 ? (I.B[j] - I.R[j]) / rg : (I.R[j] - I.B[j]) / rg; if (dep < 0.382 || dep > 0.886) return;
  if (d > 0 ? X.c[i] > I.B[j] : X.c[i] < I.B[j]) { used.add(key); put(S, i, d, I.R[j] - d * 0.2 * A, { tp: I.A[j] + d * 1.618 * rg }); } }); };
D.fib_proj = (X, S) => { const I = IMP(X), pv = PV(X, 3); let lc = -1; each(X, (i, A) => { const c = pv.cnt[i]; if (c === lc) return; lc = c; const q = pv.P[c - 1]; if (!q || q.i + 3 !== i) return; const d = I.d[i]; if (!d || (d > 0 ? q.k !== 'L' : q.k !== 'H') || q.i <= I.Bi[i]) return;
  const rg = Math.abs(I.B[i] - I.A[i]); if (rg < 1.5 * A) return; const dep = d > 0 ? (I.B[i] - q.p) / rg : (q.p - I.B[i]) / rg; if (dep < 0.382 || dep > 0.786) return;
  put(S, i, d, q.p - d * 0.2 * A, { tp: q.p + d * rg }); }); };

// ================= 6. GARMONIK NAQSHLAR =================
// XABCD: X,A,B,C — tasdiqlangan zigzag nuqtalari; D — kutilgan qaytish zonasi (PRZ). Narx D ga birinchi yetganda limit kirish.
const HP = {
  gartley: { ab: [0.55, 0.68], bc: [0.382, 0.886], xd: 0.786, cd: [1.1, 2.0] },
  bat: { ab: [0.35, 0.55], bc: [0.382, 0.886], xd: 0.886, cd: [1.4, 2.7] },
  butterfly: { ab: [0.74, 0.83], bc: [0.382, 0.886], xd: 1.27, cd: [1.4, 2.7] },
  crab: { ab: [0.35, 0.65], bc: [0.382, 0.886], xd: 1.618, cd: [2.0, 3.8] },
  deepcrab: { ab: [0.85, 0.92], bc: [0.382, 0.886], xd: 1.618, cd: [2.0, 3.8] },
};
const inR = (v, r) => v >= r[0] && v <= r[1];
function harm(X, S, kind) {
  const L = 3, pv = PV(X, L), used = new Set(); let lc = -1, cand = [];
  each(X, (i, A) => {
    const c = pv.cnt[i];
    if (c !== lc) { lc = c; cand = []; const z = ZZ(X, L, i, 6);
      for (const off of [0, 1]) { const k = z.length - 1 - off; if (k < 2) continue; const C = z[k], B = z[k - 1], Ap = z[k - 2], Xp = z[k - 3], up = C.k === 'H';   // up: D pastda (BUY)
        const s = up ? 1 : -1, P = [];
        if (kind === 'abcd') { const ab = Math.abs(Ap.p - B.p), bc = Math.abs(C.p - B.p) / ab; if (ab > 2 * A && inR(bc, [0.618, 0.786])) P.push({ D: C.p - s * ab, sl: C.p - s * ab * 1.3 }); }
        else if (Xp) { const xa = Math.abs(Ap.p - Xp.p); if (xa < 2.5 * A) continue; const ab = Math.abs(Ap.p - B.p) / xa;
          if (kind === 'cypher') { const xc = (C.p - Xp.p) * s / xa; if (inR(ab, [0.35, 0.65]) && inR(xc, [1.27, 1.42]) && (up ? C.p > Ap.p : C.p < Ap.p)) { const D = C.p - s * 0.786 * Math.abs(C.p - Xp.p); P.push({ D, sl: Xp.p - s * 0.3 * A }); } }
          else if (kind === 'shark') { const bcx = Math.abs(C.p - B.p) / Math.abs(Ap.p - B.p); if (inR(ab, [0.35, 0.65]) && inR(bcx, [1.13, 1.618])) { const D = C.p - s * 0.886 * Math.abs(C.p - Xp.p); P.push({ D, sl: C.p - s * 1.13 * Math.abs(C.p - Xp.p) - s * 0.2 * A }); } }
          else if (kind === '3d') { if (k < 3) continue; const d1 = Xp, c1 = Ap, d2 = B, c2 = C; if (up && d2.p < d1.p && c2.p < c1.p) { const e = (c1.p - d2.p) / (c1.p - d1.p); if (inR(e, [1.13, 1.7])) P.push({ D: d2.p - (d1.p - d2.p), sl: d2.p - 2 * (d1.p - d2.p) }); }
            if (!up && d2.p > d1.p && c2.p > c1.p) { const e = (d2.p - c1.p) / (d1.p - c1.p); if (inR(e, [1.13, 1.7])) P.push({ D: d2.p + (d2.p - d1.p), sl: d2.p + 2 * (d2.p - d1.p) }); } }
          else { const h = HP[kind], bc = Math.abs(C.p - B.p) / Math.abs(Ap.p - B.p); if (!inR(ab, h.ab) || !inR(bc, h.bc)) continue; const D = Ap.p - s * h.xd * xa, cd = Math.abs(C.p - D) / Math.abs(C.p - B.p); if (!inR(cd, h.cd)) continue;
            P.push({ D, sl: h.xd < 1 ? Xp.p - s * 0.2 * A : D - s * 0.6 * A }); } }
        for (const p of P) if (up ? p.D < C.p && p.sl < p.D : p.D > C.p && p.sl > p.D) cand.push({ d: s, D: p.D, sl: p.sl, C, A: Ap, key: C.i + ':' + kind, tp: p.D + s * 0.5 * Math.abs(Ap.p - p.D) }); }
    }
    for (const q of cand) { if (used.has(q.key) || i - q.C.i > 60) continue;
      if (q.d > 0 ? X.h[i] > q.C.p : X.l[i] < q.C.p) { used.add(q.key); continue; }
      if (q.d > 0 ? X.l[i] <= q.D : X.h[i] >= q.D) { used.add(q.key); put(S, i, q.d, q.sl, { e: q.D, tp: q.tp }); } }
  });
}
for (const k of ['gartley', 'bat', 'butterfly', 'crab', 'deepcrab', 'shark', 'cypher', 'abcd', '3d']) D['harm_' + k] = (X, S) => harm(X, S, k);
D.harm_all = (X, S) => { for (const k of ['gartley', 'bat', 'butterfly', 'crab', 'deepcrab', 'shark', 'cypher', 'abcd', '3d']) harm(X, S, k); };

// ================= 7. GRAFIK NAQSHLARI =================
const lineAt = (a, b, j) => a.p + (b.p - a.p) / (b.i - a.i) * (j - a.i);
function zzPat(X, S, L, fn) { const pv = PV(X, L), used = new Set(); let lc = -1, z = null; each(X, (i, A) => { const c = pv.cnt[i]; if (c !== lc) { lc = c; z = ZZ(X, L, i, 9); } if (z.length < 3) return; for (const off of [0, 1]) { const zz = z.slice(0, z.length - off); if (zz.length < 3) continue; const r = fn(zz, i, A, X); if (r && !used.has(r.key)) { used.add(r.key); put(S, i, r.d, r.sl, r.tp != null ? { tp: r.tp } : null); return; } } }); }
D.ch_hs = (X, S) => zzPat(X, S, 5, (z, i, A) => { if (z.length < 5) return null; const [H1, L1, H2, L2, H3] = z.slice(-5); if (H3.k !== 'H' || i - H3.i > 40) return null;
  if (!(H2.p > H1.p && H2.p > H3.p && H2.p - Math.max(H1.p, H3.p) >= 0.5 * A && Math.abs(H1.p - H3.p) <= 0.35 * (H2.p - (L1.p + L2.p) / 2))) return null;
  const nk = lineAt(L1, L2, i), nk1 = lineAt(L1, L2, i - 1); if (!(X.c[i] < nk && X.c[i - 1] >= nk1)) return null; return { key: H2.i, d: -1, sl: H3.p + 0.2 * A, tp: nk - (H2.p - lineAt(L1, L2, H2.i)) }; });
D.ch_ihs = (X, S) => zzPat(X, S, 5, (z, i, A) => { if (z.length < 5) return null; const [L1, H1, L2, H2, L3] = z.slice(-5); if (L3.k !== 'L' || i - L3.i > 40) return null;
  if (!(L2.p < L1.p && L2.p < L3.p && Math.min(L1.p, L3.p) - L2.p >= 0.5 * A && Math.abs(L1.p - L3.p) <= 0.35 * ((H1.p + H2.p) / 2 - L2.p))) return null;
  const nk = lineAt(H1, H2, i), nk1 = lineAt(H1, H2, i - 1); if (!(X.c[i] > nk && X.c[i - 1] <= nk1)) return null; return { key: L2.i, d: 1, sl: L3.p - 0.2 * A, tp: nk + (lineAt(H1, H2, L2.i) - L2.p) }; });
function dbl(top, n) { return (z, i, A, X) => { if (z.length < 2 * n - 1) return null; const p = z.slice(-(2 * n - 1)), ext = p.filter((_, k) => k % 2 === 0), mid = p.filter((_, k) => k % 2 === 1);
  if (ext[ext.length - 1].k !== (top ? 'H' : 'L') || i - ext[ext.length - 1].i > 30) return null; const vs = ext.map(q => q.p), spread = Math.max(...vs) - Math.min(...vs); if (spread > (n > 2 ? 0.5 : 0.3) * A) return null;
  if (ext[ext.length - 1].i - ext[0].i < 6 * (n - 1)) return null; const nk = top ? Math.min(...mid.map(q => q.p)) : Math.max(...mid.map(q => q.p)), ex = top ? Math.max(...vs) : Math.min(...vs);
  if (Math.abs(ex - nk) < 1.5 * A) return null; if (top ? !(X.c[i] < nk && X.c[i - 1] >= nk) : !(X.c[i] > nk && X.c[i - 1] <= nk)) return null;
  return { key: ext[0].i + ':' + n, d: top ? -1 : 1, sl: top ? ex + 0.2 * A : ex - 0.2 * A, tp: top ? nk - (ex - nk) : nk + (nk - ex) }; }; }
D.ch_dt = (X, S) => zzPat(X, S, 3, dbl(true, 2)); D.ch_db = (X, S) => zzPat(X, S, 3, dbl(false, 2));
D.ch_tt = (X, S) => zzPat(X, S, 3, dbl(true, 3)); D.ch_tb = (X, S) => zzPat(X, S, 3, dbl(false, 3));
function tri(kind) { return (z, i, A, X) => { if (z.length < 4) return null; const p = z.slice(-4), Hs = p.filter(q => q.k === 'H'), Ls = p.filter(q => q.k === 'L'); if (Hs.length !== 2 || Ls.length !== 2) return null;
  const [H1, H2] = Hs, [L1, L2] = Ls; if (p[3].i - p[0].i < 8 || i - p[3].i > 30) return null; const up = lineAt(H1, H2, i), lo = lineAt(L1, L2, i), up1 = lineAt(H1, H2, i - 1), lo1 = lineAt(L1, L2, i - 1), sH = (H2.p - H1.p) / (H2.i - H1.i), sL = (L2.p - L1.p) / (L2.i - L1.i);
  if (up - lo < 0.5 * A) return null; const bu = X.c[i] > up && X.c[i - 1] <= up1, bd = X.c[i] < lo && X.c[i - 1] >= lo1, key = p[0].i + kind;
  switch (kind) {
    case 'at': return Math.abs(H1.p - H2.p) <= 0.35 * A && L2.p > L1.p + 0.3 * A && X.c[i] > Math.max(H1.p, H2.p) && X.c[i - 1] <= Math.max(H1.p, H2.p) ? { key, d: 1, sl: L2.p - 0.2 * A } : null;
    case 'dt': return Math.abs(L1.p - L2.p) <= 0.35 * A && H2.p < H1.p - 0.3 * A && X.c[i] < Math.min(L1.p, L2.p) && X.c[i - 1] >= Math.min(L1.p, L2.p) ? { key, d: -1, sl: H2.p + 0.2 * A } : null;
    case 'st': if (!(H2.p < H1.p - 0.3 * A && L2.p > L1.p + 0.3 * A)) return null; return bu ? { key, d: 1, sl: lo - 0.1 * A } : bd ? { key, d: -1, sl: up + 0.1 * A } : null;
    case 'rw': return H2.p > H1.p && L2.p > L1.p && sL > sH && sH > 0 && bd ? { key, d: -1, sl: H2.p + 0.2 * A } : null;
    case 'fw': return H2.p < H1.p && L2.p < L1.p && sH < sL && sL < 0 && bu ? { key, d: 1, sl: L2.p - 0.2 * A } : null;
    case 'rect': { if (!(Math.abs(H1.p - H2.p) <= 0.35 * A && Math.abs(L1.p - L2.p) <= 0.35 * A)) return null; const t = Math.max(H1.p, H2.p), b = Math.min(L1.p, L2.p); if (t - b < 2 * A) return null; const m = (t + b) / 2;
      return X.c[i] > t && X.c[i - 1] <= t ? { key, d: 1, sl: m } : X.c[i] < b && X.c[i - 1] >= b ? { key, d: -1, sl: m } : null; }
  } return null; }; }
for (const k of ['at', 'dt', 'st', 'rw', 'fw', 'rect']) D['ch_' + (k === 'dt' ? 'dtri' : k)] = (X, S) => zzPat(X, S, 3, tri(k));
function flag(X, S, pen) { const used = new Set(); each(X, (i, A) => {
  for (let f = 3; f <= 12; f++) { const pe = i - f; if (pe < 12) break;
    for (const d of [1, -1]) { let ps = -1, best = 0; for (let k = 3; k <= 8; k++) { const s = pe - k, mv = d > 0 ? X.h[pe] - X.l[s] : X.h[s] - X.l[pe]; if (mv > best) { best = mv; ps = s; } } if (best < 3 * A || used.has(pe * d)) continue;
      let fh = -Infinity, fl = Infinity, okf = true; for (let k = pe + 1; k < i; k++) { fh = Math.max(fh, X.h[k]); fl = Math.min(fl, X.l[k]); if (d > 0 ? X.h[k] > X.h[pe] : X.l[k] < X.l[pe]) okf = false; }
      if (!okf || fh - fl > 0.6 * best || (d > 0 ? X.h[pe] - fl > 0.5 * best : fh - X.l[pe] > 0.5 * best)) continue;
      if (pen) { const a = (pe + 1 + i - 1) >> 1; let h1 = -Infinity, h2 = -Infinity, l1 = Infinity, l2 = Infinity; for (let k = pe + 1; k < i; k++) { if (k <= a) { h1 = Math.max(h1, X.h[k]); l1 = Math.min(l1, X.l[k]); } else { h2 = Math.max(h2, X.h[k]); l2 = Math.min(l2, X.l[k]); } } if (!(h2 < h1 && l2 > l1)) continue; }
      if (d > 0 ? X.c[i] > fh : X.c[i] < fl) { used.add(pe * d); put(S, i, d, d > 0 ? fl - 0.1 * A : fh + 0.1 * A, { tp: X.c[i] + d * best }); return; } } } }, 30); }
const FL = (X, pen) => memo(X, 'flag' + pen, () => { const T = []; flag(X, T, pen); return T; });
D.ch_bf = (X, S) => { const T = FL(X, false); for (let i = 0; i < X.n; i++) if (T[i] && T[i].d > 0) S[i] = S[i] || T[i]; };
D.ch_bef = (X, S) => { const T = FL(X, false); for (let i = 0; i < X.n; i++) if (T[i] && T[i].d < 0) S[i] = S[i] || T[i]; };
D.ch_bp = (X, S) => { const T = FL(X, true); for (let i = 0; i < X.n; i++) if (T[i] && T[i].d > 0) S[i] = S[i] || T[i]; };
D.ch_bep = (X, S) => { const T = FL(X, true); for (let i = 0; i < X.n; i++) if (T[i] && T[i].d < 0) S[i] = S[i] || T[i]; };
function cup(inv) { return (z, i, A, X) => { if (z.length < 3) return null; const [R1, Bm, R2] = z.slice(-3), k = inv ? 'L' : 'H'; if (R1.k !== k || R2.k !== k || i - R2.i > 30) return null;
  const depth = inv ? Math.min(R1.p, R2.p) - Bm.p : Math.min(R1.p, R2.p) - Bm.p; const dd = inv ? Bm.p - Math.max(R1.p, R2.p) : depth; if (Math.abs(R1.p - R2.p) > 0.6 * A || R2.i - R1.i < 15 || dd < 2 * A) return null;
  const pos = (Bm.i - R1.i) / (R2.i - R1.i); if (pos < 0.25 || pos > 0.75) return null;
  let hl = inv ? -Infinity : Infinity; for (let j = R2.i + 1; j < i; j++) hl = inv ? Math.max(hl, X.h[j]) : Math.min(hl, X.l[j]); if (!Number.isFinite(hl)) return null;
  const rim = inv ? Math.min(R1.p, R2.p) : Math.max(R1.p, R2.p), hd = inv ? hl - R2.p : R2.p - hl; if (hd < 0.1 * dd || hd > 0.45 * dd) return null;
  if (inv ? !(X.c[i] < rim && X.c[i - 1] >= rim) : !(X.c[i] > rim && X.c[i - 1] <= rim)) return null; return { key: R1.i, d: inv ? -1 : 1, sl: inv ? hl + 0.1 * A : hl - 0.1 * A, tp: inv ? rim - dd : rim + dd }; }; }
D.ch_cup = (X, S) => zzPat(X, S, 5, cup(false)); D.ch_icup = (X, S) => zzPat(X, S, 5, cup(true));
D.ch_rb = (X, S) => { const W = 40; let last = -100; each(X, (i, A) => { if (i - last < W / 2) return; let s = [0, 0, 0, 0, 0], sy = 0, sxy = 0, sx2y = 0, ys = [];
  for (let k = 0; k < W; k++) { const x = k / W, y = X.c[i - W + 1 + k]; ys.push(y); s[0]++; s[1] += x; s[2] += x * x; s[3] += x ** 3; s[4] += x ** 4; sy += y; sxy += x * y; sx2y += x * x * y; }
  const M = [[s[4], s[3], s[2]], [s[3], s[2], s[1]], [s[2], s[1], s[0]]], v = [sx2y, sxy, sy], det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const d0 = det(M); if (!d0) return; const col = c => M.map((r, ri) => r.map((x, ci) => ci === c ? v[ri] : x)), a = det(col(0)) / d0, b = det(col(1)) / d0, c = det(col(2)) / d0; if (a <= 0) return;
  const xv = -b / (2 * a); if (xv < 0.3 || xv > 0.7) return; const my = sy / W; let ss = 0, sr = 0; ys.forEach((y, k) => { const x = k / W, f = a * x * x + b * x + c; ss += (y - my) ** 2; sr += (y - f) ** 2; }); if (ss <= 0 || 1 - sr / ss < 0.6) return;
  const vy = a * xv * xv + b * xv + c; if (X.c[i - W + 1] - vy < 1.5 * A) return; if (X.c[i] > X.c[i - W + 1] && X.c[i - 1] <= X.c[i - W + 1]) { last = i; put(S, i, 1, vy - 0.2 * A); } }, 60); };
D.ch_dia = (X, S) => zzPat(X, S, 3, (z, i, A) => { if (z.length < 6) return null; const p = z.slice(-6), Hs = p.filter(q => q.k === 'H'), Ls = p.filter(q => q.k === 'L'); if (Hs.length !== 3 || Ls.length !== 3 || i - p[5].i > 20) return null;
  if (!(Hs[1].p > Hs[0].p && Hs[1].p > Hs[2].p && Ls[1].p < Ls[0].p && Ls[1].p < Ls[2].p)) return null; const e = E(X, 100), pre = p[0].i;
  if (X.c[pre] > e[pre] && X.c[i] < Ls[2].p && X.c[i - 1] >= Ls[2].p) return { key: pre, d: -1, sl: Hs[2].p + 0.2 * A };
  if (X.c[pre] < e[pre] && X.c[i] > Hs[2].p && X.c[i - 1] <= Hs[2].p) return { key: pre, d: 1, sl: Ls[2].p - 0.2 * A }; return null; });

// ================= 8. HAJM (forexda OANDA tick-hajmi, kriptoda haqiqiy hajm) =================
function binSz(X) { return memo(X, 'bs', () => { const a = Array.from(X.atr).filter(v => v > 0).sort((p, q) => p - q); return Math.max(1e-9, 0.25 * (a[a.length >> 1] || 1)); }); }
function addBar(X, m, i, bs, w) { const lo = Math.floor(X.l[i] / bs), hi = Math.floor(X.h[i] / bs), k = w / (hi - lo + 1), z = 1e-9 * Math.abs(k) + 1e-12; for (let b = lo; b <= hi; b++) { const v = (m.get(b) || 0) + k; if (Math.abs(v) <= z) m.delete(b); else m.set(b, v); } }
function profStats(m, bs) { let poc = null, mx = -1, tot = 0; for (const [b, v] of m) { tot += v; if (v > mx) { mx = v; poc = b; } } if (poc == null) return null;
  let lo = poc, hi = poc, acc = mx; while (acc < 0.7 * tot) { const a = m.get(hi + 1) || 0, b = m.get(lo - 1) || 0; if (a === 0 && b === 0) { if (!m.has(hi + 1) && !m.has(lo - 1)) break; } if (a >= b) { hi++; acc += a; } else { lo--; acc += b; } if (hi - lo > 4000) break; }
  return { poc: (poc + 0.5) * bs, vah: (hi + 1) * bs, val: lo * bs }; }
// Kunlik profil uchun bin kengligi: kundan OLDINGI (oxirgi 2000 sham) ATR medianasining 0.25 qismi; tarix yoʻq boʻlsa — kunning oʻz shamlari.
// Butun qatorning medianasi emas: u kelajak shamlarga bogʻliq boʻlib, tarixiy sinovda «oldinga qarash» boʻlgan.
function binAt(X, g) { let a = []; for (let k = Math.max(0, g.i0 - 2000); k < g.i0; k++) if (X.atr[k] > 0) a.push(X.atr[k]);
  if (a.length < 20) { a = []; for (let k = g.i0; k <= g.i1; k++) if (X.atr[k] > 0) a.push(X.atr[k]); } if (!a.length) return binSz(X); a.sort((p, q) => p - q); return Math.max(1e-9, 0.25 * a[a.length >> 1]); }
function dayProf(X, tpo) { return memo(X, 'dp' + (tpo ? 't' : 'v'), () => X.D.map(g => { const bs = binAt(X, g), m = new Map(); for (let i = g.i0; i <= g.i1; i++) addBar(X, m, i, bs, tpo ? 1 : X.v[i]); return profStats(m, bs); })); }
function pocBounce(X, S, getPoc, keyf) { const used = new Set(); each(X, (i, A) => { const p = getPoc(i); if (p == null) return; const key = keyf(i);
  if (X.c[i - 1] > p && X.l[i] <= p + 0.1 * A && X.c[i] > p && bull(X, i) && !used.has(key + 'b')) { used.add(key + 'b'); put(S, i, 1, p - 0.6 * A); }
  else if (X.c[i - 1] < p && X.h[i] >= p - 0.1 * A && X.c[i] < p && bear(X, i) && !used.has(key + 's')) { used.add(key + 's'); put(S, i, -1, p + 0.6 * A); } }); }
D.vol_poc = (X, S) => { const dp = dayProf(X, false); pocBounce(X, S, i => { const d = X.di[i]; return d > 0 && dp[d - 1] ? dp[d - 1].poc : null; }, i => X.di[i]); };
function vaRule(X, S, tpo) { const dp = dayProf(X, tpo), done = new Set(); each(X, (i, A) => { const d = X.di[i]; if (d < 1 || !dp[d - 1] || done.has(d) || i - X.D[d].i0 < 2) return; const p = dp[d - 1], op = X.D[d].o;
  if (op < p.val && X.c[i - 1] > p.val && X.c[i] > p.val && X.c[i - 2] <= p.val) { done.add(d); put(S, i, 1, Math.min(X.l[i], X.l[i - 1]) - 0.2 * A, { tp: p.vah }); }
  else if (op > p.vah && X.c[i - 1] < p.vah && X.c[i] < p.vah && X.c[i - 2] >= p.vah) { done.add(d); put(S, i, -1, Math.max(X.h[i], X.h[i - 1]) + 0.2 * A, { tp: p.val }); } }); }
D.vol_vahl = (X, S) => vaRule(X, S, false);
D.vol_tpo = (X, S) => vaRule(X, S, true);
D.vol_frvp = (X, S) => { const pv = PV(X, 5), bs = binSz(X); let anc = -1, m = new Map(), upto = -1; pocBounce(X, S, i => { const q = pv.cnt[i] ? pv.P[pv.cnt[i] - 1] : null; if (!q || i - q.i < 10 || i - q.i > 400) return null;
  if (q.i !== anc) { anc = q.i; m = new Map(); upto = q.i - 1; } while (upto < i - 1) { upto++; addBar(X, m, upto, bs, X.v[upto]); } const s = profStats(m, bs); return s ? s.poc : null; }, () => anc); };
function rollProf(X) { return memo(X, 'rp', () => { const n = X.n, bs = binSz(X), m = new Map(), N = 200, out = new Array(n).fill(null);
  for (let i = 0; i < n; i++) { if (i >= 1) addBar(X, m, i - 1, bs, X.v[i - 1]); if (i - 1 - N >= 0) addBar(X, m, i - 1 - N, bs, -X.v[i - 1 - N]); if (i < N) continue;
    let tot = 0, cnt = 0, poc = null, mx = -1; for (const [b, v] of m) { if (v <= 1e-12) continue; tot += v; cnt++; if (v > mx) { mx = v; poc = b; } } if (!cnt) continue;
    const mean = tot / cnt, hv = [], lv = []; for (const [b, v] of m) { if (v <= 1e-12) continue; if (v >= 1.5 * mean && (m.get(b - 1) || 0) <= v && (m.get(b + 1) || 0) <= v) hv.push((b + 0.5) * bs); if (v <= 0.4 * mean) lv.push((b + 0.5) * bs); }
    out[i] = { poc: (poc + 0.5) * bs, hv, lv }; }
  return out; }); }
D.vol_vrvp = (X, S) => { const rp = rollProf(X), bs = binSz(X); pocBounce(X, S, i => rp[i] ? rp[i].poc : null, i => rp[i] ? Math.round(rp[i].poc / bs) + ':' + Math.floor(i / 20) : ''); };
D.vol_hvn = (X, S) => { const rp = rollProf(X), last = new Map(); each(X, (i, A) => { const r = rp[i]; if (!r) return; for (const p of r.hv) { const k = Math.round(p / A * 4); if (i - (last.get(k) || -99) < 20) continue;
  if (X.c[i - 1] > p && X.l[i] <= p + 0.1 * A && X.c[i] > p && bull(X, i)) { last.set(k, i); put(S, i, 1, p - 0.6 * A); return; } if (X.c[i - 1] < p && X.h[i] >= p - 0.1 * A && X.c[i] < p && bear(X, i)) { last.set(k, i); put(S, i, -1, p + 0.6 * A); return; } } }); };
D.vol_lvn = (X, S) => { const rp = rollProf(X); each(X, (i, A) => { const r = rp[i]; if (!r || body(X, i) < 0.6 * A) return; for (const p of r.lv) { if (X.c[i - 1] < p && X.c[i] > p && bull(X, i)) { put(S, i, 1, X.l[i] - 0.1 * A); return; } if (X.c[i - 1] > p && X.c[i] < p && bear(X, i)) { put(S, i, -1, X.h[i] + 0.1 * A); return; } } }); };
D.vol_vsa = (X, S) => { const va = C.sma(X.v, 20), ll = LL(X, 20), hh = HH(X, 20); each(X, (i, A) => { const av = va[i - 1]; if (!(av > 0) || X.v[i] < 2 * av) return; const r = rng(X, i), mid = X.l[i] + 0.5 * r;
  if (bear(X, i) && X.c[i] >= mid && X.l[i] <= ll[i]) put(S, i, 1, X.l[i] - 0.1 * A); else if (bull(X, i) && X.c[i] <= mid && X.h[i] >= hh[i]) put(S, i, -1, X.h[i] + 0.1 * A); }); };
D.vol_clim = (X, S) => { const va = C.sma(X.v, 20), ll = LL(X, 20), hh = HH(X, 20); each(X, (i, A) => { const j = i - 1, av = va[j - 1]; if (!(av > 0) || X.v[j] < 3 * av || rng(X, j) < 2 * A) return; const m = (X.h[j] + X.l[j]) / 2;
  if (bull(X, j) && X.h[j] >= hh[j] && X.c[i] < m) put(S, i, -1, X.h[j] + 0.1 * A); else if (bear(X, j) && X.l[j] <= ll[j] && X.c[i] > m) put(S, i, 1, X.l[j] - 0.1 * A); }); };

// ================= 9. LIKVIDLIK =================
function eqLiq(X, S, kind) { const pv = PV(X, 3), used = new Set(); each(X, (i, A) => { const a = lastP(pv, i, kind, 1, 100); if (!a) return;
  for (let n2 = 2; n2 <= 5; n2++) { const b = lastP(pv, i, kind, n2, 100); if (!b) break; if (a.i - b.i < 5 || Math.abs(a.p - b.p) > 0.1 * A) continue; const L = kind === 'H' ? Math.max(a.p, b.p) : Math.min(a.p, b.p), key = b.i + ':' + a.i; if (used.has(key)) break;
    let clean = true; for (let j = b.i + 1; j < i; j++) if (kind === 'H' ? X.h[j] > L : X.l[j] < L) { clean = false; break; } if (!clean) { used.add(key); break; }
    if (kind === 'H' && X.h[i] > L && X.c[i] < L) { used.add(key); put(S, i, -1, X.h[i] + 0.1 * A); } else if (kind === 'L' && X.l[i] < L && X.c[i] > L) { used.add(key); put(S, i, 1, X.l[i] - 0.1 * A); } break; } }); }
D.liq_eqh = (X, S) => eqLiq(X, S, 'H');
D.liq_eql = (X, S) => eqLiq(X, S, 'L');
function prevSweep(X, S, G, gi) { const done = new Set(); let cg = -1, hi = -Infinity, lo = Infinity, upto = -1; each(X, (i, A) => { const g = gi[i]; if (g < 1) return; const p = G[g - 1], cur = G[g]; if (g !== cg) { cg = g; hi = -Infinity; lo = Infinity; upto = cur.i0 - 1; } while (upto < i - 1) { upto++; hi = Math.max(hi, X.h[upto]); lo = Math.min(lo, X.l[upto]); }
  if (!done.has(g + 'h') && hi <= p.h && X.h[i] > p.h && X.c[i] < p.h) { done.add(g + 'h'); put(S, i, -1, X.h[i] + 0.1 * A); } else if (!done.has(g + 'l') && lo >= p.l && X.l[i] < p.l && X.c[i] > p.l) { done.add(g + 'l'); put(S, i, 1, X.l[i] - 0.1 * A); } }); }
D.liq_pd = (X, S) => prevSweep(X, S, X.D, X.di);
D.liq_pw = (X, S) => prevSweep(X, S, X.W, X.wi);
D.liq_pm = (X, S) => prevSweep(X, S, X.MO, X.mi);
function sesSweep(X, S, inT, getHL) { const done = new Set(); each(X, (i, A) => { if (!inT(X.tm[i])) return; const di = X.di[i], r = getHL(di); if (!r) return; let hi = -Infinity, lo = Infinity; for (let k = i - 1; k >= X.D[di].i0 && inT(X.tm[k]); k--) { hi = Math.max(hi, X.h[k]); lo = Math.min(lo, X.l[k]); }
  if (!done.has(di + 'h') && hi <= r.H && X.h[i] > r.H && X.c[i] < r.H) { done.add(di + 'h'); put(S, i, -1, X.h[i] + 0.1 * A); } else if (!done.has(di + 'l') && lo >= r.L && X.l[i] < r.L && X.c[i] > r.L) { done.add(di + 'l'); put(S, i, 1, X.l[i] - 0.1 * A); } }); }
D.ses_asw = (X, S) => { const se = SES(X); sesSweep(X, S, tm => tm >= TM.lon[0] && tm < TM.nykz[1], di => se[di].asH != null ? { H: se[di].asH, L: se[di].asL } : null); };
D.liq_lon = (X, S) => { const se = SES(X); sesSweep(X, S, tm => inW(tm, TM.ny), di => se[di].loH != null ? { H: se[di].loH, L: se[di].loL } : null); };
D.liq_ny = (X, S) => { const se = SES(X); sesSweep(X, S, tm => tm < TM.lon[1], di => di > 0 && se[di - 1].nyH != null ? { H: se[di - 1].nyH, L: se[di - 1].nyL } : null); };

// ================= 10–11. TREND / OʻRTACHAGA QAYTISH =================
D.tr_ma = (X, S) => { const e = E(X, 50); each(X, (i) => { if (xUp(X.c, e, i) && e[i] > e[i - 10]) put(S, i, 1, null); else if (xDn(X.c, e, i) && e[i] < e[i - 10]) put(S, i, -1, null); }, 100); };
D.tr_adx = (X, S) => { const a = ADX(X); each(X, (i) => { if (!(a.adx[i] > 25 && a.adx[i] > a.adx[i - 3])) return; if (xUp(a.pdi, a.mdi, i)) put(S, i, 1, null); else if (xDn(a.pdi, a.mdi, i)) put(S, i, -1, null); }); };
D.tr_turtle = (X, S) => { const hh = HH(X, 55), ll = LL(X, 55); each(X, (i, A) => { if (X.c[i] > hh[i - 1] && X.c[i - 1] <= hh[i - 2]) put(S, i, 1, X.c[i] - 2 * A); else if (X.c[i] < ll[i - 1] && X.c[i - 1] >= ll[i - 2]) put(S, i, -1, X.c[i] + 2 * A); }, 70); };
D.tr_ichi = (X, S) => { const k = ICHI(X); each(X, (i) => { if (!ok(k.a[i]) || !ok(k.b[i])) return; const t = Math.max(k.a[i], k.b[i]), b = Math.min(k.a[i], k.b[i]); if (xUp(k.tk, k.kj, i) && X.c[i] > t) put(S, i, 1, null); else if (xDn(k.tk, k.kj, i) && X.c[i] < b) put(S, i, -1, null); }, 100); };
D.tr_mom = (X, S) => { const e = E(X, 100); each(X, (i) => { const r = X.c[i] - X.c[i - 20], r1 = X.c[i - 1] - X.c[i - 21]; if (r1 <= 0 && r > 0 && X.c[i] > e[i]) put(S, i, 1, null); else if (r1 >= 0 && r < 0 && X.c[i] < e[i]) put(S, i, -1, null); }, 120); };
function hhhl(X, S, d) { const pv = PV(X, 3); let lc = -1; each(X, (i, A) => { const c = pv.cnt[i]; if (c === lc) return; lc = c; const q = pv.P[c - 1]; if (!q || q.i + 3 !== i || q.k !== (d > 0 ? 'L' : 'H')) return;
  const p = lastP(pv, i, q.k, 2, 150), h1 = lastP(pv, i, d > 0 ? 'H' : 'L', 1, 150), h2 = lastP(pv, i, d > 0 ? 'H' : 'L', 2, 150); if (!p || !h1 || !h2) return;
  if (d > 0 ? q.p > p.p && h1.p > h2.p : q.p < p.p && h1.p < h2.p) put(S, i, d, q.p - d * 0.2 * A); }); }
D.tr_hhhl = (X, S) => hhhl(X, S, 1);
D.tr_lhll = (X, S) => hhhl(X, S, -1);
D.mr_rsi = (X, S) => { const r = RSI(X, 2), e = E(X, 200), m = E(X, 20); each(X, (i) => { if (r[i] < 10 && X.c[i] > e[i]) put(S, i, 1, null, { tp: m[i] }); else if (r[i] > 90 && X.c[i] < e[i]) put(S, i, -1, null, { tp: m[i] }); }, 220); };
D.mr_vwap = (X, S) => { const v = VWAP(X); each(X, (i, A) => { if (X.tm[i] < TM.midnight || X.dk[i] !== X.dk[i - 1]) return; const lo = j => v.v[j] - 2 * v.s[j], hi = j => v.v[j] + 2 * v.s[j]; if (v.s[i] < 0.3 * A) return;
  if (X.c[i - 1] < lo(i - 1) && X.c[i] > lo(i)) put(S, i, 1, Math.min(X.l[i], X.l[i - 1]) - 0.3 * A, { tp: v.v[i] }); else if (X.c[i - 1] > hi(i - 1) && X.c[i] < hi(i)) put(S, i, -1, Math.max(X.h[i], X.h[i - 1]) + 0.3 * A, { tp: v.v[i] }); }); };
D.mr_z = (X, S) => { const m = SM(X, 50), s = SD(X, 50); each(X, (i) => { const z = j => s[j] > 0 ? (X.c[j] - m[j]) / s[j] : 0; if (z(i - 1) < -2 && z(i) > z(i - 1) && bull(X, i)) put(S, i, 1, null, { tp: m[i] }); else if (z(i - 1) > 2 && z(i) < z(i - 1) && bear(X, i)) put(S, i, -1, null, { tp: m[i] }); }); };
D.mr_stat = (X, S) => { const m = SM(X, 10); each(X, (i) => { const ibs = j => rng(X, j) > 0 ? (X.c[j] - X.l[j]) / rng(X, j) : 0.5; let mn = Infinity, mx = -Infinity; for (let k = i - 9; k < i; k++) { mn = Math.min(mn, X.c[k]); mx = Math.max(mx, X.c[k]); }
  if (ibs(i) < 0.15 && ibs(i - 1) < 0.3 && X.c[i] < mn) put(S, i, 1, null, { tp: m[i] }); else if (ibs(i) > 0.85 && ibs(i - 1) > 0.7 && X.c[i] > mx) put(S, i, -1, null, { tp: m[i] }); }); };
D.mr_kc = (X, S) => { const k = KC(X); each(X, (i, A) => { if (X.c[i - 1] < k.lo[i - 1] && X.c[i] > k.lo[i]) put(S, i, 1, Math.min(X.l[i], X.l[i - 1]) - 0.2 * A, { tp: k.m[i] }); else if (X.c[i - 1] > k.up[i - 1] && X.c[i] < k.up[i]) put(S, i, -1, Math.max(X.h[i], X.h[i - 1]) + 0.2 * A, { tp: k.m[i] }); }); };
D.mr_mad = (X, S) => { const e = E(X, 50); each(X, (i, A) => { const dv = (X.c[i - 1] - e[i - 1]) / X.atr[i - 1]; if (dv <= -3 && bull(X, i)) put(S, i, 1, Math.min(X.l[i], X.l[i - 1]) - 0.2 * A, { tp: e[i] }); else if (dv >= 3 && bear(X, i)) put(S, i, -1, Math.max(X.h[i], X.h[i - 1]) + 0.2 * A, { tp: e[i] }); }, 100); };

// ================= 13. SESSIYALAR =================
function rangeBreak(X, S, getR, inT, slMid) { const done = new Set(), tf = Math.sqrt(X.k / 4); each(X, (i, A) => { if (!inT(X.tm[i])) return; const di = X.di[i], r = getR(di); if (!r || done.has(di)) return; const w = r.H - r.L; if (w < 0.5 * A * tf || w > 4 * A * tf) return;
  if (X.c[i] > r.H) { done.add(di); put(S, i, 1, slMid ? (r.H + r.L) / 2 : r.L - 0.1 * A); } else if (X.c[i] < r.L) { done.add(di); put(S, i, -1, slMid ? (r.H + r.L) / 2 : r.H + 0.1 * A); } }); }
D.ses_asbo = (X, S) => { const se = SES(X); rangeBreak(X, S, di => se[di].asH != null ? { H: se[di].asH, L: se[di].asL } : null, tm => inW(tm, TM.lkz), true); };
D.ses_lbo = (X, S) => { const se = SES(X); rangeBreak(X, S, di => se[di].lo1H != null ? { H: se[di].lo1H, L: se[di].lo1L } : null, tm => tm >= TM.lon1[1] && tm < TM.lon[1], false); };
D.ses_nybo = (X, S) => { const se = SES(X); rangeBreak(X, S, di => se[di].loH != null ? { H: se[di].loH, L: se[di].loL } : null, tm => tm >= TM.ny[0] && tm < TM.nykz[1] + 60, true); };
D.ses_ov = (X, S) => { const se = SES(X); rangeBreak(X, S, di => se[di].ny30H != null ? { H: se[di].ny30H, L: se[di].ny30L } : null, tm => tm >= TM.ny830[1] && tm < 1080, false); };
D.ses_orb = (X, S) => { const se = SES(X); rangeBreak(X, S, di => se[di].orH != null ? { H: se[di].orH, L: se[di].orL } : null, tm => tm >= TM.orb[1] && tm < 1140, false); };
D.ses_ib = (X, S) => { const se = SES(X); rangeBreak(X, S, di => se[di].ibH != null ? { H: se[di].ibH, L: se[di].ibL } : null, tm => tm >= TM.ib[1] && tm < 1260, false); };
function atTime(X, S, t0, dirf) { const done = new Set(); each(X, (i, A) => { const di = X.di[i]; if (done.has(di) || X.tm[i] < t0 || X.tm[i] >= t0 + 60) return; done.add(di); const d = dirf(i, di, A); if (d) put(S, i, d, null); }); }
D.ses_lo = (X, S) => { const se = SES(X); atTime(X, S, TM.lon[0], (i, di, A) => { const g = se[di]; if (g.mo == null) return 0; const mv = X.c[i] - g.mo; return Math.abs(mv) >= 0.3 * A ? Math.sign(mv) : 0; }); };
D.ses_nyo = (X, S) => { const se = SES(X); atTime(X, S, TM.ny830[0] + 30, (i, di, A) => { const g = se[di]; if (g.lo0 == null) return 0; const mv = X.c[i] - g.lo0; return Math.abs(mv) >= 0.5 * A ? Math.sign(mv) : 0; }); };
D.ses_ph = (X, S) => { const se = SES(X); atTime(X, S, TM.ph, (i, di, A) => { const g = se[di]; if (g.op930 == null) return 0; const mv = X.c[i] - g.op930; return Math.abs(mv) >= 0.5 * A ? Math.sign(mv) : 0; }); };

// ================= 14. KVANT =================
D.q_reg = (X, S) => { const N = 100, f = new Float64Array(X.n).fill(NaN), sl = new Float64Array(X.n).fill(NaN), r2 = new Float64Array(X.n).fill(NaN);   // kuchli chiziqli trend (R²>0.5): narx regressiya chizigʻiga qaytib, undan qaytadan oʻtganda
  for (let i = N; i < X.n; i++) { let sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0; const y0 = X.c[i]; for (let k = 0; k < N; k++) { const y = X.c[i - N + 1 + k] - y0; sx += k; sy += y; sxy += k * y; sxx += k * k; syy += y * y; } const cv = N * sxy - sx * sy, vx = N * sxx - sx * sx, vy = N * syy - sy * sy; sl[i] = cv / vx; r2[i] = vy > 0 ? cv * cv / (vx * vy) : 0; f[i] = y0 + (sy - sl[i] * sx) / N + sl[i] * (N - 1); }
  each(X, (i, A) => { if (!(r2[i - 1] > 0.5) || Math.abs(sl[i - 1]) * N < 2 * A) return; if (sl[i - 1] > 0 && X.c[i - 1] < f[i - 1] && X.c[i] > f[i]) put(S, i, 1, null); else if (sl[i - 1] < 0 && X.c[i - 1] > f[i - 1] && X.c[i] < f[i]) put(S, i, -1, null); }, 120); };
D.q_kal = (X, S) => { const n = X.n, s = new Float64Array(n); let lv = X.c[0], b = 0; const al = 0.2, be = 0.02; for (let i = 1; i < n; i++) { const pr = lv + b, r = X.c[i] - pr; lv = pr + al * r; b = b + be * r; s[i] = b; }
  each(X, (i, A) => { if (Math.abs(s[i]) < 0.02 * A) return; if (s[i - 1] <= 0 && s[i] > 0) put(S, i, 1, null); else if (s[i - 1] >= 0 && s[i] < 0) put(S, i, -1, null); }); };
D.q_regime = (X, S) => { const a = ADX(X).adx, T = [], R = []; D.ind_emapb(X, T); D.ind_bbmr(X, R); for (let i = 0; i < X.n; i++) { if (!ok(a[i])) continue; if (a[i] >= 25 && T[i]) S[i] = S[i] || T[i]; else if (a[i] < 20 && R[i]) S[i] = S[i] || R[i]; } };

// ================= 15. SKALPING (M5 uchun moʻljallangan, ikkala rejimda ham sinaladi) =================
D.sc_mom = (X, S) => { const v = VWAP(X).v; each(X, (i, A) => { const k = [i - 2, i - 1, i];
  if (k.every(j => bull(X, j)) && X.c[i] > X.c[i - 1] && X.c[i - 1] > X.c[i - 2] && X.c[i] - X.o[i - 2] >= 1.5 * A && X.c[i] > v[i]) put(S, i, 1, X.l[i - 2] - 0.1 * A);
  else if (k.every(j => bear(X, j)) && X.c[i] < X.c[i - 1] && X.c[i - 1] < X.c[i - 2] && X.o[i - 2] - X.c[i] >= 1.5 * A && X.c[i] < v[i]) put(S, i, -1, X.h[i - 2] + 0.1 * A); }); };
D.sc_bo = (X, S) => { const hh = HH(X, 12), ll = LL(X, 12); each(X, (i, A) => { const H = hh[i - 1], L = ll[i - 1]; if (H - L > 2.5 * A) return; if (X.c[i] > H && X.c[i - 1] <= H) put(S, i, 1, L - 0.1 * A); else if (X.c[i] < L && X.c[i - 1] >= L) put(S, i, -1, H + 0.1 * A); }); };
D.sc_rev = (X, S) => { const r = RSI(X, 7); each(X, (i, A) => { if (r[i - 1] < 20 && bull(X, i) && bear(X, i - 1) && X.c[i] >= X.o[i - 1] && X.o[i] <= X.c[i - 1]) put(S, i, 1, Math.min(X.l[i], X.l[i - 1]) - 0.1 * A); else if (r[i - 1] > 80 && bear(X, i) && bull(X, i - 1) && X.c[i] <= X.o[i - 1] && X.o[i] >= X.c[i - 1]) put(S, i, -1, Math.max(X.h[i], X.h[i - 1]) + 0.1 * A); }); };
D.sc_rng = (X, S) => { const a = ADX(X).adx, hh = HH(X, 24), ll = LL(X, 24); each(X, (i, A) => { if (!(a[i] < 20)) return; const H = hh[i - 1], L = ll[i - 1], w = H - L; if (w < 2 * A || w > 6 * A) return;
  if (X.l[i] <= L + 0.1 * w && X.c[i] > L && bull(X, i)) put(S, i, 1, L - 0.4 * A, { tp: (H + L) / 2 }); else if (X.h[i] >= H - 0.1 * w && X.c[i] < H && bear(X, i)) put(S, i, -1, H + 0.4 * A, { tp: (H + L) / 2 }); }); };

module.exports = { D, SWP, IMP };
