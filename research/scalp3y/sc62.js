'use strict';
/* ARXIV (v62 dagi lib/sc.js, oʻzgarishsiz): 3 yillik tekshiruv (scan.js) shu kod bilan yurgizilgan. Saytda endi lib/sc.js (v63) ishlaydi.
   v61–v62: «Skalping» sahifasi — 76% qoidasi.
   Qoida: narx yaxlit $50 darajani (3 550, 3 600 …) kesib oʻtsa — shu tomonga darhol kirish. SL 100 pips, nishon +300 pips. Narx +20 pips ga yetsa (qulf narxi) SL kirishdan +7.5 pips ga suriladi:
   spreddan keyin 5 pips sof foyda qulflanadi. Eng koʻpi 120 daqiqa. Bir vaqtda bitta savdo.
   3 yillik tekshiruv (research/scalp3y, OANDA 2024-yanvar … 2026-dekabr): har $50 daraja — 6 059 savdo, 74% foydada, jami −15 747 pips. Faqat ⭐ (yaxlit $100 daraja, kamida 24 soat tegilmagan) foyda bergan:
   262 savdo, 83%, +16 pips (t 3.0), 30–60 soniya kechiksa ≈ +9. Shuning uchun signal va xabar faqat ⭐ da; qolgan darajalar jadvalda hisob uchun turadi.
   Birinchi sinovda +20 pips da ⅓ qism yopilgan; 0.01 lotni boʻlib yopib boʻlmaydi, shuning uchun bu yerda SL suriladi.
   Yozuvlar alohida `sc` jadvalida: jonli (rec.h yoʻq), oldingi 4 hafta hamma darajalar (h = 1), ⭐ 2024-yildan (h = 2, lib/scstar.js). */
const K = { step: 50, at: 20, lk: 7.5, sl: 100, tp: 300, cap: 120, cost: 2.5, pip: .1, spr: 12, hist: 30000, star: 86400, ver: 1 };
const r2 = v => Math.round(v * 100) / 100, r1 = v => Math.round(v * 10) / 10;

/* Narx p0 dan keyin yaxlit darajaga yetdimi: {L, s: +1 BUY / −1 SELL} yoki null */
function hit(p0, hi, lo) { const st = K.step; if (!(p0 > 0)) return null; const u = Math.floor(p0 / st) * st + st, d = Math.ceil(p0 / st) * st - st; return hi >= u ? { L: u, s: 1 } : lo <= d && d > 0 ? { L: d, s: -1 } : null; }
/* Yangi savdo. t — ms, age — daraja necha soniya tegilmagani, sp — kirish paytidagi spred (pips). t1 — qulf narxi (shu yerga yetsa SL → lk), t3 — nishon */
function open(x, e, t, o = {}) { const s = x.s, P = K.pip; return { s, L: x.L, e: r2(e), sl0: r2(e - s * K.sl * P), sl: r2(e - s * K.sl * P), t1: r2(e + s * K.at * P), lk: r2(e + s * K.lk * P), t3: r2(e + s * K.tp * P), t, lt: t, age: o.age == null ? null : Math.round(o.age), sp: o.sp == null ? null : r1(o.sp), lkd: 0, st: 'open', ...(o.h ? { h: o.h } : {}) }; }
/* Natija pipsda, spreddan keyin */
const pips = (r, x) => r1((x - r.e) * r.s / K.pip - K.cost);
function close(r, x, t, res) { r.st = 'closed'; r.exit = r2(x); r.xt = t; r.res = res; r.p = pips(r, x); return 'x'; }
/* Bitta narx oraligʻi (tik yoki sham): avval SL, keyin nishon / qulf, oxirida vaqt (surilgan SL keyingi oraliqdan amal qiladi). Qaytaradi: '' | 'lock' | 'x' (yopildi). res: sl | lk (qulfda yopildi) | tp | time */
function step(r, hi, lo, c, t) {
  if (r.st !== 'open') return ''; const s = r.s, ad = s > 0 ? lo : hi, fv = s > 0 ? hi : lo; r.lt = t;
  if ((ad - r.sl) * s <= 0) return close(r, (c - r.sl) * s < -3 ? c : r.sl, t, r.lkd ? 'lk' : 'sl');   // narx SL dan $3 dan koʻp sakrab ketgan boʻlsa — haqiqiy narx
  if ((fv - r.t3) * s >= 0) { r.lkd = 1; return close(r, r.t3, t, 'tp'); }
  let ev = ''; if (!r.lkd && (fv - r.t1) * s >= 0) { r.lkd = 1; r.lat = t; r.sl = r.lk; ev = 'lock'; }
  if (t - r.t >= K.cap * 6e4) return close(r, c, t, 'time');
  return ev;
}
const sum = a => { const d = a.filter(r => r.st === 'closed' && r.p != null), p = d.reduce((x, r) => x + r.p, 0); return { n: d.length, w: d.filter(r => r.p > 0).length, p: r1(p) }; };
const isStar = r => r.age != null && r.age >= K.star && r.L % 100 === 0;   // ⭐ — yaxlit $100 daraja, kamida 24 soat tegilmagan
const AGE = [['a1', 0, 3600], ['a4', 3600, 14400], ['a24', 14400, 86400], ['ab', 86400, Infinity]];
const byAge = a => Object.fromEntries(AGE.map(([k, lo, hi]) => [k, sum(a.filter(r => r.age != null && r.age >= lo && r.age < hi))]));

/* Oʻtgan shamlarda qayta hisob. B — M1 shamlari (eski → yangi, {t,o,h,l,c}), fine(i, x) → {j0: S5 shamlari kirishdan boshlab, e, sp} yoki null (S5 yoʻq — keyingi M1 ochilishi) */
async function walk(B, o = {}) {
  const out = [], T = new Map(), from = o.from == null ? 1440 : o.from, mark = b => { for (let z = Math.ceil(b.l / K.step) * K.step; z <= b.h; z += K.step) T.set(z, b.t + 60); };
  if (B.length) mark(B[0]);
  for (let i = 1; i < B.length; i++) {
    const b = B[i], x = b.t - B[i - 1].t <= 1800 ? hit(B[i - 1].c, b.h, b.l) : null;
    if (!x || i < from || i + 1 >= B.length || (o.off && o.off(b.t * 1e3))) { mark(b); continue; }
    const z = T.get(x.L), age = b.t - (z == null ? B[0].t : z); let F = null; if (o.fine) { try { F = await o.fine(b, x); } catch (e) { F = null; } }
    if (F && F.skip) { mark(b); continue; }
    let r, j;
    if (F && F.path.length) { r = open(x, F.path[0].o, F.path[0].t * 1e3, { age, sp: F.sp, h: 1 }); for (const q of F.path) if (step(r, q.h, q.l, q.c, (q.t + 5) * 1e3) === 'x') break; const te = F.path[F.path.length - 1].t + 5; j = i; while (j < B.length && B[j].t < te) j++; }
    else { j = i + 1; if (B[j].t - b.t > 1800) { mark(b); continue; } r = open(x, B[j].o, B[j].t * 1e3, { age, h: 1 }); }
    if (r.st === 'open') for (; j < B.length; j++) if (step(r, B[j].h, B[j].l, B[j].c, (B[j].t + 60) * 1e3) === 'x') break;
    if (r.st === 'open') break;   // hali tugamagan savdo tarixga yozilmaydi
    out.push(r); let k = i; while (k < B.length && (B[k].t + 60) * 1e3 <= r.xt) mark(B[k++]); if (k === i) mark(B[k++]); i = k - 1;
  }
  return out;
}

function make({ db, mk, oanda = null, LAB, TREND, news = null, log = console.log, onNew = async () => {}, onStep = async () => {} }) {
  const SYM = 'XAUUSD', TDS = LAB.TD[SYM], st = { p: null, at: 0, from: 0, M5: null, mt: 0, touch: {}, open: null, ready: false, busy: false, err: '', errAt: 0, hist: '', why: '', cnt: 0 }, boot = Date.now().toString(36);
  const fail = (w, e) => { st.err = w + ': ' + ((e && e.message) || e); st.errAt = Date.now(); log('skalping ' + st.err); };
  async function init() { const r = (await db.q("SELECT id,rec FROM sc WHERE st='open' ORDER BY id DESC LIMIT 1")).rows[0]; st.open = r ? { id: r.id, rec: r.rec } : null; st.ready = true; }
  const save = async o => { await db.q("UPDATE sc SET rec=$2, st=$3, closed_at=CASE WHEN $3='closed' THEN now() ELSE closed_at END WHERE id=$1", [o.id, JSON.stringify(o.rec), o.rec.st]); };
  async function bars5(live) { const e = await mk.series(TDS, '5min', 500, { prio: true, live: !!live }); const B = LAB.fin(LAB.clean(mk.bars(e), 300, TDS, false), 300, e.at); if (B.length) { st.M5 = B; st.mt = Date.now(); } }
  /* Yangi savdoga toʻsiq: hafta oxiri, bayram, yangilik oynasi, keng spred */
  const block = (now, sp) => { const off = LAB.dayOff(new Date(now), SYM); if (off) return off; const n = news && news.risk(SYM, now); if (n) return 'yangilik'; return sp > K.spr ? 'spred' : ''; };
  async function doStep(ev) { const o = st.open; if (!ev) return; await save(o); try { await onStep({ id: o.id, rec: o.rec, ev }); } catch (e) { log('skalping onStep: ' + e.message); } if (o.rec.st === 'closed') { log(`skalping #${o.id} yopildi ${o.rec.res} ${o.rec.p} pips`); st.open = null; } st.cnt++; }
  async function watch() {
    if (st.busy || !mk.tick) return; st.busy = true;
    try {
      if (!st.ready) await init();
      const now = Date.now(), s = now / 1000; if (LAB.sessAt(new Date(now), false, SYM).closed) { st.p = null; return; }
      const t = await mk.tick(TDS); if (!t || !(t.p > 0) || now - t.t > 60e3) return;
      const gap = !st.at || now - st.at > 60e3; if (gap || !st.M5 || now - st.mt > 3e5) { try { await bars5(gap); } catch (e) { fail('sham', e); } } if (gap) st.from = s;
      const p0 = st.p != null && now - st.at <= 120e3 ? st.p : null, at0 = st.at / 1000; st.p = t.p; st.at = now;
      if (st.open) {
        const r = st.open.rec;
        if (now - r.lt > 45e3) { const e = await mk.series(TDS, '1min', 300, { prio: true, live: true }); for (const b of LAB.fin(LAB.clean(mk.bars(e), 60, TDS, false), 60, e.at)) if (b.t * 1e3 >= r.lt && (b.t + 60) * 1e3 <= now && st.open) await doStep(step(r, b.h, b.l, b.c, (b.t + 60) * 1e3)); }   // uzilishdan keyin: oʻtkazib yuborilgan daqiqalar
        if (st.open) { const w = now - r.t > 12e3; await doStep(step(r, w ? Math.max(t.p, t.h || 0) : t.p, w ? Math.min(t.p, t.l || Infinity) : t.p, t.p, now)); if (st.open && now - (st.sv || 0) > 60e3) { st.sv = now; await save(st.open); } }
      }
      const x = p0 == null ? null : hit(p0, Math.max(t.p, t.h || 0), Math.min(t.p, t.l || Infinity)); if (!x) return;
      const q = TREND.levelOf(TREND.before(st.M5 || [], at0, st.from), x.L, x.s, t.p, s, st.touch), again = st.touch[x.L] && s - st.touch[x.L] < 15; st.touch[x.L] = s;
      if (st.open || again) return;   // again — xuddi shu 10 soniyalik shamdagi tegish ikkinchi marta koʻrindi
      const sp = t.b > 0 && t.a >= t.b ? (t.a - t.b) / K.pip : null; st.why = block(now, sp || 0); if (st.why) return;
      const rec = open(x, t.p, now, { age: q.age, sp }), r = await db.q('INSERT INTO sc(k,st,rec) VALUES($1,$2,$3) ON CONFLICT(k) DO NOTHING RETURNING id', ['l|' + x.L + '|' + Math.floor(s), 'open', JSON.stringify(rec)]);
      if (!r.rows.length) return; st.open = { id: r.rows[0].id, rec }; st.cnt++; log(`skalping #${st.open.id} ${x.s > 0 ? 'BUY' : 'SELL'} ${x.L} @ ${rec.e}`);
      try { await onNew({ id: st.open.id, rec }); } catch (e) { log('skalping onNew: ' + e.message); }
    } catch (e) { fail('kuzatuv', e); } finally { st.busy = false; }
  }
  /* Bir marta: oxirgi ≈3 hafta. Kirish — robot kabi kesilgandan 3–8 soniya keyingi haqiqiy narx (S5), yoʻl — S5 10 daqiqa, keyin M1 */
  async function backfill() {
    if (!oanda || !oanda.history || (await db.kvGet('sc_hist')) === K.ver) return 0;
    const t0 = Date.now(); let n0 = await db.kvGet('sc_start'); if (!n0) { n0 = t0; await db.kvSet('sc_start', n0); }
    st.hist = 'run';
    try {
      const h = await oanda.history(TDS, '1min', K.hist), B = LAB.clean(mk.bars(h), 60, TDS, false).filter(b => (b.t + 60) * 1e3 <= n0);
      const fine = async (b, x) => {
        const j = await oanda.page(TDS, 'S5', { to: b.t + 660, n: 150 }), R = j.rows.filter(q => q[0] >= b.t && q.slice(0, 9).every(Number.isFinite)).map(q => ({ t: q[0], o: (q[1] + q[5] / 2) / 1e3, h: (q[2] + q[6] / 2) / 1e3, l: (q[3] + q[7] / 2) / 1e3, c: (q[4] + q[8] / 2) / 1e3, sp: q[5] / 100 }));
        const k = R.findIndex(q => q.t < b.t + 60 && (x.s > 0 ? q.h >= x.L : q.l <= x.L)); if (k < 0) return null; const p = R.findIndex(q => q.t >= R[k].t + 8); if (p < 0) return null; return R[p].sp > K.spr ? { skip: 1 } : { path: R.slice(p), sp: R[p].sp }; };
      const W = await walk(B, { off: ms => !!LAB.dayOff(new Date(ms), SYM) || LAB.sessAt(new Date(ms), false, SYM).closed, fine: oanda.page ? fine : null });
      for (const r of W) await db.q("INSERT INTO sc(k,st,rec,created_at,closed_at) VALUES($1,'closed',$2,to_timestamp($3),to_timestamp($4)) ON CONFLICT(k) DO NOTHING", ['h|' + r.L + '|' + Math.floor(r.t / 1e3), JSON.stringify(r), r.t / 1e3, r.xt / 1e3]);
      await db.kvSet('sc_hist', K.ver); st.hist = 'ok'; st.cnt++; const q = sum(W); log(`skalping tarixi: ${q.n} savdo, ${q.w} foydada, ${q.p} pips, ${Math.round((Date.now() - t0) / 1000)} s`); return W.length;
    } catch (e) { st.hist = 'err'; fail('tarix', e); return -1; }
  }
  /* Sahifa uchun: jadval (yangisi tepada), xulosa va hozirgi holat. full=false — faqat holat (ver oʻzgarsa sahifa jadvalni qayta oladi) */
  let CA = { ver: -1 };
  /* Har tomonda eng yaqin tayyor ⭐ daraja; undan yaqinroq, lekin hali 24 soat boʻlmaganlari — wait (t — qachon tayyor boʻladi). m — necha daqiqa tegilmagan, o — yuklangan tarixda umuman tegilmagan (kamida shuncha) */
  function levels(P, s) {
    if (!st.M5 || !st.M5.length) return null; const R = TREND.rounds(st.M5, P, s, { touch: st.touch, n: 5 }), o = { u: null, d: null, wait: [] };
    for (const [k, A] of [['u', R.up], ['d', R.dn]]) for (const q of A) { if (q.fresh) { o[k] = { L: q.L, s: q.s, d: Math.round(Math.abs(q.L - P) / K.pip), m: Math.round(q.age / 60), o: q.at == null ? 1 : 0 }; break; } o.wait.push({ L: q.L, t: Math.round(q.ready * 1e3) }); }
    return o;
  }
  /* Hisob: sum — hamma $50 darajalar (oxirgi 4 hafta), star — ⭐ 2024-yildan (yillar boʻyicha va jonli), age — oxirgi 4 hafta daraja yoshi boʻyicha */
  async function calc() {
    const R = (await db.q("SELECT id,rec FROM sc WHERE created_at > now() - interval '45 days' OR ((rec->>'L')::numeric % 100 = 0 AND (rec->>'age')::numeric >= 86400) ORDER BY created_at DESC LIMIT 9000")).rows.map(x => ({ id: x.id, ...x.rec })).sort((a, b) => b.t - a.t || b.id - a.id), d = Date.now() - 864e5, w0 = Date.now() - 28 * 864e5, A = R.filter(r => r.t >= w0), S = R.filter(isStar), Y = {};
    for (const r of S) { const y = new Date(r.t).getUTCFullYear(); (Y[y] = Y[y] || []).push(r); } for (const y in Y) Y[y] = sum(Y[y]);
    return { ver: st.cnt, at: Date.now(), R, S, A, w0, start: await db.kvGet('sc_start'), sum: { day: sum(A.filter(r => !r.h && r.xt >= d)), live: sum(A.filter(r => !r.h)), hist: sum(A.filter(r => r.h)), all: sum(A) }, star: { yr: Y, day: sum(S.filter(r => !r.h && r.xt >= d)), live: sum(S.filter(r => !r.h)), all: sum(S) }, age: byAge(A) };
  }
  async function view(full, n) {
    if (!st.ready) await init(); if (CA.ver !== st.cnt || Date.now() - CA.at > 6e4) CA = await calc();
    const now = Date.now(), P = st.p != null && now - st.at < 6e4 ? st.p : null, o = st.open, out = ({ lt, sl0, sp, lat, ...r }) => ({ ...r, sl: sl0 }), ids = new Set(CA.S.map(r => r.id));
    return { ver: boot + '.' + st.cnt + '.' + CA.R.length, p: P, at: st.at, lv: P == null ? null : levels(P, now / 1e3), open: o ? { id: o.id, ...o.rec, now: P == null ? null : pips(o.rec, P) } : null, stop: LAB.sessAt(new Date(now), false, SYM).closed ? 'closed' : block(now, 0), hist: st.hist, err: now - st.errAt < 18e5 ? st.err : '',
      sum: CA.sum, star: CA.star, age: CA.age, start: CA.start, w0: CA.w0, ...(full ? { list: CA.S.slice(0, 1500).concat(CA.A.slice(0, n || 300).filter(r => !ids.has(r.id))).sort((a, b) => b.t - a.t).map(out) } : {}) };
  }
  let tm = null;
  const bf = async n => { if (tm && await backfill() === -1 && n < 3) setTimeout(() => bf(n + 1), 6e5); };   // tarix olinmasa — 10 daqiqadan keyin yana
  const fresh = () => { st.cnt++; };   // tashqaridan yozuv qoʻshildi (⭐ tarixi) — hisob yangilansin
  const start = () => { if (tm) return; tm = setInterval(watch, 3000); setTimeout(() => bf(0), 25e3); };
  const stop = () => { clearInterval(tm); tm = null; };
  return { watch, backfill, view, start, stop, fresh, st, K };
}
module.exports = { make, K, hit, open, step, pips, sum, byAge, isStar, walk };
