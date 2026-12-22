'use strict';
// Gold playbook tadqiqoti (v50): umumiy yordamchilar — maʼlumot, yuqori taymfreym tuzilmasi (BOS asosida), savdo simulyatsiyasi, statistika.
// Maʼlumot: DATA/M15.json = [[t,o,h,l,c],…] (UTC soniya, oltin 2020-01 … 2026-12). Hamma hisob faqat oʻsha shamgacha boʻlgan maʼlumotdan (kelajakka qaramaydi).
const fs = require('fs');
const core = require('../../lib/strat/core.js');
const DATA = (process.env.DATA || '/home/claude/test/gold6') + '/';
const COST = +(process.env.COST || 0.4);   // aylanma spred, $/unsiya (v43/v45 bilan bir xil)

function load(limit) {
  const M = JSON.parse(fs.readFileSync(DATA + 'M15.json')), n = limit ? Math.min(limit, M.length) : M.length;
  const T = new Float64Array(n), O = new Float64Array(n), H = new Float64Array(n), L = new Float64Array(n), C = new Float64Array(n);
  for (let i = 0; i < n; i++) { const b = M[i]; T[i] = b[0]; O[i] = b[1]; H[i] = Math.max(b[2], b[1], b[4]); L[i] = Math.min(b[3], b[1], b[4]); C[i] = b[4]; }
  const X = core.prep(Array.from({ length: n }, (_, i) => ({ t: T[i], o: O[i], h: H[i], l: L[i], c: C[i], v: 0 })), { sym: 'XAUUSD', mode: 's' });
  const A = new Float64Array(n), tr = new Float64Array(n); let s = 0;
  for (let i = 0; i < n; i++) { const p = i ? C[i - 1] : O[i]; tr[i] = Math.max(H[i] - L[i], Math.abs(H[i] - p), Math.abs(L[i] - p)); s += tr[i]; if (i >= 14) s -= tr[i - 14]; A[i] = i >= 13 ? s / 14 : NaN; }
  const Y = new Int16Array(n); for (let i = 0; i < n; i++) Y[i] = new Date(T[i] * 1000).getUTCFullYear();
  return { n, T, O, H, L, C, A, X, dk: X.dk, tm: X.tm, Y };
}

// M15 shamlarini kalit boʻyicha yuqori taymfreymga yigʻish
function aggregate(D, keyOf) {
  const t = [], o = [], h = [], l = [], c = [], i0 = [], i1 = []; let pk = null;
  for (let i = 0; i < D.n; i++) {
    const k = keyOf(i);
    if (k !== pk) { t.push(D.T[i]); o.push(D.O[i]); h.push(D.H[i]); l.push(D.L[i]); c.push(D.C[i]); i0.push(i); i1.push(i); pk = k; }
    else { const q = h.length - 1; if (D.H[i] > h[q]) h[q] = D.H[i]; if (D.L[i] < l[q]) l[q] = D.L[i]; c[q] = D.C[i]; i1[q] = i; }
  }
  return { n: t.length, t, o, h, l, c, i0, i1 };
}

// Tuzilma tendensiyasi (SMC maʼnosida): oxirgi tasdiqlangan pivot yuqori/pastni sham YOPILISHI buzsa — tendensiya oʻsha tomonga (BOS). 1 yuqoriga, −1 pastga, 0 nomaʼlum.
// Pivot k sham kechikish bilan tasdiqlanadi (oldinga qaramaydi).
function trendBOS(h, l, c, k) {
  const n = h.length, out = new Int8Array(n); let PH = NaN, PL = NaN, hb = true, lb = true, tr = 0;
  for (let i = 0; i < n; i++) {
    const p = i - k;
    if (p >= k) {
      let isH = true, isL = true;
      for (let q = 1; q <= k; q++) { if (!(h[p] > h[p - q]) || !(h[p] >= h[p + q])) isH = false; if (!(l[p] < l[p - q]) || !(l[p] <= l[p + q])) isL = false; }
      if (isH) { PH = h[p]; hb = false; }
      if (isL) { PL = l[p]; lb = false; }
    }
    if (!hb && c[i] > PH) { tr = 1; hb = true; }
    else if (!lb && c[i] < PL) { tr = -1; lb = true; }
    out[i] = tr;
  }
  return out;
}
function emaArr(a, p) { const o = new Float64Array(a.length), k = 2 / (p + 1); let v = a[0]; for (let i = 0; i < a.length; i++) { v = i ? a[i] * k + v * (1 - k) : a[i]; o[i] = v; } return o; }
function trendEMA(c) { const a = emaArr(c, 20), b = emaArr(c, 50), o = new Int8Array(c.length); for (let i = 60; i < c.length; i++) o[i] = a[i] > b[i] ? 1 : a[i] < b[i] ? -1 : 0; return o; }

// H1 / H4 / D1 tendensiyasi har M15 sham uchun: faqat TUGAGAN yuqori taymfreym shamlari (joriy shamdan oldingilari) asosida
function trends(D) {
  const a1 = aggregate(D, i => Math.floor(D.T[i] / 3600)), a4 = aggregate(D, i => Math.floor(D.T[i] / 14400)), ad = aggregate(D, i => D.dk[i]);
  const map = (a, tr) => { const out = new Int8Array(D.n); let q = -1; for (let i = 0; i < D.n; i++) { while (q + 1 < a.n && a.i0[q + 1] <= i) q++; out[i] = q >= 1 ? tr[q - 1] : 0; } return out; };
  return {
    a1, a4, ad,
    b1: map(a1, trendBOS(a1.h, a1.l, a1.c, 3)), b4: map(a4, trendBOS(a4.h, a4.l, a4.c, 2)), bd: map(ad, trendBOS(ad.h, ad.l, ad.c, 2)),
    e1: map(a1, trendEMA(a1.c)), e4: map(a4, trendEMA(a4.c)), ed: map(ad, trendEMA(ad.c))
  };
}

// Savdo simulyatsiyasi. j0 — kirish shami (kirish narxi `entry`), SL/TP, maxB — vaqt chegarasi (sham). Bir shamda ikkalasiga tegsa SL birinchi.
// limitBar=true: limit toʻlgan shamda faqat SL tekshiriladi (shamdagi tartib nomaʼlum — konservativ).
function mkSim(D, cost) {
  const { n, H, L, C } = D;
  return function sim(j0, dir, entry, sl, tp, maxB, limitBar) {
    const risk = (entry - sl) * dir; if (!(risk > 0)) return null;
    const cr = cost / risk, end = Math.min(n, j0 + maxB);
    for (let j = j0; j < end; j++) {
      const hitSL = dir > 0 ? L[j] <= sl : H[j] >= sl;
      if (hitSL) return { R: -1 - cr, hit: 0, b: j - j0 };
      if (!(limitBar && j === j0)) { const hitTP = dir > 0 ? H[j] >= tp : L[j] <= tp; if (hitTP) return { R: (tp - entry) * dir / risk - cr, hit: 1, b: j - j0 }; }
    }
    const x = C[Math.min(n - 1, end - 1)];
    return { R: (x - entry) * dir / risk - cr, hit: 0, b: maxB, to: 1 };
  };
}

// ---------- statistika ----------
// rows: [{R, hit, d (kun kaliti), y}] — oʻrtacha R, kun boʻyicha klaster-barqaror xato, t
function summarize(rows) {
  const n = rows.length; if (!n) return null;
  let s = 0, h = 0; for (const r of rows) { s += r.R; h += r.hit; }
  const m = s / n, cl = new Map(); for (const r of rows) cl.set(r.d, (cl.get(r.d) || 0) + (r.R - m));
  let ss = 0; for (const v of cl.values()) ss += v * v; const se = Math.sqrt(ss) / n;
  return { n, hr: h / n, m, se, t: se > 0 ? m / se : 0, days: cl.size };
}
function wilson(p, n, z = 1.96) { if (!n) return [0, 0]; const d = 1 + z * z / n, c = p + z * z / (2 * n), r = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - r) / d, (c + r) / d]; }
// ikki guruh farqi (mustaqil deb olingan): m1 − m2, klaster-barqaror SE
function diffStat(a, b) { if (!a || !b) return null; const m = a.m - b.m, se = Math.sqrt(a.se * a.se + b.se * b.se); return { m, se, t: se > 0 ? m / se : 0 }; }
// juft farq: har hodisa uchun (real − placebo oʻrtacha) qatorlari
function pairedRows(real, plc) { return real.map((r, i) => ({ R: r.R - plc[i].R, hit: r.hit - plc[i].hit, d: r.d, y: r.y })); }
const pct = x => (100 * x).toFixed(1) + '%', f2 = x => (x >= 0 ? '+' : '') + x.toFixed(3);

module.exports = { core, load, aggregate, trendBOS, trendEMA, trends, mkSim, summarize, wilson, diffStat, pairedRows, pct, f2, COST, DATA };
