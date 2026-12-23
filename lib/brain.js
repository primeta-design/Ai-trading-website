'use strict';
// 24/7 robot: saytdagi bilan bir xil dvigatel (assets/engine.js, scalp.js, lab.js) serverda ishlaydi.
// Har signal bazaga yoziladi, natijasi (TP/SL/BE/kirilmadi) avtomatik kuzatiladi, Telegramga yuboriladi.
const fs = require('fs'), path = require('path'), vm = require('vm'), IND = require('./ind');
function loadLibs() {
  const ctx = { Intl, Math, Date, JSON, console, Number, String, Array, Object, Set, Map, Float64Array };
  ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  for (const f of ['engine.js', 'levels.js', 'scalp.js', 'trend.js', 'lab.js', 'forecast.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'assets', f), 'utf8'), ctx, { filename: f });
  return ctx;
}
const SEC = { '1min': 60, '5min': 300, '15min': 900, '1h': 3600, '4h': 14400, '1day': 86400 };
const STALE = { m1: 300, m5: 900, m15: 2400, spx: 3 };   // m1/m5/m15 — soniya: oxirgi yopilgan sham shundan eski boʻlsa (tanaffus, uzilish) yangi setap yozilmaydi; spx — spred odatiydan necha barobar kengaysa skalp yozilmaydi

function make({ db, mk, news = null, strats = null, log = console.log, watch = ['XAUUSD'], scalp = true, entry = () => 'auto', test = () => false, onNew = async () => {}, onResult = async () => {}, onFill = async () => {}, onDigest = async () => {} }) {
  const G = loadLibs(), { SMC, SCALP, LAB, LV, TREND, FC } = G;
  const isTr = s => !!(TREND && TREND.LIM[s]);   // v51: Day trade shu instrumentda «trend» dvigateli bilan (oltin): D1/H4/H1 hamfikr + M5 tasdiq, 4 soatgacha
  const st = { b15: {}, b5: {}, b1: -1, busy: false, last: {}, map: {}, err: '', started: Date.now(), ticks: 0, digest: '' }, seen = new Set();   // seen: allaqachon yozilgan setaplar (har 15 daqiqada qayta topiladi)
  // Xatolar har juftlik/aylanish boʻyicha alohida (i:XAUUSD, s:XAUUSD): keyingi juftlikning muvaffaqiyati oldingisining xatosini yashirmasin,
  // oʻzining keyingi muvaffaqiyatida esa oʻchadi; 30 daqiqadan keyin hech qanday holatda koʻrinmaydi (eskirgan «HTTP 520» sahifada qolib ketmasin).
  const errs = new Map(), setErr = (k, e) => { const m = (e && e.message) || String(e); errs.set(k, { m, at: Date.now() }); st.err = m; return m; }, clrErr = k => { errs.delete(k); };
  const errNow = () => { const t = Date.now(); for (const [k, v] of errs) if (t - v.at >= 30 * 60e3) errs.delete(k); const f = errs.values().next().value; return f ? f.m : ''; };
  const INS = s => LAB.INS[s] || { dp: 2, rn: 1 }, fmtOf = s => { const dp = INS(s).dp; return v => (+v).toFixed(dp); };
  async function load(tds, iv, n, cr) { const e = await mk.series(tds, iv, n, { prio: true }); return LAB.fin(LAB.clean(mk.bars(e), SEC[iv], tds, cr), SEC[iv], e.at); }   // v52: olingan paytda tugallanmagan sham yopilgan deb hisoblanmaydi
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
      const r = row.rec, was = r.st, from = r.lt ? r.lt * 1000 : r.created; let ch = false;
      if (bars.length && bars[0].t * 1000 > from) { r.st = 'closed'; r.res = 'nodata'; r.R = null; r.xt = opt.now; ch = true; }
      else ch = LAB.advance(r, bars.slice(-400), opt);
      if (!ch) continue;
      await db.q(`UPDATE signals SET rec=$2, st=$3, res=$4, r=$5, closed_at=CASE WHEN $3='closed' THEN now() ELSE closed_at END WHERE id=$1`, [row.id, JSON.stringify(r), r.st, r.res || null, r.R == null ? null : r.R]);
      if (r.st === 'closed' && was !== 'closed') { try { await onResult({ id: row.id, rec: r, msgs: row.msgs, feat: row.feat, marks: row.marks, was }); } catch (e) { log('onResult: ' + e.message); } }
      else if (was === 'pending' && r.st === 'open') { try { await onFill({ id: row.id, rec: r, msgs: row.msgs, feat: row.feat, marks: row.marks }); } catch (e) { log('onFill: ' + e.message); } }
    }
  }
  // Dollar kuchi (oltin/kumush uchun): EUR/USD H1 trendi — EUR oʻsayotgan boʻlsa dollar zaif, oltin BUY ga mos. Hozircha faqat yoziladi va tekshiriladi.
  async function usdOf(sym, dir) {
    if (!/^XA[UG]/.test(sym)) return null;
    try { const p = mk.provider(); if (p.name !== 'OANDA' && p.name !== 'MT5' && mk.budget().left < 200) return null;
      const B = mk.bars(await mk.series('EUR/USD', '1h', 300, { prio: true })); if (B.length < 60) return null;
      const x = SMC.xOf(B, B), up = x.e20 > x.e50; return { eur: up ? 'up' : 'down', ok: dir === 'buy' ? up : !up };
    } catch (e) { return null; }
  }
  async function intraday(sym) {
    const tds = LAB.TD[sym]; if (!tds) return;
    const cr = cry(sym), M0 = await load(tds, '15min', 500, cr), M = shutB(M0, 900, Date.now() / 1000); if (M.length < 120) return;
    const H1 = withForming(await load(tds, '1h', 400, cr), M, 3600, 60), H4 = withForming(await load(tds, '4h', 260, cr), M, 14400, 240);
    const now = Date.now(), se = LAB.sessAt(new Date(now), cr, sym), lb = M0[M0.length - 1];
    st.last[sym] = { price: lb.c, t: lb.t, at: now };
    let A = null; try { A = LAB.guard(SMC.build(M, H1, H4, fmtOf(sym)), M); } catch (e) { A = null; }
    st.last[sym].dir = A ? A.dir : 'none';
    const lvm = lvBuild(sym, M, H1, H4);
    // Eskirgan maʼlumotda (hafta oxiri, kunlik tanaffus, uzilish) yangi setap yozilmaydi: narx bozor ochilganda sakrashi mumkin. Ochiq signallar baribir kuzatiladi.
    const fresh = now / 1000 - (M[M.length - 1].t + 900) <= STALE.m15;
    // v51: oltinda Day signalini trendRun beradi (SL 30–150 pips, 4 soatgacha); M15 OB setapi (SL oʻrtacha 240 pips, kunlab) endi yozilmaydi — faqat daraja xaritasi va eski ochiq savdolar kuzatiladi
    if (!isTr(sym) && test() && A && A.dir !== 'none' && A.st != null && (A.state === 'wait' || A.state === 'in') && !se.closed && fresh) {
      const nz = news ? news.risk(sym, now) : null, R = LAB.scoreCore(A, { kz: se, gate: nz }), sc0 = R ? R.sc : null, en = LAB.entry(A, entry() === 'zone' ? null : sc0, lb.c), e = en.e;   // kirish usuli: bal ≥75 — darhol (tasdiqlangan v2), 'zone' rejimida — faqat zonadan
      if ((e - A.sl) * (A.dir === 'buy' ? 1 : -1) > 0) {
        const sb = await stratBonus(sym, 'd', M, A.dir), sc = sc0 == null ? null : Math.max(0, Math.min(nz ? 50 : 100, sc0 + (sb ? sb.b : 0)));   // tarixda isbotlangan strategiyalar: ±10 gacha
        const rec = LAB.mkRec({ src: 'intra', key: A.dir + '|' + A.st, sym, tds, dir: A.dir, e, market: en.market, sl: en.sl, t1: en.t1, t2: en.t2, sc, t: now, model: A.model, dp: INS(sym).dp, kz: se.kz });
        const feat = { em: en.mode, ind: IND.features(M, H1, H4, A.dir), ck: R ? Object.fromEntries(Object.entries(R.c).map(([k, v]) => [k, !!v.ok])) : {}, why: R ? whyOf(R.c, lvm, A.dir, e, en.t1) : null, ses: se.label, el: A.el, eh: A.eh, g: A.g || null, state: A.state, news: nz, usd: await usdOf(sym, A.dir), st: sb ? Object.assign({ sc0 }, sb) : null };
        await create(rec, feat);
      }
    }
    await advanceAll(sym, 'intra', M0, { tf: 900, sb: M0, stf: 'M15', now, only: r => r.eng !== 'trend' });
  }
  /* v51 — Day trade (oltin): M5 shami yopilgach D1/H4/H1 hamfikrligi va M5 tasdigʻi tekshiriladi (assets/trend.js — sayt va tarixiy sinov bilan bir xil kod).
     Bir vaqtda bitta savdo, oxirgi signaldan keyin 30 daqiqa tanaffus. Yozuv 4 soatdan keyin bozor narxida yopiladi (rec.om). */
  const only5 = r => r.eng === 'trend';
  async function trendRun(sym) {
    const tds = LAB.TD[sym]; if (!tds) return;
    const cr = cry(sym), free = !!(mk.free && mk.free(tds)); if (!free && mk.budget && mk.budget().left < 150) return;
    const M5 = await load(tds, '5min', 500, cr); if (M5.length < 120) return;
    const M = await load(tds, '15min', 500, cr), H1 = await load(tds, '1h', 400, cr), H4 = await load(tds, '4h', 260, cr), D1 = await load(tds, '1day', 320, cr);
    const now = Date.now(), se = LAB.sessAt(new Date(now), cr, sym), lb = M5[M5.length - 1];
    const T = TREND.build({ M5, M15: M, H1, H4, D1 }, { now: Math.floor(now / 1000), sym, fmt: fmtOf(sym), spread: INS(sym).sp || 0, off: LAB.dayOff(new Date(now), sym) });
    st.last[sym] = Object.assign(st.last[sym] || {}, { price: lb.c, t: lb.t, at: now, dir: T.dir, tr: { state: T.state, d: T.d, td: T.td } });
    if (T.state === 'go' && !se.closed && now / 1000 - (lb.t + 300) <= STALE.m5) {
      const busy = (await db.q("SELECT 1 FROM signals WHERE sym=$1 AND src='intra' AND rec->>'eng'='trend' AND (st<>'closed' OR (rec->>'created')::numeric > $2) LIMIT 1", [sym, now - TREND.K.cool * 60e3])).rows.length > 0;
      if (!busy && !(await wideSpread(sym))) {
        const nz = news ? news.risk(sym, now) : null, R = TREND.score(T, { kz: se, gate: nz });
        const rec = LAB.mkRec({ src: 'intra', eng: 'trend', key: T.dir + '|' + T.st, sym, tds, dir: T.dir, e: T.e, market: true, sl: T.sl, t1: T.t1, t2: T.t2, t3: T.t3, sc: R.sc, t: now, model: T.model, dp: INS(sym).dp, kz: se.kz, om: TREND.K.om, f1: TREND.K.f1, f2: TREND.K.f2 });
        await create(rec, { em: 'trend', ind: IND.features(M, H1, H4, T.dir), ck: Object.fromEntries(Object.entries(R.c).map(([k, v]) => [k, !!v.ok])), why: whyOf(R.c, lvFresh(sym), T.dir, T.e, T.t1), ses: se.label, el: null, eh: null, state: T.k, news: nz, usd: await usdOf(sym, T.dir) });
      }
    }
    if (!free) await advanceAll(sym, 'intra', M5, { tf: 300, sb: M, stf: 'M15', now, only: only5 });   // bepul manbada — har daqiqada M1 bilan (trendWatch)
  }
  /* Ochiq trend savdolarini har daqiqada M1 shamlar bilan kuzatish (TP/SL va 4 soatlik chegara aniq vaqtida) */
  async function trendWatch(sym) {
    const tds = LAB.TD[sym]; if (!tds) return;
    if (!(await db.q("SELECT 1 FROM signals WHERE sym=$1 AND src='intra' AND st<>'closed' AND rec->>'eng'='trend' LIMIT 1", [sym])).rows.length) return;
    const cr = cry(sym), M1 = await load(tds, '1min', 600, cr); if (M1.length < 5) return;
    await advanceAll(sym, 'intra', M1, { tf: 60, sb: await load(tds, '15min', 500, cr), stf: 'M15', now: Date.now(), only: only5 });
  }
  async function stratBonus(sym, mode, B, dir) { if (!strats) return null; try { return await strats.bonusFor(sym, mode, B, dir); } catch (e) { log('strategiya bonusi: ' + e.message); return null; } }
  // Spred kengayganda (hafta ochilishi, kunlik tanaffus 17:00–18:00 NY, yangilik) yangi skalp yozilmaydi: sinov instrumentning odatiy spredi bilan oʻtkazilgan.
  // Joriy narx (bid/ask) olinmasa yoki spred yoʻq boʻlsa — toʻsmaydi.
  async function wideSpread(sym) {
    const sp = INS(sym).sp || 0; if (!(sp > 0) || !mk.tick) return false;
    try { const t = await mk.tick(sym); return !!(t && t.b > 0 && t.a >= t.b && t.a - t.b > STALE.spx * sp); } catch (e) { return false; }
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
    if (r && !ran && (isTr(sym) || test()) && r.dir !== 'none' && r.e != null && (r.state === 'go' || r.state === 'pending') && r.fib && r.choch && fresh && !LAB.scalpOff(new Date(now), cr)) {
      const mkt = r.state === 'go', e = mkt ? px : r.e, lm = LAB.limOf(sym, 'scalp'), sgn = r.dir === 'buy' ? 1 : -1;
      if (mkt && lm && lm.slMax > 0 && Math.abs(px - r.sl) > lm.slMax) r.sl = px - sgn * lm.slMax;   // joriy narxda kirilganda ham SL chegaradan (oltin: 60 pips) oshmasin
      let sb = null;
      if (strats && r.score != null) { try { const M5 = mk.free(tds) ? await load(tds, '5min', 500, cr) : SCALP.agg(M1, 5); sb = await stratBonus(sym, 's', M5, r.dir); } catch (x) { sb = null; } }
      const sc0 = r.score; if (sb && sc0 != null) r.score = Math.max(0, Math.min(nzS ? 50 : 100, sc0 + sb.b));
      if ((e - r.sl) * (r.dir === 'buy' ? 1 : -1) > 0 && !(await wideSpread(sym))) {
        const rec = LAB.mkRec({ src: 'scalp', key: r.dir + '|' + r.fib.t0 + '|' + r.choch.t2, sym, tds, dir: r.dir, e, market: mkt, sl: r.sl, t1: r.t1, t2: r.t2, t3: r.t3, sc: r.score, t: now, model: r.model, dp: INS(sym).dp, kz: se.kz, sp: INS(sym).sp || 0 });
        await create(rec, { ind: IND.features(C1, m15, null, r.dir), ck: Object.fromEntries(Object.entries(r.checks || {}).map(([k, v]) => [k, !!(v && v.ok)])), why: whyOf(r.checks, lvFresh(sym), r.dir, e, r.t1, 0.25), ses: se.label, state: r.state, news: nzS, st: sb ? Object.assign({ sc0 }, sb) : null }, true);
      }
    }
    await advanceAll(sym, 'scalp', M1, { tf: 60, sb: SCALP.agg(M1, 5), stf: 'M5', now });
  }
  // Saytda (brauzerda) koʻringan HAR QANDAY setap ham shu yerga yoziladi — server kuzatmaydigan juftlik boʻlsa ham.
  // Kalit (src|sym|key) server topgani bilan bir xil, shuning uchun ikki marta yozilmaydi.
  async function report(o, uid) {
    const sym = String(o.sym || '').toUpperCase(), tds = LAB.TD[sym]; if (!tds) return { ok: false, err: 'sym' };
    const src = o.src === 'scalp' ? 'scalp' : 'intra', dir = o.dir === 'buy' || o.dir === 'sell' ? o.dir : null, key = String(o.key || '').slice(0, 80);
    const n = v => v == null || v === '' ? null : Number.isFinite(+v) ? +v : NaN, e = n(o.e), sl = n(o.sl), t1 = n(o.t1), t2 = n(o.t2), t3 = n(o.t3), sc = n(o.sc);
    if (!dir || !key || ![e, sl, t1].every(x => Number.isFinite(x) && x > 0)) return { ok: false, err: 'bad' };
    const sg = dir === 'buy' ? 1 : -1; if ((e - sl) * sg <= 0 || (t1 - e) * sg <= 0 || Math.abs(e - sl) / e > 0.2) return { ok: false, err: 'bad' };
    if (!isTr(sym) && !test()) return { ok: true, skip: 'test' };   // v52: ustunligi isbotlanmagan juftlik — savdo yozilmaydi
    if (src === 'intra' && isTr(sym)) return { ok: true, skip: 'trend' };   // v51: oltinda Day signalini faqat server (trendRun) yozadi
    const now = Date.now(), se = LAB.sessAt(new Date(now), cry(sym), sym); if (se.closed) return { ok: true, skip: 'closed' };
    const nzW = news ? news.risk(sym, now) : null;
    const ok2 = v => Number.isFinite(v) && v > 0 ? v : null;
    const rec = LAB.mkRec({ src, key, sym, tds, dir, e, market: !!o.market, sl, t1, t2: ok2(t2), t3: ok2(t3), sc: Number.isFinite(sc) ? sc : null, t: now, model: String(o.model || '').slice(0, 80), dp: INS(sym).dp, kz: se.kz });
    let ind = null;
    try { const g = iv => { const c = mk.cache.get(tds + '|' + iv); return c ? LAB.clean(mk.bars(c), SEC[iv], tds, cry(sym)) : null; }, M = g(src === 'scalp' ? '1min' : '15min'); if (M && M.length > 60) ind = IND.features(M, g('1h'), g('4h'), dir); } catch (x) {}
    const id = await create(rec, { web: uid, ind, ses: se.label, el: ok2(n(o.el)), eh: ok2(n(o.eh)), state: String(o.state || ''), news: nzW }, src === 'scalp');
    return { ok: true, id };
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
      // Sham yopilgach tez: OANDA/MT5/Bitstamp yopilgan shamni darhol beradi (8 s), Twelve Data ga 25 s kerak
      const now = Date.now(), se = LAB.sessAt(new Date(now)), b15 = Math.floor((now / 1000 - 25) / 900), lag = s => (mk.free && mk.free(LAB.TD[s]) ? 8 : 25), bq = s => Math.floor((now / 1000 - lag(s)) / 900);
      for (const sym of watch) if (cry(sym) && st.b15[sym] !== bq(sym)) { st.b15[sym] = bq(sym); try { await intraday(sym); clrErr('i:' + sym); } catch (e) { log('intraday ' + sym + ': ' + setErr('i:' + sym, e)); } }   // kripto dam olish kunlari ham
      if (!se.closed) {
        for (const sym of watch) if (!cry(sym) && st.b15[sym] !== bq(sym)) { st.b15[sym] = bq(sym); try { await intraday(sym); clrErr('i:' + sym); } catch (e) { log('intraday ' + sym + ': ' + setErr('i:' + sym, e)); } }
      }
      for (const sym of watch) {   // v51: Day trade (oltin) — har M5 sham yopilganda
        const b5 = Math.floor((now / 1000 - lag(sym)) / 300); if (!isTr(sym) || st.b5[sym] === b5 || LAB.sessAt(new Date(now), cry(sym), sym).closed) continue;
        st.b5[sym] = b5; try { await trendRun(sym); clrErr('t:' + sym); } catch (e) { log('trend ' + sym + ': ' + setErr('t:' + sym, e)); }
      }
      if (st.b15x !== b15) { st.b15x = b15; for (const s of await openSyms('intra')) if (!watch.includes(s)) { try { await trackOnly(s, 'intra'); } catch (e) { log('track ' + s + ': ' + ((e && e.message) || e)); } } }
      // Skalp: har daqiqa, bozor ochiq HAR QANDAY vaqtda — Osiyo, London, Nyu-York va oraliq soatlarda (kripto 24/7). Sessiya cheklovi yoʻq:
      // backtest ham shunday va kill zone natijani yaxshilamagan. Faqat Twelve Data limitiga bogʻliq (bepul manbasiz) birinchi juftlik eski tartibda — kill zone atrofida.
      const g0 = watch[0], b1 = Math.floor((now / 1000 - (g0 && lag(g0) === 8 ? 6 : 15)) / 60), fr = s => !!(mk.free && mk.free(LAB.TD[s]));
      if (st.b1 !== b1) {
        st.b1 = b1; const ss = scalp ? [...new Set([g0, ...watch.filter(fr)])].filter(s => s && !LAB.sessAt(new Date(now), cry(s), s).closed && (fr(s) || se.kz)) : [];
        let ok = 0; for (const g of ss) { try { await scalpRun(g); ok++; clrErr('s:' + g); } catch (e) { log('scalp ' + g + ': ' + setErr('s:' + g, e)); } }
        for (const s of watch) if (isTr(s) && fr(s) && !LAB.sessAt(new Date(now), cry(s), s).closed) { try { await trendWatch(s); clrErr('w:' + s); } catch (e) { log('trend kuzatuv ' + s + ': ' + setErr('w:' + s, e)); } }
        if (scalp) st.sc = { at: now, n: ss.length, ok };   // «yurak urishi»: oxirgi skalp aylanishi (sayt koʻrsatadi)
        for (const s of await openSyms('scalp')) if (!ss.includes(s)) { try { await trackOnly(s, 'scalp'); } catch (e) { log('track scalp ' + s + ': ' + ((e && e.message) || e)); } }
      }
      const day = new Date(now).toISOString().slice(0, 10);   // kunlik xulosa: NY 17:05 dan keyin bir marta
      if (se.t >= 1025 && se.t < 1080 && se.wd !== 'Sat' && se.wd !== 'Sun' && st.digest !== day) { st.digest = day; try { await onDigest(); } catch (e) { log('digest: ' + e.message); } }
    } finally { st.busy = false; }
  }
  let timer = null;
  const start = () => { if (!timer) { timer = setInterval(() => tick().catch(e => log('tick: ' + e.message)), 5e3); setTimeout(() => tick().catch(() => {}), 3e3); } };
  const stop = () => { clearInterval(timer); timer = null; };
  // o: {per: kunlar (0 — hammasi), src: 'intra'|'scalp', sym} — roʻyxat va xulosa bir xil filtr bilan
  async function stats(o = {}) {
    let rows = (await db.q('SELECT id,src,sym,dir,sc,st,res,r,rec,feat,marks,created_at FROM signals ORDER BY created_at DESC LIMIT 2000')).rows;
    // v44: takror va mantiqsiz yozuvlar filtrdan OLDIN belgilanadi (takror hisobi butun tarixga tayanadi); xulosa va aniqlik faqat mustaqil signallardan
    const dp = LAB.dupMark(rows.map(x => x.rec));
    for (const x of rows) { x.dup = dp.has(x.rec); x.bad = LAB.badRec(x.rec); }
    const t0 = o.per > 0 ? Date.now() - o.per * 864e5 : 0, act = rows.filter(x => x.st !== 'closed' && !x.dup && !x.bad);   // act: hozir kutilayotgan/ochiq mustaqil setaplar (filtrsiz — skaner va kartalar uchun)
    if (t0 || o.src || o.sym) rows = rows.filter(x => (!t0 || +new Date(x.created_at) >= t0) && (!o.src || x.src === o.src) && (!o.sym || x.sym === o.sym));
    const S = LAB.summary(rows.filter(x => !x.dup && !x.bad).map(x => x.rec)), S0 = LAB.summary(rows.filter(x => !x.bad).map(x => x.rec));
    return { rows, act, sum: { all: S.all, raw: S0.all, dup: rows.filter(x => x.dup && !x.bad).length, bad: rows.filter(x => x.bad).length, dd: S.dd, byB: S.byB, byS: S.byS, bySrc: S.bySrc, byG: S.byG, curve: S.curve.slice(-300) } };
  }
  function setWatch(a) { watch.splice(0, watch.length, ...a); }
  function setStrats(s) { strats = s; }
  const status = () => ({ provider: mk.provider ? mk.provider() : { name: 'Twelve Data' }, news: news ? { n: news.st.ev.length, err: news.st.err } : null, watch: watch.slice(), all: Object.keys(LAB.TD), free: mk.free ? Object.keys(LAB.TD).filter(k => mk.free(LAB.TD[k])) : [], scalp, sc: st.sc || null, last: st.last, err: errNow(), started: st.started, ticks: st.ticks, budget: mk.budget(), ses: LAB.sessAt(new Date(), false, 'XAUUSD'), entry: entry(), test: !!test(), sig: Object.keys(LAB.TD).filter(isTr) });
  return { report, setWatch, setStrats, start, stop, tick, intraday, trendRun, trendWatch, scalpRun, stats, status, whyOf, lvBuild, backfillWhy, LAB, SMC, SCALP, LV, TREND, FC, st };
}
module.exports = { make, loadLibs };
