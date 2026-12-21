'use strict';
/* Aniq xarajat hisobi (LAB.swapUnits, LAB.costCalc) testlari — qoʻlda hisoblangan misollar va xossa testlari.
   node research/cost_test.js */
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { Intl, Math, Date, JSON, console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['engine.js', 'scalp.js', 'lab.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'assets', f), 'utf8'), ctx);
const L = ctx.LAB; let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } };
const near = (a, b, e = 1e-9, m = '') => ok(a != null && Math.abs(a - b) <= e, `${m} kutilgan ${b}, chiqdi ${a}`);
const D = s => new Date(s);

// ---- swapUnits (NY vaqti: dekabr = UTC−5, iyul = UTC−4) ----
const T = (iso, n, tr) => L.swapUnits(D(iso), n, tr);
near(T('2026-12-22T15:00:00Z', 0, 'wed'), 0, 0, 'nights 0');
near(T('2026-12-22T15:00:00Z', 1, 'wed'), 1, 0, 'seshanba 10:00, 1 rollover');
near(T('2026-12-22T15:00:00Z', 2, 'wed'), 4, 0, 'seshanba 10:00, 2 rollover = 1 + 3 (chorshanba)');
near(T('2026-12-22T15:00:00Z', 3, 'wed'), 5, 0, '3 rollover = 1+3+1');
near(T('2026-12-22T15:00:00Z', 5, 'wed'), 7, 0, '5 rollover: Se1 Ch3 Pa1 Ju1 Du1 (hafta oxiri yoʻq)');
near(T('2026-12-22T23:00:00Z', 1, 'wed'), 3, 0, 'seshanba 18:00 NY: rollover oʻtib ketdi — keyingisi chorshanba = 3');
near(T('2026-12-25T15:00:00Z', 1, 'wed'), 1, 0, 'juma 10:00, 1 rollover');
near(T('2026-12-25T15:00:00Z', 2, 'wed'), 2, 0, 'juma 10:00, 2 rollover = juma 1 + dushanba 1');
near(T('2026-12-25T23:30:00Z', 1, 'wed'), 1, 0, 'juma 18:30 NY: keyingisi dushanba = 1');
near(T('2026-12-26T17:00:00Z', 1, 'wed'), 1, 0, 'shanba: keyingisi dushanba = 1');
near(T('2026-12-25T15:00:00Z', 1, 'fri'), 3, 0, 'uch baravar kun — juma');
near(T('2026-12-23T15:00:00Z', 1, 'none'), 1, 0, 'uch baravar kun yoʻq: chorshanba = 1');
near(T('2026-07-15T12:00:00Z', 1, 'wed'), 3, 0, 'iyul (EDT) chorshanba 08:00 NY = 3');
near(T('2026-12-23T21:59:00Z', 1, 'wed'), 3, 0, 'chorshanba 16:59 NY: rollover hali oldinda = 3');
near(T('2026-12-23T22:00:00Z', 1, 'wed'), 1, 0, 'chorshanba 17:00 NY: rollover oʻtdi — keyingisi payshanba = 1');
near(T('2026-12-22T15:00:00Z', 2.9, 'wed'), 4, 0, 'kasr kechalar pastga yaxlitlanadi (2)');
near(T('2026-12-22T15:00:00Z', -3, 'wed'), 0, 0, 'manfiy kechalar = 0');

// ---- costCalc: qoʻlda hisoblangan misol (oltin, BUY) ----
const c = L.lotCore(3000, 2995, 3010, 3015, { bal: 1000, rp: 1, cs: 100, q: 1 });
ok(c.ok && Math.abs(c.lot - 0.02) < 1e-12, `lot 0.02, chiqdi ${c.lot}`);
const now = D('2026-12-22T15:00:00Z');                                  // seshanba 10:00 NY → 1 rollover = 1 birlik
const k = L.costCalc(c, { spr: 0.25, comm: 3.5, swl: -60, sws: 5, nights: 1, triple: 'wed', now });
near(k.vlot, 2, 1e-12, 'vlot'); near(k.spread, 0.5, 1e-12, 'spred $'); near(k.commission, 0.14, 1e-12, 'komissiya $'); near(k.swap, -1.2, 1e-12, 'swap $');
near(k.cost, 1.84, 1e-12, 'jami xarajat'); near(k.gross, 10, 1e-12, 'yalpi risk'); near(k.loss, 11.84, 1e-12, 'SL da yoʻqotish'); near(k.costR, 0.184, 1e-12, 'xarajat R');
near(k.be, 3000.92, 1e-9, 'zararsizlik narxi'); near(k.g1, 20, 1e-12, 'TP1 yalpi'); near(k.n1, 18.16, 1e-12, 'TP1 sof'); near(k.n2, 28.16, 1e-12, 'TP2 sof');
near(k.rr1, 18.16 / 11.84, 1e-12, 'sof R:R TP1'); near(k.pbe1, 11.84 / 30, 1e-12, 'kerakli urish foizi TP1'); near(k.share1, 1.84 / 20, 1e-12, 'xarajat ulushi TP1');
// SELL: swap short — tushum
const cs = L.lotCore(3000, 3005, 2990, 2985, { bal: 1000, rp: 1, cs: 100, q: 1 });
const ks = L.costCalc(cs, { spr: 0.25, comm: 3.5, swl: -60, sws: 5, nights: 1, triple: 'wed', now });
near(ks.swap, 0.1, 1e-12, 'short swap tushum'); near(ks.cost, 0.54, 1e-12, 'short xarajat'); near(ks.be, 2999.73, 1e-9, 'short zararsizlik narxi'); near(ks.n1, 19.46, 1e-12, 'short TP1 sof');
// chorshanba kecha: swap uch baravar
const k3 = L.costCalc(c, { spr: 0.25, comm: 0, swl: -60, nights: 1, triple: 'wed', now: D('2026-12-23T15:00:00Z') });
near(k3.units, 3, 0, 'chorshanba = 3'); near(k3.swap, -3.6, 1e-12, 'uch baravar swap $'); near(k3.cost, 0.5 + 3.6, 1e-12, 'uch baravar jami');
// xarajatsiz holat: faqat spred 0 → hamma narsa yalpi bilan bir xil
const k0 = L.costCalc(c, { now });
near(k0.cost, 0, 1e-12, 'xarajat 0'); near(k0.be, c.E, 1e-12, 'zararsizlik = kirish'); near(k0.rr1, c.rr1, 1e-12, 'R:R = yalpi R:R'); near(k0.pbe1, 1 / (1 + c.rr1), 1e-12, 'urish foizi = 1/(1+R)');
// notoʻgʻri holatlar
ok(L.costCalc({ ok: false }, {}).ok === false, 'ok=false → ok=false'); ok(L.costCalc(null, {}).ok === false, 'null');
const bad = L.lotCore(3000, 2995, 2990, 2985, { bal: 1000, rp: 1, cs: 100, q: 1 });   // TP1 notoʻgʻri tomonda
const kb = L.costCalc(bad, { spr: 0.25, now }); ok(kb.pbe1 === null && kb.n1 < 0, 'TP notoʻgʻri tomonda: urish foizi yoʻq, sof foyda manfiy');
// swap tushumi xarajatdan katta boʻlsa — xarajat manfiy, zararsizlik narxi kirishdan pastda (BUY)
const kc = L.costCalc(c, { spr: 0.1, swl: 200, nights: 1, triple: 'none', now }); ok(kc.cost < 0 && kc.be < c.E, 'swap tushumi: zararsizlik narxi kirishdan past');

// ---- xossa testlari (tasodifiy kirishlar) ----
let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
let worst = 0, n = 0;
for (let i = 0; i < 4000; i++) {
  const buy = rnd() < .5, E = 1000 + rnd() * 4000, dist = 0.5 + rnd() * 30, s = buy ? 1 : -1;
  const SL = E - s * dist, T1 = E + s * dist * (0.5 + rnd() * 3), T2 = E + s * dist * (1 + rnd() * 4);
  const cc = L.lotCore(E, SL, T1, T2, { bal: 500 + rnd() * 20000, rp: 0.25 + rnd() * 2, cs: 100, q: 1 }); if (!cc.ok) continue;
  const kk = L.costCalc(cc, { spr: rnd() * 1.2, comm: rnd() * 8, swl: -rnd() * 100, sws: (rnd() - .5) * 60, nights: Math.floor(rnd() * 5), triple: ['wed', 'fri', 'none'][Math.floor(rnd() * 3)], now: new Date(Date.UTC(2026, Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 28), Math.floor(rnd() * 24))) });
  n++;
  // 1) zararsizlik narxida sof natija 0
  worst = Math.max(worst, Math.abs((kk.be - cc.E) * s * kk.vlot - kk.cost));
  // 2) loss = gross + cost; sof = yalpi − xarajat
  worst = Math.max(worst, Math.abs(kk.loss - kk.gross - kk.cost), Math.abs(kk.n1 - (kk.g1 - kk.cost)));
  // 3) kerakli urish foizida kutilgan qiymat 0
  if (kk.pbe1 != null) worst = Math.max(worst, Math.abs(kk.pbe1 * kk.n1 - (1 - kk.pbe1) * kk.loss));
  // 4) spredning narx-ekvivalenti zararsizlik masofasidan kam emas (swap tushumi boʻlmasa)
  if (kk.swap <= 0 && (kk.be - cc.E) * s < -1e-9) { fail++; console.log('FAIL zararsizlik narxi kirishdan noqulay tomonda emas'); break }
}
ok(n > 3500 && worst < 1e-7, `xossa testlari: ${n} ta, eng katta xato ${worst}`);
console.log(`cost_test: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
