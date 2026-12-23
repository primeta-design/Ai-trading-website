'use strict';
// «Bugun» sahifasi uchun: iqtisodiy yangiliklar va ssenariylar («kutilganidan yaxshi chiqsa / yomon chiqsa»), chiqqan yangilikka
// bozor reaksiyasi (15 daqiqada narx qayerga ketdi), har instrument boʻyicha kun yoʻnalishi va robotning faol setaplari.
// v56: faqat oltin (XAUUSD). Hisob 60 soniya keshlanadi — hamma foydalanuvchiga bitta.
const { ema } = require('./ind');
const SYMS = ['XAUUSD'];   // v56: faqat oltin
const NEG = /unemployment rate|unemployment claims|jobless|claimant count|initial claims|continuing claims/i;   // raqam katta = valyuta uchun yomon
const TONE = /speaks|speech|testif|minutes|press conference|statement|outlook|report|summit|meeting|hearing/i;   // raqam yoʻq — ohang muhim
const SKIP = /holiday|bank holiday|daylight|auction|crude oil|natural gas|inventories|election/i;
// valyuta kuchaysa instrument qaysi tomonga: +1 oʻsadi, −1 tushadi, 0 — bogʻliq emas
function eff(cur, sym) { const b = sym.slice(0, 3), q = sym.slice(3, 6); if (b === cur && !/^(XAU|XAG|BTC|ETH)$/.test(b)) return 1; if (q === cur) return -1; return 0; }
const kind = t => SKIP.test(t) ? 'skip' : TONE.test(t) ? 'tone' : 'data';
function make({ mk, news, db, LAB, log = console.log, watch = () => [] }) {
  let cache = null, busy = null;
  const sign = x => x > 0 ? 1 : x < 0 ? -1 : 0;
  async function bars(sym, iv, n) { const tds = LAB.TD[sym]; return mk.bars(await mk.series(tds, iv, n)); }
  const allowed = sym => mk.free(LAB.TD[sym]) || watch().includes(sym);   // Twelve Data limitini isrof qilmaslik
  async function bias(sym) {
    const h1 = await bars(sym, '1h', 220), h4 = await bars(sym, '4h', 120); if (h1.length < 60) return null;
    const last = h1[h1.length - 1], c = last.c, d0 = Math.floor(last.t / 86400) * 86400;
    const e = (a, n) => { const v = ema(a.map(x => x.c), n); return v[v.length - 1]; };
    const day = h1.filter(x => x.t >= d0), prev = h1.filter(x => x.t >= d0 - 86400 && x.t < d0);
    const hi = Math.max(...day.map(x => x.h)), lo = Math.min(...day.map(x => x.l)), op = day.length ? day[0].o : c;
    const tr1 = sign(e(h1, 20) - e(h1, 50)), tr4 = h4.length >= 60 ? sign(e(h4, 20) - e(h4, 50)) : 0;
    const pdh = prev.length ? Math.max(...prev.map(x => x.h)) : null, pdl = prev.length ? Math.min(...prev.map(x => x.l)) : null;
    return { sym, price: c, at: last.t, chg: op ? (c / op - 1) * 100 : 0, tr1, tr4, hi, lo, pos: hi > lo ? (c - lo) / (hi - lo) : 0.5, pdh, pdl,
      sweep: pdh != null && hi > pdh ? 'pdh' : pdl != null && lo < pdl ? 'pdl' : '', bias: tr4 && tr4 === tr1 ? tr4 : 0, dp: (LAB.INS[sym] || {}).dp || 2 };
  }
  // chiqqan yangilik: 15 daqiqada narx oʻzgarishi (M5) va valyuta kuchaydimi
  async function react(ev) {
    const syms = SYMS.filter(s => eff(ev.cur, s) && allowed(s)).slice(0, 6), out = {}; let score = 0;
    for (const s of syms) {
      try {
        const b = await bars(s, '5min', 400), t0 = ev.t / 1000, i = b.findIndex(x => x.t >= t0); if (i < 1) continue;
        const j = b.findIndex(x => x.t >= t0 + 900); if (j < 0) continue;
        const pct = (b[j].c / b[i - 1].c - 1) * 100; out[s] = +pct.toFixed(3); score += eff(ev.cur, s) * pct;
      } catch (e) {}
    }
    return Object.keys(out).length ? { moves: out, cur: sign(score) } : null;
  }
  async function build() {
    const now = Date.now(), ev = (news ? news.st.all : []).filter(e => e.t >= now - 18 * 36e5 && e.t <= now + 30 * 36e5 && kind(e.title) !== 'skip' && SYMS.some(s => eff(e.cur, s)));   // faqat oltinga taʼsir qiladigan (USD) yangiliklar
    const events = [];
    for (const e of ev) {
      const k = kind(e.title), pol = k === 'data' ? (NEG.test(e.title) ? -1 : 1) : 0;
      const aff = SYMS.filter(s => eff(e.cur, s)).map(s => [s, eff(e.cur, s)]);
      const done = e.t <= now - 15 * 6e4, r = done && e.imp === 'high' ? await react(e) : null;
      events.push({ t: e.t, cur: e.cur, title: e.title, imp: e.imp, fc: e.fc, pv: e.pv, ac: e.ac || '', kind: k, pol, aff, done: e.t <= now, react: r });
    }
    const syms = SYMS.filter(allowed), list = [];
    for (const s of syms) { try { const b = await bias(s); if (b) list.push(b); } catch (e) { log('today ' + s + ': ' + ((e && e.message) || e)); } }
    const rows0 = (await db.q("SELECT id,sym,src,dir,sc,st,rec,feat,created_at FROM signals WHERE st<>'closed' AND sym = ANY($1) ORDER BY created_at DESC LIMIT 40", [SYMS])).rows;
    const dd = LAB.dupMark(rows0.map(x => x.rec)), rows = rows0.filter(x => !dd.has(x.rec) && !LAB.badRec(x.rec)).slice(0, 30);   // takror va mantiqsiz setaplar gʻoya sifatida koʻrsatilmaydi
    const ideas = rows.map(x => ({ id: x.id, sym: x.sym, src: x.src, dir: x.dir, sc: x.sc, st: x.st, e: x.rec && x.rec.e, sl: x.rec && x.rec.sl, sl0: x.rec && x.rec.sl0, t1: x.rec && x.rec.t1, el: x.feat && x.feat.el, eh: x.feat && x.feat.eh, mk: !!(x.rec && x.rec.opened != null && x.rec.opened === x.rec.created), eng: (x.rec && x.rec.eng) || null, pl: (x.rec && x.rec.pl) || null, kd: (x.rec && x.rec.kd) || null, L: x.rec && x.rec.L != null ? x.rec.L : null, lk: x.rec && x.rec.lk != null ? x.rec.lk : null, t3: x.rec && x.rec.t3, fl: (x.rec && x.rec.fl) || {}, at: +new Date(x.created_at), dp: (LAB.INS[x.sym] || {}).dp || 2 }));
    for (const b of list) { const p = ideas.filter(x => x.sym === b.sym && x.pl), i = p.find(x => x.kd === 'lv') || p[0]; b.setup = i ? { id: i.id, dir: i.dir, sc: i.sc, st: i.st, src: i.src, kd: i.kd } : null; b.news = news ? news.risk(b.sym, now + 60 * 6e4) || news.risk(b.sym, now) : null; }
    const next = (news ? news.st.ev : []).find(e => e.t > now && SYMS.some(s => eff(e.cur, s))) || null;   // faqat oltinga taʼsir qiladigani
    return { at: now, ses: LAB.sessAt(new Date(now), false, 'XAUUSD'), next: next && { t: next.t, cur: next.cur, title: next.title }, events, bias: list, ideas, newsErr: news ? news.st.err : '' };
  }
  async function get() {
    if (cache && Date.now() - cache.at < 60e3) return cache;
    if (!busy) busy = build().then(r => { cache = r; return r; }).finally(() => { busy = null; });
    return busy;
  }
  return { get };
}
module.exports = { make, eff, kind, NEG };
