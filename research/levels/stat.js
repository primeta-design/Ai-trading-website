'use strict';
// level_react.js natijasidan (ev.bin) saytga kiradigan jadval: har daraja turi uchun «birinchi tegishda qaytish» ulushi.
// Qaytish = narx darajadan 1 ATR teskari ketmasdan oldin 1 ATR qaytgan (qaror topilgan hodisalar ichida). CI — kun boʻyicha klaster bootstrap (95%).
const fs = require('fs');
const path = require('path');
const DIR = (process.argv[2] || (process.env.OUT || (process.env.DATA || '.') + '/out')) .replace(/\/?$/, '/');
const OUT = process.argv[3] || DIR + 'stat.json';   // assets/levels.js dagi STAT jadvali shundan olingan
const ld = require(path.join(__dirname, 'evload.js'));
const { E, n, FAM, SUB } = ld.load(DIR);
const FR = FAM.indexOf('fibret'), FE = FAM.indexOf('fibext'), SW = FAM.indexOf('swing'), RN = FAM.indexOf('round'), RF = FAM.indexOf('ref'), NU = FAM.indexOf('null');
const TFN = ['M15', 'H1', 'H4'];
const G = new Map();
const add = (k, e) => { let a = G.get(k); if (!a) G.set(k, a = []); a.push(e); };
const STDR = new Set(['0.236', '0.382', '0.5', '0.618', '0.705', '0.786']), STDE = new Set(['1', '1.272', '1.618', '2', '2.618']);
for (let e = 0; e < n; e++) {
  const f = E.fam[e], s = SUB[E.sub[e]], tf = TFN[E.tfn[e]];
  if (f === FR && tf !== 'M15' && STDR.has(s)) add('fibret|' + tf + '|' + s, e);
  else if (f === FE && tf !== 'M15' && STDE.has(s)) add('fibext|' + tf + '|' + s, e);
  else if (f === SW && tf !== 'M15') { add('swing|' + tf + '|' + s[0], e); if (s[1] !== '0') add('swing|' + tf + '|' + s[0] + '+', e); }
  else if (f === RN && (s === 'r50' || s === 'r100')) add('round|' + s, e);
  else if (f === RF && s !== 'PDM') add('ref|' + s, e);
  else if (f === NU) add('null|' + tf, e);
  if (f !== NU && E.std[e] && tf !== 'M15') add('cf|' + tf + '|' + Math.min(3, E.cf[e]), e);
  if (f === NU && tf !== 'M15') add('cfnull|' + tf + '|' + Math.min(3, E.cf[e]), e);
}
function boot(idx, B = 400) {
  const days = new Map();
  for (const e of idx) { const r = E.b1[e]; if (!r) continue; const d = E.day[e]; let q = days.get(d); if (!q) days.set(d, q = [0, 0]); if (r === 1) q[0]++; else q[1]++; }
  const arr = [...days.values()], K = arr.length; if (K < 8) return [NaN, NaN];
  let s = 424242; const rr = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const res = []; for (let b = 0; b < B; b++) { let u = 0, v = 0; for (let k = 0; k < K; k++) { const q = arr[Math.floor(rr() * K)]; u += q[0]; v += q[1]; } res.push(u / Math.max(1, u + v)); }
  res.sort((a, b) => a - b); return [res[Math.floor(B * 0.025)], res[Math.floor(B * 0.975)]];
}
const out = {};
for (const [k, idx] of G) {
  if (idx.length < 30) continue;
  let b = 0, kk = 0, mf = 0; const ms = [];
  for (const e of idx) { if (E.b1[e] === 1) b++; else if (E.b1[e] === -1) kk++; mf += E.mfeS[e]; ms.push(E.mfeS[e]); }
  ms.sort((a, c) => a - c);
  const ci = idx.length >= 120 ? boot(idx) : [NaN, NaN], r = x => Math.round(x * 1000) / 1000;
  out[k] = [idx.length, r(b / Math.max(1, b + kk)), Number.isNaN(ci[0]) ? null : r(ci[0]), Number.isNaN(ci[1]) ? null : r(ci[1]), Math.round(mf / idx.length * 100) / 100, Math.round(ms[ms.length >> 1] * 100) / 100];
}
fs.writeFileSync(OUT, JSON.stringify(out));
for (const k of Object.keys(out).sort()) console.log(k.padEnd(18), JSON.stringify(out[k]));
