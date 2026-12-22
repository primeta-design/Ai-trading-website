'use strict';
// v51: assets/trend.js (oltin Day dvigateli) birlik testlari. node research/trend_test.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { Intl, Math, Date, JSON, console, Float64Array }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['engine.js', 'levels.js', 'scalp.js', 'trend.js', 'topdown.js', 'lab.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'assets', f), 'utf8'), ctx);
const { TREND: T, LAB, TOPD, SCALP } = ctx;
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

// 1) EMA — topdown.js bilan bir xil
{ const c = Array.from({ length: 200 }, (_, i) => 100 + Math.sin(i / 7) * 5 + i * .02), a = T.emaArr(c, 20), b = TOPD.ema(c, 20); ok(near(a[199], b[199]) && near(a[60], b[60]), 'EMA topdown.js bilan bir xil'); }
// 2) RSI: faqat oʻsish → 100, faqat tushish → 0
{ const up = Array.from({ length: 60 }, (_, i) => 100 + i); ok(T.rsiArr(up, 14)[59] > 99.9, 'RSI oʻsishda ≈100'); ok(T.rsiArr(up.slice().reverse(), 14)[59] < .1, 'RSI tushishda ≈0'); }
// 3) tugagan shamlar va tendensiya
{ const h = HT(1); ok(T.done(h.H1, 3600, NOW) === 300, 'tugagan sham sanaldi'); ok(T.done(h.H1, 3600, NOW - 1) === 299, 'shakllanayotgan sham tashlanadi'); ok(T.dirOf(h.D1, 86400, NOW) === 1 && T.dirOf(HT(-1).D1, 86400, NOW) === -1, 'tendensiya ±1'); ok(T.dirOf(h.D1.slice(-60), 86400, NOW) === 0, '61 dan kam sham → 0'); }
// 4) darajalar: oltinda pips chegaralari
{ const a = T.levels(1, 4000, 8, 'XAUUSD', .25); ok(near(a.R, 12) && near(a.sl, 3988) && near(a.t1, 4012) && near(a.t2, 4024) && near(a.t3, 4036), 'SL 1.5×ATR, TP 1/2/3R');
  const b = T.levels(-1, 4000, 30, 'XAUUSD', .25); ok(near(b.R, 15) && near(b.sl, 4015), 'SL 150 pipsdan oshmaydi'); ok(near(b.t3, 3955), 'TP3 = 3R (450 pips)');
  const c = T.levels(1, 4000, 1, 'XAUUSD', .25); ok(near(c.R, 3), 'SL kamida 30 pips'); ok(Math.max(...[a, b, c].flatMap(v => [v.t1, v.t2, v.t3].map(t => Math.abs(t - 4000) * 10))) <= 500.001, 'TP 500 pipsdan oshmaydi'); ok(near(a.cost, .25 / 12), 'xarajat ulushi'); }
// 5) jonli holat: 3/3 emas → signal yoʻq
{ const h = HT(1), o = { now: NOW + 5, sym: 'XAUUSD', spread: .25, fmt: v => v.toFixed(2), hm: () => '13:00' };
  const mix = T.build({ ...h, H1: HT(-1).H1, M5: M5pb(1) }, o); ok(mix.state === 'none' && mix.dir === 'none' && /kelishmagan/.test(mix.wait), '2/3 hamfikr → signal yoʻq');
  const go = T.build({ ...h, M5: M5pb(1) }, o); ok(go.state === 'go' && go.dir === 'buy' && go.k === 'pb' && go.st === NOW, 'pullback tasdigʻi → BUY signal (' + go.state + '/' + go.k + ')');
  ok(go.sl < go.e && go.t1 > go.e && go.t2 > go.t1 && go.t3 > go.t2, 'BUY darajalar tartibi');
  const s = HT(-1), gs = T.build({ ...s, M5: M5pb(-1) }, o); ok(gs.state === 'go' && gs.dir === 'sell' && gs.sl > gs.e && gs.t1 < gs.e, 'SELL oyna aksi');
  const late = T.build({ ...h, M5: M5pb(1) }, { ...o, now: NOW + 1200 }); ok(late.state !== 'go' && late.dir === 'none', '20 daqiqadan keyin — kirish signali emas (' + late.state + ')');
  const off = T.build({ ...h, M5: M5pb(1) }, { ...o, off: 'Juma' }); ok(off.state === 'off' && off.wait === 'Juma', 'yangi savdo taqiqi (juma)');
  const cost = T.build({ ...h, M5: M5pb(1) }, { ...o, spread: 3 }); ok(cost.state === 'off' && /Spred/.test(cost.wait), 'spred juda qimmat → signal yoʻq');
  const nd = T.build({ ...h, D1: h.D1.slice(-30), M5: M5pb(1) }, o); ok(nd.state === 'nodata', 'D1 yetarli emas → nodata');
  const wait = T.build({ ...h, M5: M5wait }, o); ok(wait.state === 'wait' && /M5 tasdigʻi/.test(wait.wait), '3/3, tasdiq yoʻq → kutish (' + wait.state + ')');
  const R = T.score(go, { kz: { kz: true, label: 'x' } }); ok(R.sc === 90, 'toʻliq signal balli 90 (' + R.sc + ')'); ok(T.score(go, { gate: { cur: 'USD' } }).sc === 50, 'yangilikda 50 bilan cheklanadi'); ok(T.score({ dir: 'none' }) === null, 'signal yoʻq → ball yoʻq'); }
// 6) yozuv: muddat va ulushlar, 4 soatda yopilish
{ const t0 = NOW, rec = LAB.mkRec({ src: 'intra', eng: 'trend', key: 'buy|1', sym: 'XAUUSD', dir: 'buy', e: 4000, market: true, sl: 3990, t1: 4010, t2: 4020, t3: 4030, sc: 90, t: t0 * 1000 - 1, om: T.K.om, f1: T.K.f1, f2: T.K.f2 });
  ok(rec.om === 240 && rec.f1 === .3 && rec.f2 === .4 && rec.eng === 'trend', 'yozuvda om=240, f1=0.3, f2=0.4');
  const flat = (n, p) => Array.from({ length: n }, (_, i) => ({ t: t0 + i * 60, o: p, h: p + .5, l: p - .5, c: p }));
  let a = JSON.parse(JSON.stringify(rec)), b = flat(239, 4001); LAB.advance(a, b, { tf: 60, sb: SCALP.agg(b, 15), stf: 'M15', now: (t0 + 239 * 60) * 1000 }); ok(a.st === 'open', '239 daqiqada ochiq');
  a = JSON.parse(JSON.stringify(rec)); b = flat(242, 4001); LAB.advance(a, b, { tf: 60, sb: SCALP.agg(b, 15), stf: 'M15', now: (t0 + 241 * 60) * 1000 }); ok(a.st === 'closed' && a.res === 'time' && Math.abs(a.R - .07) < .02, '241 daqiqada bozor narxida yopildi (' + a.res + ' ' + a.R + ')');
  // TP1 → 30%, TP2 → 40%, soʻng SL TP1 da
  a = JSON.parse(JSON.stringify(rec)); b = flat(30, 4001); b[5].h = 4010.5; b[5].c = 4009; for (let i = 6; i < 12; i++) b[i] = { ...b[i], o: 4012, h: 4013, l: 4011, c: 4012 }; b[12] = { ...b[12], o: 4012, h: 4021, l: 4012, c: 4019 }; for (let i = 13; i < 30; i++) b[i] = { ...b[i], o: 4009, h: 4009.5, l: 4008, c: 4009 };
  LAB.advance(a, b, { tf: 60, sb: [], stf: 'M15', now: (t0 + 30 * 60) * 1000 }); ok(a.st === 'closed' && Math.abs(a.R - (.3 * 1 + .4 * 2 + .3 * 1 - .03)) < .03, 'TP1 30% + TP2 40% + qolgani TP1 da: R=' + a.R);
  ok(LAB.dayOff(new Date('2026-12-18T18:30:00Z'), 'XAUUSD') !== '' && LAB.dayOff(new Date('2026-12-18T15:00:00Z'), 'XAUUSD') === '' && LAB.dayOff(new Date('2026-12-17T18:30:00Z'), 'XAUUSD') === '', 'juma NY 13:00 dan keyin yangi Day savdo yoʻq');
  // takror: eski (3 kunlik) ochiq yozuv yangi dvigatelga xalaqit bermaydi
  const old = { sym: 'XAUUSD', src: 'intra', dir: 'buy', st: 'open', created: 1 }, n1 = { ...rec, created: 5 }, n2 = { ...rec, created: 9, st: 'open' }; const D = LAB.dupMark([old, n1, n2]); ok(!D.has(n1) && D.has(n2), 'takror: eski dvigatel alohida, trend ichida — takror'); }
// 7) aniqlik guruhi
{ const f = LAB.accMk([]), a = f({ e: 4000, sl: 3990, t1: 4010, mode: 'swing', sym: 'XAUUSD', mkt: true, eng: 'trend' }); ok(a && a.k === 'swing:gold:trend' && a.g === 'B' && a.p > .43 && a.p < .5, 'aniqlik: trend guruhi, daraja B, p=' + (a && a.p.toFixed(3))); }
console.log(fail ? 'FAILED ' + fail : 'ALL OK'); process.exit(fail ? 1 : 0);
