'use strict';
// Narx prognozi (v52) — server qismi. Hisobning oʻzi assets/forecast.js da (sayt ham shuni ishlatadi).
// 1) Model: har instrument uchun oxirgi ~20 000 ta M15 shamda moslanadi, kuniga bir marta yangilanadi (bazada saqlanadi).
// 2) Jurnal: har soat boshida prognoz bazaga yoziladi va muddati oʻtgach haqiqiy High/Low/yopilish bilan tekshiriladi — natija keyin oʻzgartirilmaydi.
// 3) Qayta sinov: oxirgi 30 kun, model faqat undan OLDINGI shamlarda moslangan holda.
// Taqvim faqat joriy haftani beradi, qayta sinovga esa oxirgi 30 kun yangiliklari kerak: birinchi oy uchun shu roʻyxat, keyin oʻzimiz yigʻamiz (kv: fc_ev)
const PAST = [['2026-11-06T13:30Z', 'Non-Farm Employment Change'], ['2026-11-10T13:30Z', 'CPI m/m'], ['2026-12-04T13:30Z', 'Non-Farm Employment Change'], ['2026-12-09T19:00Z', 'Federal Funds Rate'], ['2026-12-10T13:30Z', 'CPI m/m']].map(([t, title]) => ({ t: Date.parse(t), cur: 'USD', title, imp: 'high' }));
const N = 20000, DAYS = 30, BACK = DAYS * 96 + 400, FRESH = 24 * 36e5, H = 3600;

function make({ db, mk, oanda = null, crypto = null, news = null, curOf = () => ['USD'], FC, LAB, TREND, log = console.log, watch = () => ['XAUUSD'], cryptoSym = s => /^(BTC|ETH)/.test(s) }) {
  const mem = new Map(), busy = new Map(), st = { hour: {}, err: {}, at: 0, wrote: 0 }, sc = new Map(), pause = () => new Promise(r => setImmediate(r));
  let EV = null, evAt = 0;   // oʻtgan kuchli yangiliklar (45 kun)
  async function events() {
    if (!EV) { let v = null; try { v = await db.kvGet('fc_ev'); } catch (e) {} EV = (Array.isArray(v) ? v : []).filter(e => e && e.t && e.title); for (const p of PAST) if (!EV.some(e => e.cur === p.cur && Math.abs(e.t - p.t) < 6e5)) EV.push(p); }
    if (Date.now() - evAt < 36e5) return EV; evAt = Date.now();
    const lim = Date.now() - 45 * 864e5, n0 = EV.length; for (const e of (news && news.st.ev) || []) if (!EV.some(q => q.t === e.t && q.cur === e.cur && q.title === e.title)) EV.push({ t: e.t, cur: e.cur, title: e.title, imp: 'high' });
    EV = EV.filter(e => e.t > lim).sort((a, b) => a.t - b.t); if (EV.length !== n0) { try { await db.kvSet('fc_ev', EV.slice(-600)); } catch (e) {} } return EV;
  }
  const K = s => 'fc:' + s, cry = s => !!(LAB.INS[s] && LAB.INS[s].c), rn = s => (LAB.INS[s] || {}).rn || 0, nowS = () => Date.now() / 1000;
  const free = s => !!LAB.TD[s] && !!(mk.free && mk.free(LAB.TD[s]));
  const closed = (B, t) => B.filter(b => b.t + 900 <= t);
  async function bars(sym, n, o) { const tds = LAB.TD[sym], e = await mk.series(tds, '15min', n, o || {}); return LAB.fin(LAB.clean(mk.bars(e), 900, tds, cry(sym)), 900, e.at); }
  async function history(sym) {
    const tds = LAB.TD[sym], n = N + BACK; let ent;
    if (oanda && oanda.supports(tds, '15min')) ent = await oanda.history(tds, '15min', n);
    else if (crypto && crypto.supports(tds, '15min')) ent = await crypto.candles(tds, '15min', n, { cap: n, closed: true });
    else ent = await mk.series(tds, '15min', 5000, {});
    return closed(LAB.clean(mk.bars(ent), 900, tds, cry(sym)), nowS());
  }
  // ---------- model ----------
  async function build(sym) {
    const t0 = Date.now(), B = await history(sym), n = B.length; if (n < FC.MINB) throw new Error('tarix yetarli emas (' + n + ' sham)');
    const m = FC.fit(B.slice(-N), sym); if (!m) throw new Error('model moslanmadi');
    let rep = null; const from = nowS() - DAYS * 86400, i = B.findIndex(b => b.t >= from);
    if (i >= FC.MINB) {
      await pause(); const m0 = FC.fit(B.slice(Math.max(0, i - N), i), sym);
      if (m0) { await pause(); const L = await FC.replay(B.slice(Math.max(0, i - 9000)), m0, B[i].t, { rn: rn(sym), pause, ev: FC.evs(await events(), curOf(sym)) }); rep = { from: B[i].t, to: B[n - 1].t, s: FC.tally(L) }; }
    }
    const v = { m, rep, at: Date.now() }; mem.set(sym, v);
    try { await db.kvSet(K(sym), v); } catch (e) { log('prognoz saqlash ' + sym + ': ' + e.message); }
    log(`prognoz: ${sym} modeli yangilandi — ${m.n} sham, ${Math.round((Date.now() - t0) / 1000)} s`); return v;
  }
  const good = v => v && v.m && v.m.v === 1 && Array.isArray(v.m.co);
  async function model(sym, force) {
    let v = mem.get(sym); if (!v) { try { v = await db.kvGet(K(sym)); } catch (e) {} if (good(v)) mem.set(sym, v); else v = null; }
    if (v && !force && Date.now() - v.at < FRESH) return v;
    if (!busy.has(sym)) busy.set(sym, build(sym).finally(() => busy.delete(sym)));
    try { return await busy.get(sym); } catch (e) { st.err[sym] = { m: (e && e.message) || String(e), at: Date.now() }; if (v) return v; throw e; }   // yangilab boʻlmasa — eskisi bilan davom
  }
  const evs = sym => FC.evs(news ? news.st.ev : [], curOf(sym));
  // D1/H4/H1 yoʻnalishi (faqat yoʻnalish modeli bor instrumentda — oltin)
  async function td(sym, now) {
    if (!FC.DW[sym] || !TREND) return null; const tds = LAB.TD[sym], o = {};
    for (const [k, iv, sec] of [['h1', '1h', 3600], ['h4', '4h', 14400], ['d1', '1day', 86400]]) { const e = await mk.series(tds, iv, 300, {}); o[k] = TREND.dirOf(LAB.fin(LAB.clean(mk.bars(e), sec, tds, cry(sym)), sec, e.at), sec, now); }
    return o;
  }
  // ---------- hozirgi prognoz (sayt uchun): model va holat yuboriladi, zona va ehtimollarni sayt jonli narxda oʻzi hisoblaydi ----------
  const vc = new Map();
  async function view(sym) {
    const c = vc.get(sym); if (c && Date.now() - c.at < 20e3) return c.v;
    const v = await model(sym), now = nowS(), A = await bars(sym, 900, { live: true }), B = closed(A, now), s = FC.state(v.m, B), last = A[A.length - 1];
    const x = FC.dayHL(A, now), o = {}, C = {}; for (const tf of ['H1', 'H4', 'D1', 'W1']) { const k = FC.candle(tf, A, now); if (k) C[tf] = k.o; }
    if (FC.DW[sym] && B.length > 461) { const X = FC.dirX(B, v.m, s, await td(sym, now)); for (const h of [1, 4]) { const p = FC.dirP(sym, h, X); if (p != null) o[h] = Math.round(p * 1000) / 1000; } }
    const ev = (news ? news.st.ev : []).filter(e => curOf(sym).includes(e.cur) && e.t > Date.now() - 3 * 36e5 && e.t < Date.now() + 7 * 864e5).slice(0, 14).map(e => ({ t: e.t, cur: e.cur, title: e.title, imp: e.imp }));
    const out = { ok: true, sym, at: Date.now(), m: v.m, st: { e: s.e, t: s.t, c: s.c }, px: last ? last.c : s.c, b: A.slice(-110).map(b => [b.t, b.c]), x, o: C, dir: o, ev, rep: v.rep, made: v.at, live: await score(sym) };
    vc.set(sym, { at: Date.now(), v: out }); return out;
  }
  // ---------- jurnal va tekshiruv ----------
  async function score(sym) {
    const c = sc.get(sym); if (c && Date.now() - c.at < 5 * 60e3) return c.v;
    const rows = (await db.q('SELECT t,f,r FROM fc WHERE sym=$1 ORDER BY t DESC LIMIT 9000', [sym])).rows, all = FC.tally(rows), t30 = nowS() - 30 * 86400;
    const v = { all, d30: FC.tally(rows.filter(x => +x.t >= t30)), since: rows.length ? +rows[rows.length - 1].t : null,
      last: rows.slice(0, 40).map(x => ({ t: +x.t, px: x.f.px, z: x.f.z, c: x.f.c, d: x.f.d, r: x.r })) };
    sc.set(sym, { at: Date.now(), v }); return v;
  }
  async function hourly(sym) {   // shu soat boshi uchun bitta prognoz yozuvi; keyin muddati oʻtganlari tekshiriladi
    const h0 = Math.floor(nowS() / H) * H; if (st.hour[sym] === h0) return false;
    const B = closed(await bars(sym, 1000), nowS()), last = B[B.length - 1]; if (!last) return false;
    await check(sym, B);
    if (!FC.isOpen(h0, FC.kindOf(sym))) { st.hour[sym] = h0; return false; }
    if (last.t + 900 < h0) { if (nowS() - h0 > 600) st.hour[sym] = h0; return false; }   // soat boshida yopilgan sham hali kelmagan — 10 daqiqagacha kutiladi
    if (nowS() - h0 > 900) { st.hour[sym] = h0; return false; }   // server kech ishga tushgan: orqaga qarab prognoz yozilmaydi
    const v = await model(sym), i = B.findIndex(b => b.t + 900 > h0), C = i < 0 ? B : B.slice(0, i), s = FC.state(v.m, C);
    if (s.gap || !C.length || C[C.length - 1].t + 900 !== h0) { st.hour[sym] = h0; if (s.gap) model(sym, true).catch(() => {}); return false; }
    const f = FC.snap(v.m, s, C, h0, C[C.length - 1].c, evs(sym), await td(sym, h0), rn(sym));
    await db.q('INSERT INTO fc(sym,t,f) VALUES($1,$2,$3) ON CONFLICT DO NOTHING', [sym, h0, JSON.stringify(f)]);
    st.hour[sym] = h0; st.wrote++; sc.delete(sym); vc.delete(sym); return true;
  }
  async function check(sym, B) {
    const rows = (await db.q('SELECT t,f,r FROM fc WHERE sym=$1 AND NOT done ORDER BY t LIMIT 400', [sym])).rows, now = nowS(); let n = 0;
    for (const x of rows) { const r = x.r || {}; if (!FC.judge(x.f, r, B, now)) { if (now - x.t > 9 * 86400) await db.q('UPDATE fc SET done=TRUE WHERE sym=$1 AND t=$2', [sym, x.t]); continue; } n++; await db.q('UPDATE fc SET r=$3, done=$4 WHERE sym=$1 AND t=$2', [sym, x.t, JSON.stringify(r), FC.full(x.f, r)]); }
    if (n) sc.delete(sym); return n;
  }
  let run = false, timer = null, boot = null, day = '';
  const list = () => [...new Set(watch())].filter(free);
  async function tick() {
    if (run) return; run = true;
    try {
      const s = nowS(); if (s % H < 12) return;   // sham yopilgach bir necha soniya
      for (const sym of list()) { try { await hourly(sym); delete st.err[sym]; } catch (e) { const m = (e && e.message) || String(e); if (!st.err[sym] || st.err[sym].m !== m) log('prognoz ' + sym + ': ' + m); st.err[sym] = { m, at: Date.now() }; } }
      const d = new Date().toISOString().slice(0, 10); if (d !== day) { day = d; await db.q('DELETE FROM fc WHERE t < $1', [Math.floor(s) - 400 * 86400]).catch(() => {}); }
      await events(); st.at = Date.now();
    } finally { run = false; }
  }
  function start(delay = 20e3) {
    if (timer) return;
    boot = setTimeout(async () => { for (const s of list()) { try { await model(s); } catch (e) { log('prognoz modeli ' + s + ': ' + ((e && e.message) || e)); } await new Promise(r => setTimeout(r, 1500)); } }, delay); if (boot.unref) boot.unref();
    timer = setInterval(() => tick().catch(e => log('prognoz: ' + e.message)), 20e3); if (timer.unref) timer.unref();
  }
  const stop = () => { clearInterval(timer); clearTimeout(boot); timer = null; };
  // Telegram va kunlik xulosa uchun: tayyor raqamlar
  async function brief(sym) {
    const v = await view(sym), now = nowS(), f = FC.make(v.m, v.st, now, v.px, FC.evs(v.ev, curOf(sym))), z = {}; for (const h of [1, 4, 24]) z[h] = f.sig(now + h * H).k >= FC.NEED[h] ? f.zone(now + h * H, .8) : null;
    const c = {}; for (const tf of ['H4', 'D1']) if (v.o[tf] != null) { const T = FC.cStart(tf, now) + FC.CSEC[tf]; c[tf] = { p: f.up(v.o[tf], T), T }; }
    return { px: v.px, z, c, dir: v.dir, rep: v.rep, live: v.live, open: FC.isOpen(now, v.m.k), ev: v.ev.find(e => e.t > Date.now() && e.t < Date.now() + 864e5) || null };
  }
  // v73: «Trade» sahifasidagi bitta qator — narx 4 va 24 soatda 80% ehtimol bilan chiqmaydigan oraliq hamda darajalarga (L) 24 soat ichida yetish ehtimoli (%). Bozor yopiq yoki maʼlumot kam boʻlsa — null
  async function line(sym, L) {
    const v = await view(sym), now = nowS(), f = FC.make(v.m, v.st, now, v.px, FC.evs(v.ev, curOf(sym))), T = h => now + h * H, ok = h => f.sig(T(h)).k >= FC.NEED[h], z = h => (ok(h) ? f.zone(T(h), .8).map(x => Math.round(x * 100) / 100) : null);
    const o = { z4: z(4), z24: z(24), r: ok(24) ? Object.fromEntries(L.map(x => [x, Math.max(1, Math.min(99, Math.round(f.reach(x, T(24)) * 100)))])) : null }; return o.z4 || o.z24 ? o : null;
  }
  const status = () => ({ at: st.at, wrote: st.wrote, err: Object.values(st.err).filter(e => Date.now() - e.at < 36e5).map(e => e.m)[0] || '' });
  return { view, brief, line, model, hourly, check, score, tick, start, stop, status, free, st };
}
module.exports = { make };
