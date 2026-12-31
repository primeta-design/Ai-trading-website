'use strict';
/* AI sahifasidagi Claude suhbati: savol ham, javob ham saytda. Ikki yoʻl bor:
   1) oʻz tarifi (lib/cc.js) — API kalitsiz, faqat Claude hisobini ulagan egasining oʻziga;
   2) API kalit — hamma foydalanuvchiga, egasi hisobidan.
   Kalit: egasi uni AI sahifasida bir marta kiritadi (bazada shifrlangan holda, KV `aikey`) yoki Railway → Variables → ANTHROPIC_API_KEY. Saytdagisi ustun. Kalit hech qachon brauzerga qaytarilmaydi — faqat oxirgi 4 belgisi egasiga.
   Savolga hamma strategiya tahlili, robot holati va yangiliklar qoʻshib yuboriladi (assets/claude.js). Skalping va «BUY yoki SELL» savollarida javobdan oldin tasdiqlar jadvali chiqadi (lib/conf.js) — uni Claude emas, sayt hisoblaydi. Savdo ocholmaydi, faqat yozadi va chizadi.
   Xarajat nazorati: bitta foydalanuvchiga kuniga AI_DAILY ta savol (60) va hamma uchun kuniga AI_BUDGET dollar (3). Modellar: AI_MODEL (oddiy savol) va AI_MODEL_DEEP («Chuqur»). */
const CL = require('../assets/claude.js'), ANS = require('../assets/ans.js'), LN = require('../assets/lines.js'), { brief, checked, robot, ideas, iso } = require('./brief');
const day = t => new Date(t).toISOString().slice(0, 10), clip = (s, n) => String(s == null ? '' : s).slice(0, n);

function make({ key = '', base = '', model = '', deep = '', perUser = 60, perDay = 3, perSub = 200, cc = null, db, S, analyze, scan, site, idea = null, today, log = console.log, fetch: F = globalThis.fetch }) {
  const ENV = String(key || '').trim(), M1 = CL.MD[model] ? model : 'claude-haiku-5-5', M2 = CL.MD[deep] ? deep : 'claude-sonnet-5-6', st = { key: ENV, src: ENV ? 'env' : '', err: '', at: 0, last: '' }, O = (k = st.key) => ({ fetch: F, base: base || CL.BASE, headers: { 'x-api-key': k } }); let U = null, busy = false;
  /* kunlik hisob: {d, n — savollar, c — $, u: {foydalanuvchi: savollar}, s — oʻz tarifi bilan berilgan savollar} */
  async function use() { const d = day(Date.now()); if (!U || U.d !== d) U = (await db.kvGet('ai:' + d)) || { d, n: 0, c: 0, u: {} }; return U; }
  const code = e => (e && e.name === 'AbortError' ? 'stop' : e && (e.s === 401 || e.s === 403) ? 'key' : e && e.s === 400 && /credit|balance/i.test(e.m) ? 'credit' : e && e.s === 429 ? 'rate' : e && e.s ? 'busy' : 'net');
  const note = c => { if (c === 'key' || c === 'credit') { if (st.err !== c) log('Claude: ' + (c === 'key' ? 'kalit qabul qilinmadi' : 'API hisobida mablagʻ yoʻq')); st.err = c; st.at = Date.now(); } };
  /* yoqilganmi: kalit bor va oxirgi 5 daqiqada rad etilmagan */
  const on = () => !!st.key && !(st.err && Date.now() - st.at < 3e5), view = async (own, uid) => ({ ai: on() || (cc && cc.on(uid)) ? 1 : 0, ...(own ? { cc: cc ? { ...cc.view(uid), n: (await use()).s || 0 } : { ok: 0, on: 0 }, aie: st.key ? st.err : 'none', aik: st.key ? [st.src, st.key.slice(-4)] : null, aiu: st.key ? (({ n, c }) => [n, Math.round(c * 1e4) / 1e4])(await use()) : null, aix: st.last } : {}) });
  /* saqlangan kalit (boʻlmasa — ANTHROPIC_API_KEY) va uni bepul tekshirish: server ishga tushganda */
  async function load() { let k = ''; try { k = (S && S.unseal(await db.kvGet('aikey'))) || ''; } catch (e) { } Object.assign(st, { key: k || ENV, src: k ? 'site' : ENV ? 'env' : '', err: '' }); }
  async function check() { await load(); if (!st.key) return; try { const o = O(), r = await F(o.base + 'models?limit=1', { headers: { ...o.headers, 'anthropic-version': CL.VERS }, signal: AbortSignal.timeout(15e3) }); if (!r.ok) throw await CL.fail(r); st.err = ''; log('Claude: kalit ishlayapti, AI sahifasi yoqildi'); } catch (e) { note(code(e)); } }
  /* kalit va hisobdagi mablagʻni eng kichik savol bilan tekshirish (≈$0.0001) → '' yoki xato kodi */
  async function probe(k) { try { await CL.stream({ ...O(k), signal: AbortSignal.timeout(25e3) }, { model: M1, max_tokens: 1024, output_config: { effort: 'low' }, messages: [{ role: 'user', content: 'Reply with one word: ok' }] }, () => { }); return ''; } catch (e) { return e && e.name === 'TimeoutError' ? 'net' : code(e); } }
  /* egasi kalitni sahifada kiritadi: qabul qilinmagan yoki tekshirib boʻlmagan kalit saqlanmaydi; mablagʻ yoʻq boʻlsa saqlanadi va shu aytiladi. '' — ishlayapti */
  async function setKey(v) {
    const k = String(v || '').trim(); if (!/^sk-ant-[\w-]{16,400}$/.test(k)) return 'bad'; const c = await probe(k); if (c === 'key' || c === 'net') return c;
    await db.kvSet('aikey', S.seal(k)); Object.assign(st, { key: k, src: 'site', err: c === 'credit' ? c : '', at: Date.now() }); log('Claude: kalit saytda saqlandi' + (c ? ` (${c})` : ', AI sahifasi yoqildi')); return c === 'credit' ? c : '';
  }
  async function dropKey() { await db.kvDel('aikey'); await load(); log('Claude: saytdagi kalit oʻchirildi'); }
  async function recheck() { if (!st.key) return 'none'; const c = await probe(st.key); st.err = c === 'key' || c === 'credit' ? c : ''; st.at = Date.now(); return c; }
  /* savolga qoʻshiladigan maʼlumot. Bittasi olinmasa — qolganlari bilan javob beriladi */
  async function data(uid = null) { const [f, n, l, t, v, L] = await Promise.all([analyze.get(), site.now(), site.list(), today.get(), idea && idea.view(uid), idea && idea.list(uid)].map(p => Promise.resolve(p).catch(() => null))); return { f, analysis: f && brief(f), robot: n && l ? robot(n, l) : null, ideas: ideas(v, L), news: t && t.ev ? t.ev.map(e => ({ utc: iso(e.t / 1e3), title: e.title, strong: !!e.hi, forecast: e.fc || null, previous: e.pv || null, actual: e.ac || null, gold_moved_pips_15min: e.rx })) : [] }; }

  /* skalping savoli boʻlsa — tasdiqlar jadvali sahifaga darhol ketadi, Claude esa uni takrorlamaydi */
  const table = (x, D, w) => { const k = ANS.conf(x.q, x.m) ? ANS.card(D.f) : null; if (k) w({ k }); return !!k; };
  /* javobdagi savdo rejalari — hisobga olinadigan signal (lib/idea.js); sahifaga qatorlari boradi */
  const plans = async (x, L, w) => { if (!idea || !Array.isArray(L) || !L.length) return; try { const g = await idea.take(x.uid, L); if (g.length) w({ g }); } catch (e) { log('AI gʻoyasi: ' + ((e && e.message) || e)); } };
  /* oxirgi shamlar: M15 — 16 soat, H1 — 3 kun, H4 — 1 hafta, D1 — 1 oy */
  async function candles() { const N = { M15: 64, H1: 72, H4: 42, D1: 30 }, V = await Promise.all(Object.keys(N).map(k => scan.bars(k).catch(() => []))), o = {}; Object.keys(N).forEach((k, i) => { if (V[i].length) o[k] = V[i].slice(-N[k]).map(b => [iso(b.t), b.o.toFixed(2), b.h.toFixed(2), b.l.toFixed(2), b.c.toFixed(2)].join()).join('\n'); }); return o; }
  const pics = L => (Array.isArray(L) ? L : []).filter(b => typeof b === 'string' && /^[A-Za-z0-9+/=]{100,}$/.test(b)).slice(0, 4).map(b => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b } })), old = (h, n) => (Array.isArray(h) ? h : []).filter(q => q && q.x).slice(-8).map(q => ({ r: q.r === 'a' ? 'a' : 'u', x: clip(q.x, n) }));
  /* oʻz tarifi bilan: bitta savol — bitta ishga tushirish; tarif limiti, muddati yoki kirish muammosi chiqsa — sababi aytiladi (API kalit boʻlsa, u javob beradi) */
  async function sub(x, w, signal) {
    const u = await use(); if ((u.s || 0) >= perSub) return 'limit'; if (busy) return 'wait'; busy = true; u.s = (u.s || 0) + 1; let sent = '', cur = '', at = 0; const t0 = Date.now(), put = () => { if (cur !== sent) { at = Date.now(); w({ x: sent = cur }); } };
    try {
      const [D, K] = await Promise.all([data(x.uid), candles()]), tb = table(x, D, w), text = `${CL.context({ ...D, table: tb, now: Date.now(), tz: x.tz, lang: x.lang, bal: x.bal, candles: K, past: old(x.h, 2000) })}\n<question>\n${clip(x.q, 4000) || 'Analyse the attached screenshot.'}\n</question>`;
      const r = await cc.run({ model: x.deep ? 'opus' : 'sonnet', effort: 'medium', system: CL.SYSB, content: [...pics(x.img), { type: 'text', text }], signal, on: v => { if (v.x == null) return w({ s: v.st || 'think' }); cur = CL.split(v.x).x; if (Date.now() - at > 80) put(); } }), z = CL.split(r.x);
      if (z.x) cur = z.x; put(); if (z.J) { const L = LN.draws(z.J.items, D.f && D.f.p); if (L.length) w({ d: L, tf: CL.TFS.includes(z.J.timeframe) ? z.J.timeframe : '' }); if (!r.er) await plans(x, z.J.ideas, w); }
      log(`Claude (oʻz tarifi): ${r.md || '?'}, ${((Date.now() - t0) / 1e3).toFixed(1)} s${r.er ? ', ' + r.er : ''}`); if (!r.er) w({ c: 0, src: r.src, md: r.md }); else if (r.er !== 'stop') u.s--; return r.er === 'sublimit' ? { e: r.er, at: r.at } : r.er;
    } finally { busy = false; db.kvSet('ai:' + u.d, u).catch(() => {}); }
  }

  /* x: {uid, q, m — saytdagi savdo turi (d | s), h: [{r: 'u' | 'a', x}], img: [base64 JPEG], deep, lang, tz, bal}; w — sahifaga bitta qator (JSON): {x — matn shu paytgacha}, {k — tasdiqlar jadvali}, {s — asbob}, {d, tf — chizma}, {g — hisobga olingan gʻoyalar}, {c, src, md — yakun}, {e — xato kodi} */
  async function ask(x, w, signal) {
    if (cc && cc.on(x.uid)) { const e = await sub(x, w, signal); if (!e || !on() || !['sublimit', 'auth', 'plan'].includes(e.e || e)) return e ? w(e.e ? e : { e }) : undefined; }
    const u = await use(), mine = u.u[x.uid] || 0; if (!on()) return w({ e: 'off' }); if (mine >= perUser || u.c >= perDay) return w({ e: 'limit' }); u.n++; u.u[x.uid] = mine + 1;
    const m = x.deep ? M2 : M1, D = await data(x.uid), tb = table(x, D, w), H = old(x.h, 3000).map(q => ({ role: q.r === 'a' ? 'assistant' : 'user', content: q.x })); while (H.length && H[0].role !== 'user') H.shift(); let sent = '', cur = '', at = 0, items = [], done = false, t0 = Date.now();
    const img = pics(x.img);
    const exec = async (name, a) => {
      if (name === 'get_candles') { const k = CL.TFS.includes(a.timeframe) ? a.timeframe : 'H1', n = Math.max(10, Math.min(300, Math.round(+a.count) || 100)); return { t: 'time,open,high,low,close\n' + (await scan.bars(k)).slice(-n).map(b => [iso(b.t), b.o.toFixed(2), b.h.toFixed(2), b.l.toFixed(2), b.c.toFixed(2)].join()).join('\n') }; }
      if (name === 'check_price') return +a.price > 0 ? { t: JSON.stringify(checked(await analyze.check(+a.price))) } : { t: 'price is required', err: 1 };
      if (name === 'draw_on_chart') { if (!done && Array.isArray(a.ideas) && a.ideas.length) { done = true; await plans(x, a.ideas, w); } const L = LN.draws(a.items, D.f && D.f.p); if (!L.length) return { t: 'Nothing was drawn: every item needs a type and a real price (and time1/time2 for trendlines and ranges).', err: 1 }; items = a.add ? items.concat(L).slice(-40) : L; w({ d: items, tf: CL.TFS.includes(a.timeframe) ? a.timeframe : '' }); return { t: `Drawn ${L.length} of ${a.items.length} items.` }; }
      return { t: 'Unknown tool', err: 1 };
    };
    try {
      const r = await CL.chat({ ...O(), signal, model: m, messages: [...H, { role: 'user', content: [...img, { type: 'text', text: CL.context({ ...D, table: tb, now: Date.now(), tz: x.tz, lang: x.lang, bal: x.bal }) }, { type: 'text', text: clip(x.q, 4000) || 'Analyse the attached screenshot.' }] }], exec, on: v => { if (v.st) w({ s: v.st }); else { cur = v.x; if (Date.now() - at > 80) { at = Date.now(); w({ x: sent = cur }); } } } });
      if (r.x !== sent) w({ x: r.x }); w({ c: Math.round(r.c * 1e5) / 1e5, src: r.src, md: m, ...(r.er ? { e: r.er } : {}) }); st.err = st.last = ''; u.c += r.c; log(`Claude: ${m}, ${r.n} soʻrov, $${r.c.toFixed(4)}, ${((Date.now() - t0) / 1e3).toFixed(1)} s`);
    } catch (e) { const c = code(e); note(c); if (cur !== sent) w({ x: cur }); if (c !== 'stop') { u.u[x.uid]--; u.n--; st.last = `${(e && e.s) || c}: ${clip(e && (e.m || e.message), 160)}`; log('Claude xatosi: ' + st.last); } w({ e: c }); } finally { db.kvSet('ai:' + u.d, u).catch(() => {}); }
  }
  return { on, view, check, setKey, dropKey, recheck, ask, data };
}
module.exports = { make };
