'use strict';
// v59: KUCHLI signal ($100 daraja yorilishi) — birlik testlari. node research/rounds_test.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { Intl, Math, Date, JSON, console, Float64Array }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['engine.js', 'levels.js', 'scalp.js', 'trend.js', 'lab.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'assets', f), 'utf8'), ctx);
const { TREND: T, LAB } = ctx;
let fail = 0, n = 0; const ok = (c, m, x) => { n++; if (!c) { fail++; console.log('FAIL', m, x === undefined ? '' : JSON.stringify(x)); } };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e, NOW = Date.UTC(2026, 11, 16, 14) / 1e3;   // chorshanba 14:00 UTC
/* yassi M5 tarix: narx p atrofida, belgilangan indekslarda boshqa narxga tegadi */
const flat = (cnt, p, hits = {}) => Array.from({ length: cnt }, (_, i) => { const h = hits[i]; return { t: NOW - (cnt - i) * 300, o: p, h: Math.max(p + 1, h || 0), l: Math.min(p - 1, h || 1e9), c: p }; });

// 1) hit: narx darajaga yetdimi
ok(T.hit(3599.9, 3600, 3599.5).L === 3600 && T.hit(3599.9, 3600, 3599.5).s === 1, 'pastdan 3600 — BUY');
ok(T.hit(3600.1, 3600.3, 3600).L === 3600 && T.hit(3600.1, 3600.3, 3600).s === -1, 'yuqoridan 3600 — SELL');
ok(T.hit(3550, 3599.9, 3500.1) === null, 'daraja orasida — signal yoʻq'); ok(T.hit(3600, 3600.5, 3599.5) === null, 'aynan darajada turgan narx qayta «kesmaydi»'); ok(T.hit(0, 1, 0) === null && T.hit(null, 1, 0) === null, 'oldingi narx nomaʼlum');
// 2) rounds: yaqin darajalar, yosh va «kuchli» holati
{ const B = flat(500, 3586, { 464: 3600.5 }), r = T.rounds(B, 3586, NOW), u = r.up[0], d = r.dn[0];
  ok(u.L === 3600 && u.s === 1 && near(u.dist, 14) && d.L === 3500 && d.s === -1 && near(d.dist, 86), 'eng yaqin darajalar va masofa', [u, d]);
  ok(!u.fresh && u.at === B[464].t + 300 && u.ready === u.at + 86400, '3600 ga 3 soat oldin tegilgan → kuchli emas, qachon kuchli boʻlishi maʼlum', u); ok(d.fresh && d.at === null && d.age >= 86400 && d.ready === null, '3500 ga tegilmagan → kuchli', d);
  ok(r.up[1].L === 3700 && r.up[1].fresh && r.dn[1].L === 3400, 'keyingi darajalar'); ok(T.rounds(B, 3600, NOW).up[0].L === 3700 && T.rounds(B, 3600, NOW).dn[0].L === 3500, 'narx aynan darajada boʻlsa — qoʻshnilari');
  ok(!T.rounds(B, 3586, NOW, { touch: { 3500: NOW - 60 } }).dn[0].fresh, 'jonli kuzatuvdagi tegish ham hisobga olinadi');
  ok(!T.rounds(flat(100, 3586), 3586, NOW).dn[0].fresh, 'tarix 24 soatdan qisqa — kuchli deyilmaydi'); ok(T.rounds([], 3586, NOW).up.length === 0, 'maʼlumot yoʻq'); }
// 3) 24 soatdan sal oldin / keyin
{ const f = k => T.levelOf(flat(500, 3586, { [k]: 3600 }), 3600, 1, 3586, NOW).fresh; ok(f(500 - 289) === true, '24 soat oldin yopilgan shamda tegilgan → kuchli'); ok(f(500 - 288) === false, '24 soatdan kam → emas'); }
// 4) before: kesilish boʻlgan (shakllanayotgan) sham hisobga olinmaydi
{ const B = flat(500, 3590); B.push({ t: NOW, o: 3590, h: 3600.4, l: 3590, c: 3600.4 }); const s = NOW + 40;
  ok(!T.levelOf(B, 3600, 1, 3600.4, s).fresh && T.levelOf(T.before(B, s - 3), 3600, 1, 3600.4, s).fresh, 'shakllanayotgan sham tashlansa — daraja kuchli');
  ok(!T.levelOf(T.before(B, s - 3, NOW + 10), 3600, 1, 3600.4, s).fresh, 'kuzatuv shu sham ichida boshlangan boʻlsa — ehtiyot uchun kuchli emas'); ok(T.before(B, NOW + 300).length === 501 && T.before(B, NOW + 299).length === 500, 'faqat yopilgan shamlar'); }
// 5) shartlar roʻyxati
{ const Z = n => ({ n, ok: [0, 1, 2, 3, 4].map(i => +(i < n)) }), R = T.lvScore({ L: 3600, s: 1, age: 50 * 3600, fresh: true, brk: true, cost: .02, z: Z(4) }, { kz: { kz: false, label: 'x' }, fmt: v => v.toFixed(2) }); ok(R.sc === 90 && T.WL.filter(w => w[2] > 0).every(w => R.c[w[0]].ok) && R.c.age.note.startsWith('2 kundan'), 'signalda hamma shart bajarilgan', R.c);
  const W = T.lvScore({ L: 3600, s: 1, age: 30 * 3600, fresh: true, brk: false, cost: .02 }, {}); ok(W.c.brk.na && !W.c.brk.ok && W.c.age.note.startsWith('30 soatdan'), 'kutishda «narx kesib oʻtdi» — hali');
  const sc = (n, brk) => T.lvScore({ L: 3600, s: 1, age: 30 * 3600, fresh: true, brk, cost: .02, ...(n == null ? {} : { z: Z(n) }) }, {}); ok(W.sc === 70 && W.c.zn.na && [3, 4, 5].every(n => sc(n).sc === 70 && sc(n).c.zn.ok) && [0, 1, 2].every(n => sc(n).sc === 50 && !sc(n).c.zn.ok), 'tekshiruv: 3+ rozi — 70, 0–2 — 50 (kuchsiz)', [0, 2, 3, 5].map(n => sc(n).sc)); }
// 6) tarixiy sinov (walkTrend): yangi daraja yorilishi — savdo, yaqinda tegilgan daraja — yoʻq
{ const mkS = pre => { const N = 900, t0 = Date.UTC(2026, 11, 14, 0) / 1e3, B = []; let p = 3560; for (let i = 0; i < N; i++) { let q = 3560 + Math.sin(i / 9) * 6; if (pre && i === 760) q = 3601; if (i >= 800) q = Math.min(3625, 3590 + (i - 800) * 2.5); const o = p; p = q; B.push({ t: t0 + i * 300, o, h: Math.max(o, p) + .6, l: Math.min(o, p) - .6, c: p }); } return B; };
  const agg = (B, m) => { const M = new Map(); for (const b of B) { const g = Math.floor(b.t / (m * 60)) * m * 60, c = M.get(g); if (!c) M.set(g, { t: g, o: b.o, h: b.h, l: b.l, c: b.c }); else { c.h = Math.max(c.h, b.h); c.l = Math.min(c.l, b.l); c.c = b.c; } } return [...M.values()]; };
  const hist = (sec, k, t1) => Array.from({ length: k }, (_, i) => ({ t: t1 - (k - i) * sec, o: 3560, h: 3565, l: 3555, c: 3560 }));
  const run = (pre, o = {}) => { const B = mkS(pre), t0 = B[0].t; return LAB.walkTrend(Object.assign({ M5: B, M15: hist(900, 200, t0).concat(agg(B, 15)), H1: hist(3600, 300, t0).concat(agg(B, 60)), H4: hist(14400, 200, t0 - t0 % 14400).concat(agg(B, 240)), D1: hist(86400, 120, t0) }, { sym: 'XAUUSD', from: 300, dp: 2, pl: 'q', pb: false }, o)); };
  let a = [], b = [], c = [];
  try { a = run(false); b = run(true); c = run(false, { lv: false }); } catch (e) { ok(false, 'walkTrend ishladi', e.message); }
  const A = a.filter(r => r.kd === 'lv'); ok(A.length === 1 && A[0].L === 3600 && A[0].dir === 'buy' && near(A[0].e, 3600, 1.01) && A[0].pl === 'q' && A[0].lk != null, 'yangi 3600 yorildi — bitta BUY', A.map(r => [r.L, r.dir, r.e]));
  ok(A[0] && A[0].st === 'closed' && A[0].R > 0, 'qulflangan yoki nishonda foyda bilan yopildi', A[0] && [A[0].res, A[0].R]); ok(!b.some(r => r.kd === 'lv' && r.L === 3600 && r.created > (Date.UTC(2026, 11, 14, 0) / 1e3 + 790 * 300) * 1e3), '3 soat oldin tegilgan 3600 — signal yoʻq', b.map(r => [r.L, r.created])); ok(!c.some(r => r.kd === 'lv'), 'lv:false — kuchli signal sinalmaydi'); }
// 7) tickStep: SL, qulf, qulflangan SL, nishon — jonli narx bilan
{ const mk = () => LAB.mkRec({ src: 'intra', eng: 'trend', key: 'buy|1', sym: 'XAUUSD', tds: 'XAU/USD', dir: 'buy', e: 3600, market: true, sl: 3590, t1: 3603.25, t2: null, t3: 3640, sc: 90, t: NOW * 1e3, model: T.LVL.model, dp: 2, kd: 'lv', L: 3600, lk: 3601.25, pl: 'q', be: 0, om: 240 });
  let r = mk(); ok(r.kd === 'lv' && r.L === 3600 && r.st === 'open', 'yozuvda tur va daraja'); ok(LAB.tickStep(r, 3601, NOW * 1e3) === '' && r.st === 'open', 'oʻzgarish yoʻq'); ok(LAB.tickStep(r, 3589.9, NOW * 1e3) === 'sl' && r.st === 'closed' && r.res === 'sl' && LAB.pipsNet(r) < -100, 'SL', LAB.pipsNet(r));
  r = mk(); ok(LAB.tickStep(r, 3603.3, NOW * 1e3) === 'lock' && near(r.sl, 3601.25) && r.fl.tp1, '+30 pips da qulf'); ok(LAB.tickStep(r, 3603.5, NOW * 1e3) === '', 'qulf bir marta'); ok(LAB.tickStep(r, 3601.2, NOW * 1e3) === 'sl' && LAB.pipsNet(r) >= 9.9 && r.R > 0, 'qulflangan SL — foyda', LAB.pipsNet(r));
  r = mk(); LAB.tickStep(r, 3604, NOW * 1e3); ok(LAB.tickStep(r, 3640.5, NOW * 1e3) === 'tp' && r.res === 'tp2' && near(r.exit, 3640), 'nishon'); ok(LAB.tickStep(r, 3500, NOW * 1e3) === '', 'yopilgan savdo oʻzgarmaydi');
  r = mk(); LAB.tickStep(r, 3570, NOW * 1e3); ok(near(r.exit, 3570), 'narx SL dan sakrab oʻtdi — haqiqiy narx yoziladi'); const o = mk(); delete o.pl; ok(LAB.tickStep(o, 3500, NOW * 1e3) === '', 'eski (rejasiz) yozuvga tegilmaydi'); }
// 8) takror va aniqlik: kuchli va oddiy signal alohida
{ const base = { src: 'intra', eng: 'trend', sym: 'XAUUSD', dir: 'buy', e: 3600, sl0: 3590, sl: 3590, st: 'open', pl: 'q', created: NOW * 1e3, opened: NOW * 1e3 }, L = [{ id: 1, rec: { ...base } }, { id: 2, rec: { ...base, kd: 'lv', L: 3600, created: NOW * 1e3 + 6e4 } }];
  const rec = L.map(x => ({ ...x.rec })); LAB.dupMark(rec); ok(!rec.some(r => r.dup), 'kuchli signal oddiysining takrori emas');
  const f = LAB.accMk([]), q = { e: 3600, sl: 3590, t1: 3603.25, mode: 'swing', sym: 'XAUUSD', mkt: true, eng: 'trend', pl: 'q' }, a = f(q), b = f({ ...q, kd: 'lv' }); ok(a && b && a.k === 'swing:gold:q' && b.k === 'swing:gold:lvq' && b.p > a.p && b.n === 227, 'aniqlik guruhi alohida', [a && a.k, b && b.k, a && a.p, b && b.p]);
  const s = LAB.summary([{ ...base, kd: 'lv', L: 3600, st: 'closed', R: .5, res: 'tp1', xt: NOW * 1e3 }, { ...base, st: 'closed', R: -1, res: 'sl', xt: NOW * 1e3 }]); ok(s.byG.gl && s.byG.gn && s.byG.gl.n === 1 && s.byG.gn.n === 1, 'hisobotda alohida qator', Object.keys(s.byG)); }
// 9) saytdagi raqamlar tadqiqot natijasi bilan bir xil
{ const S = LAB.PLSL; ok(S.q.n === 227 && S.q.g === 83.3 && S.q.avg === 31.1 && S.b.avg === 30.8 && S.p.avg === 30.5 && ['q', 'b', 'p'].every(k => LAB.PRIOR['swing:gold:lv' + k].n === S[k].n), 'PLSL'); }
console.log(fail ? `rounds_test: ${n - fail} PASS, ${fail} FAIL` : `rounds_test: ${n} PASS, 0 FAIL`); process.exit(fail ? 1 : 0);
