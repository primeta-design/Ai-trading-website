'use strict';
/* v73: BACKTEST maʼlumoti — «Strategiyalar» sahifasi uchun: ishlatayotgan strategiyamiz 2024-yanvardan qanday ishlagan (lib/keyhist.js: robotning aynan shu qoidasi, OANDA 5 soniyalik narxlari, spred bilan).
   Har eski signalga daraja tekshiruvi (assets/zone.js) oʻsha paytgacha yopilgan M15/H1/H4/D1 shamlaridan bir marta, fonda hisoblanadi va bazada saqlanadi (KV bt_z). Filtr va hisob-kitob — brauzerda (assets/strats.js). */
const TDS = 'XAU/USD', G = { M15: 'M15', H1: 'H1', H4: 'H4', D1: 'D' }, SEC = { M15: 900, H1: 3600, H4: 14400, D1: 86400 }, LEN = { M15: 420, H1: 420, H4: 280, D1: 140 }, KEY = 'bt_z', VER = 1;
const pause = () => new Promise(r => setImmediate(r)), zk = r => Math.round(r.t / 6e4) + '|' + r.L;

function make({ db, oanda, hist, ZONE, log = console.log }) {
  let Z = null, C = null, run = false;
  /* oxirgi vaqtdan from gacha shamlar (sahifalab), eski → yangi, oʻrta narx */
  async function load(g, from, to) {
    const A = []; for (let p = 0, e = to; p < 40; p++) { const R = (await oanda.page(TDS, g, { to: e, n: 5000 })).rows; if (!R.length) break; A.unshift(R.map(x => ({ t: x[0], o: (x[1] + x[5] / 2) / 1e3, h: (x[2] + x[6] / 2) / 1e3, l: (x[3] + x[7] / 2) / 1e3, c: (x[4] + x[8] / 2) / 1e3 }))); if (R[0][0] <= from || R[0][0] >= e) break; e = R[0][0]; }
    return A.flat();
  }
  async function rows() {
    const d = hist.list('q'), s = (await db.q("SELECT rec FROM sc WHERE rec->>'h'='2' ORDER BY (rec->>'t')::numeric")).rows.map(x => x.rec); return { d, s };
  }
  async function start() {
    if (run || !oanda || !oanda.page || !hist.done()) return 0; run = true;
    try {
      Z = Z || await db.kvGet(KEY); const { d, s } = await rows(), U = new Map(); for (const r of [...d, ...s]) if (!U.has(zk(r))) U.set(zk(r), r); if (Z && Z.ver === VER && Z.n === U.size) return 0; if (!U.size) return 0;
      const X = [...U.values()].sort((a, b) => a.t - b.t), t0 = X[0].t / 1e3, t1 = X[X.length - 1].t / 1e3 + 900, B = {}; for (const k in G) B[k] = await load(G[k], t0 - LEN[k] * SEC[k] * 1.6, t1);
      const z = {}, i = { M15: 0, H1: 0, H4: 0, D1: 0 }; for (const r of X) { const now = r.t / 1e3, W = {}; for (const k in B) { while (i[k] < B[k].length && B[k][i[k]].t + SEC[k] <= now) i[k]++; W[k] = B[k].slice(Math.max(0, i[k] - LEN[k]), i[k]); } const q = ZONE.check(W, r.s, r.L, now); if (q) z[zk(r)] = q.ok.join(''); await pause(); }
      Z = { ver: VER, n: U.size, at: Date.now(), z }; await db.kvSet(KEY, Z); C = null; log(`backtest: ${U.size} eski signal 5 strategiya bilan tekshirildi`); return 1;
    } catch (e) { log('backtest: ' + ((e && e.message) || e)); return -1; } finally { run = false; }
  }
  /* sayt uchun: [t, tomon, daraja, kirish, SL, chiqish, chiqish vaqti, natija, pips, tekshiruv «11011»] */
  async function view() {
    if (C && Date.now() - C.at < 6e5) return C.v; if (!hist.done()) return { ready: false }; if (!Z) Z = await db.kvGet(KEY); const { d, s } = await rows(), q = (Z && Z.z) || {}, f = r => [Math.round(r.t / 1e3), r.s, r.L, r.e, r.sl0, r.exit, Math.round(r.xt / 1e3), r.res, r.p, q[zk(r)] || ''];
    const v = { ready: true, checked: !!(Z && Z.z), to: hist.view().to, d: d.map(f), s: s.map(f) }; C = { at: Date.now(), v }; return v;
  }
  return { start, view };
}
module.exports = { make };
