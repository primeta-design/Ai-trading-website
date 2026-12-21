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
 /* «Kechasi uzun» sizning xarajatlaringiz bilan: 1 lot, 1 kecha, tarixiy oʻrtacha (bashorat emas). Toza hisob — testlar uchun window.GOLDREP_CALC. */
 const LOT_OZ = 100, DEF_SPR = 0.25;                       // XAUUSD: 1 lot = 100 unsiya, standart spred — app.js INS.XAUUSD bilan bir xil
 const COST_IDS = ['sspr', 'cmm', 'swl', 'swd', 'sym', 'cs'];
 function nightCost(D, o) {
  o = o || {};
  const N = D.night, oz = Number.isFinite(+o.cs) && +o.cs > 0 ? +o.cs : LOT_OZ;
  const spr = o.spr == null || !Number.isFinite(+o.spr) ? DEF_SPR : Math.max(0, +o.spr);
  const comm = Math.max(0, +o.comm || 0), sw = Number.isFinite(+o.swl) ? +o.swl : 0;
  const u = o.triple === 'none' ? 1 : 7 / 5;               // bir kechaga oʻrtacha swap birligi: haftada 5 kecha, uch baravar kun +2 birlik
  const spread = spr * oz, commission = 2 * comm, fixed = spread + commission;
  const mk = (usd, swap) => { const gross = usd * oz; return { gross, swap, net: gross - fixed + swap }; };
  const A = mk(N.usd, sw * u), B = mk(N.n18.a0.usd, 0), C = mk(N.n18.a30.usd, 0);
  const sigma = N.sd / N.gross * N.usd * oz;                // bitta kechaning 1σ i, $ / lot
  const perYear = D.sessions / ((Date.parse(D.to) - Date.parse(D.from)) / 31557600000);
  const need = A.net > 0 ? Math.ceil(Math.pow(2 * sigma / A.net, 2)) : null;   // 2σ da tasdiqlash uchun kechalar soni
  return { oz, spr, spread, commission, units: u, A, B, C, sigma, beSwap: (N.usd * oz - fixed) / u, ratio: A.net > 0 ? sigma / A.net : null, need, years: need == null ? null : need / perYear };
 }
 function readCost() {
  const val = id => { const e = el(id); if (!e || e.value == null || String(e.value).trim() === '') return null; const v = parseFloat(String(e.value).trim().replace(',', '.').replace(/[−–]/g, '-')); return Number.isFinite(v) ? v : null; };
  const sym = el('sym') ? el('sym').value : 'XAUUSD';
  if (sym !== 'XAUUSD') return { other: sym };
  const t = el('swd');
  return { spr: val('sspr'), comm: val('cmm'), swl: val('swl'), cs: val('cs'), triple: t ? t.value : 'wed', other: null };
 }
 const usd0 = v => (v < 0 ? '−$' : '+$') + Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 0 });
 function costHTML(D) {
  const o = readCost(), c = nightCost(D, o.other ? {} : o), N = D.night, g = N.n18;
  const dl = [['Yalpi', usd0(c.A.gross)], ['Spred', usd0(-c.spread)]];
  if (c.commission > 0) dl.push(['Komissiya', usd0(-c.commission)]);
  if (c.A.swap !== 0) dl.push(['Swap', usd0(c.A.swap)]);
  dl.push(['Sof, oʻrtacha', usd0(c.A.net)]);
  if (c.beSwap > 0) dl.push(['Zararsiz swap', usd0(-c.beSwap)]);
  let h = `<h4 class="gdh">${esc('Xarajatlaringiz bilan: 1 lot, bir kecha')}</h4>`;
  if (o.other) h += `<p class="mute">${esc(f('Tanlangan instrument {0}: bu hisob XAUUSD uchun, shuning uchun standart xarajatlar olindi.', o.other))}</p>`;
  h += `<dl class="lvls">${dl.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd class="num ${k === 'Sof, oʻrtacha' ? (c.A.net >= 0 ? 'buy' : 'sell') : ''}">${esc(v)}</dd></div>`).join('')}</dl>`;
  h += `<p class="mute">${esc(f('1 lot = {0} unsiya; spred ${1}, komissiya ${2} (ikki tomonga), swap {3} (bir kechaga oʻrtacha, uch baravar kun hisobga olingan). Qiymatlar «Sozlamalar → Savdo va risk → Broker xarajatlari» dan olinadi; kiritilmagan boʻlsa spred ${4} (standart), komissiya va swap 0 deb olinadi.', c.oz, c.spr.toFixed(2), c.commission.toFixed(2), c.A.swap === 0 ? '0' : usd0(c.A.swap), DEF_SPR.toFixed(2)))}</p>`;
  if (c.A.net > 0) h += `<p>${esc(f('Bitta kechaning odatdagi tebranishi ±${0} (1 lot, 1σ) — oʻrtacha ustunlikdan ≈{1} barobar katta. Sof ustunlikni ishonchli (2σ) tasdiqlash uchun ≈{2} kecha (≈{3} yil) kerak: 2–3 oylik demo hisob natijani isbotlay olmaydi.', Math.round(c.sigma).toLocaleString('en-US'), Math.round(c.ratio), c.need.toLocaleString('en-US'), c.years.toFixed(0)))}</p>`;
  else h += `<p>${esc('Sizning xarajatlaringizda oʻrtacha natija nolga yetmaydi: bu qoida sizda zarar keltiradi.')}</p>`;
  h += `<p class="mute">${esc(f('Swap yechilmasligi uchun {0} (NY) rollover dan oʻtmaslik kerak: {1} ochilishida kirib, {2} da chiqish. Tarixda bu variantda yalpi ${3}/unsiya (t={4}), spreddan keyin t={5}. Ochilishdan 30 daqiqa keyin kirilsa yalpi ${6}/unsiya, spreddan keyin t={7}: ustunlik deyarli yoʻqoladi. Sizning xarajatlaringizda sof: {8} va {9} (1 lot). Ochilish soatida spred kengayadi.', '17:00', '18:00', '08:00', g.a0.usd.toFixed(2), fx(g.a0.gross_t, 2), fx(g.a0.net_t, 2), g.a30.usd.toFixed(2), fx(g.a30.net_t, 2), usd0(c.B.net), usd0(c.C.net)))}</p>`;
  return h;
 }
 function updCost() { const x = el('gdcost'), D = window.GOLDREP; if (x && D) x.innerHTML = costHTML(D); }
 function macroHTML(M) {
  const R2 = v => fx(v * 100, 1) + '%', b = M.beta, t = M.bt;
  const row = (lab, a, c) => `<tr><th scope="row">${esc(lab)}</th><td>${R2(a)}</td><td class="${c < 0 ? 'sell' : 'buy'}">${R2(c)}</td></tr>`;
  return `<h4 class="gdh">${esc('Makro omillar: bir vaqtda tushuntiradi, ertangi harakatni bashorat qilmaydi')}</h4>
   <p>${esc(f('Dollar, real foiz, obligatsiya va fond bozori {0} yillik kunlik maʼlumotda oltin harakatining ≈{1} ini shu kunning oʻzida tushuntiradi. Lekin bugungi omillar ertangi harakatni oldindan aytib bera olmaydi.', M.y1 - M.y0, Math.round(M.r2.d * 100) + '%'))}</p>
   <table class="st gdt"><thead><tr><th>${esc('Oraliq')}</th><th>${esc('Bir vaqtda tushuntiradi (R²)')}</th><th>${esc('Keyingi davrni bashorat (R²)')}</th></tr></thead><tbody>${row('Kunlik', M.r2.d, M.oos.d)}${row('Haftalik', M.r2.w, M.oos.w)}${row('Oylik', M.r2.m, M.oos.m)}</tbody></table>
   <p class="mute">${esc('R² — omillar harakatning necha foizini tushuntirishi. Ikkinchi ustun faqat oʻtmish maʼlumotiga tayanib, kelajakni koʻrmasdan hisoblangan: manfiy son — oddiy oʻrtachadan ham yomon. Shu sabab omillar ballga qoʻshilmadi.')}</p>
   <p>${esc(f('Har bir omil 1% oʻssa, oltin kunlik oʻrtacha: dollar (UUP) {0}% (t={1}), real foiz obligatsiyalari (TIP) {2}% (t={3}), obligatsiya (IEF) {4}%, fond bozori (SPY) {5}%. Faqat dollar va real foiz ishonchli.', sg(b.u, 2), fx(t.u), sg(b.t, 2), fx(t.t), sg(b.i, 2), sg(b.s, 2)))}</p>`;
 }
 function ideaRows(I, M) {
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
  if (M) {
   const y = M.y1 - M.y0, R2 = v => Math.round(v * 100) + '%';
   add('no', 'Dollar, real foiz, obligatsiya, xavf → ertangi oltin', f('{0} yillik kunlik maʼlumot: ertangi daromadni bashorat qilish R² {1} (faqat oʻtmish maʼlumoti bilan), yoʻnalishni topish {2} (z={3}); spreddan keyin savdo {4} bp/kun (t={5}).', y, fx(M.oos.d * 100, 1) + '%', pc(M.hit), fx(M.z), fx(M.net, 1), fx(M.net_t)));
   add('no', 'Omillar izohlamagan harakat ertasi qaytadimi', f('Oltin dollar va foiz bilan izohlanganidan koʻp yoki kam yurganda, ertasi kuni qaytishi yoki davom etishi aniqlanmadi: korrelyatsiya {0} (t={1}).', sg(M.resid.c, 2), fx(M.resid.t)));
   add('small', f('Kunlik trend filtri ({0}, faqat uzun)', 'SMA200'), f('{0} yilda yiliga {1} (ushlab turishda {2}), eng katta pasayish {3} ({4}); Sharpe {5} ({6}). Daromadni emas, pasayishni kamaytiradi: {7} ta kirish/chiqish. Swap hisobga olinmagan.', y, sg(M.trend.annual, 1) + '%', sg(M.trend.bh, 1) + '%', sg(M.trend.dd, 0) + '%', sg(M.trend.bh_dd, 0) + '%', M.trend.sharpe.toFixed(2), M.trend.bh_sharpe.toFixed(2), M.trend.flips));
   add('no', 'Robot setaplari va dollar trendi', f('{0} ming ta setap: dollar trendi setap yoʻnalishiga mos boʻlsa {1}, mos boʻlmasa {2} (farq {3}, t={4}) — dollar omili ballga qoʻshilmadi.', th(M.robot.n), sgR(M.robot.usd.a), sgR(M.robot.usd.b), sgR(M.robot.usd.d), fx(M.robot.usd.t)));
   const q = M.robot.rate;
   add('unp', f('Robot setaplari va real foiz trendi ({0})', 'TIP'), f('Mos boʻlsa {0}, mos boʻlmasa {1} (farq {2}, t={3}; oylar boʻyicha t={4}). Davrlar boʻyicha farq ({5}, {6}, {7}): {8} / {9} / {10} — birinchi davrda yoʻq, shuning uchun barqaror emas.', sgR(q.a), sgR(q.b), sgR(q.d), fx(q.t), fx(q.tc), '2020–23', 2024, '2025–26', sgR(q.s[0]), sgR(q.s[1]), sgR(q.s[2])));
  }
  return r;
 }
 function head(D) { return D.macro ? f('{0} ta gʻoya sinaldi: yashirin algoritm topilmadi', ideaRows(D.ideas, D.macro).length) : f('{0} ta gʻoya {1} yillik tarixda sinaldi: yashirin algoritm topilmadi', ideaRows(D.ideas).length, 6.9); }
 function render() {
  const D = window.GOLDREP, root = el('goldrepb');
  if (!D || !root || root.dataset.done) return;
  root.dataset.done = '1';
  const N = D.night, M = D.macro, rows = ideaRows(D.ideas, M), cnt = k => rows.filter(x => x.v === k).length;
  const bl = D.blocks.map(b => {
   const sp = SPAN[b.id], nm = sp ? f(NAME[b.id], sp[0], sp[1]) : NAME[b.id];
   return `<tr><th scope="row">${esc(nm)}</th><td class="${b.mean >= 0 ? 'buy' : 'sell'}">${sg(b.mean)}</td><td>${b.hit.toFixed(1)}%</td><td>${b.yp}/${b.yt}</td></tr>`;
  }).join('');
  const cell = (lab, v) => `<div><span>${esc(lab)}</span><b class="num ${cl(v)}">${sg(v)}</b></div>`;
  root.innerHTML = `
   <p class="gdl">${esc(M ? f('Yashirin, har safar ishlaydigan algoritm topilmadi. {0} ta gʻoya spreddan keyin sinaldi (kun ichi — {1} yillik, kunlik — {2} yillik tarix): hech biri isbotlanmadi. Ikkita kichik ustunlik bor: kechasi (Osiyo seansi) va kunlik trend filtri — ikkinchisi foydani emas, pasayishni kamaytiradi.', rows.length, 6.9, M.y1 - M.y0) : f('Yashirin, har safar ishlaydigan algoritm topilmadi. {0} yillik oltin tarixida {1} ta gʻoya spreddan keyin sinaldi: hech biri isbotlanmadi, faqat bitta kichik vaqt ustunligi bor (kechasi, Osiyo seansi).', 6.9, rows.length))}</p>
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
   <div class="gdx" id="gdcost"></div>
   ${M ? macroHTML(M) : ''}
   <h4 class="gdh">${esc('Tekshirilgan gʻoyalar')}</h4>
   <ul class="gdi">${rows.map(x => { const [c, lb] = VERD[x.v]; return `<li><div class="gdih"><b>${esc(x.title)}</b><span class="sbd ${c}">${esc(lb)}</span></div><p class="mute">${esc(x.res)}</p></li>`; }).join('')}</ul>
   <h4 class="gdh">${esc('Nima qilish kerak')}</h4>
   <p>${esc(f('Foyda spred va swapdan katta ustunlikni talab qiladi — bu maʼlumotda bunday qoida topilmadi. Shuning uchun: kam va sifatli savdo; har savdoda xavf {0} dan oshmasin; stop spredga nisbatan katta boʻlgan faol soatlarda ({1}–{2} {3}) ishlang; yangilik chiqish daqiqalarida spred kengayadi — shunda kirmang.', '1%', '08:00', '11:00', 'NY'))}</p>
   <p class="mute">${esc(f('{0} seans, ≈{1} ming sham ({2}), aylanma spred ${3}/unsiya, {4}–{5} yillar. Davrlar oldindan belgilangan: {6}–{7}, {8}, {9}–{10}. Oʻtmishdagi natija kelajakni kafolatlamaydi. Bu moliyaviy maslahat emas.', D.sessions, Math.round(D.bars / 1000), 'M15', D.spread.toFixed(1), 2020, 2026, 2020, 23, 2024, 2025, 26))}</p>
   ${M ? `<p class="mute">${esc(f('Makro: Twelve Data kunlik yopilishlari (oltin, {0}), {1}–{2} yillar. Davrlar oldindan belgilangan: {3} gacha, {4}–{5}, {6} dan.', 'UUP, TIP, IEF, SPY', M.y0, M.y1, 2019, 2020, 23, 2024))}</p>` : ''}
   <h4 class="gdh">${esc('Manbalar')}</h4>
   <ul class="gds" translate="no">
    <li><a href="https://www.gold.org/goldhub/research/gold-outlook-2027" target="_blank" rel="noopener">World Gold Council — Gold Outlook 2027</a></li>
    <li><a href="https://www.gold.org/goldhub/tools/gold-return-attribution-model" target="_blank" rel="noopener">World Gold Council — Gold Return Attribution Model</a></li>
    <li><a href="https://www.cftc.gov/media/14861/EugeneKunda_AgCon2026/download" target="_blank" rel="noopener">CFTC — Automated trading in futures</a></li>
    <li><a href="https://www.newyorkfed.org/medialibrary/media/research/staff_reports/sr125.pdf" target="_blank" rel="noopener">NY Fed — Osler, Currency orders and exchange-rate dynamics</a></li>
    <li><a href="https://www.justice.gov/opa/pr/former-jp-morgan-traders-convicted-fraud-attempted-price-manipulation-and-spoofing-multi-year" target="_blank" rel="noopener">US DOJ — JPMorgan precious metals spoofing</a></li>
    <li><a href="https://econpapers.repec.org/RePEc:eee:jfinec:v:129:y:2018:i:2:p:394-414" target="_blank" rel="noopener">Gao, Han, Li, Zhou — Intraday momentum</a></li>
    <li><a href="https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm" target="_blank" rel="noopener">Federal Reserve — FOMC calendar</a></li>
   </ul>
   <p class="mute">${esc('Kod va natijalar GitHub repozitoriyasida:')} <span translate="no">research/gold/, research/macro/</span></p>`;
  updCost();
 }
 function init() {
  const d = el('goldrep'); if (!d) return;
  const sub = el('goldreps'); if (sub && window.GOLDREP) sub.textContent = head(window.GOLDREP);
  d.addEventListener('toggle', () => { if (d.open) render(); });
  const onSet = e => { if (e.target && COST_IDS.includes(e.target.id)) updCost(); };
  document.addEventListener('input', onSet); document.addEventListener('change', onSet);
  if (d.open) render();
  window.GOLDREP_RENDER = render; window.GOLDREP_CALC = { nightCost, costHTML };
 }
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
