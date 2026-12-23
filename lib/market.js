'use strict';
// Shamlar: MT5 koʻprigi → OANDA (forex, metall) / Bitstamp (kripto) → Twelve Data (zaxira, bitta kalit faqat serverda). Kunlik va daqiqalik limit nazorati, shamlar keshi (sayt ham, robot ham shu keshdan oladi).
const TF = { '1min': [60, 60e3], '5min': [300, 12e4], '15min': [900, 12e4], '1h': [3600, 6e5], '4h': [14400, 18e5], '1day': [86400, 36e5] };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// oanda: lib/oanda.js obyekti — boʻlsa forex/metall shamlari OANDA dan (limit yoʻq), kripto va qolganlari Twelve Data dan.
const FRESH_O = { '1min': 5e3, '5min': 1e4, '15min': 15e3, '1h': 6e4, '4h': 12e4, '1day': 3e5 };
// feed: lib/feed.js — MT5 koʻprigi. EA ulangan boʻlsa hamma narsa undan (limit yoʻq), boʻlmasa OANDA / Twelve Data.
// crypto: ixtiyoriy qoʻshimcha manba (v56 dan ishlatilmaydi — sayt faqat oltin). Twelve Data — OANDA javob bermaganda zaxira.
function make({ key, daily = 800, perMin = 8, log = console.log, fetchImpl = globalThis.fetch, init = null, onCount = null, oanda = null, crypto = null, feed = null }) {
  const C = new Map(), inflight = new Map();
  const B = { day: init && init.day || '', n: init && +init.n || 0, stamps: [], pause: 0, err: '' };   // kunlik hisob qayta ishga tushganda ham saqlanadi
  const today = () => new Date().toISOString().slice(0, 10);   // Twelve Data limiti UTC yarim tunda yangilanadi
  function budget() { const d = today(); if (B.day !== d) { B.day = d; B.n = 0; } const now = Date.now(); B.stamps = B.stamps.filter(t => now - t < 61e3); return { used: B.n, left: Math.max(0, daily - B.n), daily, minLeft: perMin - B.stamps.length, err: B.err }; }
  async function slot(prio) {
    for (let i = 0; i < 80; i++) {
      const b = budget(); if (b.left <= 0) throw { status: 429, message: 'Kunlik limit tugadi (server)' };
      if (Date.now() < B.pause) { if (!prio) throw { status: 429, message: 'Daqiqalik limit — biroz kuting' }; await sleep(Math.min(5e3, B.pause - Date.now())); continue; }
      if (b.minLeft > 0) { B.n++; B.stamps.push(Date.now()); if (onCount) try { onCount({ day: B.day, n: B.n }); } catch (e) {} return; }
      if (!prio) throw { status: 429, message: 'Daqiqalik limit — biroz kuting' };
      await sleep(1500);
    }
    throw { status: 429, message: 'Navbat juda uzun' };
  }
  async function call(path, params, prio) {
    if (!key) throw { status: 401, message: "Serverda TD_KEY yoʻq — Railway Variables'ga Twelve Data kalitini qoʻshing" };
    await slot(prio);
    const u = new URL('https://api.twelvedata.com/' + path); for (const k in params) u.searchParams.set(k, params[k]); u.searchParams.set('apikey', key);
    let r, j = null;
    try { r = await fetchImpl(u.toString(), { signal: AbortSignal.timeout(25e3) }); j = await r.json(); } catch (e) { throw { status: 503, message: 'Twelve Data bilan aloqa yoʻq' }; }
    if (!r.ok || !j || j.status === 'error' || (j.code && +j.code >= 400)) {
      const st = (j && +j.code) || r.status, m = String((j && j.message) || 'HTTP ' + r.status).replace(/apikey=\w+/gi, '');
      if (st === 429 || /credits|limit/i.test(m)) { if (/day|daily/i.test(m)) B.n = daily; else B.pause = Date.now() + 61e3; }
      B.err = m.slice(0, 160); throw { status: st, message: m.slice(0, 300) };
    }
    B.err = ''; return j;
  }
  // stale: yangi sham yopilgan boʻlsa (sham chegarasi + 20 s) yoki live rejimda minAge oʻtgan boʻlsa
  // v52: lag — sham yopilgach manba yakuniy qiymatni qancha keyin beradi: OANDA / Bitstamp 2 s, Twelve Data 20 s. Ilgari hammasi uchun 20 s edi, robot esa 8 s da hisoblardi:
  // sayt ochiq boʻlib, kesh sham oʻrtasida yangilangan boʻlsa, robot tugallanmagan shamni yopilgan deb olardi (22-dekabr, #154 — yolgʻon signal).
  const stale = (sec, at, minAge, lag = 20) => Math.floor((Date.now() / 1000 - lag) / sec) > Math.floor((at / 1000 - lag) / sec) || (minAge != null && Date.now() - at >= minAge);
  // o: {prio: robot soʻrovi, live: oxirgi (shakllanayotgan) shamni ham yangilash}
  async function series(sym, iv, n, o = {}) {
    n = Math.max(30, Math.min(5000, Math.round(+n || 300)));
    if (feed) {   // MT5: soʻrov sanalmaydi; tarix endi kelayotgan boʻlsa bir oz kutamiz
      feed.touch(sym);
      let f = feed.get(sym, iv, n);
      if (!f && feed.can(sym, iv, !!o.prio)) f = await feed.wait(sym, iv, n, o.prio ? 15e3 : 6e3);
      if (f) { C.set(sym + '|' + iv, f); return f; }
    }
    const k = sym + '|' + iv, e = C.get(k), tf = TF[iv] || [900, 12e4], P = [oanda, crypto].find(x => x && x.supports(sym, iv)), viaO = !!P;
    if (e && e.values.length >= n && !stale(tf[0], e.at, o.live ? (viaO ? FRESH_O[iv] || 15e3 : tf[1]) : null, viaO ? 2 : 20)) return e;
    if (viaO) {   // OANDA / Bitstamp: budjet sanalmaydi
      if (inflight.has(k)) { const p0 = await inflight.get(k); if (p0.values.length >= Math.min(n, p0.values.length)) return p0; }
      const p = (async () => { const j = await P.candles(sym, iv, Math.max(n, e ? e.values.length : 0)); const ent = { values: j.values, meta: j.meta, at: Date.now(), src: P.name.toLowerCase() }; C.set(k, ent); return ent; })();
      inflight.set(k, p);
      try { return await p; } catch (err) { if (e) return Object.assign({}, e, { stale: true }); throw err; } finally { inflight.delete(k); }
    }
    if (e && !o.prio && budget().left < daily * 0.1 && e.values.length >= Math.min(n, 30)) return e;   // limit kam qolganda sayt eski keshni oladi, robotga joy qoladi
    if (inflight.has(k)) { const p = await inflight.get(k); if (p.values.length >= n) return p; }
    const p = (async () => {
      const j = await call('time_series', { symbol: sym, interval: iv, outputsize: Math.max(n, e ? e.values.length : 0), timezone: 'UTC' }, o.prio);
      const ent = { values: Array.isArray(j.values) ? j.values : [], meta: j.meta || { symbol: sym, interval: iv }, at: Date.now() }; C.set(k, ent); return ent;
    })();
    inflight.set(k, p);
    try { return await p; } catch (err) { if (e && !o.prio) return Object.assign({}, e, { stale: true }); throw err; } finally { inflight.delete(k); }
  }
  // Twelve Data qiymatlarini {t,o,h,l,c} (eski → yangi) koʻrinishiga oʻtkazish
  function bars(ent) {
    const out = [];
    for (const v of (ent && ent.values) || []) {
      const t = Date.parse(String(v.datetime).replace(' ', 'T') + (String(v.datetime).length > 10 ? 'Z' : 'T00:00:00Z')) / 1000, o = +v.open, h = +v.high, l = +v.low, c = +v.close, vo = +v.volume;
      if ([t, o, h, l, c].every(Number.isFinite)) { const b = { t, o, h: Math.max(h, o, c), l: Math.min(l, o, c), c }; if (vo > 0) b.v = vo; out.push(b); }
    }
    return out.sort((a, b) => a.t - b.t);
  }
  const HIST = new Map();
  // Sayt uchun proksi: /api/td/time_series?symbol=..&interval=..&outputsize=..  (kalitni sayt bilmaydi)
  async function proxy(path, qy) {
    if (path === 'api_usage') { const b = budget(), p = provider(); return { plan_category: p.name === 'MT5' ? 'mt5' : oanda ? 'oanda' : 'server', daily_usage: b.used, plan_daily_limit: b.daily, current_usage: perMin - b.minLeft, plan_limit: perMin, provider: p.name, crypto: p.crypto || '', broker: p.acct || '', oanda_err: oanda ? oanda.st.err : '' }; }
    if (path === 'history') {   // uzun backtest uchun: OANDA/Bitstamp tarixidan 30 000 tagacha yopilgan sham (10 daqiqa kesh)
      const sym = String(qy.symbol || '').slice(0, 20), iv = String(qy.interval || ''), n = Math.max(100, Math.min(30000, Math.round(+qy.outputsize || 5000)));
      if (!sym || !TF[iv]) throw { status: 400, message: 'symbol/interval notoʻgʻri' };
      const P = [oanda, crypto].find(x => x && x.supports(sym, iv)); if (!P) throw { status: 400, message: 'Uzun tarix faqat OANDA yoki Bitstamp beradigan juftliklarda' };
      const hk = 'H|' + sym + '|' + iv + '|' + n, h = HIST.get(hk); if (h && Date.now() - h.at < 6e5) return h.v;
      const ent = P === oanda ? await oanda.history(sym, iv, n) : await crypto.candles(sym, iv, n, { cap: n, closed: true });
      const v = { meta: ent.meta, values: (ent.values || []).slice(0, n), status: 'ok' }; HIST.set(hk, { at: Date.now(), v }); while (HIST.size > 3) HIST.delete(HIST.keys().next().value); return v;
    }
    if (path === 'page') {   // eski tarix, sahifalab (OANDA, bid/ask)
      const sym = String(qy.symbol || '').slice(0, 20); if (!oanda || !oanda.page) throw { status: 400, message: 'Uzun tarix faqat OANDA yoki Bitstamp beradigan juftliklarda' };
      return oanda.page(sym, String(qy.g || 'M1').slice(0, 4), { to: qy.to, n: qy.n });
    }
    if (path !== 'time_series') throw { status: 404, message: 'Faqat time_series' };
    const sym = String(qy.symbol || '').slice(0, 20), iv = String(qy.interval || ''); if (!sym || !TF[iv]) throw { status: 400, message: 'symbol/interval notoʻgʻri' };
    const ent = await series(sym, iv, qy.outputsize, { live: true }), n = Math.max(1, Math.min(5000, +qy.outputsize || 30));
    return { meta: ent.meta, values: ent.values.slice(0, n), status: 'ok', cached_at: ent.at, now: Date.now() };   // now − cached_at: maʼlumotning yoshi (sayt oxirgi sham tugaganini shundan biladi)
  }
  // Xato 30 daqiqadan keyin koʻrsatilmaydi (hafta oxirida bozor yopilganda oxirgi xato kunlab turib qolmasin). Token xatosi (401) — tuzatilmaguncha turadi.
  const shown = s => s && s.err && (s.code === 401 || Date.now() - (s.errAt || 0) < 30 * 60e3) ? s.err : '';
  function provider() {
    const cr = crypto ? { crypto: 'Bitstamp', cerr: shown(crypto.st) } : {};
    if (feed && feed.alive()) return Object.assign({ name: 'MT5', acct: feed.st.server, err: '' }, cr);
    return Object.assign(oanda ? { name: 'OANDA', calls: oanda.st.calls, err: shown(oanda.st) } : { name: 'Twelve Data' }, cr);
  }
  // Joriy narx (grafik har soniyada): MT5 → OANDA → Bitstamp. 1 soniya kesh — hamma koʻruvchiga bitta soʻrov. Twelve Data uchun yoʻq (limit).
  const TK = new Map();
  async function tick(sym) {
    const c = TK.get(sym); if (c && Date.now() - c.at < 1000) return c.v;
    if (c && c.p) return c.p;
    const p = (async () => {
      let v = null;
      if (feed && feed.alive()) { const e = feed.get(sym, '1min', 1); if (e && e.values[0]) v = { p: +e.values[0].close, t: Date.now(), src: 'mt5' }; }
      const P = !v && [oanda, crypto].find(x => x && x.supports(sym) && x.tick);
      if (P) { try { const r = await P.tick(sym); if (r) v = Object.assign(r, { src: P.name.toLowerCase() }); } catch (e) {} }
      TK.set(sym, { at: Date.now(), v }); return v;
    })();
    TK.set(sym, Object.assign(c || { at: 0, v: null }, { p }));
    try { return await p; } finally { const x = TK.get(sym); if (x) delete x.p; }
  }
  // Twelve Data limitini yemaydigan instrument: MT5 ulangan yoki OANDA beradi
  const free = sym => !!((feed && feed.alive()) || (oanda && oanda.supports(sym)) || (crypto && crypto.supports(sym)));
  return { series, bars, proxy, budget, call, cache: C, provider, feed, free, tick };
}
module.exports = { make, TF };
