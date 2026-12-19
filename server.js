'use strict';
// AI treyding tahlilchisi — 24/7 server (Railway). Sayt + kirish tizimi + Twelve Data keshi + robot + Telegram bot.
const express = require('express'), path = require('path'), crypto = require('crypto'), STRAT = require('./lib/strat'), STRATLAB = require('./lib/stratlab');
const db = require('./lib/db'), S = require('./lib/sec'), AUTH = require('./lib/auth'), MKT = require('./lib/market'), BRAIN = require('./lib/brain'), TG = require('./lib/tg'), OANDA = require('./lib/oanda'), NEWS = require('./lib/news'), FEED = require('./lib/feed'), BITSTAMP = require('./lib/bitstamp'), TODAY = require('./lib/today');
const ROOT = __dirname, PORT = +process.env.PORT || 8080;
const log = (...a) => console.log(new Date().toISOString().slice(5, 19).replace('T', ' '), ...a);
const watch = String(process.env.WATCH || 'XAUUSD').toUpperCase().split(/[,\s]+/).filter(Boolean);
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

async function main() {
  await db.init();
  let secret = process.env.APP_SECRET;
  if (secret) { const fp = S.sha('fp:' + secret), old = await db.kvGet('key_fp'); if (old && old !== fp) log('DIQQAT: APP_SECRET oʻzgargan — 2FA yoqilganlar uni qayta yoqishi kerak boʻladi.'); if (old !== fp) await db.kvSet('key_fp', fp); }
  else { secret = await db.kvGet('app_secret'); if (!secret) { secret = S.token(32); await db.kvSet('app_secret', secret); } }
  S.setKey(secret);

  const tg = process.env.TG_TOKEN ? TG.make({ token: process.env.TG_TOKEN, db, log }) : null;
  const ownerChats = async () => (await db.q("SELECT t.chat_id FROM tg t JOIN users u ON u.id=t.user_id WHERE u.role='owner'")).rows.map(r => r.chat_id);
  const notify = async text => { if (!tg || !tg.me()) return; for (const c of await ownerChats()) await tg.send(c, text); };
  const auth = AUTH.make({ db, notify: t => notify(t).catch(() => {}), log });
  await auth.bootstrap();
  let tdSave = 0; const tdInit = await db.kvGet('td_budget');
  const oanda = process.env.OANDA_TOKEN ? OANDA.make({ token: process.env.OANDA_TOKEN.trim(), env: process.env.OANDA_ENV || 'practice' }) : null;
  const news = NEWS.make({ log }); news.refresh(true).catch(() => {}); setInterval(() => news.refresh().catch(() => {}), 10 * 60e3).unref();
  // MT5 koʻprigi: kompyuterdagi MT5 ichidagi AITT_Feed EA shamlarni yuboradi. Kalitni sayt egasi Sozlama → MT5 dan yaratadi (bazada faqat xeshi).
  let brain = null, feedHash = await db.kvGet('feed_key'), feedNew = 0;
  const feedSeed = () => { const w = watch.slice(); if (w.some(x => /^XA[UG]/.test(x))) w.push('EURUSD'); return w; };   // oltin uchun dollar kuchi ham kerak
  async function feedSigs(base) {   // EA grafikda chizadigan faol setaplar
    const rows = (await db.q("SELECT id,src,dir,sc,st,rec,feat FROM signals WHERE sym=$1 AND st<>'closed' ORDER BY created_at DESC LIMIT 6", [base])).rows;
    const dp = INS(base).dp, f = v => v == null || !Number.isFinite(+v) || +v <= 0 ? '0' : (+v).toFixed(dp);
    return rows.map(x => { const r = x.rec || {}, ft = x.feat || {}; return [x.id, x.src, x.dir, x.st, x.sc == null ? -1 : x.sc, f(r.e), f(r.sl), f(r.t1), f(r.t2), f(r.t3), f(ft.el), f(ft.eh)].join(' '); });
  }
  const feed = FEED.make({ log, syms: () => brain ? brain.LAB.TD : {}, seed: feedSeed, sigs: feedSigs });
  const bits = process.env.CRYPTO === 'td' ? null : BITSTAMP.make();
  const mk = MKT.make({ key: process.env.TD_KEY, daily: +process.env.TD_DAILY || 800, perMin: +process.env.TD_PER_MIN || 8, log, init: tdInit, oanda, crypto: bits, feed,
    onCount: v => { if (Date.now() - tdSave > 3e4 || v.n % 10 === 0) { tdSave = Date.now(); db.kvSet('td_budget', v).catch(() => {}); } } });

  // ---------- signal matnlari ----------
  const INS = s => (brain && brain.LAB.INS[s]) || { dp: 2 }, fm = (v, s) => v == null ? '—' : (+v).toFixed(INS(s).dp);
  const esc = TG.esc, rfm = R => (R >= 0 ? '+' : '−') + Math.abs(R).toFixed(2) + 'R';
  const KB = (id, m) => ({ inline_keyboard: [[['in', '✅ Kirdim'], ['no', '❌ Kirmadim'], ['miss', '⏭ Oʻtkazib yubordim']].map(([k, t]) => ({ text: (m === k ? '● ' : '') + t, callback_data: `m:${id}:${k}` }))] });
  function sigText(id, r, f) {
    const s = r.sym, up = r.dir === 'buy';
    return [
      `${up ? '🟢 BUY' : '🔴 SELL'} <b>${s}</b> · ${r.src === 'scalp' ? 'Skalp' : 'Intraday'} · Bal <b>${r.sc == null ? '—' : Math.round(r.sc)}</b>`,
      r.st === 'open' ? `Kirish: <b>${fm(r.e, s)}</b> (hozirgi narx)` : `Kirish (limit): <b>${fm(r.e, s)}</b>${f && f.el != null ? ` · zona ${fm(f.el, s)}–${fm(f.eh, s)}` : ''}`,
      `SL <b>${fm(r.sl, s)}</b> · TP1 <b>${fm(r.t1, s)}</b>${r.t2 != null ? ` · TP2 ${fm(r.t2, s)}` : ''}${r.t3 != null ? ` · TP3 ${fm(r.t3, s)}` : ''}`,
      `${esc(r.model || '')}${f && f.ind ? ` · indikatorlar ${f.ind.n_ok}/${f.ind.n_all}` : ''}`,
      f && f.st && ((f.st.a || []).length || (f.st.o || []).length) ? `Strategiyalar (tarixda isbotlangan): <b>${f.st.b > 0 ? '+' : f.st.b < 0 ? '−' : ''}${Math.abs(f.st.b)}</b> — ${[...(f.st.a || []).map(id => '✅ ' + esc(STRAT.CAT[id] ? STRAT.CAT[id].name : id)), ...(f.st.o || []).map(id => '❌ ' + esc(STRAT.CAT[id] ? STRAT.CAT[id].name : id))].join(', ')}` : '',
      f && f.news ? `⚠️ Yangilik xavfi: ${esc(f.news.cur)} ${esc(f.news.title)} (${f.news.m >= 0 ? f.news.m + ' daq keyin' : -f.news.m + ' daq oldin'}) — kirmaslik maʼqul` : '',
      f && f.usd ? `Dollar: EUR/USD ${f.usd.eur === 'up' ? 'oʻsmoqda (dollar zaif)' : 'tushmoqda (dollar kuchli)'} — ${f.usd.ok ? 'mos' : 'mos emas'}` : '',
      `${esc((f && f.ses) || '')} · #${id}`,
    ].filter(Boolean).join('\n');
  }
  // Telegram xabarida holat qatori: setap faol / kirish bajarildi / oʻtib ketdi / yopildi — xabar oʻzi tahrirlanib boradi
  const stLine = r => r.st === 'pending' ? '🟡 <b>Holat: faol</b> — kirish kutilmoqda' : r.st === 'open' ? '🟢 <b>Holat: kirish bajarildi</b> — savdo ochiq' : r.R == null ? `⚪ <b>Holat: oʻtib ketdi</b> — ${r.res === 'exp' ? 'kirish muddati tugadi' : r.res === 'nodata' ? 'maʼlumot yetmadi' : 'narx kirishga qaytmadi'}` : `🏁 <b>Holat: yopildi</b> — ${RES[r.res] || r.res} ${rfm(r.R)}`;
  const RES = { tp2: '🎯 Oxirgi nishon', tp1: '✅ TP1 olindi', be: '⚪ Zararsiz (BE)', sl: '❌ SL', time: '⏱ Vaqt tugadi', nodata: 'Maʼlumot yetmadi' };
  async function onNew({ id, rec, feat }) {
    if (!tg || !tg.me()) return;
    const rows = (await db.q('SELECT t.chat_id, u.prefs FROM tg t JOIN users u ON u.id=t.user_id')).rows, msgs = [];
    for (const c of rows) {   // saytdagi «Ogohlantirishlar» chegarasi boʻyicha: intraday — thr, skalp — sthr
      const p = Object.assign({ thr: 90, sthr: 75 }, c.prefs || {}), lim = rec.src === 'scalp' ? +p.sthr : +p.thr; if ((rec.sc || 0) < lim) continue;
      const r = await tg.send(c.chat_id, sigText(id, rec, feat) + '\n' + stLine(rec), KB(id)); if (r && r.ok) msgs.push({ c: String(c.chat_id), m: r.result.message_id });
    }
    if (msgs.length) await db.q('UPDATE signals SET msgs=$2 WHERE id=$1', [id, JSON.stringify(msgs)]);
  }
  async function editStatus(id, rec, feat, msgs, marks) {   // asl xabardagi holat qatorini yangilash (tugmalar tanlovi saqlanadi)
    if (!tg || !tg.me() || !msgs || !msgs.length) return;
    const u = new Map((await db.q('SELECT chat_id,user_id FROM tg')).rows.map(x => [String(x.chat_id), x.user_id]));
    for (const m of msgs) { const uid = u.get(String(m.c)), mk2 = marks && uid != null && marks[uid] ? marks[uid].m : undefined;
      await tg.api('editMessageText', { chat_id: m.c, message_id: m.m, text: sigText(id, rec, feat) + '\n' + stLine(rec), parse_mode: 'HTML', disable_web_page_preview: true, reply_markup: KB(id, mk2) }); }
  }
  async function onFill({ id, rec, msgs, feat, marks }) { await editStatus(id, rec, feat, msgs, marks); }
  async function onResult({ id, rec, msgs, feat, marks }) {
    await editStatus(id, rec, feat, msgs, marks);
    if (!tg || !tg.me() || !rec.opened || rec.R == null) return;   // kirilmagan setap uchun alohida xabar yoʻq — asl xabarda «oʻtib ketdi» deb yoziladi
    const t = `#${id} ${rec.dir === 'buy' ? 'BUY' : 'SELL'} ${rec.sym}: ${RES[rec.res] || rec.res} · <b>${rfm(rec.R)}</b>`;
    for (const m of msgs || []) await tg.send(m.c, t, undefined, m.m);
  }
  async function onDigest() {
    if (!tg || !tg.me()) return;
    const day = (await db.q("SELECT count(*) n, count(*) FILTER (WHERE (rec->>'opened') IS NOT NULL) f, coalesce(sum(r),0) s FROM signals WHERE created_at > now()-interval '24 hours'")).rows[0];
    const { sum } = await brain.stats(), b = sum.byB, line = k => b[k] && b[k].done ? `${k}: ${b[k].done} savdo, TP1 ${Math.round(b[k].win * 100)}%, ${rfm(b[k].sum)}` : null;
    const t = [`📊 <b>Kunlik xulosa</b>: ${day.n} signal, ${day.f} tasiga kirish boʻldi, natija ${rfm(+day.s)}.`, `Umumiy (${sum.all.done} savdo): ${rfm(sum.all.sum)}, eng katta pasayish −${sum.dd}R.`, ...['90+', '75–89', '60–74', '60 dan past'].map(line).filter(Boolean)].join('\n');
    for (const c of (await db.q('SELECT chat_id FROM tg')).rows) await tg.send(c.chat_id, t);
  }
  { const w = await db.kvGet('watch'); if (Array.isArray(w) && w.length) watch.splice(0, watch.length, ...w); }
  brain = BRAIN.make({ db, mk, news, log, watch, scalp: process.env.SCALP !== '0', onNew, onResult, onFill, onDigest });
  const today = TODAY.make({ mk, news, db, LAB: brain.LAB, log, watch: () => watch });
  // Strategiyalar laboratoriyasi: limitsiz manbadagi hamma instrumentlar + kuzatuvdagilar (Twelve Data hisobidan ham)
  const strat = STRATLAB.make({ db, mk, oanda, crypto: bits, LAB: brain.LAB, log, list: () => Object.keys(brain.LAB.TD).filter(s => mk.free(brain.LAB.TD[s]) || watch.includes(s)) });
  brain.setStrats(strat);

  async function mark(id, uid, m) {
    await db.q(`UPDATE signals SET marks = CASE WHEN $3='' THEN marks - $2 ELSE marks || jsonb_build_object($2::text, jsonb_build_object('m',$3::text,'at',$4::bigint)) END WHERE id=$1`, [id, String(uid), m, Date.now()]);
    return { in: 'Saqlandi: kirdim', no: 'Saqlandi: kirmadim', miss: 'Saqlandi: oʻtkazib yubordim', '': 'Belgi olib tashlandi' }[m];
  }
  const sigOut = (x, uid) => { const r = x.rec, f = x.feat || {}; return { id: x.id, key: r.key, web: !!f.web, src: x.src, sym: x.sym, dir: x.dir, sc: x.sc, st: x.st, res: x.res, R: x.r, e: r.e, sl: r.sl, sl0: r.sl0, t1: r.t1, t2: r.t2, t3: r.t3, t: r.created, opened: r.opened, xt: r.xt, exit: r.exit, mk: r.opened != null && r.opened === r.created, el: f.el != null ? f.el : null, eh: f.eh != null ? f.eh : null, model: r.model, ses: f.ses || '', kz: r.kz, fl: r.fl || {}, ind: f.ind ? [f.ind.n_ok, f.ind.n_all] : null, stb: f.st ? { b: f.st.b, a: f.st.a || [], o: f.st.o || [], m: f.st.m || [], sc0: f.st.sc0, nm: Object.fromEntries([...(f.st.a || []), ...(f.st.o || [])].map(id => [id, STRAT.CAT[id] ? STRAT.CAT[id].name : id])) } : null, mark: x.marks && x.marks[uid] ? x.marks[uid].m : '' }; };
  if (tg) {
    tg.H.kb = KB; tg.H.onMark = mark;
    const statTxt = async () => { const { sum } = await brain.stats(), a = sum.all, b = sum.byB;
      if (!a.done) return `Hali yopilgan signal yoʻq (${a.n} ta setap kuzatilmoqda). 30–50 ta yigʻilgach xulosa qilamiz.`;
      return [`📈 <b>Signallar natijasi</b> (${a.n} setap, ${a.done} tasiga kirish boʻldi)`, `Jami ${rfm(a.sum)} · oʻrtacha ${rfm(a.avg)} · TP1 ${Math.round(a.win * 100)}% · eng katta pasayish −${sum.dd}R`, '', ...['90+', '75–89', '60–74', '60 dan past'].map(k => b[k] ? `Bal ${k}: ${b[k].done} savdo · TP1 ${b[k].done ? Math.round(b[k].win * 100) : 0}% · ${b[k].done ? rfm(b[k].sum) : '—'}` : null).filter(Boolean), '', a.done < 30 ? `Hali kam (${a.done}/30). Xulosa uchun kamida 30–50 ta savdo kerak.` : ''].join('\n'); };
    Object.assign(tg.H.cmd, {
      '/yordam': async ({ link }) => { const p = Object.assign({ thr: 90, sthr: 75 }, ((await db.q('SELECT prefs FROM users WHERE id=$1', [link.user_id])).rows[0] || {}).prefs || {}); return `/holat — bozor va robot holati\n/signallar — oxirgi 5 signal\n/stat — bal boʻyicha natija\n\nXabar chegarasi saytdagi ⚙ Sozlama → Ogohlantirishlar boʻyicha: intraday <b>${p.thr}+</b>, skalp <b>${p.sthr}+</b>. Hamma setaplar baribir saqlanadi va Signallar tabida koʻrinadi.\n\nBu moliyaviy maslahat emas: signallarni avval kuzating.`; },
      '/start': () => 'Bot ulangan. /yordam — buyruqlar.',
      '/holat': () => { const s = brain.status(), b = s.budget; return [`🕒 ${esc(s.ses.label)} · NY ${s.ses.ny}`, ...watch.map(w => s.last[w] ? `${w}: <b>${fm(s.last[w].price, w)}</b>` : `${w}: maʼlumot kutilmoqda`), (s.provider && s.provider.name === 'MT5' ? `Maʼlumot: MT5 — ${esc(s.provider.acct || 'broker')} (limit yoʻq) · Twelve Data zaxirada: bugun ${b.used}/${b.daily}` : s.provider && s.provider.name === 'OANDA' ? `Maʼlumot: OANDA (cheksiz)${s.provider.err ? ' ⚠️ ' + esc(s.provider.err) : ''}${s.provider.crypto ? ' · kripto: Bitstamp (cheksiz)' + (s.provider.cerr ? ' ⚠️ ' + esc(s.provider.cerr) : '') : ' · Twelve Data (kripto): ' + b.used + '/' + b.daily}` : `Maʼlumot: Twelve Data — bugun ${b.used}/${b.daily}${feedHash ? ' · MT5 ulanmagan (kompyuter oʻchiqmi?)' : ''}`), s.err ? '⚠️ ' + esc(s.err) : ''].filter(Boolean).join('\n'); },
      '/signallar': async ({ link }) => { const r = (await db.q('SELECT * FROM signals ORDER BY created_at DESC LIMIT 5')).rows; if (!r.length) return 'Hali signal yoʻq.'; return r.map(x => { const o = sigOut(x, link.user_id); return `#${o.id} ${o.dir === 'buy' ? '🟢' : '🔴'} ${o.sym} bal ${o.sc == null ? '—' : o.sc} · ${o.st === 'closed' ? (o.R == null ? (o.res === 'skip' ? 'kirilmadi' : o.res === 'exp' ? 'eskirdi' : o.res) : (RES[o.res] || o.res) + ' ' + rfm(o.R)) : o.st === 'open' ? 'ochiq' : 'kirish kutilmoqda'}`; }).join('\n'); },
      '/stat': statTxt,
      '/bal': () => 'Xabar chegarasini saytda oʻzgartiring: ⚙ Sozlama → Ogohlantirishlar (intraday va skalp alohida). Telegram shu sozlamaga amal qiladi.',
    });
  }

  const ACT = Object.assign({}, auth.ACT, {
    signals: { need: 'full', fn: async ({ b, u }) => { const { rows, sum } = await brain.stats(), n = Math.max(20, Math.min(500, +b.n || 150)); return { ok: true, list: rows.slice(0, n).map(x => sigOut(x, u.id)), total: rows.length, sum, eng: brain.status(), prefs: u.prefs || {} }; } },
    recs: { need: 'full', fn: async () => { const { rows } = await brain.stats(); return { ok: true, recs: rows.map(x => Object.assign({}, x.rec, { sid: x.id })) }; } },
    report: { need: 'full', rl: ['rep', 900, 36e5], fn: async ({ b, u }) => brain.report(b, u.id) },
    prefs: { need: 'full', fn: async ({ b, u }) => { const c = (v, lo, d) => Number.isFinite(+v) ? Math.max(lo, Math.min(100, Math.round(+v))) : d, p = { thr: c(b.thr, 0, 90), sthr: c(b.sthr, 0, 75) }; await db.q("UPDATE users SET prefs = prefs || $2::jsonb WHERE id=$1", [u.id, JSON.stringify(p)]); return { ok: true, prefs: p }; } },
    mark: { need: 'full', rl: ['mark', 300, 36e5], fn: async ({ b, u }) => { const m = ['in', 'no', 'miss', ''].includes(b.m) ? b.m : null; if (m == null) return { ok: false, err: 'bad' }; await mark(+b.id, u.id, m); return { ok: true }; } },
    tg_link: { need: 'full', rl: ['tgl', 20, 36e5], fn: async ({ u }) => {
      if (!tg) return { ok: false, err: 'notg' }; if (!tg.me()) return { ok: false, err: 'tgdown', msg: tg.err() };
      const code = S.newCode(8); await db.kvSet('tgc:' + code, { uid: u.id, exp: Date.now() + 15 * 60e3 });
      return { ok: true, code, bot: tg.me().username, link: `https://t.me/${tg.me().username}?start=${code}` };
    } },
    tg_status: { need: 'full', fn: async ({ u }) => ({ ok: true, on: !!tg, bot: tg && tg.me() ? tg.me().username : null, err: tg ? tg.err() : '', chats: (await db.q('SELECT chat_id,prefs,linked_at FROM tg WHERE user_id=$1', [u.id])).rows.map(x => ({ id: String(x.chat_id), prefs: x.prefs, at: +new Date(x.linked_at) })) }) },
    watch: { need: 'owner', fn: async ({ b }) => {   // qaysi juftliklar 24/7 kuzatiladi. OANDA/MT5 beradiganlari limitsiz; Twelve Data hisobidagilar (har biri ~130 soʻrov/kun) koʻpi bilan 4 ta
      const a = [...new Set((Array.isArray(b.watch) ? b.watch : []).map(x => String(x).toUpperCase()))].filter(x => brain.LAB.TD[x]);
      if (!a.length) return { ok: false, err: 'bad' };
      if (a.filter(x => !mk.free(brain.LAB.TD[x])).length > 4) return { ok: false, err: 'td4', msg: 'Twelve Data hisobidan koʻpi bilan 4 ta juftlik. OANDA va Bitstamp beradiganlari limitsiz.' }; brain.setWatch(a); await db.kvSet('watch', a); return { ok: true, watch: a };
    } },
    news: { need: 'full', fn: async () => ({ ok: true, events: news.upcoming(), err: news.st.err, at: news.st.at }) },
    today: { need: 'full', fn: async () => Object.assign({ ok: true }, await today.get()) },
    // Strategiyalar sahifasi: hisobot (sym, rejim), hozirgi signallar, katalog (birinchi marta)
    strats: { need: 'full', fn: async ({ b }) => {
      const sym = String(b.sym || '').toUpperCase(), mode = b.mode === 's' ? 's' : 'd'; if (!brain.LAB.TD[sym]) return { ok: false, err: 'sym' };
      const [rep, now, list] = await Promise.all([strat.get(sym, mode), strat.now(sym, mode).catch(() => null), strat.summary()]);
      return { ok: true, sym, mode, rep, now, list, st: strat.status(), free: mk.free(brain.LAB.TD[sym]), cat: b.cat ? STRAT.catalog() : undefined };
    } },
    strat_bonus: { need: 'full', rl: ['sbn', 600, 36e5], fn: async ({ b }) => { const sym = String(b.sym || '').toUpperCase(), mode = b.mode === 's' ? 's' : 'd', dir = b.dir === 'sell' ? 'sell' : 'buy'; if (!brain.LAB.TD[sym]) return { ok: false, err: 'sym' }; return { ok: true, sb: await strat.bonusNow(sym, mode, dir) }; } },
    strats_run: { need: 'owner', rl: ['srun', 12, 36e5], fn: async ({ b }) => { const sym = String(b.sym || '').toUpperCase(), mode = b.mode === 's' ? 's' : 'd'; if (!brain.LAB.TD[sym]) return { ok: false, err: 'sym' }; strat.queue(sym, mode); return { ok: true, st: strat.status() }; } },
    tg_unlink: { need: 'full', fn: async ({ u }) => { await db.q('DELETE FROM tg WHERE user_id=$1', [u.id]); return { ok: true }; } },
    // MT5 koʻprigi: kalit faqat bir marta koʻrsatiladi, bazada xeshi saqlanadi. Yangi kalit eskisini va ulangan EA ni darhol oʻchiradi.
    feed_key: { need: 'owner', rl: ['fk', 20, 36e5], fn: async ({ u, req }) => { const key = 'aitt_' + S.token(24); feedHash = S.sha('feed:' + key); await db.kvSet('feed_key', feedHash); feed.drop(); feedNew = Date.now(); FW.seen = false; await db.audit(u.id, 'feed_key', null, req.ip); return { ok: true, key }; } },
    feed_off: { need: 'owner', fn: async ({ u, req }) => { feedHash = null; await db.kvDel('feed_key'); feed.drop(); await db.audit(u.id, 'feed_off', null, req.ip); return { ok: true }; } },
    feed_status: { need: 'full', fn: async () => ({ ok: true, key: !!feedHash, s: feed.status(), prov: mk.provider(), td: mk.budget() }) },
  });

  const app = express();
  app.disable('x-powered-by'); app.set('trust proxy', 1);
  app.use((req, res, next) => { res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'SAMEORIGIN', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' }); next(); });
  app.get('/healthz', (req, res) => res.json({ ok: true }));
  app.get('/assets/config.js', (req, res) => res.type('application/javascript').set('Cache-Control', 'no-store').send("window.AITT_SERVER=true;window.AITT_API='';"));
  const stat = (dir, maxAge) => express.static(path.join(ROOT, dir), { index: false, maxAge, setHeaders: r => r.setHeader('Cache-Control', maxAge ? 'public, max-age=86400' : 'no-cache') });
  app.use('/assets', stat('assets', 0)); app.use('/icons', stat('icons', 1)); app.use('/mt5', stat('mt5', 0));
  for (const f of ['sw.js', 'manifest.webmanifest']) app.get('/' + f, (req, res) => res.set('Cache-Control', 'no-cache').sendFile(path.join(ROOT, f)));
  app.get(['/', '/index.html'], (req, res) => res.set('Cache-Control', 'no-cache').sendFile(path.join(ROOT, 'index.html')));

  app.get('/api/td/:path', wrap(async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const u = await auth.session(req, res); if (!u || u.kind !== 'full') return res.status(401).json({ status: 'error', code: 401, message: 'Kirish kerak' });
    if (!auth.limit('td:' + u.id, 240, 60e3)) return res.json({ status: 'error', code: 429, message: 'Juda koʻp soʻrov' });
    try { res.json(await mk.proxy(req.params.path, req.query)); } catch (e) { res.json({ status: 'error', code: (e && e.status) || 500, message: (e && e.message) || 'Xato' }); }
  }));
  // Joriy narx — sayt grafigi har soniyada soʻraydi (1 s kesh, faqat kirgan foydalanuvchi)
  app.get('/api/tick', wrap(async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const u = await auth.session(req, res); if (!u || u.kind !== 'full') return res.status(401).json({ ok: false });
    if (!auth.limit('tick:' + u.id, 300, 60e3)) return res.status(429).json({ ok: false });
    const s = String(req.query.s || '').slice(0, 20); if (!Object.values(brain.LAB.TD).includes(s)) return res.status(400).json({ ok: false });
    const v = await mk.tick(s); res.json(v ? { ok: true, p: v.p, t: v.t, src: v.src } : { ok: false });
  }));
  // MT5 EA → server (sessiya emas, kalit bilan). Javob ham oddiy matn — MQL5 da oʻqish oson.
  const keyOk = k => { if (!feedHash || !k || k.length > 200) return false; const a = Buffer.from(S.sha('feed:' + k)), b = Buffer.from(String(feedHash)); return a.length === b.length && crypto.timingSafeEqual(a, b); };
  app.post('/api/feed', express.text({ type: '*/*', limit: '4mb' }), wrap(async (req, res) => {
    res.set('Cache-Control', 'no-store').type('text/plain');
    if (!auth.limit('feed:' + req.ip, 400, 60e3)) return res.status(429).send("E Juda ko'p so'rov - biroz kuting\n");
    if (!keyOk(String(req.get('x-aitt-key') || '').trim())) { if (auth.limit('feedbad:' + req.ip, 1, 36e5)) log('MT5: notoʻgʻri kalit bilan soʻrov (' + req.ip + ')'); return res.status(401).send(feedHash ? "E Kalit noto'g'ri - saytda yangi kalit yarating va EA ga qo'ying\n" : "E Saytda hali MT5 kaliti yaratilmagan\n"); }
    const r = await feed.ingest(typeof req.body === 'string' ? req.body : '', { ip: req.ip }); res.status(r.code).send(r.text);
  }));
  app.post('/api/rpc', express.text({ type: '*/*', limit: '4mb' }), wrap(async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const o = req.get('origin'); if (o && o.replace(/^https?:\/\//, '') !== req.get('host')) return res.status(403).json({ ok: false, err: 'origin' });
    let b; try { b = JSON.parse(req.body || '{}'); } catch (e) { return res.status(400).json({ ok: false, err: 'bad' }); }
    const H = ACT[String(b.a || '')]; if (!H) return res.json({ ok: false, err: 'unknown' });
    if (!auth.limit('ip:' + req.ip, 600, 60e3) || (H.rl && !auth.limit(H.rl[0] + ':' + req.ip, H.rl[1], H.rl[2]))) return res.json({ ok: false, err: 'rate' });
    const u = await auth.session(req, res);
    if (H.need === 'pw' && !(u && u.kind === 'pw')) return res.json({ ok: false, err: 'auth' });
    if ((H.need === 'full' || H.need === 'owner') && !(u && u.kind === 'full')) return res.json({ ok: false, err: 'auth' });
    if (H.need === 'owner' && u.role !== 'owner') return res.json({ ok: false, err: 'role' });
    res.json(await H.fn({ b, req, res, u: u || null }));
  }));
  app.use((req, res) => res.status(404).type('text').send('Topilmadi'));
  app.use((e, req, res, next) => { const c = e && e.status >= 400 && e.status < 500 ? e.status : 500; if (c === 500) log('xato:', e && e.stack || e); res.status(c).json({ ok: false, err: c === 413 ? 'big' : c === 500 ? 'server' : 'bad', msg: c === 413 ? 'Soʻrov juda katta' : c === 500 ? 'Server xatosi' : 'Notoʻgʻri soʻrov' }); });

  // MT5 ulandi / uzildi xabari (egasiga Telegramda). Server qayta ishga tushganda jim; 5 daqiqadan uzoq uzilishdagina yoziladi.
  const FW = { seen: false, down: 0, told: false };
  async function fw() {
    const s = feed.st;
    if (feed.alive()) {
      if (feedNew && !FW.seen) { feedNew = 0; await notify(`🟢 MT5 ulandi: <b>${esc(s.server || 'broker')}</b>. Endi shamlar brokeringizdan keladi — limit yoʻq.`); }
      else if (FW.told) await notify(`🟢 MT5 qayta ulandi (${esc(s.server || 'broker')}). Maʼlumot yana brokeringizdan.`);
      FW.seen = true; FW.down = 0; FW.told = false; return;
    }
    if (!FW.seen || !feedHash) return;
    if (!FW.down) FW.down = Date.now();
    else if (!FW.told && Date.now() - FW.down > 5 * 60e3) { FW.told = true; await notify('🟠 MT5 5 daqiqadan beri jim — kompyuter oʻchgan, uxlagan yoki internet uzilgan boʻlishi mumkin. Robot Twelve Data bilan davom etyapti.'); }
  }
  setInterval(() => fw().catch(() => {}), 30e3).unref();

  const srv = app.listen(PORT, () => log(`Server ${PORT}-portda ishga tushdi · kuzatuv: ${watch.join(', ')} · maʼlumot: MT5 koʻprigi (${feedHash ? 'kalit bor, EA kutilmoqda' : 'kalit yoʻq — saytda yarating'}) → ${oanda ? 'OANDA (' + (process.env.OANDA_ENV || 'practice') + ')' : 'Twelve Data'} · kripto: ${process.env.CRYPTO === 'td' ? 'Twelve Data' : 'Bitstamp'} · Twelve Data: ${process.env.TD_KEY ? 'bor' : "yoʻq"} · Telegram: ${tg ? 'bor' : "yoʻq (TG_TOKEN qoʻshing)"}`));
  if (tg) tg.start().catch(e => log('tg:', e.message));
  if (process.env.ROBOT !== '0') brain.start();
  if (process.env.STRATS !== '0') strat.start(+process.env.STRATS_DELAY || 90e3);
  setInterval(() => db.q("DELETE FROM sessions WHERE expires_at < now(); DELETE FROM invites WHERE expires_at < now() - interval '30 days'; DELETE FROM kv WHERE k LIKE 'tgc:%' AND updated_at < now() - interval '1 day'").catch(() => {}), 36e5).unref();
  const bye = () => { log('toʻxtatilmoqda…'); brain.stop(); if (tg) tg.stop(); srv.close(() => db.end().then(() => process.exit(0))); setTimeout(() => process.exit(0), 5e3).unref(); };
  process.on('SIGTERM', bye); process.on('SIGINT', bye);
  return { app, srv, brain, mk, tg, auth, feed, fw, strat };
}
if (require.main === module) main().catch(e => { console.error('Ishga tushmadi:', e.message || e); process.exit(1); });
module.exports = { main };
