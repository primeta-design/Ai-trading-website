'use strict';
// «Oltin qoʻllanma» kartasi maʼlumotini yasaydi: assets/playbook-data.js (qoʻlda oʻzgartirmang).
// Kirish: out/study.json, out/study_gross.json, out/extra.json, out/extra_gross.json, out/scalp_time.json, (ixtiyoriy) out/engine_p1.json
// Ishga tushirish: node research/playbook/make_card.js
const fs = require('fs'), path = require('path'), O = p => path.join(__dirname, 'out', p);
const rd = (p, opt) => { try { return JSON.parse(fs.readFileSync(O(p))); } catch (e) { if (opt) return null; throw e; } };
const S = rd('study.json'), SG = rd('study_gross.json'), X = rd('extra.json'), XG = rd('extra_gross.json'), T = rd('scalp_time.json'), P1 = rd('engine_p1.json', 1);
const r4 = v => Math.round(v * 1e4) / 1e4, r2 = v => Math.round(v * 100) / 100;
const q = s => s ? { n: s.n, hr: r4(s.hr), m: r4(s.m), t: r2(s.t != null ? s.t : s.m / s.se) } : null;
const dq = d => d ? { m: r4(d.m), t: r2(d.t != null ? d.t : d.m / d.se) } : null;
const L15 = k => S.L[k]['m1.5'], lv = k => { const x = L15(k); return { n: x.a.n, hr: r4(x.a.hr), m: r4(x.a.m), d: dq(x.d), yrs: x.yrs }; };
const eg = k => { const x = S.E[k]; return { n: x.s.n, hr: r4(x.s.hr), be: r4(1 / (1 + x.rr)), rr: r2(x.rr), m: r4(x.s.m), d: dq(x.paired), fill: r4(x.fill / x.cand) }; };
const cnt = [0, 1, 2, 3, 4].map(c => { const x = S.K['c' + c]; return { n: x.s.n, hr: r4(x.s.hr), m: r4(x.s.m), pm: r4(x.s.m - x.paired.m), d: dq(x.paired) }; });
const fl = k => ({ n1: S.K['f_' + k].a.n, m1: r4(S.K['f_' + k].a.m), m0: r4(S.K['f_' + k].b.m), d: dq(S.K['f_' + k].d) });
const PB = {
  v: 1, to: '2026-12-16', bars: S.bars, cost: S.cost,
  td: { a: q(X.U.ema3), b: q(X.U.ema0), d: dq(X.U.emaDiff), early: dq(X.U.early), late: dq(X.U.late), ga: r4(XG.U.ema3.m), gb: r4(XG.U.ema0.m), yrs: Object.fromEntries(Object.entries(X.U.years).map(([y, v]) => [y, r4(v.d)])) },
  bos: { d: dq(X.U.bosDiff) },
  robot: { n: X.robot.all.n, all: q(X.robot.all), a: q(X.robot.ema3), b: q(X.robot.emaLt3), d: dq(X.robot.emaDiff), early: { a: q(X.robot.early3), b: q(X.robot.earlyL) }, late: { a: q(X.robot.late3), b: q(X.robot.lateL) }, kzd: dq(X.robot.kzDiff), both: q(X.robot.both), rest: q(X.robot.rest), bothd: dq(X.robot.bothDiff) },
  snr: { levels: S.counts.levels, events: S.counts.events, h4: { fresh: lv('H4|fresh'), unf: lv('H4|unfresh'), flip: lv('H4|flip'), brk: lv('H4|brk') }, h1: { fresh: lv('H1|fresh'), unf: lv('H1|unfresh'), flip: lv('H1|flip'), brk: lv('H1|brk') } },
  eng: { m15a: eg('M15|1.272'), m15b: eg('M15|1.618'), h1a: eg('H1|1.272'), h1b: eg('H1|1.618') },
  k: { cnt, slope: { b: r4(S.K.slope.b), t: r2(S.K.slope.t) }, ge3: q(S.K.ge3), lt3: q(S.K.lt3), dge3: dq(S.K.dge3), gross: { ge3: r4(SG.K.ge3.m), lt3: r4(SG.K.lt3.m), slope: r4(SG.K.slope.b) }, flags: { htf: fl('htf'), hte: fl('hte'), kz: fl('kz'), lvl: fl('lvl'), ote: fl('ote'), swp: fl('swp') } },
  time: { n: T.n, spr: T.spr, sl: T.sl, g: T.g, be: T.be, caps: T.caps, win: T.win, loss: T.loss, eng: T.eng }
};
if (P1) PB.time.p1 = P1;
const out = path.join(__dirname, '..', '..', 'assets', 'playbook-data.js');
fs.writeFileSync(out, '/* «Oltin qoʻllanma» kartasi maʼlumoti — research/playbook/make_card.js yasagan (qoʻlda oʻzgartirmang). */\nwindow.PLAYBOOK=' + JSON.stringify(PB) + ';\n');
console.log('yozildi', out, fs.statSync(out).size, 'bayt');
