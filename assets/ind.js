/* Indikatorlar kutubxonasi — brauzerda grafik chiziqlari uchun (window.IND), serverda «Indikatorlar» jadvali uchun (lib/scan.js).
   Formulalar strategiyalar laboratoriyasi (lib/strat/core.js) bilan bir xil: grafikdagi indikator va laboratoriyada sinalgan strategiya bir narsani oʻlchaydi.
   Sham: {t (sekund), o, h, l, c, v?}, eskidan yangiga. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.IND = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const F = n => new Float64Array(n), ok = Number.isFinite, sg = x => (x > 0 ? 1 : x < 0 ? -1 : 0);

  // ---------- asosiy hisoblar ----------
  function ema(a, p) { const n = a.length, o = F(n), k = 2 / (p + 1); let v = NaN; for (let i = 0; i < n; i++) { const x = a[i]; if (ok(x)) v = ok(v) ? x * k + v * (1 - k) : x; o[i] = v; } return o; }
  function sma(a, p) { const n = a.length, o = F(n).fill(NaN); let s = 0, m = 0; for (let i = 0; i < n; i++) { if (!ok(a[i])) { s = 0; m = 0; continue; } s += a[i]; m++; if (m > p) { s -= a[i - p]; m--; } if (m === p) o[i] = s / p; } return o; }
  function sdev(a, p) { const n = a.length, o = F(n).fill(NaN); let s = 0, q = 0; for (let i = 0; i < n; i++) { s += a[i]; q += a[i] * a[i]; if (i >= p) { s -= a[i - p]; q -= a[i - p] * a[i - p]; } if (i >= p - 1) { const m = s / p; o[i] = Math.sqrt(Math.max(0, q / p - m * m)); } } return o; }
  function wilder(a, p) { const n = a.length, o = F(n).fill(NaN); let v = NaN, s = 0; for (let i = 0; i < n; i++) { if (i < p) { s += a[i]; if (i === p - 1) v = s / p; } else v = (v * (p - 1) + a[i]) / p; o[i] = v; } return o; }
  function rsi(c, p) { const n = c.length, o = F(n).fill(NaN); let g = 0, l = 0; for (let i = 1; i < n; i++) { const d = c[i] - c[i - 1], u = d > 0 ? d : 0, w = d < 0 ? -d : 0; if (i <= p) { g += u / p; l += w / p; } else { g = (g * (p - 1) + u) / p; l = (l * (p - 1) + w) / p; } if (i >= p) o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } return o; }
  function hhv(a, p) { const n = a.length, o = F(n), q = []; for (let i = 0; i < n; i++) { while (q.length && a[q[q.length - 1]] <= a[i]) q.pop(); q.push(i); if (q[0] <= i - p) q.shift(); o[i] = a[q[0]]; } return o; }
  function llv(a, p) { const n = a.length, o = F(n), q = []; for (let i = 0; i < n; i++) { while (q.length && a[q[q.length - 1]] >= a[i]) q.pop(); q.push(i); if (q[0] <= i - p) q.shift(); o[i] = a[q[0]]; } return o; }
  /* AQSh sharqiy vaqti farqi (daqiqa): savdo kuni 17:00 NY da boshlanadi */
  function nyOff(ms) { const y = new Date(ms).getUTCFullYear(), sun = (m, k) => { const dw = new Date(Date.UTC(y, m, 1)).getUTCDay(); return 1 + ((7 - dw) % 7) + 7 * (k - 1); }; return ms >= Date.UTC(y, 2, sun(2, 2), 7) && ms < Date.UTC(y, 10, sun(10, 1), 6) ? -240 : -300; }

  /* ---------- hamma indikator birdaniga: har biri shamlar bilan bir xil uzunlikdagi massiv ---------- */
  function calc(B) {
    const n = B.length, X = { n, t: F(n), h: F(n), l: F(n), c: F(n), v: F(n) }; let hv = 0;
    for (let i = 0; i < n; i++) { const b = B[i]; X.t[i] = b.t; X.h[i] = b.h; X.l[i] = b.l; X.c[i] = b.c; if ((X.v[i] = +b.v || 0) > 0) hv++; }
    if (!(hv > n * .8)) X.v.fill(1);
    const D = []; for (let i = 1; i < Math.min(n, 400); i++) D.push(X.t[i] - X.t[i - 1]); D.sort((a, b) => a - b); X.sec = D[D.length >> 1] || 900;
    const tr = F(n); for (let i = 0; i < n; i++) tr[i] = i ? Math.max(X.h[i] - X.l[i], Math.abs(X.h[i] - X.c[i - 1]), Math.abs(X.l[i] - X.c[i - 1])) : X.h[i] - X.l[i];
    X.atr = wilder(tr, 14); X.rsi = rsi(X.c, 14); X.e = p => X['e' + p] || (X['e' + p] = ema(X.c, p));
    { const a = X.e(12), b = X.e(26), m = F(n), h = F(n); for (let i = 0; i < n; i++) m[i] = a[i] - b[i]; const s = ema(m, 9); for (let i = 0; i < n; i++) h[i] = m[i] - s[i]; X.macd = { m, s, h }; }
    { const hh = hhv(X.h, 14), ll = llv(X.l, 14), r = F(n); for (let i = 0; i < n; i++) r[i] = hh[i] > ll[i] ? 100 * (X.c[i] - ll[i]) / (hh[i] - ll[i]) : 50; const k = sma(r, 3); X.sto = { k, d: sma(k, 3) }; }
    { const m = sma(X.c, 20), s = sdev(X.c, 20), up = F(n), lo = F(n); for (let i = 0; i < n; i++) { up[i] = m[i] + 2 * s[i]; lo[i] = m[i] - 2 * s[i]; } X.bb = { m, up, lo }; }
    { const p = 14, a = F(n), b = F(n); for (let i = 1; i < n; i++) { const u = X.h[i] - X.h[i - 1], d = X.l[i - 1] - X.l[i]; a[i] = u > d && u > 0 ? u : 0; b[i] = d > u && d > 0 ? d : 0; }
      const t0 = F(n); for (let i = 1; i < n; i++) t0[i] = tr[i]; const t = wilder(t0, p), A = wilder(a, p), Bq = wilder(b, p), pdi = F(n), mdi = F(n), adx = F(n).fill(NaN); let v = NaN, s = 0, m = 0;
      for (let i = 0; i < n; i++) { pdi[i] = t[i] > 0 ? 100 * A[i] / t[i] : NaN; mdi[i] = t[i] > 0 ? 100 * Bq[i] / t[i] : NaN; const q = pdi[i] + mdi[i], dx = q > 0 ? 100 * Math.abs(pdi[i] - mdi[i]) / q : 0; if (!ok(pdi[i])) continue; if (m < p) { s += dx; m++; if (m === p) v = s / p; } else v = (v * (p - 1) + dx) / p; adx[i] = v; }
      X.adx = { adx, pdi, mdi }; }
    { const a = wilder(tr, 10), v = F(n).fill(NaN), dir = new Int8Array(n); let fu = NaN, fl = NaN, d = 1;
      for (let i = 0; i < n; i++) { if (!ok(a[i])) continue; const m = (X.h[i] + X.l[i]) / 2, bu = m + 3 * a[i], bl = m - 3 * a[i]; fu = !ok(fu) || bu < fu || X.c[i - 1] > fu ? bu : fu; fl = !ok(fl) || bl > fl || X.c[i - 1] < fl ? bl : fl; if (d === 1 && X.c[i] < fl) d = -1; else if (d === -1 && X.c[i] > fu) d = 1; dir[i] = d; v[i] = d === 1 ? fl : fu; }
      X.st = { v, dir }; }
    { const dir = new Int8Array(n); if (n >= 3) { let up = X.c[1] >= X.c[0], sar = up ? X.l[0] : X.h[0], ep = up ? X.h[1] : X.l[1], af = .02;
        for (let i = 1; i < n; i++) { sar += af * (ep - sar);
          if (up) { sar = Math.min(sar, X.l[i - 1], i > 1 ? X.l[i - 2] : X.l[i - 1]); if (X.l[i] < sar) { up = false; sar = ep; ep = X.l[i]; af = .02; } else if (X.h[i] > ep) { ep = X.h[i]; af = Math.min(.2, af + .02); } }
          else { sar = Math.max(sar, X.h[i - 1], i > 1 ? X.h[i - 2] : X.h[i - 1]); if (X.h[i] > sar) { up = true; sar = ep; ep = X.h[i]; af = .02; } else if (X.l[i] < ep) { ep = X.l[i]; af = Math.min(.2, af + .02); } }
          dir[i] = up ? 1 : -1; } } X.sar = dir; }
    { const h9 = hhv(X.h, 9), l9 = llv(X.l, 9), h26 = hhv(X.h, 26), l26 = llv(X.l, 26), h52 = hhv(X.h, 52), l52 = llv(X.l, 52), tk = F(n), kj = F(n), a = F(n).fill(NaN), b = F(n).fill(NaN);
      for (let i = 0; i < n; i++) { tk[i] = (h9[i] + l9[i]) / 2; kj[i] = (h26[i] + l26[i]) / 2; if (i >= 78) { a[i] = (h9[i - 26] + l9[i - 26] + h26[i - 26] + l26[i - 26]) / 4; b[i] = (h52[i - 26] + l52[i - 26]) / 2; } } X.ichi = { tk, kj, a, b }; }
    { const p = 20, tp = F(n), o = F(n).fill(NaN); for (let i = 0; i < n; i++) tp[i] = (X.h[i] + X.l[i] + X.c[i]) / 3; const m = sma(tp, p); for (let i = p - 1; i < n; i++) { let q = 0; for (let k = i - p + 1; k <= i; k++) q += Math.abs(tp[k] - m[i]); q /= p; o[i] = q > 0 ? (tp[i] - m[i]) / (.015 * q) : 0; } X.cci = o; }
    { const hi = hhv(X.h, 20), lo = llv(X.l, 20), pos = F(n); for (let i = 0; i < n; i++) pos[i] = hi[i] > lo[i] ? (X.c[i] - lo[i]) / (hi[i] - lo[i]) : .5; X.don = pos; }
    { const v = F(n), day = new Int32Array(n); let pv = 0, vv = 0, dk = null; for (let i = 0; i < n; i++) { const ms = X.t[i] * 1e3, k = Math.floor((ms + nyOff(ms) * 6e4 + 252e5) / 864e5); day[i] = k; if (k !== dk) { dk = k; pv = vv = 0; } pv += (X.h[i] + X.l[i] + X.c[i]) / 3 * X.v[i]; vv += X.v[i]; v[i] = pv / vv; } X.vwap = v; X.day = day; }
    return X;
  }

  /* ---------- ovoz: i-shamda indikator qaysi tomonni koʻrsatadi: +1 oʻsish, −1 tushish, 0 neytral, null — hisoblab boʻlmaydi ----------
     Uch oila: trend (yoʻnalish), tezlik (momentum), joylashuv (narx oraliqda qayerda). Bir oiladagi indikatorlar bir-biriga juda bogʻliq — 5 ta ovoz 5 ta mustaqil tasdiq emas. */
  const DEF = [['ema', 'EMA 20/50', 't'], ['e200', 'EMA 200', 't'], ['st', 'Supertrend', 't'], ['sar', 'Parabolic SAR', 't'], ['ichi', 'Ichimoku', 't'], ['adx', 'ADX / DI', 't'], ['rsi', 'RSI 14', 'm'], ['macd', 'MACD', 'm'], ['sto', 'Stochastic', 'm'], ['cci', 'CCI 20', 'm'], ['bb', 'Bollinger', 'p'], ['vwap', 'VWAP', 'p'], ['don', 'Donchian 20', 'p']];
  const V = {
    ema: (X, i) => (i < 60 ? null : sg(X.e(20)[i] - X.e(50)[i])),   // saytdagi «trend» qoidasi (TREND.dirOf) bilan bir xil
    e200: (X, i, c) => { const e = X.e(200)[i]; return i < 230 ? null : Math.abs(c - e) < .1 * X.atr[i] ? 0 : sg(c - e); },
    st: (X, i) => X.st.dir[i] || null, sar: (X, i) => X.sar[i] || null,
    ichi: (X, i, c) => { const a = X.ichi.a[i], b = X.ichi.b[i], d = sg(X.ichi.tk[i] - X.ichi.kj[i]); return !ok(a) ? null : c > Math.max(a, b) && d > 0 ? 1 : c < Math.min(a, b) && d < 0 ? -1 : 0; },
    adx: (X, i) => (!ok(X.adx.adx[i]) ? null : X.adx.adx[i] >= 20 ? sg(X.adx.pdi[i] - X.adx.mdi[i]) : 0),
    rsi: (X, i) => (!ok(X.rsi[i]) ? null : X.rsi[i] >= 55 ? 1 : X.rsi[i] <= 45 ? -1 : 0),
    macd: (X, i) => (i < 35 ? null : sg(X.macd.h[i])),
    sto: (X, i) => { const d = X.sto.k[i] - X.sto.d[i]; return !ok(d) ? null : Math.abs(d) < 1 ? 0 : sg(d); },
    cci: (X, i) => (!ok(X.cci[i]) ? null : X.cci[i] >= 50 ? 1 : X.cci[i] <= -50 ? -1 : 0),
    bb: (X, i, c) => { const u = X.bb.up[i], l = X.bb.lo[i], p = u > l ? (c - l) / (u - l) : .5; return !ok(u) ? null : p >= .6 ? 1 : p <= .4 ? -1 : 0; },
    vwap: (X, i, c) => (X.sec > 3600 ? null : Math.abs(c - X.vwap[i]) < .05 * X.atr[i] ? 0 : sg(c - X.vwap[i])),
    don: (X, i) => (i < 20 ? null : X.don[i] >= .7 ? 1 : X.don[i] <= .3 ? -1 : 0)
  };
  /* oxirgi sham boʻyicha 13 ta ovoz (DEF tartibida); 60 tadan kam sham boʻlsa — null */
  function votes(B, X) { X = X || calc(B); const i = X.n - 1; return X.n < 60 ? null : DEF.map(d => V[d[0]](X, i, X.c[i])); }
  return { calc, votes, DEF, ema, sma, rsi, hhv, llv, nyOff };
});
