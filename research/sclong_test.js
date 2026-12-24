'use strict';
// v61: skalping qoidasining uzoq tekshiruvi (research/scalp3y/scan.js) testlari. node research/sclong_test.js
const SC = require('./scalp3y/sc62'), SL = require('./scalp3y/scan'), { LAB } = require('../lib/brain').loadLibs();
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) ok++; else { bad++; console.log('XATO', n, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, gs = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(6.283185 * rnd());
/* soxta narx: 5 soniyalik yurish, juma 21:55 UTC dan yakshanba 23:00 gacha yopiq; S5 va M1 bir xil yoʻldan */
const T0 = Date.UTC(2024, 0, 2) / 1e3, NOWT = T0 + 40 * 86400, S5 = new Map(), M1 = []; { let p = 2063; for (let m = T0; m < NOWT; m += 60) { const d = new Date(m * 1e3), wd = d.getUTCDay(), h = d.getUTCHours() + d.getUTCMinutes() / 60; if ((wd === 5 && h >= 21.9) || wd === 6 || (wd === 0 && h < 23)) continue; const o = p; let hi = p, lo = p; for (let k = 0; k < 12; k++) { const a = p; p = Math.max(1900, p + gs() * .12); const x = [a, Math.max(a, p) + .02, Math.min(a, p) - .02, p]; S5.set(m + k * 5, x); hi = Math.max(hi, x[1]); lo = Math.min(lo, x[2]); } M1.push([m, o, hi, lo, p]); } }
const SP = .3, k = v => Math.round(v * 1000), rw = (t, o, h, l, c) => { const B = [k(o - SP / 2), k(h - SP / 2), k(l - SP / 2), k(c - SP / 2)]; return [t, ...B, 300, 300, 300, 300, 5]; };
let calls = 0, boom = 0; const oanda = { page: async (s, g, o) => { calls++; if (boom && calls === boom) throw new Error('uzildi'); if (g === 'M1') { const i = M1.findIndex(b => b[0] >= o.from); return { rows: i < 0 ? [] : M1.slice(i, i + o.n).map(b => rw(...b)) }; } const R = []; for (let t = o.to - 5; R.length < o.n && t > o.to - 3600; t -= 5) if (S5.has(t)) R.push(rw(t, ...S5.get(t))); return { rows: R.reverse() }; } };
const mkdb = () => { const kv = new Map(); return { kv, kvGet: async a => (kv.has(a) ? JSON.parse(kv.get(a)) : null), kvSet: async (a, v) => { kv.set(a, JSON.stringify(v)); } }; };
(async () => {
  /* 1) sim = SC.step (saytdagi qoida) */
  let same = 0, tot = 0; for (let n = 0; n < 300; n++) { const i = Math.floor(rnd() * (M1.length - 500)), s = rnd() < .5 ? 1 : -1, P = M1.slice(i, i + 400).map(b => ({ t: b[0], d: 60, o: b[1], h: b[2], l: b[3], c: b[4], sp: 3 })), r = SC.open({ L: 2050, s }, P[0].o, P[0].t * 1e3, {}); for (const q of P) if (SC.step(r, q.h, q.l, q.c, (q.t + q.d) * 1e3) === 'x') break; const v = SL.sim(P, s, SL.PL.b); if (r.st !== 'closed') continue; tot++; if (v && Math.abs(v.p - r.p) <= .25) same++; }
  T('sim va SC.step bir xil natija beradi', tot > 250 && same === tot, [same, tot]);
  { const P = (o, h, l, c, i) => ({ t: 1e9 + i * 60, d: 60, o, h, l, c, sp: 3 }), v = SL.sim([P(2000, 2002.1, 1999.9, 2002, 0), P(2002, 2002, 1999.9, 2000, 1)], 1, SL.PL.a); T('⅓ rejasi: +4.2 pips', v && Math.abs(v.p - 4.1667) < 1e-3, v); const w = SL.sim([P(2000, 2001, 1989.9, 1990, 0)], 1, SL.PL.n); T('qulfsiz reja: SL −102.5', w && Math.abs(w.p + 102.5) < 1e-6 && Math.abs(w.r + 103) < 1e-6, w); }
  /* 2) uzluksiz va uzilib davom etgan hisob bir xil */
  const A = mkdb(), a = SL.make({ db: A, oanda, LAB, log: () => {} }); T('oxirigacha yurdi', await a.start(NOWT * 1e3) === 1); const za = A.kvGet && (await A.kvGet('sc_long')).z, n1 = calls;
  const B = mkdb(); calls = 0; boom = Math.floor(n1 * .6); let b = SL.make({ db: B, oanda, LAB, log: () => {} }); const r1 = await b.start(NOWT * 1e3); boom = 0; b = SL.make({ db: B, oanda, LAB, log: () => {} }); const r2 = await b.start(NOWT * 1e3), zb = (await B.kvGet('sc_long')).z; T('uzilib, bazadan davom etsa — natija bir xil', r1 === -1 && r2 === 1 && JSON.stringify(za) === JSON.stringify(zb), [r1, r2, Object.keys(za).length, Object.keys(zb).length]);
  T('tugagach qayta hisoblanmaydi', await b.start(NOWT * 1e3) === 0);
  const nb = Object.entries(za).filter(([q]) => /^b\|/.test(q)).reduce((x, [, v]) => x + v[0], 0), nm = Object.entries(za).filter(([q]) => /^m\|/.test(q)).reduce((x, [, v]) => x + v[0], 0); T('hisob mavjud', nb > 5 && nm > nb, [nb, nm]);
  /* 3) tasodifiy yurishda ustunlik chiqmasligi kerak: oʻrtacha ≈ −xarajat */
  { let n = 0, p = 0; for (const q in za) if (/^m\|/.test(q)) { n += za[q][0]; p += za[q][2]; } T('tasodifiy yurishda katta «foyda» yoʻq', Math.abs(p / n + 2.5) < 14, [n, p / n]); }
  console.log(`sclong_test: ${ok} PASS, ${bad} FAIL (m ${nm}, b ${nb}, sahifa ${n1})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('XATO', e); process.exit(1); });
