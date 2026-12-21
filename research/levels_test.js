'use strict';
// assets/levels.js (daraja xaritasi) uchun sinov: sunʼiy shamlarda Fibonachchi narxlari, tegilgan/tegilmagan, yaxlit narx, kecha High/Low,
// zonalar, sabablar, kelajakka qaramaslik. Ishga tushirish: node research/levels_test.js [XAUUSD_JSON_PAPKA]
// Papka berilsa (M15.json, H1.json, H4.json) — haqiqiy maʼlumotda tasodifiy 200 vaqtda xatosiz ishlashi ham tekshiriladi.
const fs = require('fs'), vm = require('vm'), path = require('path');
const A = path.join(__dirname, '..', 'assets') + path.sep;
const ctx = { Intl, Math, Date, JSON, console, Number, String, Array, Object, Set, Map }; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['engine.js', 'levels.js']) vm.runInContext(fs.readFileSync(A + f, 'utf8'), ctx, { filename: f });
const { LV, SMC } = ctx;
let ok = 0, bad = 0;
const T = (c, m) => { if (c) ok++; else { bad++; console.log('XATO:', m); } };
const near = (a, b, e) => Math.abs(a - b) <= (e == null ? 0.02 : e);

// ---- sunʼiy H1: tekis shovqin → baza (past) → 100 punktlik koʻtarilish → tepa → pastga qaytish ----
const T0 = Date.UTC(2026, 11, 7, 0, 0) / 1000;   // dushanba 00:00 UTC
const closes = [];
for (let i = 0; i < 60; i++) closes.push(3000 + 3 * Math.sin(i * 0.9));
[2998, 2995, 2992, 2990].forEach(v => closes.push(v));           // 60..63: baza pasayishi (pivot past 2988 ≈ 63-bar)
for (let i = 1; i <= 26; i++) closes.push(2990 + i * 4.2);       // koʻtarilish → ≈ 3099
[3096, 3090, 3084, 3078, 3072, 3068].forEach(v => closes.push(v)); // tepadan pasayish
for (let i = 0; i < 14; i++) closes.push(3068 + 2 * Math.sin(i));   // tepada aylanish
const H1 = closes.map((c, i) => { const o = i ? closes[i - 1] : c; return { t: T0 + i * 3600, o, h: Math.max(o, c) + 2, l: Math.min(o, c) - 2, c }; });
const M = []; for (const b of H1) for (let k = 0; k < 4; k++) { const o = k ? M[M.length - 1].c : b.o, c = b.o + (b.c - b.o) * (k + 1) / 4; M.push({ t: b.t + k * 900, o, h: Math.max(o, c) + 0.5, l: Math.min(o, c) - 0.5, c }); }
// ikkala vaqtda ham yuqori/pastki sham aniq boʻlsin: M15 ichidagi umumiy diapazon H1 ga teng boʻlishi shart emas — H1 ni M15 dan qayta yigʻamiz
const agg = (B, sec) => { const out = []; for (const b of B) { const k = Math.floor(b.t / sec) * sec, g = out[out.length - 1]; if (!g || g.t !== k) out.push({ t: k, o: b.o, h: b.h, l: b.l, c: b.c }); else { g.h = Math.max(g.h, b.h); g.l = Math.min(g.l, b.l); g.c = b.c; } } return out; };
const H1b = agg(M, 3600), H4 = agg(M, 14400);
// H4 yetarli boʻlishi uchun orqaga qoʻshimcha shamlar (tekis) qoʻshamiz
const pad = []; for (let i = 40; i >= 1; i--) { const t = H4[0].t - i * 14400, c = 3000; pad.push({ t, o: c, h: c + 3, l: c - 3, c }); }
const H4p = pad.concat(H4);
const padH = []; for (let i = 60; i >= 1; i--) { const t = H1b[0].t - i * 3600, c = 3000 + 3 * Math.sin(i * 0.7); padH.push({ t, o: c, h: c + 2, l: c - 2, c }); }
const padM = []; for (const b of padH) for (let k = 0; k < 4; k++) padM.push({ t: b.t + k * 900, o: b.o, h: b.h, l: b.l, c: b.c });
const Mf = padM.concat(M), H1f = padH.concat(H1b);

const { legs } = LV.legsOf(H1f, 'H1');
const big = legs.filter(g => g.dir > 0 && g.size > 90);
T(big.length >= 1, 'koʻtarilish oyogʻi topilmadi (legsOf)');
const g = big[big.length - 1];
T(g && near(g.p0.p, 2988, 3) && near(g.p1.p, Math.max(...H1f.map(b => b.h)), 0.01), 'oyoq uchlari notoʻgʻri: ' + (g && g.p0.p + ' → ' + g.p1.p));

const map = LV.build(Mf, H1f, H4p);
T(!!map, 'build null qaytardi');
const d = g.p1.p - g.p0.p, fb = (r) => map.levels.find(x => x.k === 'fibret' && x.tf === 'H1' && x.r === r && near(x.p, g.p0.p + (1 - r) * d, 0.05));
const fe = (r) => map.levels.find(x => x.k === 'fibext' && x.tf === 'H1' && x.r === r && near(x.p, g.p0.p + r * d, 0.05));
T(fb(0.618) && fb(0.618).u === true, 'Fib 0.618 topilmadi yoki tegilgan deb belgilangan');
T(fb(0.382) && fb(0.382).u === true, 'Fib 0.382 (3057.8 atrofi) tegilmagan boʻlishi kerak');
const lowAfter = Math.min(...H1f.slice(H1f.indexOf(H1f.find(b => b.h === g.p1.p)) + 1).map(b => b.l));
const ret236 = g.p1.p - 0.236 * d;
T(lowAfter <= ret236 ? (fb(0.236) && fb(0.236).u === false) : (fb(0.236) && fb(0.236).u === true), 'Fib 0.236 tegilganlik holati notoʻgʻri (past ' + lowAfter.toFixed(2) + ', daraja ' + ret236.toFixed(2) + ')');
T(fe(1.618) && fe(1.618).u === true && near(fe(1.618).p, g.p0.p + 1.618 * d, 0.05), 'Fib uzaytma 1.618 notoʻgʻri');
const afterMax = Math.max(...H1f.slice(g.p1.i + 1).map(b => b.h));
T(fe(1) && fe(1).u === !(afterMax >= g.p1.p), 'uzaytma 1 (oyoq uchi) holati notoʻgʻri: afterMax ' + afterMax + ' p1 ' + g.p1.p);
// ikki yoʻnalish: tepa qayta tegilmasa u=true; tegilsa u=false (sunʼiy maʼlumotning ikki nusxasi)
{
  const cl = B => B.map(b => ({ t: b.t, o: b.o, h: b.h, l: b.l, c: b.c }));
  const lo = cl(H1f), hi = cl(H1f);
  for (let i = g.p1.i + 1; i < lo.length; i++) lo[i].h = Math.min(lo[i].h, g.p1.p - 1);
  hi[hi.length - 5].h = g.p1.p + 3;   // tepa qayta urildi (pivot yangi tepa — oyoq oʻzgaradi: faqat 'uzaytma 1' mavjud boʻlsa tekshiramiz)
  const mLo = cl(Mf); for (const b of mLo) if (b.t >= H1f[g.p1.i + 1].t) b.h = Math.min(b.h, g.p1.p - 1);
  const m2 = LV.build(mLo, lo, H4p), e2 = m2 && m2.levels.find(x => x.k === 'fibext' && x.tf === 'H1' && x.r === 1 && near(x.p, g.p1.p, 0.05));
  T(e2 && e2.u === true && e2.stat && e2.stat.n === 2179, 'tepa qayta tegilmaganda uzaytma 1 tegilmagan boʻlib, statistika bilan chiqishi kerak: ' + JSON.stringify(e2 && { u: e2.u, st: !!e2.stat }));
  const m3 = LV.build(Mf, hi, H4p), e3 = m3 && m3.levels.find(x => x.k === 'fibext' && x.tf === 'H1' && x.r === 1 && near(x.p, g.p1.p, 0.05));
  T(!e3 || e3.u === false, 'tepa qayta urilganda uzaytma 1 tegilgan (u=false) boʻlishi kerak yoki oyoq almashgan');
}
// statistika (jadvaldan): 0.618 H1 — n=1789, 50.4%; tasodifiy 47.8% → farq yoʻq
const s618 = fb(0.618).stat;
T(s618 && s618.n === 1789 && near(s618.p, 0.504, 0.0005) && near(s618.base, 0.478, 0.0005) && s618.v === 'eq', '0.618 statistikasi notoʻgʻri: ' + JSON.stringify(s618));
const s1618 = fe(1.618).stat;
T(s1618 && s1618.v === 'dn' && s1618.p < s1618.base, '1.618 uzaytma: koʻproq oʻtib ketishi (dn) kerak: ' + JSON.stringify(s1618));
T(!fb(0.236) || fb(0.236).u || fb(0.236).stat === null, 'tegilgan darajaga statistika berilmasligi kerak');

// yaxlit narx
const r50 = map.levels.filter(x => x.k === 'round');
T(r50.length > 0 && r50.every(x => x.v % 50 === 0 && (x.cls === 'r100') === (x.v % 100 === 0)), 'yaxlit narxlar 50 ning karralisi emas');
{
  const want = []; for (let v = Math.ceil((map.price - 6 * map.atr) / 50) * 50; v <= map.price + 6 * map.atr; v += 50) want.push(v);
  T(want.length >= 1 && want.join() === r50.map(x => x.v).join(), 'yaxlit narxlar toʻplami notoʻgʻri: ' + r50.map(x => x.v) + ' kutilgan ' + want);
  T(r50.some(x => x.v === 3050 && x.u === true && x.stat && x.stat.n === 1529), '3050 yaxlit daraja statistika bilan chiqishi kerak');
}
// zonalar
T(map.zones.every((z, i, a) => !i || a[i - 1].mid <= z.mid), 'zonalar tartiblanmagan');
T(map.zones.every(z => z.hi - z.lo <= 0.5 * map.atr + 1e-6), 'zona eni 0.5 ATR dan oshdi');
T(map.zones.every(z => z.items.every(x => x.u)), 'zonaga tegilgan daraja kirib qolgan');
T(map.zones.every(z => z.n === z.srcs.length && z.n >= 1), 'zona manbalari soni notoʻgʻri');
const ar = LV.around(map, 3, 6);
T(ar.up.length <= 3 && ar.dn.length <= 3 && ar.up.every(z => z.mid > map.price) && ar.dn.every(z => z.mid <= map.price), 'around() notoʻgʻri tomonlarni qaytardi');
T(ar.up.every((z, i, a) => !i || a[i - 1].mid <= z.mid) && ar.dn.every((z, i, a) => !i || a[i - 1].mid >= z.mid), 'around() masofa boʻyicha tartiblanmagan');
// kecha High/Low: mustaqil hisob
const dk = SMC.dayKey, cur = dk(Mf[Mf.length - 1].t), days = {};
for (const b of H1f) { const k = dk(b.t); (days[k] = days[k] || { h: -Infinity, l: Infinity }); days[k].h = Math.max(days[k].h, b.h); days[k].l = Math.min(days[k].l, b.l); }
const prev = Object.keys(days).map(Number).filter(k => k < cur).sort((a, b) => a - b).pop();
const pdh = map.levels.find(x => x.r === 'PDH'), pdl = map.levels.find(x => x.r === 'PDL');
T(pdh && near(pdh.p, days[prev].h, 0.01) && pdl && near(pdl.p, days[prev].l, 0.01), 'PDH/PDL notoʻgʻri: ' + (pdh && pdh.p) + ' / ' + days[prev].h);
// sabablar
const rs = LV.reasons(map, 'buy', fb(0.618).p, g.p1.p);
T(rs.near.some(x => x.l.some(l => l.startsWith('Fib 0.618'))), 'kirish Fib 0.618 da: sabablarda koʻrinishi kerak');
T(rs.np >= 1 && rs.path.length >= 1 && rs.path.length <= 3 && rs.path.every(x => x.p > fb(0.618).p), 'TP1 yoʻlidagi darajalar notoʻgʻri');
T(rs.near.length >= 1 && rs.near.length <= 4 && rs.nn >= rs.near.length && rs.zn >= rs.near.length && rs.near.every((x, i, a) => !i || Math.abs(a[i - 1].p - fb(0.618).p) <= Math.abs(x.p - fb(0.618).p) + 1e-9), 'near: 4 tagacha, kirishga yaqinlik boʻyicha');
T(rs.fam.fib >= 1 && Object.values(rs.fam).every(v => v >= 1) && Object.keys(rs.fam).every(k => ['fib', 'swing', 'round', 'ref'].includes(k)), 'oila hisoblari notoʻgʻri: ' + JSON.stringify(rs.fam));
{ // yaqin darajalar bitta nuqtaga birlashadi; tegilmagan nuqta tarixiy hisob bilan keladi
  const w0 = rs.near.find(x => x.l.some(l => l.startsWith('Fib 0.618')));
  T(w0 && w0.u >= 1 && w0.pr > 0.4 && w0.pr < 0.6 && w0.b > 0.4 && w0.b < 0.6 && ['eq', 'up', 'dn'].includes(w0.vd), 'Fib 0.618 nuqtasi tarixiy hisob bilan chiqishi kerak: ' + JSON.stringify(w0));
  const st = (o) => LV.stat(o);
  const m2 = { price: 101, atr: 1, levels: [
    { k: 'swing', tf: 'H1', s: 'L', p: 100.6, src: 'a', lab: 'A', u: true, stat: st({ k: 'swing', tf: 'H1', s: 'L' }) },
    { k: 'fibret', tf: 'H1', r: 0.5, p: 100.95, src: 'b', lab: 'B', u: false, stat: null },
    { k: 'round', cls: 'r50', p: 101.0, src: 'c', lab: 'C', u: true, stat: st({ k: 'round', cls: 'r50' }) },
    { k: 'swing', tf: 'H4', s: 'H', p: 101.0, src: 'f', lab: 'F', u: true, stat: null },
    { k: 'ref', tf: 'H1', r: 'PDH', p: 101.05, src: 'd', lab: 'D', u: true, stat: st({ k: 'ref', tf: 'H1', r: 'PDH' }) },
    { k: 'swing', tf: 'H4', s: 'H', p: 130, src: 'e', lab: 'E', u: true, stat: st({ k: 'swing', tf: 'H4', s: 'H' }) }] };
  const r2 = LV.reasons(m2, 'buy', 101, 140, 0.5);
  T(r2.nn === 5 && r2.zn === 2 && r2.near.length === 2, 'nuqtalarni birlashtirish (5 manba, 2 nuqta): ' + JSON.stringify(r2.near));
  const z2 = r2.near.find(x => x.p > 100.9);
  T(z2 && z2.n === 4 && z2.u === 3 && z2.l.join() === 'B,C,F' && z2.vd && z2.pr != null && near(z2.p, 101.0, 0.011), 'birlashgan nuqta: 4 manba, 3 tegilmagan, 3 nom: ' + JSON.stringify(z2));
  T(r2.path.length === 1 && r2.path[0].p === 130 && r2.np === 1 && r2.pfam.swing === 1 && r2.fam.swing === 2 && r2.fam.fib === 1 && r2.fam.round === 1 && r2.fam.ref === 1, 'yoʻldagi daraja va oilalar: ' + JSON.stringify([r2.path, r2.fam, r2.pfam]));
  const r3 = LV.reasons(m2, 'sell', 101, 70, 0.5);
  T(r3.path.length === 0 && r3.np === 0, 'SELL: TP1 pastda, yoʻlda daraja yoʻq');
  // tegilmagan nuqta biroz uzoqroq boʻlsa ham afzal (5 nuqtadan 4 tasi qoladi)
  const ps = [100.3, 100.6, 100.9, 101.2, 101.34], lv5 = ps.map((p, i) => ({ k: 'swing', tf: 'H1', s: 'L', p, src: 's' + i, lab: 'S' + i, u: i === 4, stat: i === 4 ? st({ k: 'swing', tf: 'H1', s: 'L' }) : null }));
  const r4 = LV.reasons({ price: 100, atr: 1, levels: lv5 }, 'buy', 100, null, 2);
  T(r4.near.length === 4 && r4.near.some(x => x.l[0] === 'S4') && !r4.near.some(x => x.l[0] === 'S3') && r4.zn === 5 && r4.nn === 5, 'tegilmagan nuqta afzal: ' + JSON.stringify(r4.near.map(x => x.l[0])));
}
const rs2 = LV.reasons(map, 'sell', fb(0.382).p, g.p0.p);
T(rs2.path.every(x => x.p < fb(0.382).p), 'SELL: yoʻldagi darajalar kirishdan pastda boʻlishi kerak');
T(LV.reasons(null, 'buy', 1, 2).near.length === 0 && LV.reasons(null, 'buy', 1, 2).nn === 0, 'reasons(null) boʻsh boʻlishi kerak');
// kelajakka qaramaslik: oxirgi 10 ta M15 va 3 ta H1 ni olib tashlasak, shu paytgacha yaratilgan oyoqlar oʻzgarmasligi kerak
const sh = LV.legsOf(H1f.slice(0, H1f.length - 3), 'H1').legs, lg = LV.legsOf(H1f, 'H1').legs;
T(sh.every(s => lg.some(l => l.p0.i === s.p0.i && l.p1.i === s.p1.i && l.m === s.m)), 'kelajak maʼlumot oldingi oyoqlarni oʻzgartirdi (look-ahead)');
// maʼlumot yetarli boʻlmasa
T(LV.build(Mf.slice(0, 10), H1f.slice(0, 10), H4p.slice(0, 5)) === null, 'kam maʼlumotda null kutilgan');
// stat(): tur kaliti
T(LV.stat({ k: 'round', cls: 'r100', tf: 'H1' }).v === 'dn' && LV.stat({ k: 'swing', tf: 'H1', s: 'L' }).v === 'eq' && LV.stat({ k: 'fibret', tf: 'H1', r: 0.618 }).v === 'eq', 'stat() hukmi notoʻgʻri');
// hukmlar ataylab qattiq: bir necha oʻnlab tur orasidan tasodifan «farq» chiqmasin
{ const v = Object.keys(LV.STAT).filter(k => !k.startsWith('cf|') && !k.startsWith('null|')).map(k => { const a = k.split('|'); return LV.stat(a[0] === 'fibret' || a[0] === 'fibext' ? { k: a[0], tf: a[1], r: +a[2] } : a[0] === 'swing' ? { k: 'swing', tf: a[1], s: a[2] } : a[0] === 'round' ? { k: 'round', cls: a[1] } : { k: 'ref', tf: 'H1', r: a[1] }); });
  T(v.filter(x => x.v === 'up').length === 0, 'hech bir tur «tasodifiydan yaxshiroq» hukm olmasligi kerak (qattiq chegara)');
  T(v.filter(x => x.v === 'dn').length >= 2 && v.filter(x => x.v === 'dn').length <= 8, 'qattiq chegarada «oʻtib ketgan» hukmlar soni: ' + v.filter(x => x.v === 'dn').length); }
T(Object.keys(LV.STAT).filter(k => !k.startsWith('cf|') && !k.startsWith('null|')).every(k => LV.STAT[k][0] >= 140 && LV.STAT[k][1] > 0.3 && LV.STAT[k][1] < 0.7), 'STAT jadvalida shubhali qiymat');

// ---- ixtiyoriy: haqiqiy maʼlumot ----
const dir = process.argv[2];
if (dir && fs.existsSync(path.join(dir, 'M15.json'))) {
  const toB = a => a.map(r => ({ t: r[0], o: r[1], h: r[2], l: r[3], c: r[4] }));
  const RM = toB(JSON.parse(fs.readFileSync(path.join(dir, 'M15.json')))), RH = toB(JSON.parse(fs.readFileSync(path.join(dir, 'H1.json')))), R4 = toB(JSON.parse(fs.readFileSync(path.join(dir, 'H4.json'))));
  const win = (B, t, n) => { let lo = 0, hi = B.length; while (lo < hi) { const m = (lo + hi) >> 1; if (B[m].t <= t) lo = m + 1; else hi = m; } return B.slice(Math.max(0, lo - n), lo); };
  let seed = 11, e = 0; const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
  for (let k = 0; k < 200; k++) {
    const t = RM[Math.floor(1000 + rnd() * (RM.length - 2000))].t;
    try { const m = LV.build(win(RM, t, 500), win(RH, t, 400), win(R4, t, 260)); if (!m || !m.levels.every(x => Number.isFinite(x.p) && Number.isFinite(x.da)) || !m.zones.every(z => z.hi - z.lo <= 0.5 * m.atr + 1e-6)) e++; } catch (x) { e++; }
  }
  T(e === 0, 'haqiqiy maʼlumotda ' + e + ' ta xato (200 tasodifiy vaqt)');
  const l1 = LV.legsOf(RH, 'H1').legs.length;
  console.log('haqiqiy maʼlumot: H1 oyoqlar', l1);
}
console.log(ok + ' PASS, ' + bad + ' FAIL');
process.exit(bad ? 1 : 0);
