'use strict';
/* «Bugun» sahifasi: oltin hozir qayerda — kun oraligʻi, D1/H4/H1 yoʻnalishi, kechagi va oʻtgan haftaning High/Low narxi, odatiy kunlik yurish; prognoz (lib/forecast.js);
   oltinga taʼsir qiladigan (USD) yangiliklar — ssenariysi va chiqqandan keyin narx 15 daqiqada qancha yurgani. Hisob 60 soniya keshlanadi. */
const SYM = 'XAUUSD', NEG = /unemployment rate|unemployment claims|jobless|claimant count|initial claims|continuing claims/i;   // raqam katta = dollar uchun yomon
const TONE = /speaks|speech|testif|minutes|press conference|statement|outlook|report|summit|meeting|hearing/i;                  // raqam yoʻq — ohang muhim
const SKIP = /holiday|daylight|auction|crude oil|natural gas|inventories|election/i, kind = t => (SKIP.test(t) ? '' : TONE.test(t) ? 'tone' : 'data');
const r2 = v => Math.round(v * 100) / 100;

function make({ mk, news, LAB, TREND, brief = async () => null, log = console.log }) {
  const TDS = LAB.TD[SYM]; let C = null, job = null;
  const bars = async (iv, n, sec) => LAB.fin(LAB.clean(mk.bars(await mk.series(TDS, iv, n, { live: true })), sec, TDS, false), sec, Date.now());
  const hl = B => (B.length ? { o: r2(B[0].o), h: r2(Math.max(...B.map(b => b.h))), l: r2(Math.min(...B.map(b => b.l))) } : null);
  /* savdo kuni — NY 17:00 dan 17:00 gacha */
  async function gold() {
    const [H1, H4, D1] = await Promise.all([bars('1h', 400, 3600), bars('4h', 260, 14400), bars('1day', 320, 86400)]); if (H1.length < 60) return null;
    const now = Date.now() / 1e3, id = b => TREND.dayId(b.t), last = H1[H1.length - 1], ids = [...new Set(H1.map(id))], k = ids.length, of = d => H1.filter(b => id(b) === d), wk = d => Math.floor((d - 3) / 7), w = wk(ids[k - 1]), R = ids.slice(-15, -1).map(d => hl(of(d))).filter(Boolean).map(x => x.h - x.l);
    return { p: r2(last.c), d: hl(of(ids[k - 1])), pd: k > 1 ? hl(of(ids[k - 2])) : null, pw: hl(H1.filter(b => wk(id(b)) === w - 1)), tr: [[D1, 86400], [H4, 14400], [H1, 3600]].map(([B, s]) => TREND.dirOf(B, s, now)), adr: R.length ? Math.round(R.reduce((a, x) => a + x, 0) / R.length * 10) : null };
  }
  /* chiqqan yangilik: undan oldingi yopilishdan 15 daqiqadan keyin narx necha pips oʻzgargan */
  async function react(e) { try { const B = mk.bars(await mk.series(TDS, '5min', 500)), t = e.t / 1e3, i = B.findIndex(b => b.t >= t), j = B.findIndex(b => b.t >= t + 900); return i > 0 && j > 0 ? Math.round((B[j].c - B[i - 1].c) * 10) : null; } catch (x) { return null; } }
  async function build() {
    const now = Date.now(), ev = []; for (const e of (news ? news.st.all : [])) {
      const k = kind(e.title); if (e.cur !== 'USD' || !k || e.t < now - 18 * 36e5) continue;
      ev.push({ t: e.t, title: e.title, hi: e.imp === 'high' ? 1 : 0, fc: e.fc, pv: e.pv, ac: e.ac || '', k, neg: k === 'data' && NEG.test(e.title) ? 1 : 0, rx: e.imp === 'high' && e.t < now - 15 * 6e4 ? await react(e) : null });
    }
    let g = null, f = null; try { g = await gold(); } catch (e) { log('bugun: ' + ((e && e.message) || e)); } try { f = await brief(); } catch (e) {}
    return { at: now, g, ev, fc: f, err: news && !news.st.all.length ? news.st.err : '' };
  }
  async function get() { if (C && Date.now() - C.at < 6e4) return C; if (!job) job = build().then(r => (C = r)).finally(() => { job = null; }); return job; }
  return { get };
}
module.exports = { make, kind, NEG };
