'use strict';
/* v62: ⭐ skalping signallarining tarixi — 2024-yanvardan buyon, serverda bir marta, fonda (≈5 daqiqa).
   ⭐ — kamida 24 soat tegilmagan yaxlit $100 daraja kesilishi (SC.isStar). M1 sahifalari oldinga oʻqiladi, har ⭐ da kirish robot kabi: kesilgandan 8 soniya keyingi haqiqiy S5 narxi, yoʻl — S5, keyin M1.
   Yozuvlar `sc` jadvaliga (rec.h = 2) tushadi; har 10 sahifada holat bazaga yoziladi — server qayta ishga tushsa, oʻsha joydan davom etadi. */
const SC = require('./sc'), K = SC.K, VER = 1, SYM = 'XAU/USD', FROM = Date.UTC(2024, 0, 1) / 1e3, TAIL = 420, KEY = 'sc_star';
const num = q => q.slice(0, 9).every(Number.isFinite), row = q => ({ t: q[0], o: (q[1] + q[5] / 2) / 1e3, h: (q[2] + q[6] / 2) / 1e3, l: (q[3] + q[7] / 2) / 1e3, c: (q[4] + q[8] / 2) / 1e3, sp: q[5] / 100 });

function make({ db, oanda, LAB, log = console.log, onDone = () => {} }) {
  let Z = null, run = false, stop = false;
  /* Bitta ⭐: S5 dan kirish, natija. null — S5 yoʻq, spred keng yoki yoʻl tugamadi */
  async function one(b, x, age, M) {
    const q = await oanda.page(SYM, 'S5', { to: b.t + 660, n: 150 }), S = q.rows.filter(v => v[0] >= b.t && num(v)).map(row);
    const k = S.findIndex(v => v.t < b.t + 60 && (x.s > 0 ? v.h >= x.L : v.l <= x.L)); if (k < 0) return null; const p = S.findIndex(v => v.t >= S[k].t + 8); if (p < 0 || S[p].sp > K.spr) return null;
    const r = SC.open(x, S[p].o, S[p].t * 1e3, { age, sp: S[p].sp, h: 2 }), te = S[S.length - 1].t + 5;
    for (const v of S.slice(p)) if (SC.step(r, v.h, v.l, v.c, (v.t + 5) * 1e3) === 'x') break;
    if (r.st === 'open') for (const v of M) if (v.t >= te && SC.step(r, v.h, v.l, v.c, (v.t + 60) * 1e3) === 'x') break;
    return r.st === 'closed' ? r : null;
  }
  async function start(now = Date.now()) {
    if (run || !oanda || !oanda.page) return 0; run = true; stop = false;
    try {
      Z = await db.kvGet(KEY); if (!Z || Z.ver !== VER) Z = { ver: VER, next: FROM, T: {}, first: 0, prev: null, i0: 0, done: 0, pages: 0, n: 0, miss: 0 }; if (Z.done) return 0;
      const T = new Map(Object.entries(Z.T).map(([k, v]) => [+k, v])), mark = b => { for (let z = Math.ceil(b.l / 100) * 100; z <= b.h; z += 100) T.set(z, b.t + 60); };
      const n0 = await db.kvGet('sc_start') || now;   // jonli robot yoqilgandan keyingi signallar tarixga ikkinchi marta yozilmaydi
      let B = (Z.prev || []).map(q => ({ t: q[0], o: q[1], h: q[2], l: q[3], c: q[4] })), i0 = Z.i0;
      for (;;) {
        if (stop) return -1;
        const j = await oanda.page(SYM, 'M1', { from: Z.next, n: 5000 }), R = j.rows.filter(q => q[0] >= Z.next && num(q)).map(row); Z.pages++;
        if (!Z.first && R.length) Z.first = R[0].t; B = B.concat(R); if (R.length) Z.next = R[R.length - 1].t + 60;
        const last = R.length < 1000 || Z.next * 1e3 > now - 36e5, lim = B.length - (last ? 0 : TAIL); let i = Math.max(1, i0);
        for (; i < lim; i++) {
          const b = B[i], x = b.t - B[i - 1].t <= 1800 ? SC.hit(B[i - 1].c, b.h, b.l) : null; if (!x) { mark(b); continue; }
          const z = T.get(x.L), age = b.t - (z == null ? Z.first : z); mark(b);
          if (!SC.isStar({ L: x.L, age }) || b.t - Z.first < 86400 || (b.t + 60) * 1e3 > n0 || LAB.dayOff(new Date(b.t * 1e3), 'XAUUSD')) continue;
          const r = await one(b, x, age, B.slice(i, i + TAIL)); if (!r) { Z.miss++; continue; }
          await db.q("INSERT INTO sc(k,st,rec,created_at,closed_at) VALUES($1,'closed',$2,to_timestamp($3),to_timestamp($4)) ON CONFLICT(k) DO UPDATE SET rec=EXCLUDED.rec", ['h|' + r.L + '|' + Math.floor(r.t / 1e3), JSON.stringify(r), r.t / 1e3, r.xt / 1e3]); Z.n++;
        }
        i0 = Math.max(1, i); const cut = i0 - 1; B = B.slice(cut); i0 -= cut;
        if (last || Z.pages % 10 === 0) { Object.assign(Z, { T: Object.fromEntries(T), prev: last ? null : B.map(b => [b.t, b.o, b.h, b.l, b.c]), i0, done: last ? 1 : 0, to: Z.next }); await db.kvSet(KEY, Z); }
        if (last) { log(`skalping ⭐ tarixi: ${Z.n} signal, ${Z.pages} sahifa`); onDone(); return 1; }
      }
    } catch (e) { log('skalping ⭐ tarixi: ' + ((e && e.message) || e)); return -1; } finally { run = false; }
  }
  return { start, stop: () => { stop = true; }, view: () => Z && { done: Z.done, run, next: Z.next, pages: Z.pages, n: Z.n, miss: Z.miss } };
}
module.exports = { make };
