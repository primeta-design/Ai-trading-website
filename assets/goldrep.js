/* «Oltin harakati: yashirin algoritm bormi?» — Strategiyalar sahifasidagi tadqiqot kartasi (v47).
   Maʼlumot: assets/goldrep-data.js (research/gold/make_card.py yasagan; 6.9 yillik oltin M15, spreddan keyin). Server kerak emas.
   Matnlar oʻzbekcha; raqamlar joy egalari {0}, {1} … orqali qoʻyiladi — i18n lugʻati ularni shu shaklda tarjima qiladi. */
(function () {
 'use strict';
 const el = id => document.getElementById(id);
 const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
 const f = (s, ...v) => s.replace(/\{(\d+)\}/g, (m, i) => (v[+i] == null ? '' : v[+i]));
 const sg = (v, d = 1) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d);
 const sgR = (v, d = 2) => sg(v, d) + 'R';
 const pc = v => Number(v).toFixed(1) + '%';
 const th = v => (v / 1000).toFixed(1);
 const fx = (v, d = 1) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
 const cl = v => (v >= 0 ? 'up' : 'dn');
 const VERD = { small: ['maybe', 'Kichik ustunlik'], unp: ['maybe', 'Isbotlanmagan'], no: ['none', 'Ustunligi yoʻq'], bad: ['bad', 'Zararli'] };
 const NAME = { asia: 'Osiyo {0}–{1}', lon: 'London {0}–{1}', nyam: 'Nyu-York ertalab {0}–{1}', nypm: 'Nyu-York tushdan keyin {0}–{1}', gap: 'Yopiq bozor (tanaffus, dam olish)' };
 const SPAN = { asia: ['18:00', '03:00'], lon: ['03:00', '08:00'], nyam: ['08:00', '12:00'], nypm: ['12:00', '17:00'] };

 function volSVG(vol) {
  const mx = Math.max(...vol.filter(v => v != null)), W = 288, H = 96, bw = 9, gp = 3, top = 6, base = H - 16;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="gdv" translate="no" aria-hidden="true">`;
  vol.forEach((v, h) => {
   const x = h * (bw + gp) + 1;
   if (v == null) return;
   const bh = Math.max(2, (v / mx) * (base - top)), hot = h >= 8 && h <= 10;
   s += `<rect x="${x}" y="${(base - bh).toFixed(1)}" width="${bw}" height="${bh.toFixed(1)}" rx="2" fill="${hot ? 'var(--link)' : 'var(--zone2)'}"/>`;
   if (h % 3 === 0) s += `<text x="${x + bw / 2}" y="${H - 3}" text-anchor="middle" font-size="9" fill="var(--mute)">${String(h).padStart(2, '0')}</text>`;
  });
  return `<div role="img" aria-label="${esc('Narx harakati soatlar boʻyicha')}">${s}</svg></div>`;
 }
 function qSVG(q) {
  const W = 288, H = 64, mid = 32, bw = 22, gp = 12, mx = Math.max(...q.map(x => Math.abs(x[1])), 1);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="gdv" translate="no" aria-hidden="true"><line x1="0" x2="${W}" y1="${mid}" y2="${mid}" stroke="var(--line)"/>`;
  q.forEach(([k, v], i) => {
   const x = 6 + i * (bw + gp), h = Math.max(1.5, Math.abs(v) / mx * 26), y = v >= 0 ? mid - h : mid;
   s += `<rect x="${x}" y="${y.toFixed(1)}" width="${bw}" height="${h.toFixed(1)}" rx="2" fill="${v >= 0 ? 'var(--buy)' : 'var(--sell)'}"/>`;
   s += `<text x="${x + bw / 2}" y="${v >= 0 ? mid + 12 : mid - 4}" text-anchor="middle" font-size="9" fill="var(--mute)">${esc(k.slice(2))}</text>`;
  });
  return `<div role="img" aria-label="${esc(f('Soʻnggi {0} chorak', q.length))}">${s}</svg></div>`;
 }
 function ideaRows(I) {
  const r = [], add = (v, title, res) => r.push({ v, title, res });
  add('no', 'Fibonachchi, SNR, yaxlit narx, kechagi High/Low', f('{0} ming ta tegish: narx darajadan qaytishi {1}, tasodifiy chiziqda {2} — spreddan keyin ustunlik yoʻq.', Math.round(I.lvl.events / 1000), pc(I.lvl.bounce), pc(I.lvl.rnd)));
  if (I.robot) add('no', 'Robotning Day setaplari', f('{0} ming ta setap, oʻrtacha {1} (t={2}). BUY {3}, SELL {4}: bu signal ustunligi emas, oltinning oʻsish trendi.', th(I.robot.n), sgR(I.robot.R), fx(I.robot.t, 2), sgR(I.robot.buy), sgR(I.robot.sell)));
  add('small', 'Kechasi uzun: Nyu-York yopilishi → 08:00', f('Spreddan keyin {0} bp (t={1}); {2} yilning {3} tasida plyus. Swap ayirilsa yana kamayadi.', sg(I.night.net), fx(I.night.t), 7, 5));
  add('small', f('Osiyo seansi {0}–{1}', '18:00', '03:00'), f('{0} bp (t={1}), {2} yilning {3} tasida plyus. Bu «kechasi uzun» bilan bir xil effekt (ustma-ust).', sg(I.asia.mean), fx(I.asia.t), I.asia.yt, I.asia.yp));
  add('no', 'Yopiq bozor sakrashi (tanaffus, dam olish)', f('Dastlab {0} bp, soʻnggi yillarda {1} bp: deyarli yoʻqolgan.', sg(I.gap.tr), sg(I.gap.late)));
  add('no', f('Har bir {0} daqiqalik vaqt oraligʻi ({1} ta)', 15, I.slots.n), f('Nyu-York vaqti bilan {0} da {1} bp, {2} da {3} bp: uch davrda ham bir xil. Lekin ≈${4}–${5} har unsiyaga, spreddan (${6}) oshmaydi.', '05:15', sg(I.slots.a), '16:45', sg(I.slots.b), Math.abs(I.slots.ub).toFixed(1), Math.abs(I.slots.ua).toFixed(1), '0.4'));
  add('bad', 'Osiyo diapazonini supurib qaytish (stop-hunt, Judas)', f('{0}–{1} ming ta savdo: har savdoga {2}…{3}, yillarning birortasida ham foyda yoʻq.', th(I.judas.n0), th(I.judas.n1), sgR(I.judas.r1), sgR(I.judas.r0)));
  add('no', 'Osiyo / London diapazoni breakout', f('{0} ming ta savdo: oʻrtacha {1} (t={2}). Faqat trend yillarida plyus.', th(I.brk.n), sgR(I.brk.R), fx(I.brk.t)));
  add('no', 'Momentum va qaytish (soatlar boʻyicha)', f('{0} ta sozlama sinaldi: oʻrtacha t={1}, birortasida t>{2} yoʻq.', I.mom.n, fx(I.mom.t), 2));
  add('no', 'Seansdan seansga davom yoki qaytish', f('{0} ta gipoteza (birinchi yarim soat → oxirgi yarim soat ham): spreddan keyin birortasi barqaror emas.', I.hyp.n));
  add('unp', 'Hafta oxiri gap yopilishi', f('{0} hodisa: spreddan keyin {1} bp (t={2}); uch davrda ham plyus, lekin namuna kichik.', I.wgap.n, sg(I.wgap.net), fx(I.wgap.t)));
  add('no', 'FOMC bayonoti', f('{0} yigʻilish: 14:00–14:15 da harakat {1} bp (odatda {2} bp), lekin keyingi yoʻnalish tasodifiy (|t|≤{3}).', I.fomc.n, I.fomc.mv.toFixed(0), I.fomc.base.toFixed(0), fx(I.fomc.t)));
  add('unp', f('Kunlik trend (Donchian {0}/{1}, faqat uzun)', 100, 50), f('Yiliga {0}, eng katta pasayish {1} (oltinni ushlab turishda {2}); lekin {3} yilda atigi {4} ta savdo.', sg(I.trend.annual, 0) + '%', sg(I.trend.dd, 0) + '%', sg(I.trend.bh_dd, 0) + '%', 6.9, I.trend.entries));
  return r;
 }
 function head(D) { return f('{0} ta gʻoya {1} yillik tarixda sinaldi: yashirin algoritm topilmadi', ideaRows(D.ideas).length, 6.9); }
 function render() {
  const D = window.GOLDREP, root = el('goldrepb');
  if (!D || !root || root.dataset.done) return;
  root.dataset.done = '1';
  const N = D.night, rows = ideaRows(D.ideas), cnt = k => rows.filter(x => x.v === k).length;
  const bl = D.blocks.map(b => {
   const sp = SPAN[b.id], nm = sp ? f(NAME[b.id], sp[0], sp[1]) : NAME[b.id];
   return `<tr><th scope="row">${esc(nm)}</th><td class="${b.mean >= 0 ? 'buy' : 'sell'}">${sg(b.mean)}</td><td>${b.hit.toFixed(1)}%</td><td>${b.yp}/${b.yt}</td></tr>`;
  }).join('');
  const cell = (lab, v) => `<div><span>${esc(lab)}</span><b class="num ${cl(v)}">${sg(v)}</b></div>`;
  root.innerHTML = `
   <p class="gdl">${esc(f('Yashirin, har safar ishlaydigan algoritm topilmadi. {0} yillik oltin tarixida {1} ta gʻoya spreddan keyin sinaldi: hech biri isbotlanmadi, faqat bitta kichik vaqt ustunligi bor (kechasi, Osiyo seansi).', 6.9, rows.length))}</p>
   <div class="sth"><div class="stk"><b class="num">${cnt('no') + cnt('bad')}</b><span>${esc('ishlamadi')}</span></div><div class="stk"><b class="num">${cnt('unp')}</b><span>${esc('isbotlanmagan')}</span></div><div class="stk"><b class="num">${cnt('small')}</b><span>${esc('kichik ustunlik')}</span></div></div>
   <p>${esc('Narxni bitta kompyuter yurgizmaydi. Bir tomonda markaziy banklar va Osiyo xaridorlari, boshqa tomonda AQSh ETF va fyuchers savdogarlari; yirik fyuchers bozorlarida hajmning ≈80% i avtomatik tizimlardan. Qisqa muddatli sodda qoida bu raqobatda spreddan oshmaydi.')}</p>
   <h4 class="gdh">${esc('Bashorat qilinadigan yagona narsa — harakat soati')}</h4>
   ${volSVG(D.vol)}
   <p class="mute">${esc(f('{0} daqiqalik shamning oʻrtacha harakati, Nyu-York soati. {1}–{2} da harakat {3} dagidan ≈{4} barobar katta; {5} dagi birinchi {6} daqiqa odatdagidan ≈{7} barobar. Yoʻnalishni esa oldindan aytib boʻlmaydi.', 15, '08:00', '11:00', '16:00', (D.vol[9] / D.vol[16]).toFixed(1), 'FOMC', 15, (D.ideas.fomc.mv / D.ideas.fomc.base).toFixed(1)))}</p>
   <h4 class="gdh">${esc('Daromad qaysi soatlarda keladi')}</h4>
   <table class="st gdt"><thead><tr><th>${esc('Blok (Nyu-York vaqti)')}</th><th>${esc('bp/kun')}</th><th>${esc('Oʻsgan kun')}</th><th>${esc('Plyus yil')}</th></tr></thead><tbody>${bl}</tbody></table>
   <p class="mute">${esc(f('Spredsiz oʻrtacha. Oʻsgan kun — blok yuqoriga yopilgan kunlar ulushi; plyus yil — foydali chiqqan yillar ({0} dan).', 7))}</p>
   <h4 class="gdh">${esc('Yagona barqaror qonuniyat — vaqt')}</h4>
   <p>${esc(f('Nyu-York yopilishidan {0} gacha oltin oʻrtacha {1} bp (≈ ${2}/unsiya) oʻsgan; kechalarning {3} ida yuqoriga yopilgan.', '08:00', sg(N.gross), N.usd.toFixed(2), pc(N.hit)))}</p>
   <p>${esc(f('Spred ({0} bp) ayirilgach {1} bp (t={2}); yillik {3} swap bilan {4} bp (t={5}) — statistik jihatdan ishonchsiz.', D.cost_bp.toFixed(1), sg(N.net), fx(N.net_t), '5%', sg(N.swap5), fx(N.swap5_t)))}</p>
   <div class="gdc">${cell('2020–23', N.tr)}${cell('2024', N.va)}${cell('2025–26', N.fi)}${cell(f('soʻnggi {0} kecha', N.recent.n), N.recent.net)}</div>
   <p class="mute">${esc(f('Spreddan keyin, bp/kecha. Effekt yillar boʻyicha kuchayib bordi ({0} da teskari), lekin soʻnggi uch oyda yoʻq — bu tasodif chegarasida.', 2022))}</p>
   ${qSVG(N.quarters)}
   <p class="mute">${esc(f('Soʻnggi {0} chorak: yashil — oltin kechasi oʻsgan, qizil — tushgan.', N.quarters.length))}</p>
   <h4 class="gdh">${esc('Tekshirilgan gʻoyalar')}</h4>
   <ul class="gdi">${rows.map(x => { const [c, lb] = VERD[x.v]; return `<li><div class="gdih"><b>${esc(x.title)}</b><span class="sbd ${c}">${esc(lb)}</span></div><p class="mute">${esc(x.res)}</p></li>`; }).join('')}</ul>
   <h4 class="gdh">${esc('Nima qilish kerak')}</h4>
   <p>${esc(f('Foyda spred va swapdan katta ustunlikni talab qiladi — bu maʼlumotda bunday qoida topilmadi. Shuning uchun: kam va sifatli savdo; har savdoda xavf {0} dan oshmasin; stop spredga nisbatan katta boʻlgan faol soatlarda ({1}–{2} {3}) ishlang; yangilik chiqish daqiqalarida spred kengayadi — shunda kirmang.', '1%', '08:00', '11:00', 'NY'))}</p>
   <p class="mute">${esc(f('{0} seans, ≈{1} ming sham ({2}), aylanma spred ${3}/unsiya, {4}–{5} yillar. Davrlar oldindan belgilangan: {6}–{7}, {8}, {9}–{10}. Oʻtmishdagi natija kelajakni kafolatlamaydi. Bu moliyaviy maslahat emas.', D.sessions, Math.round(D.bars / 1000), 'M15', D.spread.toFixed(1), 2020, 2026, 2020, 23, 2024, 2025, 26))}</p>
   <h4 class="gdh">${esc('Manbalar')}</h4>
   <ul class="gds" translate="no">
    <li><a href="https://www.gold.org/goldhub/research/gold-outlook-2027" target="_blank" rel="noopener">World Gold Council — Gold Outlook 2027</a></li>
    <li><a href="https://www.cftc.gov/media/14861/EugeneKunda_AgCon2026/download" target="_blank" rel="noopener">CFTC — Automated trading in futures</a></li>
    <li><a href="https://www.newyorkfed.org/medialibrary/media/research/staff_reports/sr125.pdf" target="_blank" rel="noopener">NY Fed — Osler, Currency orders and exchange-rate dynamics</a></li>
    <li><a href="https://www.justice.gov/opa/pr/former-jp-morgan-traders-convicted-fraud-attempted-price-manipulation-and-spoofing-multi-year" target="_blank" rel="noopener">US DOJ — JPMorgan precious metals spoofing</a></li>
    <li><a href="https://econpapers.repec.org/RePEc:eee:jfinec:v:129:y:2018:i:2:p:394-414" target="_blank" rel="noopener">Gao, Han, Li, Zhou — Intraday momentum</a></li>
    <li><a href="https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm" target="_blank" rel="noopener">Federal Reserve — FOMC calendar</a></li>
   </ul>
   <p class="mute">${esc('Kod va natijalar GitHub repozitoriyasida:')} <span translate="no">research/gold/</span></p>`;
 }
 function init() {
  const d = el('goldrep'); if (!d) return;
  const sub = el('goldreps'); if (sub && window.GOLDREP) sub.textContent = head(window.GOLDREP);
  d.addEventListener('toggle', () => { if (d.open) render(); });
  if (d.open) render();
  window.GOLDREP_RENDER = render;
 }
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
