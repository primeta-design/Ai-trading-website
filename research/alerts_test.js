'use strict';
// v49: LAB.newAlerts testi — «Yangi setap» xabari har bir signal uchun BIR marta (Signallar tabiga kirmasdan ham qayta chiqmaydi).
// Sabab: oldin «koʻrildi» belgisi faqat Signallar tabida yangilanardi, shu sababli Skalping tabida #108 har 2 daqiqada qayta eslatilgan (17:51, 17:57, 18:01).
const fs = require('fs'), vm = require('vm');
const REPO = __dirname + '/..';
const ctx = { Intl, Math, Date, JSON, console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['engine.js', 'scalp.js', 'lab.js']) vm.runInContext(fs.readFileSync(REPO + '/assets/' + f, 'utf8'), ctx);
const L = ctx.LAB;
let ok = 0, bad = 0; const T = (c, m) => { if (c) ok++; else { bad++; console.log('FAIL', m); } };
const mk = (o) => Object.assign({ id: 1, src: 'scalp', sym: 'XAUUSD', key: 'buy|1|2', dir: 'buy', sc: 80 }, o);
const P = { thr: 60, sthr: 75, rep: new Set() };

// 1) Asosiy xato: Skalping tabida (seen oʻzgarmaydi) bir xil roʻyxat har 2 daqiqada keladi — faqat birinchi marta xabar berilsin
{
  const list = [mk({ id: 108 }), mk({ id: 105, key: 'a', sc: 90 })];
  let seen = 108 - 1, al = 0, shown = [];                       // foydalanuvchi #107 gacha koʻrgan, Signallar tabiga kirmaydi
  for (let poll = 0; poll < 6; poll++) {                          // 6 ta navbatdagi fon soʻrovi (har 2 daqiqada)
    const q = L.newAlerts(list, Object.assign({ seen, al }, P)); shown.push(...q.n.map(x => x.id)); al = q.al;
  }
  T(shown.length === 1 && shown[0] === 108, 'Skalping tabida #108 faqat bir marta xabar beradi, chiqdi: ' + JSON.stringify(shown));
  T(al === 108, 'xabar berilgan chegara 108 ga koʻtarildi');
}
// 2) Yangi signal (109) kelsa — yana bir marta; eskisi (108) qaytmaydi
{
  let al = 108; const seen = 107;
  const q1 = L.newAlerts([mk({ id: 109, key: 'k109' }), mk({ id: 108 })], Object.assign({ seen, al }, P));
  T(q1.n.length === 1 && q1.n[0].id === 109 && q1.al === 109, '109 yangi — xabar beradi, 108 qaytmaydi');
  const q2 = L.newAlerts([mk({ id: 109, key: 'k109' }), mk({ id: 108 })], Object.assign({ seen, al: q1.al }, P));
  T(q2.n.length === 0, '109 ham ikkinchi marta chiqmaydi');
}
// 3) Signallar tabida koʻrilgan (seen) id ham xabar bermaydi; al < seen boʻlsa seen hisobga olinadi
{
  const q = L.newAlerts([mk({ id: 108 })], Object.assign({ seen: 108, al: 0 }, P));
  T(q.n.length === 0, 'koʻrilgan (seen) signal xabar bermaydi');
}
// 4) takroriy (dup) va mantiqsiz (bad) signal xabar bermaydi, lekin chegara oshadi (keyingi soʻrovda qaytmaydi)
{
  const list = [mk({ id: 110, dup: true }), mk({ id: 109, bad: true, key: 'b' }), mk({ id: 108, key: 'c' })];
  const q = L.newAlerts(list, Object.assign({ seen: 107, al: 0 }, P));
  T(q.n.length === 1 && q.n[0].id === 108, 'faqat mustaqil signal: ' + JSON.stringify(q.n.map(x => x.id)));
  T(q.al === 110, 'chegara eng oxirgi id (110) ga koʻtariladi');
}
// 5) ball chegarasi: skalp uchun sthr, day uchun thr; oʻz qurilmasi yozgan kalit (rep) xabar bermaydi
{
  const list = [mk({ id: 120, sc: 70 }), mk({ id: 119, src: 'intra', sc: 70, key: 'd' }), mk({ id: 118, src: 'intra', sc: 50, key: 'e' }), mk({ id: 117, key: 'rep1', sc: 99 })];
  const q = L.newAlerts(list, { seen: 100, al: 0, thr: 60, sthr: 75, rep: new Set(['scalp|XAUUSD|rep1']) });
  T(q.n.length === 1 && q.n[0].id === 119, 'skalp 70<75 xabar yoʻq, day 70≥60 bor, day 50<60 yoʻq, rep yoʻq: ' + JSON.stringify(q.n.map(x => x.id)));
}
// 6) ketma-ket koʻp yangi signal: eng koʻpi 3 ta (yangisi birinchi), lekin hammasi «xabar berilgan» hisoblanadi
{
  const list = [5, 4, 3, 2, 1].map(i => mk({ id: 200 + i, key: 'k' + i }));
  const q = L.newAlerts(list, Object.assign({ seen: 200, al: 0 }, P));
  T(q.n.length === 3 && q.n[0].id === 205 && q.al === 205, 'eng koʻpi 3 ta, chegara 205: ' + JSON.stringify(q.n.map(x => x.id)));
  const q2 = L.newAlerts(list, Object.assign({ seen: 200, al: q.al }, P));
  T(q2.n.length === 0, 'qolgan 2 tasi keyin qaytmaydi');
}
// 7) boʻsh / notoʻgʻri kiritishlar xato bermaydi
{
  T(L.newAlerts([], Object.assign({ seen: 5, al: 0 }, P)).n.length === 0, 'boʻsh roʻyxat');
  T(L.newAlerts(null, Object.assign({ seen: 5, al: 0 }, P)).n.length === 0, 'null roʻyxat');
  T(L.newAlerts([mk({ id: 9 })], { seen: 5, al: 0 }).n.length === 1, 'chegaralarsiz (thr yoʻq) ham ishlaydi');
}
console.log(bad ? `XATO: ${bad} ta, oʻtdi ${ok}` : `OK: ${ok} ta tekshiruv oʻtdi`);
process.exit(bad ? 1 : 0);
