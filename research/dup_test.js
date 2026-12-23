'use strict';
// v44: LAB.dupMark / badRec / counted testi (sintetik holatlar). Ixtiyoriy: jurnal fayli (id|src|sym|d|sc|st|res|R|e|sl0|t1|t2|t|opened|xt …) berilsa, u ham hisoblanadi.
// Ishga tushirish: node research/dup_test.js [jurnal.psv]
const fs = require('fs'), vm = require('vm'), path = require('path');
const REPO = path.join(__dirname, '..');
const ctx = { Intl, Math, Date, JSON, console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['engine.js', 'scalp.js', 'lab.js']) vm.runInContext(fs.readFileSync(REPO + '/assets/' + f, 'utf8'), ctx);
const L = ctx.LAB;
let ok = 0, bad = 0; const T = (c, m) => { if (c) ok++; else { bad++; console.log('FAIL', m); } };
const H = 3600e3;
const mk = (o) => Object.assign({ src: 'intra', sym: 'XAUUSD', dir: 'buy', key: 'k', e: 3700, sl0: 3680, sl: 3680, t1: 3740, created: 0, st: 'pending' }, o);

// --- sintetik: takror qoidasi ---
{
  const a = mk({ id: 1, created: 1 * H, st: 'open', opened: 1 * H, eng: 'trend' }), b = mk({ id: 2, created: 2 * H, st: 'open', opened: 2 * H, eng: 'trend', pl: 'q' }), c = mk({ id: 3, created: 3 * H, eng: 'trend', pl: 'b' });
  const dp = L.dupMark([a, b, c]); T(!dp.has(a) && !dp.has(b) && dp.has(c), 'v56: eski qoidadan qolgan ochiq savdo yangi qoida signalini takror qilmaydi; yangi qoida ichida — takror');
}
{
  const a = mk({ id: 1, created: 1 * H, st: 'open', opened: 1 * H }), b = mk({ id: 2, created: 2 * H });                       // a faol, b shu yoʻnalishda — takror
  const dp = L.dupMark([a, b]); T(!dp.has(a) && dp.has(b), 'faol signal bor paytda yozilgan shu yoʻnalishdagi signal takror');
}
{
  const a = mk({ id: 1, created: 1 * H, st: 'closed', opened: 1 * H, xt: 2 * H }), b = mk({ id: 2, created: 3 * H });             // a yopilgan, keyin b — mustaqil
  const dp = L.dupMark([a, b]); T(dp.size === 0, 'oldingi signal yopilgandan keyin yozilgani takror emas');
}
{
  const a = mk({ id: 1, created: 1 * H }), b = mk({ id: 2, created: 2 * H, dir: 'sell', e: 3700, sl0: 3720, sl: 3720, t1: 3660 });  // qarama-qarshi yoʻnalish
  const c = mk({ id: 3, created: 2 * H, sym: 'EURUSD', e: 1.1, sl0: 1.09, sl: 1.09, t1: 1.12 }), d = mk({ id: 4, created: 2 * H, src: 'scalp', e: 3700, sl0: 3696, sl: 3696, t1: 3704 });
  T(L.dupMark([a, b, c, d]).size === 0, 'boshqa yoʻnalish / instrument / manba takror emas');
}
{
  const a = mk({ id: 1, created: 1 * H }), b = mk({ id: 2, created: 2 * H }), c = mk({ id: 3, created: 3 * H });                 // a faol; b va c — takror (b takror boʻlsa ham c a ga qarab takror)
  const dp = L.dupMark([c, a, b]); T(!dp.has(a) && dp.has(b) && dp.has(c), 'tartib kirishga bogʻliq emas (created boʻyicha saralanadi), zanjirdagi hammasi takror');
}
{
  const a = mk({ id: 1, created: 1 * H, st: 'closed', opened: 1 * H, xt: 5 * H }), b = mk({ id: 2, created: 2 * H }), c = mk({ id: 3, created: 6 * H });
  const dp = L.dupMark([a, b, c]); T(dp.has(b) && !dp.has(c), 'takror a yopilguncha davom etadi, undan keyingisi mustaqil');
}
{
  const a = mk({ id: 1, created: 1 * H }), b = mk({ id: 2, created: 2 * H, dup: 1 });                                            // saqlangan dup bayrogʻi doim kuchda
  T(L.dupMark([b]).has(b) && !L.dupMark([a]).has(a), 'saqlangan dup bayrogʻi hisobga olinadi');
}
// --- badRec ---
T(L.badRec(mk({ src: 'scalp', sym: 'EURUSD', e: 1.1, sl0: 1.08, sl: 1.08, t1: 1.14 })) === true, 'skalp: EURUSD SL 1.8% — mantiqsiz');
T(L.badRec(mk({ src: 'scalp', sym: 'XAUUSD', e: 3670, sl0: 3664, sl: 3664, t1: 3676 })) === false, 'skalp: oltin SL 0.16% — joyida');
T(L.badRec(mk({ sym: 'ETHUSD', e: 3000, sl0: 2900, sl: 2900, t1: 3200 })) === false, 'kunlik: ETH SL 3.3% — joyida');
T(L.badRec(mk({ sym: 'EURUSD', e: 1.1, sl0: 1.1, sl: 1.1, t1: 1.12 })) === true, 'SL = kirish (R=0) — mantiqsiz');
T(L.badRec(mk({ sym: 'XAUUSD', e: 3700, sl0: 3680, sl: 3680, t1: 3700.5 })) === true, 'TP1 masofasi 0.025R — mantiqsiz');
T(L.badRec(mk({ sym: 'XAUUSD', e: 3700, sl0: 3680, sl: 3680, t1: 3900 })) === true, 'TP1 masofasi 10R — mantiqsiz');
T(L.badRec(mk({ sym: 'EURUSD', e: 1.1, sl0: 1.09, sl: 1.09, t1: 1.12 })) === false, 'kunlik EURUSD 0.9% SL, TP1=2R — joyida');
// --- counted ---
{
  const a = mk({ id: 1, created: 1 * H }), b = mk({ id: 2, created: 2 * H }), g = mk({ id: 3, src: 'scalp', sym: 'EURUSD', e: 1.1, sl0: 1.08, sl: 1.08, t1: 1.14, created: 9 * H });
  const c = L.counted([a, b, g]); T(c.length === 1 && c[0] === a, 'counted: takror va mantiqsiz chiqarib tashlanadi');
}

// --- ixtiyoriy jurnal (hisobot: nechta takror, mustaqil natija) ---
if (process.argv[2]) {
  const n = v => v === '' ? null : +v;
  const recs = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n').slice(1).map(l => {
    const a = l.split('|');
    return { id: +a[0], src: a[1] === 'S' ? 'scalp' : 'intra', sym: a[2], dir: a[3] === 'b' ? 'buy' : 'sell', sc: +a[4], st: a[5] === 'c' ? 'closed' : 'open', res: a[6] || null, R: n(a[7]), e: n(a[8]), sl0: n(a[9]), sl: n(a[9]), t1: n(a[10]), t2: n(a[11]), created: +a[12] * 1000, t: +a[12] * 1000, opened: n(a[13]) != null ? n(a[13]) * 1000 : null, xt: n(a[14]) != null ? n(a[14]) * 1000 : null, key: 'k' + a[0] };
  });
  const dp = L.dupMark(recs), bd = recs.filter(r => L.badRec(r)), cnt = L.counted(recs);
  console.log('jami', recs.length, 'takror', dp.size, 'mantiqsiz', bd.map(r => r.id).join(',') || '—', 'hisobda', cnt.length);
  const S0 = L.summary(recs.filter(r => !L.badRec(r))), S1 = L.summary(cnt);
  console.log('xom ', S0.all.n, S0.all.done, S0.all.plus, S0.all.minus, S0.all.sum.toFixed(2), '| mustaqil', S1.all.n, S1.all.done, S1.all.plus, S1.all.minus, S1.all.sum.toFixed(2));
}
console.log(bad ? 'FAIL ' + bad : 'OK', 'PASS', ok);
process.exit(bad ? 1 : 0);
