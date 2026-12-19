'use strict';
// Strategiyalar laboratoriyasi — yadro: indikatorlar, vaqt va sessiyalar (NY vaqti), pivotlar, tuzilma (BOS/CHoCH), FVG,
// bir xil qoidalar bilan savdo simulyatsiyasi va statistika. Hamma hisob faqat oʻsha shamgacha boʻlgan maʼlumotdan (kelajakka qaramaydi).

// ---------- vaqt ----------
// AQSh sharqiy vaqti: martning 2-yakshanbasidan noyabrning 1-yakshanbasigacha UTC−4, qolgan vaqtda UTC−5
function nyOff(ms) { const y = new Date(ms).getUTCFullYear(), sun = (m, k) => { const dw = new Date(Date.UTC(y, m, 1)).getUTCDay(); return 1 + ((7 - dw) % 7) + 7 * (k - 1); }; return ms >= Date.UTC(y, 2, sun(2, 2), 7) && ms < Date.UTC(y, 10, sun(10, 1), 6) ? -240 : -300; }
// Savdo kuni NY 17:00 da boshlanadi. tm — savdo kunining daqiqasi (0 = 17:00 NY). Muhim nuqtalar:
const TM = { asia: [180, 420], midnight: 420, lkz: [540, 720], lon: [540, 840], lon1: [540, 600], nykz: [840, 1020], ny: [840, 1380], ny830: [900, 930], orb: [990, 1020], ib: [990, 1050], ph: 1320,
  sb: [[600, 660], [1020, 1080], [1260, 1320]],
  // ICT makro vaqtlari (NY): 02:33–03:00, 04:03–04:30, 08:50–09:10, 09:50–10:10, 10:50–11:10, 13:10–13:40, 15:15–15:45
  macro: [[573, 600], [663, 690], [950, 970], [1010, 1030], [1070, 1090], [1210, 1240], [1335, 1365]] };
const inW = (x, w) => x >= w[0] && x < w[1];

// ---------- indikatorlar (massivlar shamlar bilan bir xil uzunlikda) ----------
const F = n => new Float64Array(n);
function ema(a, p) { const n = a.length, o = F(n), k = 2 / (p + 1); let v = NaN; for (let i = 0; i < n; i++) { const x = a[i]; if (Number.isFinite(x)) v = Number.isFinite(v) ? x * k + v * (1 - k) : x; o[i] = v; } return o; }
function sma(a, p) { const n = a.length, o = F(n).fill(NaN); let s = 0, m = 0; for (let i = 0; i < n; i++) { if (!Number.isFinite(a[i])) { s = 0; m = 0; continue; } s += a[i]; m++; if (m > p) { s -= a[i - p]; m--; } if (m === p) o[i] = s / p; } return o; }
function sdev(a, p) { const n = a.length, o = F(n).fill(NaN); let s = 0, q = 0; for (let i = 0; i < n; i++) { s += a[i]; q += a[i] * a[i]; if (i >= p) { s -= a[i - p]; q -= a[i - p] * a[i - p]; } if (i >= p - 1) { const m = s / p; o[i] = Math.sqrt(Math.max(0, q / p - m * m)); } } return o; }
function wilder(src, p) { const n = src.length, o = F(n).fill(NaN); let v = NaN, s = 0; for (let i = 0; i < n; i++) { if (i < p) { s += src[i]; if (i === p - 1) v = s / p; } else v = (v * (p - 1) + src[i]) / p; o[i] = v; } return o; }
function rsi(c, p) { const n = c.length, o = F(n).fill(NaN); let g = 0, l = 0; for (let i = 1; i < n; i++) { const d = c[i] - c[i - 1], u = d > 0 ? d : 0, w = d < 0 ? -d : 0; if (i <= p) { g += u / p; l += w / p; } else { g = (g * (p - 1) + u) / p; l = (l * (p - 1) + w) / p; } if (i >= p) o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } return o; }
function hhv(a, p) { const n = a.length, o = F(n), q = []; for (let i = 0; i < n; i++) { while (q.length && a[q[q.length - 1]] <= a[i]) q.pop(); q.push(i); if (q[0] <= i - p) q.shift(); o[i] = a[q[0]]; } return o; }
function llv(a, p) { const n = a.length, o = F(n), q = []; for (let i = 0; i < n; i++) { while (q.length && a[q[q.length - 1]] >= a[i]) q.pop(); q.push(i); if (q[0] <= i - p) q.shift(); o[i] = a[q[0]]; } return o; }
const xUp = (a, b, i) => a[i - 1] <= b[i - 1] && a[i] > b[i], xDn = (a, b, i) => a[i - 1] >= b[i - 1] && a[i] < b[i];
const xUpV = (a, v, i) => a[i - 1] <= v && a[i] > v, xDnV = (a, v, i) => a[i - 1] >= v && a[i] < v;
function erfc(x) { const z = Math.abs(x), t = 1 / (1 + 0.5 * z), r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? r : 2 - r; }

// ---------- tayyorlash ----------
// B: [{t,o,h,l,c,v}] eskidan yangiga, faqat yopilgan shamlar. o: {sym, mode:'d'|'s', partner:[{t,h,l}], inv}
function prep(B, o = {}) {
  const n = B.length, X = { n, sym: o.sym || '', mode: o.mode || 'd', m: {}, partner: o.partner || null, inv: !!o.inv };
  X.t = F(n); X.o = F(n); X.h = F(n); X.l = F(n); X.c = F(n); X.v = F(n);
  let hv = 0;
  for (let i = 0; i < n; i++) { const b = B[i]; X.t[i] = b.t; X.o[i] = b.o; X.h[i] = Math.max(b.h, b.o, b.c); X.l[i] = Math.min(b.l, b.o, b.c); X.c[i] = b.c; const v = +b.v || 0; X.v[i] = v; if (v > 0) hv++; }
  X.hasV = n > 0 && hv > n * 0.8; if (!X.hasV) X.v.fill(1);
  const ds = []; for (let i = 1; i < Math.min(n, 400); i++) ds.push(X.t[i] - X.t[i - 1]); ds.sort((a, b) => a - b);
  X.sec = o.sec || ds[ds.length >> 1] || 900; X.k = Math.max(1, Math.round(3600 / X.sec));
  X.tm = new Int16Array(n); X.wd = new Int8Array(n); X.dk = new Int32Array(n); X.wk = new Int32Array(n); X.mk = new Int32Array(n);
  let hr = -1, off = -300;
  for (let i = 0; i < n; i++) {
    const ms = X.t[i] * 1000, h = Math.floor(ms / 36e5); if (h !== hr) { hr = h; off = nyOff(ms); }
    const ny = ms + off * 6e4, nm = Math.floor(ny / 6e4) % 1440, td = ny + 7 * 36e5, dk = Math.floor(td / 864e5), d = new Date(td);
    X.tm[i] = (nm - 1020 + 1440) % 1440; X.wd[i] = new Date(ny).getUTCDay(); X.dk[i] = dk; X.wk[i] = Math.floor((dk + 3) / 7); X.mk[i] = d.getUTCFullYear() * 12 + d.getUTCMonth();
  }
  const agg = key => { const L = [], ix = new Int32Array(n); for (let i = 0; i < n; i++) { const k = key[i], g = L[L.length - 1]; if (!g || g.k !== k) L.push({ k, i0: i, i1: i, o: X.o[i], h: X.h[i], l: X.l[i], c: X.c[i] }); else { g.i1 = i; if (X.h[i] > g.h) g.h = X.h[i]; if (X.l[i] < g.l) g.l = X.l[i]; g.c = X.c[i]; } ix[i] = L.length - 1; } return [L, ix]; };
  [X.D, X.di] = agg(X.dk); [X.W, X.wi] = agg(X.wk); [X.MO, X.mi] = agg(X.mk);
  X.atr = atr(X, 14);
  return X;
}
function atr(X, p) { const n = X.n, tr = F(n); for (let i = 0; i < n; i++) tr[i] = i ? Math.max(X.h[i] - X.l[i], Math.abs(X.h[i] - X.c[i - 1]), Math.abs(X.l[i] - X.c[i - 1])) : X.h[i] - X.l[i]; return wilder(tr, p); }
const memo = (X, k, f) => X.m[k] || (X.m[k] = f());
const E = (X, p) => memo(X, 'e' + p, () => ema(X.c, p));
const SM = (X, p) => memo(X, 's' + p, () => sma(X.c, p));
const SD = (X, p) => memo(X, 'sd' + p, () => sdev(X.c, p));
const RSI = (X, p) => memo(X, 'r' + p, () => rsi(X.c, p));
const HH = (X, p) => memo(X, 'hh' + p, () => hhv(X.h, p));
const LL = (X, p) => memo(X, 'll' + p, () => llv(X.l, p));
const ATRp = (X, p) => memo(X, 'atr' + p, () => atr(X, p));
function MACD(X) { return memo(X, 'macd', () => { const a = E(X, 12), b = E(X, 26), n = X.n, m = F(n); for (let i = 0; i < n; i++) m[i] = a[i] - b[i]; const s = ema(m, 9), h = F(n); for (let i = 0; i < n; i++) h[i] = m[i] - s[i]; return { m, s, h }; }); }
function BB(X) { return memo(X, 'bb', () => { const m = SM(X, 20), s = SD(X, 20), n = X.n, up = F(n), lo = F(n), w = F(n); for (let i = 0; i < n; i++) { up[i] = m[i] + 2 * s[i]; lo[i] = m[i] - 2 * s[i]; w[i] = m[i] ? (up[i] - lo[i]) / m[i] : NaN; } return { m, up, lo, w }; }); }
function KC(X) { return memo(X, 'kc', () => { const m = E(X, 20), a = ATRp(X, 10), n = X.n, up = F(n), lo = F(n); for (let i = 0; i < n; i++) { up[i] = m[i] + 2 * a[i]; lo[i] = m[i] - 2 * a[i]; } return { m, up, lo }; }); }
function STO(X) { return memo(X, 'sto', () => { const hh = HH(X, 14), ll = LL(X, 14), n = X.n, r = F(n); for (let i = 0; i < n; i++) r[i] = hh[i] > ll[i] ? 100 * (X.c[i] - ll[i]) / (hh[i] - ll[i]) : 50; const k = sma(r, 3), d = sma(k, 3); return { k, d }; }); }
function SRSI(X) { return memo(X, 'srsi', () => { const r = RSI(X, 14), n = X.n, hh = hhv(r.map(v => Number.isFinite(v) ? v : 50), 14), ll = llv(r.map(v => Number.isFinite(v) ? v : 50), 14), s = F(n); for (let i = 0; i < n; i++) s[i] = hh[i] > ll[i] ? 100 * (r[i] - ll[i]) / (hh[i] - ll[i]) : 50; const k = sma(s, 3), d = sma(k, 3); return { k, d }; }); }
function ADX(X) {
  return memo(X, 'adx', () => {
    const n = X.n, p = 14, tr = F(n), pd = F(n), md = F(n);
    for (let i = 1; i < n; i++) { const up = X.h[i] - X.h[i - 1], dn = X.l[i - 1] - X.l[i]; tr[i] = Math.max(X.h[i] - X.l[i], Math.abs(X.h[i] - X.c[i - 1]), Math.abs(X.l[i] - X.c[i - 1])); pd[i] = up > dn && up > 0 ? up : 0; md[i] = dn > up && dn > 0 ? dn : 0; }
    const t = wilder(tr, p), a = wilder(pd, p), b = wilder(md, p), pdi = F(n), mdi = F(n), dx = F(n);
    for (let i = 0; i < n; i++) { pdi[i] = t[i] > 0 ? 100 * a[i] / t[i] : NaN; mdi[i] = t[i] > 0 ? 100 * b[i] / t[i] : NaN; const s = pdi[i] + mdi[i]; dx[i] = s > 0 ? 100 * Math.abs(pdi[i] - mdi[i]) / s : 0; }
    const adx = F(n).fill(NaN); let v = NaN, s = 0, m = 0;
    for (let i = 0; i < n; i++) { if (!Number.isFinite(pdi[i])) continue; if (m < p) { s += dx[i]; m++; if (m === p) v = s / p; } else v = (v * (p - 1) + dx[i]) / p; adx[i] = v; }
    return { adx, pdi, mdi };
  });
}
function PSAR(X) {
  return memo(X, 'psar', () => {
    const n = X.n, v = F(n).fill(NaN), dir = new Int8Array(n); if (n < 3) return { v, dir };
    let up = X.c[1] >= X.c[0], sar = up ? X.l[0] : X.h[0], ep = up ? X.h[1] : X.l[1], af = 0.02;
    for (let i = 1; i < n; i++) {
      sar = sar + af * (ep - sar);
      if (up) { sar = Math.min(sar, X.l[i - 1], i > 1 ? X.l[i - 2] : X.l[i - 1]); if (X.l[i] < sar) { up = false; sar = ep; ep = X.l[i]; af = 0.02; } else if (X.h[i] > ep) { ep = X.h[i]; af = Math.min(0.2, af + 0.02); } }
      else { sar = Math.max(sar, X.h[i - 1], i > 1 ? X.h[i - 2] : X.h[i - 1]); if (X.h[i] > sar) { up = true; sar = ep; ep = X.h[i]; af = 0.02; } else if (X.l[i] < ep) { ep = X.l[i]; af = Math.min(0.2, af + 0.02); } }
      v[i] = sar; dir[i] = up ? 1 : -1;
    }
    return { v, dir };
  });
}
function SUPT(X) {
  return memo(X, 'st', () => {
    const n = X.n, a = ATRp(X, 10), v = F(n).fill(NaN), dir = new Int8Array(n); let fu = NaN, fl = NaN, d = 1;
    for (let i = 0; i < n; i++) {
      if (!Number.isFinite(a[i])) continue; const m = (X.h[i] + X.l[i]) / 2, bu = m + 3 * a[i], bl = m - 3 * a[i];
      fu = !Number.isFinite(fu) || bu < fu || X.c[i - 1] > fu ? bu : fu; fl = !Number.isFinite(fl) || bl > fl || X.c[i - 1] < fl ? bl : fl;
      if (d === 1 && X.c[i] < fl) d = -1; else if (d === -1 && X.c[i] > fu) d = 1;
      dir[i] = d; v[i] = d === 1 ? fl : fu;
    }
    return { v, dir };
  });
}
function ICHI(X) {
  return memo(X, 'ichi', () => {
    const n = X.n, h9 = HH(X, 9), l9 = LL(X, 9), h26 = HH(X, 26), l26 = LL(X, 26), h52 = HH(X, 52), l52 = LL(X, 52), tk = F(n), kj = F(n), a = F(n).fill(NaN), b = F(n).fill(NaN);
    for (let i = 0; i < n; i++) { tk[i] = (h9[i] + l9[i]) / 2; kj[i] = (h26[i] + l26[i]) / 2; if (i >= 26 + 52) { a[i] = ((h9[i - 26] + l9[i - 26]) / 2 + (h26[i - 26] + l26[i - 26]) / 2) / 2; b[i] = (h52[i - 26] + l52[i - 26]) / 2; } }
    return { tk, kj, a, b };
  });
}
function CCI(X) { return memo(X, 'cci', () => { const n = X.n, p = 20, tp = F(n), o = F(n).fill(NaN); for (let i = 0; i < n; i++) tp[i] = (X.h[i] + X.l[i] + X.c[i]) / 3; const m = sma(tp, p); for (let i = p - 1; i < n; i++) { let md = 0; for (let k = i - p + 1; k <= i; k++) md += Math.abs(tp[k] - m[i]); md /= p; o[i] = md > 0 ? (tp[i] - m[i]) / (0.015 * md) : 0; } return o; }); }
function WR(X) { return memo(X, 'wr', () => { const hh = HH(X, 14), ll = LL(X, 14), n = X.n, o = F(n); for (let i = 0; i < n; i++) o[i] = hh[i] > ll[i] ? -100 * (hh[i] - X.c[i]) / (hh[i] - ll[i]) : -50; return o; }); }
function OBV(X) { return memo(X, 'obv', () => { const n = X.n, o = F(n); for (let i = 1; i < n; i++) o[i] = o[i - 1] + (X.c[i] > X.c[i - 1] ? X.v[i] : X.c[i] < X.c[i - 1] ? -X.v[i] : 0); return o; }); }
function MFI(X) { return memo(X, 'mfi', () => { const n = X.n, p = 14, o = F(n).fill(NaN), tp = F(n), pos = F(n), neg = F(n); for (let i = 0; i < n; i++) { tp[i] = (X.h[i] + X.l[i] + X.c[i]) / 3; if (i) { const f = tp[i] * X.v[i]; if (tp[i] > tp[i - 1]) pos[i] = f; else if (tp[i] < tp[i - 1]) neg[i] = f; } } let sp = 0, sn = 0; for (let i = 1; i < n; i++) { sp += pos[i]; sn += neg[i]; if (i > p) { sp -= pos[i - p]; sn -= neg[i - p]; } if (i >= p) o[i] = sn === 0 ? 100 : 100 - 100 / (1 + sp / sn); } return o; }); }
// Sessiya VWAP (savdo kuni boshidan) va uning standart ogʻishi. Forexda hajm — OANDA tick-hajmi (taxminiy).
function VWAP(X) {
  return memo(X, 'vwap', () => {
    const n = X.n, v = F(n), s = F(n); let pv = 0, vv = 0, p2 = 0, dk = null;
    for (let i = 0; i < n; i++) { if (X.dk[i] !== dk) { dk = X.dk[i]; pv = vv = p2 = 0; } const tp = (X.h[i] + X.l[i] + X.c[i]) / 3, w = X.v[i]; pv += tp * w; vv += w; p2 += tp * tp * w; v[i] = pv / vv; s[i] = Math.sqrt(Math.max(0, p2 / vv - v[i] * v[i])); }
    return { v, s };
  });
}
// Katta taymfreym trendi (H1 EMA20/50 ning shu TF dagi tengi)
function HTF(X) { return memo(X, 'htf', () => { const a = E(X, 20 * X.k), b = E(X, 50 * X.k), n = X.n, o = new Int8Array(n); for (let i = 0; i < n; i++) o[i] = i < 60 * X.k ? 0 : a[i] > b[i] ? 1 : a[i] < b[i] ? -1 : 0; return o; }); }

// ---------- sessiya diapazonlari (har savdo kuni uchun) ----------
function SES(X) {
  return memo(X, 'ses', () => {
    const W = { as: TM.asia, lo: TM.lon, lo1: TM.lon1, ny: TM.ny, ny30: TM.ny830, or: TM.orb, ib: TM.ib }, out = X.D.map(() => ({}));
    for (let i = 0; i < X.n; i++) {
      const g = out[X.di[i]], tm = X.tm[i];
      for (const k in W) if (inW(tm, W[k])) { if (g[k + 'H'] == null || X.h[i] > g[k + 'H']) g[k + 'H'] = X.h[i]; if (g[k + 'L'] == null || X.l[i] < g[k + 'L']) g[k + 'L'] = X.l[i]; if (g[k + 'O'] == null) g[k + 'O'] = X.o[i]; g[k + 'C'] = X.c[i]; }
      if (g.mo == null && tm >= TM.midnight) g.mo = X.o[i];
      if (g.lo0 == null && tm >= TM.lon[0]) g.lo0 = X.o[i];
      if (g.op930 == null && tm >= TM.orb[0]) g.op930 = X.o[i];
    }
    return out;
  });
}

// ---------- pivotlar (L shamdan keyin tasdiqlanadi) ----------
function PV(X, L) {
  return memo(X, 'pv' + L, () => {
    const n = X.n, P = [], cnt = new Int32Array(n);
    for (let i = L; i < n - L; i++) { let H = 1, Lw = 1; for (let k = 1; k <= L; k++) { if (!(X.h[i] > X.h[i - k] && X.h[i] >= X.h[i + k])) H = 0; if (!(X.l[i] < X.l[i - k] && X.l[i] <= X.l[i + k])) Lw = 0; } if (H) P.push({ i, p: X.h[i], k: 'H' }); if (Lw) P.push({ i, p: X.l[i], k: 'L' }); }
    let j = 0; for (let i = 0; i < n; i++) { while (j < P.length && P[j].i + L <= i) j++; cnt[i] = j; }
    return { P, cnt, L };
  });
}
// i-shamda maʼlum boʻlgan oxirgi pivot (kind: 'H'|'L', nth: 1 — eng oxirgisi)
function lastP(pv, i, kind, nth = 1, back = 400) { let m = 0; for (let j = pv.cnt[i] - 1; j >= 0; j--) { const q = pv.P[j]; if (i - q.i > back) break; if (q.k === kind && ++m === nth) return q; } return null; }
// almashib keluvchi zigzag (H, L, H …) — i-shamgacha tasdiqlangan pivotlardan, oxirgi m ta nuqta
function ZZ(X, L, i, m = 8) {
  const pv = PV(X, L), c = pv.cnt[i], cache = X.m['zzc' + L] || (X.m['zzc' + L] = new Map());
  if (cache.has(c)) return cache.get(c);
  const z = []; for (let j = Math.max(0, c - 4 * m); j < c; j++) { const q = pv.P[j], t = z[z.length - 1]; if (t && t.k === q.k) { if (q.k === 'H' ? q.p >= t.p : q.p <= t.p) z[z.length - 1] = q; } else z.push(q); }
  const r = z.slice(-m); cache.set(c, r); if (cache.size > 4000) cache.clear(); return r;
}
// ---------- tuzilma: BOS (davom) / CHoCH (qaytish) — saytdagi dvigatel bilan bir xil qoida ----------
function STR(X) {
  return memo(X, 'str', () => {
    const n = X.n, pv = PV(X, 3), ev = new Array(n).fill(null), tr = new Int8Array(n), list = []; let t = 0, sh = null, sl = null, pi = 0;
    for (let i = 0; i < n; i++) {
      while (pi < pv.P.length && pv.P[pi].i + 3 <= i) { const q = pv.P[pi++]; if (q.k === 'H') sh = { i: q.i, p: q.p, u: 0 }; else sl = { i: q.i, p: q.p, u: 0 }; }
      if (sh && !sh.u && X.c[i] > sh.p) { const e = { i, type: t === -1 ? 'CHoCH' : 'BOS', dir: 1, lvl: sh.p, from: sh.i }; ev[i] = e; list.push(e); t = 1; sh.u = 1; }
      if (sl && !sl.u && X.c[i] < sl.p) { const e = { i, type: t === 1 ? 'CHoCH' : 'BOS', dir: -1, lvl: sl.p, from: sl.i }; ev[i] = e; list.push(e); t = -1; sl.u = 1; }
      tr[i] = t;
    }
    return { ev, tr, list };
  });
}
// Order block: BOS/CHoCH ga olib kelgan impulsdan oldingi oxirgi qarama-qarshi sham (dvigateldagi obFor bilan bir xil)
function obFor(X, e) {
  const up = e.dir > 0; let j = e.from; for (let k = e.from; k <= e.i; k++) if (up ? X.l[k] < X.l[j] : X.h[k] > X.h[j]) j = k;
  let o = j; for (let k = j; k >= Math.max(0, j - 3); k--) if (up ? X.c[k] < X.o[k] : X.c[k] > X.o[k]) { o = k; break; }
  return up ? { i: o, top: X.h[o], bot: Math.min(X.l[o], X.l[j]), d: 1, ext: X.l[j] } : { i: o, top: Math.max(X.h[o], X.h[j]), bot: X.l[o], d: -1, ext: X.h[j] };
}
// FVG: 3 sham orasidagi boʻshliq (≥0.2 ATR). c — maʼlum boʻlgan sham (3-sham), touch/fill — keyingi birinchi tegish / toʻlish
function FVG(X) {
  return memo(X, 'fvg', () => {
    const n = X.n, a = X.atr, L = [];
    for (let i = 2; i < n; i++) { const m = 0.2 * a[i]; if (!(m > 0)) continue; if (X.l[i] - X.h[i - 2] > m) L.push({ c: i, top: X.l[i], bot: X.h[i - 2], d: 1 }); else if (X.l[i - 2] - X.h[i] > m) L.push({ c: i, top: X.l[i - 2], bot: X.h[i], d: -1 }); }
    for (const z of L) { z.touch = -1; z.fill = -1; for (let k = z.c + 1; k < n && k <= z.c + 400; k++) { if (z.d > 0) { if (z.touch < 0 && X.l[k] <= z.top) z.touch = k; if (X.l[k] <= z.bot) { z.fill = k; break; } } else { if (z.touch < 0 && X.h[k] >= z.bot) z.touch = k; if (X.h[k] >= z.top) { z.fill = k; break; } } } }
    return L;
  });
}
// Gorizontal S/R darajalari: soʻnggi tasdiqlangan pivotlardan (kamida 2 ta tegish, 0.25 ATR ichida). i-shamgacha maʼlum boʻlganlari.
function SR(X) {
  return memo(X, 'sr', () => {
    const n = X.n, pv = PV(X, 3), out = new Array(n); let lc = -1, cur = [];
    for (let i = 0; i < n; i++) {
      const c = pv.cnt[i];
      if (c !== lc) {
        lc = c; const a = X.atr[i] || 0, ps = []; for (let j = c - 1; j >= 0 && ps.length < 24; j--) { const q = pv.P[j]; if (i - q.i > 300) break; ps.push(q.p); }
        ps.sort((x, y) => x - y); cur = []; let g = [];
        const flush = () => { if (g.length >= 2) cur.push({ p: g.reduce((s, v) => s + v, 0) / g.length, n: g.length }); };
        for (const p of ps) { if (g.length && p - g[0] > 0.25 * a) { flush(); g = []; } g.push(p); } flush();
      }
      out[i] = cur;
    }
    return out;
  });
}

// ---------- savdo simulyatsiyasi (hamma strategiya uchun bir xil) ----------
// Signal: {d:+1|-1, sl, tp?, e?}. e boʻlsa — limit kirish oʻsha shamda (detektor narx tekkanini tekshiradi), aks holda keyingi sham ochilishida.
// SL: strategiyaniki (0.5–4 ATR oraligʻida), boʻlmasa 1.5 ATR. TP: strategiyaniki (0.8R dan kam boʻlsa savdo yoʻq, 4R gacha), boʻlmasa 2R.
// Bir vaqtda bitta savdo. Bir shamda SL ham TP ham tegsa — SL (ehtiyotkor). Vaqt chegarasi H sham. Xarajat (spred+komissiya) R dan ayiriladi.
function sim(X, S, o) {
  const n = X.n, A = X.atr, H = o.H || 48, T = []; let busy = -1;
  for (let i = 0; i < n - 1; i++) {
    const s = S[i]; if (!s || i <= busy) continue;
    const d = s.d, lim = s.e != null; let e, j0;
    if (lim) { e = s.e; j0 = i; } else { if (X.t[i + 1] - X.t[i] > 3 * X.sec) continue; e = X.o[i + 1]; j0 = i + 1; }
    const a = A[i]; if (!(a > 0) || !Number.isFinite(e)) continue;
    let sl = s.sl != null && Number.isFinite(s.sl) ? s.sl : e - d * 1.5 * a, risk = (e - sl) * d;
    if (risk <= 0) continue; if (risk < 0.5 * a) { risk = 0.5 * a; sl = e - d * risk; } if (risk > 4 * a) continue;
    let tp; if (s.tp != null && Number.isFinite(s.tp)) { const q = (s.tp - e) * d / risk; if (q < 0.8) continue; tp = e + d * Math.min(q, 4) * risk; } else tp = e + d * (o.rr || 2) * risk;
    const end = Math.min(n - 1, j0 + H); let x = null, xi = -1, res = '';
    for (let j = j0; j <= end; j++) {
      if (j > j0 && X.t[j] - X.t[j - 1] > 6 * X.sec) { x = X.o[j]; xi = j; res = 'gap'; if ((d > 0 && x <= sl) || (d < 0 && x >= sl)) res = 'sl'; break; }   // dam olishdan keyingi ochilish
      if (d > 0 ? X.l[j] <= sl : X.h[j] >= sl) { x = sl; xi = j; res = 'sl'; break; }
      if ((d > 0 ? X.h[j] >= tp : X.l[j] <= tp) && !(lim && j === i)) { x = tp; xi = j; res = 'tp'; break; }
    }
    if (x == null) { if (end === n - 1 && end - j0 < H) break; x = X.c[end]; xi = end; res = 'time'; }
    const cost = typeof o.cost === 'function' ? o.cost(e) : o.cost || 0;
    T.push({ i, xi, d, R: (x - e) * d / risk - cost / risk, res });
    busy = xi;
  }
  return T;
}
function stats(T) {
  const N = T.length; if (!N) return { n: 0, w: 0, avg: 0, sum: 0, pf: 0, dd: 0, t: 0, p: 1 };
  let s = 0, q = 0, gp = 0, gl = 0, w = 0, eq = 0, pk = 0, dd = 0;
  for (const x of T) { s += x.R; q += x.R * x.R; if (x.R > 0) { gp += x.R; w++; } else gl -= x.R; eq += x.R; if (eq > pk) pk = eq; if (pk - eq > dd) dd = pk - eq; }
  const avg = s / N, sd = N > 1 ? Math.sqrt(Math.max(0, (q - N * avg * avg) / (N - 1))) : 0, t = sd > 0 ? avg / (sd / Math.sqrt(N)) : 0;
  return { n: N, w: w / N, avg, sum: s, pf: gl > 0 ? gp / gl : gp > 0 ? 99 : 0, dd, t, p: 0.5 * erfc(t / Math.SQRT2) };
}
// Monte Carlo: savdolar tartibi tasodifiy boʻlganda 95% ehtimol bilan eng katta pasayish (R)
function mcDD(T, runs = 400, seed = 7) {
  if (T.length < 5) return null; let z = seed >>> 0; const rnd = () => ((z = (z * 1664525 + 1013904223) >>> 0) / 4294967296), R = T.map(x => x.R), D = [];
  for (let r = 0; r < runs; r++) { for (let i = R.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = R[i]; R[i] = R[j]; R[j] = t; } let eq = 0, pk = 0, dd = 0; for (const x of R) { eq += x; if (eq > pk) pk = eq; if (pk - eq > dd) dd = pk - eq; } D.push(dd); }
  D.sort((a, b) => a - b); return D[Math.floor(0.95 * (D.length - 1))];
}

module.exports = { TM, inW, nyOff, prep, ema, sma, sdev, rsi, hhv, llv, xUp, xDn, xUpV, xDnV, E, SM, SD, RSI, HH, LL, ATRp, MACD, BB, KC, STO, SRSI, ADX, PSAR, SUPT, ICHI, CCI, WR, OBV, MFI, VWAP, HTF, SES, PV, lastP, ZZ, STR, obFor, FVG, SR, sim, stats, mcDD, erfc, memo };
