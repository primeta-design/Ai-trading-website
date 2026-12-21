// «Oltin harakati» kartasi testi (v48): maʼlumot butunligi, matnlarda NaN/undefined yoʻqligi, 18 ta gʻoya, makro boʻlim,
// «kechasi uzun» xarajat hisobi (qoʻlda hisob bilan solishtirish), kartadagi har bir matn uchun en va ru tarjima bor-yoʻqligi, havolalar https.
//   node research/gold_test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
let ok = 0, bad = 0; const T = (c, m) => { if (c) ok++; else { bad++; console.log('FAIL', m); } };

// i18n.js dan tpl/norm
const i18nCtx = { MutationObserver: class { observe() {} }, NodeFilter: { SHOW_TEXT: 4 }, addEventListener() {}, dispatchEvent() {}, CustomEvent: class {}, localStorage: { getItem: () => null, setItem() {} }, document: { documentElement: {}, addEventListener() {}, readyState: 'loading', querySelectorAll: () => [], title: '', createTreeWalker() { return { nextNode() { return null; } }; } } };
i18nCtx.window = i18nCtx; i18nCtx.self = i18nCtx; vm.createContext(i18nCtx);
vm.runInContext(fs.readFileSync(path.join(R, 'assets/i18n.js'), 'utf8'), i18nCtx);
const { tpl, norm } = i18nCtx.I18N;
const dict = {}; for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(R, 'i18n/dict.json'), 'utf8')))) dict[norm(k)] = v;

// kartani minimal DOM bilan chizish
const els = { goldrep: { open: true, addEventListener() {} }, goldrepb: { dataset: {}, innerHTML: '' }, goldreps: { textContent: '' }, gdcost: { innerHTML: '' } };
const ctx = { document: { getElementById: id => els[id] || null, readyState: 'complete', addEventListener() {} } };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(R, 'assets/goldrep-data.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(R, 'assets/goldrep.js'), 'utf8'), ctx);
const D = ctx.GOLDREP, html0 = els.goldrepb.innerHTML, costDef = els.gdcost.innerHTML, sub = els.goldreps.textContent;
let html = html0;

// 1) maʼlumot butunligi
T(D && D.v === 2, 'GOLDREP bor (v2)');
const bad0 = []; (function walk(o, p) { if (o == null) return; if (typeof o === 'number') { if (!Number.isFinite(o)) bad0.push(p); } else if (typeof o === 'object') for (const k in o) walk(o[k], p + '.' + k); })(D, 'GOLDREP');
T(!bad0.length, 'sonlar chekli: ' + bad0.join(','));
T(D.vol.length === 24 && D.vol.filter(v => v == null).length === 1 && D.vol[17] == null, 'volatillik: 24 soat, 17:00 boʻsh');
T(D.blocks.length === 5 && ['asia', 'lon', 'nyam', 'nypm', 'gap'].every((k, i) => D.blocks[i].id === k), 'bloklar tartibi');
T(D.night.quarters.length === 8 && D.night.recent.n > 0, '8 chorak, soʻnggi kechalar');
T(D.night.sd > 0 && D.night.n > 1000 && D.night.n18.a0.usd > 0 && D.night.n18.a30.usd > 0, 'kecha: sigma, soni, rollover siz variantlar');
T(D.macro && D.macro.days > 4000 && D.macro.y0 === 2007 && D.macro.y1 === 2026 && D.macro.robot.n > 3000, 'makro maʼlumot bor');
T(D.spread === 0.4 && D.sessions > 1000 && D.bars > 100000, 'spred, seanslar, shamlar');

// 2) chizilgan karta
T(html.length > 5000, 'karta chizildi');
T(!/NaN|undefined|\[object|Infinity|null/.test(html), 'NaN/undefined yoʻq');
T((html.match(/<li><div class="gdih">/g) || []).length === 18, '18 ta gʻoya');
const cnt = ['none', 'bad', 'maybe'].map(c => (html.match(new RegExp('class="sbd ' + c + '"', 'g')) || []).length);
T(cnt[0] + cnt[1] + cnt[2] === 18 && cnt[0] === 11 && cnt[1] === 1 && cnt[2] === 6, 'belgilar: 11 yoʻq + 1 zararli + 6 (kichik/isbotlanmagan) = 18: ' + cnt);
const tiles = [...html.matchAll(/<div class="stk"><b class="num">(\d+)<\/b>/g)].map(m => +m[1]);
T(tiles.length === 3 && tiles[0] === cnt[0] + cnt[1] && tiles[1] + tiles[2] === cnt[2], 'tile sonlari belgilarga mos: ' + tiles + ' / ' + cnt);
T((html.match(/<svg /g) || []).length === 2, '2 ta grafik');
T((html.match(/<tr><th scope="row">/g) || []).length === 8, '5 ta blok + 3 ta makro qatori');
const links = [...html.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
T(links.length === 7 && links.every(u => /^https:\/\/[a-z.\-]+\//.test(u)), 'manba havolalari https: ' + links.length);
T(/Bu moliyaviy maslahat emas/.test(html), 'ogohlantirish bor');
T(/hech biri isbotlanmadi/.test(html), 'halol xulosa bor');
T(/^18 ta gʻoya sinaldi: yashirin algoritm topilmadi$/.test(sub), 'sarlavha ostidagi qator: ' + sub);

// 3) «kechasi uzun» xarajat hisobi: qoʻlda hisob bilan solishtirish (funksiya kodidan mustaqil arifmetika)
const CALC = ctx.GOLDREP_CALC;
T(CALC && typeof CALC.nightCost === 'function' && typeof CALC.costHTML === 'function', 'GOLDREP_CALC bor');
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e, N = D.night;
const sigma0 = N.sd * N.usd / N.gross * 100, perYear = D.sessions / ((Date.parse(D.to) - Date.parse(D.from)) / (365.25 * 864e5));
let c = CALC.nightCost(D, { spr: 0.25, comm: 3.5, swl: -60, triple: 'wed', cs: 100 });
T(near(c.A.gross, 176) && near(c.spread, 25) && near(c.commission, 7) && near(c.A.swap, -84) && near(c.A.net, 60), 'qoʻlda: yalpi 176, spred 25, komissiya 7, swap −84, sof 60: ' + JSON.stringify(c.A));
T(near(c.beSwap, (176 - 25 - 7) / 1.4) && near(c.units, 1.4), 'zararsiz swap = (176−32)/1.4');
T(near(c.sigma, sigma0, 1e-6) && near(c.ratio, sigma0 / 60, 1e-6), 'sigma va nisbat');
T(c.need === Math.ceil(Math.pow(2 * sigma0 / 60, 2)) && near(c.years, c.need / perYear, 1e-6), 'tasdiqlash uchun kechalar: ' + c.need);
T(near(c.B.net, 155 - 32) && near(c.C.net, 91 - 32) && c.B.swap === 0 && c.C.swap === 0, 'rollover siz variantlar: 123 va 59');
// swap-ning hafta birligi
T(near(CALC.nightCost(D, { spr: 0.25, comm: 3.5, swl: -60, triple: 'fri' }).A.net, 60) && near(CALC.nightCost(D, { spr: 0.25, comm: 3.5, swl: -60, triple: 'none' }).A.net, 176 - 32 - 60), 'juma bir xil; «yoʻq» — 1 birlik');
T(near(CALC.nightCost(D, { spr: 0.25, comm: 3.5, swl: -60, triple: 'none' }).beSwap, 144), 'zararsiz swap (uch baravarsiz) = 144');
// swap tushum boʻlsa (musbat) — foyda
T(near(CALC.nightCost(D, { spr: 0.25, comm: 0, swl: 10, triple: 'none' }).A.net, 176 - 25 + 10), 'swap tushumi qoʻshiladi');
// kontrakt hajmi: yalpi va spred hajmga, komissiya esa lotga bogʻliq
c = CALC.nightCost(D, { spr: 0.25, comm: 3.5, swl: -60, triple: 'wed', cs: 50 });
T(near(c.A.gross, 88) && near(c.spread, 12.5) && near(c.commission, 7) && near(c.A.net, 88 - 12.5 - 7 - 84) && c.need === null && c.ratio === null, 'cs=50: sof manfiy → tasdiqlash yoʻq');
// standart va notoʻgʻri kiritmalar
c = CALC.nightCost(D, {});
T(near(c.spr, 0.25) && near(c.A.net, 151) && c.A.swap === 0 && near(c.beSwap, 151 / 1.4), 'standart: spred 0.25, komissiya 0, swap 0');
c = CALC.nightCost(D, { spr: 'abc', comm: -5, swl: NaN, cs: 0 });
T(near(c.spr, 0.25) && c.commission === 0 && c.A.swap === 0 && c.oz === 100, 'notoʻgʻri kiritma → standart (NaN, manfiy komissiya, cs=0)');
c = CALC.nightCost(D, { spr: -1, cs: -5 });
T(c.spr === 0 && c.oz === 100 && near(c.A.net, 176), 'manfiy spred → 0, manfiy cs → 100');
// xususiyat: ixtiyoriy kiritmada sof = yalpi − spred − komissiya + swap; zararsiz swapda sof = 0
let propOk = true, sOk = true; let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
for (let i = 0; i < 3000; i++) {
  const o = { spr: rnd() * 1.5, comm: rnd() * 10, swl: -rnd() * 120 + 20, triple: ['wed', 'fri', 'none'][i % 3], cs: [100, 50, 10, 1][i % 4] };
  const r = CALC.nightCost(D, o);
  if (!near(r.A.net, r.A.gross - r.spread - r.commission + r.A.swap, 1e-9)) propOk = false;
  if (r.beSwap > 0) { const z = CALC.nightCost(D, { ...o, swl: -r.beSwap }); if (!near(z.A.net, 0, 1e-7)) sOk = false; }
  const w = CALC.nightCost(D, { ...o, swl: o.swl - 5 }); if (!(w.A.net < r.A.net)) propOk = false;      // swap yomonlashsa sof kamayadi
}
T(propOk, 'xususiyat: sof = yalpi − xarajat + swap; swap yomonlashsa kamayadi (3000 tasodifiy)');
T(sOk, 'xususiyat: zararsiz swapda sof = 0 (3000 tasodifiy)');
// DOM dan oʻqish: sozlama qiymatlari (Unicode minus, vergul) va boshqa instrument
const setEls = o => { for (const k of ['sspr', 'cmm', 'swl', 'sws', 'swd', 'sym', 'cs']) delete els[k]; for (const [k, v] of Object.entries(o)) els[k] = { value: v }; };
const variants = {};
setEls({}); variants.def = CALC.costHTML(D);
setEls({ sspr: '0,25', cmm: '3.5', swl: '−60', swd: 'wed', sym: 'XAUUSD', cs: '100' }); variants.set = CALC.costHTML(D);
setEls({ sspr: '0.25', swl: '−400', swd: 'wed' }); variants.neg = CALC.costHTML(D);
setEls({ sym: 'EURUSD', sspr: '0.00012', swl: '-60' }); variants.other = CALC.costHTML(D);
const dd = h => [...h.matchAll(/<dd class="num[^"]*">([^<]*)<\/dd>/g)].map(m => m[1].replace(/&amp;/g, '&'));
T(costDef === variants.def, 'render() oxirida chizilgan blok = standart blok');
T(JSON.stringify(dd(variants.def)) === JSON.stringify(['+$176', '−$25', '+$151', '−$108']), 'standart tile: ' + dd(variants.def));
T(JSON.stringify(dd(variants.set)) === JSON.stringify(['+$176', '−$25', '−$7', '−$84', '+$60', '−$103']), 'sozlamali tile (vergul, Unicode minus): ' + dd(variants.set));
T(/oʻrtacha natija nolga yetmaydi/.test(variants.neg) && !/tasdiqlash uchun/.test(variants.neg), 'swap −400 → «nolga yetmaydi», tasdiqlash qatori yoʻq');
T(/Tanlangan instrument EURUSD/.test(variants.other) && JSON.stringify(dd(variants.other)) === JSON.stringify(['+$176', '−$25', '+$151', '−$108']), 'boshqa instrument → standart xarajatlar va izoh');
for (const [k, h] of Object.entries(variants)) T(!/NaN|undefined|\[object|Infinity|null/.test(h), 'blokda NaN/undefined yoʻq: ' + k);
html = html0 + costDef + Object.values(variants).join('');

// 4) tarjima: kartadagi har bir matn bloki lugʻatda (en va ru)
const strip = html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<ul class="gds" translate="no">[\s\S]*?<\/ul>/g, '').replace(/<span translate="no">[\s\S]*?<\/span>/g, '');
const dec = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const texts = new Set(strip.split(/<[^>]+>/).map(x => norm(dec(x))).filter(x => /[A-Za-zʻʼ]/.test(x.replace(/\{\d+\}/g, ''))));
for (const m of html.matchAll(/aria-label="([^"]*)"/g)) texts.add(norm(dec(m[1])));
texts.add(norm(sub)); texts.add('Oltin harakati: yashirin algoritm bormi?');
let miss = 0;
for (const t of texts) {
  const [k, vals] = tpl(t); const e = dict[t] || (vals.length && dict[k]);
  const letters = /[A-Za-zʻʼА-Яа-я]/.test(k.replace(/\{\d+\}/g, ''));
  if (!e && letters) { miss++; console.log('  tarjima yoʻq:', JSON.stringify(k).slice(0, 140)); }
  else if (e) {
    const used = s => new Set([...s.matchAll(/\{(\d+)\}/g)].map(x => +x[1]));
    for (let L = 0; L < 2; L++) { const u = used(e[L]); for (const i of u) if (i >= vals.length) { miss++; console.log('  ortiqcha token:', JSON.stringify(k).slice(0, 100)); } }
  }
}
T(miss === 0, 'barcha matnlar uch tilda: yoʻq ' + miss + ' / ' + texts.size);

console.log(ok + ' PASS, ' + bad + ' FAIL');
process.exit(bad ? 1 : 0);
