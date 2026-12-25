/* Grafikdagi klassik chizmalar: kuchli SNR (tayanch / qarshilik) chiziqlari, trend chizigʻi va uning tegishlari, flat (yon oraliq) → yorilish → retest.
   Brauzerda grafik uchun (window.LINES), serverda AI tahlili va tadqiqot uchun (lib/analyze.js, research/lines). Sof hisob: faqat berilgan (yopilgan) shamlardan, kelajakka qaramaydi.
   Retest — narx avval kamida 0.6 ATR uzoqlashib, keyin yorilgan chiziqqa qaytishi. Sham: {t (sekund), o, h, l, c}, eskidan yangiga. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.LINES = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function atrA(B, p = 14) { const n = B.length, o = new Float64Array(n); let v = 0; for (let i = 0; i < n; i++) { const b = B[i], q = i ? B[i - 1].c : b.o, t = Math.max(b.h - b.l, Math.abs(b.h - q), Math.abs(b.l - q)); v = i < p ? (v * i + t) / (i + 1) : (v * (p - 1) + t) / p; o[i] = v; } return o; }
  /* swing nuqtalari: ikki tomonidagi L tadan shamdan baland (H) yoki past (L) */
  function pivots(B, L = 3) {
    const P = [], n = B.length; for (let i = L; i < n - L; i++) { let H = true, W = true; for (let k = 1; k <= L && (H || W); k++) { if (!(B[i].h > B[i - k].h && B[i].h >= B[i + k].h)) H = false; if (!(B[i].l < B[i - k].l && B[i].l <= B[i + k].l)) W = false; } if (H) P.push({ i, p: B[i].h, k: 'H' }); if (W) P.push({ i, p: B[i].l, k: 'L' }); } return P;
  }

  /* ---------- kuchli SNR ----------
     Bir xil narxda (±tol ATR) kamida `min` marta qaytgan swinglar — bitta chiziq. Har tegish orasida kamida 5 sham.
     → [{p — narx, n — tegishlar soni, hi, lo — zona cheti, i — birinchi, j — oxirgi tegish, f — ham tayanch, ham qarshilik boʻlgan (1/0), x — oxirgi tegishdan keyin yorilgan (1/0)}], kuchlisi oldinda */
  function snr(B, o = {}) {
    const n = B.length; if (n < 40) return []; const a = o.atr || atrA(B)[n - 1], w = (o.tol || .35) * a, P = (o.pv || pivots(B, o.L || 3)).filter(p => n - p.i <= (o.len || 400)).sort((x, y) => x.p - y.p), used = new Set(), out = [], min = o.min || 3;
    /* eng zich toʻplamdan boshlab: har safar 2w oynaga eng koʻp tegish sigʻadigan joy olinadi */
    for (let g = 0; g < 24; g++) {
      let best = null; for (let a0 = 0; a0 < P.length; a0++) { if (used.has(P[a0])) continue; const S = []; for (let b = a0; b < P.length && P[b].p - P[a0].p <= 2 * w; b++) if (!used.has(P[b])) S.push(P[b]); const T = S.slice().sort((x, y) => x.i - y.i).filter((x, i, A) => !i || x.i - A[i - 1].i >= 5); if (T.length >= min && (!best || T.length > best.T.length || (T.length === best.T.length && T[T.length - 1].i > best.T[best.T.length - 1].i))) best = { S, T }; }
      if (!best) break; for (const p of best.S) used.add(p); const V = best.T.map(x => x.p).sort((x, y) => x - y), p = V[V.length >> 1], hi = V[V.length - 1], lo = V[0], T = best.T, j = T[T.length - 1].i; let x = 0; const side = T[T.length - 1].k === 'H' ? 1 : -1; for (let k = j + 1; k < n; k++) if ((B[k].c - (side > 0 ? hi : lo)) * side > .25 * a) { x = 1; break; }
      if (!out.some(q => Math.abs(q.p - p) < 1.5 * w)) out.push({ p, n: T.length, hi, lo, i: T[0].i, j, f: new Set(T.map(q => q.k)).size > 1 ? 1 : 0, x, t: T.map(q => q.i) });
    }
    return out.sort((x, y) => y.n - x.n || y.j - x.j);
  }

  /* ---------- trend chizigʻi ----------
     s = +1 — tublar ostidan (tayanch), −1 — choʻqqilar ustidan (qarshilik). Ikki swing orqali oʻtadi, oraliqda yopilish bilan buzilmagan; koʻproq tegilgani, keyin uzunrogʻi.
     → {s, i, p — boshlanish nuqtasi, k — bir shamdagi qiyalik, t: [tegish indekslari], n — tegishlar soni, now — chiziqning hozirgi narxi, x — yorilgan sham (yoki −1), r — yorilgandan keyin retest boʻlgan sham (yoki −1)} yoki null */
  function trend(B, s, o = {}) {
    const n = B.length; if (n < 40) return null; const a = o.atr || atrA(B)[n - 1], Q = (o.pv || pivots(B, o.L || 4)).filter(p => p.k === (s > 0 ? 'L' : 'H') && n - p.i < (o.len || 260)).slice(-16), brk = o.brk == null ? 24 : o.brk; let best = null;
    for (let x = 0; x < Q.length; x++) for (let y = x + 1; y < Q.length; y++) {
      const p = Q[x], q = Q[y], w = q.i - p.i; if (w < 10) continue; const k = (q.p - p.p) / w, at = i => p.p + k * (i - p.i); let b = -1; for (let i = p.i + 1; i < n; i++) if ((B[i].c - at(i)) * s < -.2 * a) { b = i; break; }
      if (b >= 0 && (b <= q.i || n - b > brk)) continue; if (b < 0 && Math.abs(B[n - 1].c - at(n - 1)) > 8 * a) continue; const T = []; for (const r of Q) if (r.i >= p.i && (b < 0 || r.i <= b) && Math.abs(r.p - at(r.i)) <= .3 * a && (!T.length || r.i - T[T.length - 1] >= 4)) T.push(r.i);
      if (T.length < 2 || (b < 0 && n - T[T.length - 1] > 110)) continue; const sc = Math.min(T.length, 6) * 100 + w - (b < 0 ? 0 : 60); if (!best || sc > best.sc) best = { sc, s, i: p.i, p: p.p, k, t: T, n: T.length, now: at(n - 1), x: b, r: -1 };
    }
    if (best && best.x >= 0) { const at = i => best.p + best.k * (i - best.i); let far = 0; for (let i = best.x; i < n; i++) { const z = at(i), d = s > 0 ? B[i].h - z : z - B[i].l; if (far >= .6 * a && d >= -.25 * a && (B[i].c - z) * s < 0) { best.r = i; break; } far = Math.max(far, (z - B[i].c) * s); } }
    return best;
  }

  /* ---------- flat (yon oraliq) → yorilish → retest ----------
     Kamida 18 sham tor oraliqda: balandligi tasodifiy yurishdan kutilganining 0.55 qismidan oshmaydi, oʻrtasidan kamida 4 marta oʻtgan, siljish yoʻq (boshi va oxiridagi oʻrtacha narx yaqin), ikkala chetiga ham kamida 2 marta tegilgan.
     → {i, j — oraliq boshi va oxiri, hi, lo, d — yorilish tomoni (+1/−1, 0 — hali ichida), b — yorilgan sham, r — retest boʻlgan sham (yoki −1), g — retestdan keyin shu tomonga davom etdi (1/0)} yoki null */
  function flat(B, o = {}) {
    const n = B.length; if (n < 60) return null; const A = atrA(B), back = o.back || 50, minN = o.min || 18, maxN = o.max || 110, F0 = o.f || .55;
    const even = (i, j, hi, lo) => { const m = (hi + lo) / 2, w = Math.floor((j - i + 1) / 3); let a = 0, b = 0, c = 0, p = 0; for (let k = i; k <= j; k++) { if (k < i + w) a += B[k].c; if (k > j - w) b += B[k].c; const s = B[k].c > m ? 1 : -1; if (p && s !== p) c++; p = s; } return c >= 4 && Math.abs(b - a) / w <= .3 * (hi - lo); };
    for (let e = n - 1; e >= Math.max(minN, n - back); e--) {
      let hi = -Infinity, lo = Infinity, best = null; for (let k = e; k >= Math.max(0, e - maxN); k--) { hi = Math.max(hi, B[k].h); lo = Math.min(lo, B[k].l); const m = e - k + 1, a = A[k] || A[e]; if (hi - lo > F0 * Math.sqrt(maxN) * 1.05 * a) break; if (m >= minN && hi - lo <= F0 * Math.sqrt(m) * a && even(k, e, hi, lo)) best = { i: k, j: e, hi, lo }; }
      if (!best) continue; const h = best.hi - best.lo, vis = s => { let c = 0, z = -9; for (let k = best.i; k <= best.j; k++) if (s > 0 ? B[k].h >= best.hi - .22 * h : B[k].l <= best.lo + .22 * h) { if (k - z >= 3) c++; z = k; } return c; }; if (vis(1) < 2 || vis(-1) < 2) continue;
      const a = A[best.j], R = { ...best, d: 0, b: -1, r: -1, g: 0 }; for (let k = best.j + 1; k < n; k++) { if (B[k].c > best.hi + .1 * a) { R.d = 1; R.b = k; break; } if (B[k].c < best.lo - .1 * a) { R.d = -1; R.b = k; break; } }
      if (R.d) { const L = R.d > 0 ? best.hi : best.lo; let far = (B[R.b].c - L) * R.d; for (let k = R.b + 1; k < n; k++) { if ((B[k].c - L) * R.d < -.35 * h) break; if (R.r < 0) { if (far >= .6 * a && (R.d > 0 ? B[k].l - L : L - B[k].h) <= .2 * a) R.r = k; else far = Math.max(far, (B[k].c - L) * R.d); } else if ((B[k].c - L) * R.d > .5 * a) { R.g = 1; break; } } }
      return R;
    }
    return null;
  }
  /* ---------- AI chizmalari ----------
     Claude «draw» vositasi yuborgan roʻyxat → grafik tushunadigan koʻrinish (sayt ham, server ham ishlatadi). Notoʻgʻri narx, vaqt va ortiqcha maydonlar tashlanadi.
     Kiruvchi: {type: level | zone | trendline | range | arrow, price, price2, time1, time2, label, side: support | resistance | buy | sell | neutral}
     Chiquvchi: {k: l | z | t | b | m, s: +1 tayanch/BUY, −1 qarshilik/SELL, 0, t: yorliq, p | hi, lo | a: [vaqt, narx], b: [vaqt, narx] | t1, t2} */
  const sec = v => { if (typeof v === 'number') return v > 1e12 ? Math.round(v / 1e3) : v > 1e9 ? Math.round(v) : null; const m = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2})(?::\d{2})?)?/.exec(String(v || '')); const t = m ? Date.parse(`${m[1]}T${m[2] || '00:00'}:00Z`) : NaN; return t > 0 ? t / 1e3 : null; };
  function draws(L, px) {
    const num = v => (typeof v === 'number' || (typeof v === 'string' && v.trim()) ? +v : NaN), okp = v => v > 0 && (!px || Math.abs(v - px) < .3 * px), r2 = v => Math.round(v * 100) / 100, out = [];
    for (const x of (Array.isArray(L) ? L : []).slice(0, 40)) {
      if (!x || typeof x !== 'object') continue; const p = num(x.price), q = num(x.price2), a = sec(x.time1), b = sec(x.time2), s = /^(support|buy)$/.test(x.side) ? 1 : /^(resistance|sell)$/.test(x.side) ? -1 : 0, t = String(x.label == null ? '' : x.label).replace(/\s+/g, ' ').trim().slice(0, 48); if (!okp(p)) continue;
      if (x.type === 'level') out.push({ k: 'l', p: r2(p), s, t }); else if (x.type === 'zone' && okp(q)) out.push({ k: 'z', hi: r2(Math.max(p, q)), lo: r2(Math.min(p, q)), t1: a, s, t }); else if (x.type === 'trendline' && okp(q) && a && b && a !== b) out.push({ k: 't', a: a < b ? [a, r2(p)] : [b, r2(q)], b: a < b ? [b, r2(q)] : [a, r2(p)], s, t }); else if (x.type === 'range' && okp(q) && a) out.push({ k: 'b', hi: r2(Math.max(p, q)), lo: r2(Math.min(p, q)), t1: b ? Math.min(a, b) : a, t2: b ? Math.max(a, b) : null, s, t }); else if (x.type === 'arrow' && a) out.push({ k: 'm', p: r2(p), t1: a, s: s || 1, t });
    }
    return out;
  }
  return { atrA, pivots, snr, trend, flat, draws };
});
