// v50: «TP1 ga yetish muddati» (EXPM.scalp[2]) birlik testi — LAB.mkRec / LAB.advance.
// Tekshiriladi: (1) yangi skalp yozuvi p1=60 oladi, swing — olmaydi; (2) 60 daqiqada TP1 yoʻq → 'time' bilan yopiladi;
// (3) TP1 olingan savdo 60 daqiqadan keyin ham ochiq qoladi (qolgan qismi oʻz yoʻli bilan); (4) p1 yoʻq (eski) yozuv yopilmaydi;
// (5) 59 daqiqada hali ochiq; (6) kutilayotgan limit 30 daqiqada eskiradi (oʻzgarmagan).
const fs = require('fs'), vm = require('vm');
const ctx = { Intl, Math, Date, JSON, console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['engine.js', 'levels.js', 'scalp.js', 'lab.js']) vm.runInContext(fs.readFileSync(require('path').join(__dirname, '..', 'assets', f), 'utf8'), ctx);
const { LAB, SCALP: SC } = ctx;
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m) } else console.log('ok  ', m) };
const t0 = 1797500000 - 1797500000 % 60;      // sekund
const flat = (n, p = 100) => { const b = []; for (let i = 0; i < n; i++) b.push({ t: t0 + i * 60, o: p, h: p + .3, l: p - .3, c: p }); return b };
const mk = (o) => LAB.mkRec(Object.assign({ src: 'scalp', key: 'k' + Math.random(), sym: 'XAUUSD', dir: 'buy', e: 100, market: true, sl: 98, t1: 104, t2: 106, t3: 108, sc: 80, t: t0 * 1000, dp: 2, sp: 0.25 }, o));
const adv = (rec, mins, bars) => { const B = (bars || flat(mins + 2)).slice(0, mins + 2); return LAB.advance(rec, B, { tf: 60, sb: SC.agg(B, 5), stf: 'M5', now: (t0 + mins * 60) * 1000 + 59000 }) };

// (1)
const rs = mk({}), rw = mk({ src: 'intra' });
ok(rs.p1 === 60, 'yangi skalp yozuvida p1 = 60 (' + rs.p1 + ')');
ok(rw.p1 === undefined, 'intraday yozuvida p1 yoʻq');
ok(LAB.EXPM.scalp[2] === 60 && LAB.EXPM.swing[2] === 0, 'EXPM.scalp[2]=60, swing[2]=0');
// (5) 59 daqiqada ochiq
let a = mk({}); adv(a, 59); ok(a.st === 'open', '59 daqiqada hali ochiq (' + a.st + ')');
// (2) 61 daqiqada yopiladi
a = mk({}); adv(a, 61);
ok(a.st === 'closed' && a.res === 'time', '61 daqiqada TP1 yoʻq → time bilan yopildi (' + a.st + '/' + a.res + ')');
ok(Number.isFinite(a.R) && Math.abs(a.R) < .2, 'yopilish natijasi kirish narxiga yaqin R=' + a.R + ' (spred ayirilgan)');
// (4) eski yozuv (p1 yoʻq) — yopilmaydi
a = mk({}); delete a.p1; adv(a, 61); ok(a.st === 'open', 'p1 yoʻq (eski) yozuv 61 daqiqada ochiq qoladi (' + a.st + ')');
// (3) TP1 olingan savdo yopilmaydi: avval narx TP1 (104) ga chiqadi, soʻng yassi
a = mk({}); const up = flat(70); for (let i = 5; i < 8; i++) { up[i].h = 104.4; up[i].c = 104.2 } for (let i = 8; i < 70; i++) { up[i].o = up[i].c = 103.5; up[i].h = 103.8; up[i].l = 103.2 }
adv(a, 66, up); ok(a.fl && a.fl.tp1, 'TP1 olindi'); ok(a.st === 'open' || a.res !== 'time', 'TP1 olingach 66 daqiqada «time» bilan yopilmadi (' + a.st + '/' + a.res + ')');
// (6) kutilayotgan limit eskirishi
a = mk({ market: false, e: 99 }); ok(a.st === 'pending', 'limit kutilmoqda'); adv(a, 31); ok(a.st === 'closed' && a.res === 'exp', '30 daqiqadan keyin limit eskirdi (' + a.res + ')');
console.log(fail ? 'FAILED ' + fail : 'ALL OK'); process.exit(fail ? 1 : 0);
