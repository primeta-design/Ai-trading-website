'use strict';
// OANDA v20 (bepul demo «practice» yoki real hisob) — shamlar manbai. Token bilan: soʻrov limiti deyarli yoʻq, yillar boʻyi tarix.
// Natija Twelve Data koʻrinishiga oʻtkaziladi (eng yangisi birinchi, datetime UTC), shuning uchun qolgan kod oʻzgarmaydi.
const GR = { '1min': 'M1', '5min': 'M5', '15min': 'M15', '1h': 'H1', '4h': 'H4', '1day': 'D' };
const INSTR = { 'XAU/USD': 'XAU_USD', 'XAG/USD': 'XAG_USD', 'EUR/USD': 'EUR_USD', 'GBP/USD': 'GBP_USD', 'AUD/USD': 'AUD_USD', 'USD/JPY': 'USD_JPY', 'USD/CHF': 'USD_CHF', 'USD/CAD': 'USD_CAD', 'NZD/USD': 'NZD_USD', 'GBP/JPY': 'GBP_JPY', 'EUR/JPY': 'EUR_JPY' };
function make({ token, env = 'practice', fetchImpl = globalThis.fetch }) {
  const base = String(env).toLowerCase() === 'live' ? 'https://api-fxtrade.oanda.com' : 'https://api-fxpractice.oanda.com';
  const st = { calls: 0, err: '', at: 0, errAt: 0, code: 0 };   // errAt/code: xato qachon va qaysi kod bilan boʻlgani — eskirgan xato sahifada qolib ketmasin
  const supports = (sym, iv) => !!INSTR[sym] && (!iv || !!GR[iv]);
  async function candles(sym, iv, n) {
    const ins = INSTR[sym], g = GR[iv]; if (!ins || !g) throw { status: 400, message: 'OANDA bu juftlik/taymfreymni bermaydi' };
    // dailyAlignment=0 + UTC: H4 va kunlik shamlar 00:00 UTC dan boshlanadi (Twelve Data va backtest bilan bir xil)
    const u = `${base}/v3/instruments/${ins}/candles?price=M&granularity=${g}&count=${Math.min(5000, Math.max(2, Math.round(+n) || 300))}&dailyAlignment=0&alignmentTimezone=UTC`;
    let r, j = null; st.calls++;
    try { r = await fetchImpl(u, { headers: { Authorization: 'Bearer ' + token, 'Accept-Datetime-Format': 'RFC3339' }, signal: AbortSignal.timeout(20e3) }); j = await r.json().catch(() => null); }
    catch (e) { st.err = 'OANDA bilan aloqa yoʻq'; st.errAt = Date.now(); st.code = 503; throw { status: 503, message: st.err }; }
    if (!r.ok || !j) { st.errAt = Date.now(); st.code = r.status || 500; st.err = r.status === 401 ? 'OANDA tokeni ishlamadi (401) — Railway’dagi OANDA_TOKEN ni tekshiring' : 'OANDA: ' + String((j && j.errorMessage) || 'HTTP ' + r.status).slice(0, 160); throw { status: r.status === 401 ? 401 : r.status || 500, message: st.err }; }
    st.err = ''; st.code = 0; st.at = Date.now();
    const values = (Array.isArray(j.candles) ? j.candles : []).filter(c => c && c.mid && c.time)
      .map(c => ({ datetime: String(c.time).slice(0, 19).replace('T', ' '), open: String(c.mid.o), high: String(c.mid.h), low: String(c.mid.l), close: String(c.mid.c), volume: String(c.volume || 0) })).reverse();
    return { meta: { symbol: sym, interval: iv, provider: 'oanda' }, values, status: 'ok' };
  }
  // Uzun tarix (strategiyalar laboratoriyasi): 5000 talik sahifalar bilan orqaga, faqat yopilgan shamlar
  async function history(sym, iv, n) {
    const ins = INSTR[sym], g = GR[iv]; if (!ins || !g) throw { status: 400, message: 'OANDA bu juftlik/taymfreymni bermaydi' };
    const all = new Map(); let to = null;
    for (let p = 0; p < 14 && all.size < n; p++) {
      const u = `${base}/v3/instruments/${ins}/candles?price=M&granularity=${g}&count=5000&dailyAlignment=0&alignmentTimezone=UTC` + (to ? '&to=' + encodeURIComponent(to) : '');
      let r, j = null; st.calls++;
      try { r = await fetchImpl(u, { headers: { Authorization: 'Bearer ' + token, 'Accept-Datetime-Format': 'RFC3339' }, signal: AbortSignal.timeout(30e3) }); j = await r.json().catch(() => null); } catch (e) { throw { status: 503, message: 'OANDA bilan aloqa yoʻq' }; }
      if (!r.ok || !j) throw { status: r.status || 500, message: 'OANDA: ' + String((j && j.errorMessage) || 'HTTP ' + r.status).slice(0, 160) };
      const cs = (Array.isArray(j.candles) ? j.candles : []).filter(c => c && c.mid && c.time && c.complete !== false); if (!cs.length) break;
      const before = all.size; for (const c of cs) all.set(c.time, c); if (all.size === before) break;
      to = cs[0].time;
    }
    const values = [...all.values()].sort((a, b) => Date.parse(b.time) - Date.parse(a.time)).slice(0, n)
      .map(c => ({ datetime: String(c.time).slice(0, 19).replace('T', ' '), open: String(c.mid.o), high: String(c.mid.h), low: String(c.mid.l), close: String(c.mid.c), volume: String(c.volume || 0) }));
    return { meta: { symbol: sym, interval: iv, provider: 'oanda' }, values, status: 'ok' };
  }
  // joriy narx: oxirgi S5 shami (shakllanayotgani ham) — grafik har soniyada yangilanishi uchun
  async function tick(sym) {
    const ins = INSTR[sym]; if (!ins) return null; st.calls++;
    const r = await fetchImpl(`${base}/v3/instruments/${ins}/candles?price=MBA&granularity=S5&count=1`, { headers: { Authorization: 'Bearer ' + token, 'Accept-Datetime-Format': 'RFC3339' }, signal: AbortSignal.timeout(8e3) });
    const j = await r.json().catch(() => null), c = j && Array.isArray(j.candles) && j.candles[j.candles.length - 1];
    if (!r.ok || !c || !c.mid) return null;
    const o = { p: +c.mid.c, t: Date.parse(c.time) + 5e3 > Date.now() ? Date.now() : Date.parse(c.time) + 5e3 };
    const b = c.bid && +c.bid.c, a = c.ask && +c.ask.c; if (b > 0 && a >= b) { o.b = b; o.a = a; }   // sotuv (bid) / xarid (ask) narxi — spred koʻrsatish uchun
    return o;
  }
  return { candles, history, tick, supports, base, st, name: 'OANDA' };
}
module.exports = { make, INSTR, GR };
