/* «Oltin qoʻllanma» — Strategiyalar sahifasidagi tadqiqot kartasi (v50): foydalanuvchi gʻoyalari (D1/H4/H1 hamfikrligi, Malay SNR,
   yopilish+retest, engulfing+Fibo, «3 sabab», skalp vaqt chegarasi) 6.9 yillik oltin tarixida tasodifiy nazorat bilan sinaldi.
   Maʼlumot: assets/playbook-data.js (research/playbook/make_card.js yasagan). Server kerak emas.
   Matnlar oʻzbekcha; raqamlar joy egalari {0}, {1} … orqali qoʻyiladi — i18n lugʻati ularni shu shaklda tarjima qiladi. */
(function () {
 'use strict';
 const el = id => document.getElementById(id);
 const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
 const f = (s, ...v) => s.replace(/\{(\d+)\}/g, (m, i) => (v[+i] == null ? '' : v[+i]));
 const sg = (v, d = 2) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d);
 const sgR = (v, d = 2) => sg(v, d) + 'R';
 const pc = v => (v * 100).toFixed(1) + '%';
 const p0 = v => Math.round(v * 100) + '%';
 const fx = (v, d = 1) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
 const th = v => (v / 1000).toFixed(1);
 const VERD = { small: ['maybe', 'Kichik ustunlik'], unp: ['maybe', 'Isbotlanmagan'], no: ['none', 'Ustunligi yoʻq'], bad: ['bad', 'Zararli'] };

 function rows(P) {
  const r = [], add = (v, title, res) => r.push({ v, title, res });
  const T = P.td, R = P.robot, N = P.snr, E = P.eng, K = P.k, H1 = N.h1, H4 = N.h4;
  add('small', f('D1/H4/H1 hamfikrligi (EMA {0}/{1})', 20, 50), f('Uchala taymfreym kirish tomoniga mos boʻlsa TP 1.5R ga urish {0}, birortasi ham mos boʻlmasa {1} (farq {2}, t={3}). Farq asosan 2024–26 da ({4}, t={5}); 2020–23 da deyarli yoʻq ({6}, t={7}) — oltin koʻtarilgan yillar. Spreddan keyin hali manfiy ({8}); spredsiz {9}.',
   pc(T.a.hr), pc(T.b.hr), sgR(T.d.m), fx(T.d.t), sgR(T.late.m), fx(T.late.t), sgR(T.early.m), fx(T.early.t), sgR(T.a.m), sgR(T.ga)));
  add('unp', 'Top-down hamfikrligi robotning oʻz setaplarida', f('{0} ming ta setap: uchala taymfreym mos boʻlsa {1} ({2} ta), qolganida {3} ({4} ta); farq {5} (t={6}). Plyus faqat 2024–26 da ({7}); 2020–23 da yoʻq ({8}). Robot ballida H1 EMA allaqachon bor.',
   th(R.n), sgR(R.a.m), R.a.n, sgR(R.b.m), R.b.n, sgR(R.d.m), fx(R.d.t), sgR(R.late.a.m), sgR(R.early.a.m)));
  add('no', f('D1/H4/H1 hamfikrligi — tuzilma (BOS) boʻyicha', 0), f('Tuzilma (BOS) boʻyicha uchala taymfreym mos boʻlsa, mos kelmaganidan farq {0} (t={1}): EMA ga qaraganda ham zaif.', sgR(P.bos.d.m), fx(P.bos.d.t)));
  add('no', 'Malay SNR: A/V yopilish darajalari, fresh va unfresh', f('H1/H4 yopilish choʻqqi va pastliklaridan {0} ming daraja, {1} ming tegish. Fresh (tegilmagan) darajadan qaytganda urish {2}; tasodifiy chiziqdan farq {3} (t={4}). Unfresh: {5}, farq {6}. Yangi daraja eskisidan yaxshi emas.',
   th(N.levels), th(N.events), pc(H1.fresh.hr), sgR(H1.fresh.d.m), fx(H1.fresh.d.t), pc(H1.unf.hr), sgR(H1.unf.d.m)));
  add('no', 'Yopilishdan keyin retest (SBR/RBS)', f('Daraja yopilish bilan buzilib, orqaga qaytganda kirish: H1 da {0} ({1} ta), tasodifiy chiziqda ham shunday (farq {2}, t={3}); H4 da {4}.', sgR(H1.flip.m), H1.flip.n, sgR(H1.flip.d.m), fx(H1.flip.d.t), sgR(H4.flip.m)));
  add('unp', 'Daraja ustida yopilish — davom (breakout)', f('Daraja ustida yopilgach davom etishga kirish: H1 da {0}, tasodifiy chiziqdan {1} yaxshiroq (t={2}; {3} yilning {4} tasida), lekin oʻzi hali manfiy.', sgR(H1.brk.m), sgR(H1.brk.d.m), fx(H1.brk.d.t), 7, H1.brk.yrs.split('/')[0]));
  add('bad', 'Engulfing + Fibo (0.5 dan 1.272 / 1.618 gacha)', f('M15: engulfingdan 0.5 gacha qaytganda limit buyruq. TP 1.272 — urish {0} (zararsiz {1}), tasodifiy vaqtdagi kirishdan {2} yomon (t={3}); TP 1.618 — {4} (zararsiz {5}), farq {6}. H1 da tasodifiydan farqi yoʻq ({7}, {8}).',
   pc(E.m15a.hr), pc(E.m15a.be), sgR(E.m15a.d.m), fx(E.m15a.d.t), pc(E.m15b.hr), pc(E.m15b.be), sgR(E.m15b.d.m), sgR(E.h1a.d.m), sgR(E.h1b.d.m)));
  const c = K.cnt;
  add('small', '«3 sabab» qoidasi (top-down, daraja, kill zone, OTE, likvidlik)', f('Sabablar soni 0…4 boʻlsa oʻrtacha {0}, {1}, {2}, {3}, {4}: har bir sabab ≈{5} qoʻshadi (t={6}). 3+ sabab: urish {7}, {8}; spredsiz {9}. Ishlaydigan sabablar — top-down hamfikr ({10}) va kill zone ({11}); daraja ({12}), OTE ({13}), likvidlik ({14}) farq bermadi.',
   sgR(c[0].m), sgR(c[1].m), sgR(c[2].m), sgR(c[3].m), sgR(c[4].m), sgR(K.slope.b), fx(K.slope.t), pc(K.ge3.hr), sgR(K.ge3.m), sgR(K.gross.ge3),
   sgR(K.flags.hte.d.m), sgR(K.flags.kz.d.m), sgR(K.flags.lvl.d.m), sgR(K.flags.ote.d.m), sgR(K.flags.swp.d.m)));
  add('unp', '«3 sabab» robotning oʻz setaplarida', f('Top-down hamfikr va kill zone ikkalasi bor {0} ta setap {1}, qolgan {2} tasi {3} (farq {4}, t={5}). Kill zone alohida: farq {6} (t={7}). Umumiy triggerdagi topilma bu tanlamada takrorlanmadi.',
   R.both.n, sgR(R.both.m), R.rest.n, sgR(R.rest.m), sgR(R.bothd.m), fx(R.bothd.t), sgR(R.kzd.m), fx(R.kzd.t)));
  const W = P.time.win, tc = P.time.caps.find(x => x.N === 60), c15 = P.time.caps.find(x => x.N === 15), cx = P.time.caps[P.time.caps.length - 1];
  add('unp', 'Skalp: TP1 ga yetish vaqti (15–60 daqiqa)', f('{0} ta M1 savdo: TP1 gacha median {1} daqiqa; gʻoliblarning {2} i 60 daqiqa, {3} i 15 daqiqa ichida keladi. 60 daqiqa chegarasi natijani buzmaydi ({4} va chegarasiz {5}); 15 daqiqa gʻoliblarning yarmidan koʻpini kesadi ({6}). Barchasida t<1: ustunlik isbotlanmagan.',
   P.time.n, W.med, p0(W.le60 / W.n), p0(W.le15 / W.n), sgR(tc.R), sgR(cx.R), sgR(c15.R)));
  return r;
 }
 const head = P => f('{0} ta gʻoya {1} yillik tarixda sinaldi: spreddan keyin foyda beradigani yoʻq', rows(P).length, 6.9);

 /* «Sabablar soni → har savdoga R»: ustun — haqiqiy, belgi — tasodifiy vaqtdagi kirish (nazorat). */
 function cntSVG(c) {
  const W = 288, H = 110, base = 24, top = 8, gp = 14, bw = 36, mn = Math.min(...c.map(x => Math.min(x.m, x.pm)), -0.01), mx = 0, sp = (mx - mn) || 1;
  const Y = v => top + (H - top - base) * ((mx - v) / sp);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="gdv" translate="no" aria-hidden="true"><line x1="0" x2="${W}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="var(--line)"/>`;
  c.forEach((x, i) => {
   const X = 6 + i * (bw + gp), y0 = Y(0), y1 = Y(x.m);
   s += `<rect x="${X}" y="${y0.toFixed(1)}" width="${bw}" height="${Math.max(2, y1 - y0).toFixed(1)}" rx="3" fill="${i >= 3 ? 'var(--link)' : 'var(--zone2)'}"/>`;
   s += `<line x1="${X - 3}" x2="${X + bw + 3}" y1="${Y(x.pm).toFixed(1)}" y2="${Y(x.pm).toFixed(1)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="3 2"/>`;
   s += `<text x="${X + bw / 2}" y="${Math.min(H - 12, y1 + 12).toFixed(1)}" text-anchor="middle" font-size="10" fill="var(--ink)">${esc(sg(x.m))}</text>`;
   s += `<text x="${X + bw / 2}" y="${H - 3}" text-anchor="middle" font-size="10" fill="var(--mute)">${i}${i === 4 ? '+' : ''}</text>`;
  });
  return `<div role="img" aria-label="${esc('Sabablar soni va har savdoga natija (R)')}">${s}</svg></div>`;
 }
 function capTable(T) {
  const names = { 15: '15 daqiqa', 30: '30 daqiqa', 60: '60 daqiqa', 120: '120 daqiqa', 1440: 'Chegarasiz' };
  const body = T.caps.filter(x => names[x.N]).map(x => `<tr><th scope="row">${esc(names[x.N])}</th><td>${p0(x.tp / x.n)}</td><td>${p0(x.sl / x.n)}</td><td>${p0(x.time / x.n)}</td><td class="${x.R >= 0 ? 'buy' : 'sell'}">${sg(x.R)}</td></tr>`).join('');
  return `<table class="st gdt"><thead><tr><th>${esc('Ushlab turish')}</th><th>${esc('TP1')}</th><th>${esc('SL')}</th><th>${esc('Vaqt')}</th><th>${esc('R, spreddan keyin')}</th></tr></thead><tbody>${body}</tbody></table>`;
 }
 function render() {
  const P = window.PLAYBOOK, root = el('playbookb');
  if (!P || !root || root.dataset.done) return;
  root.dataset.done = '1';
  const rs = rows(P), cnt = k => rs.filter(x => x.v === k).length, K = P.k, T = P.time;
  const cell = (lab, v) => `<div><span>${esc(lab)}</span><b class="num ${v >= 0 ? 'up' : 'dn'}">${sg(v)}</b></div>`;
  root.innerHTML = `
   <p class="gdl">${esc(f('Hech bir qoida spreddan keyin foyda bermadi. «Aniq TP» va «yuqori foiz» bir-biriga qarama-qarshi: urish foizi katta boʻlsa, TP stopdan kichik boʻladi va zararsizlik chegarasi ham oshadi. Eng yaxshi natija — hamfikrlik va vaqt filtri: odds ni ≈{0} punktga yaxshilaydi, lekin foydaga aylantirmaydi.', ((P.td.a.hr - P.td.b.hr) * 100).toFixed(0)))}</p>
   <div class="sth"><div class="stk"><b class="num">${cnt('no') + cnt('bad')}</b><span>${esc('ishlamadi')}</span></div><div class="stk"><b class="num">${cnt('unp')}</b><span>${esc('isbotlanmagan')}</span></div><div class="stk"><b class="num">${cnt('small')}</b><span>${esc('kichik ustunlik')}</span></div></div>
   <p>${esc(f('{0} ta M15 sham ({1} yil), spred ${2} har kirishga. Har gʻoya tasodifiy nazorat bilan solishtirildi: tasodifiy chiziqlar, tasodifiy vaqtdagi kirishlar. Faqat tasodifiydan yaxshi chiqqan va spreddan keyin ham plyusda qolgan qoida foydali deb sanalardi — bunday qoida topilmadi.', P.bars.toLocaleString('en-US'), 6.9, P.cost.toFixed(2)))}</p>
   <h4 class="gdh">${esc('Tekshirilgan gʻoyalar')}</h4>
   <ul class="gdi">${rs.map(x => { const [c, lb] = VERD[x.v]; return `<li><div class="gdih"><b>${esc(x.title)}</b><span class="sbd ${c}">${esc(lb)}</span></div><p class="mute">${esc(x.res)}</p></li>`; }).join('')}</ul>
   <h4 class="gdh">${esc('«3 sabab»: har savdoga natija (R)')}</h4>
   ${cntSVG(K.cnt)}
   <p class="mute">${esc(f('Ustun — shu sabablar soni bilan engulfing/pin-bar kirishlari ({0}, {1}, {2}, {3}, {4} ta), chiziq — tasodifiy vaqtdagi kirish. Hamma ustun nol chizigʻidan pastda: sabab koʻpaygani sari yaxshilanadi, lekin spred yutadi.', K.cnt[0].n, K.cnt[1].n, K.cnt[2].n, K.cnt[3].n, K.cnt[4].n))}</p>
   <div class="gdc">${cell(f('{0} sabab', '0–2'), K.lt3.m)}${cell(f('{0} sabab', '3+'), K.ge3.m)}${cell('3+ spredsiz', K.gross.ge3)}${cell('0–2 spredsiz', K.gross.lt3)}</div>
   <h4 class="gdh">${esc('Skalp: ushlab turish vaqti')}</h4>
   ${capTable(T)}
   <p class="mute">${esc(f('{0} ta savdo (M5 impuls → Fib OTE → M1 CHoCH, 2026-yil iyuldan dekabrgacha), SL oʻrtacha ${1}, TP1 ≈{2}R, spred ${3}. Zararsiz urish ≈{4}. Vaqt chegarasidan keyin pozitsiya bozor narxida yopiladi.', T.n, T.sl.toFixed(2), T.g.toFixed(2), T.spr.toFixed(2), pc(T.be)))}</p>
   ${T.p1 ? `<p>${esc(f('Dvigatelning oʻzida (yarim yopish, BE, TP2/TP3 bilan, {0} ta savdo): chegarasiz {1} (jami {2}R), TP1 gacha {3} daqiqa chegarasi bilan {4} (jami {5}R). Farq har savdoga {6} (t={7}) — ahamiyatsiz: qoida foyda bermaydi. Foydasi faqat kutishning qisqarishi: 2 soatdan uzoq ushlangan savdolar {8} → {9} ta, oʻrtacha ushlash {10} → {11} daqiqa.', T.p1.n, sgR(T.p1.base.mean), fx(T.p1.base.sum), T.p1.tag, sgR(T.p1.p60.mean), fx(T.p1.p60.sum), sgR(T.p1.d.mean, 3), fx(T.p1.d.t), T.p1.hold.base.gt120, T.p1.hold.p60.gt120, Math.round(T.p1.hold.base.mean), Math.round(T.p1.hold.p60.mean)))}</p>` : ''}
   <h4 class="gdh">${esc('Nima qilish kerak')}</h4>
   <p>${esc('Tarixiy maʼlumot asosidagi qoidalar (moliyaviy maslahat emas): faqat uchala taymfreym (D1, H4, H1) yoʻnalishiga mos setaplarni oling; London va Nyu-York kill zone da ishlang; «3 sabab» ni minimal talab sifatida qoʻying; skalpni 60 daqiqadan, Day savdoni 4 soatdan uzoq ushlamang; xavfni kichik ushlang. Bu foyda kafolati emas: avval demo hisobda sinang.')}</p>
   <p class="mute">${esc(f('Oʻtmishdagi natija kelajakni kafolatlamaydi. Davrlar: {0}–{1} yillar, {2} gacha. Kod va natijalar GitHubda:', 2020, 2026, P.to))} <span translate="no">research/playbook/, GOLD_PLAYBOOK.md</span></p>
   <h4 class="gdh">${esc('Manbalar')}</h4>
   <ul class="gds" translate="no">
    <li><a href="https://www.newyorkfed.org/research/epr/00v06n2/0007osle.html" target="_blank" rel="noopener">NY Fed — Osler, Support for Resistance (2000)</a></li>
    <li><a href="https://www.newyorkfed.org/medialibrary/media/research/staff_reports/sr125.pdf" target="_blank" rel="noopener">NY Fed — Osler, Currency orders and exchange-rate dynamics</a></li>
    <li><a href="https://econpapers.repec.org/RePEc:taf:eurjfi:v:26:y:2020:i:15:p:1484-1505" target="_blank" rel="noopener">Alanazi — Bullish and bearish engulfing patterns in forex (2020)</a></li>
   </ul>`;
 }
 function init() {
  const d = el('playbook'); if (!d) return;
  const sub = el('playbooks'); if (sub && window.PLAYBOOK) sub.textContent = head(window.PLAYBOOK);
  d.addEventListener('toggle', () => { if (d.open) render(); });
  if (d.open) render();
  window.PLAYBOOK_RENDER = render; window.PLAYBOOK_ROWS = rows;
 }
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
