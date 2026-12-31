'use strict';
/* v73: SAYT MAʼLUMOTI — sahifalar uchun ikkita javob:
   now()  — «Trade» sahifasi: narx, zonalar (Day trade va Skalping rejasi, tekshiruvi bilan), yangi signalga toʻsiq, ochiq savdolar, oxirgi yopilgani, keyingi yangilik, kutilayotgan oraliq. Har 3 soniyada soʻraladi;
   list() — «Signal» sahifasi: START dan beri robot bergan har bir signal (Day trade va Skalping bir xil koʻrinishda) va signal berilmagan kesilishlar;
   one()  — bitta signalning toʻliq yoʻli (lib/path.js). AI signallari roʻyxati — lib/idea.js.
   START dan oldingi yozuvlar bazada qoladi, lekin saytda ham, Telegram hisobida ham koʻrinmaydi. */
const SC = require('./sc');
const START = +process.env.SITE_START || Date.UTC(2026, 11, 24, 6);   // 24-dekabr 2026, 00:00 (Chikago) — hisob shu kundan boshlangan
const r1 = v => Math.round(v * 10) / 10, r2 = v => (v == null ? null : Math.round(v * 100) / 100), COST = 2.5;

/* `signals` yozuvi (Day trade) → qator */
function dayRow(id, r, LAB, TREND) {
  const cl = r.st === 'closed', s = r.dir === 'buy' ? 1 : -1, lkd = !!(r.fl && r.fl.tp1), sl0 = r.sl0 != null ? r.sl0 : r.sl, t = r.opened || r.created;
  return { m: 'd', id, s, L: r.L, t, e: r2(r.e), sl: r2(sl0), t1: r.lk == null ? null : r2(r.t1), lk: r2(r.lk), tp: r2(r.t3 != null ? r.t3 : r.t1), st: cl ? 'closed' : 'open', lkd: lkd ? 1 : 0, la: r.slAt || null, end: t + (r.om > 0 ? r.om : TREND.K.om) * 6e4,
    ...(cl ? { xt: r.xt, x: r2(r.exit), res: r.res === 'time' ? 'time' : r.res === 'tp2' || r.res === 'tp' ? 'tp' : lkd ? 'lk' : 'sl', p: r1(LAB.pipsNet(r)) } : { sn: r2(r.sl) }), ...more(r) };
}
/* `sc` yozuvi (Skalping) → qator */
function scRow(id, r) {
  const cl = r.st === 'closed';
  return { m: 's', id, s: r.s, L: r.L, t: r.t, e: r2(r.e), sl: r2(r.sl0), t1: r2(r.t1), lk: r2(r.lk), tp: r2(r.t3), st: cl ? 'closed' : 'open', lkd: r.lkd ? 1 : 0, la: r.lat || null, end: r.t + (r.cap || SC.K.cap) * 6e4, ...(cl ? { xt: r.xt, x: r2(r.exit), res: r.res, p: r.p } : { sn: r2(r.sl) }), ...more(r) };
}
/* ikkalasida bir xil: tekshiruv, daraja necha soat tegilmagani, oldindan xabar vaqti, eng yaxshi / eng yomon narx, yopilgandan keyingi harakat */
const more = r => ({ z: r.z || null, ag: r.age != null ? r.age : null, nr: r.nr || null, mx: r.mx || null, mn: r.mn || null, af: r.af || null, pth: r.pth ? 1 : 0 });
/* hisob: n — yopilgan, w — ishlagan (foydada), l — ishlamagan, o — ochiq, p — jami pips (spreddan keyin) */
const sum = a => { const o = { n: 0, w: 0, l: 0, o: 0, p: 0 }; for (const r of a) if (r.st !== 'closed') o.o++; else { o.n++; r.p > 0 ? o.w++ : o.l++; o.p += r.p; } o.p = r1(o.p); return o; };
/* Skalping rejasi — kirish narxidan (robotniki bilan bir xil: SC.K) */
const scPlan = (e, s) => { const f = p => r2(e + s * p * SC.K.pip); return { sl: f(-SC.K.sl), t1: f(SC.K.at), lk: f(SC.K.lk), tp: f(SC.K.tp), R: SC.K.sl }; };

function make({ db, LAB, TREND, keys, price, path = null, fc = async () => null, ver = '', src = () => '', beat = () => null, log = console.log }) {
  const boot = Date.now().toString(36); let C = null, job = null, F = { at: 0, v: null }, cut = 0;
  async function load() {
    const n = ++cut, [A, B, K] = await Promise.all([
      db.q("SELECT id, rec, feat->'lv'->'age' AS age FROM signals WHERE sym='XAUUSD' AND src='intra' AND rec->>'kd'='lv' AND (rec->>'created')::numeric >= $1 ORDER BY id DESC LIMIT 500", [START]),
      db.q("SELECT id, rec FROM sc WHERE rec->>'h' IS NULL AND (rec->>'t')::numeric >= $1 ORDER BY id DESC LIMIT 500", [START]), db.kvGet('lv_skips')]);
    const d = A.rows.filter(x => !x.rec.dup && !LAB.badRec(x.rec) && !(x.rec.st === 'closed' && x.rec.R == null)).map(x => dayRow(x.id, { ...x.rec, age: x.age }, LAB, TREND)), s = B.rows.filter(x => x.rec.st === 'open' || (x.rec.res !== 'old' && x.rec.p != null)).map(x => scRow(x.id, x.rec));
    const list = d.concat(s).sort((a, b) => b.t - a.t || (a.m < b.m ? -1 : 1)), skips = (Array.isArray(K) ? K : []).filter(x => x.t >= START).sort((a, b) => b.t - a.t);
    const v = { at: Date.now(), n, list, skips, sum: { d: sum(d), s: sum(s) }, ver: [boot, list.length, list.filter(r => r.st === 'closed').length, list.filter(r => r.lkd).length, list.filter(r => r.pth).length, skips.length].join('.') };
    if (!C || n > C.n) C = v; return C;
  }
  async function rows(max = 5e3) { if (C && Date.now() - C.at < max) return C; if (!job) job = load().finally(() => { job = null; }); return job; }
  /* holat oʻzgardi (yangi signal, qulf, natija) — keyingi soʻrov bazadan yangisini oladi */
  const touch = () => { if (C) C.at = 0; };
  /* kutilayotgan oraliq va zonalarga yetish ehtimoli — 30 soniya kesh */
  async function range(L) { if (Date.now() - F.at > 3e4) { F.at = Date.now(); try { F.v = await fc(L); } catch (e) { F.v = null; } } return F.v; }
  async function now() {
    const [k, c] = await Promise.all([keys(), rows()]), t = Date.now(), P = price(), p = P && P.p > 0 && t - P.at < 6e4 ? P.p : null, q = k.lv, z = q ? (a, s) => a.map(x => ({ ...x, s, sc: scPlan(x.px, s) })) : null;
    const op = m => { const r = c.list.find(x => x.m === m && x.st === 'open'); return r ? { ...r, now: p == null ? null : r1((p - r.e) * r.s / SC.K.pip - COST) } : null; }, end = c.list.filter(x => x.st === 'closed' && t - x.xt < 6e5), h = beat();
    const lv = q ? { u: z(q.u, 1), d: z(q.d, -1), wait: q.wait } : null, sk = c.skips[0];
    return { v: ver, t, p: p != null ? p : k.p, live: p != null, at: p != null ? P.at : k.at, stop: k.stop, news: k.news, lv, open: { d: op('d'), s: op('s') }, end, skip: sk && t - sk.t < 9e5 ? sk : null, fc: await range(lv ? [...lv.u.slice(0, 1), ...lv.d.slice(0, 1)].map(x => x.L) : []), ver: c.ver, sum: c.sum, start: START, src: src(), hb: h ? t - h : null };
  }
  async function list() { const c = await rows(1500); return { start: START, ver: c.ver, list: c.list, skips: c.skips, sum: c.sum }; }
  async function one(m, id, uid = null) {
    const tb = m === 'a' ? 'ideas' : m === 's' ? 'sc' : 'signals', x = (await db.q(`SELECT id, rec FROM ${tb} WHERE id=$1`, [id])).rows[0]; if (!x || (m === 'a' && x.rec.src === 'c' && x.rec.uid !== uid)) return null;
    const row = m === 'a' ? require('./idea').row(x.id, x.rec) : m === 's' ? scRow(x.id, x.rec) : dayRow(x.id, x.rec, LAB, TREND); if (row.t < START) return null; if (m === 'a' && x.rec.t == null) return { ...row, pth: null };
    if (x.rec.pth) return { ...row, pth: x.rec.pth }; if (!path) return { ...row, pth: null };
    try { const l = await path.live(tb, x.rec); return { ...row, pth: l.pth, mx: l.mx, mn: l.mn, af: l.af }; } catch (e) { log('yoʻl: ' + ((e && e.message) || e)); return { ...row, pth: null }; }
  }
  return { now, list, one, rows, touch, START };
}
module.exports = { make, dayRow, scRow, sum, scPlan, START };
