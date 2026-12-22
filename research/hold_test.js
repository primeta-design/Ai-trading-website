'use strict';
// v51: ushlash chegarasi (skalp 60 daqiqa, day 4 soat), pips chegaralari (oltin skalp: SL ≤60, TP ≤200) va eski yozuvlar qoidasi. node research/hold_test.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { Intl, Math, Date, JSON, console, Float64Array }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['engine.js', 'levels.js', 'scalp.js', 'trend.js', 'lab.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'assets', f), 'utf8'), ctx);
const { LAB, SCALP: SC } = ctx;
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
const t0 = 1797500000 - 1797500000 % 900;
const flat = (n, p = 100) => Array.from({ length: n }, (_, i) => ({ t: t0 + i * 60, o: p, h: p + .3, l: p - .3, c: p }));
const mk = o => LAB.mkRec(Object.assign({ src: 'scalp', key: 'k' + Math.random(), sym: 'XAUUSD', dir: 'buy', e: 100, market: true, sl: 98, t1: 104, t2: 106, t3: 108, sc: 80, t: t0 * 1000, dp: 2, sp: .25 }, o));
const adv = (rec, mins, bars) => { const B = (bars || flat(mins + 2)).slice(0, mins + 2); return LAB.advance(rec, B, { tf: 60, sb: SC.agg(B, 5), stf: 'M5', now: (t0 + mins * 60) * 1000 + 59000 }); };
const up = n => { const b = flat(n); b[5].h = 104.4; b[5].c = 104.2; for (let i = 6; i < 8; i++) Object.assign(b[i], { o: 104, h: 104.4, l: 103.6, c: 104.2 }); for (let i = 8; i < n; i++) { b[i].o = b[i].c = 103.5; b[i].h = 103.8; b[i].l = 103.2; } return b; };

// yangi yozuvlar
const s = mk({}), d = mk({ src: 'intra' });
ok(s.om === 60 && s.pm === 30 && s.p1 === undefined, 'yangi skalp: 60 daqiqa ushlash, 30 daqiqa kutish');
ok(d.om === 240 && d.pm === 120, 'yangi day: 4 soat ushlash, 2 soat kutish');
let a = mk({}); adv(a, 59); ok(a.st === 'open', '59 daqiqada skalp ochiq');
a = mk({}); adv(a, 61); ok(a.st === 'closed' && a.res === 'time' && Math.abs(a.R) < .2, '61 daqiqada skalp bozor narxida yopildi (' + a.res + ', R=' + a.R + ')');
a = mk({}); adv(a, 61, up(70)); ok(a.fl.tp1 && a.st === 'closed' && a.R > .9, 'TP1 olingan skalp ham 60 daqiqada yopiladi, foyda saqlanadi (R=' + a.R + ')');
a = mk({ src: 'intra' }); adv(a, 200); ok(a.st === 'open', 'day 200 daqiqada ochiq'); a = mk({ src: 'intra' }); adv(a, 241); ok(a.st === 'closed' && a.res === 'time', 'day 241 daqiqada yopildi');
a = mk({ market: false, e: 99 }); ok(a.st === 'pending', 'limit kutilmoqda'); adv(a, 31); ok(a.st === 'closed' && a.res === 'exp', 'skalp limiti 30 daqiqada eskirdi');
// eski yozuvlar oʻz qoidasi bilan
const old = o => { const r = mk(o || {}); delete r.om; delete r.pm; return r; };
a = old(); a.p1 = 60; adv(a, 61); ok(a.st === 'closed' && a.res === 'time', 'v50 yozuvi: TP1 ga 60 daqiqada yetmadi → yopildi');
a = old(); a.p1 = 60; adv(a, 70, up(90)); ok(a.fl.tp1 && a.st === 'open', 'v50 yozuvi: TP1 olingan boʻlsa ochiq qoladi');
a = old(); adv(a, 61); ok(a.st === 'open', 'v49 yozuvi 61 daqiqada ochiq'); a = old(); adv(a, 241); ok(a.st === 'closed' && a.res === 'time', 'v49 skalp yozuvi 4 soatda yopiladi');
a = old({ src: 'intra' }); adv(a, 300); ok(a.st === 'open', 'eski day yozuvi 5 soatda ochiq (3 kunlik qoida)');
// qoʻlda ochilgan savdo: vaqt chegarasi xabari
{ const T = { dir: 'buy', e: 100, sl0: 98, sl: 98, t1: 104, t2: 106, opened: t0 * 1000 - 1, mode: 'scalp', st: 'open', fl: {}, part: 0, real: 0, om: 60 }, ev = (m, mode, om) => SC.manage({ ...T, mode, om, fl: {} }, { bars: flat(m + 1), tf: 60, now: (t0 + m * 60) * 1000 }).ev.map(e => e.k);
  ok(!ev(55, 'scalp', 60).includes('tmax') && ev(61, 'scalp', 60).includes('tmax'), 'qoʻlda skalp: 60 daqiqada ogohlantirish'); ok(!ev(200, 'swing', 240).includes('tmax') && ev(241, 'swing', 240).includes('tmax'), 'qoʻlda day: 4 soatda ogohlantirish'); }
// pips chegaralari
{ const L = LAB.limOf('XAUUSD', 'scalp'); ok(L && Math.abs(L.slMax - 6) < 1e-9 && Math.abs(L.tpMax - 20) < 1e-9, 'oltin skalp chegarasi: SL 60, TP 200 pips'); ok(LAB.limOf('EURUSD', 'scalp') === null && LAB.limOf('BTCUSD', 'scalp') === null, 'boshqa instrumentlarda chegara yoʻq');
  let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }; let n = 0, bad = 0, go = 0, cap = 0, nl = 0;
  for (let k = 0; k < 500; k++) { const v = 1 + rnd() * 5, b = []; let p = 3700, dr = 0; for (let i = 0; i < 600; i++) { if (rnd() < .04) dr = (rnd() - .5) * v; const o = p; p += dr + (rnd() - .5) * v; b.push({ t: t0 - (600 - i) * 60, o, h: Math.max(o, p) + rnd() * v * .4, l: Math.min(o, p) - rnd() * v * .4, c: p }); }
    const m15 = SC.agg(b, 15); while (m15.length < 70) m15.unshift({ ...m15[0], t: m15[0].t - 900 });
    const o0 = { spread: .25, kz: false }, r = SC.build(b, m15, { ...o0, lim: L }), q = SC.build(b, m15, o0); if (!r || r.dir === 'none' || r.e == null) continue; n++; const sg = r.dir === 'buy' ? 1 : -1;
    if (r.slc) cap++; if (q && q.e != null && Math.abs(q.e - q.sl) > 6.01) nl++;
    const sl = Math.abs(r.e - r.sl), t = [r.t1, r.t2, r.t3].filter(x => x != null).map(x => (x - r.e) * sg); if (sl > 6.001 || t.some(x => x <= 0 || x > 20.001) || t.some((x, i) => i && x <= t[i - 1])) bad++;
    if (r.state === 'go') { go++; if (Math.abs(r.price - r.sl) > 6.001) bad++; } }
  ok(n > 60 && bad === 0 && cap > 0 && nl > 0, `tasodifiy ${n} rejada SL ≤60 va TP ≤200 pips (tor qilingan ${cap}, bozor kirish ${go}, chegarasiz 60 dan katta ${nl})`); }
console.log(fail ? 'FAILED ' + fail : 'ALL OK'); process.exit(fail ? 1 : 0);
