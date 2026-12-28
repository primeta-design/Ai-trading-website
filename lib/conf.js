'use strict';
/* Skalping tasdiqlari (v82): BUY va SELL uchun 7 ta tekshiruv va xuddi shunday holatlar tarixda necha foiz foydada yopilgani. FAQAT MAʼLUMOT — robot signaliga taʼsir qilmaydi.
   check — sof funksiya, faqat yopilgan shamlardan. Jonli tahlil (lib/analyze.js) ham, tarixiy sinov (research/conf/study.js) ham shu bitta kodni ishlatadi, shuning uchun foiz aynan sahifadagi tekshiruvniki.
   Reja (sinovda ham shu): SL va nishon teng — 0.75 ATR(H1), 50–150 pips oraligʻida; eng koʻpi 2 soat; spred 3 pips.
   Tarix (conf.json): 2024-mart – 2026-dekabr, har M15 yopilishida ikkala tomon. Tasdiqlar soni foizni oshirmagan; faqat trend (M15, H1, H4, D1) yordam bergan, u ham zararsiz chegaragacha. */
const IND = require('../assets/ind.js'), HIST = require('./conf.json');
const K = { zone: 5, near: .6, body: .6, sw: 3, swh: 1, turn: 12, trend: 3, ind: 5, day: [180, 720], sl: .75, lim: [5, 15], small: 3, cap: 7200, spr: .3 };
const KEYS = ['zone', 'close', 'sweep', 'turn', 'trend', 'ind', 'time'], TF = [['M15', 900], ['H1', 3600], ['H4', 14400], ['D1', 86400]];
const r2 = v => Math.round(v * 100) / 100, last = a => a[a.length - 1];
/* tarixdagi katak: a — 4 ta taymfreymdan nechtasi shu tomonda, k — hamma tasdiqlar soni, ok — trend tasdigʻi bormi. Qolgan tasdiqlar 4 guruhda: 0–1, 2, 3, 4–6 */
const cell = (a, k, ok) => [a, Math.min(3, Math.max(0, k - ok - 1))];

/* B: {M5, M15, H1, H4, D1} — yopilgan shamlar; px — narx; A — ATR(H1); near(p) → {n — 9 strategiyadan nechtasi shu joyni koʻrsatadi, lo, hi}; news — yaqin kuchli yangilik yoki null */
function check({ B, px, A, near, G, news = null }) {
  const { SMC, TREND } = G, m = B.M15, q = B.M5, h = B.H1, L = last(m), t = last(q).t + 300, now = q.filter(b => b.t >= L.t + 900), nm = TREND.nyMin(t), quiet = TREND.quiet(t);
  const P15 = SMC.pivots(m, 3), PH = SMC.pivots(h, 3), P5 = SMC.pivots(q, 3), e = last(SMC.structure(q, P5, 3).ev), tr = TF.map(([k, s]) => TREND.dirOf(B[k], s, t)), V = IND.votes(h) || [], v = [1, -1].map(s => V.filter(x => x === s).length), act = !quiet && nm >= K.day[0] && nm < K.day[1];
  const one = s => {
    const w = b => (s > 0 ? b.l : b.h), ex = [...m.slice(-4), ...now].map(w).reduce((a, b) => (s > 0 ? Math.min(a, b) : Math.max(a, b)), px), z = near(ex), sw = SMC.findSweep(m, P15, s, m.length - 1, K.sw) || SMC.findSweep(h, PH, s, h.length - 1, K.swh);   // ex — oxirgi bir soatning cheti
    let g = null; for (let i = P5.length - 1; i >= 0 && g == null; i--) { const p = P5[i]; if (p.k === (s > 0 ? 'H' : 'L') && !q.slice(p.i + 1).some(b => (b.c - p.p) * s > 0)) g = p.p; }   // g — M5 dagi hali yorilmagan oxirgi choʻqqi / tub: shu yorilsa burilish
    const al = tr.filter(x => x === s).length, tn = !!e && e.dir === s && q.length - 1 - e.i < K.turn, c = [z.n >= K.zone && (px - ex) * s <= K.near * A, (L.c - L.o) * s > 0 && (s > 0 ? L.c - L.l : L.h - L.c) >= K.body * (L.h - L.l), !!sw, tn, al >= K.trend, (v[0] - v[1]) * s >= K.ind, act && !news].map(x => (x ? 1 : 0)), k = c.reduce((a, b) => a + b, 0), [i, j] = cell(al, k, c[4]);
    return { k, c, z: z.n >= 3 ? [r2(z.lo), r2(z.hi), z.n] : null, w: sw ? r2(sw.lvl) : null, g: tn ? r2(e.lvl) : g == null ? null : r2(g), h: HIST.now ? HIST.now[i][j] : null };
  };
  const b = one(1), s = one(-1), d = Math.min(K.lim[1], Math.max(K.lim[0], K.sl * A));
  return { t, p: r2(px), k: [b.k, s.k], c: KEYS.map((_, i) => [b.c[i], s.c[i]]), z: [b.z, s.z], m: [L.t + 900, r2(L.c), Math.sign(L.c - L.o)], w: [b.w, s.w], g: [b.g, s.g], tr, v, on: act ? 1 : 0, nw: news ? { t: news.t, n: `${news.cur} ${news.title}` } : null, d: Math.round(d * 10), h: [b.h, s.h], x: [HIST.many, HIST.small, HIST.robot] };
}
module.exports = { check, cell, K, KEYS, HIST };
