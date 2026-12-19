/* Indikatorlar kutubxonasi (v37) — grafik qatlamlari va «Texnik oʻqish» kartasi uchun.
   Formulalar strategiyalar laboratoriyasi (lib/strat/core.js) bilan bir xil: kartadagi indikator ham,
   laboratoriyadagi unga asoslangan strategiya ham bir narsani oʻlchaydi. Hisob faqat yopilgan shamlarga tayanadi.
   Brauzerda window.IND, Node.js da module.exports. Sham: {t (sekund), o, h, l, c, v?}. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.IND = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const F = n => new Float64Array(n);

  // ---------- asosiy hisoblar (core.js bilan bir xil) ----------
  function ema(a, p) { const n = a.length, o = F(n), k = 2 / (p + 1); let v = NaN; for (let i = 0; i < n; i++) { const x = a[i]; if (Number.isFinite(x)) v = Number.isFinite(v) ? x * k + v * (1 - k) : x; o[i] = v; } return o; }
  function sma(a, p) { const n = a.length, o = F(n).fill(NaN); let s = 0, m = 0; for (let i = 0; i < n; i++) { if (!Number.isFinite(a[i])) { s = 0; m = 0; continue; } s += a[i]; m++; if (m > p) { s -= a[i - p]; m--; } if (m === p) o[i] = s / p; } return o; }
  function sdev(a, p) { const n = a.length, o = F(n).fill(NaN); let s = 0, q = 0; for (let i = 0; i < n; i++) { s += a[i]; q += a[i] * a[i]; if (i >= p) { s -= a[i - p]; q -= a[i - p] * a[i - p]; } if (i >= p - 1) { const m = s / p; o[i] = Math.sqrt(Math.max(0, q / p - m * m)); } } return o; }
  function wilder(src, p) { const n = src.length, o = F(n).fill(NaN); let v = NaN, s = 0; for (let i = 0; i < n; i++) { if (i < p) { s += src[i]; if (i === p - 1) v = s / p; } else v = (v * (p - 1) + src[i]) / p; o[i] = v; } return o; }
  function rsi(c, p) { const n = c.length, o = F(n).fill(NaN); let g = 0, l = 0; for (let i = 1; i < n; i++) { const d = c[i] - c[i - 1], u = d > 0 ? d : 0, w = d < 0 ? -d : 0; if (i <= p) { g += u / p; l += w / p; } else { g = (g * (p - 1) + u) / p; l = (l * (p - 1) + w) / p; } if (i >= p) o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } return o; }
  function hhv(a, p) { const n = a.length, o = F(n), q = []; for (let i = 0; i < n; i++) { while (q.length && a[q[q.length - 1]] <= a[i]) q.pop(); q.push(i); if (q[0] <= i - p) q.shift(); o[i] = a[q[0]]; } return o; }
  function llv(a, p) { const n = a.length, o = F(n), q = []; for (let i = 0; i < n; i++) { while (q.length && a[q[q.length - 1]] >= a[i]) q.pop(); q.push(i); if (q[0] <= i - p) q.shift(); o[i] = a[q[0]]; } return o; }

  // ---------- vaqt: AQSh sharqiy vaqti (savdo kuni 17:00 NY da boshlanadi) va London ----------
  function nyOff(ms) { const y = new Date(ms).getUTCFullYear(), sun = (m, k) => { const dw = new Date(Date.UTC(y, m, 1)).getUTCDay(); return 1 + ((7 - dw) % 7) + 7 * (k - 1); }; return ms >= Date.UTC(y, 2, sun(2, 2), 7) && ms < Date.UTC(y, 10, sun(10, 1), 6) ? -240 : -300; }
  // London: martning oxirgi yakshanbasi 01:00 UTC dan oktabrning oxirgi yakshanbasi 01:00 UTC gacha UTC+1, qolgan vaqtda UTC+0
  function ldnOff(ms) { const y = new Date(ms).getUTCFullYear(), last = m => { const d = new Date(Date.UTC(y, m + 1, 0, 1)); return d.getTime() - d.getUTCDay() * 864e5; }; return ms >= last(2) && ms < last(9) ? 60 : 0; }

  // ---------- indikatorlar to'plami (bir marta hisoblanadi) ----------
  function calc(B) {
    if (B && B._ind && B._ind.n === B.length && B._ind.last === (B.length ? B[B.length - 1].t : 0) && B._ind.lc === (B.length ? B[B.length - 1].c : 0)) return B._ind;
    const n = B.length, X = { n, last: n ? B[n - 1].t : 0, lc: n ? B[n - 1].c : 0, t: F(n), o: F(n), h: F(n), l: F(n), c: F(n), v: F(n) };
    let hv = 0;
    for (let i = 0; i < n; i++) { const b = B[i]; X.t[i] = b.t; X.o[i] = b.o; X.h[i] = Math.max(b.h, b.o, b.c); X.l[i] = Math.min(b.l, b.o, b.c); X.c[i] = b.c; const v = +b.v || 0; X.v[i] = v; if (v > 0) hv++; }
    X.hasV = n > 0 && hv > n * 0.8; if (!X.hasV) X.v.fill(1);
    const ds = []; for (let i = 1; i < Math.min(n, 400); i++) ds.push(X.t[i] - X.t[i - 1]); ds.sort((a, b) => a - b); X.sec = ds[ds.length >> 1] || 900;
    // ATR
    const tr = F(n); for (let i = 0; i < n; i++) tr[i] = i ? Math.max(X.h[i] - X.l[i], Math.abs(X.h[i] - X.c[i - 1]), Math.abs(X.l[i] - X.c[i - 1])) : X.h[i] - X.l[i];
    X.atr = wilder(tr, 14); const a10 = wilder(tr, 10);
    X.e20 = ema(X.c, 20); X.e50 = ema(X.c, 50); X.e200 = ema(X.c, 200);
    X.rsi = rsi(X.c, 14);
    { const a = ema(X.c, 12), b = ema(X.c, 26), m = F(n); for (let i = 0; i < n; i++) m[i] = a[i] - b[i]; const s = ema(m, 9), h = F(n); for (let i = 0; i < n; i++) h[i] = m[i] - s[i]; X.macd = { m, s, h }; }
    { const hh = hhv(X.h, 14), ll = llv(X.l, 14), r = F(n); for (let i = 0; i < n; i++) r[i] = hh[i] > ll[i] ? 100 * (X.c[i] - ll[i]) / (hh[i] - ll[i]) : 50; const k = sma(r, 3), d = sma(k, 3); X.sto = { k, d }; }
    { const p = 14, trr = F(n), pd = F(n), md = F(n); for (let i = 1; i < n; i++) { const up = X.h[i] - X.h[i - 1], dn = X.l[i - 1] - X.l[i]; trr[i] = Math.max(X.h[i] - X.l[i], Math.abs(X.h[i] - X.c[i - 1]), Math.abs(X.l[i] - X.c[i - 1])); pd[i] = up > dn && up > 0 ? up : 0; md[i] = dn > up && dn > 0 ? dn : 0; }
      const t = wilder(trr, p), a = wilder(pd, p), b = wilder(md, p), pdi = F(n), mdi = F(n), dx = F(n);
      for (let i = 0; i < n; i++) { pdi[i] = t[i] > 0 ? 100 * a[i] / t[i] : NaN; mdi[i] = t[i] > 0 ? 100 * b[i] / t[i] : NaN; const s = pdi[i] + mdi[i]; dx[i] = s > 0 ? 100 * Math.abs(pdi[i] - mdi[i]) / s : 0; }
      const adx = F(n).fill(NaN); let v = NaN, s = 0, m = 0; for (let i = 0; i < n; i++) { if (!Number.isFinite(pdi[i])) continue; if (m < p) { s += dx[i]; m++; if (m === p) v = s / p; } else v = (v * (p - 1) + dx[i]) / p; adx[i] = v; }
      X.adx = { adx, pdi, mdi }; }
    { const m = sma(X.c, 20), s = sdev(X.c, 20), up = F(n), lo = F(n), w = F(n), pb = F(n); for (let i = 0; i < n; i++) { up[i] = m[i] + 2 * s[i]; lo[i] = m[i] - 2 * s[i]; w[i] = m[i] ? (up[i] - lo[i]) / m[i] : NaN; pb[i] = up[i] > lo[i] ? (X.c[i] - lo[i]) / (up[i] - lo[i]) : 0.5; } X.bb = { m, up, lo, w, pb }; }
    { const v = F(n).fill(NaN), dir = new Int8Array(n); let fu = NaN, fl = NaN, d = 1;
      for (let i = 0; i < n; i++) { if (!Number.isFinite(a10[i])) continue; const m = (X.h[i] + X.l[i]) / 2, bu = m + 3 * a10[i], bl = m - 3 * a10[i];
        fu = !Number.isFinite(fu) || bu < fu || X.c[i - 1] > fu ? bu : fu; fl = !Number.isFinite(fl) || bl > fl || X.c[i - 1] < fl ? bl : fl;
        if (d === 1 && X.c[i] < fl) d = -1; else if (d === -1 && X.c[i] > fu) d = 1; dir[i] = d; v[i] = d === 1 ? fl : fu; }
      X.st = { v, dir }; }
    { const v = F(n).fill(NaN), dir = new Int8Array(n); if (n >= 3) { let up = X.c[1] >= X.c[0], sar = up ? X.l[0] : X.h[0], ep = up ? X.h[1] : X.l[1], af = 0.02;
        for (let i = 1; i < n; i++) { sar = sar + af * (ep - sar);
          if (up) { sar = Math.min(sar, X.l[i - 1], i > 1 ? X.l[i - 2] : X.l[i - 1]); if (X.l[i] < sar) { up = false; sar = ep; ep = X.l[i]; af = 0.02; } else if (X.h[i] > ep) { ep = X.h[i]; af = Math.min(0.2, af + 0.02); } }
          else { sar = Math.max(sar, X.h[i - 1], i > 1 ? X.h[i - 2] : X.h[i - 1]); if (X.h[i] > sar) { up = true; sar = ep; ep = X.h[i]; af = 0.02; } else if (X.l[i] < ep) { ep = X.l[i]; af = Math.min(0.2, af + 0.02); } }
          v[i] = sar; dir[i] = up ? 1 : -1; } }
      X.psar = { v, dir }; }
    { const h9 = hhv(X.h, 9), l9 = llv(X.l, 9), h26 = hhv(X.h, 26), l26 = llv(X.l, 26), h52 = hhv(X.h, 52), l52 = llv(X.l, 52), tk = F(n), kj = F(n), a = F(n).fill(NaN), b = F(n).fill(NaN);
      for (let i = 0; i < n; i++) { tk[i] = (h9[i] + l9[i]) / 2; kj[i] = (h26[i] + l26[i]) / 2; if (i >= 26 + 52) { a[i] = ((h9[i - 26] + l9[i - 26]) / 2 + (h26[i - 26] + l26[i - 26]) / 2) / 2; b[i] = (h52[i - 26] + l52[i - 26]) / 2; } }
      X.ichi = { tk, kj, a, b }; }
    { const p = 20, tp = F(n), o = F(n).fill(NaN); for (let i = 0; i < n; i++) tp[i] = (X.h[i] + X.l[i] + X.c[i]) / 3; const m = sma(tp, p);
      for (let i = p - 1; i < n; i++) { let md = 0; for (let k = i - p + 1; k <= i; k++) md += Math.abs(tp[k] - m[i]); md /= p; o[i] = md > 0 ? (tp[i] - m[i]) / (0.015 * md) : 0; } X.cci = o; }
    { const hi = hhv(X.h, 20), lo = llv(X.l, 20), mid = F(n), pos = F(n); for (let i = 0; i < n; i++) { mid[i] = (hi[i] + lo[i]) / 2; pos[i] = hi[i] > lo[i] ? (X.c[i] - lo[i]) / (hi[i] - lo[i]) : 0.5; } X.don = { hi, lo, mid, pos }; }
    { const v = F(n); let pv = 0, vv = 0, dk = null; for (let i = 0; i < n; i++) { const ms = X.t[i] * 1000, dkey = Math.floor((ms + nyOff(ms) * 6e4 + 7 * 36e5) / 864e5); if (dkey !== dk) { dk = dkey; pv = vv = 0; } const tp = (X.h[i] + X.l[i] + X.c[i]) / 3, w = X.v[i]; pv += tp * w; vv += w; v[i] = pv / vv; } X.vwap = v; X.vwapDay = dkOf(X); }
    if (B) { try { Object.defineProperty(B, '_ind', { value: X, writable: true, enumerable: false, configurable: true }); } catch (e) { /* muzlatilgan massiv */ } }
    return X;
  }
  function dkOf(X) { const n = X.n, o = new Int32Array(n); for (let i = 0; i < n; i++) { const ms = X.t[i] * 1000; o[i] = Math.floor((ms + nyOff(ms) * 6e4 + 7 * 36e5) / 864e5); } return o; }

  // ---------- ovoz qoidalari: oxirgi yopilgan sham boʻyicha ----------
  // Oilalar: trend (yoʻnalishni oʻlchaydi), momentum (tezlanishni), joylashuv (narx oraliqda qayerda). Bir oiladagi indikatorlar bir-biriga juda bogʻliq.
  const FAM = ['trend', 'mom', 'pos'];
  const sg = x => x > 0 ? 1 : x < 0 ? -1 : 0;
  // id, nom, oila, laboratoriya strategiyalari (dalil uchun)
  const DEF = [
    { id: 'ema', nm: 'EMA 20/50', fam: 'trend', lab: ['ind_emax', 'tr_ma'] },
    { id: 'e200', nm: 'EMA 200', fam: 'trend', lab: ['ind_e200'] },
    { id: 'st', nm: 'Supertrend', fam: 'trend', lab: ['ind_st'] },
    { id: 'psar', nm: 'Parabolic SAR', fam: 'trend', lab: ['ind_psar'] },
    { id: 'ichi', nm: 'Ichimoku', fam: 'trend', lab: ['ind_ichi', 'tr_ichi'] },
    { id: 'adx', nm: 'ADX / DI', fam: 'trend', lab: ['ind_adx', 'tr_adx'] },
    { id: 'rsi', nm: 'RSI 14', fam: 'mom', lab: ['ind_rsi50', 'ind_rsiob', 'mr_rsi'] },
    { id: 'macd', nm: 'MACD', fam: 'mom', lab: ['ind_macdx', 'ind_macdh', 'ind_macd0'] },
    { id: 'sto', nm: 'Stochastic', fam: 'mom', lab: ['ind_stoch'] },
    { id: 'cci', nm: 'CCI 20', fam: 'mom', lab: ['ind_cci'] },
    { id: 'bb', nm: 'Bollinger %B', fam: 'pos', lab: ['ind_bbmr', 'ind_bbbo', 'ind_bbwalk'] },
    { id: 'vwap', nm: 'VWAP (sessiya)', fam: 'pos', lab: ['ind_vwap', 'mr_vwap'] },
    { id: 'don', nm: 'Donchian 20', fam: 'pos', lab: ['ind_don'] },
    { id: 'atr', nm: 'ATR 14', fam: null, lab: ['ind_atr'] }   // ovoz bermaydi — faqat oʻzgaruvchanlik
  ];
  // Har bir qator: v: +1 / 0 / −1 yoki null (hisoblab boʻlmaydi), s: qisqa tavsif (oʻzbekcha), x: raqamli qiymat
  function vote(X, id, i, tfSec) {
    const c = X.c[i], a = X.atr[i], r1 = (x, d = 1) => Math.round(x * 10 ** d) / 10 ** d;
    switch (id) {
      case 'ema': { const e20 = X.e20[i], e50 = X.e50[i]; if (i < 55) return { v: null };
        const v = c > e20 && e20 > e50 ? 1 : c < e20 && e20 < e50 ? -1 : 0;
        return { v, s: v > 0 ? 'Narx > EMA20 > EMA50' : v < 0 ? 'Narx < EMA20 < EMA50' : 'EMA lar aralash', x: null }; }
      case 'e200': { if (i < 230) return { v: null, s: 'Maʼlumot yetarli emas' }; const e = X.e200[i], d = (c - e) / e * 100;
        const v = Math.abs(c - e) < 0.1 * a ? 0 : sg(c - e);
        return { v, s: v > 0 ? 'Narx EMA200 dan yuqori' : v < 0 ? 'Narx EMA200 dan past' : 'Narx EMA200 ga yaqin', x: r1(d, 2) }; }
      case 'st': { const d = X.st.dir[i]; if (!d) return { v: null }; return { v: d, s: d > 0 ? 'Koʻtarilish trendi' : 'Tushish trendi' }; }
      case 'psar': { const d = X.psar.dir[i]; if (!d) return { v: null }; return { v: d, s: d > 0 ? 'Nuqtalar narx ostida' : 'Nuqtalar narx ustida' }; }
      case 'ichi': { if (i < 80 || !Number.isFinite(X.ichi.a[i])) return { v: null, s: 'Maʼlumot yetarli emas' }; const A = X.ichi.a[i], Bq = X.ichi.b[i], hi = Math.max(A, Bq), lo = Math.min(A, Bq), up = X.ichi.tk[i] > X.ichi.kj[i], dn = X.ichi.tk[i] < X.ichi.kj[i];
        const v = c > hi && up ? 1 : c < lo && dn ? -1 : 0;
        return { v, s: c > hi ? (up ? 'Narx bulutdan yuqori, Tenkan > Kijun' : 'Narx bulutdan yuqori') : c < lo ? (dn ? 'Narx bulutdan past, Tenkan < Kijun' : 'Narx bulutdan past') : 'Narx bulut ichida' }; }
      case 'adx': { const ax = X.adx.adx[i], p = X.adx.pdi[i], m = X.adx.mdi[i]; if (!Number.isFinite(ax)) return { v: null }; const v = ax >= 20 ? sg(p - m) : 0;
        return { v, s: ax >= 20 ? (p > m ? 'Kuchli trend, +DI > −DI' : 'Kuchli trend, −DI > +DI') : 'Trend zaif', x: r1(ax) }; }
      case 'rsi': { const x = X.rsi[i]; if (!Number.isFinite(x)) return { v: null }; const v = x >= 55 ? 1 : x <= 45 ? -1 : 0;
        return { v, s: x >= 70 ? 'Haddan tashqari sotib olingan' : x <= 30 ? 'Haddan tashqari sotilgan' : v > 0 ? 'Xaridor bosimi' : v < 0 ? 'Sotuvchi bosimi' : 'Muvozanat', x: r1(x) }; }
      case 'macd': { const h = X.macd.h[i], hp = X.macd.h[i - 1]; if (!Number.isFinite(h) || i < 35) return { v: null }; const v = sg(h), gr = Math.abs(h) > Math.abs(hp);
        return { v, s: v > 0 ? (gr ? 'Signaldan yuqori, kuchaymoqda' : 'Signaldan yuqori, susaymoqda') : v < 0 ? (gr ? 'Signaldan past, kuchaymoqda' : 'Signaldan past, susaymoqda') : 'Signalga teng' }; }
      case 'sto': { const k = X.sto.k[i], d = X.sto.d[i]; if (!Number.isFinite(d)) return { v: null }; const v = Math.abs(k - d) < 1 ? 0 : sg(k - d);
        return { v, s: (k >= 80 ? 'Yuqori zonada · ' : k <= 20 ? 'Quyi zonada · ' : '') + (v > 0 ? '%K > %D' : v < 0 ? '%K < %D' : '%K ≈ %D'), x: r1(k) }; }
      case 'cci': { const x = X.cci[i]; if (!Number.isFinite(x)) return { v: null }; const v = x >= 50 ? 1 : x <= -50 ? -1 : 0;
        return { v, s: x >= 100 ? 'Kuchli yuqorida' : x <= -100 ? 'Kuchli pastda' : v > 0 ? 'Oʻrtachadan yuqori' : v < 0 ? 'Oʻrtachadan past' : 'Oʻrtacha atrofida', x: r1(x, 0) }; }
      case 'bb': { const pb = X.bb.pb[i]; if (!Number.isFinite(pb) || !Number.isFinite(X.bb.w[i])) return { v: null }; const v = pb >= 0.6 ? 1 : pb <= 0.4 ? -1 : 0;
        let sq = false; { const lo = Math.max(0, i - 120); let r = 0, m = 0; for (let k = lo; k <= i; k++) if (Number.isFinite(X.bb.w[k])) { m++; if (X.bb.w[k] <= X.bb.w[i]) r++; } sq = m >= 40 && r / m <= 0.2; }
        return { v, s: (pb > 1 ? 'Yuqori chiziqdan tashqarida' : pb < 0 ? 'Quyi chiziqdan tashqarida' : v > 0 ? 'Yuqori yarmida' : v < 0 ? 'Quyi yarmida' : 'Oʻrtada') + (sq ? ' · siqilish' : ''), x: r1(pb * 100, 0) }; }
      case 'vwap': { if (X.sec > 3600) return { v: null, s: 'Faqat H1 va undan kichik taymfreymda' }; const x = X.vwap[i]; if (!Number.isFinite(x)) return { v: null }; const v = Math.abs(c - x) < 0.05 * a ? 0 : sg(c - x);
        return { v, s: v > 0 ? 'Narx VWAP dan yuqori' : v < 0 ? 'Narx VWAP dan past' : 'Narx VWAP ga yaqin' }; }
      case 'don': { const p = X.don.pos[i]; if (i < 20 || !Number.isFinite(p)) return { v: null }; const v = p >= 0.7 ? 1 : p <= 0.3 ? -1 : 0;
        return { v, s: p >= 0.999 ? '20 shamlik yuqori chegarada' : p <= 0.001 ? '20 shamlik quyi chegarada' : v > 0 ? 'Kanalning yuqori qismida' : v < 0 ? 'Kanalning quyi qismida' : 'Kanal oʻrtasida', x: r1(p * 100, 0) }; }
      case 'atr': { if (!Number.isFinite(a) || !(c > 0)) return { v: null }; const pc = a / c * 100; let m = 0, r = 0; for (let k = Math.max(0, i - 100); k <= i; k++) if (Number.isFinite(X.atr[k])) { m++; if (X.atr[k] <= a) r++; }
        const q = m >= 30 ? r / m : 0.5; return { v: null, info: true, s: q >= 0.8 ? 'Oʻzgaruvchanlik yuqori' : q <= 0.2 ? 'Oʻzgaruvchanlik past' : 'Oʻzgaruvchanlik oddiy', x: r1(pc, 2), a: a }; }
    }
    return { v: null };
  }
  // read: B — shamlar (eskidan yangiga). Qaytaradi: {n, rows, buy, sell, neu, fam, dir, ok}
  function read(B, o) {
    o = o || {}; const X = calc(B), n = X.n; if (n < 60) return { n, rows: [], buy: 0, sell: 0, neu: 0, fam: {}, dir: 0, ok: false };
    const i = n - 1, rows = [];
    for (const d of DEF) { const r = vote(X, d.id, i, X.sec); rows.push(Object.assign({ id: d.id, nm: d.nm, fam: d.fam, lab: d.lab, v: null }, r)); }
    let buy = 0, sell = 0, neu = 0; const fam = {};
    for (const f of FAM) fam[f] = { b: 0, s: 0, z: 0, n: 0, dir: 0 };
    for (const r of rows) { if (!r.fam || r.v == null) continue; const g = fam[r.fam]; g.n++; if (r.v > 0) { buy++; g.b++; } else if (r.v < 0) { sell++; g.s++; } else { neu++; g.z++; } }
    for (const f of FAM) { const g = fam[f]; g.dir = g.n && g.b > g.s && g.b * 2 >= g.n ? 1 : g.n && g.s > g.b && g.s * 2 >= g.n ? -1 : 0; }
    // umumiy kelishuv: uch oila
    const act = FAM.filter(f => fam[f].n), up = act.filter(f => fam[f].dir > 0).length, dn = act.filter(f => fam[f].dir < 0).length;
    const agree = act.length >= 2 && up === act.length ? 2 : act.length >= 2 && dn === act.length ? -2 : act.length >= 3 && up >= 2 && dn === 0 ? 1 : act.length >= 3 && dn >= 2 && up === 0 ? -1 : 0;
    return { n, rows, buy, sell, neu, fam, agree, price: X.c[i], t: X.t[i], ok: true };
  }
  // Bir nechta taymfreym: {M15: bars, H1: bars, ...} → {tf: read}
  function readAll(T) { const o = {}; for (const k in T) if (T[k] && T[k].length) o[k] = read(T[k]); return o; }

  // ---------- grafik qatlamlari: {time, value} qatorlari ----------
  const pts = (X, arr, from) => { const o = []; for (let i = Math.max(0, from || 0); i < X.n; i++) { const v = arr[i]; if (Number.isFinite(v)) o.push({ time: X.t[i], value: v }); } return o; };
  const split = (X, v, dir, want) => { const o = []; for (let i = 0; i < X.n; i++) { if (dir[i] === want && Number.isFinite(v[i])) o.push({ time: X.t[i], value: v[i] }); else o.push({ time: X.t[i] }); } return o; };
  // qatlamlar: id → [{k:'seriya kaliti', data:[...]}]
  function overlay(B, id) {
    const X = calc(B), n = X.n; if (n < 3) return [];
    switch (id) {
      case 'e20': return [{ k: 'e20', data: pts(X, X.e20, 20) }];
      case 'e50': return [{ k: 'e50', data: pts(X, X.e50, 50) }];
      case 'e200': return n >= 230 ? [{ k: 'e200', data: pts(X, X.e200, 200) }] : [];
      case 'bb': return [{ k: 'bbu', data: pts(X, X.bb.up, 20) }, { k: 'bbm', data: pts(X, X.bb.m, 20) }, { k: 'bbl', data: pts(X, X.bb.lo, 20) }];
      case 'st': return [{ k: 'stu', data: split(X, X.st.v, X.st.dir, 1) }, { k: 'std', data: split(X, X.st.v, X.st.dir, -1) }];
      case 'vwap': { if (X.sec > 3600) return []; const o = []; for (let i = 1; i < n; i++) if (X.vwapDay[i] === X.vwapDay[i - 1] && Number.isFinite(X.vwap[i])) o.push({ time: X.t[i], value: X.vwap[i] }); else o.push({ time: X.t[i] }); return [{ k: 'vwap', data: o }]; }
      case 'don': return [{ k: 'dnu', data: pts(X, X.don.hi, 20) }, { k: 'dnl', data: pts(X, X.don.lo, 20) }];
    }
    return [];
  }
  // Osiyo diapazoni (00:00–08:00 London): oxirgi `days` ta London kuni uchun [{d, t1, t2, hi, lo, live}]
  function asia(B, days) {
    const out = [], n = B.length; if (n < 10) return out; const sec = B.length > 1 ? B[1].t - B[0].t : 3600; if (sec > 3600) return out;
    const byDay = new Map();
    for (let i = 0; i < n; i++) { const ms = B[i].t * 1000, L = ms + ldnOff(ms) * 6e4, d = Math.floor(L / 864e5), h = Math.floor(L / 36e5) % 24; if (h >= 8) continue; let g = byDay.get(d); if (!g) byDay.set(d, g = { d, t1: B[i].t, t2: B[i].t, hi: -Infinity, lo: Infinity, n: 0 }); g.hi = Math.max(g.hi, B[i].h); g.lo = Math.min(g.lo, B[i].l); g.t2 = B[i].t + sec; g.n++; }
    const last = B[n - 1].t, need = Math.max(2, Math.floor(8 * 3600 / sec * 0.6));
    for (const g of [...byDay.values()].sort((a, b) => a.d - b.d).slice(-days)) { if (g.n < need && g.t2 < last) continue; g.live = g.t2 > last - sec; out.push(g); }
    return out;
  }
  return { calc, read, readAll, overlay, asia, DEF, FAM, ema, sma, sdev, wilder, rsi, hhv, llv, nyOff, ldnOff, dkOf };
});
