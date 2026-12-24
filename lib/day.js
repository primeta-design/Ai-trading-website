'use strict';
/* v63: «Day trade» sahifasi — holat (darajalar, toʻsiqlar), ochiq savdo, signallar jadvali va hisob. Signalni robot beradi (lib/brain.js levelSignal, `signals` jadvali, rec.kd = 'lv'),
   2024-yildan tarix — lib/keyhist.js (tanlangan chiqish rejasi boʻyicha). Bu modul faqat koʻrsatish uchun yigʻadi. */
const SC = require('./sc'), r1 = v => Math.round(v * 10) / 10;

function make({ db, LAB, TREND, hist, keys, plan, price }) {
  const RES = { sl: 'sl', be: 'sl', tp1: 'lk', tp2: 'tp', tp: 'tp', time: 'time' }, boot = Date.now().toString(36); let C = { at: 0 };
  /* robot yozuvi → jadval qatori */
  function row(id, r, f) {
    const cl = r.st === 'closed', lkd = !!(r.fl && r.fl.tp1), sl0 = r.sl0 != null ? r.sl0 : r.sl;
    return { id, t: r.created, s: r.dir === 'buy' ? 1 : -1, L: r.L, k: r.lvk || (r.L % 100 === 0 ? 'r' : 'n'), age: f && f.lv ? f.lv.age : null, e: r.e, sl: sl0, t1: r.lk == null ? null : r.t1, lk: r.lk, t3: r.t3 != null ? r.t3 : r.t1, st: cl ? 'closed' : 'open', lkd: lkd ? 1 : 0,
      ...(cl ? { exit: r.exit, xt: r.xt, res: r.res === 'sl' && lkd ? 'lk' : RES[r.res] || 'time', p: r1(LAB.pipsNet(r)) } : { slNow: r.sl, end: r.opened + (r.om > 0 ? r.om : TREND.K.om) * 6e4, pl: r.pl }) };
  }
  async function calc() {
    const s0 = (await db.kvGet('key_start')) || 0, Q = (await db.q("SELECT id,rec,feat FROM signals WHERE sym='XAUUSD' AND src='intra' AND rec->>'kd'='lv' ORDER BY created_at DESC LIMIT 2000")).rows, X = Q.filter(x => (x.rec.created >= s0 || x.rec.st !== 'closed') && !x.rec.dup && !LAB.badRec(x.rec) && !(x.rec.st === 'closed' && x.rec.R == null)).map(x => row(x.id, x.rec, x.feat));
    const pl = plan(), H = hist.list(pl).filter(r => !s0 || r.t < s0), S = X.concat(H).sort((a, b) => b.t - a.t), d = Date.now() - 864e5, w = Date.now() - 7 * 864e5, op = X.find(r => r.st === 'open') || null;
    return { at: Date.now(), S, op, start: s0, pl, ver: [boot, pl, hist.at(), X.length, X.filter(r => r.st === 'closed').length, op ? op.id + (op.lkd ? 'l' : '') : 0].join('.'),
      star: { yr: SC.byYear(S), live: SC.sum(X), day: SC.sum(X.filter(r => r.xt >= d)), week: SC.sum(X.filter(r => r.xt >= w)), all: SC.sum(S) }, plans: Object.fromEntries(['q', 'b', 'p'].map(k => [k, SC.sum(hist.list(k))])) };
  }
  async function view(full, n) {
    if (Date.now() - C.at > 2500 || C.pl !== plan()) C = await calc(); const now = Date.now(), P = price(), o = C.op, p = P && now - P.at < 6e4 ? P.p : null;
    return { ver: C.ver, key: await keys(), plan: C.pl, open: o ? { ...o, now: p == null ? null : r1((p - o.e) * o.s / .1 - 2.5) } : null, star: C.star, plans: C.plans, hist: hist.view(), start: C.start, ...(full ? { list: C.S.slice(0, n || 1500) } : {}) };
  }
  return { view, row };
}
module.exports = { make };
