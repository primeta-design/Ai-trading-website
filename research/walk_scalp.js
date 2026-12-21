'use strict';
/* Skalp dvigatelini M1 oynada tarixda qadam-baqadam yurgizish — saytdagi LAB.walkScalp bilan aynan bir xil kod.
   node research/walk_scalp.js <boshlanish ISO> <tugash ISO> <chiqish.json>
   Kirish (DATA yoki research/data): m1.json (M1) va M15.json (kontekst) — [[vaqt_sek, open, high, low, close], …] (UTC). Spred 0.25. */
const fs = require('fs'), vm = require('vm'), path = require('path');
const DATA = process.env.DATA || path.join(__dirname, 'data');
const ctx = { Intl, Math, Date, JSON, console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['engine.js', 'scalp.js', 'lab.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'assets', f), 'utf8'), ctx);
const [a, b, out] = process.argv.slice(2);
if (!out) { console.log('ishlatish: node research/walk_scalp.js <boshlanish ISO> <tugash ISO> <chiqish.json>'); process.exit(1); }
const t0 = Date.parse(a) / 1000, t1 = Date.parse(b) / 1000;
const rd = n => JSON.parse(fs.readFileSync(path.join(DATA, n + '.json'))).map(x => ({ t: x[0], o: x[1], h: x[2], l: x[3], c: x[4] }));
const m1 = rd(process.env.M1 || 'm1').filter(x => x.t >= t0 && x.t < t1), m15 = rd('M15').filter(x => x.t >= t0 - 86400 * 8 && x.t < t1 + 3600);
const tt = Date.now();
const rs = ctx.LAB.walkScalp({ M1: m1, M15: m15, fmt: v => (+v).toFixed(2), dp: 2, rn: 5, spread: 0.25, sym: 'XAUUSD' });
fs.writeFileSync(out, JSON.stringify(rs));
console.log('M1', m1.length, 'setap', rs.length, 'yopilgan', rs.filter(r => r.st === 'closed').length, ((Date.now() - tt) / 1000).toFixed(0) + ' s');
