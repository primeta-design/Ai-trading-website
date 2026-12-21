'use strict';
/* Robotning kun ichi (M15) dvigatelini tarixda qadam-baqadam yurgizish — saytdagi LAB.walkIntra bilan aynan bir xil kod.
   node research/walk_gold.js <chiqish.json> [boshlanish ISO] [tugash ISO]
   Kirish (DATA yoki research/data): M15.json, H1.json, H4.json — har biri [[vaqt_sek, open, high, low, close], …] (UTC). Spred: INS.XAUUSD (0.25). */
const fs = require('fs'), vm = require('vm'), path = require('path');
const DATA = process.env.DATA || path.join(__dirname, 'data');
const ctx = { Intl, Math, Date, JSON, console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['engine.js', 'scalp.js', 'lab.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'assets', f), 'utf8'), ctx);
const rd = n => JSON.parse(fs.readFileSync(path.join(DATA, n + '.json'))).map(x => ({ t: x[0], o: x[1], h: x[2], l: x[3], c: x[4] }));
const [out, a0, a1] = process.argv.slice(2);
if (!out) { console.log('ishlatish: node research/walk_gold.js <chiqish.json> [boshlanish ISO] [tugash ISO]'); process.exit(1); }
const t0 = a0 ? Date.parse(a0) / 1000 : 0, t1 = a1 ? Date.parse(a1) / 1000 : 1e12;
const M15 = rd('M15'), H1 = rd('H1'), H4 = rd('H4');
// oldingi tarix (isinish uchun 400 sham) bilan boshlanadi, tugash kunidan keyin kamida 12 kun yopilish uchun qoladi
const i0 = Math.max(0, M15.findIndex(b => b.t >= t0) - 400);
const sl = M15.filter(b => b.t < t1 + 86400 * 12).slice(i0);
const from = sl.findIndex(b => b.t >= t0);
const tt = Date.now();
const recs = ctx.LAB.walkIntra({ M15: sl, H1, H4, fmt: v => String(v), dp: 2, sym: 'XAUUSD', from: Math.max(120, from) });
const keep = recs.filter(r => r.t / 1000 < t1);
fs.writeFileSync(out, JSON.stringify(keep));
console.log('setap', keep.length, 'yopilgan', keep.filter(r => r.st === 'closed').length, ((Date.now() - tt) / 1000).toFixed(0) + ' s');
