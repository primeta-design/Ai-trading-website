'use strict';
// AI treyding — 24/7 server (Railway): sayt, kirish tizimi, narx keshi, robot, Telegram bot.
const express = require('express'), path = require('path'), fs = require('fs');
const ANS = require('./assets/ans.js'), db = require('./lib/db'), S = require('./lib/sec'), AUTH = require('./lib/auth'), MKT = require('./lib/market'), BRAIN = require('./lib/brain'), SC = require('./lib/sc'), SITE = require('./lib/site'), PATH = require('./lib/path'), BOT = require('./lib/bot'), TG = require('./lib/tg'), OANDA = require('./lib/oanda'), NEWS = require('./lib/news'), KEYHIST = require('./lib/keyhist'), IDEA = require('./lib/idea'), IDEAHIST = require('./lib/ideahist'), BTEST = require('./lib/btest'), FORECAST = require('./lib/forecast'), TODAY = require('./lib/today'), STRAT = require('./lib/strat'), STRATLAB = require('./lib/stratlab'), SCAN = require('./lib/scan'), ANALYZE = require('./lib/analyze'), { brief, checked } = require('./lib/brief'), BOARD = require('./lib/board'), AI = require('./lib/ai'), CC = require('./lib/cc');
const ROOT = __dirname, PORT = +process.env.PORT || 8080, SYM = 'XAUUSD';
const VER = ((fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/aitt-v(\d+)/) || [])[1]) || '';
const log = (...a) => console.log(new Date().toISOString().slice(5, 19).replace('T', ' '), ...a);
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

async function main() {
  await db.init();
  let secret = process.env.APP_SECRET;
  if (secret) { const fp = S.sha('fp:' + secret), old = await db.kvGet('key_fp'); if (old && old !== fp) log('DIQQAT: APP_SECRET oʻzgargan — 2FA yoqilganlar uni qayta yoqishi kerak boʻladi.'); if (old !== fp) await db.kvSet('key_fp', fp); }
  else { secret = await db.kvGet('app_secret'); if (!secret) { secret = S.token(32); await db.kvSet('app_secret', secret); } }
  S.setKey(secret);

  // ---------- maʼlumot manbalari ----------
  const tg = process.env.TG_TOKEN ? TG.make({ token: process.env.TG_TOKEN, db, log }) : null;
  const news = NEWS.make({ log }); news.refresh(true).catch(() => {}); setInterval(() => news.refresh().catch(() => {}), 10 * 60e3).unref();
  const oanda = process.env.OANDA_TOKEN ? OANDA.make({ token: process.env.OANDA_TOKEN.trim(), env: process.env.OANDA_ENV || 'practice' }) : null;
  let tdSave = 0; const tdInit = await db.kvGet('td_budget');
  const mk = MKT.make({ key: process.env.TD_KEY, daily: +process.env.TD_DAILY || 800, perMin: +process.env.TD_PER_MIN || 8, log, init: tdInit, oanda,
    onCount: v => { if (Date.now() - tdSave > 3e4 || v.n % 10 === 0) { tdSave = Date.now(); db.kvSet('td_budget', v).catch(() => {}); } } });

  // ---------- robot (Day trade va Skalping), signal yoʻli, sayt maʼlumoti, Telegram ----------
  const bot = BOT.make({ tg, db, mk, news, log }), goldPlan = String((await db.kvGet('gold_plan')) || 'q');   // chiqish rejasi: q — +30 pips da SL +10 ga (foyda qulflanadi)
  const both = f => async x => { site.touch(); await f(x); };
  const brain = BRAIN.make({ db, mk, news, log, watch: [SYM], plan: () => goldPlan, onNew: both(bot.onNew), onResult: both(bot.onResult), onLock: both(bot.onLock), onLevel: bot.onLevel, onSkip: both(bot.onSkip), onDigest: bot.onDigest, onBreak: (x, t, now) => sc.brk(x, t, now) });
  const { LAB, TREND } = brain, sc = SC.make({ db, mk, LAB, TREND, news, log, onNew: both(bot.scNew), onStep: both(bot.scStep) });
  const forecast = FORECAST.make({ db, mk, oanda, news, curOf: s => NEWS.CUR[s] || ['USD'], FC: brain.FC, LAB, TREND, log, watch: () => [SYM] });
  const way = PATH.make({ db, mk, oanda, LAB, start: SITE.START, log, onSave: () => { site.touch(); idea.touch(); } });
  const site = SITE.make({ db, LAB, TREND, path: way, ver: VER, log, keys: () => brain.keyView(SYM), price: () => { const v = brain.st.lvl[SYM]; return v && v.p != null ? { p: v.p, at: v.at } : null; }, fc: L => forecast.line(SYM, L), src: () => mk.provider().name, beat: () => (brain.st.sc ? brain.st.sc.at : null) });
  bot.bind({ brain, site, forecast, strat: { changes: m => strat.changes(SYM, m), name: id => strat.name(id) }, idea: { list: u => idea.list(u), sum: L => idea.sum(L) } });
  // «Bugun» sahifasi; strategiyalar laboratoriyasi (roʻyxatdagi har bir strategiya har kuni tarixda sinaladi); oʻz strategiyamizning 2024-yildan backtesti
  const today = TODAY.make({ mk, news, LAB, TREND, brief: () => forecast.brief(SYM), log }), strat = STRATLAB.make({ db, mk, oanda, LAB, log, list: () => [SYM] }), scan = SCAN.make({ mk, G: brain, strat, log });
  // AI signallari: bot topgani, Claude suhbatda bergani va grafikdagi SMC rejasi — foizi, tasdigʻi, isboti va natijasi bilan (lib/idea.js); foizlar tarixi — lib/ideahist.js
  const ih = IDEAHIST.make({ db, oanda, G: brain, log }), idea = IDEA.make({ db, mk, G: brain, scan, ih, news, keys: () => brain.keyView(SYM), start: SITE.START, log, onNew: bot.aiNew, onStep: bot.aiStep });
  // AI sahifasi: hamma strategiya bilan tahlil, Claude chizadigan taxta va Claude ulagichi (oʻz Claude hisobidan). Ulagich yuklanmasa ham sayt ishlayveradi
  const analyze = ANALYZE.make({ G: brain, scan, price: () => brain.st.lvl[SYM], keys: () => brain.keyView(SYM), news, log }), board = BOARD.make({ db, S });
  let mcp = null; try { mcp = require('./lib/mcp').make({ board, analyze, scan, site, ver: VER, log }); } catch (e) { log('Claude ulagichi ishga tushmadi: ' + ((e && e.message) || e)); }
  // Sahifaning oʻzida Claude javobi: egasiga — oʻz Claude tarifi bilan (lib/cc.js), hammaga — API kalit boʻlsa; ikkalasi ham boʻlmasa — faqat bepul tezkor tahlil
  const cc = CC.make({ db, S, log, base: process.env.CLAUDE_BASE }); cc.start();
  const ai = AI.make({ cc, key: process.env.ANTHROPIC_API_KEY, base: process.env.ANTHROPIC_BASE, model: process.env.AI_MODEL, deep: process.env.AI_MODEL_DEEP, perUser: +process.env.AI_DAILY || 60, perDay: +process.env.AI_BUDGET || 3, db, S, analyze, scan, site, idea, today, log }); ai.check();
  const hist = KEYHIST.make({ db, oanda, LAB, TREND, log }), bt = BTEST.make({ db, oanda, hist, ZONE: brain.ZONE, log }), histRun = async n => { if (await hist.start() === -1 && n < 30) return setTimeout(() => histRun(n + 1), 12e4).unref(); if ((await bt.start() === -1 || await ih.start() === -1) && n < 30) setTimeout(() => histRun(n + 1), 3e5).unref(); };

  // ---------- kirish tizimi va sozlamalar ----------
  const notify = async t => { if (tg && tg.me()) for (const r of (await db.q("SELECT t.chat_id FROM tg t JOIN users u ON u.id=t.user_id WHERE u.role='owner'")).rows) await tg.send(r.chat_id, t); };
  const auth = AUTH.make({ db, notify: t => notify(t).catch(() => {}), log }); await auth.bootstrap();
  /* foydalanuvchi sozlamalari: users.prefs (balans va risk v72 gacha docs jadvalida edi — boʻlmasa oʻshandan olinadi) */
  async function cfg(u, p = u.prefs || {}) {
    const v = p.bal == null ? ((await db.q("SELECT data->'set'->'v'->'v' AS v FROM docs WHERE user_id=$1", [u.id])).rows[0] || {}).v : null, m = bot.money.of(p, v);
    return { bal: m.bal || null, risk: m.risk, acct: m.acct === 'USC' ? 'USC' : 'USD', dt: p.dt !== false, sk: p.sk === true, zn: p.zn !== false, ai: p.ai !== false, lang: p.lang || 'uz' };
  }
  const ACT = Object.assign({}, auth.ACT, {
    me: { need: 'full', fn: async x => { const r = await auth.ACT.me.fn(x); if (r.ok) Object.assign(r, { cfg: await cfg(x.u), v: VER }); return r; } },
    now: { need: 'full', fn: async ({ u }) => Object.assign({ ok: true }, await site.now(), { a: await idea.view(u.id).catch(() => null) }, await board.mark(u.id), await ai.view(u.role === 'owner', u.id)) },   // «Trade» sahifasi (har 3 soniyada); a — AI signallari; bv — Claude taxtasi oxirgi oʻzgargan, cu — Claude oxirgi murojaat qilgan vaqt; ai — sahifaning oʻzida Claude javobi yoqilganmi
    sigs: { need: 'full', fn: async ({ u }) => { const [a, v] = await Promise.all([idea.list(u.id), idea.view(u.id)]); return Object.assign({ ok: true }, await site.list(), { ai: a, ak: v.k }); } },   // «Signal» sahifasi: START dan beri hamma signal
    sig: { need: 'full', rl: ['sig', 600, 6e5], fn: async ({ b, u }) => { const id = Math.floor(+b.id); if (!(id > 0 && id < 2e9) || !['d', 's', 'a'].includes(b.m)) return { ok: false, err: 'bad' }; const r = await site.one(b.m, id, u.id); return r ? { ok: true, sig: r } : { ok: false, err: 'none' }; } },   // bitta signalning narx yoʻli
    today: { need: 'full', fn: async () => Object.assign({ ok: true }, await today.get()) },               // «Bugun» sahifasi
    scan: { need: 'full', fn: async ({ b }) => { const [v, f] = await Promise.all([scan.get(b.m === 's' ? 's' : 'd'), analyze.get().catch(() => null)]); return Object.assign({ ok: true }, v, { xz: f ? (f.rz || []).map(x => ({ L: x.L, ...x.k })) : [] }); } },   // «Trade» grafigi: trend, indikatorlar, darajalar va hozir signal berayotgan strategiyalar (faqat maʼlumot)
    analyze: { need: 'full', rl: ['anl', 240, 6e5], fn: async ({ b }) => { if (b.p != null) { if (!(+b.p > 0 && +b.p < 1e6)) return { ok: false, err: 'bad' }; const c = await analyze.check(+b.p); return b.ai ? { ok: true, ai: checked(c) } : { ok: true, chk: c }; } const f = await analyze.get(); return b.ai ? { ok: true, ai: brief(f) } : Object.assign({ ok: true }, f); } },   // AI sahifasi: hamma strategiya bilan tahlil; p — bitta narxni tekshirish; ai — Claude uchun matn
    ai_data: { need: 'full', rl: ['aid', 120, 6e5], fn: async () => { const { f, analysis, robot, news } = await ai.data(); return { ok: true, analysis, robot, news, k: ANS.card(f) }; } },   // oʻz kaliti bilan brauzerdan soʻraydiganlar uchun: Claudeʼga qoʻshiladigan maʼlumot
    idea_add: { need: 'full', rl: ['idea', 60, 36e5], fn: async ({ b, u }) => ({ ok: true, L: await idea.take(u.id, b.L) }) },   // oʻz kaliti bilan brauzerdan soʻraydiganlar: Claude bergan gʻoya hisobga olinadi
    ai_key: { need: 'owner', rl: ['aik', 30, 36e5], fn: async ({ b, u, req }) => { const er = typeof b.k === 'string' ? await ai.setKey(b.k) : b.del === true ? (await ai.dropKey(), '') : await ai.recheck(); if (b.k || b.del) db.audit(u.id, b.del ? 'ai.key.del' : 'ai.key.set', er || 'ok', req.ip); return { ok: true, er, ...(await ai.view(true, u.id)) }; } },   // Claude API kaliti: k — saqlash, del — oʻchirish, boʻsh — qayta tekshirish
    cc_login: { need: 'owner', rl: ['ccl', 30, 36e5], fn: async () => ({ ok: true, ...(await cc.login()) }) },   // oʻz Claude tarifini ulash: Anthropicʼning kirish havolasi
    cc_code: { need: 'owner', rl: ['ccc', 30, 36e5], fn: async ({ b, u, req }) => { const er = await cc.code(b.code, u.id); db.audit(u.id, 'claude.link', er || 'ok', req.ip); return { ok: true, er, why: er ? cc.st.why : '', ...(await ai.view(true, u.id)) }; } },
    cc_stop: { need: 'owner', fn: async () => { cc.stop(); return { ok: true }; } },
    cc_drop: { need: 'owner', fn: async ({ u, req }) => { await cc.drop(); db.audit(u.id, 'claude.unlink', null, req.ip); return { ok: true, er: '', ...(await ai.view(true, u.id)) }; } },
    board: { need: 'full', fn: async ({ u }) => Object.assign({ ok: true }, await board.get(u.id)) },   // Claude ilovasi chizgan chizmalar va xulosalar
    board_clear: { need: 'full', fn: async ({ u }) => { await board.clear(u.id); return { ok: true }; } },
    mcp_link: { need: 'full', rl: ['mcpl', 30, 36e5], fn: async ({ b, u, req }) => { if (!mcp) return { ok: false, err: 'server' }; return { ok: true, url: `https://${req.get('host')}/mcp/${await board.link(u.id, b.fresh === true)}`, used: (await board.get(u.id)).u || 0 }; } },   // shaxsiy ulanish havolasi
    bt: { need: 'full', fn: async () => Object.assign({ ok: true }, await bt.view(), { a: ih.done() ? ih.rows() : null }) },   // «Strategiyalar»: oʻz strategiyamiz va AI signallari tarixi
    strats: { need: 'full', fn: async ({ b }) => { const m = b.mode === 's' ? 's' : 'd', [rep, chg] = await Promise.all([strat.get(SYM, m), strat.changes(SYM, m)]); return { ok: true, mode: m, rep, chg, next: rep && rep.at ? rep.at + STRATLAB.FRESH : 0, st: strat.status(), cat: b.cat ? STRAT.catalog() : undefined }; } },   // roʻyxatdagi hamma strategiya: natija, oldingi sinovdan farqi, keyingi sinov vaqti
    strats_run: { need: 'owner', rl: ['srun', 12, 36e5], fn: async ({ b }) => { strat.queue(SYM, b.mode === 's' ? 's' : 'd'); return { ok: true }; } },
    prefs: { need: 'full', rl: ['prefs', 200, 36e5], fn: async ({ b, u }) => {
      const p = {}; for (const k of ['dt', 'sk', 'zn', 'ai', 'lot']) if (typeof b[k] === 'boolean') p[k] = b[k];
      if (['uz', 'en', 'ru'].includes(b.lang)) p.lang = b.lang; if (['USD', 'USC'].includes(b.acct)) p.acct = b.acct; if (+b.bal > 0 && +b.bal < 1e9) p.bal = Math.round(+b.bal * 100) / 100; if (+b.risk >= .1 && +b.risk <= 20) p.risk = Math.round(+b.risk * 100) / 100;
      if (typeof b.tz === 'string' && b.tz.length < 60) { try { new Intl.DateTimeFormat('en', { timeZone: b.tz }); p.tz = b.tz; } catch (e) {} }
      await db.q('UPDATE users SET prefs = prefs || $2::jsonb WHERE id=$1', [u.id, JSON.stringify(p)]); return { ok: true, cfg: await cfg(u, Object.assign({}, u.prefs || {}, p)) }; } },
    tg_link: { need: 'full', rl: ['tgl', 20, 36e5], fn: async ({ u }) => {
      if (!tg) return { ok: false, err: 'notg' }; if (!tg.me()) return { ok: false, err: 'tgdown', msg: tg.err() };
      const code = S.newCode(8); await db.kvSet('tgc:' + code, { uid: u.id, exp: Date.now() + 15 * 60e3 }); return { ok: true, code, bot: tg.me().username, link: `https://t.me/${tg.me().username}?start=${code}` }; } },
    tg_status: { need: 'full', fn: async ({ u }) => ({ ok: true, on: !!tg, bot: tg && tg.me() ? tg.me().username : null, err: tg ? tg.err() : '', n: (await db.q('SELECT 1 FROM tg WHERE user_id=$1', [u.id])).rows.length }) },
    tg_unlink: { need: 'full', fn: async ({ u }) => { await db.q('DELETE FROM tg WHERE user_id=$1', [u.id]); return { ok: true }; } },
  });

  // ---------- veb-server ----------
  // tashqi manbalar: shriftlar (Google) va AI sahifasi (api.anthropic.com — foydalanuvchining oʻz kaliti bilan, toʻgʻridan-toʻgʻri brauzerdan)
  const app = express(); app.disable('x-powered-by'); app.set('trust proxy', 1);
  const CSP = ["default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' https://fonts.gstatic.com", "img-src 'self' data: blob:", "connect-src 'self' https://api.anthropic.com", "worker-src 'self'", "manifest-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'self'"].join('; ');
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'SAMEORIGIN', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'Content-Security-Policy': CSP });
    if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000'); next();
  });
  // Holat (shaxsiy maʼlumotsiz): ?s=1 — sayt hisobi, darajalar va toʻsiq; ?s=2 — qoida tarixi (&l=1 — qatorlari bilan); ?s=3 — AI signallari tarixi
  app.get('/healthz', async (req, res) => {
    const o = { ok: true, v: VER }, q = req.query;
    if (q.s === '1') { try { const n = await Promise.race([site.now(), new Promise(r => setTimeout(() => r(null), 2500))]); if (n) Object.assign(o, { cc: cc.st.ver, start: n.start, live: n.live, src: n.src, stop: n.stop.k, sum: { ...n.sum, a: idea.sum((await idea.list(0)).filter(r => r.src !== 'c')) }, open: { d: !!n.open.d, s: !!n.open.s }, idea: { at: idea.st.v ? idea.st.v.t : 0, act: idea.st.act.length, err: idea.st.err || undefined }, lv: n.lv && [...n.lv.u, ...n.lv.d].map(x => [x.L, x.z ? x.z.ok.join('') : null]), fc: !!n.fc, hb: n.hb, news: news.st.all.length || news.st.err || 0, err: brain.status().err || undefined }); } catch (e) { o.err = String((e && e.message) || e).slice(0, 120); } }
    if (q.s === '2') Object.assign(o, { hist: hist.view(), plans: Object.fromEntries(['q', 'b', 'p'].map(k => [k, SC.sum(hist.list(k))])) }, q.l === '1' ? { rows: hist.list('q').map(r => [r.t / 1e3, r.s, r.L, r.age, r.e, r.sl0, r.t1, r.t3, r.p, r.res, r.xt / 1e3].join(',')) } : {});
    if (q.s === '3') o.ih = ih.view();
    res.json(o);
  });
  app.get('/assets/config.js', (req, res) => res.type('application/javascript').set('Cache-Control', 'no-store').send('window.AITT_SERVER=1;'));
  const stat = (dir, long) => express.static(path.join(ROOT, dir), { index: false, setHeaders: r => r.setHeader('Cache-Control', long ? 'public, max-age=86400' : 'no-cache') });
  app.use('/assets', stat('assets')); app.use('/icons', stat('icons', 1));
  for (const f of ['sw.js', 'manifest.webmanifest']) app.get('/' + f, (req, res) => res.set('Cache-Control', 'no-cache').sendFile(path.join(ROOT, f)));
  app.get(['/', '/index.html'], (req, res) => res.set('Cache-Control', 'no-cache').sendFile(path.join(ROOT, 'index.html')));

  /* Grafik uchun shamlar (kalitlar serverda qoladi) va joriy narx (1 s kesh) — faqat kirgan foydalanuvchiga */
  app.get('/api/td/:path', wrap(async (req, res) => {
    res.set('Cache-Control', 'no-store'); const u = await auth.session(req, res); if (!u || u.kind !== 'full') return res.status(401).json({ status: 'error', code: 401, message: 'Kirish kerak' });
    if (!auth.limit('td:' + u.id, 240, 60e3)) return res.json({ status: 'error', code: 429, message: 'Juda koʻp soʻrov' });
    try { res.json(await mk.proxy(req.params.path, req.query)); } catch (e) { res.json({ status: 'error', code: (e && e.status) || 500, message: (e && e.message) || 'Xato' }); }
  }));
  app.get('/api/tick', wrap(async (req, res) => {
    res.set('Cache-Control', 'no-store'); const u = await auth.session(req, res); if (!u || u.kind !== 'full') return res.status(401).json({ ok: false });
    if (!auth.limit('tick:' + u.id, 300, 60e3)) return res.status(429).json({ ok: false });
    const v = await mk.tick(LAB.TD[SYM]); res.json(v ? { ok: true, p: v.p, t: v.t, b: v.b, a: v.a } : { ok: false });
  }));
  /* AI sahifasidagi suhbat: javob qator-qator JSON boʻlib oqib keladi (lib/ai.js ask) */
  app.post('/api/ai', express.text({ type: '*/*', limit: '8mb' }), wrap(async (req, res) => {
    res.set('Cache-Control', 'no-store, no-transform'); const o = req.get('origin'); if (o && o.replace(/^https?:\/\//, '') !== req.get('host')) return res.status(403).json({ e: 'origin' }); const u = await auth.session(req, res); if (!u || u.kind !== 'full') return res.status(401).json({ e: 'auth' });
    if (!auth.limit('ai:' + u.id, 30, 6e5)) return res.json({ e: 'rate' }); let b; try { b = JSON.parse(req.body || '{}'); } catch (e) { return res.status(400).json({ e: 'bad' }); } const p = u.prefs || {}, v = await cfg(u, p);
    res.status(200).set({ 'Content-Type': 'application/x-ndjson; charset=utf-8', 'X-Accel-Buffering': 'no' }); res.flushHeaders(); const ctl = new AbortController(), w = x => { if (!res.writableEnded && !res.destroyed) res.write(JSON.stringify(x) + '\n'); }, hb = setInterval(() => w({}), 1e4); res.on('close', () => ctl.abort());
    try { await ai.ask({ uid: u.id, q: b.q, m: b.m === 's' ? 's' : 'd', h: b.h, img: b.img, deep: b.deep === true, lang: ['uz', 'en', 'ru'].includes(b.lang) ? b.lang : v.lang, tz: p.tz, bal: v.bal ? `balance ${v.bal} ${v.acct}, risk ${v.risk}% per trade` : '' }, w, ctl.signal); } catch (e) { log('ai: ' + ((e && e.stack) || e)); w({ e: 'server' }); } finally { clearInterval(hb); w({ end: 1 }); res.end(); }
  }));
  /* Claude ulagichi: havoladagi kalit — foydalanuvchining oʻzi (sessiya kerak emas). Notoʻgʻri kalit — 404 */
  app.all('/mcp/:key', express.text({ type: () => true, limit: '1mb' }), wrap(async (req, res) => {
    res.set('Cache-Control', 'no-store'); const uid = mcp && auth.limit('mcpip:' + req.ip, 600, 60e3) ? await board.user(req.params.key) : null; if (!uid) return res.status(404).json({ error: 'not_found' });
    if (!auth.limit('mcp:' + uid, 120, 60e3)) return res.status(429).json({ error: 'rate_limited' }); if (/"method"\s*:\s*"tools\//.test(req.body || '')) await board.use(uid); await mcp.handle(req, res, uid);   // «ulangan» belgisi: Claude asboblarni soʻraganda, qoʻshish oynasidagi dastlabki tekshiruvda emas
  }));
  app.post('/api/rpc', express.text({ type: '*/*', limit: '4mb' }), wrap(async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const o = req.get('origin'); if (o && o.replace(/^https?:\/\//, '') !== req.get('host')) return res.status(403).json({ ok: false, err: 'origin' });
    let b; try { b = JSON.parse(req.body || '{}'); } catch (e) { return res.status(400).json({ ok: false, err: 'bad' }); }
    const H = Object.prototype.hasOwnProperty.call(ACT, String(b.a || '')) ? ACT[b.a] : null; if (!H) return res.json({ ok: false, err: 'unknown' });
    if (!auth.limit('ip:' + req.ip, 600, 60e3) || (H.rl && !auth.limit(H.rl[0] + ':' + req.ip, H.rl[1], H.rl[2]))) return res.json({ ok: false, err: 'rate' });
    const u = await auth.session(req, res);
    if (H.need === 'pw' && !(u && u.kind === 'pw')) return res.json({ ok: false, err: 'auth' });
    if ((H.need === 'full' || H.need === 'owner') && !(u && u.kind === 'full')) return res.json({ ok: false, err: 'auth' });
    if (H.need === 'owner' && u.role !== 'owner') return res.json({ ok: false, err: 'role' });
    res.json(await H.fn({ b, req, res, u: u || null }));
  }));
  app.use((req, res) => res.status(404).type('text').send('Topilmadi'));
  app.use((e, req, res, next) => { const c = e && e.status >= 400 && e.status < 500 ? e.status : 500; if (c === 500) log('xato:', e && e.stack || e); res.status(c).json({ ok: false, err: c === 413 ? 'big' : c === 500 ? 'server' : 'bad', msg: c === 413 ? 'Soʻrov juda katta' : c === 500 ? 'Server xatosi' : 'Notoʻgʻri soʻrov' }); });

  const srv = app.listen(PORT, () => log(`Server v${VER} ${PORT}-portda ishga tushdi · maʼlumot: ${oanda ? 'OANDA (' + (process.env.OANDA_ENV || 'practice') + ')' : 'Twelve Data'} · Twelve Data zaxira: ${process.env.TD_KEY ? 'bor' : 'yoʻq'} · Telegram: ${tg ? 'bor' : 'yoʻq (TG_TOKEN qoʻshing)'}`));
  if (tg) tg.start().catch(e => log('tg:', e.message));
  await ih.load().catch(e => log('AI signallari tarixi: ' + e.message)); if (process.env.ROBOT !== '0') { brain.start(); sc.start(); idea.start(); way.start(); setTimeout(() => histRun(0), +process.env.HIST_DELAY || 45e3).unref(); }
  if (process.env.FORECAST !== '0') forecast.start(+process.env.FORECAST_DELAY || 15e3);
  if (process.env.STRATS !== '0') strat.start(+process.env.STRATS_DELAY || 90e3);
  setInterval(() => db.q("DELETE FROM sessions WHERE expires_at < now(); DELETE FROM invites WHERE expires_at < now() - interval '30 days'; DELETE FROM kv WHERE k LIKE 'tgc:%' AND updated_at < now() - interval '1 day'; DELETE FROM kv WHERE k LIKE 'ai:%' AND updated_at < now() - interval '40 days'").catch(() => {}), 36e5).unref();
  const bye = () => { log('toʻxtatilmoqda…'); cc.stop(); brain.stop(); sc.stop(); idea.stop(); way.stop(); hist.stop(); ih.stop(); forecast.stop(); if (tg) tg.stop(); srv.close(() => db.end().then(() => process.exit(0))); setTimeout(() => process.exit(0), 5e3).unref(); };
  process.on('SIGTERM', bye); process.on('SIGINT', bye);
  return { app, srv, brain, sc, hist, ih, idea, bt, site, way, bot, mk, tg, auth, forecast, today, strat, scan, analyze, board, ai, cc };
}
if (require.main === module) main().catch(e => { console.error('Ishga tushmadi:', e.message || e); process.exit(1); });
module.exports = { main };
