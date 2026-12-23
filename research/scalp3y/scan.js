'use strict';
/* v61: skalping qoidasining 3 yillik tekshiruvi (serverda bir marta yurgizilgan, 23-dekabr 2026; natija — result.json, jadval — `node table.js`). OANDA bid/ask narxlari: M1 2024-yanvardan bugungacha (sahifama-sahifa, oldinga), ≥4 soat tegilmagan darajalarda kirish S5 shamlarida.
   Faqat yigʻindilar saqlanadi (kv `sc_long`): kalit → [savdo, foydada, yigʻindi, kvadratlar, haqiqiy spred bilan foydada, haqiqiy spred bilan yigʻindi].
   Har 10 sahifada bazaga yoziladi — server qayta ishga tushsa, oʻsha joydan davom etadi. */
const SC = require('../../lib/sc'), K = SC.K, VER = 1, SYM = 'XAU/USD', FROM = Date.UTC(2024, 0, 1) / 1e3, TAIL = 420;
/* chiqish rejalari (pips): at — qulf narxi, lk — SL shu yerga, f — qulfda yopiladigan ulush. b — saytdagi qoida, a — birinchi sinovdagi (⅓ yopiladi, SL kirishga) */
const PL = { b: { at: 20, lk: 7.5, f: 0, sl: 100, tp: 300, cap: 120 }, a: { at: 20, lk: 0, f: 1 / 3, sl: 100, tp: 300, cap: 120 }, c: { at: 30, lk: 12.5, f: 0, sl: 100, tp: 300, cap: 120 }, d: { at: 40, lk: 12.5, f: 0, sl: 100, tp: 300, cap: 120 }, e: { at: 20, lk: 7.5, f: 0, sl: 60, tp: 300, cap: 120 }, n: { at: 0, lk: 0, f: 0, sl: 100, tp: 300, cap: 120 } };
const DEL = { b: [8, 30, 60] };   // kirish kechikishi (s): b — 8, b30, b60

/* Bitta savdo. path: [{t, d (s), o, h, l, c, sp}], kirish — birinchi shamning ochilishida. Sham ichida avval SL, qulf keyingi shamdan amal qiladi (SC.step bilan bir xil) */
function sim(path, s, P) {
  const e = path[0].o, t0 = path[0].t, TP = e + s * P.tp / 10, Q = P.at ? e + s * P.at / 10 : null; let S = e - s * P.sl / 10, lk = 0, x = null, q;
  for (q of path) {
    const ad = s > 0 ? q.l : q.h, fv = s > 0 ? q.h : q.l;
    if ((ad - S) * s <= 0) { x = (q.c - S) * s < -3 ? q.c : S; break; }
    if ((fv - TP) * s >= 0) { if (Q != null) lk = 1; x = TP; break; }
    if (Q != null && !lk && (fv - Q) * s >= 0) { lk = 1; S = e + s * P.lk / 10; }
    if (q.t + q.d - t0 >= P.cap * 60) { x = q.c; break; }
  }
  if (x == null) return null;
  const v = (x - e) * s * 10, g = lk && P.f ? P.f * P.at + (1 - P.f) * v : v; return { p: g - K.cost, r: g - (path[0].sp + q.sp) / 2, end: q.t + q.d };
}
function add(Z, k, r) { const z = Z[k] || (Z[k] = [0, 0, 0, 0, 0, 0]); z[0]++; if (r.p > 0) z[1]++; z[2] = Math.round((z[2] + r.p) * 10) / 10; z[3] = Math.round(z[3] + r.p * r.p); if (r.r > 0) z[4]++; z[5] = Math.round((z[5] + r.r) * 10) / 10; }
const bin = h => h < 1 ? 0 : h < 4 ? 1 : h < 12 ? 4 : h < 24 ? 12 : h < 72 ? 24 : 72;

function make({ db, oanda, LAB, log = console.log, pause = 0 }) {
  let Z = null, run = false, stop = false;
  const row = (q, d) => ({ t: q[0], d, o: (q[1] + q[5] / 2) / 1e3, h: (q[2] + q[6] / 2) / 1e3, l: (q[3] + q[7] / 2) / 1e3, c: (q[4] + q[8] / 2) / 1e3, sp: q[5] / 100 });
  async function start(now = Date.now()) {
    if (run || !oanda || !oanda.page) return 0; run = true; stop = false;
    try {
      Z = await db.kvGet('sc_long'); if (!Z || Z.ver !== VER) Z = { ver: VER, next: FROM, T: {}, busy: 0, prev: null, z: {}, done: 0, pages: 0, s5: 0, miss: 0, from: FROM }; if (Z.done) return 0;
      let B = [], i0 = 0; const T = new Map(Object.entries(Z.T).map(([k, v]) => [+k, v])), t0 = Z.first || 0, mark = b => { for (let z = Math.ceil(b.l / K.step) * K.step; z <= b.h; z += K.step) T.set(z, b.t + 60); };
      if (Z.prev) B = Z.prev.map(q => ({ t: q[0], d: 60, o: q[1], h: q[2], l: q[3], c: q[4], sp: q[5] })), i0 = Z.i0; let first = t0;
      for (;;) {
        if (stop) return -1;
        const j = await oanda.page(SYM, 'M1', { from: Z.next, n: 5000 }), R = j.rows.filter(q => q[0] >= Z.next && q.slice(0, 9).every(Number.isFinite)).map(q => row(q, 60)); Z.pages++;
        if (!first && R.length) first = Z.first = R[0].t; B = B.concat(R); if (R.length) Z.next = R[R.length - 1].t + 60;
        const last = R.length < 1000 || Z.next * 1e3 > now - 36e5, lim = B.length - (last ? 0 : TAIL); let i = Math.max(1, i0);
        for (; i < lim; i++) {
          const b = B[i], x = b.t - B[i - 1].t <= 1800 ? SC.hit(B[i - 1].c, b.h, b.l) : null; if (!x) { mark(b); continue; }
          const z = T.get(x.L), age = (b.t - (z == null ? first : z)) / 3600; mark(b);
          if (b.t - first < 86400 || LAB.dayOff(new Date(b.t * 1e3), 'XAUUSD') || i + 1 >= B.length || B[i + 1].t - b.t > 1800) continue;
          const y = new Date(b.t * 1e3).getUTCFullYear() % 100, g = bin(age);
          /* hamma signal ketma-ket (bir vaqtda bitta), kirish — keyingi M1 ochilishi */
          if (b.t >= Z.busy && B[i + 1].sp <= K.spr) { const r = sim(B.slice(i + 1, i + 1 + TAIL), x.s, PL.b); if (r) { add(Z.z, 'm|' + g + '|' + y, r); Z.busy = r.end; } }
          if (g < 4) continue;
          /* kamida 4 soat tegilmagan daraja: kirish S5 da, kesilgandan 8 / 30 / 60 soniya keyin */
          let S = []; try { const q = await oanda.page(SYM, 'S5', { to: b.t + 660, n: 150 }); S = q.rows.filter(v => v[0] >= b.t && v.slice(0, 9).every(Number.isFinite)).map(v => row(v, 5)); Z.s5++; } catch (e) { S = []; } if (pause) await new Promise(r => setTimeout(r, pause));
          const k = S.findIndex(q => q.t < b.t + 60 && (x.s > 0 ? q.h >= x.L : q.l <= x.L)); if (k < 0) { Z.miss++; continue; }
          const te = S[S.length - 1].t + 5; let n = i; while (n < B.length && B[n].t < te) n++; const M = B.slice(n, n + TAIL), ty = x.L % 100 ? 50 : 100;
          for (const nm in PL) for (const dl of DEL[nm] || [8]) { const p = S.findIndex(q => q.t >= S[k].t + dl); if (p < 0 || S[p].sp > K.spr) continue; const r = sim(S.slice(p).concat(M), x.s, PL[nm]); if (r) add(Z.z, [nm + (dl === 8 ? '' : dl), g, ty, y].join('|'), r); }
        }
        i0 = Math.max(1, i); if (last) { Z.done = 1; Z.to = Z.next; }
        const cut = Math.max(0, i0 - 1); B = B.slice(cut); i0 -= cut;
        if (last || Z.pages % 10 === 0) { Z.T = Object.fromEntries(T); Z.prev = last ? null : B.map(b => [b.t, b.o, b.h, b.l, b.c, b.sp]); Z.i0 = i0; await db.kvSet('sc_long', Z); }
        if (last) { log(`skalping uzoq tekshiruv tugadi: ${Z.pages} sahifa, S5 ${Z.s5}`); return 1; }
      }
    } catch (e) { log('skalping uzoq tekshiruv: ' + ((e && e.message) || e)); if (Z) Z.err = String((e && e.message) || e).slice(0, 120); return -1; } finally { run = false; }
  }
  return { start, stop: () => { stop = true; }, view: () => Z && { done: Z.done, run, next: Z.next, first: Z.first, to: Z.to, pages: Z.pages, s5: Z.s5, miss: Z.miss, err: Z.err || '', z: Z.z } };
}
module.exports = { make, sim, PL, bin };
