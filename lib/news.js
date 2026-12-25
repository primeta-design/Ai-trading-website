'use strict';
// Iqtisodiy taqvim (bepul, ForexFactory haftalik JSON). Kuchli yangilikdan 60 daqiqa oldin va 30 daqiqa keyin
// yangi signal berilmaydi (v58: robot yozmaydi ham; oldin «yangilik xavfi» bali bilan yozilardi).
const CUR = { XAUUSD: ['USD'], XAGUSD: ['USD'], BTCUSD: ['USD'], ETHUSD: ['USD'], EURUSD: ['EUR', 'USD'], GBPUSD: ['GBP', 'USD'], AUDUSD: ['AUD', 'USD'], USDJPY: ['USD', 'JPY'], USDCAD: ['USD', 'CAD'], USDCHF: ['USD', 'CHF'], GBPJPY: ['GBP', 'JPY'], EURJPY: ['EUR', 'JPY'] };
function make({ url = process.env.NEWS_URL || 'https://nfs.faireconomy.media/ff_calendar_thisweek.json', fetchImpl = globalThis.fetch, log = console.log, every = 36e5 } = {}) {
  const st = { ev: [], all: [], at: 0, err: '', busy: false };   // ev — faqat kuchli (robot filtri), all — kuchli va oʻrta («Bugun» sahifasi)
  async function refresh(force) {
    if (st.busy || (!force && Date.now() - st.at < every)) return;
    st.busy = true;
    try {
      const r = await fetchImpl(url, { headers: { 'User-Agent': 'aitt-server/1.0' }, signal: AbortSignal.timeout(20e3) }); const j = await r.json();
      if (!Array.isArray(j)) throw new Error('format');
      st.all = j.map(e => ({ t: Date.parse(e.date), cur: String(e.country || '').toUpperCase().slice(0, 4), title: String(e.title || '').slice(0, 120), imp: String(e.impact || '').toLowerCase(), fc: String(e.forecast || '').slice(0, 24), pv: String(e.previous || '').slice(0, 24), ac: String(e.actual || '').slice(0, 24) }))
        .filter(e => Number.isFinite(e.t) && (e.imp === 'high' || e.imp === 'medium')).sort((a, b) => a.t - b.t);
      st.ev = st.all.filter(e => e.imp === 'high');
      st.at = Date.now(); st.err = '';
    } catch (e) { st.err = 'Taqvim olinmadi: ' + (e.message || e); st.at = Date.now() - every + 6e5; log(st.err); }   // xato boʻlsa 10 daqiqadan keyin qayta
    finally { st.busy = false; }
  }
  // juftlik uchun eng yaqin kuchli yangilik (−30 … +60 daqiqa oraligʻida) yoki null
  function risk(sym, t = Date.now()) {
    const cs = CUR[String(sym || '').toUpperCase()] || ['USD'];
    const e = st.ev.find(x => cs.includes(x.cur) && x.t >= t - 30 * 6e4 && x.t <= t + 60 * 6e4);
    if (!e) return null; let u = e.t + 30 * 6e4;   // until — oyna tugashi: ketma-ket yangiliklar bitta oynaga qoʻshiladi
    for (const x of st.ev) if (cs.includes(x.cur) && x.t > e.t && x.t - 60 * 6e4 <= u) u = x.t + 30 * 6e4;
    return { title: e.title, cur: e.cur, t: e.t, m: Math.round((e.t - t) / 6e4), until: u };
  }
  /* shu soat atrofidagi (−30 … +60 daqiqa) dollar yangiliklari. Taqvim faqat shu haftaniki (yakshanbadan) — undan oldingi vaqt uchun null */
  function around(t) { if (!st.all.length) return null; const d = new Date(st.at); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return t < +d ? null : st.all.filter(e => e.cur === 'USD' && e.t >= t - 18e5 && e.t < t + 36e5); }
  const upcoming = (t = Date.now(), days = 7) => st.ev.filter(e => e.t >= t - 2 * 36e5 && e.t <= t + days * 864e5);
  return { refresh, risk, around, upcoming, st };
}
module.exports = { make, CUR };
