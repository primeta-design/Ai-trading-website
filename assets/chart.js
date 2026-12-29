/* Grafik (Lightweight Charts 4.2) — Trade sahifasidagi jonli grafik va Signal sahifasidagi «narx yoʻli» uchun bir xil:
   shamlar, narx chiziqlari (kirish, SL, qulf, nishon), savdo qutisi (kirish–SL qizil, kirish–nishon yashil) va belgilar. Vaqt — qurilmaniki.
   Oʻng ustun (narxlar) barmoq yoki sichqoncha bilan tortilsa, grafik tepaga-pastga kattalashadi va kichrayadi. */
(() => {
 'use strict';
 const A = window.APP, { T, f2, hm, dhm } = A, probe = document.createElement('i'), ALL = new Set(); probe.hidden = true; document.body.append(probe);
 const col = v => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; }, fade = (c, a) => { const m = String(c).match(/[\d.]+/g); return m && m.length >= 3 ? `rgba(${m[0]},${m[1]},${m[2]},${a})` : c; };
 const cols = () => ({ bg: col('--bg'), ink: col('--mute'), line: col('--line'), grid: fade(col('--line'), .5), buy: col('--buy'), sell: col('--sell'), cob: col('--link'), mute: col('--mute'), ink2: col('--ink'), i1: col('--i1'), i3: col('--i3'), i4: col('--i4') });
 const tick = (t, k) => (k < 3 ? I18N.day(t * 1e3) : hm(t * 1e3));   // 0 yil, 1 oy, 2 kun — sana; qolgani soat
 const look = C => ({ layout: { background: { type: 'solid', color: C.bg }, textColor: C.ink, fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12, attributionLogo: false }, grid: { vertLines: { color: C.grid }, horzLines: { color: C.grid } }, rightPriceScale: { borderColor: C.line, minimumWidth: 68, entireTextOnly: true }, timeScale: { borderColor: C.line } });
 const bars = C => ({ upColor: C.buy, downColor: C.sell, wickUpColor: C.buy, wickDownColor: C.sell });

 function mk(el, o = {}) {
  let C = cols(), L = [], LD = [], rng = null, box = null, B = [], upd = null, man = null;
  const c = LightweightCharts.createChart(el, { ...look(C), autoSize: true, timeScale: { borderColor: C.line, timeVisible: true, secondsVisible: false, rightOffset: o.right == null ? 8 : o.right, tickMarkFormatter: tick }, localization: { timeFormatter: t => dhm(t * 1e3), priceFormatter: f2 }, crosshair: { mode: 0 }, handleScroll: { vertTouchDrag: false }, handleScale: { mouseWheel: o.wheel !== false } });
  const s = c.addCandlestickSeries({ ...bars(C), borderVisible: false, priceFormat: { type: 'price', precision: 2, minMove: .01 }, priceLineVisible: !o.still, lastValueVisible: !o.still,
   autoscaleInfoProvider: f => { if (man) return { priceRange: { minValue: man[0], maxValue: man[1] } }; const r = f(); if (r && r.priceRange && rng) { r.priceRange.minValue = Math.min(r.priceRange.minValue, rng[0]); r.priceRange.maxValue = Math.max(r.priceRange.maxValue, rng[1]); } return r; } });
  /* savdo qutisi: kirish vaqtidan (yoki oxirgi shamdan) chiqishgacha / oʻng chetgacha */
  const draw = target => { moved(); if (!box || !B.length) return; target.useMediaCoordinateSpace(({ context: x, mediaSize: z }) => {
   const X = t => { const k = c.timeScale().timeToCoordinate(t); return k == null ? null : k; }, Y = v => (v == null ? null : s.priceToCoordinate(v)), a = box.t != null ? X(box.t) : X(B[B.length - 1].time), b = box.x != null ? X(box.x) : z.width, e = Y(box.e), sl = Y(box.sl), tp = Y(box.tp); if (a == null || e == null) return; const w = Math.max(3, (b == null ? z.width : b) - a);
   for (const [y, k] of [[sl, C.sell], [tp, C.buy]]) if (y != null) { x.fillStyle = fade(k, box.dim ? .07 : .14); x.fillRect(a, Math.min(e, y), w, Math.abs(y - e)); } }); };
  s.attachPrimitive({ attached(p) { upd = p.requestUpdate; }, detached() { upd = null; }, updateAllViews() { }, paneViews: (v => () => v)([{ zOrder: () => 'bottom', renderer: () => ({ draw }) }]) });
  if (o.count && window.CD) { CD.colors(C.buy, C.sell); CD.attach(s, () => { const b = B[B.length - 1], sec = o.count(); return b && sec ? { t: b.time, o: b.open, c: b.close, sec, grace: 90 } : null; }); }
  /* Narx shkalasi qoʻlda. Ustun yuqoriga tortilsa — kattalashadi, pastga — kichrayadi; ekrandagi oxirgi sham oʻz balandligida qoladi, shuning uchun narx koʻzdan qochmaydi.
     Keyin grafikni yuqoriga-pastga ham surish mumkin. «Avto» tugmasi, ustunni ikki marta bosish yoki boshqa taymfreym — yana oʻzi moslashadi.
     Kutubxonaning oʻz tortishi ishlatilmaydi: u barmoqni sahifa aylantirishga berib yuboradi (vertTouchDrag: false) va oʻrtadan kattalashtirib, shamlarni ekrandan chiqarib yuboradi. */
  const ps = c.priceScale('right'), ts = c.timeScale(), root = c.chartElement(), au = document.createElement('button'); let hand = false, D = null, P = null, free = false, tap = 0, top = null;
  const high = () => el.clientHeight - ts.height(), show = v => { hand = v; au.hidden = !v; if (v) au.textContent = T('Avto'); }, wide = r => { if (!man) ps.applyOptions({ autoScale: true }); man = r; s.applyOptions({}); };   // wide — aynan shu narx oraligʻi koʻrsatiladi
  const span = () => { const h = high(), m = ps.options().scaleMargins, a = s.coordinateToPrice(h - 1 - m.bottom * h), b = s.coordinateToPrice(m.top * h); return a != null && b > a ? [a, b] : null; };
  const lock = () => requestAnimationFrame(() => requestAnimationFrame(() => { if (man && !D) { man = null; ps.applyOptions({ autoScale: false }); } }));   // chizilgach, oraliq qotadi — surishni kutubxona oʻzi bajaradi
  const auto = () => { D = man = null; show(false); ps.applyOptions({ autoScale: true }); s.applyOptions({}); };
  const grab = y => { const r = span(), h = high(), v = ts.getVisibleLogicalRange(), b = v && B[Math.max(0, Math.min(B.length - 1, Math.floor(v.to)))], k = b ? s.priceToCoordinate(b.close) : null, Z = B.slice(-30); if (r) D = { y, h, r, p: k > 0 && k < h ? b.close : s.coordinateToPrice(h / 2), n: Math.max(.5, Z.reduce((q, x) => q + x.high - x.low, 0) / Z.length * 2) }; return !!D; };
  const pull = y => { const [a, b] = D.r, k = Math.max(Math.min(1, D.n / (b - a)), Math.min(Math.max(1, D.p * .35 / (b - a)), 2 ** ((y - D.y) / (D.h * .22)))); if (!hand) show(true); wide([D.p - (D.p - a) * k, D.p + (b - D.p) * k]); };   // balandlikning 22% iga tortish — ikki barobar; chegara: ikkita sham balandligi … narxning 35% i
  const drop = () => { P = null; if (D) { D = null; lock(); } }, axis = q => { const z = root.getBoundingClientRect(), y = q.clientY - z.top; return B.length > 0 && q.clientX - z.left > z.width - ps.width() - 6 && y > 0 && y < high(); };
  /* jonli narx qoʻlda qoʻyilgan oynadan chiqib ketsa, oyna uning ortidan suriladi (faqat hozirgi vaqtga qarab turganda) */
  const follow = (q, p) => { const h = high(), a = s.priceToCoordinate(q), y = s.priceToCoordinate(p), r = a > 12 && a < h - 12 && (y < 12 || y > h - 12) && ts.scrollPosition() > -3 ? span() : null; if (r) { const d = p - s.coordinateToPrice(h * (y < 12 ? .25 : .75)); wide([r[0] + d, r[1] + d]); lock(); } };
  const moved = () => { const p = s.coordinateToPrice(0); if (p !== top) { top = p; if (o.moved) setTimeout(o.moved); } };
  au.type = 'button'; au.className = 'yau'; au.hidden = true; au.addEventListener('click', auto); root.append(au);
  /* telefon: butun ekranda darhol, oddiy sahifada esa barmoq biroz (0.1 s) turib yurganda — tez siltash avvalgidek sahifani aylantiradi */
  root.addEventListener('touchstart', e => { if (e.touches.length > 1) return drop(); const q = e.touches[0]; if (e.target === au || !axis(q)) return; e.stopPropagation(); P = { y: q.clientY, t: e.timeStamp }; }, { capture: true, passive: true });
  root.addEventListener('touchmove', e => { if (!P) return; e.stopPropagation(); const y = e.touches[0].clientY; if (!D) { if (Math.abs(y - P.y) < 5) return; if (!free && e.timeStamp - P.t < 100 || !grab(y)) { P = null; return; } } if (e.cancelable) e.preventDefault(); pull(y); }, { capture: true, passive: false });
  root.addEventListener('touchend', e => { if (!P) return; e.stopPropagation(); if (!D) { if (e.cancelable) e.preventDefault(); if (e.timeStamp - tap < 350) auto(); tap = e.timeStamp; } drop(); }, { capture: true, passive: false }); root.addEventListener('touchcancel', drop, true);
  root.addEventListener('mousedown', e => { if (e.button || e.target === au || !axis(e)) return; e.stopPropagation(); e.preventDefault(); const y = e.clientY, mv = v => { v.stopPropagation(); if (D || Math.abs(v.clientY - y) > 2 && grab(y)) pull(v.clientY); }; addEventListener('mousemove', mv, true); addEventListener('mouseup', () => { removeEventListener('mousemove', mv, true); drop(); }, { capture: true, once: true }); }, true);
  root.addEventListener('dblclick', e => { if (axis(e)) { e.stopPropagation(); auto(); } }, true);
  const lines = l => { LD = l; for (const p of L) s.removePriceLine(p); L = l.map(x => s.createPriceLine({ price: x.p, color: x.o ? fade(C[x.c], x.o) : C[x.c], lineWidth: x.w || 1, lineStyle: x.d ? 2 : 0, lineVisible: x.v !== 0, axisLabelVisible: x.a !== false, title: x.t || '' })); };
  const R = {
   chart: c, series: s, fade, get bars() { return B; }, get C() { return C; }, get lined() { return LD; },
   set(d, n) { const first = !B.length; B = d; s.setData(d); if (n && hand) auto(); if (n && (first || n > 0)) c.timeScale().setVisibleLogicalRange({ from: Math.max(0, d.length - n), to: d.length + (o.right == null ? 8 : o.right) }); },
   /* jonli narx → oxirgi sham (yangi oraliq boshlangan boʻlsa — yangi sham) */
   tick(p, t, sec) { const b = B[B.length - 1]; if (!b) return; if (hand && !D && !man) follow(b.close, p); const k = Math.floor(t / 1e3 / sec) * sec; if (k > b.time) { if (k - b.time > sec * 3) return; const n = { time: k, open: b.close, high: Math.max(b.close, p), low: Math.min(b.close, p), close: p }; B.push(n); s.update(n); } else { b.close = p; b.high = Math.max(b.high, p); b.low = Math.min(b.low, p); s.update(b); } },
   lines, marks(m) { s.setMarkers(m.map(x => ({ ...x, color: C[x.color] || x.color }))); R._m = m; }, box(b) { box = b; if (upd) upd(); }, range(r) { if (String(r) === String(rng)) return; rng = r; if (!hand) ps.applyOptions({ autoScale: true }); s.applyOptions({}); },
   auto() { if (hand) auto(); }, free(v) { free = v; c.applyOptions({ handleScroll: { vertTouchDrag: v } }); }, get hand() { return hand; },   // free — butun ekran: barmoq hamma tomonga grafikni suradi
   y: p => s.priceToCoordinate(p), fit() { c.timeScale().fitContent(); }, theme() { C = cols(); c.applyOptions(look(C)); s.applyOptions(bars(C)); lines(LD); if (R._m) R.marks(R._m); if (o.count && window.CD) CD.colors(C.buy, C.sell); }, rm() { ALL.delete(R); c.remove(); }
  };
  ALL.add(R); return R;
 }
 /* jamlanma natija (backtest): nol chizigʻidan yuqorisi yashil, pasti qizil. d — [[vaqt (s), pips], …] */
 function line(el) {
  let C = cols(); const c = LightweightCharts.createChart(el, { ...look(C), autoSize: true, timeScale: { borderColor: C.line, timeVisible: false, rightOffset: 1, tickMarkFormatter: (t, k) => (k > 1 ? I18N.day(t * 1e3) : I18N.day(t * 1e3).replace(/^\d+[- ]/, '') + ' ' + String(new Date(t * 1e3).getFullYear()).slice(2)) }, localization: { timeFormatter: t => I18N.day(t * 1e3) + ' ' + new Date(t * 1e3).getFullYear(), priceFormatter: v => (Math.abs(v) < .05 ? '0' : A.pip(v)) }, handleScroll: false, handleScale: false, crosshair: { mode: 1 } });
  const paint = () => ({ topLineColor: C.buy, bottomLineColor: C.sell, topFillColor1: fade(C.buy, .28), topFillColor2: fade(C.buy, .02), bottomFillColor1: fade(C.sell, .02), bottomFillColor2: fade(C.sell, .28) });
  c.priceScale('right').applyOptions({ scaleMargins: { top: .12, bottom: .1 } }); const s = c.addBaselineSeries({ baseValue: { type: 'price', price: 0 }, lineWidth: 2, priceLineVisible: false, ...paint() });
  const R = { el, set(d) { const o = []; for (const [t, v] of d) if (o.length && t <= o[o.length - 1].time) o[o.length - 1].value = v; else o.push({ time: t, value: v }); s.setData(o); c.timeScale().fitContent(); }, theme() { C = cols(); c.applyOptions(look(C)); s.applyOptions(paint()); }, rm() { ALL.delete(R); c.remove(); } }; ALL.add(R); return R;
 }
 matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { for (const r of ALL) r.theme(); });
 A.CH = { mk, line };
})();
