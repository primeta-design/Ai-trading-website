'use strict';
// Strategiyalar laboratoriyasi (server). Har bir instrument uchun uzun tarix olinadi (OANDA: 40 000 tagacha sham, Bitstamp ham)
// va roʻyxatdagi barcha strategiyalar ikki rejimda alohida sinaladi: day trade (M15) va skalping (M5).
// Natija bazada saqlanadi, har kuni yangilanadi va oldingisi bilan solishtiriladi: qaysi strategiya yaxshilandi, qaysi biri yomonlashdi (KV stratlog:…). Hisob alohida oqimda (worker thread) — sayt va robot sekinlashmaydi.
// Robot setap topganda: shu yoʻnalishdagi «isbotlangan» strategiyalar ballga qoʻshiladi (bogʻliq guruhdan bittasi, ±10 gacha).
const path = require('path'), { Worker } = require('worker_threads'), STRAT = require('./strat');
const MODES = { d: { iv: '15min', sec: 900, n: 40000, nTD: 5000, live: 500, k: 3 }, s: { iv: '5min', sec: 300, n: 40000, nTD: 5000, live: 500, k: 4 } };
const FRESH = 22 * 36e5, REPV = 4;   // REPV: hisobot formati (2 = jamlanma egri chiziq va oxirgi savdolar bor; 3 = v51, vaqt chegarasi 4 / 1 soat; 4 = v75, oxirgi 30 kun natijasi); eskisi bir marta qayta hisoblanadi
const RANK = { proven: 3, maybe: 2, none: 1, few: 1, bad: 0 }, WEEK = 7 * 86400;
/* Ikki hisobot farqi: holati (isbotlangan > istiqbolli > ustunligi yoʻq > zararli) oʻzgargan strategiyalar — [{id, a: oldingi, b: yangi, x: oldingi oʻrtacha R, y: yangisi}], kattaroq oʻzgarish oldinda */
function diff(o, r) {
  const O = new Map(((o && o.rows) || []).map(q => [q.id, q])), L = [];
  for (const q of (r && r.rows) || []) { const p = O.get(q.id); if (p && RANK[p.st] != null && RANK[q.st] != null && RANK[p.st] !== RANK[q.st]) L.push({ id: q.id, a: p.st, b: q.st, x: p.avg, y: q.avg }); }
  return L.sort((a, b) => Math.abs(RANK[b.b] - RANK[b.a]) - Math.abs(RANK[a.b] - RANK[a.a]) || Math.max(RANK[b.a], RANK[b.b]) - Math.max(RANK[a.a], RANK[a.b]) || Math.abs(b.y - b.x) - Math.abs(a.y - a.x));
}

function make({ db, mk, oanda = null, crypto = null, LAB, log = console.log, list = () => Object.keys(LAB.TD) }) {
  const st = { busy: false, cur: null, err: '', at: 0, queue: [], runs: 0 }, mem = new Map(), liveC = new Map(), want = new Set(), vtry = new Map();   // vtry: eski formatdagi hisobotni qayta hisoblash urinishi (xato boʻlsa 20 daqiqadan keyin, keyingi qadamda qayta urinadi)
  const K = (sym, mode) => 'strat:' + sym + ':' + mode, cry = sym => !!(LAB.INS[sym] && LAB.INS[sym].c);
  const memAt = new Map();   // hisobot yoʻq boʻlsa ham bazani daqiqada bir tekshiradi (boshqa nusxa yozgan boʻlishi mumkin)
  async function get(sym, mode) { const k = sym + '|' + mode; if (mem.has(k) && (mem.get(k) || Date.now() - (memAt.get(k) || 0) < 60e3)) return mem.get(k); let v = null; try { v = await db.kvGet(K(sym, mode)); } catch (e) {} mem.set(k, v); memAt.set(k, Date.now()); return v; }
  const closed = (B, sec) => { const now = Date.now() / 1000; return B.filter(b => b.t + sec <= now); };
  const HC = new Map();   // oxirgi 4 ta tarix (juftlik instrumenti uchun qayta yuklamaslik), 30 daqiqa
  async function history(sym, mode) {
    const hk = sym + '|' + mode, h = HC.get(hk); if (h && Date.now() - h.at < 30 * 60e3) { HC.delete(hk); HC.set(hk, h); return h.v; }
    const v = await history0(sym, mode); HC.set(hk, { at: Date.now(), v }); while (HC.size > 4) HC.delete(HC.keys().next().value); return v;
  }
  async function history0(sym, mode) {
    const M = MODES[mode], tds = LAB.TD[sym]; let ent, src;
    if (oanda && oanda.supports(tds, M.iv)) { ent = await oanda.history(tds, M.iv, M.n); src = 'OANDA'; }
    else if (crypto && crypto.supports(tds, M.iv)) { ent = await crypto.candles(tds, M.iv, M.n, { cap: M.n, closed: true }); src = 'Bitstamp'; }
    else { if (!mk.free(tds) && mk.budget().left < 300) throw new Error('Twelve Data limiti kam — keyinroq'); ent = await mk.series(tds, M.iv, M.nTD, {}); src = (mk.provider().name === 'MT5' ? 'MT5' : 'Twelve Data'); }
    return { B: LAB.clean(closed(mk.bars(ent), M.sec), M.sec, tds, cry(sym)), src };
  }
  // ---- alohida oqim ----
  let W = null, wid = 0; const wq = new Map();
  function worker() {
    if (W) return W;
    W = new Worker(path.join(__dirname, 'strat', 'worker.js')); W.unref();
    W.on('message', m => { const p = wq.get(m.id); if (p) { wq.delete(m.id); if (m.ok) p.res(m.r); else p.rej(new Error(m.err)); } });
    W.on('error', e => { log('strategiyalar oqimi: ' + e.message); for (const p of wq.values()) p.rej(e); wq.clear(); W = null; });
    W.on('exit', () => { for (const p of wq.values()) p.rej(new Error('oqim toʻxtadi')); wq.clear(); W = null; });
    return W;
  }
  const evalW = (B, o) => new Promise((res, rej) => { let w; try { w = worker(); } catch (e) { try { return res(STRAT.evaluate(B, o)); } catch (x) { return rej(x); } } const id = ++wid; wq.set(id, { res, rej }); w.postMessage({ id, B, o }); });
  async function run(sym, mode) {
    const t0 = Date.now(); st.cur = sym + ' ' + mode;
    try {
      const { B, src } = await history(sym, mode); if (B.length < 1500) throw new Error('tarix yetarli emas (' + B.length + ' sham)');
      const pr = STRAT.PARTNER[sym]; let partner = null, inv = false;
      if (pr && LAB.TD[pr[0]] && mk.free(LAB.TD[pr[0]])) { try { partner = (await history(pr[0], mode)).B.map(b => ({ t: b.t, h: b.h, l: b.l })); inv = !!pr[1]; } catch (e) { partner = null; } }
      const o = { sym, mode, partner, inv }, rep = await evalW(B, o); Object.assign(rep, { at: Date.now(), src, took: Date.now() - t0 });
      try { await track(sym, mode, rep, B, o); } catch (e) { log('strategiyalar farqi: ' + ((e && e.message) || e)); }
      await db.kvSet(K(sym, mode), rep); mem.set(sym + '|' + mode, rep); liveC.delete(sym + '|' + mode);
      const c = s => rep.rows.filter(r => r.st === s).length;
      log(`strategiyalar: ${sym} ${mode === 's' ? 'skalp M5' : 'day M15'} — ${rep.bars} sham (${src}), isbotlangan ${c('proven')}, istiqbolli ${c('maybe')}, ${Math.round(rep.took / 1000)} s`);
      st.runs++; return rep;
    } finally { st.cur = null; }
  }
  // ---- nima oʻzgardi ----
  const LK = (sym, mode) => 'stratlog:' + sym + ':' + mode, lm = new Map();
  /* {at: oxirgi solishtirish, from: nimaga nisbatan, n: nechta oʻzgarish, L: [{at, from, c: diff()}] — faqat oʻzgarish boʻlganlari, yangisi oldinda} */
  async function changes(sym, mode) { const k = LK(sym, mode); if (!lm.has(k)) { let v = null; try { v = await db.kvGet(k); } catch (e) { return null; } lm.set(k, v); } return lm.get(k); }
  /* Yangi hisobot oldingisi bilan; birinchi marta — xuddi shu tarixning bir hafta oldingi holati bilan solishtiriladi */
  async function track(sym, mode, rep, B, o) {
    const J = await changes(sym, mode); let old = null, from = 0;
    if (J) { old = await get(sym, mode); from = (old && old.at) || J.at; if (!old || !old.rows || !old.rows.length) return; }
    else { const t = B[B.length - 1].t - WEEK, A = B.filter(b => b.t <= t); if (A.length < 1500) return; old = await evalW(A, o); from = t * 1e3; }
    const c = diff(old, rep), v = { at: rep.at, from, n: c.length, L: (c.length ? [{ at: rep.at, from, c }] : []).concat((J && J.L) || []).slice(0, 20) };
    await db.kvSet(LK(sym, mode), v); lm.set(LK(sym, mode), v); if (c.length) log(`strategiyalar farqi: ${sym} ${mode} — ${c.length} ta (${c.filter(x => RANK[x.b] > RANK[x.a]).length} yaxshilandi)`);
  }
  // Navbat: avval qoʻlda soʻralganlar, keyin eski formatdagi hisobotlar (roʻyxat tartibida — XAUUSD birinchi), keyin eng eski (22 soatdan eski) yoki hali yoʻq hisobotlar
  async function pending() {
    const out = []; for (const k of want) { const [sym, mode] = k.split('|'); out.push([sym, mode, -2e12]); }
    let i = 0;
    for (const sym of list()) {
      i++; if (!LAB.TD[sym]) continue;
      for (const mode of ['d', 's']) {
        const k = sym + '|' + mode; if (want.has(k)) continue; const r = await get(sym, mode);
        if (!r || Date.now() - r.at > FRESH) out.push([sym, mode, r ? r.at : 0]);
        else if (r.rows && r.rows.length && (r.v || 1) < REPV && Date.now() - (vtry.get(k) || 0) > 20 * 60e3) out.push([sym, mode, -1e12 + i]);
      }
    }
    return out.sort((a, b) => a[2] - b[2]);
  }
  async function step() {
    if (st.busy) return; st.busy = true; const tried = new Set();
    try {
      for (let guard = 0; guard < 40; guard++) {
        const q = (await pending()).filter(x => !tried.has(x[0] + '|' + x[1])); st.queue = q.map(x => x[0] + ' ' + x[1]); if (!q.length) break;
        const [sym, mode] = q[0]; want.delete(sym + '|' + mode); tried.add(sym + '|' + mode); vtry.set(sym + '|' + mode, Date.now());
        try { await run(sym, mode); st.err = ''; } catch (e) { st.err = sym + ' ' + mode + ': ' + ((e && e.message) || e); log('strategiyalar: ' + st.err); const k = sym + '|' + mode, r = mem.get(k);
          if (!r) mem.set(k, { at: Date.now() - FRESH + 3 * 36e5, err: st.err, rows: [] }); }   // xato boʻlsa 3 soatdan keyin qayta urinadi
        await new Promise(r => setTimeout(r, 1500));
      }
      st.queue = [];
    } finally { st.busy = false; st.at = Date.now(); }
  }
  function queue(sym, mode) { want.add(sym + '|' + mode); setTimeout(() => step().catch(e => log('strategiyalar: ' + e.message)), 50); }
  let timer = null;
  function start(delay = 90e3) { if (timer) return; setTimeout(() => step().catch(() => {}), delay).unref(); timer = setInterval(() => step().catch(() => {}), 30 * 60e3); timer.unref(); }
  // ---- hozirgi signallar (oxirgi k yopilgan sham) ----
  function partnerLive(sym, mode) { const pr = STRAT.PARTNER[sym]; if (!pr || !LAB.TD[pr[0]]) return null; const e = mk.cache.get(LAB.TD[pr[0]] + '|' + MODES[mode].iv); return e ? mk.bars(e).map(b => ({ t: b.t, h: b.h, l: b.l })) : null; }
  async function recent(sym, mode) {
    const M = MODES[mode], tds = LAB.TD[sym]; if (!tds) return null; if (mode === 's' && !mk.free(tds)) return null;   // Twelve Data hisobini yemaslik uchun
    const ent = await mk.series(tds, M.iv, M.live, {}); return LAB.clean(closed(mk.bars(ent), M.sec), M.sec, tds, cry(sym));
  }
  async function now(sym, mode) {
    const k = sym + '|' + mode, c = liveC.get(k); if (c && Date.now() - c.at < 60e3) return c.v;
    let v = null; try { const B = await recent(sym, mode); if (B && B.length > 120) { const pr = STRAT.PARTNER[sym]; v = STRAT.live(B, { sym, mode, partner: partnerLive(sym, mode), inv: !!(pr && pr[1]) }, MODES[mode].k); } } catch (e) { v = null; }
    liveC.set(k, { at: Date.now(), v }); return v;
  }
  // Robot setapi uchun: B — oʻsha rejimdagi soʻnggi yopilgan shamlar
  async function bonusFor(sym, mode, B, dir) {
    const rep = await get(sym, mode); if (!rep || !Array.isArray(rep.rows) || !rep.rows.length || !B || B.length < 120) return null;
    const st2 = new Map(rep.rows.map(r => [r.id, r.st])), ids = rep.rows.filter(r => r.st === 'proven' || r.st === 'maybe').map(r => r.id); if (!ids.length) return { b: 0, a: [], o: [], m: [] };
    const pr = STRAT.PARTNER[sym], sigs = STRAT.live(B, { sym, mode, ids, partner: partnerLive(sym, mode), inv: !!(pr && pr[1]) }, MODES[mode].k), d = dir === 'buy' ? 1 : -1, r = STRAT.bonus(rep, sigs, dir);
    r.m = sigs.filter(s => st2.get(s.id) === 'maybe' && s.d === d).map(s => s.id); return r;
  }
  // Saytdagi setap kartasi uchun: oxirgi yopilgan shamlar keshdan (Twelve Data hisobini yemaydi), natija 60 s saqlanadi
  const bnC = new Map();
  async function bonusNow(sym, mode, dir) {
    const k = sym + '|' + mode + '|' + dir, c = bnC.get(k); if (c && Date.now() - c.at < 60e3) return c.v;
    let v = null; try { v = await bonusFor(sym, mode, await recent(sym, mode), dir); } catch (e) { v = null; }
    if (v) v.names = Object.fromEntries([...v.a, ...v.o, ...(v.m || [])].map(id => [id, name(id)]));
    bnC.set(k, { at: Date.now(), v }); if (bnC.size > 200) bnC.clear(); return v;
  }
  async function summary() { const out = []; for (const sym of Object.keys(LAB.TD)) for (const mode of ['d', 's']) { const r = await get(sym, mode); if (r && r.rows) out.push({ sym, mode, at: r.at, bars: r.bars, proven: r.rows.filter(x => x.st === 'proven').length, maybe: r.rows.filter(x => x.st === 'maybe').length, err: r.err || '' }); } return out; }
  const status = () => ({ busy: st.busy, cur: st.cur, err: st.err, queue: st.queue.slice(0, 30), at: st.at, runs: st.runs });
  const name = id => (STRAT.CAT[id] || {}).name || id;
  return { get, run, step, start, queue, now, changes, bonusFor, bonusNow, summary, status, name, MODES, pending };
}
module.exports = { make, MODES, diff, RANK, FRESH };
