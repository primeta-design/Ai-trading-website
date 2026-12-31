'use strict';
/* AI signallari (v84): skalping gʻoyasi ham signal — foizi, tasdigʻi va isboti koʻrsatiladi, natijasi oxirigacha kuzatiladi. Uch manba (rec.src):
     b — bot oʻzi topadi: 3 sabab bir vaqtda boʻlsa — trend (M15, H1, H4 va D1 hammasi shu tomonda), kuchli zona (oxirgi bir soatning cheti 9 strategiyadan 5+ tasi koʻrsatgan joyda), M5 burilishi (M5 shami oxirgi choʻqqi yoki tubdan nariga yopildi);
     c — Claude suhbatda bergan gʻoya: sharti kutiladi, bajarilsa — savdo kabi kuzatiladi;
     s — grafikdagi SMC rejasi (assets/scalp.js).
   Foiz va isbot — lib/ideahist.js: 2024-yildan beri xuddi shunday paytda xuddi shunday SL va nishon bilan savdo necha foiz foydada yopilgani va zarar qilmaslik uchun nechasi kerakligi. */
const SC = require('./sc'), { facts, meet, span } = require('./analyze');
const K = { al: 4, zn: 5, look: 12, buf: .1, sl: [5, 11], at: 2, lk: .75, tp: 2, max: 20, cap: 120, late: .25 };   // look — necha M5 sham; buf — ATR(H1) ulushi; sl, at, lk, max — $ (10 pips = $1); tp — SL ga nisbatan; cap — daqiqa; late — narx shamdan keyin SL ning shuncha qismidan uzoqlashsa, kech
const TF4 = [['M15', 900], ['H1', 3600], ['H4', 14400], ['D1', 86400]], r2 = v => (v == null ? null : Math.round(v * 100) / 100), last = a => a[a.length - 1], clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* M5 tuzilmasi: e — oxirgi shamning oʻzida yorilish boʻlsa (BOS/CHoCH), P — choʻqqi va tublar */
function turn(q, SMC) { const P = SMC.pivots(q, 3), e = last(SMC.structure(q, P, 3).ev); return { P, e: e && e.i === q.length - 1 ? e : null }; }
/* Hozirgi manzara: BUY (b) va SELL (s) uchun uch sabab. B — {M5, M15, H1, H4, D1} yopilgan shamlar, px — narx. Sof funksiya: jonli bot ham, tarixiy sinov ham shu kodda.
   al — 4 ta taymfreymdan nechtasi shu tomonda; ex — oxirgi bir soatning cheti; z — [past, yuqori, 9 tadan nechta]: shu chetdagi zona, u kuchsiz boʻlsa — narx borishi kerak boʻlgan keyingi kuchli zona; g — M5 shu narxdan nariga yopilsa burilish; ok — [trend, zona, burilish] */
function look(B, px, G) {
  const { SMC, TREND } = G, q = B.M5.slice(-400), t = last(q).t + 300, { P, e } = turn(q, SMC), f = facts({ ...B, M5: q }, px, G), A = f.atr, near = p => meet(f.pts, p, .35 * A), tr = TF4.map(([k, s]) => TREND.dirOf(B[k], s, t));
  const one = s => {
    const ex = q.slice(-K.look).reduce((v, b) => (s > 0 ? Math.min(v, b.l) : Math.max(v, b.h)), s * Infinity), z0 = near(ex), zn = z0.n >= K.zn; let z = zn ? z0 : null; for (let d = .1 * A; !z && d <= 4 * A; d += .1 * A) { const y = near(px - s * d); if (y.n >= K.zn) z = y; }
    const p = [...P].reverse().find(x => x.k === (s > 0 ? 'H' : 'L')), free = p && !q.slice(p.i + 1).some(b => (b.c - p.p) * s > 0), al = tr.filter(v => v === s).length, tn = !!e && e.dir === s, w = z && span(z, A);
    return { s, al, ex: r2(ex), z: z ? [w.lo, w.hi, z.n] : null, g: r2(tn ? e.lvl : free ? p.p : null), ok: [al >= K.al, zn, tn].map(Number) };
  };
  return { t, px: r2(px), A: r2(A), tr, b: one(1), s: one(-1) };
}
/* Bot rejasi: SL — qaytish chetidan biroz narida (50–110 pips); foyda qulfi; nishon — SL ning 2 barobari (koʻpi bilan 200 pips); eng koʻpi 2 soat. o: {at, lk, cap} */
function open(x, A, e, t, o = {}) {
  const s = x.s, d = clamp((e - x.ex) * s + K.buf * A, ...K.sl), at = o.at === undefined ? K.at : o.at, lk = o.lk === undefined ? K.lk : o.lk;
  return { s, L: x.g, e: r2(e), sl0: r2(e - s * d), sl: r2(e - s * d), t1: at ? r2(e + s * at) : null, lk: at ? r2(e + s * lk) : null, t3: r2(e + s * Math.min(K.max, (o.tp || K.tp) * d)), t, lt: t, cap: o.cap || K.cap, lkd: 0, st: 'open' };
}
const hit = x => x.ok.every(Boolean);
module.exports = { K, turn, look, open, hit, r2, last, SC };
