/* v50: «Top-down va sabablar» paneli — D1/H4/H1 hamfikrligi va «3 sabab» sanogʻi.
   Tadqiqot: research/playbook (6.9 yillik oltin M15, spred $0.40, tasodifiy nazorat bilan). Panel MAʼLUMOT uchun:
   ballga qoʻshilmaydi va robotning qaroriga taʼsir qilmaydi. Toza funksiyalar — testlar uchun window.TOPD. */
(function (G) {
 'use strict';
 const SEC = { D1: 86400, H4: 14400, H1: 3600 };
 const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
 const f = (s, ...v) => s.replace(/\{(\d+)\}/g, (m, i) => (v[+i] == null ? '' : v[+i]));
 const sg = (v, d = 2) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d);
 const pc = v => (v * 100).toFixed(1) + '%';

 /* EMA — tadqiqotdagi bilan bir xil: birinchi yopilishdan boshlanadi, k = 2/(p+1). */
 function ema(v, p) { const o = new Array(v.length), k = 2 / (p + 1); let e = v.length ? v[0] : 0; for (let i = 0; i < v.length; i++) { e = i ? v[i] * k + e * (1 - k) : v[0]; o[i] = e; } return o; }
 /* Bitta taymfreym tendensiyasi: faqat TUGAGAN shamlar (shakllanayotgan sham tashlanadi), EMA20 va EMA50 yopilishlarda.
    +1 yuqoriga, −1 pastga, 0 — maʼlumot kam (<61 sham) yoki teng. bars: [{t (soniya, boshlanish), c}]. */
 function trend(bars, sec, nowSec) {
  if (!bars || !bars.length || !(sec > 0)) return 0;
  let n = bars.length; while (n > 0 && bars[n - 1].t + sec > nowSec) n--;
  if (n < 61) return 0;
  const c = new Array(n); for (let i = 0; i < n; i++) c[i] = bars[i].c;
  const d = ema(c, 20)[n - 1] - ema(c, 50)[n - 1];
  return d > 0 ? 1 : d < 0 ? -1 : 0;
 }
 /* B: { D1:{bars}, H4:{bars}, H1:{bars} } (app.js BARS yoki CACHE). Natija: { d1, h4, h1 } ∈ {+1, −1, 0}. */
 function build(B, nowSec) {
  const g = k => (B && B[k] && B[k].bars) || null;
  return { d1: trend(g('D1'), SEC.D1, nowSec), h4: trend(g('H4'), SEC.H4, nowSec), h1: trend(g('H1'), SEC.H1, nowSec) };
 }
 const sgn = dir => (dir === 'buy' ? 1 : dir === 'sell' ? -1 : 0);
 /* Setap yoʻnalishi bilan mos kelgan taymfreymlar soni (0..3). */
 function align(td, dir) { const s = sgn(dir); if (!td || !s) return 0; return (td.d1 === s) + (td.h4 === s) + (td.h1 === s); }
 /* Kill zone — tadqiqotdagi taʼrif: Nyu-York vaqti bilan London 02:00–05:00 va Nyu-York 07:00–10:00. nyMin — kun boshidan daqiqa. */
 const kz = nyMin => (nyMin >= 120 && nyMin < 300) || (nyMin >= 420 && nyMin < 600);
 /* Beshta sabab (tadqiqotdagi tartibda). o: { dir, td, nyMin, lvl, ote, swp } — oxirgi uchtasi mantiqiy qiymat yoki null (nomaʼlum). */
 function reasons(o) {
  const a = align(o.td, o.dir), full = !!(o.td && o.td.d1 && o.td.h4 && o.td.h1);   // bitta taymfreym maʼlumoti yetmasa — sabab «nomaʼlum», sanoqqa kirmaydi
  const items = [
   { k: 'htf', ok: full ? a === 3 : null },
   { k: 'kz', ok: o.nyMin == null ? null : kz(o.nyMin) },
   { k: 'lvl', ok: o.lvl == null ? null : !!o.lvl },
   { k: 'ote', ok: o.ote == null ? null : !!o.ote },
   { k: 'swp', ok: o.swp == null ? null : !!o.swp }
  ];
  const n = items.filter(x => x.ok === true).length, known = items.filter(x => x.ok !== null).length;
  return { items, n, known, a };
 }
 const NAMES = { htf: 'Top-down hamfikr', kz: 'Kill zone', lvl: 'Muhim daraja', ote: 'OTE zona', swp: 'Likvidlik olindi' };
 const ARR = v => (v > 0 ? '▲' : v < 0 ? '▼' : '–');
 const CLS = v => (v > 0 ? 'up' : v < 0 ? 'dn' : 'nt');

 /* Panel HTML. o: { dir, td, nyMin, lvl, ote, swp, gold (tarixiy raqamlar faqat XAUUSD uchun), info (qoida oʻrniga izoh) }. P — window.PLAYBOOK. */
 function html(o, P) {
  const td = o.td || {}, have = td.d1 || td.h4 || td.h1;
  if (!have) return '';
  const r = reasons(o), s = sgn(o.dir);
  const chips = [['D1', td.d1], ['H4', td.h4], ['H1', td.h1]].map(([n, v]) => `<span class="tda ${CLS(v)}"><b translate="no">${n}</b> <i aria-hidden="true">${ARR(v)}</i><span class="sr">${esc(v > 0 ? 'yuqoriga' : v < 0 ? 'pastga' : 'aniq emas')}</span></span>`).join('');
  let h = `<div class="tdp" role="group" aria-label="${esc('Top-down va sabablar')}"><div class="tdh"><b>${esc('Top-down')}</b>${chips}`;
  if (s) h += `<span class="tdn ${r.a === 3 ? 'ok' : r.a === 0 ? 'bad' : ''}">${esc(f('hamfikr {0}/3', r.a))}</span>`;
  h += '</div>';
  if (s) {
   h += `<ul class="tds">${r.items.map(x => `<li class="${x.ok === true ? 'ok' : x.ok === false ? 'no' : 'na'}"><span aria-hidden="true">${x.ok === true ? '✓' : x.ok === false ? '✗' : '–'}</span> ${esc(NAMES[x.k])}</li>`).join('')}</ul>`;
   if (o.info) h += `<p class="mute tdt">${esc(o.info)}</p>`;   // v70: yangi signal bu belgilarga bogʻliq emas — «3 sabab» qoidasi va uning tarixi koʻrsatilmaydi
   else {
   h += `<p class="tdt"><b>${esc(f('{0}/{1} sabab', r.n, r.known))}</b> · ${esc(r.n >= 3 ? 'qoida «3 sabab» bajarilgan' : 'qoida «3 sabab» hali bajarilmagan')}</p>`;
   if (o.gold && P && P.k) {
    const K = P.k, a = K.ge3, b = K.lt3;
    h += `<p class="mute tdt">${esc(f('Tarixda (oltin, M15, {0} yil, spred ${1}): 3+ sabab — TP 1.5R ga urish {2}, har savdoga {3}R; 0–2 sabab — {4}, {5}R. Har bir sabab ≈{6}R qoʻshadi, lekin spreddan keyin ikkalasi ham manfiy: bu kafolat emas, faqat sifat filtri.', 6.9, P.cost.toFixed(2), pc(a.hr), sg(a.m), pc(b.hr), sg(b.m), sg(K.slope.b)))}</p>`;
   }
   }
  }
  return h + '</div>';
 }
 G.TOPD = { ema, trend, build, align, kz, reasons, html, NAMES };
})(typeof window !== 'undefined' ? window : globalThis);
