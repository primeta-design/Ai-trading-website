'use strict';
// Bitstamp — kripto shamlari (BTC/USD, ETH/USD). Ochiq API: kalit kerak emas, limit juda katta. Saytdagi TradingView grafigi ham BITSTAMP narxini koʻrsatadi.
// Natija Twelve Data koʻrinishida (eng yangisi birinchi, datetime UTC), shuning uchun qolgan kod oʻzgarmaydi.
const STEP = { '1min': 60, '5min': 300, '15min': 900, '30min': 1800, '1h': 3600, '4h': 14400, '1day': 86400 };
const PAIR = { 'BTC/USD': 'btcusd', 'ETH/USD': 'ethusd' };
const iso = t => new Date(t * 1000).toISOString().slice(0, 19).replace('T', ' ');
function make({ fetchImpl = globalThis.fetch, base = 'https://www.bitstamp.net' } = {}) {
  const st = { calls: 0, err: '', at: 0, errAt: 0 };
  const supports = (sym, iv) => !!PAIR[sym] && (!iv || !!STEP[iv]);
  async function page(pair, step, limit, end) {
    const u = `${base}/api/v2/ohlc/${pair}/?step=${step}&limit=${limit}` + (end ? `&end=${end}` : '');
    let r, j = null; st.calls++;
    try { r = await fetchImpl(u, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20e3) }); j = await r.json().catch(() => null); }
    catch (e) { st.err = 'Bitstamp bilan aloqa yoʻq'; st.errAt = Date.now(); throw { status: 503, message: st.err }; }
    const rows = j && j.data && Array.isArray(j.data.ohlc) ? j.data.ohlc : null;
    if (!r.ok || !rows) { st.errAt = Date.now(); st.err = 'Bitstamp: ' + String((j && (j.reason || j.message)) || 'HTTP ' + r.status).slice(0, 160); throw { status: r.status || 500, message: st.err }; }
    return rows.map(x => Array.isArray(x) ? x : [x.timestamp, x.open, x.high, x.low, x.close, x.volume])
      .map(x => [Math.round(+x[0]), +x[1], +x[2], +x[3], +x[4], +x[5] || 0]).filter(x => x.slice(0, 5).every(Number.isFinite) && x[1] > 0);
  }
  // n > 1000 boʻlsa orqaga sahifalab olinadi (koʻpi bilan 5 000)
  async function candles(sym, iv, n, o = {}) {
    const pair = PAIR[sym], step = STEP[iv]; if (!pair || !step) throw { status: 400, message: 'Bitstamp bu instrument/taymfreymni bermaydi' };
    const cap = o.cap || 5000; n = Math.min(cap, Math.max(2, Math.round(+n) || 300));
    const all = new Map(); let end = 0;
    for (let i = 0; i < Math.ceil(cap / 1000) && all.size < n; i++) {
      if (i && o.cap) await new Promise(r => setTimeout(r, 150));
      const rows = await page(pair, step, Math.min(1000, n - all.size), end || 0);
      if (!rows.length) break;
      for (const x of rows) all.set(x[0], x);
      const oldest = Math.min(...rows.map(x => x[0])); if (end && oldest >= end) break; end = oldest - step;
    }
    st.err = ''; st.at = Date.now();
    let b = [...all.values()].sort((a, c) => c[0] - a[0]); if (o.closed) b = b.filter(x => x[0] + step <= Date.now() / 1000); b = b.slice(0, n);
    return { meta: { symbol: sym, interval: iv, provider: 'bitstamp' }, status: 'ok',
      values: b.map(x => ({ datetime: iso(x[0]), open: String(x[1]), high: String(Math.max(x[2], x[1], x[4])), low: String(Math.min(x[3], x[1], x[4])), close: String(x[4]), volume: String(x[5]) })) };
  }
  async function tick(sym) {
    const pair = PAIR[sym]; if (!pair) return null; st.calls++;
    const r = await fetchImpl(`${base}/api/v2/ticker/${pair}/`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8e3) });
    const j = await r.json().catch(() => null); if (!r.ok || !j || !isFinite(+j.last)) return null;
    const o = { p: +j.last, t: Math.min(Date.now(), (+j.timestamp || 0) * 1000 || Date.now()) };
    const b = +j.bid, a = +j.ask; if (b > 0 && a >= b) { o.b = b; o.a = a; }
    return o;
  }
  return { candles, tick, supports, st, name: 'Bitstamp' };
}
module.exports = { make, PAIR, STEP };
