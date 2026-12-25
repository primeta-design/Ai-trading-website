/* Grafik ustidagi maʼlumot qatlamlari — FAQAT KOʻRISH UCHUN, robot signaliga taʼsir qilmaydi.
   Klassik chizmalar (assets/lines.js): Trend chizigʻi va tegishlari, SNR — bir necha marta qaytgan narxlar, Flat — yon oraliq, yorilishi va retesti. Zona tekshiruvidagi strategiyalar: SMC (BOS, CHoCH, order blok), ICT (FVG, sweep, teng choʻqqi/tublar),
   Fibonachchi (OTE va chiziqlar), High / Low (eski choʻqqi va tublar). Indikatorlar (assets/ind.js): EMA, VWAP, Bollinger, Supertrend, pastda RSI va MACD. Tuzilma — assets/engine.js, server bilan bir xil dvigatel. */
(() => {
 'use strict';
 const A = window.APP, { now, T: tr } = A, SM = window.SMC, IND = window.IND, LN = window.LINES;
 const UP = { 60: 300, 300: 900, 900: 3600, 3600: 14400, 14400: 86400, 86400: 604800 };
 const emas = sec => (sec <= 300 ? [9, 21, 200] : [20, 50, 200]);   // skalping taymfreymlarida tezroq EMA lar

 // ---------- hisob (yopilgan shamlardan) ----------
 /* katta taymfreymga yigʻish: H4, D1 va hafta — NY 17:00 chegarasi bilan */
 function agg(B, s) { const off = s === 604800 ? 338400 : s >= 14400 ? -7200 : 0, o = []; for (const b of B) { const t = Math.floor((b.t - off) / s) * s + off, L = o[o.length - 1]; if (L && L.t === t) { L.h = Math.max(L.h, b.h); L.l = Math.min(L.l, b.l); L.c = b.c; } else o.push({ t, o: b.o, h: b.h, l: b.l, c: b.c }); } return o; }
 /* oxirgi impuls (bir pogʻona katta taymfreymda): x0 — boshi (Fib 1.0), x1 — oxiri (Fib 0). Narx x0 dan nariga yopilsa — bekor */
 function leg(M) {
  const n = M.length; if (n < 30) return null; const a = SM.atrA(M), St = SM.structure(M, SM.pivots(M, 2), 2), d = St.tr, e = d && St.ev.slice().reverse().find(e => e.dir === d && n - 1 - e.i <= 48); if (!e) return null;
  let i = e.from, j = e.i; for (let k = e.from; k <= e.i; k++) if (d > 0 ? M[k].l < M[i].l : M[k].h > M[i].h) i = k; for (let k = e.i; k < n; k++) if (d > 0 ? M[k].h >= M[j].h : M[k].l <= M[j].l) j = k;
  const x0 = d > 0 ? M[i].l : M[i].h, x1 = d > 0 ? M[j].h : M[j].l; if (Math.abs(x1 - x0) < 1.5 * a[n - 1] || (M[n - 1].c - x0) * d <= 0) return null; return { d, x0, x1, a: M[i].t, b: M[j].t };
 }
 function smc(B, sec) {
  const n = B.length, a = SM.atrA(B), L = sec >= 14400 ? 2 : 3, P = SM.pivots(B, L), S = SM.structure(B, P, L), at = a[n - 1], o = { ev: S.ev.slice(-6), ob: [], fvg: SM.fvgs(B, a).filter(z => z.filled < 0).slice(-4), eq: SM.eqLiq(B, P, a).filter(z => !z.swept), sw: [], tl: [1, -1].map(s => LN.trend(B, s)).filter(Boolean), sn: LN.snr(B).filter(z => !z.x || z.f), fl: LN.flat(B), leg: null, at, px: B[n - 1].c };
  const c = { 1: 0, '-1': 0 }; for (const e of S.ev.slice(-14).reverse()) { if (c[e.dir] > 1) continue; const z = SM.obFor(B, e); if (o.ob.some(q => q.i === z.i) || SM.zoneState(B, z, e.i + 1).broken >= 0) continue; c[e.dir]++; o.ob.push(z); }
  for (const s of [1, -1]) { const w = SM.findSweep(B, P, s, n - 1, 60); if (w) o.sw.push({ ...w, s }); }
  o.leg = leg(agg(B, UP[sec] || sec * 4)); return o;
 }

 /* R — A.CH.mk() grafigi; o: {sec(), on(k), scan(), plan(), draws() — AI chizmalari, hot() — ajratib koʻrsatiladigan chizma raqami, osc (canvas), label(k), hold() — grafik ustidagi yozuvlar joyi [x, y, w, h]} */
 function mk(R, o) {
  const c = R.chart, s = R.series, ts = c.timeScale(), cv = o.osc; let X = null, Q = null, qid = '', upd = null, cur = null, raf = 0;
  const kick = () => { if (upd) upd(); if (!raf) raf = requestAnimationFrame(() => { raf = 0; strips(); }); };
  function calc() {
   const B = R.bars, n = B.length, sec = o.sec(); if (n < 60 || !sec) { X = Q = null; qid = ''; return kick(); }
   const K = B.map(b => ({ t: b.time, o: b.open, h: b.high, l: b.low, c: b.close, v: b.v || 0 })), L = K[n - 1], D = L.t + sec <= now() / 1e3 ? K : K.slice(0, -1), id = [sec, D.length, D[D.length - 1].t, D[0].t].join();
   X = IND.calc(K); if (qid !== id) { qid = id; try { Q = smc(D, sec); } catch (e) { Q = null; } } kick();
  }
  const ix = t => { const B = R.bars; let a = 0, b = B.length; while (a < b) { const m = (a + b) >> 1; if (B[m].time < t) a = m + 1; else b = m; } return a; };
  // ---------- narx grafigi ustida ----------
  const frame = (t, f) => { if (!X || !R.bars.length) return; t.useMediaCoordinateSpace(({ context: x, mediaSize: z }) => { x.save(); x.lineJoin = 'round'; f(x, z.width, z.height, i => { const a = Math.floor(i), p = ts.logicalToCoordinate(a); return i === a ? p : p + (ts.logicalToCoordinate(a + 1) - p) * (i - a); }, p => s.priceToCoordinate(p)); x.restore(); }); };   // kutubxona faqat butun indeksni oladi — orasi hisoblanadi
  let T = [], O = [];   // yorliqlar: [matn, x, y, rang, tartib, ikkinchi y]; O — band joylar
  /* narxga yaqin kuchli SNR lar: shu taymfreymniki va kattalariniki (H1, H4) — bir joydagisidan kattasi qoladi, har tomonda koʻpi bilan 3 ta */
  const snrs = big => { const w = .9 * Q.at, sec = o.sec(), B = big.filter(z => ({ H1: 3600, H4: 14400 })[z.tf] > sec), A1 = [...B.map(z => ({ ...z, k: z.n + (z.tf === 'H4' ? 4 : 2) })), ...Q.sn.map(z => ({ p: z.p, hi: z.hi, lo: z.lo, n: z.n, tf: '', k: z.n }))].sort((a, b) => b.k - a.k), out = []; for (const z of A1) if (!out.some(q => Math.abs(q.p - z.p) < w)) out.push(z); const near = s => out.filter(z => (z.p - Q.px) * s >= 0).sort((a, b) => (a.p - b.p) * s).slice(0, 3); return [...near(1), ...near(-1)]; };
  function under(x, W, H, xi, yp) {
   T = []; O = []; const C = R.C, F = R.fade, dir = d => (d > 0 ? C.buy : C.sell);
   const zone = (i, top, bot, k, a, lab, mid) => { const y1 = yp(top), y2 = yp(bot), x0 = Math.max(0, xi(i)); if (y1 == null || y2 == null || x0 > W - 2 || y2 < 0 || y1 > H) return; const h = Math.max(2, y2 - y1); x.fillStyle = F(k, a); x.fillRect(x0, y1, W - x0, h); x.strokeStyle = F(k, a * 2.6); x.lineWidth = 1; x.setLineDash([]); x.strokeRect(x0 + .5, y1 + .5, W - x0 + 4, h - 1); if (mid && h > 7) { x.setLineDash([4, 4]); x.beginPath(); x.moveTo(x0, y1 + h / 2); x.lineTo(W, y1 + h / 2); x.stroke(); } T.push([lab, x0 + 5, y1 + Math.min(9, h / 2 + 1), k, 1]); };
   const line = (a, b, p, k, dash, lab, pos, w) => { const y = yp(p); if (y == null || y < 0 || y > H) return; const x1 = a == null ? 0 : Math.max(0, xi(a)), x2 = b == null ? W : Math.min(W, xi(b)); if (x2 - x1 < 2) return; x.strokeStyle = k; x.lineWidth = w || 1; x.setLineDash(dash); x.beginPath(); x.moveTo(x1, y); x.lineTo(x2, y); x.stroke(); if (lab) T.push([lab, pos === 'r' ? -(x2 - 5) : pos === 'm' ? { m: (x1 + x2) / 2 } : x1 + 5, y - 8, k, pos === 'm' ? 0 : 2, y + 9]); };
   const curve = (v, k, w, dash, brk) => { const r = ts.getVisibleLogicalRange(); if (!r) return; x.strokeStyle = k; x.lineWidth = w; x.setLineDash(dash || []); x.beginPath(); let pen = false; for (let i = Math.max(0, Math.floor(r.from) - 1); i < Math.min(X.n, Math.ceil(r.to) + 2); i++) { const y = Number.isFinite(v[i]) && (!brk || brk(i)) ? yp(v[i]) : null; if (y == null) { pen = false; continue; } if (pen) x.lineTo(xi(i), y); else { x.moveTo(xi(i), y); pen = true; } } x.stroke(); };
   const sc = o.scan() || {}, P = o.plan(), n = X.n;
   if (o.on('bb')) { const r = ts.getVisibleLogicalRange(); if (r) { const a = Math.max(20, Math.floor(r.from) - 1), b = Math.min(n - 1, Math.ceil(r.to) + 1); x.fillStyle = F(C.mute, .07); x.beginPath(); for (let i = a; i <= b; i++) x.lineTo(xi(i), yp(X.bb.up[i])); for (let i = b; i >= a; i--) x.lineTo(xi(i), yp(X.bb.lo[i])); x.fill(); } curve(X.bb.up, F(C.mute, .6), 1); curve(X.bb.lo, F(C.mute, .6), 1); }
   if (o.on('fib')) { const g = P ? { x0: P.x0, x1: P.x1, a: P.a, b: P.b } : Q && Q.leg; if (g) { const v = q => g.x1 + (g.x0 - g.x1) * q, i = ix(g.a), j = ix(g.b); zone(j, Math.max(v(.618), v(.79)), Math.min(v(.618), v(.79)), C.i1, .13, 'OTE'); for (const [q, l] of [[0, 'Fib 0'], [.5, 'Fib 0.5'], [1, 'Fib 1.0']]) line(i, null, v(q), q === 1 ? C.sell : C.mute, [4, 4], l); } }
   if (Q && o.on('ict')) { for (const z of Q.fvg) zone(z.i, z.top, z.bottom, dir(z.dir), .08, 'FVG'); for (const e of Q.eq) line(e.i, null, e.price, F(C.ink2, .65), [2, 3], e.kind); for (const w of Q.sw) line(Math.max(0, w.k - 9), w.k + 3, w.lvl, dir(w.s), [2, 3], 'sweep', 'm', 1.4); }
   if (Q && o.on('smc')) { for (const z of Q.ob) zone(z.i, z.top, z.bottom, dir(z.dir), .17, 'OB', 1); for (const e of Q.ev) line(e.from, e.i, e.lvl, dir(e.dir), [5, 4], e.type, 'm', 1.3); }
   if (P && P.z && o.on('smc')) zone(ix(P.z.a), P.z.hi, P.z.lo, dir(P.d), .2, P.z.n, 1);
   if (Q && o.on('flat') && Q.fl) { const f = Q.fl, y1 = yp(f.hi), y2 = yp(f.lo), x1 = Math.max(-4, xi(f.i)), x2 = Math.min(W + 4, xi(f.d ? f.b : n + 60)); if (y1 != null && y2 != null && x2 > 0) { x.fillStyle = F(C.i3, .09); x.fillRect(x1, y1, x2 - x1, y2 - y1); x.strokeStyle = F(C.i3, .8); x.lineWidth = 1.2; x.setLineDash([]); x.strokeRect(x1, y1, x2 - x1, y2 - y1); T.push([tr('Flat'), Math.max(4, x1 + 5), y1 - 8, C.i3, 1, y2 + 9]); if (f.d) { const k = dir(f.d), y = f.d > 0 ? y1 : y2; T.push([`${tr('yorildi')} ${f.d > 0 ? '▲' : '▼'}`, { m: x2 }, y + (f.d > 0 ? -10 : 11), k, 0]); if (f.r >= 0) { line(f.b, f.r + 6, f.d > 0 ? f.hi : f.lo, k, [2, 3]); T.push(['retest' + (f.g ? ' ✓' : ''), { m: xi(f.r) }, y + (f.d > 0 ? 12 : -10), k, 0]); } } } }
   if (Q && o.on('snr')) for (const z of snrs(sc.sn || [])) { const y = yp(z.p); if (y == null || y < 0 || y > H) continue; const y1 = yp(z.hi), y2 = yp(z.lo), k = z.p > Q.px ? C.sell : C.buy; if (y1 != null && y2 != null && y2 - y1 > 2) { x.fillStyle = F(k, .07); x.fillRect(0, y1, W, y2 - y1); } x.strokeStyle = F(k, .6); x.lineWidth = Math.min(2.2, .8 + z.n * .25); x.setLineDash([]); x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); T.push([`SNR${z.tf ? ' ' + z.tf : ''} ×${z.n}`, 6, y - 9, k, .5, y + 10]); }
   const near = Q && o.on('snr') ? snrs(sc.sn || []) : [], px = Q ? Q.px : 0, LV = (sc.lv || []).filter(l => !near.some(z => Math.abs(z.p - l.p) < .5 * Q.at)), side3 = s => LV.filter(l => (l.p - px) * s >= 0).sort((a, b) => (a.p - b.p) * s).slice(0, 3);
   if (o.on('hl')) for (const l of [...side3(1), ...side3(-1)]) { const y = yp(l.p); if (y == null || y < 0 || y > H) continue; x.strokeStyle = F(C.ink2, .5); x.lineWidth = 1; x.setLineDash([1.5, 4]); x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); T.push([o.label(l.n) + (l.u ? '' : ' ✓'), -(W - 5), y - 8, C.ink2, 2, y + 9]); }
   if (Q && o.on('tr')) for (const t of Q.tl) {
    const Y = i => yp(t.p + t.k * (i - t.i)), m = t.x >= 0 ? t.x : n + 60, x1 = xi(t.i), x2 = xi(m), y1 = Y(t.i), y2 = Y(m); if (y1 == null || y2 == null) continue; x.strokeStyle = C.ink2; x.lineWidth = 1.6; x.setLineDash([]); x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke();
    if (t.x >= 0) { x.setLineDash([3, 5]); x.lineWidth = 1.2; x.beginPath(); x.moveTo(x2, y2); x.lineTo(xi(n + 60), Y(n + 60)); x.stroke(); T.push([`${tr('yorildi')} ${t.s > 0 ? '▼' : '▲'}`, { m: x2 }, y2 + (t.s > 0 ? 13 : -13), t.s > 0 ? C.sell : C.buy, 0]); }
    /* tegishlar: 1, 2, 3 … — uchinchisi va undan keyingilari chiziqni tasdiqlaydi */
    t.t.slice(-5).forEach((i, q, L) => { const X = xi(i), y = Y(i); if (X < 4 || X > W - 4 || y == null || y < 6 || y > H - 6) return; x.setLineDash([]); x.fillStyle = C.bg; x.strokeStyle = C.ink2; x.lineWidth = 1.2; x.beginPath(); x.arc(X, y, 6.5, 0, 7); x.fill(); x.stroke(); x.fillStyle = C.ink2; x.font = '700 9.5px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(t.n - L.length + q + 1), X, y + .5); x.textAlign = 'left'; O.push([X - 7, y, 14, 14]); });
   }
   if (o.on('vwap') && X.sec <= 3600) curve(X.vwap, C.i4, 1.6, [6, 4], i => !i || X.day[i] === X.day[i - 1]);
   if (o.on('ema')) { const [a, b, d] = emas(X.sec); if (n > 230) curve(X.e(d), C.i3, 1.6); curve(X.e(b), C.mute, 1.6); curve(X.e(a), C.i1, 1.6); }
   if (o.on('st')) for (const d of [1, -1]) curve(X.st.v, dir(d), 1.8, [], i => X.st.dir[i] === d);
   if (o.on('ai')) mine(x, W, H, xi, yp, n);
  }
  /* AI sahifasidagi javob chizmalari (assets/ans.js yoki Claude): l — chiziq, z — zona, t — trend chizigʻi (tegishlari raqamlangan), b — flat, m — belgi. Bittasi tanlangan boʻlsa, qolganlari xira; o — katta taymfreymniki, faqat tanlanganda chiziladi */
  function mine(x, W, H, xi, yp, n) {
   const C = R.C, F = R.fade, B = R.bars, sec = o.sec(), hot = o.hot(), at = t => (t < B[0].time ? (t - B[0].time) / sec : t > B[n - 1].time ? n - 1 + (t - B[n - 1].time) / sec : ix(t)), L = o.draws(), seg = (a, b, c, d) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
   L.forEach((q, i) => {
    if (q.o && hot !== i) return; const off = hot != null && hot !== i, a = off ? .25 : 1, k = q.s > 0 ? C.buy : q.s < 0 ? C.sell : C.cob, g = q.g || 2, w = .6 + g * .6 + (hot === i ? 1 : 0), tag = (t, l, y, y2) => { if (t && !off) T.push([t, l, y, k, hot === i ? -2 : -1, y2, 1]); }; x.setLineDash([]); x.strokeStyle = F(k, a); x.lineWidth = w;
    if (q.k === 'l') { const y = yp(q.p); if (y == null || y < 0 || y > H) return; if (q.hi > q.lo) { const y1 = yp(q.hi), y2 = yp(q.lo); x.fillStyle = F(k, .1 * a); x.fillRect(0, y1, W, Math.max(1, y2 - y1)); } if (g < 2) x.setLineDash([6, 4]); seg(0, y, W, y); tag(q.t, 6, y - 12, y + 12); }
    else if (q.k === 'z' || q.k === 'b') { const y1 = yp(q.hi), y2 = yp(q.lo), x1 = q.t1 ? Math.max(-4, xi(at(q.t1))) : -4, x2 = q.k === 'b' && q.t2 ? xi(at(q.t2)) : W + 4; if (y1 == null || y2 == null || y2 < 0 || y1 > H || x2 < 0 || x1 > W) return; const h = Math.max(2, y2 - y1); x.fillStyle = F(k, (q.k === 'b' ? .1 : .09 + g * .035) * a); x.fillRect(x1, y1, x2 - x1, h); x.lineWidth = hot === i ? 2 : 1.2; x.strokeStyle = F(k, .75 * a); x.strokeRect(x1, y1, x2 - x1, h); if (h > 24) tag(q.t, Math.max(6, x1 + 6), y1 + 12, y2 - 12); else tag(q.t, Math.max(6, x1 + 6), y1 - 12, y2 + 12); }
    else if (q.k === 't') {
     const i1 = at(q.a[0]), i2 = at(q.b[0]); if (i1 === i2) return; const Y = j => yp(q.a[1] + (q.b[1] - q.a[1]) * (j - i1) / (i2 - i1)), e = n + 60, m = q.x ? at(q.x) : e, y1 = Y(i1), y2 = Y(m); if (y1 == null || y2 == null) return; seg(xi(i1), y1, xi(m), y2); if (q.x) { x.setLineDash([3, 5]); seg(xi(m), y2, xi(e), Y(e)); x.setLineDash([]); if (!off) T.push([tr('yorildi'), { m: xi(m) }, y2 + (q.s < 0 ? 14 : -14), k, 0]); }
     const p = Math.max(i1, 0), z = Math.min(m, n - 1), lx = Math.max(6, Math.min(W - 130, xi(p + (z - p) * .45))), j = ts.coordinateToLogical(lx), ly = Y(j == null ? p : j); if (ly != null) tag(q.t, lx, ly + (q.s > 0 ? 20 : -20), ly + (q.s > 0 ? -20 : 20));
     (q.tt || []).slice(-6).forEach((t, c, A1) => { const j = at(t), X1 = xi(j), y = Y(j); if (X1 < 4 || X1 > W - 4 || y == null || y < 6 || y > H - 6) return; x.fillStyle = C.bg; x.strokeStyle = F(k, a); x.lineWidth = 1.4; x.beginPath(); x.arc(X1, y, 7, 0, 7); x.fill(); x.stroke(); x.fillStyle = F(k, a); x.font = '700 10px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String((q.tt.length - A1.length) + c + 1), X1, y + .5); x.textAlign = 'left'; O.push([X1 - 8, y, 16, 16]); });
    }
    else if (q.k === 'm') { const X1 = xi(at(q.t1)), y = yp(q.p); if (y == null || X1 < 0 || X1 > W || y < 0 || y > H) return; const d = q.s < 0 ? -1 : 1, y0 = y + d * 6; x.fillStyle = F(k, a); x.beginPath(); x.moveTo(X1, y0); x.lineTo(X1 - 6, y0 + d * 10); x.lineTo(X1 + 6, y0 + d * 10); x.fill(); O.push([X1 - 7, y0 + d * 5, 14, 12]); if (q.t && !off) T.push([q.t, { m: X1 }, y0 + d * 20, k, -1, y0 - d * 20, 1]); }
   });
  }
  /* yorliqlar: bir-birining, narx chizigʻi yorligʻining va burchakdagi yozuvlarning ustiga chiqadigani yozilmaydi (muhimrogʻi qoladi); chiziq yorligʻi ustiga sigʻmasa — ostiga */
  function labels(x, W, H) {
   x.font = '600 11px Inter, system-ui, sans-serif'; x.textBaseline = 'middle'; const put = o.hold().map(r => [r[0], r[1] + r[3] / 2, r[2], r[3]]).concat(O); for (const q of R.lined) { const y = s.priceToCoordinate(q.p); if (y != null && q.t) { const w = x.measureText(q.t).width + 16; put.push([W - w, y, w, 18]); } }
   for (const m of R._m || []) { const b = R.bars[ix(m.time)], y = b && s.priceToCoordinate(m.position === 'belowBar' ? b.low : b.high); if (y != null) put.push([ts.logicalToCoordinate(ix(m.time)) - 20, y + (m.position === 'belowBar' ? 24 : -24), 40, 40]); }
   for (const [t, a, y0, k, , y2, sol] of T.sort((p, q) => p[4] - q[4])) {   // sol — AI chizmasi: rangli yorliq, joy band boʻlsa yonga suriladi (javobdagi yorliq yoʻqolmasin)
    const w = x.measureText(t).width, hh = sol ? 9 : 7, fit = (l, y) => y != null && y >= hh + 1 && y <= H - hh - 1 && l >= 1 && l + w <= W && !put.some(r => l - 3 < r[0] + r[2] && l + w + 3 > r[0] && Math.abs(y - r[1]) < hh + r[3] / 2); let l = typeof a === 'object' ? a.m - w / 2 : a < 0 ? -a - w : a, y = fit(l, y0) ? y0 : fit(l, y2) ? y2 : null;
    if (y == null && sol) for (let j = 1, l0 = l; j < 48 && y == null; j++) { l = l0 + (j % 2 ? 12 : -12) * (j + j % 2); y = fit(l, y0) ? y0 : fit(l, y2) ? y2 : null; } if (y == null) continue; put.push([l, y, w, hh * 2]);
    if (sol) { x.fillStyle = k; x.beginPath(); x.roundRect(l - 5, y - 9, w + 10, 18, 5); x.fill(); x.fillStyle = R.C.bg; } else { x.fillStyle = R.fade(R.C.bg, .8); x.fillRect(l - 3, y - 7, w + 6, 14); x.fillStyle = k; } x.fillText(t, l, y + .5);
   }
  }
  const view = (z, f) => ({ zOrder: () => z, renderer: () => ({ draw: t => frame(t, f) }) }), V = [view('bottom', under), view('normal', labels)];
  s.attachPrimitive({ attached(p) { upd = p.requestUpdate; }, detached() { upd = null; }, updateAllViews() { }, paneViews: () => V });

  // ---------- pastdagi tasmalar: RSI va MACD (alohida chizma, vaqt oʻqi grafikniki bilan bir xil) ----------
  function strips() {
   if (!cv) return; const L = ['rsi', 'macd'].filter(k => X && o.on(k)), H1 = innerWidth < 700 ? 52 : 58; cv.hidden = !L.length; if (!L.length) return; const W = cv.parentNode.clientWidth, h = H1 * L.length, r = devicePixelRatio || 1; if (cv.style.height !== h + 'px') cv.style.height = h + 'px'; if (cv.width !== Math.round(W * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(W * r); cv.height = Math.round(h * r); }
   const x = cv.getContext('2d'), C = R.C, ax = c.priceScale('right').width(), w = W - ax, v = ts.getVisibleLogicalRange(); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, W, h); if (!v) return; const a = Math.max(0, Math.floor(v.from) - 1), b = Math.min(X.n - 1, Math.ceil(v.to) + 1), i = cur == null ? X.n - 1 : Math.max(0, Math.min(X.n - 1, cur)), xi = k => ts.logicalToCoordinate(k);
   x.font = '500 11px Inter, system-ui, sans-serif'; x.textBaseline = 'middle';
   L.forEach((k, q) => {
    const y0 = q * H1, pad = 7, T1 = y0 + pad, B1 = y0 + H1 - pad; x.strokeStyle = C.line; x.lineWidth = 1; x.setLineDash([]); x.beginPath(); x.moveTo(0, y0 + .5); x.lineTo(W, y0 + .5); x.stroke(); x.save(); x.beginPath(); x.rect(0, y0, w, H1); x.clip();
    const path = (d, Y, col, lw) => { x.strokeStyle = col; x.lineWidth = lw; x.setLineDash([]); x.beginPath(); let p = false; for (let j = a; j <= b; j++) if (Number.isFinite(d[j])) { if (p) x.lineTo(xi(j), Y(d[j])); else { x.moveTo(xi(j), Y(d[j])); p = true; } } x.stroke(); }; let ax1 = [], name;
    if (k === 'rsi') { const lo = 15, hi = 85, Y = z => B1 - (Math.max(lo, Math.min(hi, z)) - lo) / (hi - lo) * (B1 - T1); x.fillStyle = R.fade(C.mute, .08); x.fillRect(0, Y(70), w, Y(30) - Y(70)); x.strokeStyle = R.fade(C.mute, .45); x.setLineDash([3, 4]); for (const z of [70, 50, 30]) { x.beginPath(); x.moveTo(0, Y(z)); x.lineTo(w, Y(z)); x.stroke(); } path(X.rsi, Y, C.i1, 1.6); ax1 = [[Y(70), '70'], [Y(30), '30']]; const z = X.rsi[i]; name = 'RSI ' + (Number.isFinite(z) ? z.toFixed(0) : '—'); }
    else { let m = 0; for (let j = a; j <= b; j++) m = Math.max(m, Math.abs(X.macd.h[j]) || 0, Math.abs(X.macd.m[j]) || 0, Math.abs(X.macd.s[j]) || 0); m = m || 1; const Y = z => (T1 + B1) / 2 - z / m * (B1 - T1) / 2, bw = Math.max(1, Math.abs(xi(1) - xi(0)) * .6); for (let j = a; j <= b; j++) { const z = X.macd.h[j]; x.fillStyle = R.fade(z >= 0 ? C.buy : C.sell, Math.abs(z) >= Math.abs(X.macd.h[j - 1] || 0) ? .75 : .38); x.fillRect(xi(j) - bw / 2, Math.min(Y(0), Y(z)), bw, Math.max(1, Math.abs(Y(z) - Y(0)))); } path(X.macd.m, Y, C.i1, 1.4); path(X.macd.s, Y, C.i3, 1.4); ax1 = [[Y(0), '0']]; const z = X.macd.h[i]; name = 'MACD ' + (Number.isFinite(z) ? (z > 0 ? '+' : z < 0 ? '−' : '') + Math.abs(z).toFixed(2) : '—'); }
    if (cur != null) { x.strokeStyle = C.mute; x.lineWidth = 1; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(xi(i), y0); x.lineTo(xi(i), y0 + H1); x.stroke(); }
    const tw = x.measureText(name).width; x.fillStyle = R.fade(C.bg, .82); x.fillRect(4, y0 + 4, tw + 10, 16); x.fillStyle = C.ink2; x.fillText(name, 9, y0 + 12.5); x.restore(); x.fillStyle = C.ink; x.textAlign = 'left'; for (const [y, t] of ax1) x.fillText(t, w + 8, y);
   });
  }
  ts.subscribeVisibleLogicalRangeChange(() => strips()); c.subscribeCrosshairMove(p => { const v = p && p.logical != null && p.point ? p.logical : null; if (v !== cur) { cur = v; strips(); } });
  if (cv) new ResizeObserver(() => strips()).observe(cv.parentNode);
  return { calc, kick, get X() { return X; }, get Q() { return Q; } };
 }
 A.LY = { mk, emas, leg, agg, smc };
})();
