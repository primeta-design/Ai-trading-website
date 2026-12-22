'use strict';
// Skalp: «TP1 gacha maksimal vaqt» qoidasining dvigatel (LAB.advance: yarim yopish, BE, TP2/TP3) darajasidagi sinovi — xulosa.
// Kirish: scalp_om.js natijalari (BASEONLY=1 P1=60 node research/playbook/scalp_om.js <m1.json> 39600 XAUUSD 0.25 <out.json>) va
// asosiy (cheklovsiz) natijalar (research/reentry_test.js). usage: node p1_summary.js <baseDir> <p1Dir> [p1Tag=60]
const fs = require('fs'), path = require('path');
const BASE = process.argv[2] || '/home/claude/research46/re', P1D = process.argv[3] || '/home/claude/research50/om', TAG = process.argv[4] || '60';
const names = ['jul', 'sep', 'oct'];
const rd = f => JSON.parse(fs.readFileSync(f)).filter(x => x.kind === 'base' && x.st === 'closed' && x.R != null);
const A = [].concat(...names.map(n => rd(path.join(BASE, n + '_025.json')))), B = [].concat(...names.map(n => rd(path.join(P1D, n + '_p1_' + TAG + '.json'))));
const mean = a => a.reduce((s, x) => s + x, 0) / a.length, sd = a => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const st = L => { const R = L.map(x => x.R); return { sum: +R.reduce((s, x) => s + x, 0).toFixed(2), mean: +mean(R).toFixed(4), t: +(mean(R) / (sd(R) / Math.sqrt(R.length))).toFixed(2), sl: L.filter(x => x.res === 'sl').length, tp: L.filter(x => x.res === 'tp1' || x.res === 'tp2').length, time: L.filter(x => x.res === 'time').length }; };
const hold = L => { const h = L.filter(x => x.opened && x.xt).map(x => (x.xt - x.opened) / 6e4).sort((a, b) => a - b); return { n: h.length, mean: +mean(h).toFixed(1), med: +h[h.length >> 1].toFixed(1), p90: +h[Math.floor(h.length * .9)].toFixed(1), gt60: h.filter(x => x > 60).length, gt120: h.filter(x => x > 120).length }; };
const kb = new Map(A.map(x => [x.key, x])), pairs = B.filter(x => kb.has(x.key)).map(x => [kb.get(x.key), x]), d = pairs.map(([a, b]) => b.R - a.R);
const out = { n: A.length, tag: +TAG, base: st(A), p60: st(B), d: { sum: +d.reduce((s, x) => s + x, 0).toFixed(2), mean: +mean(d).toFixed(4), t: +(mean(d) / (sd(d) / Math.sqrt(d.length))).toFixed(2), changed: d.filter(x => Math.abs(x) > 1e-9).length, n: d.length }, hold: { base: hold(A), p60: hold(B) } };
fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'out', 'engine_p1' + (TAG === '60' ? '' : '_' + TAG) + '.json'), JSON.stringify(out));
console.log(JSON.stringify(out));
