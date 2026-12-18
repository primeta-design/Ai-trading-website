'use strict';
// Qoʻshimcha tasdiqlar ("hamma konsepsiyalar"): trend (EMA), RSI, MACD, ADX, Stochastic, Bollinger, sham naqshlari.
// Hozircha har signal bilan YOZIB boriladi; qaysi biri haqiqatan natijani yaxshilashi signallar yigʻilgach tekshiriladi va balga shundan keyin qoʻshiladi.
function ema(a, n) { const k = 2 / (n + 1), o = new Array(a.length); let v = null; for (let i = 0; i < a.length; i++) { v = v == null ? a[i] : a[i] * k + v * (1 - k); o[i] = v; } return o; }
function rsi(c, n = 14) { let g = 0, l = 0, v = 50; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1], u = Math.max(d, 0), w = Math.max(-d, 0); if (i <= n) { g += u / n; l += w / n; } else { g = (g * (n - 1) + u) / n; l = (l * (n - 1) + w) / n; } if (i >= n) v = l === 0 ? 100 : 100 - 100 / (1 + g / l); } return v; }
function macdHist(c) { const a = ema(c, 12), b = ema(c, 26), m = a.map((x, i) => x - b[i]), s = ema(m, 9); return m[m.length - 1] - s[s.length - 1]; }
function adx(B, n = 14) {
  if (B.length < n * 3) return null; let tr = 0, pd = 0, md = 0, ad = null; const dx = [];
  for (let i = 1; i < B.length; i++) {
    const b = B[i], p = B[i - 1], t = Math.max(b.h - b.l, Math.abs(b.h - p.c), Math.abs(b.l - p.c)), up = b.h - p.h, dn = p.l - b.l;
    const P = up > dn && up > 0 ? up : 0, Mn = dn > up && dn > 0 ? dn : 0;
    if (i <= n) { tr += t; pd += P; md += Mn; } else { tr = tr - tr / n + t; pd = pd - pd / n + P; md = md - md / n + Mn; }
    if (i >= n && tr > 0) { const di = 100 * pd / tr, dm = 100 * md / tr, x = di + dm ? 100 * Math.abs(di - dm) / (di + dm) : 0; dx.push(x); if (dx.length === n) ad = dx.reduce((s, v) => s + v, 0) / n; else if (dx.length > n) ad = (ad * (n - 1) + x) / n; }
  }
  return ad;
}
function stochK(B, n = 14) { const w = B.slice(-n), hi = Math.max(...w.map(b => b.h)), lo = Math.min(...w.map(b => b.l)); return hi > lo ? 100 * (B[B.length - 1].c - lo) / (hi - lo) : 50; }
function bollB(c, n = 20) { const w = c.slice(-n), m = w.reduce((s, v) => s + v, 0) / n, sd = Math.sqrt(w.reduce((s, v) => s + (v - m) ** 2, 0) / n); return sd > 0 ? (c[c.length - 1] - (m - 2 * sd)) / (4 * sd) : 0.5; }
function pattern(B, up) {   // oxirgi yopilgan sham: yutuvchi (engulfing) yoki pin bar, yoʻnalishga mos boʻlsa
  const b = B[B.length - 1], p = B[B.length - 2]; if (!b || !p) return null;
  const body = Math.abs(b.c - b.o), rng = b.h - b.l || 1e-9, lw = Math.min(b.o, b.c) - b.l, uw = b.h - Math.max(b.o, b.c);
  if (up && b.c > b.o && p.c < p.o && b.c >= p.o && b.o <= p.c) return 'engulf';
  if (!up && b.c < b.o && p.c > p.o && b.c <= p.o && b.o >= p.c) return 'engulf';
  if (up && lw >= 2 * body && lw / rng >= 0.55) return 'pin';
  if (!up && uw >= 2 * body && uw / rng >= 0.55) return 'pin';
  return null;
}
function features(M, H1, H4, dir) {
  const up = dir === 'buy', s = up ? 1 : -1, c = M.map(b => b.c), last = c[c.length - 1];
  const tr = B => { if (!B || B.length < 60) return null; const x = B.map(b => b.c), a = ema(x, 20), b = ema(x, 50); return (a[a.length - 1] - b[b.length - 1]) * s > 0; };
  const e200 = ema(c, 200), r = rsi(c), mh = macdHist(c), ax = adx(M), k = stochK(M), bb = bollB(c), pt = pattern(M, up);
  const f = {
    trend_m15: tr(M), trend_h1: tr(H1), trend_h4: tr(H4), ema200: (last - e200[e200.length - 1]) * s > 0,
    macd: mh * s > 0, rsi_ok: up ? r < 70 : r > 30, stoch_ok: up ? k < 80 : k > 20, bb_ok: up ? bb < 0.8 : bb > 0.2, pattern: !!pt,
    rsi: +r.toFixed(1), adx: ax == null ? null : +ax.toFixed(1), stoch: +k.toFixed(1), bb: +bb.toFixed(2), pat: pt,
  };
  const keys = ['trend_m15', 'trend_h1', 'trend_h4', 'ema200', 'macd', 'rsi_ok', 'stoch_ok', 'bb_ok', 'pattern'];
  f.n_ok = keys.filter(k2 => f[k2] === true).length; f.n_all = keys.filter(k2 => f[k2] != null).length;
  return f;
}
module.exports = { features, ema, rsi, adx, macdHist, stochK, bollB, pattern };
