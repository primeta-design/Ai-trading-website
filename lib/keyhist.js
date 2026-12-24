'use strict';
/* v63: kuchli darajalar tarixi — 2024-yanvardan buyon, serverda bir marta, fonda (≈6–8 daqiqa). Ikkala sahifa uchun: «Skalping» (sc jadvali, rec.h = 2) va «Day trade» (kv `key_hist`.day, uch chiqish rejasi).
   Daraja kesilishi — TREND.tracker (yaxlit $100 va 10 kunlik choʻqqi/tub, 24 soat tegilmagan), M1 sahifalari oldinga oʻqiladi. Kirish robot kabi: kesilgandan 8 soniya keyingi haqiqiy S5 narxi, yoʻl — S5, keyin M1.
   Robot qoidalari bir xil: taqiqlangan soatlar, juma/bayram, spred chegarasi, bir vaqtda bitta savdo. Yangilik filtri yoʻq (eski taqvim saqlanmaydi). Jarayon yarmida toʻxtasa — boshidan boshlanadi (yozuvlar takrorlanmaydi). */
const SC = require('./sc'), VER = 1, SYM = 'XAU/USD', S0 = 'XAUUSD', WARM = Date.UTC(2023, 11, 8) / 1e3, FROM = Date.UTC(2024, 0, 1) / 1e3, TAIL = 420, KEY = 'key_hist';
const num = q => q.slice(0, 9).every(Number.isFinite), row = q => ({ t: q[0], o: (q[1] + q[5] / 2) / 1e3, h: (q[2] + q[6] / 2) / 1e3, l: (q[3] + q[7] / 2) / 1e3, c: (q[4] + q[8] / 2) / 1e3, sp: q[5] / 100 });
const r2 = v => Math.round(v * 100) / 100;
/* Day savdosi yozuvi (SC.step tushunadigan koʻrinishda): SL, qulf, nishon — TREND.levels, vaqt — TREND.capOf */
function dayOpen(TREND, x, e, t, atr, pl, sp0) {
  const v = TREND.levels(x.s, e, atr, S0, sp0, pl, 1); if (!v) return null;
  return { s: x.s, L: x.L, k: x.k, e: r2(e), sl0: r2(v.sl), sl: r2(v.sl), t1: r2(v.t1), lk: v.lk == null ? null : r2(v.lk), t3: r2(v.t3), t, lt: t, age: Math.round(x.age), cap: TREND.capOf(t / 1e3), lkd: 0, st: 'open', R: v.R };
}
/* yozuv ↔ ixcham qator */
const F = ['t', 's', 'L', 'k', 'age', 'e', 'sl0', 't1', 'lk', 't3', 'exit', 'xt', 'res', 'p'], pack = r => F.map(k => r[k] === undefined ? null : r[k]), unpack = a => { const o = { h: 2, st: 'closed' }; F.forEach((k, i) => { o[k] = a[i]; }); o.sl = o.sl0; return o; };

function make({ db, oanda, LAB, TREND, log = console.log, onDone = () => {} }) {
  let Z = null, run = false, stop = false, prog = null; const sp0 = (LAB.INS[S0] || {}).sp || 0;
  /* Bitta kesilish: S5 yoʻli. null — S5 yoʻq. p — kirish indeksi (kesilgandan 8 soniya keyin) */
  async function path(b, x) {
    const q = await oanda.page(SYM, 'S5', { to: b.t + 660, n: 150 }), S = q.rows.filter(v => v[0] >= b.t && num(v)).map(row);
    const k = S.findIndex(v => v.t < b.t + 60 && (x.s > 0 ? v.h >= x.L : v.l <= x.L)); if (k < 0) return null; const p = S.findIndex(v => v.t >= S[k].t + 8); return p < 0 ? null : S.slice(p);
  }
  const play = (r, S, M) => { const te = S[S.length - 1].t + 5; for (const v of S) if (SC.step(r, v.h, v.l, v.c, (v.t + 5) * 1e3, v.o) === 'x') break; if (r.st === 'open') for (const v of M) if (v.t >= te && SC.step(r, v.h, v.l, v.c, (v.t + 60) * 1e3, v.o) === 'x') break; return r.st === 'closed'; };
  async function start(now = Date.now()) {
    if (run || !oanda || !oanda.page) return 0; run = true; stop = false; prog = { pages: 0, n: 0, miss: 0, next: WARM };
    try {
      let n0 = await db.kvGet('key_start'); if (!n0) { n0 = now; await db.kvSet('key_start', n0); }   // jonli robot shu paytdan: tarix undan oldingi signallar
      Z = await db.kvGet(KEY); if (Z && Z.ver === VER && Z.done) return 0;
      await db.q("DELETE FROM sc WHERE rec->>'h'='2'");   // eski (v62) hisob — yangi qoida bilan qayta yoziladi
      const T = TREND.tracker(60), M15 = [], day = { q: [], b: [], p: [] }, busy = { s: 0, q: 0, b: 0, p: 0 }; let B = [], i = 0, next = WARM;
      for (;;) {
        if (stop) return -1;
        const j = await oanda.page(SYM, 'M1', { from: next, n: 5000 }), R = j.rows.filter(q => q[0] >= next && num(q)).map(row); prog.pages++; B = B.concat(R); if (R.length) next = R[R.length - 1].t + 60; prog.next = next;
        const last = R.length < 1000 || next * 1e3 > now - 36e5, lim = B.length - (last ? 0 : TAIL);
        for (; i < lim; i++) {
          const b = B[i], g = Math.floor(b.t / 900) * 900, m = M15[M15.length - 1]; if (!m || m.t !== g) { M15.push({ t: g, o: b.o, h: b.h, l: b.l, c: b.c }); if (M15.length > 40) M15.splice(0, 20); } else { m.h = Math.max(m.h, b.h); m.l = Math.min(m.l, b.l); m.c = b.c; }
          const x = T.push(b)[0], ms = b.t * 1e3; if (!x || b.t < FROM || ms + 6e4 > n0 || TREND.quiet(b.t) || LAB.dayOff(new Date(ms), S0) || LAB.shut(b.t, S0)) continue;
          const S = await path(b, x); if (!S) { prog.miss++; continue; } const e = S[0].o, t = S[0].t * 1e3, M = B.slice(i, i + TAIL), atr = TREND.atr15(M15, b.t);
          if (t >= busy.s && S[0].sp <= SC.K.spr) {
            const r = SC.open(x, e, t, { age: x.age, sp: S[0].sp, h: 2, cap: TREND.capOf(t / 1e3, SC.K.cap) });
            if (play(r, S, M)) { busy.s = r.xt; await db.q("INSERT INTO sc(k,st,rec,created_at,closed_at) VALUES($1,'closed',$2,to_timestamp($3),to_timestamp($4)) ON CONFLICT(k) DO UPDATE SET rec=EXCLUDED.rec", ['h|' + r.L + '|' + Math.floor(r.t / 1e3), JSON.stringify(r), r.t / 1e3, r.xt / 1e3]); }
          }
          for (const pl of ['q', 'b', 'p']) {
            if (t < busy[pl]) continue; const r = dayOpen(TREND, x, e, t, atr, pl, sp0); if (!r || S[0].sp * .1 > TREND.LVL.cost * r.R || (e - x.L) * x.s > TREND.LVL.far * r.R) continue;
            if (play(r, S, M)) { day[pl].push(pack(r)); busy[pl] = Math.max(r.xt, t + TREND.K.cool * 6e4); if (pl === 'q') prog.n++; }
          }
        }
        const cut = Math.max(0, i - 1); B = B.slice(cut); i -= cut;
        if (last) { Z = { ver: VER, done: 1, at: Date.now(), to: next, pages: prog.pages, miss: prog.miss, day }; await db.kvSet(KEY, Z); log(`kuchli darajalar tarixi: ${day.q.length} signal, ${prog.pages} sahifa, S5 yoʻq ${prog.miss}`); onDone(); return 1; }
      }
    } catch (e) { log('kuchli darajalar tarixi: ' + ((e && e.message) || e)); return -1; } finally { run = false; }
  }
  const list = pl => (Z && Z.done && Z.day && Z.day[pl] ? Z.day[pl].map(unpack) : []);
  return { start, stop: () => { stop = true; }, list, done: () => !!(Z && Z.done), at: () => (Z && Z.at) || 0, view: () => Z && Z.done ? { done: 1, to: Z.to, pages: Z.pages, miss: Z.miss, n: Z.day.q.length } : { done: 0, run, ...(prog || {}) } };
}
module.exports = { make, dayOpen, pack, unpack };
