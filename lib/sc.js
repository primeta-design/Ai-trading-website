'use strict';
/* «Skalping» sahifasi (v61; v63 da qayta yozildi) — kuchli darajalarda tez savdo.
   Signal — Day trade bilan bir xil daraja kesilishi (robot topadi: lib/brain.js levelWatch → brk): yaxlit $100, kamida 24 soat tegilmagan.
   Farqi — chiqish: SL 100 pips, narx +20 pips ga yetsa SL kirishdan +7.5 pips ga suriladi (spreddan keyin 5 pips sof foyda), nishon +300 pips, eng koʻpi 2 soat (NY 16:55 dan kech emas). Bir vaqtda bitta savdo.
   3 yillik tekshiruv (OANDA S5, 2024–2026, research/day3y va research/scalp3y): kuchli darajada ≈310 savdo, 83% foydada, oʻrtacha +13 pips; har $50 darajada 6 059 savdo, 74%, jami −15 747 pips —
   shuning uchun v63 dan boshqa darajalar kuzatilmaydi va jadvalga yozilmaydi. 0.01 lotni boʻlib yopib boʻlmaydi, shu sababli SL suriladi (⅓ qism yopilmaydi).
   Yozuvlar `sc` jadvalida: jonli (rec.h yoʻq) va 2024-yildan tarix (h = 2, lib/keyhist.js). v67: sahifaga faqat jonli signallar chiqadi, tarix — fonda. */
const K = { at: 20, lk: 7.5, sl: 100, tp: 300, cap: 120, cost: 2.5, pip: .1, spr: 12, star: 86400 };
const r2 = v => Math.round(v * 100) / 100, r1 = v => Math.round(v * 10) / 10;

/* Yangi savdo. x — {L, s: +1 BUY / −1 SELL, k: 'r' yaxlit | 'n' 10 kunlik}, e — kirish, t — ms; o: {age (s), sp (pips), h, cap (daqiqa), z — daraja tekshiruvi}. t1 — qulf narxi (shu yerga yetsa SL → lk), t3 — nishon */
function open(x, e, t, o = {}) { const s = x.s, P = K.pip; return { s, L: x.L, ...(x.k === 'n' ? { k: 'n' } : {}), e: r2(e), sl0: r2(e - s * K.sl * P), sl: r2(e - s * K.sl * P), t1: r2(e + s * K.at * P), lk: r2(e + s * K.lk * P), t3: r2(e + s * K.tp * P), t, lt: t, age: o.age == null ? null : Math.round(o.age), sp: o.sp == null ? null : r1(o.sp), ...(o.cap && o.cap < K.cap ? { cap: o.cap } : {}), ...(o.z ? { z: o.z } : {}), lkd: 0, st: 'open', ...(o.h ? { h: o.h } : {}) }; }
/* Natija pipsda, spreddan keyin */
const pips = (r, x) => r1((x - r.e) * r.s / K.pip - K.cost);
function close(r, x, t, res) { r.st = 'closed'; r.exit = r2(x); r.xt = t; r.res = res; r.p = pips(r, x); return 'x'; }
/* Bitta narx oraligʻi (tik yoki sham): avval SL, keyin nishon / qulf, oxirida vaqt (surilgan SL keyingi oraliqdan amal qiladi). Qaytaradi: '' | 'lock' | 'x' (yopildi). res: sl | lk (qulfda yopildi) | tp | time.
   Hamma chegara yozuvning oʻzida (sl, t1, lk, t3, cap — daqiqa), shuning uchun Day trade tarixi ham shu funksiya bilan hisoblanadi.
   Narx SL dan sakrab oʻtgan boʻlsa natija haqiqiy narxda: sham uchun — ochilish narxi (o) SL dan narida boʻlsa, tik uchun — $3 dan koʻp farq boʻlsa */
function step(r, hi, lo, c, t, o) {
  if (r.st !== 'open') return ''; const s = r.s, ad = s > 0 ? lo : hi, fv = s > 0 ? hi : lo; r.lt = t;
  if ((ad - r.sl) * s <= 0) { const x = o == null ? c : o; return close(r, (x - r.sl) * s < (o == null ? -3 : 0) ? x : r.sl, t, r.lkd ? 'lk' : 'sl'); }
  if ((fv - r.t3) * s >= 0) { r.lkd = 1; return close(r, r.t3, t, 'tp'); }
  let ev = ''; if (!r.lkd && r.lk != null && (fv - r.t1) * s >= 0) { r.lkd = 1; r.lat = t; r.sl = r.lk; ev = 'lock'; }
  if (t - r.t >= (r.cap || K.cap) * 6e4) return close(r, c, t, 'time');
  return ev;
}
const sum = a => { const d = a.filter(r => r.st === 'closed' && r.p != null), p = d.reduce((x, r) => x + r.p, 0); return { n: d.length, w: d.filter(r => r.p > 0).length, p: r1(p) }; };
/* Eski qoida signallari (v66 gacha, `signals` jadvali) → sahifa jadvali qatorlari (o: 1). Takror, buzuq va narx kirish nuqtasiga kelmagan (R yoʻq) yozuvlar chiqmaydi */
const OLD = { sl: 'sl', be: 'be', tp1: 'tp1', tp2: 'tp', tp: 'tp', time: 'time' };
const oldRow = (LAB, id, r) => ({ id, o: 1, st: 'closed', t: r.created, ot: r.opened || r.created, s: r.dir === 'buy' ? 1 : -1, e: r.e, sl: r.sl0 != null ? r.sl0 : r.sl, t1: r.lk == null ? null : r.t1, lk: r.lk == null ? null : r.lk, t3: r.t3 != null ? r.t3 : r.t2 != null ? r.t2 : r.t1, exit: r.exit == null ? null : r.exit, xt: r.xt, res: OLD[r.res] || 'time', p: r1(LAB.pipsNet(r)) });
async function oldRows(db, LAB, src, pick = () => true) {
  const Q = (await db.q("SELECT id,rec FROM signals WHERE sym='XAUUSD' AND src=$1 ORDER BY created_at DESC LIMIT 1000", [src])).rows, dp = LAB.dupMark(Q.map(x => x.rec));
  return Q.filter(x => pick(x.rec) && x.rec.st === 'closed' && x.rec.R != null && !dp.has(x.rec) && !LAB.badRec(x.rec)).map(x => oldRow(LAB, x.id, x.rec));
}

function make({ db, mk, LAB, TREND, news = null, log = console.log, keys = async () => null, onNew = async () => {}, onStep = async () => {} }) {
  const SYM = 'XAUUSD', TDS = LAB.TD[SYM], st = { p: null, at: 0, open: null, ready: false, busy: false, err: '', errAt: 0, why: '', cnt: 0 }, boot = Date.now().toString(36);
  const fail = (w, e) => { st.err = w + ': ' + ((e && e.message) || e); st.errAt = Date.now(); log('skalping ' + st.err); };
  /* kuchli daraja: yaxlit $100, kamida 24 soat tegilmagan, taqiqlangan soatlarda emas (k: 'n' — v63 dagi 10 kunlik) */
  const isStar = r => (r.k === 'n' ? TREND.LVL.days > 0 : r.L % 100 === 0) && r.age != null && r.age >= K.star && !TREND.quiet(r.t / 1e3);
  const save = async o => { await db.q("UPDATE sc SET rec=$2, st=$3, closed_at=CASE WHEN $3='closed' THEN now() ELSE closed_at END WHERE id=$1", [o.id, JSON.stringify(o.rec), o.rec.st]); };
  async function init() {
    const r = (await db.q("SELECT id,rec FROM sc WHERE st='open' ORDER BY id DESC LIMIT 1")).rows[0]; st.open = r ? { id: r.id, rec: r.rec } : null;
    if (st.open && !isStar(st.open.rec)) { Object.assign(st.open.rec, { st: 'closed', res: 'old', p: null, xt: Date.now() }); await save(st.open); st.open = null; }   // v62 dan qolgan $50 darajali kuzatuv — toʻxtatiladi
    st.ready = true;
  }
  /* Yangi savdoga toʻsiq: hafta oxiri, bayram, taqiqlangan soat, yangilik oynasi, keng spred */
  const block = (now, sp) => LAB.dayOff(new Date(now), SYM) || TREND.quiet(now / 1e3) || (news && news.risk(SYM, now) ? 'yangilik' : sp > K.spr ? 'spred' : '');
  async function doStep(ev) { const o = st.open; if (!ev) return; await save(o); try { await onStep({ id: o.id, rec: o.rec, ev }); } catch (e) { log('skalping onStep: ' + e.message); } if (o.rec.st === 'closed') { log(`skalping #${o.id} yopildi ${o.rec.res} ${o.rec.p} pips`); st.open = null; } st.cnt++; }
  /* Robot kuchli daraja kesilganini topdi: x — {L, s, k, age, z — tekshiruv, ok — undan oʻtdi}, t — tik {p, b, a} */
  async function brk(x, t, now = Date.now()) {
    try {
      if (!st.ready) await init(); if (st.open) return null;
      const sp = t.b > 0 && t.a >= t.b ? (t.a - t.b) / K.pip : null; st.why = block(now, sp || 0) || (x.ok === false ? 'tekshiruv' : ''); if (st.why) return null;
      const rec = open(x, t.p, now, { age: x.age, sp, z: x.z, cap: TREND.capOf(now / 1e3, K.cap) }), r = await db.q('INSERT INTO sc(k,st,rec) VALUES($1,$2,$3) ON CONFLICT(k) DO NOTHING RETURNING id', ['l|' + x.L + '|' + Math.floor(now / 1e3), 'open', JSON.stringify(rec)]);
      if (!r.rows.length) return null; st.open = { id: r.rows[0].id, rec }; st.cnt++; log(`skalping #${st.open.id} ${x.s > 0 ? 'BUY' : 'SELL'} ${x.L} @ ${rec.e}`);
      try { await onNew({ id: st.open.id, rec }); } catch (e) { log('skalping onNew: ' + e.message); } return st.open;
    } catch (e) { fail('signal', e); return null; }
  }
  /* Ochiq savdoni jonli narx bilan kuzatish (3 soniyada bir) */
  async function watch() {
    if (st.busy || !mk.tick) return; st.busy = true;
    try {
      if (!st.ready) await init(); const now = Date.now(); if (LAB.sessAt(new Date(now), false, SYM).closed) { st.p = null; return; }
      const t = await mk.tick(TDS); if (!t || !(t.p > 0) || now - t.t > 60e3) return; st.p = t.p; st.at = now; if (!st.open) return;
      const r = st.open.rec;
      if (now - r.lt > 45e3) { const e = await mk.series(TDS, '1min', 300, { prio: true, live: true }); for (const b of LAB.fin(LAB.clean(mk.bars(e), 60, TDS, false), 60, e.at)) if (b.t * 1e3 >= r.lt && (b.t + 60) * 1e3 <= now && st.open) await doStep(step(r, b.h, b.l, b.c, (b.t + 60) * 1e3, b.t * 1e3 > r.t ? b.o : null)); }   // uzilishdan keyin: oʻtkazib yuborilgan daqiqalar
      if (st.open) { const w = now - r.t > 12e3; await doStep(step(r, w ? Math.max(t.p, t.h || 0) : t.p, w ? Math.min(t.p, t.l || Infinity) : t.p, t.p, now)); if (st.open && now - (st.sv || 0) > 60e3) { st.sv = now; await save(st.open); } }
    } catch (e) { fail('kuzatuv', e); } finally { st.busy = false; }
  }
  /* Sahifa uchun: holat (darajalar, ochiq savdo), hisob va jadval (yangisi tepada). full=false — faqat holat (ver oʻzgarsa sahifa jadvalni qayta oladi) */
  let CA = { ver: -1 };
  async function calc() {
    const s0 = (await db.kvGet('key_start')) || 0, Q = (await db.q("SELECT id,rec FROM sc WHERE rec->>'h' IS NULL ORDER BY created_at DESC LIMIT 1000")).rows.map(x => ({ id: x.id, ...x.rec })).filter(r => r.st === 'open' || (r.res !== 'old' && r.p != null)), now = r => isStar(r) && r.t >= s0;
    const X = Q.filter(now), O = Q.filter(r => !now(r)).map(r => ({ ...r, o: 1 })).concat(await oldRows(db, LAB, 'scalp'));
    return { ver: st.cnt, at: Date.now(), S: X.concat(O).sort((a, b) => b.t - a.t || b.id - a.id), start: s0, live: sum(X), old: sum(O) };
  }
  async function view(full, n) {
    if (!st.ready) await init(); if (CA.ver !== st.cnt || Date.now() - CA.at > 6e4) CA = await calc();
    const now = Date.now(), P = st.p != null && now - st.at < 6e4 ? st.p : null, o = st.open, out = ({ lt, sl0, sp, lat, ...r }) => (sl0 == null ? r : { ...r, sl: sl0 });
    return { ver: boot + '.' + st.cnt + '.' + CA.S.length, key: await keys(), open: o ? { id: o.id, ...o.rec, now: P == null ? null : pips(o.rec, P), end: o.rec.t + (o.rec.cap || K.cap) * 6e4 } : null, err: now - st.errAt < 18e5 ? st.err : '', live: CA.live, old: CA.old, start: CA.start, ...(full ? { list: CA.S.slice(0, n || 500).map(out) } : {}) };
  }
  let tm = null;
  const start = () => { if (!tm) tm = setInterval(watch, 3000); }, stop = () => { clearInterval(tm); tm = null; };
  return { watch, brk, view, start, stop, st, K, isStar };
}
module.exports = { make, K, open, step, pips, sum, oldRow, oldRows };
