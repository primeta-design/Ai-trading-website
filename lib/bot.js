'use strict';
/* Telegram xabarlari va buyruqlari (har foydalanuvchiga oʻz tilida — users.prefs.lang). Signal hisobi saytdagi bilan bitta joydan: lib/site.js (START dan beri). */
const BL = require('./botlang'), { esc } = require('./tg'), SCK = require('./sc').K, T = BL.t, S = 'XAUUSD', PIP = .1;
const f2 = v => (v == null ? '—' : (+v).toFixed(2)), lvn = L => (+L).toLocaleString('en-US'), ON = ['on', '1', 'yoq', 'yoqish', 'вкл'], OFF = ['off', '0', 'ochir', 'oʻchir', 'выкл'];
const pips = v => (v >= 0 ? '+' : '−') + String(Math.abs(v) < 10 ? +Math.abs(v).toFixed(1) : Math.round(Math.abs(v))) + ' pips', side = (s, l) => T(l, s > 0 ? 'buy' : 'sell');
const inPips = (a, b) => ` (${Math.round(Math.abs(a - b) / PIP)} pips)`;

function make({ tg, db, mk, news, log = console.log }) {
  let brain = null, site = null, forecast = null, strat = null, idea = null; const on = () => !!(tg && tg.me());
  const bind = o => { ({ brain, site, forecast, strat = null, idea = null } = o); };

  /* Ulangan foydalanuvchilar: tili, xabar sozlamalari, vaqt mintaqasi va saytdagi balans / risk */
  async function chats() {
    const rows = (await db.q("SELECT t.chat_id, u.id AS uid, u.prefs, d.data->'set'->'v'->'v' AS v FROM tg t JOIN users u ON u.id=t.user_id LEFT JOIN docs d ON d.user_id=u.id")).rows;
    return rows.map(x => { const p = Object.assign({ lot: true, zn: true, dt: true, sk: false, ai: true }, x.prefs || {}); return { c: String(x.chat_id), uid: x.uid, p, l: BL.lang(p.lang), v: money.of(p, x.v) }; });
  }
  const byChat = async () => new Map((await chats()).map(x => [x.c, x]));

  // ---------- matn boʻlaklari ----------
  const money = (v, usc) => (usc ? '' : '$') + (+v).toFixed(2) + (usc ? ' USC' : '');
  money.of = (p, v) => ({ bal: +(p.bal != null ? p.bal : v && v.bal) || 0, risk: +(p.risk != null ? p.risk : v && v.risk) || 1, acct: p.acct || (v && v.acct) || 'USD' });
  function lotLine(e, sl, v, l) {
    if (!v || !(v.bal > 0)) return ''; const x = brain.LAB.lotCore(e, sl, null, null, { bal: v.bal, rp: v.risk, cs: brain.LAB.INS[S].cs, q: 1, add: brain.LAB.INS[S].sp }); if (!x || !x.ok) return '';
    const pc = x.real / v.bal * 100; return T(l, x.min && pc >= 3 && pc >= 2 * v.risk ? 'lotMin' : 'lot', x.lot.toFixed(2), money(x.real, v.acct === 'USC'), pc >= 10 ? Math.round(pc) : +pc.toFixed(1));   // haqiqiy ulush (lot yaxlitlanadi), sozlamadagi foiz emas
  }
  const ageT = (s, l) => { const h = Math.floor((s || 0) / 3600); return h >= 48 ? T(l, 'dys', Math.floor(h / 24)) : T(l, 'hrs', Math.max(24, h)); };
  /* daraja tekshiruvi (assets/zone.js) — «4/5 — ✓ Trend · ✓ SMC · ✗ ICT …» */
  const znT = (z, l) => (z && z.ok ? T(l, 'zn', z.n, ['Trend', 'SMC', 'ICT', T(l, 'znF'), T(l, 'znS')].map((x, i) => (z.ok[i] ? '✓ ' : '✗ ') + x).join(' · ')) : '');
  const hold = (m, l) => T(l, 'holdMax', m % 60 === 0 ? T(l, m === 60 ? 'hr1' : 'hrs', m / 60) : T(l, 'mins', m));
  /* savdo rejasi — Day trade va Skalpingda bir xil: tomon, kirish, SL, nishon, qulf [narx, yangi SL, +pips], eng koʻp vaqt (daqiqa) */
  const planT = (ty, s, e, sl, tp, lk, m, l) => [`${side(s, l)} <b>${S}</b> · <b>${T(l, ty)}</b>`, T(l, 'entMkt', f2(e)), T(l, 'slL', f2(sl), inPips(sl, e)), T(l, 'target', f2(tp), inPips(tp, e)) + (m > 0 ? ' · ' + hold(m, l) : ''), lk ? T(l, 'lockAt', f2(lk[0]), f2(lk[1]), lk[2]) : ''];
  /* foydalanuvchining oʻz vaqti (saytdan olinadi: prefs.tz) */
  const clock = (t, tz, day) => { try { const o = {}; for (const p of new Intl.DateTimeFormat('en-GB', { timeZone: tz || 'America/New_York', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t)) o[p.type] = p.value; return (day ? `${o.day.padStart(2, '0')}.${o.month.padStart(2, '0')} ` : '') + `${o.hour}:${o.minute}`; } catch (e) { return ''; } };
  const spanT = (a, b, l) => { const m = Math.max(1, Math.round((b - a) / 6e4)); return m < 60 ? T(l, 'mins', m) : m % 60 ? T(l, 'hmi', Math.floor(m / 60), m % 60) : T(l, m === 60 ? 'hr1' : 'hrs', m / 60); };
  const when = (a, b, c) => T(c.l, 'when', clock(a, c.p.tz), clock(b, c.p.tz), spanT(a, b, c.l));

  // ---------- Day trade signali: `signals` yozuvi ----------
  const KB = (id, m, l) => ({ inline_keyboard: [[['in', 'kbIn'], ['no', 'kbNo'], ['miss', 'kbMiss']].map(([k, t]) => ({ text: (m === k ? '● ' : '') + T(l, t), callback_data: `m:${id}:${k}` }))] });
  const PL = r => brain.TREND.PLAN[r.pl] || { at: 30, lk: 10 }, sl0 = r => (r.sl0 != null ? r.sl0 : r.sl), tp = r => (r.t3 != null ? r.t3 : r.t1), pn = r => Math.round(brain.LAB.pipsNet(r)), won = r => brain.LAB.pipsNet(r) > 0;
  let ACC = { at: 0, f: null };   // shunday signallar tarixda necha foiz foydada yopilgani (5 daqiqa kesh)
  async function acc() { if (ACC.f && Date.now() - ACC.at < 3e5) return; try { ACC = { at: Date.now(), f: brain.LAB.accMk((await brain.stats()).rows.filter(x => !x.dup && !x.bad).map(x => x.rec)) }; } catch (e) { ACC = { at: Date.now() - 24e4, f: ACC.f || brain.LAB.accMk([]) }; } }
  function accLine(r, l) { const a = (ACC.f || brain.LAB.accMk([]))({ e: r.e, sl: sl0(r), t1: r.t1, mode: 'swing', sym: r.sym, mkt: true, eng: r.eng, pl: r.pl, kd: r.kd }); return a ? T(l, r.pl === 'p' ? 'accP' : 'accL', Math.round(a.p * 100), a.n, Math.round(a.rand * 100), a.be != null ? Math.round(a.be * 100) : '—') : ''; }
  function text(id, r, f, l, v, p) {
    return [...planT('tyD', r.dir === 'buy' ? 1 : -1, r.e, sl0(r), tp(r), r.lk != null ? [r.t1, r.lk, PL(r).at] : null, r.om, l), p && p.lot === false ? '' : lotLine(r.e, sl0(r), v, l), r.L != null ? T(l, 'whyLv', lvn(r.L), ageT(f && f.lv && f.lv.age, l)) : '', znT(r.z, l), accLine(r, l)].filter(Boolean).join('\n');
  }
  const resT = (k, l) => T(l, { tp: 'rTp', lk: 'rLk', time: 'rTm' }[k] || 'rSl'), resOf = r => (r.res === 'time' ? 'time' : r.res === 'tp2' || r.res === 'tp' ? 'tp' : r.fl && r.fl.tp1 && won(r) ? 'lk' : 'sl');
  /* xabardagi holat qatori: savdo ochiq / foyda qulflangan / yopildi — xabar oʻzi tahrirlanib boradi */
  const stLine = (r, l) => (r.st === 'open' ? (r.lk != null && r.fl && r.fl.tp1 ? T(l, 'stLock', f2(r.sl)) : T(l, 'stOpenMkt')) : r.R == null ? T(l, 'stMiss', T(l, 'whyNo')) : T(l, 'stDone', resT(resOf(r), l), pips(pn(r))));
  async function onNew({ id, rec, feat }) {
    if (!on()) return; await acc(); const ms = [];
    for (const c of await chats()) { if (c.p.dt === false) continue; const r = await tg.send(c.c, text(id, rec, feat, c.l, c.v, c.p) + '\n' + stLine(rec, c.l), KB(id, '', c.l)); if (r && r.ok) ms.push({ c: c.c, m: r.result.message_id }); }
    if (ms.length) await db.q('UPDATE signals SET msgs=$2 WHERE id=$1', [id, JSON.stringify(ms)]);
  }
  async function edit(id, rec, feat, msgs, marks) {   // asl xabardagi holat qatorini yangilash (tugma tanlovi saqlanadi)
    if (!on() || !msgs || !msgs.length) return; await acc(); const C = await byChat();
    for (const m of msgs) { const c = C.get(String(m.c)), l = c ? c.l : 'uz', k = c && marks && marks[c.uid] ? marks[c.uid].m : undefined;
      await tg.api('editMessageText', { chat_id: m.c, message_id: m.m, text: text(id, rec, feat, l, c && c.v, c && c.p) + '\n' + stLine(rec, l), parse_mode: 'HTML', disable_web_page_preview: true, reply_markup: KB(id, k, l) }); }
  }
  const head = (s, L, l) => [side(s, l), lvn(L)], dirS = r => (r.dir === 'buy' ? 1 : -1), NOC = { l: 'uz', p: {} };
  async function onLock({ id, rec, msgs, feat, marks }) {   // foyda qulflandi — «SL ni suring» (savdoga kirmaganini belgilaganlarga yuborilmaydi)
    await edit(id, rec, feat, msgs, marks); if (!on() || !msgs || !msgs.length) return; const C = await byChat(), P = PL(rec);
    for (const m of msgs) { const c = C.get(String(m.c)) || NOC, k = marks && marks[c.uid] ? marks[c.uid].m : ''; if (k !== 'no' && k !== 'miss') await tg.send(m.c, T(c.l, 'lockNow', ...head(dirS(rec), rec.L, c.l), P.at, f2(rec.sl)), undefined, m.m); }
  }
  async function onResult({ id, rec, msgs, feat, marks }) {
    await edit(id, rec, feat, msgs, marks); if (!on() || !msgs || !msgs.length || rec.R == null) return; const C = await byChat();
    for (const m of msgs) { const c = C.get(String(m.c)) || NOC; await tg.send(m.c, T(c.l, 'result', ...head(dirS(rec), rec.L, c.l), resT(resOf(rec), c.l), pips(pn(rec))) + '\n' + when(rec.opened || rec.created, rec.xt, c), undefined, m.m); }
  }
  // ---------- darajalar ----------
  /* kuchli daraja yaqin (≤100 pips) — narx kesib oʻtishidan oldin, order qoʻyib ulgurish uchun; faqat tekshiruvdan oʻtgani */
  async function onLevel(z) {
    if (!on()) return; const up = z.dir === 'buy';
    for (const c of await chats()) if (c.p.zn !== false) await tg.send(c.c, T(c.l, 'lvSoon', up ? 'BUY' : 'SELL', lvn(z.L), f2(z.price), Math.max(1, Math.round(z.dist / PIP)), ageT(z.age, c.l), up ? 'Buy Stop' : 'Sell Stop', f2(z.L + (up ? .1 : -.1)), f2(z.sl), f2(z.tp), znT(z.z, c.l)));
  }
  /* oldindan xabar yuborilgan daraja kesildi, lekin tekshiruvdan oʻtmadi — signal yoʻq; orderi boʻlganlar bilib tursin */
  async function onSkip(x) { if (on()) for (const c of await chats()) if (c.p.zn !== false) await tg.send(c.c, T(c.l, 'lvSkip', x.dir === 'buy' ? 'BUY' : 'SELL', lvn(x.L), znT(x.z, c.l))); }
  // ---------- Skalping signali: `sc` yozuvi (faqat yoqqanlarga: Sozlama yoki /skalp on) ----------
  async function scNew({ id, rec: r }) {
    if (!on()) return; const ms = [];
    for (const c of await chats()) { if (c.p.sk !== true) continue; const q = await tg.send(c.c, [...planT('tyS', r.s, r.e, r.sl0, r.t3, [r.t1, r.lk, SCK.at], r.cap || SCK.cap, c.l), c.p.lot === false ? '' : lotLine(r.e, r.sl0, c.v, c.l), r.L != null ? T(c.l, 'whyLv', lvn(r.L), ageT(r.age, c.l)) : '', znT(r.z, c.l), c.p.dt === false ? '' : T(c.l, 'one')].filter(Boolean).join('\n')); if (q && q.ok) ms.push({ c: c.c, m: q.result.message_id }); }
    if (ms.length) await db.q('UPDATE sc SET msgs=$2 WHERE id=$1', [id, JSON.stringify(ms)]);
  }
  async function scStep({ id, rec: r, ev }) {
    if (!on()) return; const ms = ((await db.q('SELECT msgs FROM sc WHERE id=$1', [id])).rows[0] || {}).msgs || []; if (!ms.length) return; const C = await byChat();
    for (const m of ms) { const c = C.get(String(m.c)) || NOC; await tg.send(m.c, ev === 'lock' ? T(c.l, 'lockNow', ...head(r.s, r.L, c.l), SCK.at, f2(r.lk)) : T(c.l, 'result', ...head(r.s, r.L, c.l), resT(r.res, c.l), pips(r.p)) + '\n' + when(r.t, r.xt, c), undefined, m.m); }
  }
  // ---------- AI signallari (lib/idea.js, /ai off bilan oʻchiriladi): bot topgani — hammaga, Claude suhbatda bergani — faqat soʻragan odamga, grafikdagi SMC rejasi — faqat 3/3 tasdiq va isbot boʻlsa ----------
  const aiOkT = (z, l) => (z ? T(l, 'aiOk', z.n, [T(l, 'aiT', z.al), T(l, 'aiZ', z.zn ? z.zn[2] : 0), T(l, 'aiM')].map((x, i) => (z.ok[i] ? '✓ ' : '✗ ') + x).join(' · ')) : ''), aiHT = (h, l) => (h ? T(l, 'aiH', h[0], h[1], lvn(h[2]), T(l, 'pf' + h[3])) : '');
  async function aiNew({ id, rec: r }) {
    if (!on() || (r.src === 's' && !(r.h && r.h[3] >= 2 && r.z && r.z.n === 3))) return; const ms = [];
    for (const c of await chats()) { if (c.p.ai === false || (r.src === 'c' && r.uid !== c.uid)) continue; const q = await tg.send(c.c, [...planT('tyA', r.s, r.e, r.sl0, r.t3, r.lk != null ? [r.t1, r.lk, Math.round(Math.abs(r.t1 - r.e) / PIP)] : null, r.cap, c.l), aiOkT(r.z, c.l), aiHT(r.h, c.l), r.src === 'c' ? T(c.l, 'aiC') : r.src === 's' ? T(c.l, 'aiS') : '', c.p.lot === false ? '' : lotLine(r.e, r.sl0, c.v, c.l)].filter(Boolean).join('\n')); if (q && q.ok) ms.push({ c: c.c, m: q.result.message_id }); }
    if (ms.length) await db.q('UPDATE ideas SET msgs=$2 WHERE id=$1', [id, JSON.stringify(ms)]);
  }
  async function aiStep({ id, rec: r, ev }) {
    if (!on()) return; const ms = ((await db.q('SELECT msgs FROM ideas WHERE id=$1', [id])).rows[0] || {}).msgs || []; if (!ms.length) return; const C = await byChat();
    for (const m of ms) { const c = C.get(String(m.c)) || NOC; await tg.send(m.c, ev === 'lock' ? T(c.l, 'lockNow', ...head(r.s, r.e, c.l), Math.round(Math.abs(r.t1 - r.e) / PIP), f2(r.lk)) : T(c.l, 'result', ...head(r.s, r.e, c.l), resT(r.res, c.l), pips(r.p)) + '\n' + when(r.t, r.xt, c), undefined, m.m); }
  }
  // ---------- hisob: saytdagi «Signal» sahifasi bilan bir xil ----------
  const TY = (m, l) => T(l, { s: 'tyS', a: 'tyA' }[m] || 'tyD'), ideas = async uid => (idea ? (await idea.list(uid).catch(() => [])).filter(r => r.ow && (r.st === 'open' || r.p != null)) : []);
  /* kunlik strategiyalar sinovida oxirgi 24 soatda nima oʻzgargani — faqat oʻzgarish boʻlsa (Day trade; Skalping xabarlari yoqilgan boʻlsa — u ham) */
  async function labTxt(c) {
    if (!strat) return ''; const RK = { proven: 3, maybe: 2, none: 1, few: 1, bad: 0 }, out = [];
    for (const m of [...(c.p.dt === false ? [] : ['d']), ...(c.p.sk === true ? ['s'] : [])]) {
      const g = await strat.changes(m).catch(() => null), L = ((g && g.L) || []).filter(e => e.at >= Date.now() - 864e5).flatMap(e => e.c); if (!L.length) continue;
      const part = (k, f) => { const a = L.filter(f), n = a.slice(0, 4).map(x => esc(strat.name(x.id))); return a.length ? T(c.l, k, n.join(', ') + (a.length > 4 ? ` +${a.length - 4}` : '')) : ''; };
      out.push(T(c.l, 'labHead', T(c.l, m === 's' ? 'tyS' : 'tyD')), part('labUp', x => RK[x.b] > RK[x.a]), part('labDn', x => RK[x.b] < RK[x.a]));
    }
    return out.filter(Boolean).join('\n');
  }
  async function onDigest() {   // kunlik xulosa: 24 soatlik natija, boshidan hisob, keyingi 24 soatlik oraliq, strategiyalar sinovidagi oʻzgarish
    if (!on()) return; const { list, sum } = await site.list(), t0 = Date.now() - 864e5, d = list.filter(r => r.st === 'closed' && r.xt >= t0), p = a => pips(a.reduce((x, r) => x + r.p, 0)); let z = null; try { z = (await forecast.brief(S)).z[24]; } catch (e) {}
    for (const c of await chats()) { const I = await ideas(c.uid), a = idea ? idea.sum(I) : { n: 0, w: 0, p: 0 }, D = d.concat(I.filter(r => r.st === 'closed' && r.xt >= t0)), n = sum.d.n + sum.s.n + a.n; await tg.send(c.c, [T(c.l, 'digest', list.concat(I).filter(r => r.t >= t0).length, D.length, p(D), D.filter(r => r.p > 0).length), n ? T(c.l, 'digest2', n, sum.d.w + sum.s.w + a.w, pips(sum.d.p + sum.s.p + a.p)) : '', z ? T(c.l, 'digFc', f2(z[0]), f2(z[1])) : '', await labTxt(c)].filter(Boolean).join('\n')); }
  }
  const sinceT = (l, p) => T(l, 'since', clock(site.START, p.tz, 1).slice(0, 5));
  async function lastTxt(l, p, m, n = 5, uid = null) {
    const A = (await site.list()).list.concat(m === 's' ? [] : await ideas(uid)).filter(r => !m || r.m === m).sort((x, y) => y.t - x.t).slice(0, n); if (!A.length) return T(l, 'noSig');
    return A.map(r => `${side(r.s, l)} <b>${lvn(r.L)}</b> · ${TY(r.m, l)} · ${clock(r.t, p.tz, 1)}${r.st === 'open' ? ` · ${T(l, r.lkd ? 'sgLock' : 'sgOpen')}` : ` → ${clock(r.xt, p.tz)} · ${resT(r.res, l)} · <b>${pips(r.p)}</b>`}`).join('\n');
  }
  async function statTxt(l, p, uid) { const { sum: s0 } = await site.list(), sum = { ...s0, a: idea ? idea.sum(await ideas(uid)) : { n: 0, w: 0, p: 0, o: 0 } }, n = sum.d.n + sum.s.n + sum.a.n; return [T(l, 'statHead'), sinceT(l, p), ...['d', 's', 'a'].map(m => T(l, 'statSum', TY(m, l), sum[m].n, sum[m].w, pips(sum[m].p)) + (sum[m].o ? ` · ${T(l, 'sgOpen')}: ${sum[m].o}` : '')), n < 30 ? T(l, 'statFew', n) : ''].filter(Boolean).join('\n'); }
  /* eng yaqin kuchli darajalar, order narxlari va yaqinda tegilganlari */
  async function lvlTxt(l) {
    const v = await brain.keyView(S), q = v && v.lv; if (!q) return T(l, 'waitData'); const out = [T(l, 'lvHead')], now = Date.now();
    for (const [a, up] of [[q.u[0], true], [q.d[0], false]]) if (a) out.push(T(l, 'lvRow', side(up ? 1 : -1, l), lvn(a.L), a.d) + (a.z ? '\n    ' + znT(a.z, l) : '') + (a.z && !brain.ZONE.pass(a.z) ? '\n    ' + T(l, 'lvWeak') : a.sl != null ? '\n    ' + T(l, 'lvOrd', up ? 'Buy Stop' : 'Sell Stop', f2(a.px), f2(a.sl), f2(a.tp)) : ''));
    for (const w of q.wait) if (w.t > now) out.push(T(l, 'lvWait', lvn(w.L), T(l, 'hrs', Math.max(1, Math.ceil((w.t - now) / 36e5)))));
    const n = news.risk(S); if (n) out.push(T(l, 'newsGate', esc(n.cur + ' ' + n.title), n.m >= 0 ? T(l, 'inM', n.m) : T(l, 'agoM', -n.m), Math.max(1, Math.round((n.until - now) / 6e4)))); return out.join('\n');
  }
  // ---------- buyruqlar ----------
  const prefsOf = async uid => ((await db.q('SELECT prefs FROM users WHERE id=$1', [uid])).rows[0] || {}).prefs || {}, setPref = (uid, o) => db.q('UPDATE users SET prefs = prefs || $2::jsonb WHERE id=$1', [uid, JSON.stringify(o)]);
  const sw = async (link, args, key, def) => { const a = String(args[0] || '').toLowerCase(), v = ON.includes(a) ? true : OFF.includes(a) ? false : null; if (v != null) await setPref(link.user_id, { [key]: v }); const p = await prefsOf(link.user_id); return p[key] == null ? def : p[key] === true; };
  async function mark(id, uid, m, l = 'uz') {
    await db.q(`UPDATE signals SET marks = CASE WHEN $3='' THEN marks - $2 ELSE marks || jsonb_build_object($2::text, jsonb_build_object('m',$3::text,'at',$4::bigint)) END WHERE id=$1`, [id, String(uid), m, Date.now()]);
    return T(l, { in: 'mkIn', no: 'mkNo', miss: 'mkMiss', '': 'mkOff' }[m]);
  }
  if (tg) {
    tg.H.kb = KB; tg.H.onMark = mark;
    Object.assign(tg.H.cmd, {
      '/yordam': ({ lang: l }) => T(l, 'help'), '/start': ({ lang: l }) => T(l, 'started'),
      '/holat': async ({ lang: l }) => { const s = brain.status(), pv = s.provider || {}, x = s.last[S], a = s.sc ? Math.max(0, Math.round((Date.now() - s.sc.at) / 1e3)) : null;
        return [`🕒 ${esc(BL.ses(l, s.ses.label))} · NY ${s.ses.ny}`, x ? `${S}: <b>${f2(x.price)}</b>` : T(l, 'waitData'), await lvlTxt(l), T(l, 'src', esc(pv.name || '—')) + (pv.err ? ' ⚠️ ' + esc(pv.err) : ''), a == null ? '' : a < 120 ? T(l, 'scanS', a) : T(l, 'scanM', Math.round(a / 60)), s.err ? '⚠️ ' + esc(s.err) : ''].filter(Boolean).join('\n'); },
      '/zona': async ({ link, args, lang: l }) => { const v = await sw(link, args, 'zn', true); return [await lvlTxt(l), T(l, 'zoneSet', T(l, v ? 'on' : 'off'))].join('\n'); },
      '/signallar': async ({ link, lang: l }) => { const p = await prefsOf(link.user_id); return [await lastTxt(l, p, '', 5, link.user_id), sinceT(l, p)].join('\n'); },
      '/stat': async ({ link, lang: l }) => statTxt(l, await prefsOf(link.user_id), link.user_id),
      '/skalp': async ({ link, args, lang: l }) => { const v = await sw(link, args, 'sk', false); return [`<b>${T(l, 'tyS')}</b>`, await lastTxt(l, await prefsOf(link.user_id), 's'), T(l, 'scSet', T(l, v ? 'on' : 'off'))].join('\n'); },
      '/ai': async ({ link, args, lang: l }) => { const v = await sw(link, args, 'ai', true); return [`<b>${T(l, 'tyA')}</b>`, await lastTxt(l, await prefsOf(link.user_id), 'a', 5, link.user_id), T(l, 'aiSet', T(l, v ? 'on' : 'off'))].join('\n'); },
      '/prognoz': async ({ lang: l }) => {   // oraliq, sham yopilishi, yangilik va tekshirilgan aniqlik
        let b; try { b = await forecast.brief(S); } catch (e) { log('prognoz bot: ' + ((e && e.message) || e)); return T(l, 'fcErr'); }
        const zs = [1, 4, 24].filter(h => b.z[h]); if (!zs.length) return T(l, 'fcClosed'); const m = b.ev ? Math.max(1, Math.round((b.ev.t - Date.now()) / 6e4)) : 0, z30 = b.rep && b.rep.s && b.rep.s.z[4];
        return [T(l, 'fcHead', f2(b.px)), ...zs.map(h => T(l, 'fcZone', h === 1 ? T(l, 'hr1') : T(l, 'hrs', h), f2(b.z[h][0]), f2(b.z[h][1]))), ...['H4', 'D1'].filter(k => b.c[k]).map(k => T(l, 'fcCandle', k, T(l, b.c[k].p >= .5 ? 'fcUp' : 'fcDn'), Math.round(Math.max(b.c[k].p, 1 - b.c[k].p) * 100))),
          b.ev ? T(l, 'fcNews', esc(b.ev.cur + ' ' + b.ev.title), m < 60 ? T(l, 'mins', m) : T(l, 'hmi', Math.floor(m / 60), m % 60)) : '', z30 && z30[0] >= 50 ? T(l, 'fcAcc', z30[0], (z30[2] / z30[0] * 100).toFixed(0)) : '', T(l, 'fcNote')].filter(Boolean).join('\n'); },
      '/til': async ({ link, args, lang: l }) => { const v = String(args[0] || '').toLowerCase().slice(0, 2); if (!['uz', 'en', 'ru'].includes(v)) return T(l, 'langAsk'); await setPref(link.user_id, { lang: v }); return T(v, 'langSet'); },
    });
  }
  return { bind, onNew, onLock, onResult, onLevel, onSkip, onDigest, scNew, scStep, aiNew, aiStep, chats, money };
}
module.exports = { make };
