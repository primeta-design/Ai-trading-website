'use strict';
/* v52: robot faqat YOPILGAN shamda qaror qilishi kerak — sayt brauzerda ochiq boʻlib, kesh sham oʻrtasida yangilansa ham.
   5 soniyalik tasodifiy narx (seed bilan) → soxta OANDA. A: faqat robot; B: robot + har ~20–40 s da jonli soʻrov yuboradigan sayt. Ikkalasi ham yopilgan shamlardagi qoida bilan bir xil boʻlishi shart. */
const MKT = require('../lib/market'), { LAB, TREND, SCALP } = require('../lib/brain').loadLibs();
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) ok++; else { bad++; console.log('XATO', n, x === undefined ? '' : x); } };
const real = Date.now; let NOW = 0; Date.now = () => NOW;
let sd = 7; const rnd = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; }, g = () => { let s = 0; for (let i = 0; i < 6; i++) s += rnd(); return (s - 3) / .707; };
const SEC = { '1min': 60, '5min': 300, '15min': 900, '1h': 3600, '4h': 14400, '1day': 86400 }, t0 = Date.UTC(2026, 6, 6) / 1e3, DAYS = 75;   // kriptoday uzluksiz bozor: faqat vaqt mantiqi sinaladi
const px = new Float64Array(DAYS * 17280); { let p = 3600, d = 0; for (let i = 0; i < px.length; i++) { if (i % 17280 === 0) d = (rnd() - .5) * .006; p += d + g() * .11; px[i] = p; } }
const idx = t => Math.floor((t - t0) / 5), memo = new Map();
function bar(t, sec, end) { const a = idx(t), b = Math.min(px.length, idx(end)); if (b <= a) return null; let h = -1e9, l = 1e9; for (let i = a; i < b; i++) { if (px[i] > h) h = px[i]; if (px[i] < l) l = px[i]; } return { t, o: px[a], h, l, c: px[b - 1] }; }
const full = (t, sec) => { const k = sec + '|' + t; let v = memo.get(k); if (!v) memo.set(k, v = bar(t, sec, t + sec)); return v; };
const iso = t => new Date(t * 1e3).toISOString().slice(0, 19).replace('T', ' ');
let calls = 0;
const src = { name: 'OANDA', st: { calls: 0, err: '' }, supports: () => true, candles: async (sym, iv, n) => { calls++; const sec = SEC[iv], now = NOW / 1e3, L = Math.floor(now / sec) * sec, o = []; for (let t = L; t >= t0 && o.length < n; t -= sec) { const b = t === L ? bar(t, sec, now) : full(t, sec); if (b) o.push({ datetime: iso(b.t), open: String(b.o), high: String(b.h), low: String(b.l), close: String(b.c) }); } return { meta: {}, values: o }; } };
const a0 = t0 + 70 * 86400, a1 = a0 + 3 * 86400;
async function run(web) {
  const mk = MKT.make({ oanda: src, log: () => {} }), out = [], load = async (iv, n) => { const e = await mk.series('BTC/USD', iv, n, { prio: true }); return LAB.fin(mk.bars(e), SEC[iv], e.at); };
  let nx = a0 + 11; sd = 99;
  for (let t = a0; t < a1; t += 300) {
    if (web) while (nx < t + 8) { NOW = nx * 1e3; for (const iv of ['1min', '5min', '15min', '1h', '4h', '1day']) if (iv === '5min' || rnd() < .4) await mk.series('BTC/USD', iv, 500, { live: true }); nx += 20 + Math.floor(rnd() * 20); }
    NOW = (t + 8) * 1e3; const B = { M5: await load('5min', 500), M15: await load('15min', 500), H1: await load('1h', 400), H4: await load('4h', 260), D1: await load('1day', 320) };
    const r = TREND.build(B, { now: t + 8, sym: 'XAUUSD', spread: .25 }); if (r.state === 'go') out.push(t + ':' + r.dir + ':' + r.st);
    const n = TREND.done(B.M5, 300, t + 8), last = B.M5[n - 1], tr = full(t - 300, 300); if (!last || last.t !== t - 300 || last.c !== tr.c || last.h !== tr.h) out.push('YARIM ' + t);
  }
  return out;
}
(async () => {
  const A = await run(false), B = await run(true);
  const M5 = [], H1 = [], H4 = [], D1 = []; for (let t = t0; t + 300 <= a1; t += 300) M5.push(full(t, 300)); for (let t = t0; t + 3600 <= a1; t += 3600) H1.push(full(t, 3600)); for (let t = t0; t + 14400 <= a1; t += 14400) H4.push(full(t, 14400)); for (let t = t0; t + 86400 <= a1; t += 86400) D1.push(full(t, 86400));
  const rule = new Set(); { const P = TREND.prep(M5); for (let i = 1000; i < M5.length; i++) { const q = TREND.trig(P, i), t = M5[i].t + 300; if (q && TREND.dirOf(D1, 86400, t) === q.d && TREND.dirOf(H4, 14400, t) === q.d && TREND.dirOf(H1, 3600, t) === q.d) rule.add(t); } }
  const st = x => { const v = +x.split(':').pop(); return v; };
  T('yarim sham yoʻq (robot yolgʻiz)', !A.some(x => /YARIM/.test(x)), A.filter(x => /YARIM/.test(x)).length);
  T('yarim sham yoʻq (sayt ochiq)', !B.some(x => /YARIM/.test(x)), B.filter(x => /YARIM/.test(x)).length);
  T('signallar bir xil: robot yolgʻiz = sayt ochiq', JSON.stringify(A) === JSON.stringify(B), [A.length, B.length]);
  T('signal bor (sinov boʻsh emas)', A.length > 5, A.length);
  T('har signal — yopilgan M5 shamdagi qoida', B.every(x => rule.has(st(x)) || rule.has(st(x) + 300)), B.filter(x => !(rule.has(st(x)) || rule.has(st(x) + 300))).slice(0, 5));
  // LAB.fin
  const L = [{ t: 0 }, { t: 300 }, { t: 600 }];
  T('fin: olingan paytda yarim, hozir vaqti oʻtgan → kesiladi', LAB.fin(L, 300, 700e3, 905e3).length === 2); T('fin: yakuniy → qoladi', LAB.fin(L, 300, 901e3, 905e3).length === 3); T('fin: hali shakllanmoqda → qoladi', LAB.fin(L, 300, 700e3, 800e3).length === 3); T('fin: at yoʻq → qoladi', LAB.fin(L, 300, 0, 905e3).length === 3); T('fin: jonli narx qoʻshgan yangi sham qoladi, orada yopilgani kesiladi', LAB.fin(L.concat({ t: 900 }), 300, 700e3, 910e3).map(b => b.t).join() === '0,300,900');
  Date.now = real; console.log(bad ? `fresh_test: ${ok} PASS, ${bad} FAIL` : `fresh_test: ${ok} PASS, 0 FAIL (signallar ${A.length}, qoida ${[...rule].filter(t => t > a0).length})`); process.exit(bad ? 1 : 0);
})();
