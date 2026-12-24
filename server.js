'use strict';
// AI treyding tahlilchisi — 24/7 server (Railway). Sayt + kirish tizimi + Twelve Data keshi + robot + Telegram bot.
const express = require('express'), path = require('path'), crypto = require('crypto'), STRAT = require('./lib/strat'), STRATLAB = require('./lib/stratlab');
const db = require('./lib/db'), S = require('./lib/sec'), BL = require('./lib/botlang'), AUTH = require('./lib/auth'), MKT = require('./lib/market'), BRAIN = require('./lib/brain'), TG = require('./lib/tg'), OANDA = require('./lib/oanda'), NEWS = require('./lib/news'), FEED = require('./lib/feed'), TODAY = require('./lib/today'), SC = require('./lib/sc'), KEYHIST = require('./lib/keyhist'), DAY = require('./lib/day'), FORECAST = require('./lib/forecast');
const ROOT = __dirname, PORT = +process.env.PORT || 8080;
const log = (...a) => console.log(new Date().toISOString().slice(5, 19).replace('T', ' '), ...a);
const watch = ['XAUUSD'];   // v56: robot faqat oltinni kuzatadi (eski WATCH oʻzgaruvchisi va bazadagi roʻyxat eʼtiborga olinmaydi)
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
  const feedSeed = () => [...watch, 'EURUSD'];   // oltin uchun dollar kuchi (EUR/USD) ham kerak
  async function feedSigs(base) {   // EA grafikda chizadigan faol setaplar
    const rows0 = (await db.q("SELECT id,src,dir,sc,st,rec,feat FROM signals WHERE sym=$1 AND st<>'closed' ORDER BY created_at DESC LIMIT 12", [base])).rows;
    const dd = brain ? brain.LAB.dupMark(rows0.map(x => x.rec)) : new Set(), rows = rows0.filter(x => !dd.has(x.rec) && !(brain && brain.LAB.badRec(x.rec))).slice(0, 6);   // takror va mantiqsiz setaplar grafikda chizilmaydi
    const dp = INS(base).dp, f = v => v == null || !Number.isFinite(+v) || +v <= 0 ? '0' : (+v).toFixed(dp);
    return rows.map(x => { const r = x.rec || {}, ft = x.feat || {}; return [x.id, x.src, x.dir, x.st, x.sc == null ? -1 : x.sc, f(r.e), f(r.sl), f(r.t1), f(r.t2), f(r.t3), f(ft.el), f(ft.eh)].join(' '); });
  }
  const feed = FEED.make({ log, syms: () => brain ? Object.assign({ EURUSD: 'EUR/USD' }, brain.LAB.TD) : {}, seed: feedSeed, sigs: feedSigs });
  const mk = MKT.make({ key: process.env.TD_KEY, daily: +process.env.TD_DAILY || 800, perMin: +process.env.TD_PER_MIN || 8, log, init: tdInit, oanda, feed,
    onCount: v => { if (Date.now() - tdSave > 3e4 || v.n % 10 === 0) { tdSave = Date.now(); db.kvSet('td_budget', v).catch(() => {}); } } });

  // ---------- signal matnlari (har foydalanuvchiga oʻz tilida: users.prefs.lang) ----------
  const INS = s => (brain && brain.LAB.INS[s]) || { dp: 2 }, fm = (v, s) => v == null ? '—' : (+v).toFixed(INS(s).dp);
  const esc = TG.esc, rfm = R => (R >= 0 ? '+' : '−') + Math.abs(R).toFixed(2) + 'R', T = BL.t;
  const KB = (id, m, l) => ({ inline_keyboard: [[['in', 'kbIn'], ['no', 'kbNo'], ['miss', 'kbMiss']].map(([k, t]) => ({ text: (m === k ? '● ' : '') + T(l, t), callback_data: `m:${id}:${k}` }))] });
  const money = (v, usc) => (usc ? '' : '$') + (+v).toFixed(2) + (usc ? ' USC' : '');
  // Lot: saytdagi balans va risk boʻyicha (sinxronlangan sozlama). Kross juftlikda (GBP/JPY …) USD/JPY narxi keshdan.
  function lotLine(r, v, l) {
    if (!v || !brain) return ''; const I = brain.LAB.INS[r.sym]; if (!I || !(+v.bal > 0)) return '';
    const rp = +(r.src === 'scalp' ? (v.srisk || v.risk) : v.risk); if (!(rp > 0)) return '';
    let q = 1; if (I.q !== 'USD') { if (I.base) q = 1 / r.e; else { const c = mk.cache.get('USD/' + I.q + '|1min') || mk.cache.get('USD/' + I.q + '|15min'), px = c && c.values && c.values[0] ? +c.values[0].close : 0; if (!(px > 0)) return ''; q = 1 / px; } }
    const x = brain.LAB.lotCore(r.e, r.sl0 != null ? r.sl0 : r.sl, r.t1, r.t2, { bal: +v.bal, rp, cs: I.cs, q }); if (!x || !x.ok) return '';
    const pc = x.real / +v.bal * 100; return x.min ? T(l, 'lotMin', x.lot.toFixed(2), money(x.real, v.acct === 'USC'), pc >= 10 ? Math.round(pc) : pc.toFixed(1)) : T(l, 'lot', x.lot.toFixed(2), money(x.real, v.acct === 'USC'), +pc.toFixed(1));   // haqiqiy ulush (lot pastga yaxlitlanadi), sozlamadagi foiz emas
  }
  // Aniqlik: shu turdagi setaplarning tarixiy TP1 ulushi (tarixiy sinov + robotning jonli savdolari), 5 daqiqa keshlanadi
  let ACC = { at: 0, f: null };
  async function accPool() {
    if (!brain || (ACC.f && Date.now() - ACC.at < 3e5)) return;
    try { const { rows } = await brain.stats(); ACC = { at: Date.now(), f: brain.LAB.accMk(rows.filter(x => !x.dup && !x.bad).map(x => x.rec)) }; }
    catch (e) { ACC.at = Date.now() - 24e4; if (!ACC.f) ACC.f = brain.LAB.accMk([]); }
  }
  const accOf = r => { const f = ACC.f || (brain ? brain.LAB.accMk([]) : null); return f ? f({ e: r.e, sl: r.sl0 != null ? r.sl0 : r.sl, t1: r.t1, mode: r.src === 'scalp' ? 'scalp' : 'swing', sym: r.sym, mkt: r.opened != null && r.opened === r.created, eng: r.eng, pl: r.pl, kd: r.kd }) : null; };
  function accLine(r, l) {
    const a = accOf(r); if (!a) return '';
    if (r.pl) return T(l, r.pl === 'p' ? 'accP' : 'accL', Math.round(a.p * 100), a.n, Math.round(a.rand * 100), a.be != null ? Math.round(a.be * 100) : '—');
    return a.n && a.be != null ? T(l, 'acc', Math.round(a.p * 100), a.g, T(l, 'acc' + a.g), a.n, Math.round(a.rand * 100), Math.round(a.be * 100)) : a.n ? T(l, 'acc', Math.round(a.p * 100), a.g, T(l, 'acc' + a.g), a.n, Math.round(a.rand * 100), '—') : T(l, 'accNo', Math.round(a.p * 100), a.g, T(l, 'acc' + a.g));
  }
  // v51: masofa pipsda (indeks va kriptoda — punktda) va ushlash chegarasi
  const pps = (r, x, l) => { const I = INS(r.sym), d = x == null ? null : Math.abs(x - r.e); return d == null || !(I.pip > 0) ? '' : ` (${I.pt ? fm(d, r.sym) + ' ' + T(l, 'pts') : (d / I.pip >= 10 ? Math.round(d / I.pip) : (d / I.pip).toFixed(1)) + ' pips'})`; };
  const holdLine = (r, l) => !(r.om > 0) ? '' : T(l, 'hold', r.om === 60 ? T(l, 'hr1') : r.om > 60 && r.om % 60 === 0 ? T(l, 'hrs', r.om / 60) : T(l, 'mins', r.om));
  // v56: natija pipsda ham (spred ayirilgan) — savdogar uchun R dan tushunarliroq
  const pipsR = r => { const I = INS(r.sym); if (r.R == null || !(I.pip > 0) || I.pt || !brain) return ''; const v = brain.LAB.pipsNet(r); return (v >= 0 ? '+' : '−') + Math.round(Math.abs(v)) + ' pips'; };
  const resTxt = r => { const p = pipsR(r); return p ? `${p} (${rfm(r.R)})` : rfm(r.R); };
  const resKey = r => 'res_' + (r.pl && r.res === 'tp1' ? 'lock' : r.res);
  const PL = r => (brain && brain.TREND.PLAN[r.pl]) || { at: 30, lk: 10 };
  const LVN = L => (+L).toLocaleString('en-US'), LVK = (L, k, up, l) => LVN(L) + (k === 'n' ? ` (${T(l, up ? 'n10u' : 'n10d')})` : ''), ageT = (s, l) => { const h = Math.floor((s || 0) / 3600); return h >= 48 ? T(l, 'dys', Math.floor(h / 24)) : T(l, 'hrs', Math.max(24, h)); };   // daraja nomi (3,600) va necha vaqtdan beri tegilmagani
  // v71: daraja tekshiruvi (assets/zone.js) — «4/5 — ✓ Trend · ✓ SMC · ✗ ICT …»
  const znT = (z, l) => (z && z.ok ? T(l, 'zn', z.n, ['Trend', 'SMC', 'ICT', T(l, 'znF'), T(l, 'znS')].map((x, i) => (z.ok[i] ? '✓ ' : '✗ ') + x).join(' · ')) : '');
  // v56: oltin signali matni — zona, SL, foydani qulflash narxi va nishon
  function goldText(id, r, f, l, v, p) {
    const s = r.sym, sl0 = r.sl0 != null ? r.sl0 : r.sl, lv = r.kd === 'lv';   // v59: lv — KUCHLI signal (daraja yorilishi)
    return [
      `${lv ? '⭐ ' : ''}${T(l, r.dir === 'buy' ? 'buy' : 'sell')} <b>${s}</b> · ${T(l, lv ? 'strong' : 'normal')}`,
      T(l, 'entMkt', fm(r.e, s)) + (!lv && f && f.el != null ? T(l, 'zone', fm(f.el, s), fm(f.eh, s)) : ''),
      `SL <b>${fm(sl0, s)}</b>${pps(r, sl0, l)}`,
      r.lk != null ? T(l, 'lockAt', fm(r.t1, s), fm(r.lk, s), PL(r).at, PL(r).lk) : '',
      T(l, 'target', fm(r.t3 != null ? r.t3 : r.t1, s), pps(r, r.t3 != null ? r.t3 : r.t1, l)) + (r.om > 0 ? ' · ' + T(l, 'holdMax', r.om % 60 === 0 ? T(l, r.om === 60 ? 'hr1' : 'hrs', r.om / 60) : T(l, 'mins', r.om)) : ''),
      p.lot === false ? '' : lotLine(r, v, l),
      lv ? T(l, 'whyLv', LVK(r.L, r.lvk, r.dir === 'buy', l), ageT(f && f.lv && f.lv.age, l)) : T(l, 'whyZone') + '\n' + T(l, 'normNote'), znT(r.z, l), accLine(r, l),
      f && f.news ? T(l, 'news', esc(f.news.cur + ' ' + f.news.title), f.news.m >= 0 ? T(l, 'inM', f.news.m) : T(l, 'agoM', -f.news.m)) : '',
      f && f.usd ? T(l, 'usd', T(l, f.usd.eur === 'up' ? 'usdUp' : 'usdDn'), T(l, f.usd.ok ? 'fit' : 'nofit')) : '',
      `${esc(BL.ses(l, (f && f.ses) || ''))} · #${id}`,
    ].filter(Boolean).join('\n');
  }
  function sigText(id, r, f, l = 'uz', v = null, p = {}) {
    if (r.pl) return goldText(id, r, f, l, v, p);
    const s = r.sym, up = r.dir === 'buy';
    return [
      `${T(l, up ? 'buy' : 'sell')} <b>${s}</b> · ${T(l, r.src === 'scalp' ? 'scalp' : 'intra')} · ${T(l, 'score')} <b>${r.sc == null ? '—' : Math.round(r.sc)}</b>`,
      accLine(r, l),
      r.opened != null && r.opened === r.created ? T(l, 'entMkt', fm(r.e, s)) + (f && f.el != null && f.em !== 'in' ? T(l, 'zoneInfo', fm(f.el, s), fm(f.eh, s)) : '') + '\n' + T(l, r.src === 'scalp' ? 'whyGo' : r.eng === 'trend' ? 'whyTrend' : f && f.em === 'in' ? 'whyIn' : 'whyMkt') : T(l, 'entLim', fm(r.e, s)) + (f && f.el != null ? T(l, 'zone', fm(f.el, s), fm(f.eh, s)) : ''),
      `SL <b>${fm(r.sl0 != null ? r.sl0 : r.sl, s)}</b>${pps(r, r.sl0 != null ? r.sl0 : r.sl, l)} · TP1 <b>${fm(r.t1, s)}</b>${pps(r, r.t1, l)}${r.t2 != null ? ` · TP2 ${fm(r.t2, s)}${pps(r, r.t2, l)}` : ''}${r.t3 != null ? ` · TP3 ${fm(r.t3, s)}${pps(r, r.t3, l)}` : ''}`,
      holdLine(r, l),
      p.lot === false ? '' : lotLine(r, v, l),
      `${esc(r.model || '')}${f && f.ind ? ' · ' + T(l, 'ind', f.ind.n_ok, f.ind.n_all) : ''}`,
      r.src === 'scalp' ? T(l, 'scalpNote') : '',
      f && f.st && ((f.st.a || []).length || (f.st.o || []).length) ? T(l, 'strat', (f.st.b > 0 ? '+' : f.st.b < 0 ? '−' : '') + Math.abs(f.st.b), [...(f.st.a || []).map(id => '✅ ' + esc(STRAT.CAT[id] ? STRAT.CAT[id].name : id)), ...(f.st.o || []).map(id => '❌ ' + esc(STRAT.CAT[id] ? STRAT.CAT[id].name : id))].join(', ')) : '',
      f && f.news ? T(l, 'news', esc(f.news.cur + ' ' + f.news.title), f.news.m >= 0 ? T(l, 'inM', f.news.m) : T(l, 'agoM', -f.news.m)) : '',
      f && f.usd ? T(l, 'usd', T(l, f.usd.eur === 'up' ? 'usdUp' : 'usdDn'), T(l, f.usd.ok ? 'fit' : 'nofit')) : '',
      `${esc(BL.ses(l, (f && f.ses) || ''))} · #${id}`,
    ].filter(Boolean).join('\n');
  }
  const why = (r, l) => T(l, r.res === 'exp' ? 'whyExp' : r.res === 'nodata' ? 'whyNo' : 'whySkip');
  // Telegram xabarida holat qatori: zona faol / narx zonaga kirdi / bekor / yopildi — xabar oʻzi tahrirlanib boradi
  const stLine = (r, l = 'uz') => r.st === 'pending' ? T(l, 'stPend') : r.st === 'open' ? (r.lk != null && r.fl && r.fl.tp1 ? T(l, 'stLock', fm(r.sl, r.sym)) : T(l, r.opened === r.created ? 'stOpenMkt' : 'stOpen')) : r.R == null ? T(l, 'stMiss', why(r, l)) : T(l, 'stDone', T(l, resKey(r)) || r.res, resTxt(r));
  // Telegramga ulangan foydalanuvchilar: til, chegara, xabar sozlamalari va saytdagi balans/risk
  async function chats() {
    const rows = (await db.q("SELECT t.chat_id, u.id AS uid, u.prefs, d.data->'set'->'v'->'v' AS v FROM tg t JOIN users u ON u.id=t.user_id LEFT JOIN docs d ON d.user_id=u.id")).rows;
    return rows.map(x => { const p = Object.assign({ thr: 90, sthr: 75, lot: true, cx: true, all: false, zn: true, ns: false, sk: false }, x.prefs || {}); /* ns — oddiy (zona) signallar ham kelsinmi: sukut boʻyicha faqat KUCHLI signallar */ return { c: String(x.chat_id), uid: x.uid, p, l: BL.lang(p.lang), v: x.v && typeof x.v === 'object' ? x.v : null }; });
  }
  // v44: shu chatga shu instrument/manba/yoʻnalishda allaqachon yuborilgan va hali yopilmagan signal bormi (foydalanuvchi «Kirmadim» yoki «Oʻtkazib yubordim» deb belgilamagan boʻlsa).
  // Boʻlsa yangisi takror: yuborilmaydi — bir yoʻnalishda xavf ikki-uch baravar yigʻilmasin. Yuborilmagan (chegaradan past) signal yangisini toʻsmaydi.
  const holds = async (id, rec, c) => (await db.q("SELECT 1 FROM signals WHERE sym=$1 AND src=$2 AND dir=$3 AND st<>'closed' AND id<>$4 AND msgs @> $5::jsonb AND coalesce(marks->($6::text)->>'m','') NOT IN ('no','miss') AND (rec->>'pl' IS NOT NULL)=$7::boolean AND (coalesce(rec->>'kd','')='lv')=$8::boolean LIMIT 1",
    [rec.sym, rec.src, rec.dir, id, JSON.stringify([{ c: c.c }]), String(c.uid), !!rec.pl, rec.kd === 'lv'])).rows.length > 0;
  async function onNew({ id, rec, feat }) {
    if (!tg || !tg.me()) return;
    await accPool();
    const msgs = [];
    for (const c of await chats()) {   // saytdagi «Ogohlantirishlar» chegarasi boʻyicha: intraday — thr, skalp — sthr
      const lim = rec.src === 'scalp' ? Math.min(80, +c.p.sthr) : rec.eng === 'trend' ? Math.min(90, +c.p.thr) : +c.p.thr; if ((rec.sc || 0) < lim) continue;
      if (rec.pl && rec.kd !== 'lv' && c.p.ns !== true) continue;   // v59: oddiy signal — faqat soʻraganlarga (foydasi isbotlanmagan)
      const a = accOf(rec);   // ustunligi koʻrinmagan (C, D) setaplar saytda saqlanadi; Telegramga faqat «hammasi» yoqilgan boʻlsa. v56: oltin signali (reja bilan) doim yuboriladi — yangilik xavfi boʻlsa ball 50 bilan toʻsiladi
      if (!rec.pl && c.p.all !== true && a && (a.g === 'C' || a.g === 'D')) {
        if (!c.p.hn) { c.p.hn = true; await db.q('UPDATE users SET prefs = prefs || $2::jsonb WHERE id=$1', [c.uid, JSON.stringify({ hn: true })]); await tg.send(c.c, T(c.l, 'held')); }
        continue;
      }
      if (await holds(id, rec, c)) continue;
      const r = await tg.send(c.c, sigText(id, rec, feat, c.l, c.v, c.p) + '\n' + stLine(rec, c.l), KB(id, '', c.l)); if (r && r.ok) msgs.push({ c: c.c, m: r.result.message_id });
    }
    if (msgs.length) await db.q('UPDATE signals SET msgs=$2 WHERE id=$1', [id, JSON.stringify(msgs)]);
  }
  async function editStatus(id, rec, feat, msgs, marks) {   // asl xabardagi holat qatorini yangilash (tugmalar tanlovi saqlanadi)
    if (!tg || !tg.me() || !msgs || !msgs.length) return;
    await accPool();
    const C = new Map((await chats()).map(x => [x.c, x]));
    for (const m of msgs) { const c = C.get(String(m.c)), l = c ? c.l : 'uz', mk2 = c && marks && marks[c.uid] ? marks[c.uid].m : undefined;
      await tg.api('editMessageText', { chat_id: m.c, message_id: m.m, text: sigText(id, rec, feat, l, c && c.v, c && c.p) + '\n' + stLine(rec, l), parse_mode: 'HTML', disable_web_page_preview: true, reply_markup: KB(id, mk2, l) }); }
  }
  const head = (rec, l) => [rec.dir === 'buy' ? 'BUY' : 'SELL', rec.sym];
  async function onFill({ id, rec, msgs, feat, marks }) {   // limit zona ishladi — xabarni yangilab, qisqa bildirishnoma ham
    await editStatus(id, rec, feat, msgs, marks);
    if (!tg || !tg.me() || !msgs || !msgs.length) return; const C = new Map((await chats()).map(x => [x.c, x]));
    for (const m of msgs) { const c = C.get(String(m.c)), l = c ? c.l : 'uz', [d, s] = head(rec, l); await tg.send(m.c, T(l, 'fill', id, d, s, fm(rec.e, rec.sym), fm(rec.sl, rec.sym)), undefined, m.m); }
  }
  // v56: foyda qulflandi — «SL ni suring» xabari (savdoga kirmaganini belgilaganlarga yuborilmaydi)
  async function onLock({ id, rec, msgs, feat, marks }) {
    await editStatus(id, rec, feat, msgs, marks);
    if (!tg || !tg.me() || !msgs || !msgs.length) return;
    const C = new Map((await chats()).map(x => [x.c, x])), P = PL(rec);
    for (const m of msgs) {
      const c = C.get(String(m.c)), l = c ? c.l : 'uz', mk2 = c && marks && marks[c.uid] ? marks[c.uid].m : ''; if (mk2 === 'no' || mk2 === 'miss') continue;
      const [d, s] = head(rec, l); await tg.send(m.c, T(l, 'lockNow', id, d, s, P.at, fm(rec.sl, rec.sym), P.lk), undefined, m.m);
    }
  }
  // v56: zona oldindan — narx zonaga yaqinlashdi (kirish signali emas)
  async function onZone(z) {
    if (!tg || !tg.me()) return; const up = z.dir === 'buy', I = INS(z.sym);
    for (const c of await chats()) { if (c.p.zn === false || c.p.ns !== true) continue;
      await tg.send(c.c, T(c.l, 'zoneSoon', up ? 'BUY' : 'SELL', z.sym, fm(z.lo, z.sym), fm(z.hi, z.sym), fm(z.price, z.sym), z.dist > 0 ? T(c.l, 'zoneAway', Math.max(1, Math.round(z.dist / I.pip))) : T(c.l, 'zoneIn'), fm(z.trg, z.sym), T(c.l, up ? 'above' : 'below'))); }
  }
  // v59: kuchli daraja yaqin — narx kesib oʻtishidan oldin (tarixda oʻrtacha 16 daqiqa oldin), savdogar order qoʻyib ulgursin. v71: faqat tekshiruvdan oʻtgan daraja uchun
  async function onLevel(z) {
    if (!tg || !tg.me()) return; const up = z.dir === 'buy', I = INS(z.sym), px = z.L + (up ? 1 : -1) * 0.1;
    for (const c of await chats()) { if (c.p.zn === false) continue;
      await tg.send(c.c, T(c.l, 'lvSoon', up ? 'BUY' : 'SELL', LVK(z.L, z.k, up, c.l), fm(z.price, z.sym), Math.max(1, Math.round(z.dist / I.pip)), ageT(z.age, c.l), up ? 'Buy Stop' : 'Sell Stop', fm(px, z.sym), z.sl != null ? fm(z.sl, z.sym) : '—', z.tp != null ? fm(z.tp, z.sym) : '—', znT(z.z, c.l))); }
  }
  // v71: oldindan xabar yuborilgan daraja kesildi, lekin tekshiruvdan oʻtmadi — signal yoʻq; orderi boʻlganlar bilib tursin
  async function onSkip(x) {
    if (!tg || !tg.me()) return; const up = x.dir === 'buy';
    for (const c of await chats()) if (c.p.zn !== false) await tg.send(c.c, T(c.l, 'lvSkip', up ? 'BUY' : 'SELL', LVK(x.L, x.k, up, c.l), znT(x.z, c.l)));
  }
  async function onResult({ id, rec, msgs, feat, marks }) {
    await editStatus(id, rec, feat, msgs, marks);
    if (!tg || !tg.me() || !msgs || !msgs.length) return;
    const C = new Map((await chats()).map(x => [x.c, x]));
    for (const m of msgs) {
      const c = C.get(String(m.c)), l = c ? c.l : 'uz', [d, s] = head(rec, l);
      if (rec.opened && rec.R != null) await tg.send(m.c, T(l, 'result', id, d, s, T(l, resKey(rec)) || rec.res, resTxt(rec)), undefined, m.m);
      else if (!rec.opened && (!c || c.p.cx !== false)) await tg.send(m.c, T(l, 'cancel', id, d, s, why(rec, l)), undefined, m.m);   // zona bekor — limit orderni oʻchirish uchun
    }
  }
  // Kunlik xulosa: bugungi oltin signallari (pips) + yangi qoidaning boshidan hisobi + keyingi 24 soat zonasi
  const pipSum = a => { const v = Math.round(a.reduce((x, r) => x + brain.LAB.pipsNet(r), 0)); return (v >= 0 ? '+' : '−') + Math.abs(v) + ' pips'; };
  async function onDigest() {
    if (!tg || !tg.me()) return;
    const { rows } = await brain.stats(), since = Date.now() - 864e5, L = rows.filter(x => !x.dup && !x.bad).map(x => x.rec), done = r => r.st === 'closed' && r.R != null, won = r => r.R > 0;
    const d1 = L.filter(r => done(r) && r.xt >= since), G = L.filter(r => r.kd === 'lv' && done(r)), n = L.filter(r => r.created >= since).length;
    let fz = null; try { const s0 = watch[0], q = await forecast.brief(s0); if (q.z[24]) fz = [s0, fm(q.z[24][0], s0), fm(q.z[24][1], s0)]; } catch (e) {}   // v52: kunlik xulosada keyingi 24 soat zonasi
    for (const c of await chats()) { const l = c.l;
      await tg.send(c.c, [T(l, 'digest', n, d1.length, pipSum(d1), d1.filter(won).length), G.length ? T(l, 'digest2', G.length, G.filter(won).length, pipSum(G)) : '', ...(fz ? [T(l, 'digFc', ...fz)] : [])].filter(Boolean).join('\n')); }
  }
  let goldPlan = String((await db.kvGet('gold_plan')) || 'q');   // v56: chiqish rejasi — q (tez foyda, sukut), b (muvozanatli), p (sabrli); egasi Sozlamada tanlaydi
  brain = BRAIN.make({ db, mk, news, log, watch, scalp: process.env.SCALP_RESEARCH === '1', plan: () => goldPlan, onNew, onResult, onFill, onLock, onZone, onLevel, onSkip, onDigest, onBreak: (x, t, now) => sc.brk(x, t, now) });
  // v61: «Skalping» sahifasi (76% qoidasi, sinov rejimi, lib/sc.js) — alohida jadval va hisob; Telegramga faqat yoqqanlarga (prefs.sk, /skalp on)
  const scP = v => (v >= 0 ? '+' : '−') + String(Math.abs(v) < 10 ? +Math.abs(v).toFixed(1) : Math.round(Math.abs(v))) + ' pips', scF = v => fm(v, 'XAUUSD'), scD = (r, l) => T(l, r.s > 0 ? 'buy' : 'sell'), scR = (r, l) => T(l, r.res === 'time' ? 'scTime' : r.res === 'lk' ? 'scLk' : r.res === 'tp' ? 'scTg' : 'scSl');
  // Kuchli darajalar tarixi 2024-yildan (lib/keyhist.js) — bir marta, fonda, faqat tekshiruv uchun (/healthz?s=2); v67: sahifalarda faqat robot bergan signallar (lib/day.js, lib/sc.js)
  const hist = KEYHIST.make({ db, oanda, LAB: brain.LAB, TREND: brain.TREND, log }), histRun = async n => { if (await hist.start() === -1 && n < 30) setTimeout(() => histRun(n + 1), 12e4).unref(); };
  const day = DAY.make({ db, LAB: brain.LAB, TREND: brain.TREND, keys: () => brain.keyView(watch[0]), plan: () => goldPlan, price: () => { const v = brain.st.lvl[watch[0]]; return v && v.p != null ? { p: v.p, at: v.at } : null; } });
  const sc = SC.make({ db, mk, LAB: brain.LAB, TREND: brain.TREND, news, log, keys: () => brain.keyView(watch[0]),
    onNew: async ({ id, rec: r }) => { if (!tg || !tg.me()) return; const ms = []; for (const c of await chats()) { if (c.p.sk !== true) continue; const q = await tg.send(c.c, T(c.l, 'scNew', id, scD(r, c.l), scF(r.e), scF(r.sl0), scF(r.t3), scF(r.t1), scF(r.lk)) + (r.z ? '\n' + znT(r.z, c.l) : '')); if (q && q.ok) ms.push({ c: c.c, m: q.result.message_id }); } if (ms.length) await db.q('UPDATE sc SET msgs=$2 WHERE id=$1', [id, JSON.stringify(ms)]); },
    onStep: async ({ id, rec: r, ev }) => { if (!tg || !tg.me()) return; const ms = ((await db.q('SELECT msgs FROM sc WHERE id=$1', [id])).rows[0] || {}).msgs || []; if (!ms.length) return; const C = new Map((await chats()).map(x => [x.c, x])); for (const m of ms) { const l = (C.get(String(m.c)) || { l: 'uz' }).l; await tg.send(m.c, ev === 'lock' ? T(l, 'scLock', id, scF(r.lk)) : T(l, 'scEnd', id, scD(r, l), scP(r.p), scR(r, l)), undefined, m.m); } } });
  const today = TODAY.make({ mk, news, db, LAB: brain.LAB, log, watch: () => watch });
  // v52: narx prognozi (zona, darajaga yetish, sham yopilishi) va uning jonli tekshiruvi
  const forecast = FORECAST.make({ db, mk, oanda, news, curOf: s => NEWS.CUR[s] || ['USD'], FC: brain.FC, LAB: brain.LAB, TREND: brain.TREND, log, watch: () => watch });
  // Strategiyalar laboratoriyasi: limitsiz manbadagi hamma instrumentlar + kuzatuvdagilar (Twelve Data hisobidan ham)
  const strat = STRATLAB.make({ db, mk, oanda, LAB: brain.LAB, log, list: () => watch.slice() });
  brain.setStrats(strat);

  async function mark(id, uid, m, l = 'uz') {
    await db.q(`UPDATE signals SET marks = CASE WHEN $3='' THEN marks - $2 ELSE marks || jsonb_build_object($2::text, jsonb_build_object('m',$3::text,'at',$4::bigint)) END WHERE id=$1`, [id, String(uid), m, Date.now()]);
    return T(l, { in: 'mkIn', no: 'mkNo', miss: 'mkMiss', '': 'mkOff' }[m]);
  }
  const sigOut = (x, uid) => { const r = x.rec, f = x.feat || {}; return { id: x.id, key: r.key, web: !!f.web, src: x.src, sym: x.sym, dir: x.dir, sc: x.sc, st: x.st, res: x.res, R: x.r, e: r.e, sl: r.sl, sl0: r.sl0, t1: r.t1, t2: r.t2, t3: r.t3, t: r.created, opened: r.opened, xt: r.xt, exit: r.exit, mk: r.opened != null && r.opened === r.created, em: f.em || null, eng: r.eng || null, kd: r.kd || null, lvk: r.lvk || null, L: r.L != null ? r.L : null, z: r.z || null, age: f.lv ? f.lv.age : null, pl: r.pl || null, lk: r.lk != null ? r.lk : null, om: r.om || null, pm: r.pm || null, el: f.el != null ? f.el : null, eh: f.eh != null ? f.eh : null, model: r.model, ses: f.ses || '', kz: r.kz, fl: r.fl || {}, ind: f.ind ? [f.ind.n_ok, f.ind.n_all] : null, stb: f.st ? { b: f.st.b, a: f.st.a || [], o: f.st.o || [], m: f.st.m || [], sc0: f.st.sc0, nm: Object.fromEntries([...(f.st.a || []), ...(f.st.o || [])].map(id => [id, STRAT.CAT[id] ? STRAT.CAT[id].name : id])) } : null, mark: x.marks && x.marks[uid] ? x.marks[uid].m : '', dup: !!x.dup, bad: !!x.bad }; };
  if (tg) {
    tg.H.kb = KB; tg.H.onMark = mark;
    const prefsOf = async uid => Object.assign({ thr: 90, sthr: 75 }, ((await db.q('SELECT prefs FROM users WHERE id=$1', [uid])).rows[0] || {}).prefs || {});
    const setPref = (uid, o) => db.q('UPDATE users SET prefs = prefs || $2::jsonb WHERE id=$1', [uid, JSON.stringify(o)]);
    const statTxt = async l => { const L = (await brain.stats()).rows.filter(x => !x.dup && !x.bad).map(x => x.rec).filter(r => r.st === 'closed' && r.R != null), g = { gl: [], gn: [], gt: [], go: [], gs: [] };
      for (const r of L) g[r.src === 'scalp' ? 'gs' : r.pl ? (r.kd === 'lv' ? 'gl' : 'gn') : r.eng === 'trend' ? 'gt' : 'go'].push(r);
      if (!L.length) return T(l, 'statNone', 0);
      return [T(l, 'statHead'), ...Object.keys(g).filter(k => g[k].length).map(k => T(l, 'statSum', T(l, k), g[k].length, g[k].filter(r => r.R > 0).length, pipSum(g[k]))), '', g.gl.length < 30 ? T(l, 'statFew', g.gl.length) : ''].join('\n').trim(); };
    // Eng yaqin kuchli darajalar, order narxlari va yaqinda tegilganlari
    const lvlTxt = async l => { const v = await brain.keyView(watch[0]), q = v && v.lv; if (!q) return T(l, 'waitData'); const out = [T(l, 'lvHead')], now = Date.now(), f = x => fm(x, watch[0]);
      for (const [a, up] of [[q.u[0], true], [q.d[0], false]]) if (a) out.push(T(l, 'lvRow', up ? '🟢 BUY' : '🔴 SELL', LVK(a.L, a.k, up, l), a.d) + (a.z ? '\n    ' + znT(a.z, l) : '') + (a.z && !brain.ZONE.pass(a.z) ? '\n    ' + T(l, 'lvWeak') : a.sl != null ? '\n    ' + T(l, 'lvOrd', up ? 'Buy Stop' : 'Sell Stop', f(a.px), f(a.sl), f(a.tp)) : ''));
      for (const w of q.wait) if (w.t > now) out.push(T(l, 'lvWait', LVK(w.L, w.k, w.s > 0, l), T(l, 'hrs', Math.max(1, Math.ceil((w.t - now) / 36e5))))); return out.join('\n'); };
    const zoneTxt = async l => { const n = news.risk(watch[0]); return await lvlTxt(l) + (n ? '\n' + T(l, 'newsGate', esc(n.cur + ' ' + n.title), n.m >= 0 ? T(l, 'inM', n.m) : T(l, 'agoM', -n.m), Math.max(1, Math.round((n.until - Date.now()) / 6e4))) : ''); };
    const sgState = (o, l) => o.st === 'closed' ? (o.R == null ? T(l, o.res === 'skip' ? 'sgSkip' : o.res === 'exp' ? 'sgExp' : 'whyNo') : (T(l, resKey(o)) || o.res) + ' ' + resTxt(o)) : o.st === 'open' ? T(l, 'sgOpen') : T(l, 'sgWait');
    Object.assign(tg.H.cmd, {
      '/yordam': async ({ link, lang }) => { const p = await prefsOf(link.user_id); return T(lang, 'help', T(lang, p.zn === false ? 'off' : 'on')); },
      '/start': ({ lang }) => T(lang, 'started'),
      '/holat': async ({ lang: l }) => { const s = brain.status(), b = s.budget, pv = s.provider || {};
        return [`🕒 ${esc(BL.ses(l, s.ses.label))} · NY ${s.ses.ny}`, ...watch.map(w => s.last[w] ? `${w}: <b>${fm(s.last[w].price, w)}</b>` : `${w}: ${T(l, 'waitData')}`), await zoneTxt(l), T(l, 'planNow', T(l, 'pl' + s.plan.toUpperCase())),
          pv.name === 'MT5' ? T(l, 'srcMt5', esc(pv.acct || 'broker'), b.used, b.daily) : pv.name === 'OANDA' ? T(l, 'srcOanda') + (pv.err ? ' ⚠️ ' + esc(pv.err) : '') + (pv.crypto ? T(l, 'srcCrypto') + (pv.cerr ? ' ⚠️ ' + esc(pv.cerr) : '') : '') : T(l, 'srcTd', b.used, b.daily) + (feedHash ? T(l, 'mt5Off') : ''),
          s.sc ? (() => { const a = Math.max(0, Math.round((Date.now() - s.sc.at) / 1000)); return a < 120 ? T(l, 'scanS', a) : T(l, 'scanM', Math.round(a / 60)); })() : '',
          s.err ? '⚠️ ' + esc(s.err) : ''].filter(Boolean).join('\n'); },
      '/signallar': async ({ link, lang: l }) => { const r = (await brain.stats()).rows.filter(x => !x.dup && !x.bad).slice(0, 5); if (!r.length) return T(l, 'noSig');
        return r.map(x => { const o = sigOut(x, link.user_id); return `#${o.id} ${o.kd === 'lv' ? '⭐ ' : ''}${o.dir === 'buy' ? '🟢 BUY' : '🔴 SELL'} ${fm(o.e, o.sym)} · ${sgState(o, l)}`; }).join('\n'); },
      '/zona': async ({ link, args, lang: l }) => { const a = String(args[0] || '').toLowerCase(), on = ['on', '1', 'yoq', 'yoqish', 'вкл'].includes(a), off = ['off', '0', 'ochir', 'oʻchir', 'выкл'].includes(a), p = await prefsOf(link.user_id);
        if (on || off) await setPref(link.user_id, { zn: on }); const v = on ? true : off ? false : p.zn !== false;
        return [await zoneTxt(l), T(l, 'zoneSet', T(l, v ? 'on' : 'off'))].join('\n'); },
      '/oddiy': ({ lang: l }) => T(l, 'oldCmd'),
      '/stat': ({ lang }) => statTxt(lang),
      '/prognoz': async ({ args, lang: l }) => {   // v52: zona, sham yopilishi, yangilik va tekshirilgan aniqlik
        const s = String(args[0] || watch[0] || 'XAUUSD').toUpperCase().replace(/[^A-Z]/g, ''); if (!brain.LAB.TD[s] || !forecast.free(s)) return T(l, 'strBad').replace(/\/[a-z]+/, l === 'uz' ? '/prognoz' : '/forecast');
        let b; try { b = await forecast.brief(s); } catch (e) { log('prognoz bot: ' + ((e && e.message) || e)); return T(l, 'fcErr'); }
        const zs = [1, 4, 24].filter(h => b.z[h]); if (!zs.length) return T(l, 'fcClosed');
        const m = b.ev ? Math.max(1, Math.round((b.ev.t - Date.now()) / 6e4)) : 0, z30 = b.rep && b.rep.s && b.rep.s.z[4];
        return [T(l, 'fcHead', s, fm(b.px, s)), ...zs.map(h => T(l, 'fcZone', h === 1 ? T(l, 'hr1') : T(l, 'hrs', h), fm(b.z[h][0], s), fm(b.z[h][1], s))),
          ['H4', 'D1'].filter(k => b.c[k]).map(k => T(l, 'fcCandle', k, T(l, b.c[k].p >= .5 ? 'fcUp' : 'fcDn'), Math.round(Math.max(b.c[k].p, 1 - b.c[k].p) * 100))).join('\n'),
          b.ev ? T(l, 'fcNews', esc(b.ev.cur + ' ' + b.ev.title), m < 60 ? T(l, 'mins', m) : T(l, 'hmi', Math.floor(m / 60), m % 60)) : '',
          z30 && z30[0] >= 50 ? T(l, 'fcAcc', z30[0], (z30[2] / z30[0] * 100).toFixed(0)) : '', T(l, 'fcNote')].filter(Boolean).join('\n'); },
      '/skalp': async ({ link, args, lang: l }) => { const a = String(args[0] || '').toLowerCase(), on = ['on', '1', 'yoq', 'yoqish', 'вкл'].includes(a), off = ['off', '0', 'ochir', 'oʻchir', 'выкл'].includes(a), p = await prefsOf(link.user_id); if (on || off) await setPref(link.user_id, { sk: on });
        const v = await sc.view(true), w = v.live, X = v.list.filter(r => !r.o).slice(0, 5); return [T(l, 'scHead'), ...(X.length ? X : [null]).map(r => !r ? T(l, 'scNone') : `#S${r.id} ${scD(r, l)} ${LVK(r.L, r.k, r.s > 0, l)} @ ${scF(r.e)} · ${r.st === 'open' ? T(l, 'sgOpen') : `${scP(r.p)} (${scR(r, l)})`}`), w.n ? T(l, 'scLive', w.n, w.w, scP(w.p)) : '', T(l, 'scSet', T(l, (on ? true : off ? false : p.sk === true) ? 'on' : 'off'))].filter(Boolean).join('\n'); },
      '/bal': ({ lang: l }) => T(l, 'oldCmd'), '/hammasi': ({ lang: l }) => T(l, 'oldCmd'),
      '/til': async ({ link, args, lang: l }) => { const v = String(args[0] || '').toLowerCase().slice(0, 2); if (!['uz', 'en', 'ru'].includes(v)) return T(l, 'langAsk'); await setPref(link.user_id, { lang: v }); return T(v, 'langSet'); },
      '/strategiya': async ({ args, lang: l }) => {
        const sym = String(args[0] || watch[0] || 'XAUUSD').toUpperCase().replace(/[^A-Z]/g, ''); if (!brain.LAB.TD[sym]) return T(l, 'strBad');
        const out = [];
        for (const mode of ['d', 's']) { const rep = await strat.get(sym, mode); if (!rep || !Array.isArray(rep.rows) || !rep.rows.length) { if (mode === 'd') out.push(T(l, 'strNone')); continue; }
          const P = rep.rows.filter(r => r.st === 'proven').sort((a, b) => b.avg - a.avg), M = rep.rows.filter(r => r.st === 'maybe').sort((a, b) => b.avg - a.avg).slice(0, 5), row = r => T(l, 'strRow', esc(STRAT.CAT[r.id] ? STRAT.CAT[r.id].name : r.id), r.n, rfm(r.avg));
          out.push('', T(l, 'strHead', sym, T(l, mode === 's' ? 'modeS' : 'modeD'), rep.bars), ...(P.length ? [T(l, 'strProven'), ...P.slice(0, 6).map(row)] : [T(l, 'strNo')]), ...(M.length ? [T(l, 'strMaybe'), ...M.map(row)] : [])); }
        return out.join('\n').trim(); },
    });
  }

  const ACT = Object.assign({}, auth.ACT, {
    signals: { need: 'full', fn: async ({ b, u }) => { const per = [7, 30].includes(+b.per) ? +b.per : 0, src = ['intra', 'scalp'].includes(b.src) ? b.src : '', sym = brain.LAB.TD[String(b.sym || '').toUpperCase()] ? String(b.sym).toUpperCase() : '';
      const kd = ['lv', 'old'].includes(b.kd) ? b.kd : '', { rows, act, sum, nLv, nOld } = await brain.stats({ per, src, sym, kd }), n = Math.max(20, Math.min(500, +b.n || 150)); return { ok: true, list: rows.slice(0, n).map(x => sigOut(x, u.id)), act: act.slice(0, 60).map(x => sigOut(x, u.id)), total: rows.length, nLv, nOld, sum, eng: brain.status(), prefs: u.prefs || {} }; } },
    scalp: { need: 'full', fn: async ({ b, u }) => Object.assign({ ok: true, sk: (u.prefs || {}).sk === true }, await sc.view(b.full === true, Math.max(5, Math.min(500, +b.n || 300)))) },   // v61: Skalping sahifasi — holat va robot bergan signallar
    day: { need: 'full', fn: async ({ b }) => Object.assign({ ok: true }, await day.view(b.full === true, Math.max(5, Math.min(500, +b.n || 300)))) },   // v63: Day trade sahifasi — darajalar, ochiq savdo va robot bergan signallar
    // v45: signal sabablari (^ tugmasi ochilganda): shartlar izohi + kirish atrofidagi va TP1 yoʻlidagi darajalar. Roʻyxat yengil qoladi, bu alohida olinadi.
    why: { need: 'full', rl: ['why', 240, 6e4], fn: async ({ b }) => { const id = Math.floor(+b.id); if (!(id > 0 && id < 2e9)) return { ok: false, err: 'bad' };
      const r = (await db.q('SELECT src,sym,dir,sc,rec,feat,created_at FROM signals WHERE id=$1', [id])).rows[0]; if (!r) return { ok: false, err: 'none' }; const f = r.feat || {};
      const why = f.why || (r.src === 'intra' ? await brain.backfillWhy(id, r) : null);   // eski Day signal: sabablar signal yozilgan paytdagi shamlardan qayta hisoblanadi (bir marta, saqlanadi)
      return { ok: true, id, src: r.src, sc: r.sc, ck: f.ck || null, why: why || null }; } },
    recs: { need: 'full', fn: async () => { const { rows } = await brain.stats(); return { ok: true, recs: rows.map(x => Object.assign({}, x.rec, { sid: x.id, dup: x.dup ? 1 : undefined, bad: x.bad ? 1 : undefined })) }; } },
    report: { need: 'full', fn: async () => ({ ok: true, skip: 'server' }) },   // v56: signalni faqat server yozadi (eski ochiq sahifalar uchun qoldirilgan)
    prefs: { need: 'full', fn: async ({ b, u }) => {   // Telegram uchun: chegara, til, lot va bekor xabarlari
      const c = (v, lo, d) => Number.isFinite(+v) ? Math.max(lo, Math.min(100, Math.round(+v))) : d, p = {};
      if (b.thr != null) p.thr = c(b.thr, 0, 90); if (b.sthr != null) p.sthr = Math.min(80, c(b.sthr, 0, 75)); if (['uz', 'en', 'ru'].includes(b.lang)) p.lang = b.lang;
      if (typeof b.lot === 'boolean') p.lot = b.lot; if (typeof b.cx === 'boolean') p.cx = b.cx; if (typeof b.all === 'boolean') p.all = b.all; if (typeof b.zn === 'boolean') p.zn = b.zn; if (typeof b.ns === 'boolean') p.ns = b.ns; if (typeof b.sk === 'boolean') p.sk = b.sk;
      await db.q("UPDATE users SET prefs = prefs || $2::jsonb WHERE id=$1", [u.id, JSON.stringify(p)]); return { ok: true, prefs: Object.assign({}, u.prefs || {}, p) }; } },
    mark: { need: 'full', rl: ['mark', 300, 36e5], fn: async ({ b, u }) => { const m = ['in', 'no', 'miss', ''].includes(b.m) ? b.m : null; if (m == null) return { ok: false, err: 'bad' }; await mark(+b.id, u.id, m); return { ok: true }; } },
    tg_link: { need: 'full', rl: ['tgl', 20, 36e5], fn: async ({ u }) => {
      if (!tg) return { ok: false, err: 'notg' }; if (!tg.me()) return { ok: false, err: 'tgdown', msg: tg.err() };
      const code = S.newCode(8); await db.kvSet('tgc:' + code, { uid: u.id, exp: Date.now() + 15 * 60e3 });
      return { ok: true, code, bot: tg.me().username, link: `https://t.me/${tg.me().username}?start=${code}` };
    } },
    tg_status: { need: 'full', fn: async ({ u }) => ({ ok: true, on: !!tg, bot: tg && tg.me() ? tg.me().username : null, err: tg ? tg.err() : '', chats: (await db.q('SELECT chat_id,prefs,linked_at FROM tg WHERE user_id=$1', [u.id])).rows.map(x => ({ id: String(x.chat_id), prefs: x.prefs, at: +new Date(x.linked_at) })) }) },
    gold_plan: { need: 'owner', fn: async ({ b, u, req }) => { if (brain.TREND.PLAN[b.pl] === undefined) return { ok: false, err: 'bad' }; goldPlan = b.pl; await db.kvSet('gold_plan', goldPlan); await db.audit(u.id, 'gold_plan', goldPlan, req.ip); return { ok: true, plan: goldPlan }; } },   // faqat yangi signallarga; ochiq savdo oʻz rejasi bilan tugaydi
    news: { need: 'full', fn: async () => ({ ok: true, events: news.upcoming(), err: news.st.err, at: news.st.at }) },
    today: { need: 'full', fn: async () => Object.assign({ ok: true }, await today.get()) },
    forecast: { need: 'full', rl: ['fc', 1200, 36e5], fn: async ({ b }) => { const sym = String(b.sym || 'XAUUSD').toUpperCase(); if (!brain.LAB.TD[sym]) return { ok: false, err: 'sym' }; if (!forecast.free(sym)) return { ok: false, err: 'src' };
      try { return await forecast.view(sym); } catch (e) { log('prognoz ' + sym + ': ' + ((e && e.message) || e)); return { ok: false, err: 'calc', msg: String((e && e.message) || e).slice(0, 160) }; } } },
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
  // v52: skript faqat oʻz serverimizdan; tashqi manbalar — shriftlar (Google), grafik oynalari (TradingView), AI tahlil (api.anthropic.com, foydalanuvchi kaliti bilan)
  const CSP = ["default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' https://fonts.gstatic.com", "img-src 'self' data: blob:",
    "connect-src 'self' https://api.anthropic.com https://api.twelvedata.com https://script.google.com https://script.googleusercontent.com", "frame-src https://*.tradingview.com https://*.tradingview-widget.com",
    "worker-src 'self'", "manifest-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'self'"].join('; ');
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'SAMEORIGIN', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'Content-Security-Policy': CSP });
    if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000'); next();
  });
  // ?s=1 — umumiy hisob (shaxsiy maʼlumotsiz), ?s=2 — tarix yuklanishi: yangi versiya ishlayotganini kirmasdan tekshirish uchun
  const VER = ((require('fs').readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/aitt-v(\d+)/) || [])[1]) || '';
  app.get('/healthz', async (req, res) => { let s = null, d = null; if (req.query.s === '2') return res.json({ ok: true, v: VER, hist: hist.view(), plans: Object.fromEntries(['q', 'b', 'p'].map(k => [k, SC.sum(hist.list(k))])), ...(req.query.l === '1' ? { rows: hist.list('q').map(r => [r.t / 1e3, r.s, r.L, r.age, r.e, r.sl0, r.t1, r.t3, r.p, r.res, r.xt / 1e3].join(',')) } : {}) }); if (req.query.s === '1') { try { [s, d] = await Promise.race([Promise.all([sc.view(false), day.view(false)]), new Promise(r => setTimeout(() => r([null, null]), 2500))]); } catch (e) { s = null; } } res.json({ ok: true, v: VER, ...(s ? { sc: { err: !!s.err, open: !!s.open, live: s.live, old: s.old }, day: { open: !!d.open, live: d.live, old: d.old, stop: d.key && d.key.stop.k, lv: d.key && d.key.lv && [...d.key.lv.u, ...d.key.lv.d].map(q => [q.L, q.z ? q.z.ok.join('') : null]) } } : {}) }); });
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
    const v = await mk.tick(s); res.json(v ? { ok: true, p: v.p, t: v.t, src: v.src, b: v.b, a: v.a } : { ok: false });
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
  if (process.env.ROBOT !== '0') { brain.start(); sc.start(); setTimeout(() => histRun(0), +process.env.HIST_DELAY || 45e3).unref(); }
  if (process.env.FORECAST !== '0') forecast.start(+process.env.FORECAST_DELAY || 15e3);
  if (process.env.STRATS !== '0') strat.start(+process.env.STRATS_DELAY || 90e3);
  setInterval(() => db.q("DELETE FROM sessions WHERE expires_at < now(); DELETE FROM invites WHERE expires_at < now() - interval '30 days'; DELETE FROM kv WHERE k LIKE 'tgc:%' AND updated_at < now() - interval '1 day'").catch(() => {}), 36e5).unref();
  const bye = () => { log('toʻxtatilmoqda…'); brain.stop(); sc.stop(); hist.stop(); forecast.stop(); if (tg) tg.stop(); srv.close(() => db.end().then(() => process.exit(0))); setTimeout(() => process.exit(0), 5e3).unref(); };
  process.on('SIGTERM', bye); process.on('SIGINT', bye);
  return { app, srv, brain, sc, hist, day, mk, tg, auth, feed, fw, strat, forecast };
}
if (require.main === module) main().catch(e => { console.error('Ishga tushmadi:', e.message || e); process.exit(1); });
module.exports = { main };
