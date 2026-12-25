'use strict';
// 24/7 robot: saytdagi bilan bir xil dvigatel (assets/engine.js, scalp.js, lab.js) serverda ishlaydi.
// Har signal bazaga yoziladi, natijasi (TP/SL/BE/kirilmadi) avtomatik kuzatiladi, Telegramga yuboriladi.
const fs = require('fs'), path = require('path'), vm = require('vm'), IND = require('./ind'), { mark } = require('./path');
function loadLibs() {
  const ctx = { Intl, Math, Date, JSON, console, Number, String, Array, Object, Set, Map, Float64Array };
  ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  for (const f of ['engine.js', 'levels.js', 'zone.js', 'scalp.js', 'trend.js', 'lab.js', 'forecast.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'assets', f), 'utf8'), ctx, { filename: f });
  return ctx;
}
const SEC = { '1min': 60, '5min': 300, '15min': 900, '1h': 3600, '4h': 14400, '1day': 86400 };
const STALE = { m1: 300, m5: 900, m15: 2400, spx: 3 };   // m1/m5/m15 — soniya: oxirgi yopilgan sham shundan eski boʻlsa (tanaffus, uzilish) yangi setap yozilmaydi; spx — spred odatiydan necha barobar kengaysa skalp yozilmaydi

function make({ db, mk, news = null, log = console.log, watch = ['XAUUSD'], scalp = false, normal = false, plan = () => 'q', onNew = async () => {}, onResult = async () => {}, onFill = async () => {}, onLock = async () => {}, onZone = async () => {}, onLevel = async () => {}, onBreak = async () => {}, onSkip = async () => {}, onDigest = async () => {} }) {
  const G = loadLibs(), { SMC, SCALP, LAB, LV, TREND, FC, ZONE } = G;
  const isTr = s => !!(TREND && TREND.LIM[s]);   // oltin: kuchli darajalar strategiyasi (assets/trend.js). normal — v63 da oʻchirilgan eski «oddiy» signal (trend + zonaga qaytish), faqat sinov uchun
  const st = { b15: {}, b5: {}, b1: -1, busy: false, last: {}, map: {}, zn: {}, lvl: {}, trk: {}, err: '', started: Date.now(), ticks: 0, digest: '' }, seen = new Set();   // seen: allaqachon yozilgan setaplar (har 15 daqiqada qayta topiladi)
  // Xatolar har juftlik/aylanish boʻyicha alohida (i:XAUUSD, s:XAUUSD): keyingi juftlikning muvaffaqiyati oldingisining xatosini yashirmasin,
  // oʻzining keyingi muvaffaqiyatida esa oʻchadi; 30 daqiqadan keyin hech qanday holatda koʻrinmaydi (eskirgan «HTTP 520» sahifada qolib ketmasin).
  const errs = new Map(), setErr = (k, e) => { const m = (e && e.message) || String(e); errs.set(k, { m, at: Date.now() }); st.err = m; return m; }, clrErr = k => { errs.delete(k); };
  const errNow = () => { const t = Date.now(); for (const [k, v] of errs) if (t - v.at >= 30 * 60e3) errs.delete(k); const f = errs.values().next().value; return f ? f.m : ''; };
  const INS = s => LAB.INS[s] || { dp: 2, rn: 1 }, fmtOf = s => { const dp = INS(s).dp; return v => (+v).toFixed(dp); };
  async function load(tds, iv, n, cr, live) { const e = await mk.series(tds, iv, n, { prio: true, live: !!live }); return LAB.fin(LAB.clean(mk.bars(e), SEC[iv], tds, cr), SEC[iv], e.at); }   // v52: olingan paytda tugallanmagan sham yopilgan deb hisoblanmaydi
  const cry = s => !!INS(s).c;
  // v52: robot faqat YOPILGAN shamlarda qaror qiladi (tarixiy sinov bilan bir xil). Shakllanayotgan sham faqat joriy narx va TP/SL kuzatuvi uchun.
  const shutB = (B, sec, now) => { let n = B.length; while (n && B[n - 1].t + sec > now) n--; return n === B.length ? B : B.slice(0, n); };
  function withForming(H, M, sec, mins) {   // yopilgan katta TF shamlari + M15 dan yigʻilgan shakllanayotgan sham (backtest bilan bir xil)
    const now = M[M.length - 1].t + 900, closed = H.filter(b => b.t + sec <= now), end = closed.length ? closed[closed.length - 1].t + sec : 0;
    return closed.slice(-300).concat(SCALP.agg(M.filter(b => b.t >= end), mins));
  }
  // Skalp: bitta impuls (fib boshlanishi) — bitta yozuv. Kirilmaguncha OTE darajalari va holati yangilanib boradi.
  async function refresh(uk, rec) {
    const row = (await db.q("SELECT id, rec FROM signals WHERE uk=$1 AND st='pending'", [uk])).rows[0]; if (!row) return;
    const r = row.rec, lv = ['e', 'sl', 't1', 't2', 't3'].some(k => (r[k] == null ? null : +r[k]) !== (rec[k] == null ? null : +rec[k]));
    if (!lv && !(rec.st === 'open') && !((rec.sc || 0) > (r.scm == null ? -1 : r.scm))) return;
    Object.assign(r, { e: rec.e, sl: rec.sl, sl0: rec.sl0, t1: rec.t1, t2: rec.t2, t3: rec.t3, scm: Math.max(r.scm == null ? -1 : r.scm, rec.sc == null ? -1 : rec.sc) });
    if (rec.st === 'open') Object.assign(r, { st: 'open', opened: rec.opened });   // tasdiq keldi — bozor narxida kirish
    await db.q('UPDATE signals SET rec=$2, st=$3, sc=GREATEST(coalesce(sc,0),$4) WHERE id=$1', [row.id, JSON.stringify(r), r.st, Math.round(rec.sc || 0)]);
  }
  // Takrormi? Oxirgi 10 kundagi shu instrument/manba/yoʻnalish yozuvlari bilan bir xil LAB.dupMark qoidasi (oʻqishda ham shu qoida ishlaydi).
  async function isDup(rec) {
    try {
      const rows = (await db.q("SELECT rec FROM signals WHERE sym=$1 AND src=$2 AND dir=$3 AND created_at > now() - interval '10 days' ORDER BY created_at", [rec.sym, rec.src, rec.dir])).rows.map(x => x.rec);
      return LAB.dupMark(rows.concat([rec])).has(rec);
    } catch (e) { return false; }
  }
  // v45: daraja xaritasi (Fibonacci, swing, yaxlit narx, kecha/hafta High-Low) — signal sabablari uchun. Xarita 15 daqiqada bir marta qurilib, skalp ham undan foydalanadi.
  function lvBuild(sym, M, H1, H4) {
    try { const map = LV.build(M, H1, H4); st.map[sym] = map ? { at: Date.now(), map } : null; return map; } catch (e) { log('daraja xaritasi ' + sym + ': ' + e.message); st.map[sym] = null; return null; }
  }
  const lvFresh = sym => { const m = st.map[sym]; return m && Date.now() - m.at < 40 * 60e3 ? m.map : null; };
  // Sabablar yozuvi (feat.why): shartlar izohi, hisobga olinmagan shartlar va kirish atrofidagi / TP1 yoʻlidagi darajalar. Roʻyxatda yuborilmaydi — sayt «why» RPC bilan faqat ochilganda oladi.
  function whyOf(c, map, dir, e, t1, w) {
    const n = {}, na = [];
    for (const [k, v] of Object.entries(c || {})) { if (!v) continue; if (v.note) n[k] = String(v.note).slice(0, 110); if (v.na) na.push(k); }
    const out = { v: 1, n, na };
    if (map) {
      const r = LV.reasons(map, dir, e, t1, w);
      out.lv = { a: Math.round(map.atr * 1000) / 1000, w: w || 0.5, nn: r.nn, np: r.np, zn: r.zn, zp: r.zp, fam: r.fam, pfam: r.pfam, near: r.near, path: r.path };
    }
    return out;
  }
  // v45: v44 va undan oldin yozilgan Day signallarda sabablar yozuvi (feat.why) yoʻq. «why» RPC birinchi ochilganda signal yozilgan paytdagi YOPILGAN shamlardan darajalar qayta
  // hisoblanadi (LV.build sof funksiya); tahlil ham qayta yuritiladi va shart izohlari FAQAT saqlangan shartlar (feat.ck) bilan hammasi bir xil chiqsagina qoʻshiladi.
  // Natija feat.why ga yoziladi (bf:1) — keyingi safar bazadan olinadi. Skalp (M1) signallari qayta tiklanmaydi. Hech qachon xato tashlamaydi.
  const HB = new Map(), BF = new Map();
  // Tarix OANDA/Bitstamp «history» yoʻlidan olinadi (umumiy sham keshiga tegmaydi — robotning M15 oynasi oʻzgarmaydi, Twelve Data limiti sarflanmaydi); juftlik OANDA/Bitstamp tarixida boʻlmasa yoki xato chiqsa 5 daqiqa qayta urinilmaydi.
  async function histBars(sym) {
    const h = HB.get(sym); if (h && Date.now() - h.at < (h.M ? 30 : 5) * 60e3) return h.M ? h : null;
    const tds = LAB.TD[sym], cr = cry(sym); let x = null;
    try {
      if (tds && mk.proxy) {
        const get = async (iv, n) => LAB.clean(mk.bars(await mk.proxy('history', { symbol: tds, interval: iv, outputsize: n })), SEC[iv], tds, cr);
        const [M, H1, H4] = await Promise.all([get('15min', 5000), get('1h', 2000), get('4h', 800)]);
        if (M.length >= 700 && H1.length >= 150 && H4.length >= 60) x = { at: Date.now(), M, H1, H4 };
      }
    } catch (e) { x = null; }
    HB.set(sym, x || { at: Date.now() }); if (HB.size > 8) HB.delete(HB.keys().next().value);
    return x;
  }
  async function backfillWhy(id, row) {
    try {
      if (!row || row.src !== 'intra') return null;
      const f = row.feat || {}, r = row.rec || {}, e = +r.e, t1 = r.t1 == null ? null : +r.t1;
      if (f.why) return f.why;
      if (!(e > 0) || !(+r.created > 0 || row.created_at)) return null;
      if (BF.has(id)) return await BF.get(id).catch(() => null);
      const job = (async () => {
        const h = await histBars(row.sym); if (!h) return null;
        const t = Math.floor((+r.created > 0 ? +r.created : +new Date(row.created_at)) / 1000);
        const cutB = (B, sec, n) => { let lo = 0, hi = B.length; while (lo < hi) { const m = (lo + hi) >> 1; if (B[m].t + sec <= t) lo = m + 1; else hi = m; } return B.slice(Math.max(0, lo - n), lo); };
        const M = cutB(h.M, 900, 500); if (M.length < 450) return null;   // signal yozilgan paytdagi tarix yetmasa (juda eski signal) — qayta tiklanmaydi
        const H1 = withForming(cutB(h.H1, 3600, 400), M, 3600, 60), H4 = withForming(cutB(h.H4, 14400, 260), M, 14400, 240);
        const map = LV.build(M, H1, H4); if (!map) return null;
        let c = null;
        try {
          const A = LAB.guard(SMC.build(M, H1, H4, fmtOf(row.sym)), M), R = A && A.dir !== 'none' && A.dir === row.dir ? LAB.scoreCore(A, { kz: LAB.sessAt(new Date(t * 1000), cry(row.sym)), gate: null }) : null, ck = f.ck || {};
          if (R && Object.keys(ck).length >= 8 && Object.entries(ck).every(([k, v]) => R.c[k] && !!R.c[k].ok === !!v)) c = R.c;
        } catch (er) { c = null; }
        const why = whyOf(c, map, row.dir, e, t1); why.bf = 1;
        await db.q("UPDATE signals SET feat = jsonb_set(coalesce(feat,'{}'::jsonb), '{why}', $2::jsonb) WHERE id=$1 AND (feat->'why' IS NULL OR feat->'why' = 'null'::jsonb)", [id, JSON.stringify(why)]);
        return why;
      })();
      BF.set(id, job); const out = await job.catch(() => null); BF.delete(id); return out;
    } catch (er) { log('sabablarni tiklash #' + id + ': ' + er.message); return null; }
  }
  async function create(rec, feat, upd) {
    const uk = rec.src + '|' + rec.sym + '|' + rec.key;
    if (seen.has(uk)) { if (upd) await refresh(uk, rec); return null; }
    if ((await db.q('SELECT 1 FROM signals WHERE uk=$1', [uk])).rows.length) { seen.add(uk); if (upd) await refresh(uk, rec); return null; }
    seen.add(uk); if (seen.size > 5000) seen.clear();
    // v44: mantiqsiz darajalar (buzuq sham yoki oltinga moslangan qoidaning boshqa instrumentga tushishi) yozilmaydi;
    // shu yoʻnalishda oldingi mustaqil signal hali faol boʻlsa — takror: kuzatiladi, lekin hisobga, aniqlikka va Telegramga kirmaydi.
    if (LAB.badRec(rec)) { log(`rad: mantiqsiz darajalar ${rec.sym} ${rec.src} ${rec.dir} e=${rec.e} sl=${rec.sl0} t1=${rec.t1}`); return null; }
    if (await isDup(rec)) rec.dup = 1;
    const r = await db.q('INSERT INTO signals(uk,src,sym,dir,sc,st,rec,feat) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(uk) DO NOTHING RETURNING id',
      [uk, rec.src, rec.sym, rec.dir, rec.sc == null ? null : Math.round(rec.sc), rec.st, JSON.stringify(rec), JSON.stringify(feat)]);
    if (!r.rows.length) return null;
    const id = r.rows[0].id; log(`signal #${id} ${rec.src} ${rec.sym} ${rec.dir} bal ${rec.sc}`);
    try { await onNew({ id, rec, feat }); } catch (e) { log('onNew: ' + e.message); }
    return id;
  }
  async function advanceAll(sym, src, bars, opt) {
    const rows = (await db.q("SELECT id,rec,msgs,feat,marks FROM signals WHERE st<>'closed' AND sym=$1 AND src=$2", [sym, src])).rows;
    for (const row of rows) {
      if (opt.only && !opt.only(row.rec)) continue;
      const r = row.rec, was = r.st, lk0 = !!(r.fl && r.fl.tp1), from = r.lt ? r.lt * 1000 : r.created; let ch = false;
      if (bars.length && bars[0].t * 1000 > from) { r.st = 'closed'; r.res = 'nodata'; r.R = null; r.xt = opt.now; ch = true; }
      else ch = LAB.advance(r, bars.slice(-400), opt);
      if (!ch) continue;
      const T = st.trk[row.id]; if (T) { r.mx = T.mx; r.mn = T.mn; if (r.st === 'closed') delete st.trk[row.id]; }
      await db.q(`UPDATE signals SET rec=$2, st=$3, res=$4, r=$5, closed_at=CASE WHEN $3='closed' THEN now() ELSE closed_at END WHERE id=$1`, [row.id, JSON.stringify(r), r.st, r.res || null, r.R == null ? null : r.R]);
      if (r.st === 'closed' && was !== 'closed') { try { await onResult({ id: row.id, rec: r, msgs: row.msgs, feat: row.feat, marks: row.marks, was }); } catch (e) { log('onResult: ' + e.message); } }
      else if (was === 'pending' && r.st === 'open') { try { await onFill({ id: row.id, rec: r, msgs: row.msgs, feat: row.feat, marks: row.marks }); } catch (e) { log('onFill: ' + e.message); } }
      else if (r.st === 'open' && r.lk != null && !lk0 && r.fl && r.fl.tp1) await locked(row, r);
    }
  }
  const locked = async (row, r) => { log(`qulf #${row.id} ${r.sym} ${r.dir} SL → ${r.sl}`); try { await onLock({ id: row.id, rec: r, msgs: row.msgs, feat: row.feat, marks: row.marks }); } catch (e) { log('onLock: ' + e.message); } };
  /* v56: ochiq oltin savdosida foyda hali qulflanmagan boʻlsa — narx har aylanishda (3 s) tekshiriladi va +30 pips boʻlishi bilan «SL ni suring» xabari ketadi (M1 sham yopilishi kutilmaydi). */
  async function lockWatch(sym) {
    if (!mk.tick || !LAB.TD[sym]) return 0;
    const rows = (await db.q("SELECT id,rec,msgs,feat,marks FROM signals WHERE sym=$1 AND st='open' AND rec->>'pl' IS NOT NULL", [sym])).rows;
    if (!rows.length) return 0;
    const t = await mk.tick(LAB.TD[sym]), now = Date.now(); if (!t || !(t.p > 0) || now - t.t > 60e3) return rows.length;   // eskirgan narx bilan qaror qilinmaydi
    st.last[sym] = Object.assign(st.last[sym] || {}, { price: t.p, at: now });
    for (const row of rows) {   // v59: SL va nishon ham shu yerda (oldin faqat M1 sham yopilganda) — qulflangan savdo +10 pips da oʻz vaqtida yopiladi va xabari darhol keladi
      const r = row.rec, was = r.st, w = now - (r.opened || r.created) > 12e3, T = st.trk[row.id] || (st.trk[row.id] = { mx: r.mx, mn: r.mn, sv: now, ch: false });   // v73: eng katta foyda va eng katta minus — xotirada, bazaga daqiqada bir marta
      Object.assign(r, { mx: T.mx, mn: T.mn }); if (mark(r, r.dir === 'buy' ? 1 : -1, w ? Math.max(t.p, t.h || 0) : t.p, w ? Math.min(t.p, t.l || Infinity) : t.p, now)) T.ch = true; T.mx = r.mx; T.mn = r.mn;
      const k = LAB.tickStep(r, t.p, now); if (r.st === 'closed') delete st.trk[row.id];
      if (!k) { if (T.ch && now - T.sv > 6e4) { T.sv = now; T.ch = false; await db.q('UPDATE signals SET rec = rec || $2::jsonb WHERE id=$1', [row.id, JSON.stringify({ mx: r.mx, mn: r.mn })]); } continue; }
      await db.q(`UPDATE signals SET rec=$2, st=$3, res=$4, r=$5, closed_at=CASE WHEN $3='closed' THEN now() ELSE closed_at END WHERE id=$1`, [row.id, JSON.stringify(r), r.st, r.res || null, r.R == null ? null : r.R]);
      if (k === 'lock') await locked(row, r);
      else { log(`yopildi #${row.id} ${r.sym} ${r.dir} ${r.res} ${r.R}R`); try { await onResult({ id: row.id, rec: r, msgs: row.msgs, feat: row.feat, marks: row.marks, was }); } catch (e) { log('onResult: ' + e.message); } }
    }
    return rows.length;
  }
  /* ---------- KUCHLI signal — daraja yorilishi (yaxlit $100) ----------
     Har aylanishda (3 s) jonli narx eng yaqin darajalar bilan solishtiriladi. Daraja 24 soatdan beri tegilmagan boʻlsa va narx uni kesib oʻtsa — signal shu zahoti yoziladi (sham yopilishi kutilmaydi:
     ustunlik birinchi daqiqada). Narx darajaga ≤100 pips yaqinlashganda oldindan xabar (onLevel) — savdogar order qoʻyib ulgurishi uchun.
     Shamlar va ATR — trendRun dan (har M5). lv.touch — jonli kuzatuvda tegilgan darajalar (M5 yangilanishini kutmaslik uchun). onBreak — «Skalping» sahifasi shu kesilishni oʻz rejasi bilan oladi.
     v71: har daraja signaldan oldin tekshiriladi (assets/zone.js: trend, SMC, ICT, Fibonachchi, eski High/Low) — 5 tadan kamida 3 tasi rozi boʻlmasa, signal ham, oldindan xabar ham yoʻq. */
  const kv = async (f, ...a) => { try { return db[f] ? await db[f](...a) : null; } catch (e) { return null; } };
  const lvOf = sym => st.lvl[sym] || (st.lvl[sym] = { p: null, at: 0, from: 0, touch: {}, M5: null, H1: null, atr: 0, near: {}, bt: 0, ld: null, B: null, zx: null, skip: null });
  /* Daraja tekshiruvi: s — +1 BUY / −1 SELL. Faqat yopilgan M15/H1/H4/D1 shamlaridan, shuning uchun shamlar yangilanguncha bir marta hisoblanadi. Shamlar yetmasa — null (signal berilmaydi) */
  function zoneOf(sym, s, L, t = Date.now() / 1000) {
    const v = lvOf(sym), B = v.B; if (!B) return null; const c = Math.floor(t / 900); if (!v.zx || v.zx.B !== B || v.zx.c !== c) v.zx = { B, c, X: ZONE.prep(B, t), z: {} };
    const k = s + '|' + L; return v.zx.z[k] === undefined ? (v.zx.z[k] = ZONE.at(v.zx.X, s, L)) : v.zx.z[k];
  }
  const lvBusy = async (sym, now) => (await db.q("SELECT 1 FROM signals WHERE sym=$1 AND src='intra' AND rec->>'kd'='lv' AND (st<>'closed' OR (rec->>'created')::numeric > $2) LIMIT 1", [sym, now - TREND.K.cool * 60e3])).rows.length > 0;
  async function levelWatch(sym) {
    const v = lvOf(sym); if (!mk.tick || !isTr(sym) || !v.M5 || !v.M5.length) return;
    const t = await mk.tick(LAB.TD[sym]), now = Date.now(), s = now / 1000; if (!t || !(t.p > 0) || now - t.t > 60e3) return;
    const gap = v.at > 0 && now - v.at > 60e3;   // uzilish: shu orada darajaga tegilgan boʻlishi mumkin — shamlar (shakllanayotgani bilan) qayta olinadi, tegilgan daraja «yangi» deb qolmaydi
    if (gap) { const B = await load(LAB.TD[sym], '5min', 500, cry(sym), true); if (B.length >= 120) v.M5 = B; }
    const lb = v.M5[v.M5.length - 1], p0 = v.p != null && now - v.at <= 120e3 ? v.p : v.p == null && s - lb.t <= 600 ? lb.c : null;   // narx 2 daqiqadan koʻp kuzatilmagan boʻlsa (uzilish, tanaffus, hafta ochilishi) kesilish vaqti nomaʼlum — signal emas: ustunlik birinchi daqiqada
    const at0 = v.p != null ? v.at / 1000 : lb.t + 300; if (!v.from || gap) v.from = s;   // from — uzluksiz kuzatuv boshlangan vaqt
    const X = p0 == null ? [] : TREND.crossed(TREND.keys({ M5: TREND.before(v.M5, at0, v.from), H1: v.H1 }, p0, at0, { touch: v.touch }), Math.max(t.p, t.h || 0), Math.min(t.p, t.l || Infinity)); v.p = t.p; v.at = now;
    if (X.length) {
      for (const x of X) v.touch[x.L] = s; const q = X.find(x => x.fresh);
      if (q) { q.z = zoneOf(sym, q.s, q.L, s); Promise.resolve(onBreak({ sym, L: q.L, s: q.s, k: q.k, age: q.age, z: q.z, ok: ZONE.pass(q.z) }, t, now)).catch(e => log('onBreak: ' + ((e && e.message) || e))); await levelSignal(sym, q, t, now); }
      lvState(sym, t.p, s); return;
    }
    const R = lvState(sym, t.p, s), pip = TREND.LIM[sym].pip;
    for (const q of [R.up.find(x => x.fresh), R.dn.find(x => x.fresh)]) {   // oldindan xabar: bitta darajaga 6 soatda bir marta
      if (!q || q.dist > TREND.LVL.near * pip || now - (v.near[q.L] || 0) < 6 * 36e5) continue;
      if (LAB.sessAt(new Date(now), cry(sym), sym).closed || LAB.dayOff(new Date(now), sym) || TREND.quiet(s) || (news && news.risk(sym, now)) || await lvBusy(sym, now)) continue;
      const z = zoneOf(sym, q.s, q.L, s); if (!ZONE.pass(z)) continue;   // kuchsiz daraja: hozircha xabar yoʻq (yaqinlashganda tekshiruvdan oʻtsa — shu zahoti)
      v.near[q.L] = now; const w = TREND.levels(q.s, q.L + q.s * .1, v.atr, sym, INS(sym).sp || 0, plan(), 1);   // order narxi — darajadan 1 pips narida, sahifadagi jadval bilan bir xil
      try { await onLevel({ sym, dir: q.s > 0 ? 'buy' : 'sell', L: q.L, k: q.k, age: q.age, price: t.p, dist: q.dist, sl: w ? w.sl : null, tp: w ? w.t3 : null, R: w ? w.R : null, z }); } catch (e) { log('onLevel: ' + e.message); }
    }
  }
  const lvState = (sym, p, s) => { const v = lvOf(sym), R = TREND.keys(v, p, s, { touch: v.touch }), f = q => ({ L: q.L, s: q.s, k: q.k, at: q.at, fresh: q.fresh, ready: q.ready }); st.last[sym] = Object.assign(st.last[sym] || {}, { price: p, at: Math.round(s * 1000), lvl: { up: R.up.map(f), dn: R.dn.map(f), atr: v.atr } }); return R; };
  /* v73: daraja kesildi, lekin signal berilmadi — sababi bilan oxirgi 60 tasi (KV lv_skips), «Signal» sahifasi uchun. k: closed | off | sun | brk | news | busy | data | cost | far | weak */
  let SK = null;
  async function skipLog(sym, q, k, now, z) { try { if (!SK) SK = (await kv('kvGet', 'lv_skips')) || []; SK = [{ L: q.L, s: q.s, t: now, k, ...(z ? { n: z.n, ok: z.ok } : {}) }, ...SK].slice(0, 60); await kv('kvSet', 'lv_skips', SK); } catch (e) { log('skip: ' + e.message); } }
  const mdlOf = q => (q.k === 'n' ? (q.s > 0 ? TREND.LVL.mu : TREND.LVL.md) : TREND.LVL.model);
  async function levelSignal(sym, q, t, now) {
    const se = LAB.sessAt(new Date(now), cry(sym), sym), v = lvOf(sym), qt = TREND.quiet(now / 1000), why = (k, w) => { log(`daraja ${q.L} ${q.s > 0 ? 'BUY' : 'SELL'}: signal yoʻq — ${w}`); return skipLog(sym, q, k, now, q.z); };
    if (se.closed) return why('closed', 'bozor yopiq'); const off = LAB.dayOff(new Date(now), sym); if (off) return why('off', off);
    if (qt) return why(qt, qt === 'sun' ? 'yakshanba kechasi (NY)' : 'kunlik tanaffus atrofi (NY 16:00–18:05)');
    if (news && news.risk(sym, now)) return why('news', 'yangilik oynasi'); if (await lvBusy(sym, now)) return why('busy', 'daraja savdosi ochiq yoki 30 daqiqa oʻtmagan');
    const sp = t.b > 0 && t.a >= t.b ? t.a - t.b : INS(sym).sp || 0, w = TREND.levels(q.s, t.p, v.atr, sym, INS(sym).sp || 0, plan(), 1); if (!w) return why('data', 'ATR yoʻq');
    if (Math.max(sp, INS(sym).sp || 0) / w.R > TREND.LVL.cost) return why('cost', `spred keng (${(sp / INS(sym).pip).toFixed(1)} pips, SL ning ${Math.round(100 * sp / w.R)}% i)`); if ((t.p - q.L) * q.s > TREND.LVL.far * w.R) return why('far', 'narx uzoqlashib ketdi');
    const dir = q.s > 0 ? 'buy' : 'sell', z = q.z;
    if (!ZONE.pass(z)) {   // kuchsiz daraja: signal yoʻq, sababi sahifada koʻrinadi; Telegramga faqat shu daraja haqida oldindan xabar yuborilgan boʻlsa (order qoʻyilgan boʻlishi mumkin)
      v.skip = { L: q.L, s: q.s, k: q.k, at: now, n: z ? z.n : null, z }; await why(z ? 'weak' : 'data', z ? `tekshiruv: 5 strategiyadan ${z.n} tasi rozi` : 'tekshiruv uchun shamlar yetarli emas'); kv('kvSet', 'lv_skip', v.skip);
      if (z && now - (v.near[q.L] || 0) < 6 * 36e5) { try { await onSkip({ sym, dir, L: q.L, k: q.k, price: t.p, z }); } catch (e) { log('onSkip: ' + e.message); } } return;
    }
    const S = TREND.lvScore({ L: q.L, s: q.s, age: q.age, fresh: true, brk: true, cost: sp / w.R, z }, { kz: se, fmt: fmtOf(sym) });
    const rec = LAB.mkRec({ src: 'intra', eng: 'trend', key: dir + '|' + Math.floor(now / 1000), sym, tds: LAB.TD[sym], dir, e: t.p, market: true, sl: w.sl, t1: w.t1, t2: null, t3: w.t3, sc: S.sc, t: now, model: mdlOf(q), dp: INS(sym).dp, kz: se.kz, kd: 'lv', lvk: q.k, L: q.L, z, ...TREND.recO(w), om: TREND.capOf(now / 1000) });
    if (now - (v.near[q.L] || 0) < 6 * 36e5) rec.nr = v.near[q.L];   // oldindan xabar yuborilgan vaqt
    await create(rec, { em: 'level', lv: { L: q.L, age: Math.round(q.age), k: q.k }, ck: Object.fromEntries(Object.entries(S.c).map(([k, x]) => [k, !!x.ok])), why: whyOf(S.c, lvFresh(sym), dir, t.p, w.t1), ses: se.label, news: null });
  }
  /* v63: sahifalar uchun umumiy holat — narx, keyingi darajalar (order narxlari va tekshiruvi — z — bilan) va yangi signalga toʻsiq. skip — oxirgi kesilgan, lekin tekshiruvdan oʻtmagan daraja (1 kun). Bozor yopiq boʻlsa ham oxirgi shamlardan koʻrsatiladi.
     stop.k: 'closed' (dam olish, bayram, tanaffus) | 'off' (juma, bayram oldi) | 'sun' | 'brk' | 'news' | 'busy' | ''; until — toʻsiq qachon tugaydi (ms) */
  let KV = { at: 0 }, OK = { at: 0, v: null };
  const freeAt = (sym, now) => { if (now < OK.at + 6e4 && OK.v > now) return OK.v; let t = Math.floor(now / 3e5) * 3e5 + 3e5, k = 0; for (; k < 1500; k++, t += 3e5) if (!LAB.shut(t / 1e3, sym) && !TREND.quiet(t / 1e3) && !LAB.dayOff(new Date(t), sym)) break; OK = { at: now, v: k < 1500 ? t : null }; return OK.v; };
  async function keyView(sym = watch[0]) {
    const now = Date.now(), s = now / 1000; if (KV.v && KV.sym === sym && now - KV.at < 1500) return KV.v; const v = lvOf(sym), pip = TREND.LIM[sym].pip, sp = INS(sym).sp || 0;
    if ((!v.M5 || !v.H1) && now - v.bt > 3e5) { v.bt = now; v.ld = (async () => { try { const g = (iv, n) => load(LAB.TD[sym], iv, n, cry(sym)), [a, h, m, q, d] = await Promise.all([g('5min', 500), g('1h', 400), g('15min', 500), g('4h', 260), g('1day', 320)]); if (a.length >= 120) { v.M5 = v.M5 || a; v.H1 = h; v.B = v.B || { M15: m, H1: h, H4: q, D1: d }; v.atr = v.atr || TREND.atr15(m, s); } v.skip = v.skip || await kv('kvGet', 'lv_skip'); } catch (e) { log('darajalar: ' + ((e && e.message) || e)); } })(); }
    if (v.ld) { await v.ld; v.ld = null; }   // server endi yongan: ikkala sahifa bitta yuklashni kutadi
    const live = v.p != null && now - v.at < 6e4, p = live ? v.p : v.M5 && v.M5.length ? v.M5[v.M5.length - 1].c : null, shut = LAB.shut(s, sym), off = shut ? '' : LAB.dayOff(new Date(now), sym), qt = shut || off ? '' : TREND.quiet(s), n = news && !shut ? news.risk(sym, now) : null, nx = news ? news.upcoming(now, 2).find(e => e.t > now && (!n || e.t !== n.t) && (e.cur === 'USD')) : null;
    const stop = shut ? { k: 'closed', until: freeAt(sym, now) } : off ? { k: 'off', t: off, until: freeAt(sym, now) } : qt ? { k: qt, until: freeAt(sym, now) } : n ? { k: 'news', cur: n.cur, title: n.title, t: n.t, until: n.until } : !live ? { k: 'data' } : await lvBusy(sym, now) ? { k: 'busy' } : { k: '' };
    let lv = null; if (p != null) {
      const R = TREND.keys(v, p, s, { touch: v.touch, n: 4 }), r2 = x => (x == null ? null : Math.round(x * 100) / 100), f = q => { const px = q.L + q.s * .1, w = v.atr > 0 ? TREND.levels(q.s, px, v.atr, sym, sp, plan(), 1) : null; return { L: q.L, k: q.k, d: Math.round(q.dist / pip), m: Math.round(q.age / 60), o: q.at == null ? 1 : 0, px: r2(px), ...(w ? { sl: r2(w.sl), tp: r2(w.t3), t1: w.lk == null ? null : r2(w.t1), lk: r2(w.lk), R: Math.round(w.R / pip) } : {}), z: zoneOf(sym, q.s, q.L, s) }; };
      const g = A => A.filter(q => q.fresh).slice(0, 3).map(f), wt = [...R.up, ...R.dn].filter(q => !q.fresh && q.ready > s && q.dist < 60).sort((a, b) => a.dist - b.dist).slice(0, 3).map(q => ({ L: q.L, s: q.s, k: q.k, t: Math.round(q.ready * 1e3) })); lv = { u: g(R.up), d: g(R.dn), wait: wt };
    }
    KV = { at: now, sym, v: { p, live, at: live ? v.at : v.M5 && v.M5.length ? (v.M5[v.M5.length - 1].t + 300) * 1e3 : 0, stop, news: nx ? { t: nx.t, cur: nx.cur, title: nx.title } : null, lv, atr: Math.round(v.atr / pip), skip: v.skip && now - v.skip.at < 864e5 ? { L: v.skip.L, s: v.skip.s, at: v.skip.at, n: v.skip.n } : null } }; return KV.v;
  }
  // Dollar kuchi (oltin/kumush uchun): EUR/USD H1 trendi — EUR oʻsayotgan boʻlsa dollar zaif, oltin BUY ga mos. Hozircha faqat yoziladi va tekshiriladi.
  async function usdOf(sym, dir) {
    if (!/^XA[UG]/.test(sym)) return null;
    try { const p = mk.provider(); if (p.name !== 'OANDA' && mk.budget().left < 200) return null;
      const B = mk.bars(await mk.series('EUR/USD', '1h', 300, { prio: true })); if (B.length < 60) return null;
      const x = SMC.xOf(B, B), up = x.e20 > x.e50; return { eur: up ? 'up' : 'down', ok: dir === 'buy' ? up : !up };
    } catch (e) { return null; }
  }
  async function intraday(sym) {
    const tds = LAB.TD[sym]; if (!tds) return;
    const cr = cry(sym), M0 = await load(tds, '15min', 500, cr), M = shutB(M0, 900, Date.now() / 1000); if (M.length < 120) return;
    const H1 = withForming(await load(tds, '1h', 400, cr), M, 3600, 60), H4 = withForming(await load(tds, '4h', 260, cr), M, 14400, 240);
    const now = Date.now(), lb = M0[M0.length - 1];
    st.last[sym] = Object.assign(st.last[sym] || {}, { price: lb.c, t: lb.t, at: now });
    let A = null; try { A = LAB.guard(SMC.build(M, H1, H4, fmtOf(sym)), M); } catch (e) { A = null; }
    st.last[sym].dir = A ? A.dir : 'none';
    lvBuild(sym, M, H1, H4);
    // Signalni faqat trendRun yozadi (v51). Bu yerda — daraja xaritasi, M15 tahlili va eski (v50 gacha) ochiq savdolar kuzatuvi.
    await advanceAll(sym, 'intra', M0, { tf: 900, sb: M0, stf: 'M15', now, only: r => r.eng !== 'trend' });
  }
  /* Har M5 sham yopilganda: darajalar kuzatuvi uchun shamlar va ATR yangilanadi, trend holati yoziladi. v63: eski «oddiy» signal (D1/H4/H1 + zonaga qaytish) faqat normal = true da yoziladi. */
  // «Bitta savdo» faqat yangi qoida (rec.pl) yozuvlariga qaraydi: v55 dan qolgan ochiq savdo yangi signalni toʻsmaydi va saytda faol signal sifatida koʻrsatilmaydi.
  const only5 = r => r.eng === 'trend';
  async function trendRun(sym) {
    const tds = LAB.TD[sym]; if (!tds) return;
    const cr = cry(sym), free = !!(mk.free && mk.free(tds)); if (!free && mk.budget && mk.budget().left < 150) return;
    const M5 = await load(tds, '5min', 500, cr); if (M5.length < 120) return;
    const M = await load(tds, '15min', 500, cr), H1 = await load(tds, '1h', 400, cr), H4 = await load(tds, '4h', 260, cr), D1 = await load(tds, '1day', 320, cr);
    const now = Date.now(), se = LAB.sessAt(new Date(now), cr, sym), lb = M5[M5.length - 1];
    const T = TREND.build({ M5, M15: M, H1, H4, D1 }, { now: Math.floor(now / 1000), sym, fmt: fmtOf(sym), spread: INS(sym).sp || 0, off: LAB.dayOff(new Date(now), sym), pl: plan() });
    { const v = lvOf(sym), c = Date.now() / 1000; v.M5 = M5; v.H1 = H1; v.B = { M15: M, H1, H4, D1 }; v.atr = T.atr || TREND.atr15(M, c); for (const L of Object.keys(v.touch)) if (c - v.touch[L] > 3 * 86400) delete v.touch[L]; if (v.p == null) lvState(sym, lb.c, c); }   // v59: darajalar kuzatuvi uchun yangi shamlar
    st.last[sym] = Object.assign(st.last[sym] || {}, { price: lb.c, t: lb.t, at: now, dir: T.dir, tr: { state: T.state, d: T.d, td: T.td, z: T.zone || null } });
    if (normal && T.state === 'go' && !se.closed && now / 1000 - (lb.t + 300) <= STALE.m5) {
      const busy = (await db.q("SELECT 1 FROM signals WHERE sym=$1 AND src='intra' AND rec->>'eng'='trend' AND rec->>'pl' IS NOT NULL AND (st<>'closed' OR (rec->>'created')::numeric > $2) LIMIT 1", [sym, now - TREND.K.cool * 60e3])).rows.length > 0;
      const nz = news ? news.risk(sym, now) : null;   // kuchli USD yangiligi oynasida (60 daqiqa oldin — 30 daqiqa keyin) yangi savdo yoʻq
      if (!busy && !nz && !(await wideSpread(sym))) {
        const R = TREND.score(T, { kz: se, gate: null });
        const rec = LAB.mkRec({ src: 'intra', eng: 'trend', key: T.dir + '|' + T.st, sym, tds, dir: T.dir, e: T.e, market: true, sl: T.sl, t1: T.t1, t2: T.t2, t3: T.t3, sc: R.sc, t: now, model: T.model, dp: INS(sym).dp, kz: se.kz, ...TREND.recO(T) });
        await create(rec, { em: 'trend', ind: IND.features(M, H1, H4, T.dir), ck: Object.fromEntries(Object.entries(R.c).map(([k, v]) => [k, !!v.ok])), why: whyOf(R.c, lvFresh(sym), T.dir, T.e, T.t1), ses: se.label, el: Math.min(...T.ez), eh: Math.max(...T.ez), state: T.k, news: null, usd: await usdOf(sym, T.dir) });
      }
    }
    if (normal && !se.closed) await zoneWatch(sym, T, now);
    if (!free) await advanceAll(sym, 'intra', M5, { tf: 300, sb: M, stf: 'M15', now, only: only5 });   // bepul manbada — har daqiqada M1 bilan (trendWatch)
  }
  /* v56: zona OLDINDAN — narx BUY/SELL zonasiga yaqinlashganda (≤ zona masofasi SL ning 1/3 qismi, kamida 15 pips) bir marta ogohlantiriladi.
     Bir tomonga soatiga koʻpi bilan bitta; savdo ochiq boʻlsa yoki oxirgi signaldan 30 daqiqa oʻtmagan boʻlsa — yoʻq. */
  async function zoneWatch(sym, T, now) {
    const z = T.zone, pip = (TREND.LIM[sym] || {}).pip || 0; if (T.state !== 'wait' || !z || !z.ok || z.past || !(pip > 0) || !(T.R > 0)) return;
    if (!z.in && z.dist > Math.max(15 * pip, T.R / 3)) return;
    const k = sym + '|' + T.d, last = st.zn[k] || 0; if (now - last < 60 * 60e3 || (news && news.risk(sym, now))) return;
    if ((await db.q("SELECT 1 FROM signals WHERE sym=$1 AND src='intra' AND rec->>'eng'='trend' AND rec->>'pl' IS NOT NULL AND (st<>'closed' OR (rec->>'created')::numeric > $2) LIMIT 1", [sym, now - TREND.K.cool * 60e3])).rows.length) return;
    st.zn[k] = now;
    try { await onZone({ sym, dir: T.d > 0 ? 'buy' : 'sell', lo: z.lo, hi: z.hi, trg: z.trg, price: T.price, dist: z.in ? 0 : z.dist, R: T.R }); } catch (e) { log('onZone: ' + e.message); }
  }
  /* Ochiq trend savdolarini har daqiqada M1 shamlar bilan kuzatish (TP/SL va 4 soatlik chegara aniq vaqtida) */
  async function trendWatch(sym) {
    const tds = LAB.TD[sym]; if (!tds) return;
    if (!(await db.q("SELECT 1 FROM signals WHERE sym=$1 AND src='intra' AND st<>'closed' AND rec->>'eng'='trend' LIMIT 1", [sym])).rows.length) return;
    const cr = cry(sym), M1 = await load(tds, '1min', 600, cr); if (M1.length < 5) return;
    await advanceAll(sym, 'intra', M1, { tf: 60, sb: await load(tds, '15min', 500, cr), stf: 'M15', now: Date.now(), only: only5 });
  }
  // Spred kengayganda (hafta ochilishi, kunlik tanaffus 17:00–18:00 NY, yangilik) yangi skalp yozilmaydi: sinov instrumentning odatiy spredi bilan oʻtkazilgan.
  // Joriy narx (bid/ask) olinmasa yoki spred yoʻq boʻlsa — toʻsmaydi.
  async function wideSpread(sym) {
    const sp = INS(sym).sp || 0; if (!(sp > 0) || !mk.tick) return false;
    try { const t = await mk.tick(LAB.TD[sym] || sym); return !!(t && t.b > 0 && t.a >= t.b && t.a - t.b > STALE.spx * sp); } catch (e) { return false; }
  }
  async function scalpRun(sym) {
    const tds = LAB.TD[sym]; if (!tds) return;
    const cr = cry(sym), M1 = await load(tds, '1min', 600, cr), C1 = shutB(M1, 60, Date.now() / 1000); if (C1.length < 150) return;
    const M15c = await load(tds, '15min', 500, cr), endT = C1[C1.length - 1].t + 60, cl = M15c.filter(b => b.t + 900 <= endT), e15 = cl.length ? cl[cl.length - 1].t + 900 : 0;
    const m15 = cl.slice(-300).concat(SCALP.agg(C1.filter(b => b.t >= e15), 15)), now = Date.now(), se = LAB.sessAt(new Date(now), cr, sym), px = M1[M1.length - 1].c;
    let r = null; try { r = SCALP.build(C1, m15, { fmt: fmtOf(sym), rn: INS(sym).rn, spread: INS(sym).sp || 0, kz: se.kz, kzLabel: se.label, lim: LAB.limOf(sym, 'scalp') }); } catch (e) { r = null; }
    const nzS = news ? news.risk(sym, now) : null; if (r && nzS) r.score = Math.min(r.score || 0, 50);
    // v2 (tarixda sinalgan, backtest bilan bir xil): faqat M1 tasdigʻi bor va «yangi» (impulsdan ≤30 daqiqa) setap; sessiya cheklovi yoʻq — kill zone natijani yaxshilamagan
    // Oxirgi M1 sham 5 daqiqadan eski boʻlsa (kunlik tanaffus, hafta ochilishi, uzilish) yangi setap yozilmaydi.
    const fresh = now / 1000 - endT <= STALE.m1;
    // Tasdiq shami yopilgandan keyin narx 0.25R dan koʻp uzoqlashib ketgan boʻlsa — quvilmaydi
    const ran = r && r.state === 'go' && r.sl != null && Math.abs(px - r.price) > .25 * Math.abs(r.price - r.sl);
    if (r && !ran && isTr(sym) && r.dir !== 'none' && r.e != null && (r.state === 'go' || r.state === 'pending') && r.fib && r.choch && fresh && !LAB.scalpOff(new Date(now), cr)) {
      const mkt = r.state === 'go', e = mkt ? px : r.e, lm = LAB.limOf(sym, 'scalp'), sgn = r.dir === 'buy' ? 1 : -1;
      if (mkt && lm && lm.slMax > 0 && Math.abs(px - r.sl) > lm.slMax) r.sl = px - sgn * lm.slMax;   // joriy narxda kirilganda ham SL chegaradan (oltin: 60 pips) oshmasin
      if ((e - r.sl) * (r.dir === 'buy' ? 1 : -1) > 0 && !(await wideSpread(sym))) {
        const rec = LAB.mkRec({ src: 'scalp', key: r.dir + '|' + r.fib.t0 + '|' + r.choch.t2, sym, tds, dir: r.dir, e, market: mkt, sl: r.sl, t1: r.t1, t2: r.t2, t3: r.t3, sc: r.score, t: now, model: r.model, dp: INS(sym).dp, kz: se.kz, sp: INS(sym).sp || 0 });
        await create(rec, { ind: IND.features(C1, m15, null, r.dir), ck: Object.fromEntries(Object.entries(r.checks || {}).map(([k, v]) => [k, !!(v && v.ok)])), why: whyOf(r.checks, lvFresh(sym), r.dir, e, r.t1, 0.25), ses: se.label, state: r.state, news: nzS }, true);
      }
    }
    await advanceAll(sym, 'scalp', M1, { tf: 60, sb: SCALP.agg(M1, 5), stf: 'M5', now });
  }
  const openSyms = async src => (await db.q("SELECT DISTINCT sym FROM signals WHERE st<>'closed' AND src=$1", [src])).rows.map(r => r.sym);
  async function trackOnly(sym, src) {   // kuzatuvdagi boʻlmagan juftlik: faqat ochiq signallar natijasini kuzatish
    const tds = LAB.TD[sym]; if (!tds) return; const now = Date.now(), cr = cry(sym);
    if (LAB.sessAt(new Date(now), cr, sym).closed) return;
    if (src === 'intra') { const M = await load(tds, '15min', 500, cr); if (M.length) await advanceAll(sym, 'intra', M, { tf: 900, sb: M, stf: 'M15', now }); }
    else { const M1 = await load(tds, '1min', 600, cr); if (M1.length) await advanceAll(sym, 'scalp', M1, { tf: 60, sb: SCALP.agg(M1, 5), stf: 'M5', now }); }
  }
  async function tick() {
    if (st.busy) return; st.busy = true; st.ticks++;
    try {
      // Sham yopilgach tez: OANDA yopilgan shamni darhol beradi (8 s), Twelve Data ga 25 s kerak
      const now = Date.now(), se = LAB.sessAt(new Date(now)), b15 = Math.floor((now / 1000 - 25) / 900), lag = s => (mk.free && mk.free(LAB.TD[s]) ? 8 : 25), bq = s => Math.floor((now / 1000 - lag(s)) / 900);
      if (!se.closed) {
        for (const sym of watch) if (st.b15[sym] !== bq(sym)) { st.b15[sym] = bq(sym); try { await intraday(sym); clrErr('i:' + sym); } catch (e) { log('intraday ' + sym + ': ' + setErr('i:' + sym, e)); } }
      }
      if (!se.closed) for (const sym of watch) { try { await lockWatch(sym); clrErr('l:' + sym); } catch (e) { log('qulf ' + sym + ': ' + setErr('l:' + sym, e)); } }   // v56: foydani qulflash — har aylanishda
      for (const sym of watch) {   // oltin signali — har M5 sham yopilganda
        const b5 = Math.floor((now / 1000 - lag(sym)) / 300); if (!isTr(sym) || st.b5[sym] === b5 || LAB.sessAt(new Date(now), cry(sym), sym).closed) continue;
        st.b5[sym] = b5; try { await trendRun(sym); clrErr('t:' + sym); } catch (e) { log('trend ' + sym + ': ' + setErr('t:' + sym, e)); }
      }
      if (!se.closed) for (const sym of watch) { try { await levelWatch(sym); clrErr('v:' + sym); } catch (e) { log('daraja ' + sym + ': ' + setErr('v:' + sym, e)); } }   // v59: $100 darajalar — har aylanishda
      if (st.b15x !== b15) { st.b15x = b15; for (const s of await openSyms('intra')) if (!watch.includes(s) && LAB.TD[s]) { try { await trackOnly(s, 'intra'); } catch (e) { log('track ' + s + ': ' + ((e && e.message) || e)); } } }
      // Har daqiqa, bozor ochiq HAR QANDAY vaqtda: ochiq savdolar M1 shamlar bilan. Skalp signallari v56 da oʻchirildi (haqiqiy OANDA narxlarida 497 savdo: −0.06R, ustunlik yoʻq); SCALP_RESEARCH=1 — faqat tadqiqot uchun (eski SCALP oʻzgaruvchisi eʼtiborga olinmaydi).
      const g0 = watch[0], b1 = Math.floor((now / 1000 - (g0 && lag(g0) === 8 ? 6 : 15)) / 60), fr = s => !!(mk.free && mk.free(LAB.TD[s]));
      if (st.b1 !== b1) {
        st.b1 = b1; const ss = scalp ? [...new Set([g0, ...watch.filter(fr)])].filter(s => s && !LAB.sessAt(new Date(now), cry(s), s).closed && (fr(s) || se.kz)) : [];
        let ok = 0; for (const g of ss) { try { await scalpRun(g); ok++; clrErr('s:' + g); } catch (e) { log('scalp ' + g + ': ' + setErr('s:' + g, e)); } }
        for (const s of watch) if (isTr(s) && fr(s) && !LAB.sessAt(new Date(now), cry(s), s).closed) { try { await trendWatch(s); clrErr('w:' + s); } catch (e) { log('trend kuzatuv ' + s + ': ' + setErr('w:' + s, e)); } }
        st.sc = { at: now, n: watch.length, ok: watch.length - [...errs.keys()].filter(k => /^[tw]:/.test(k)).length };   // «yurak urishi»: oxirgi daqiqalik aylanish (sayt koʻrsatadi)
        for (const s of await openSyms('scalp')) if (!ss.includes(s) && LAB.TD[s]) { try { await trackOnly(s, 'scalp'); } catch (e) { log('track scalp ' + s + ': ' + ((e && e.message) || e)); } }
      }
      const day = new Date(now).toISOString().slice(0, 10);   // kunlik xulosa: NY 17:05 dan keyin bir marta
      if (se.t >= 1025 && se.t < 1080 && se.wd !== 'Sat' && se.wd !== 'Sun' && st.digest !== day) { st.digest = day; try { await onDigest(); } catch (e) { log('digest: ' + e.message); } }
    } finally { st.busy = false; }
  }
  let timer = null;
  const start = () => { if (!timer) { timer = setInterval(() => tick().catch(e => log('tick: ' + e.message)), 3e3); setTimeout(() => tick().catch(() => {}), 3e3); } };
  const stop = () => { clearInterval(timer); timer = null; };
  // o: {per: kunlar (0 — hammasi), src: 'intra'|'scalp', sym, kd: 'lv' — joriy qoida (kuchli darajalar), 'old' — oʻchirilgan eski qoidalar} — roʻyxat va xulosa bir xil filtr bilan
  async function stats(o = {}) {
    let rows = (await db.q('SELECT id,src,sym,dir,sc,st,res,r,rec,feat,marks,created_at FROM signals WHERE sym = ANY($1) ORDER BY created_at DESC LIMIT 2000', [Object.keys(LAB.TD)])).rows;   // v56: faqat oltin — eski boshqa juftlik yozuvlari bazada qoladi, lekin koʻrsatilmaydi
    // v44: takror va mantiqsiz yozuvlar filtrdan OLDIN belgilanadi (takror hisobi butun tarixga tayanadi); xulosa va aniqlik faqat mustaqil signallardan
    const dp = LAB.dupMark(rows.map(x => x.rec));
    for (const x of rows) { x.dup = dp.has(x.rec); x.bad = LAB.badRec(x.rec); }
    const t0 = o.per > 0 ? Date.now() - o.per * 864e5 : 0, act = rows.filter(x => x.st !== 'closed' && !x.dup && !x.bad);   // act: hozir kutilayotgan/ochiq mustaqil setaplar (filtrsiz — skaner va kartalar uchun)
    const isLv = x => (x.rec || {}).kd === 'lv', nLv = rows.filter(x => isLv(x) && !x.dup && !x.bad).length, nOld = rows.filter(x => !isLv(x) && !x.dup && !x.bad).length;
    if (t0 || o.src || o.sym || o.kd) rows = rows.filter(x => (!t0 || +new Date(x.created_at) >= t0) && (!o.src || x.src === o.src) && (!o.sym || x.sym === o.sym) && (!o.kd || isLv(x) === (o.kd === 'lv')));
    const S = LAB.summary(rows.filter(x => !x.dup && !x.bad).map(x => x.rec)), S0 = LAB.summary(rows.filter(x => !x.bad).map(x => x.rec));
    return { rows, act, nLv, nOld, sum: { all: S.all, raw: S0.all, dup: rows.filter(x => x.dup && !x.bad).length, bad: rows.filter(x => x.bad).length, dd: S.dd, byB: S.byB, byS: S.byS, bySrc: S.bySrc, byG: S.byG, curve: S.curve.slice(-300) } };
  }
  function setWatch(a) { watch.splice(0, watch.length, ...a); }
  const status = () => ({ provider: mk.provider ? mk.provider() : { name: 'Twelve Data' }, news: news ? { n: news.st.ev.length, err: news.st.err } : null, watch: watch.slice(), all: Object.keys(LAB.TD), free: mk.free ? Object.keys(LAB.TD).filter(k => mk.free(LAB.TD[k])) : [], scalp, sc: st.sc || null, last: st.last, err: errNow(), started: st.started, ticks: st.ticks, budget: mk.budget(), ses: LAB.sessAt(new Date(), false, 'XAUUSD'), plan: TREND.planOf(plan()), sig: Object.keys(LAB.TD).filter(isTr) });
  return { setWatch, start, stop, tick, intraday, trendRun, trendWatch, lockWatch, levelWatch, keyView, zoneOf, scalpRun, stats, status, whyOf, lvBuild, backfillWhy, LAB, SMC, SCALP, LV, TREND, FC, ZONE, st };
}
module.exports = { make, loadLibs };
