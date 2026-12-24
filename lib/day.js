'use strict';
/* «Day trade» sahifasi — holat (darajalar, toʻsiqlar), ochiq savdo va ROBOT BERGAN signallar jadvali. Signalni robot beradi (lib/brain.js levelSignal → `signals`, rec.kd = 'lv').
   v67: jadvalda faqat jonli signallar. 2024-yildan qayta hisoblangan tarix (lib/keyhist.js) sahifalarga chiqmaydi — u fonda, faqat tekshiruv uchun (/healthz?s=2).
   v66 gacha boʻlgan eski qoida signallari o: 1 belgisi bilan alohida guruhda. */
const SC = require('./sc'), r1 = v => Math.round(v * 10) / 10;

function make({ db, LAB, TREND, keys, plan, price }) {
  const RES = { sl: 'sl', be: 'sl', tp1: 'lk', tp2: 'tp', tp: 'tp', time: 'time' }, boot = Date.now().toString(36); let C = { at: 0 };
  /* robot yozuvi → jadval qatori */
  function row(id, r) {
    const cl = r.st === 'closed', lkd = !!(r.fl && r.fl.tp1), sl0 = r.sl0 != null ? r.sl0 : r.sl;
    return { id, t: r.created, s: r.dir === 'buy' ? 1 : -1, L: r.L, k: r.lvk || (r.L % 100 === 0 ? 'r' : 'n'), e: r.e, sl: sl0, t1: r.lk == null ? null : r.t1, lk: r.lk, t3: r.t3 != null ? r.t3 : r.t1, st: cl ? 'closed' : 'open', lkd: lkd ? 1 : 0, z: r.z || null,
      ...(cl ? { exit: r.exit, xt: r.xt, res: r.res === 'sl' && lkd ? 'lk' : RES[r.res] || 'time', p: r1(LAB.pipsNet(r)) } : { slNow: r.sl, end: r.opened + (r.om > 0 ? r.om : TREND.K.om) * 6e4, pl: r.pl }) };
  }
  async function calc() {
    const s0 = (await db.kvGet('key_start')) || 0, Q = (await db.q("SELECT id,rec FROM signals WHERE sym='XAUUSD' AND src='intra' AND rec->>'kd'='lv' ORDER BY created_at DESC LIMIT 1000")).rows, now = r => r.created >= s0 || r.st !== 'closed';
    const X = Q.filter(x => now(x.rec) && !x.rec.dup && !LAB.badRec(x.rec) && !(x.rec.st === 'closed' && x.rec.R == null)).map(x => row(x.id, x.rec)), O = await SC.oldRows(db, LAB, 'intra', r => !(r.kd === 'lv' && now(r))), op = X.find(r => r.st === 'open') || null, pl = plan();
    return { at: Date.now(), S: X.concat(O).sort((a, b) => b.t - a.t), op, start: s0, pl, live: SC.sum(X), old: SC.sum(O), ver: [boot, pl, X.length, X.filter(r => r.st === 'closed').length, op ? op.id + (op.lkd ? 'l' : '') : 0, O.length].join('.') };
  }
  /* full=false — faqat holat (ver oʻzgarsa, sahifa roʻyxatni qayta oladi) */
  async function view(full, n) {
    if (Date.now() - C.at > 2500 || C.pl !== plan()) C = await calc(); const now = Date.now(), P = price(), o = C.op, p = P && now - P.at < 6e4 ? P.p : null;
    return { ver: C.ver, key: await keys(), plan: C.pl, open: o ? { ...o, now: p == null ? null : r1((p - o.e) * o.s / .1 - 2.5) } : null, live: C.live, old: C.old, start: C.start, ...(full ? { list: C.S.slice(0, n || 500) } : {}) };
  }
  return { view, row };
}
module.exports = { make };
