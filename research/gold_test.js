// «Oltin harakati» kartasi testi (v47): maʼlumot butunligi, matnlarda NaN/undefined yoʻqligi, 13 ta gʻoya,
// kartadagi har bir matn uchun en va ru tarjima (i18n/dict.json) bor-yoʻqligi, havolalar https.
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
const els = { goldrep: { open: true, addEventListener() {} }, goldrepb: { dataset: {}, innerHTML: '' }, goldreps: { textContent: '' } };
const ctx = { document: { getElementById: id => els[id] || null, readyState: 'complete', addEventListener() {} } };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(R, 'assets/goldrep-data.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(R, 'assets/goldrep.js'), 'utf8'), ctx);
const D = ctx.GOLDREP, html = els.goldrepb.innerHTML, sub = els.goldreps.textContent;

// 1) maʼlumot butunligi
T(D && D.v === 1, 'GOLDREP bor');
const bad0 = []; (function walk(o, p) { if (o == null) return; if (typeof o === 'number') { if (!Number.isFinite(o)) bad0.push(p); } else if (typeof o === 'object') for (const k in o) walk(o[k], p + '.' + k); })(D, 'GOLDREP');
T(!bad0.length, 'sonlar chekli: ' + bad0.join(','));
T(D.vol.length === 24 && D.vol.filter(v => v == null).length === 1 && D.vol[17] == null, 'volatillik: 24 soat, 17:00 boʻsh');
T(D.blocks.length === 5 && ['asia', 'lon', 'nyam', 'nypm', 'gap'].every((k, i) => D.blocks[i].id === k), 'bloklar tartibi');
T(D.night.quarters.length === 8 && D.night.recent.n > 0, '8 chorak, soʻnggi kechalar');
T(D.spread === 0.4 && D.sessions > 1000 && D.bars > 100000, 'spred, seanslar, shamlar');

// 2) chizilgan karta
T(html.length > 5000, 'karta chizildi');
T(!/NaN|undefined|\[object|Infinity|null/.test(html), 'NaN/undefined yoʻq');
T((html.match(/<li><div class="gdih">/g) || []).length === 13, '13 ta gʻoya');
const cnt = ['none', 'bad', 'maybe'].map(c => (html.match(new RegExp('class="sbd ' + c + '"', 'g')) || []).length);
T(cnt[0] + cnt[1] + cnt[2] === 13, 'belgilar yigʻindisi 13: ' + cnt);
const tiles = [...html.matchAll(/<div class="stk"><b class="num">(\d+)<\/b>/g)].map(m => +m[1]);
T(tiles.length === 3 && tiles[0] === cnt[0] + cnt[1] && tiles[1] + tiles[2] === cnt[2], 'tile sonlari belgilarga mos: ' + tiles + ' / ' + cnt);
T((html.match(/<svg /g) || []).length === 2, '2 ta grafik');
T((html.match(/<tr><th scope="row">/g) || []).length === 5, '5 ta blok qatori');
const links = [...html.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
T(links.length === 6 && links.every(u => /^https:\/\/[a-z.\-]+\//.test(u)), 'manba havolalari https: ' + links.length);
T(/Bu moliyaviy maslahat emas/.test(html), 'ogohlantirish bor');
T(/hech biri isbotlanmadi/.test(html), 'halol xulosa bor');
T(/^\d+ ta gʻoya [\d.]+ yillik tarixda sinaldi/.test(sub), 'sarlavha ostidagi qator: ' + sub);

// 3) tarjima: kartadagi har bir matn bloki lugʻatda (en va ru)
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
