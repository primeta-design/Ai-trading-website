'use strict';
// v56: assets/trend.js (oltin signali: zona, qulf, rejalar) birlik testlari. node research/trend_test.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { Intl, Math, Date, JSON, console, Float64Array }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['engine.js', 'levels.js', 'scalp.js', 'trend.js', 'lab.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'assets', f), 'utf8'), ctx);
const { TREND: T, LAB, SCALP } = ctx;
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const NOW = 1797339600;                                   // 2026-12-15 13:00 UTC (seshanba, NY 08:00)
/* chiziqli trendli shamlar: oxirgi yopilgan sham NOW da tugaydi */
const mk = (sec, n, p0, step, wig = 0) => { const o = []; for (let i = 0; i < n; i++) { const c = p0 + step * i + (wig ? Math.sin(i) * wig : 0), op = c - step; o.push({ t: NOW - (n - i) * sec, o: op, h: Math.max(op, c) + .3, l: Math.min(op, c) - .3, c }); } return o; };
const HT = s => ({ D1: mk(86400, 120, 3800, 5 * s), H4: mk(14400, 200, 3800, 1.5 * s), H1: mk(3600, 300, 3800, .5 * s), M15: mk(900, 200, 3800, .1 * s).map(b => ({ ...b, h: b.h + 3, l: b.l - 3 })) });
/* M5: koʻtarilish, soʻng EMA20 ga qaytish va oxirgi sham yuqoriga yopiladi */
const M5pb = s => { const b = []; let p = 3800; for (let i = 0; i < 200; i++) { let d = .9; if (i >= 192 && i < 199) d = -1.35; if (i === 199) d = 4; const o = p; p += d * s; b.push({ t: NOW - (200 - i) * 300, o, h: Math.max(o, p) + .2, l: Math.min(o, p) - .2, c: p }); } return b; };

/* M5: koʻtarilish, oxirgi 15 sham sekin pastga — tasdiq shami yoʻq */
const M5wait = (() => { const b = []; let p = 3800; for (let i = 0; i < 200; i++) { const o = p; p += i < 185 ? .9 : -.3; b.push({ t: NOW - (200 - i) * 300, o, h: Math.max(o, p) + .2, l: Math.min(o, p) - .2, c: p }); } return b; })();

// 1) EMA — birinchi yopilishdan boshlanadi, k = 2/(p+1)
{ const c = Array.from({ length: 200 }, (_, i) => 100 + Math.sin(i / 7) * 5 + i * .02), a = T.emaArr(c, 20), b = [c[0]]; for (let i = 1; i < 200; i++) b.push(b[i - 1] + (c[i] - b[i - 1]) * 2 / 21); ok(near(a[199], b[199]) && near(a[60], b[60]), 'EMA rekurrent formula bilan bir xil'); }
// 2) RSI: faqat oʻsish → 100, faqat tushish → 0
{ const up = Array.from({ length: 60 }, (_, i) => 100 + i); ok(T.rsiArr(up, 14)[59] > 99.9, 'RSI oʻsishda ≈100'); ok(T.rsiArr(up.slice().reverse(), 14)[59] < .1, 'RSI tushishda ≈0'); }
// 3) tugagan shamlar va tendensiya
{ const h = HT(1); ok(T.done(h.H1, 3600, NOW) === 300, 'tugagan sham sanaldi'); ok(T.done(h.H1, 3600, NOW - 1) === 299, 'shakllanayotgan sham tashlanadi'); ok(T.dirOf(h.D1, 86400, NOW) === 1 && T.dirOf(HT(-1).D1, 86400, NOW) === -1, 'tendensiya ±1'); ok(T.dirOf(h.D1.slice(-60), 86400, NOW) === 0, '61 dan kam sham → 0'); }
// 4) darajalar: SL 1.5×ATR (30–150 pips), nishon 4R (≤500 pips), qulf +30 → SL +10 (spred ustiga)
{ const a = T.levels(1, 4000, 8, 'XAUUSD', .25); ok(near(a.R, 12) && near(a.sl, 3988) && near(a.t3, 4048) && a.t2 === null && a.pl === 'q', 'SL 1.5×ATR, nishon 4R, sukut — tez reja');
  ok(near(a.t1, 4003.25) && near(a.lk, 4001.25), 'qulf: narx +30 pips (+spred) da SL +10 pips (+spred) ga');
  const b = T.levels(-1, 4000, 30, 'XAUUSD', .25, 'b'); ok(near(b.R, 15) && near(b.sl, 4015), 'SL 150 pipsdan oshmaydi'); ok(near(b.t3, 3950), 'nishon 500 pipsdan oshmaydi'); ok(near(b.t1, 3993.75) && near(b.lk, 3998.75), 'SELL, oʻrtacha reja: +60 da SL +10 ga');
  const c = T.levels(1, 4000, 1, 'XAUUSD', .25, 'p'); ok(near(c.R, 3), 'SL kamida 30 pips'); ok(c.lk === null && near(c.t1, c.t3) && near(c.t3, 4012), 'sabrli reja: qulf yoʻq'); ok(near(a.cost, .25 / 12), 'xarajat ulushi');
  ok(T.planOf('x') === 'q' && T.planOf(undefined) === 'q' && T.planOf('p') === 'p', 'nomaʼlum reja → tez'); const n = T.lockOf(1, 4000, 4002, 'XAUUSD', .25, 'q'); ok(n.lk === null && n.t1 === 4002, 'nishon qulfdan yaqin → qulf yoʻq'); }
// 5) jonli holat: 3/3 emas → signal yoʻq
{ const h = HT(1), o = { now: NOW + 5, sym: 'XAUUSD', spread: .25, fmt: v => v.toFixed(2), hm: () => '13:00' };
  const mix = T.build({ ...h, H1: HT(-1).H1, M5: M5pb(1) }, o); ok(mix.state === 'none' && mix.dir === 'none' && /kelishmagan/.test(mix.wait), '2/3 hamfikr → signal yoʻq');
  const go = T.build({ ...h, M5: M5pb(1) }, o); ok(go.state === 'go' && go.dir === 'buy' && go.k === 'pb' && go.st === NOW, 'pullback tasdigʻi → BUY signal (' + go.state + '/' + go.k + ')');
  ok(go.sl < go.e && go.lk > go.e && go.t1 > go.lk && go.t3 > go.t1 && go.t2 === null, 'BUY darajalar tartibi: SL < kirish < yangi SL < qulf < nishon'); ok(go.ez[0] < go.e && go.ez[1] > go.e, 'kirish oraligʻi narx atrofida');
  const s = HT(-1), gs = T.build({ ...s, M5: M5pb(-1) }, o); ok(gs.state === 'go' && gs.dir === 'sell' && gs.sl > gs.e && gs.t1 < gs.e, 'SELL oyna aksi');
  const late = T.build({ ...h, M5: M5pb(1) }, { ...o, now: NOW + 1200 }); ok(late.state !== 'go' && late.dir === 'none', '20 daqiqadan keyin — kirish signali emas (' + late.state + ')');
  const off = T.build({ ...h, M5: M5pb(1) }, { ...o, off: 'Juma' }); ok(off.state === 'off' && off.wait === 'Juma', 'yangi savdo taqiqi (juma)');
  const cost = T.build({ ...h, M5: M5pb(1) }, { ...o, spread: 3 }); ok(cost.state === 'off' && /Spred/.test(cost.wait), 'spred juda qimmat → signal yoʻq');
  const nd = T.build({ ...h, D1: h.D1.slice(-30), M5: M5pb(1) }, o); ok(nd.state === 'nodata', 'D1 yetarli emas → nodata');
  const wait = T.build({ ...h, M5: M5wait }, o); ok(wait.state === 'wait' && wait.zone && wait.zone.lo < wait.zone.hi && /BUY/.test(wait.wait), '3/3, tasdiq yoʻq → kutish, zona berilgan (' + wait.state + ')');
  /* zona oldindan: kuchli trendda narx EMA20 dan uzoqda */
  const run = T.build({ ...h, M5: mk(300, 200, 3800, .9) }, o), z = run.zone; ok(run.state === 'wait' && z.ok && !z.in && !z.past && z.dist > 0 && near(z.dist, run.price - z.hi, 1e-6), 'BUY zonasi narxdan pastda, masofa toʻgʻri (' + (z && z.dist.toFixed(2)) + ')'); ok(/zonasi: .*–.*pips/.test(run.wait), 'kutish matnida zona va masofa: ' + run.wait);
  const rs = T.build({ ...HT(-1), M5: mk(300, 200, 3980, -.9) }, o); ok(rs.zone.ok && rs.zone.dist > 0 && near(rs.zone.dist, rs.zone.lo - rs.price, 1e-6), 'SELL zonasi narxdan yuqorida');
  /* v56: yorilish (yangi choʻqqi, RSI≥70) endi signal emas */
  { const b = M5wait.map(x => ({ ...x })), q = b[199]; q.c = q.o + 20; q.h = q.c + .2; const P = T.prep(b), g = T.trig(P, 199); ok(!g || g.k === 'pb', 'yorilishda kirish (mom) yoʻq'); }
  const R = T.score(go, { kz: { kz: true, label: 'x' } }); ok(R.sc === 90, 'toʻliq signal balli 90 (' + R.sc + ')'); ok(T.score(go, { gate: { cur: 'USD' } }).sc === 50, 'yangilikda 50 bilan cheklanadi'); ok(T.score({ dir: 'none' }) === null, 'signal yoʻq → ball yoʻq'); }
// 6) yozuv: muddat va ulushlar, 4 soatda yopilish
{ const t0 = NOW, rec = LAB.mkRec({ src: 'intra', eng: 'trend', key: 'buy|1', sym: 'XAUUSD', dir: 'buy', e: 4000, market: true, sl: 3990, t1: 4010, t2: 4020, t3: 4030, sc: 90, t: t0 * 1000 - 1, om: 240, f1: .3, f2: .4 });   // eski (v51) yozuv
  ok(rec.om === 240 && rec.f1 === .3 && rec.f2 === .4 && rec.eng === 'trend' && rec.pl === undefined, 'eski yozuv: om=240, f1=0.3, f2=0.4');
  const flat = (n, p) => Array.from({ length: n }, (_, i) => ({ t: t0 + i * 60, o: p, h: p + .5, l: p - .5, c: p }));
  let a = JSON.parse(JSON.stringify(rec)), b = flat(239, 4001); LAB.advance(a, b, { tf: 60, sb: SCALP.agg(b, 15), stf: 'M15', now: (t0 + 239 * 60) * 1000 }); ok(a.st === 'open', '239 daqiqada ochiq');
  a = JSON.parse(JSON.stringify(rec)); b = flat(242, 4001); LAB.advance(a, b, { tf: 60, sb: SCALP.agg(b, 15), stf: 'M15', now: (t0 + 241 * 60) * 1000 }); ok(a.st === 'closed' && a.res === 'time' && Math.abs(a.R - .07) < .02, '241 daqiqada bozor narxida yopildi (' + a.res + ' ' + a.R + ')');
  // TP1 → 30%, TP2 → 40%, soʻng SL TP1 da
  a = JSON.parse(JSON.stringify(rec)); b = flat(30, 4001); b[5].h = 4010.5; b[5].c = 4009; for (let i = 6; i < 12; i++) b[i] = { ...b[i], o: 4012, h: 4013, l: 4011, c: 4012 }; b[12] = { ...b[12], o: 4012, h: 4021, l: 4012, c: 4019 }; for (let i = 13; i < 30; i++) b[i] = { ...b[i], o: 4009, h: 4009.5, l: 4008, c: 4009 };
  LAB.advance(a, b, { tf: 60, sb: [], stf: 'M15', now: (t0 + 30 * 60) * 1000 }); ok(a.st === 'closed' && Math.abs(a.R - (.3 * 1 + .4 * 2 + .3 * 1 - .03)) < .03, 'TP1 30% + TP2 40% + qolgani TP1 da: R=' + a.R);
  ok(LAB.dayOff(new Date('2026-12-18T18:30:00Z'), 'XAUUSD') !== '' && LAB.dayOff(new Date('2026-12-18T15:00:00Z'), 'XAUUSD') === '' && LAB.dayOff(new Date('2026-12-17T18:30:00Z'), 'XAUUSD') === '', 'juma NY 13:00 dan keyin yangi Day savdo yoʻq');
  const off = t => LAB.dayOff(new Date(t), 'XAUUSD') !== '', shut = t => LAB.shut(Date.parse(t) / 1e3, 'XAUUSD') && LAB.sessAt(new Date(t), false, 'XAUUSD').closed;
  ok(!off('2026-12-24T14:40:00Z') && off('2026-12-24T14:45:00Z') && shut('2026-12-24T18:50:00Z') && shut('2026-12-25T15:00:00Z'), 'Rojdestvo: 24-dekabr NY 09:45 dan yangi savdo yoʻq, 13:45 dan bozor yopiq');
  ok(!off('2026-12-31T17:55:00Z') && off('2026-12-31T18:00:00Z') && shut('2026-12-31T23:30:00Z') && shut('2027-01-01T15:00:00Z') && !off('2027-01-04T15:00:00Z'), 'Yangi yil: 31-dekabr NY 13:00 dan yangi savdo yoʻq, 4-yanvarda ishlaydi');
  ok(!off('2026-12-23T15:00:00Z') && !off('2027-01-18T23:10:00Z') && off('2027-01-18T15:30:00Z'), 'oddiy kunda toʻsiq yoʻq; erta yopiladigan bayramda bor');
  // takror: eski (3 kunlik) ochiq yozuv yangi dvigatelga xalaqit bermaydi
  const old = { sym: 'XAUUSD', src: 'intra', dir: 'buy', st: 'open', created: 1 }, n1 = { ...rec, created: 5 }, n2 = { ...rec, created: 9, st: 'open' }; const D = LAB.dupMark([old, n1, n2]); ok(!D.has(n1) && D.has(n2), 'takror: eski dvigatel alohida, trend ichida — takror'); }
// 7) aniqlik guruhi
{ const f = LAB.accMk([]), a = f({ e: 4000, sl: 3990, t1: 4010, mode: 'swing', sym: 'XAUUSD', mkt: true, eng: 'trend' }); ok(a && a.k === 'swing:gold:trend' && a.g === 'B' && a.p > .43 && a.p < .5, 'aniqlik: trend guruhi, daraja B, p=' + (a && a.p.toFixed(3))); }
// 8) v56: qulf rejasi — yozuv, M1 kuzatuv, tik bilan qulflash
{ const t0 = NOW, v = T.levels(1, 4000, 100 / 15 * 1, 'XAUUSD', .25, 'q'), rec = LAB.mkRec({ src: 'intra', eng: 'trend', key: 'buy|2', sym: 'XAUUSD', dir: 'buy', e: 4000, market: true, sl: v.sl, t1: v.t1, t2: v.t2, t3: v.t3, sc: 90, t: t0 * 1000 - 1, ...T.recO(v) });
  ok(rec.pl === 'q' && near(rec.lk, 4001.25) && rec.be === 0 && rec.om === 240 && near(rec.sl0, 3990), 'yozuv: reja, qulf narxi, be=0 (SL 100 pips)');
  const flat = (n, p) => Array.from({ length: n }, (_, i) => ({ t: t0 + i * 60, o: p, h: p + .3, l: p - .3, c: p })), cp = () => JSON.parse(JSON.stringify(rec)), run = (a, b, n) => LAB.advance(a, b, { tf: 60, sb: [], stf: 'M15', now: (t0 + n * 60) * 1000 });
  let a = cp(), b = flat(20, 4000); b[5].h = 4003.3; b[5].c = 4002.5; for (let i = 6; i < 20; i++) b[i] = { ...b[i], o: 4002.5, h: 4002.9, l: 4002.2, c: 4002.5 }; run(a, b, 20);
  ok(a.st === 'open' && a.fl.tp1 && near(a.sl, 4001.25) && a.part === 0, '+30 pips: SL +10 pips ga, hech narsa yopilmaydi');
  b = b.concat(flat(6, 4000).map((x, i) => ({ ...x, t: t0 + (20 + i) * 60, o: 4001.4, l: 3999.5, c: 3999.8, h: 4001.5 }))); run(a, b, 26); ok(a.st === 'closed' && a.res === 'tp1' && Math.abs(LAB.pipsNet(a) - 10) < .01, 'narx qaytsa: +10 pips sof foyda bilan yopiladi (' + LAB.pipsNet(a).toFixed(1) + ')');
  a = cp(); b = flat(12, 4000); b[6].l = 3989; b[6].c = 3989.5; run(a, b, 12); ok(a.st === 'closed' && a.res === 'sl' && LAB.pipsNet(a) < -100, 'qulfgacha SL ga tegsa — zarar (' + LAB.pipsNet(a).toFixed(0) + ' pips)');
  a = cp(); b = flat(12, 4000); b[4] = { ...b[4], h: 4002.8, c: 4002.6 }; run(a, b, 12); ok(a.st === 'open' && !a.fl.tp1 && near(a.sl, 3990), '+28 pips: hali qulflanmaydi, SL oʻz joyida (1R da kirishga surish yoʻq)');
  a = cp(); b = flat(12, 4000); b[4].h = 4041; run(a, b, 12); ok(a.st === 'closed' && a.res === 'tp2' && a.R > 3.9, 'nishon 4R: ' + a.R);
  // tik: +30 pips boʻlishi bilan, M1 yopilishini kutmaydi; ikkinchi marta takrorlanmaydi
  a = cp(); ok(!LAB.lockStep(a, 4003.2, t0 * 1000 + 5e3) && near(a.sl, 3990), 'tik: +29.5 pips — hali yoʻq'); ok(LAB.lockStep(a, 4003.26, t0 * 1000 + 8e3) === true && near(a.sl, 4001.25) && a.fl.tp1 === 1 && a.slAt === t0 * 1000 + 8e3, 'tik: +30 pips — qulflandi'); ok(!LAB.lockStep(a, 4004, t0 * 1000 + 11e3), 'ikkinchi marta emas');
  b = flat(2, 4002.5); b[0] = { ...b[0], o: 4000, h: 4003.3, l: 3999.6 }; run(a, b, 2); ok(a.st === 'open', 'qulfdan oldingi past narx (shu daqiqa) SL deb olinmaydi');
  b = b.concat([{ t: t0 + 120, o: 4001.6, h: 4001.7, l: 4000.4, c: 4000.6 }]); run(a, b, 3); ok(a.st === 'closed' && Math.abs(LAB.pipsNet(a) - 10) < .01, 'tik bilan qulflangan savdo ham +10 pips bilan yopiladi');
  const sv = T.levels(-1, 4000, 100 / 15, 'XAUUSD', .25, 'q'), sr = LAB.mkRec({ src: 'intra', eng: 'trend', key: 'sell|2', sym: 'XAUUSD', dir: 'sell', e: 4000, market: true, sl: sv.sl, t1: sv.t1, t3: sv.t3, sc: 90, t: t0 * 1000 - 1, ...T.recO(sv) }); ok(!LAB.lockStep(sr, 4004, t0 * 1000) && LAB.lockStep(sr, 3996.7, t0 * 1000) && near(sr.sl, 3998.75), 'SELL oyna aksi');
  // aniqlik: reja boʻyicha guruh, zararsizlik chegarasi shu signalning SL idan
  const f = LAB.accMk([]), q = f({ e: 4000, sl: 3990, t1: v.t1, mode: 'swing', sym: 'XAUUSD', mkt: true, eng: 'trend', pl: 'q' }), pq = f({ e: 4000, sl: 3990, t1: 4040, mode: 'swing', sym: 'XAUUSD', mkt: true, eng: 'trend', pl: 'p' }); ok(q.k === 'swing:gold:q' && q.p > .68 && q.p < .76 && q.be > .68 && q.be < .75, 'tez reja: ehtimol ' + q.p.toFixed(2) + ', zararsiz ' + q.be.toFixed(2)); ok(pq.k === 'swing:gold:p' && pq.p > .36 && pq.p < .4, 'sabrli reja: ' + pq.p.toFixed(2));
  // yutuq: sabrli rejada foyda bilan yopilgani
  const S = LAB.summary([{ ...rec, pl: 'p', lk: null, st: 'closed', res: 'time', R: .5, xt: 1 }, { ...rec, key: 'x', pl: 'p', lk: null, st: 'closed', res: 'sl', R: -1, xt: 2 }]); ok(S.all.win === .5 && S.all.pos === 1 && S.byG.gn.n === 2 && Math.abs(S.all.pips + 50) < 1e-6, 'xulosa: pips va yutuq ulushi'); }
// 9) tarixiy sinov (walkTrend) shu qoida bilan yuradi
{ const a = LAB.PRIOR['swing:gold:q'], P = LAB.PLST; ok(Math.abs(a.h / a.n * 100 - P.q.g) < .1 && LAB.PRIOR['swing:gold:p'].n === P.p.n, 'PRIOR va PLST bir xil manbadan'); ok(Object.keys(LAB.TD).join() === 'XAUUSD', 'faqat oltin'); }
console.log(fail ? 'FAILED ' + fail : 'ALL OK'); process.exit(fail ? 1 : 0);
