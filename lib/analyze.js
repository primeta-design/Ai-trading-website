'use strict';
/* AI sahifasi va Claude ulagichi uchun toʻliq tahlil: hamma strategiya bitta javobda (RPC «analyze», lib/mcp.js). FAQAT MAʼLUMOT — robot signaliga taʼsir qilmaydi.
   Hisob faqat yopilgan shamlardan: SNR, trend chizigʻi, flat (assets/lines.js); order blok, FVG, likvidlik, BOS/CHoCH (assets/engine.js); Fibonachchi, eski High/Low (assets/levels.js); yaxlit narx; EMA va VWAP (assets/ind.js).
   zones — hamma strategiya bilan tekshirilgan zonalar: ±0.35 ATR(H1) ichida nechta mustaqil strategiya bir joyni koʻrsatyapti (9 tadan). Koʻp mos kelgani eʼtibor joyi, kafolat emas: research/zone va research/lines da mos kelishlar soni aniqlikni oshirmagan. */
const LN = require('../assets/lines.js'), IND = require('../assets/ind.js'), CF = require('./conf'), { kind, NEG } = require('./today'), { scPlan } = require('./site');
const TF = ['M5', 'M15', 'H1', 'H4', 'D1'], SEC = { M1: 60, M5: 300, M15: 900, H1: 3600, H4: 14400, D1: 86400 }, FAM = ['snr', 'hl', 'rnd', 'fib', 'ob', 'ict', 'tl', 'flat', 'ma'];
const r2 = v => (v == null || !isFinite(v) ? null : Math.round(v * 100) / 100), last = a => a[a.length - 1];
/* narx atrofida (±w) qaysi strategiyalar bir joyni koʻrsatyapti. pt: [{f — strategiya, a, b — narx yoki oraliq, n — izoh, w — vazn}] */
const meet = (pt, c, w) => { const f = {}, V = []; for (const q of pt) if (q.b >= c - w && q.a <= c + w) { const m = Math.max(q.a, Math.min(q.b, c)); if (!f[q.f] || q.w > f[q.f].w) f[q.f] = { n: q.n, w: q.w, m }; V.push(m); } return { c, f, n: Object.keys(f).length, w: Object.values(f).reduce((s, x) => s + Math.min(3, x.w), 0) }; };
const names = f => Object.fromEntries(FAM.filter(k => f[k]).map(k => [k, f[k].n]));
/* topilgan joyning chegaralari: strategiyalar koʻrsatgan narxlar, eng kami 0.24 ATR(H1) kenglikda */
const span = (z, A) => { const w = .35 * A, v = Object.values(z.f).map(x => x.m), lo = Math.max(z.c - w, Math.min(...v)), hi = Math.min(z.c + w, Math.max(...v)), e = Math.max(0, .12 * A - (hi - lo) / 2); return { hi: r2(hi + e), lo: r2(lo - e) }; };

/* B: {M5, M15, H1, H4, D1} — yopilgan shamlar; px — hozirgi narx. Sof funksiya (testlanadi). pts — hamma strategiyaning xom nuqtalari (check uchun, brauzerga yuborilmaydi) */
function facts(B, px, G, news = null) {
  const { SMC, LV } = G, A = last(LN.atrA(B.H1)), pips = p => Math.round(Math.abs(p - px) * 10), side = p => (p >= px ? 1 : -1), o = { p: r2(px), atr: r2(A) };
  /* SNR: katta taymfreymdagi va koʻproq tegilgani kuchliroq; bir joydagilari birlashtiriladi */
  const W = { D1: 3, H4: 2, H1: 1.5, M15: 1 }, S = [], raw = []; for (const k of ['D1', 'H4', 'H1', 'M15']) for (const z of LN.snr(B[k], { min: k === 'M15' ? 4 : 3 })) if (!z.x || z.f) raw.push({ k, z, w: W[k] * Math.min(z.n, 8) });
  for (const { k, z, w } of raw.sort((a, b) => b.w - a.w)) { const q = S.find(s => Math.abs(s.p - z.p) < .4 * A); if (q) { if (!q.tf.some(x => x[0] === k)) { q.tf.push([k, z.n]); q.w += w / 2; } } else S.push({ p: r2(z.p), hi: r2(z.hi), lo: r2(z.lo), tf: [[k, z.n]], n: z.n, w, f: z.f, t: B[k][z.i].t }); }
  const near = (a, s, n, far) => a.filter(x => side(x.p) === s && Math.abs(x.p - px) <= far * A).sort((x, y) => (x.p - y.p) * s).slice(0, n);
  o.snr = [...near(S, 1, 5, 16), ...near(S, -1, 5, 16)].map(x => ({ ...x, w: Math.round(x.w * 10) / 10, g: x.w >= 12 ? 3 : x.w >= 6 ? 2 : 1, d: pips(x.p) }));
  /* trend chiziqlari */
  o.tl = []; for (const k of ['M15', 'H1', 'H4', 'D1']) for (const s of [1, -1]) { const t = LN.trend(B[k], s), b = B[k]; if (!t) continue; const at = i => r2(t.p + t.k * (i - t.i)), e = last(t.t), n = b.length - 1; o.tl.push({ tf: k, s, n: t.n, now: r2(t.now), up: t.k >= 0 ? 1 : 0, a: [b[t.i].t, at(t.i)], b: [b[e].t, at(e)], e: [b[n].t, at(n)], tt: t.t.map(i => b[i].t), x: t.x >= 0 ? b[t.x].t : null, r: t.r >= 0 ? b[t.r].t : null, d: pips(t.now) }); }
  /* oxirgi sutka: 24 ta yopilgan H1 sham va hozirgi soat — boshidagi narx, eng yuqori va past, umumiy yurish; up, dn — eng katta koʻtarilish va tushish boʻlgan soat («nega tushdi?») */
  { const L = B.H1.slice(-24), z = last(L), H = [...L.map(b => ({ t: b.t, a: b.o, b: b.c })), { t: z.t + 3600, a: z.c, b: px }], big = s => { const g = H.reduce((x, y) => ((y.b - y.a) * s > (x.b - x.a) * s ? y : x)); return { t: g.t, a: r2(g.a), b: r2(g.b), d: Math.round((g.b - g.a) * 10) }; }; o.mv = { t: L[0].t, a: r2(L[0].o), hi: r2(Math.max(px, ...L.map(b => b.h))), lo: r2(Math.min(px, ...L.map(b => b.l))), d: Math.round((px - L[0].o) * 10), up: big(1), dn: big(-1) }; }
  /* flat */
  o.flat = []; for (const k of ['M5', 'M15', 'H1', 'H4']) { const f = LN.flat(B[k]), b = B[k]; if (f) o.flat.push({ tf: k, hi: r2(f.hi), lo: r2(f.lo), t1: b[f.i].t, t2: b[f.j].t, n: f.j - f.i + 1, s: f.d, b: f.b >= 0 ? b[f.b].t : null, r: f.r >= 0 ? b[f.r].t : null, g: f.g, k: f.d && (f.d > 0 ? last(b).c < f.hi - .2 * (f.hi - f.lo) : last(b).c > f.lo + .2 * (f.hi - f.lo)) ? 1 : 0, ago: b.length - 1 - f.j }); }   // k — yorilgandan keyin narx yana ichiga qaytgan
  /* tuzilma, order blok, FVG, likvidlik, sweep */
  o.str = {}; o.ob = []; o.fvg = []; o.liq = []; o.swp = [];
  for (const k of ['M15', 'H1', 'H4']) {
    const b = B[k], n = b.length, a = SMC.atrA(b), L = k === 'H4' ? 2 : 3, P = SMC.pivots(b, L), Q = SMC.structure(b, P, L), e = last(Q.ev); o.str[k] = { s: Q.tr, ...(e ? { n: e.type, d: e.dir, p: r2(e.lvl), t: b[e.i].t } : {}) };
    const c = { 1: 0, '-1': 0 }; for (const v of Q.ev.slice(-14).reverse()) { if (c[v.dir] > 1) continue; const z = SMC.obFor(b, v); if (o.ob.some(q => q.tf === k && q.t === b[z.i].t) || SMC.zoneState(b, z, v.i + 1).broken >= 0) continue; c[v.dir]++; o.ob.push({ tf: k, s: v.dir, hi: r2(z.top), lo: r2(z.bottom), t: b[z.i].t, p: r2((z.top + z.bottom) / 2) }); }
    for (const z of SMC.fvgs(b, a).filter(z => z.filled < 0).slice(-3)) o.fvg.push({ tf: k, s: z.dir, hi: r2(z.top), lo: r2(z.bottom), t: b[z.i].t, p: r2((z.top + z.bottom) / 2) });
    if (k !== 'H4') { for (const z of SMC.eqLiq(b, P, a)) if (!z.swept) o.liq.push({ tf: k, n: z.kind, p: r2(z.price), t: b[z.i].t }); for (const s of [1, -1]) { const w = SMC.findSweep(b, P, s, n - 1, 40); if (w) o.swp.push({ tf: k, s, p: r2(w.lvl), t: b[w.k].t }); } }
  }
  /* Fibonachchi va eski High / Low */
  const map = LV.build(B.M15, B.H1, B.H4), M = map ? map.levels : []; o.fib = M.filter(x => (x.k === 'fibret' || x.k === 'fibext') && x.da <= 8).map(x => ({ p: r2(x.p), n: (v => (v % 1 ? String(v) : v.toFixed(1)))(+(+x.r).toFixed(3)), tf: x.tf, u: x.u ? 1 : 0 }));
  /* golden zone: eng oxirgi (bekor boʻlmagan) H1 va H4 harakatining 0.618–0.786 qaytish oraligʻi; s — harakat tomoni, a → b — harakat boshi va oxiri, in — narx zonada, u — hali tegilmagan */
  o.gz = []; for (const k of ['H1', 'H4']) { const L = M.filter(x => x.k === 'fibret' && x.tf === k && x.leg).sort((a, b) => b.src.split('|')[2] - a.src.split('|')[2])[0]; if (!L) continue; const { p0, p1, dir } = L.leg, f = r => p0 + (1 - r) * (p1 - p0), lo = Math.min(f(.618), f(.786)), hi = Math.max(f(.618), f(.786)), q = M.find(x => x.src === L.src && +(+x.r).toFixed(3) === .618); if (Math.min(Math.abs(lo - px), Math.abs(hi - px)) < 20 * A) o.gz.push({ tf: k, s: dir, lo: r2(lo), hi: r2(hi), a: r2(p0), b: r2(p1), in: px >= lo && px <= hi ? 1 : 0, u: q && q.u ? 1 : 0, d: px > hi ? pips(hi) : px < lo ? pips(lo) : 0 }); }
  o.hl = []; for (const x of M.filter(x => x.k === 'ref' || (x.k === 'swing' && x.u)).sort((a, b) => (b.k === 'ref') - (a.k === 'ref') || a.da - b.da)) if (!o.hl.some(y => Math.abs(y.p - x.p) < .1 * A)) o.hl.push({ p: r2(x.p), n: x.k === 'ref' ? x.r : `${x.s === 'H' ? 'High' : 'Low'} ${x.tf}`, u: x.u ? 1 : 0 });
  o.rnd = []; for (let v = Math.ceil((px - 8 * A) / 50) * 50; v <= px + 8 * A; v += 50) o.rnd.push({ p: v, b: v % 100 === 0 ? 1 : 0 });
  /* oʻrtacha narxlar */
  o.ma = []; for (const [k, ps] of [['H1', [50, 200]], ['H4', [50, 200]], ['D1', [50, 200]]]) { const X = IND.calc(B[k]); for (const p of ps) if (X.n > p * 1.15) o.ma.push({ n: `EMA ${p}`, tf: k, p: r2(X.e(p)[X.n - 1]) }); } { const X = IND.calc(B.M15); o.ma.push({ n: 'VWAP', tf: 'M15', p: r2(X.vwap[X.n - 1]) }); }
  /* hamma strategiya bilan tekshirilgan zonalar */
  const pt = []; const add = (f, p, n, w = 1) => { if (Number.isFinite(p)) pt.push({ f, a: p, b: p, n, w }); }, box = (f, lo, hi, n, w = 1) => pt.push({ f, a: lo, b: hi, n, w });
  for (const x of S) add('snr', x.p, x.tf.map(([k, n]) => `${k} ×${n}`).join(', '), x.w); for (const x of o.hl) add('hl', x.p, x.n, x.u ? 2 : 1); for (const x of o.rnd) add('rnd', x.p, x.p.toLocaleString('en-US'), x.b ? 2 : 1); for (const x of o.fib) add('fib', x.p, `${x.n} ${x.tf}`, x.tf === 'H4' ? 2 : 1);
  for (const x of o.ob) box('ob', x.lo, x.hi, `OB ${x.tf} ${x.s > 0 ? '▲' : '▼'}`, x.tf === 'M15' ? 1 : 2); for (const x of o.fvg) box('ict', x.lo, x.hi, `FVG ${x.tf} ${x.s > 0 ? '▲' : '▼'}`, x.tf === 'M15' ? 1 : 2); for (const x of o.liq) add('ict', x.p, `${x.n} ${x.tf}`, 2);
  for (const x of o.tl) if (!x.x && x.n >= 2) add('tl', x.now, `${x.tf} ×${x.n}`, x.n); for (const x of o.flat) if (x.ago < 30) { add('flat', x.hi, `${x.tf} High`); add('flat', x.lo, `${x.tf} Low`); } for (const x of o.ma) add('ma', x.p, `${x.n} ${x.tf}`);
  const w = .35 * A, at = c => meet(pt, c, w);
  const Z = []; for (const z of [...new Set(pt.flatMap(q => (q.a === q.b ? [q.a] : [q.a, (q.a + q.b) / 2, q.b])))].map(at).filter(z => z.n >= 3 && Math.abs(z.c - px) <= 9 * A && Math.abs(z.c - px) >= .25 * A).sort((a, b) => b.n - a.n || b.w - a.w)) if (!Z.some(q => Math.abs(q.c - z.c) < 1.1 * A)) Z.push(z);
  const top = s => Z.filter(z => side(z.c) === s).slice(0, 3); o.zones = [...top(1), ...top(-1)].map(z => ({ p: r2(z.c), ...span(z, A), s: side(z.c), n: z.n, f: names(z.f), d: pips(z.c) })).sort((a, b) => b.p - a.p);
  try { o.cf = CF.check({ B, px, A, G, news, near: p => { const z = at(p); return z.n ? { n: z.n, ...span(z, A) } : { n: 0 }; } }); } catch (e) { o.cf = null; }   // skalping tasdiqlari; hisoblanmasa, tahlilning qolgani baribir ishlaydi
  o.ob = o.ob.filter(x => Math.abs(x.p - px) < 14 * A).map(x => ({ ...x, d: pips(x.p) })); o.fvg = o.fvg.filter(x => Math.abs(x.p - px) < 14 * A).map(x => ({ ...x, d: pips(x.p) })); o.hl = o.hl.filter(x => Math.abs(x.p - px) < 14 * A).map(x => ({ ...x, d: pips(x.p) })).sort((a, b) => b.p - a.p); o.fib = o.fib.filter(x => Math.abs(x.p - px) < 5 * A).map(x => ({ ...x, d: pips(x.p) })); o.pts = pt; return o;
}

function make({ G, scan, price, keys = async () => null, news = null, log = console.log }) {
  let C = null, P0 = [], job = null;
  async function build() {
    const R = await Promise.all(TF.map(scan.bars)), B = Object.fromEntries(TF.map((k, i) => [k, R[i]])), [v, k] = await Promise.all([scan.get('d'), keys().catch(() => null)]), P = price(), shut = !!(k && k.stop && k.stop.k === 'closed'), fresh = !!P && P.p > 0 && Date.now() - P.at < 12e4 && !shut, px = fresh ? P.p : last(B.M5).c, nr = news && news.risk ? news.risk('XAUUSD') : null, { pts, ...o } = facts(B, px, G, nr);
    o.at = Date.now(); o.live = fresh ? 1 : 0; o.t = last(B.M5).t + 300; o.tr = Object.fromEntries(Object.entries(v.tf).map(([q, x]) => [q, x ? x.t : 0])); o.vt = Object.fromEntries(Object.entries(v.tf).map(([q, x]) => [q, x && x.v ? [x.v.filter(y => y > 0).length, x.v.filter(y => y < 0).length] : null])); o.sig = (v.sig || []).map(x => ({ n: x.n, d: x.d, st: x.st }));
    if (k && k.lv) o.rz = [...k.lv.u.slice(0, 1).map(x => [x, 1]), ...k.lv.d.slice(0, 1).map(x => [x, -1])].map(([x, s]) => ({ s, L: x.L, px: x.px, sl: x.sl, tp: x.tp, sc: (y => ({ sl: y.sl, tp: y.tp }))(scPlan(x.px, s)), n: x.z ? x.z.n : null, d: Math.round(Math.abs(x.L - px) * 10), k: names(meet(pts, x.L, .35 * o.atr).f) })); o.stop = k && k.stop ? k.stop.k : ''; o.news = nr ? { t: nr.t, n: `${nr.cur} ${nr.title}` } : null;
    for (const g of [o.mv.up, o.mv.dn]) { const L = news && news.around ? news.around(g.t * 1e3) : null; g.ev = L && L.filter(e => kind(e.title)).map(e => ({ t: e.t, title: e.title, hi: e.imp === 'high' ? 1 : 0, fc: e.fc, ac: e.ac, k: kind(e.title), neg: NEG.test(e.title) ? 1 : 0 })); }   // shu soatdagi dollar yangiliklari; null — taqvim u kunni qamramaydi
    P0 = pts; return o;
  }
  async function get() { if (C && Date.now() - C.at < 15e3) return C; if (!job) job = build().then(v => (C = v)).catch(e => { log('tahlil: ' + ((e && e.message) || e)); if (C) return C; throw e; }).finally(() => { job = null; }); return job; }
  /* istalgan narxni hamma strategiya bilan tekshirish («3,700 kuchlimi?»): ±0.35 ATR(H1) */
  async function check(p) { const f = await get(), w = .35 * f.atr, z = meet(P0, p, w); return { p: r2(p), hi: r2(p + w), lo: r2(p - w), s: p >= f.p ? 1 : -1, n: z.n, f: names(z.f), d: Math.round(Math.abs(p - f.p) * 10) }; }
  return { get, check };
}
module.exports = { make, facts, meet, span, names, FAM, SEC };
