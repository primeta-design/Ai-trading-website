'use strict';
// Iqtisodiy taqvim (bepul, ForexFactory haftalik JSON). Kuchli yangilikdan 60 daqiqa oldin va 30 daqiqa keyin
// yangi signal «yangilik xavfi» deb belgilanadi: bali 50 dan oshmaydi, Telegram ogohlantirishi va bozor narxida kirish boʻlmaydi.
const CUR = { XAUUSD: ['USD'], XAGUSD: ['USD'], BTCUSD: ['USD'], EURUSD: ['EUR', 'USD'], GBPUSD: ['GBP', 'USD'], AUDUSD: ['AUD', 'USD'] };
function make({ url = process.env.NEWS_URL || 'https://nfs.faireconomy.media/ff_calendar_thisweek.json', fetchImpl = globalThis.fetch, log = console.log, every = 36e5 } = {}) {
  const st = { ev: [], at: 0, err: '', busy: false };
  async function refresh(force) {
    if (st.busy || (!force && Date.now() - st.at < every)) return;
    st.busy = true;
    try {
      const r = await fetchImpl(url, { headers: { 'User-Agent': 'aitt-server/1.0' }, signal: AbortSignal.timeout(20e3) }); const j = await r.json();
      if (!Array.isArray(j)) throw new Error('format');
      st.ev = j.map(e => ({ t: Date.parse(e.date), cur: String(e.country || '').toUpperCase().slice(0, 4), title: String(e.title || '').slice(0, 120), imp: String(e.impact || '').toLowerCase(), fc: String(e.forecast || '').slice(0, 24), pv: String(e.previous || '').slice(0, 24) }))
        .filter(e => Number.isFinite(e.t) && e.imp === 'high').sort((a, b) => a.t - b.t);
      st.at = Date.now(); st.err = '';
    } catch (e) { st.err = 'Taqvim olinmadi: ' + (e.message || e); st.at = Date.now() - every + 6e5; log(st.err); }   // xato boʻlsa 10 daqiqadan keyin qayta
    finally { st.busy = false; }
  }
  // juftlik uchun eng yaqin kuchli yangilik (−30 … +60 daqiqa oraligʻida) yoki null
  function risk(sym, t = Date.now()) {
    const cs = CUR[String(sym || '').toUpperCase()] || ['USD'];
    const e = st.ev.find(x => cs.includes(x.cur) && x.t >= t - 30 * 6e4 && x.t <= t + 60 * 6e4);
    return e ? { title: e.title, cur: e.cur, t: e.t, m: Math.round((e.t - t) / 6e4) } : null;
  }
  const upcoming = (t = Date.now(), days = 7) => st.ev.filter(e => e.t >= t - 2 * 36e5 && e.t <= t + days * 864e5);
  return { refresh, risk, upcoming, st };
}
module.exports = { make, CUR };
