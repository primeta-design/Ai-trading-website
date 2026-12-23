'use strict';
// Telegram bot: long polling (Railway'da domen yoki webhook sozlash shart emas). Ulash kodi, buyruqlar, setap tugmalari.
const BL = require('./botlang');
const esc = s => String(s == null ? '' : s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const sleep = ms => new Promise(r => setTimeout(r, ms));
function make({ token, db, log = console.log, fetchImpl = globalThis.fetch, base = 'https://api.telegram.org' }) {
  let me = null, off = 0, stopped = false, err = '', fails = 0;
  const H = { cmd: {}, onMark: null };
  async function api(m, p) {
    try { const r = await fetchImpl(`${base}/bot${token}/${m}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p || {}), signal: AbortSignal.timeout(m === 'getUpdates' ? 65e3 : 20e3) }); return await r.json(); }
    catch (e) { return { ok: false, description: e.message }; }
  }
  const send = (chat, text, kb, reply) => api('sendMessage', { chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true, reply_markup: kb, reply_parameters: reply ? { message_id: reply, allow_sending_without_reply: true } : undefined });
  async function start() {
    const r = await api('getMe'); if (!r.ok) { err = 'Telegram token ishlamadi: ' + (r.description || ''); log(err); return false; }
    me = r.result; await api('deleteWebhook', {});
    for (const [lc, m] of [[null, BL.MENU.uz], ['en', BL.MENU.en], ['ru', BL.MENU.ru], ['uz', BL.MENU.uz]]) await api('setMyCommands', Object.assign({ commands: m.map(([command, description]) => ({ command, description })) }, lc ? { language_code: lc } : {}));
    log('Telegram: @' + me.username + ' ishga tushdi'); loop(); return true;
  }
  async function loop() {
    while (!stopped) {
      const r = await api('getUpdates', { offset: off, timeout: 50, allowed_updates: ['message', 'callback_query'] });
      if (!r.ok) {
        // bitta tarmoq uzilishi (long polling da odatiy hol) xato deb koʻrsatilmaydi — ketma-ket 3 marta boʻlsagina
        fails++; const m = r.error_code === 409 ? 'Shu bot boshqa joyda ham ishlayapti (eski Apps Script bot?). U yerda «toxtatish» funksiyasini ishga tushiring.' : 'Telegram: ' + (r.description || 'xato');
        if (r.error_code || fails >= 3) err = m; if (r.error_code || fails === 3) log(m); await sleep(r.error_code === 409 ? 3e4 : 5e3); continue;
      }
      err = ''; fails = 0;
      for (const u of r.result) { off = u.update_id + 1; try { await handle(u); } catch (e) { log('tg handle: ' + e.message); } }
    }
  }
  // foydalanuvchi tili: saytdagi tanlov (users.prefs.lang); ulanmagan boʻlsa — Telegram ilovasining tili
  const tgLang = c => { c = String(c || '').slice(0, 2); return c === 'ru' || c === 'en' || c === 'uz' ? c : 'uz'; };
  async function linkOf(chat) { return (await db.q('SELECT t.*, u.prefs AS uprefs FROM tg t JOIN users u ON u.id=t.user_id WHERE t.chat_id=$1', [chat])).rows[0]; }
  const langOf = (link, from) => BL.lang((link && link.uprefs && link.uprefs.lang) || tgLang(from && from.language_code));
  async function handle(u) {
    if (u.callback_query) {
      const q = u.callback_query, m = /^m:(\d+):(in|no|miss)$/.exec(q.data || ''), link = await linkOf(q.from.id), l = langOf(link, q.from);
      if (!m || !link) return api('answerCallbackQuery', { callback_query_id: q.id, text: BL.t(l, link ? 'unknownBtn' : 'linkFirst') });
      const t = await H.onMark(+m[1], link.user_id, m[2], l);
      await api('answerCallbackQuery', { callback_query_id: q.id, text: t || BL.t(l, 'saved') });
      if (q.message && H.kb) await api('editMessageReplyMarkup', { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: H.kb(+m[1], m[2], l) });
      return;
    }
    const m = u.message; if (!m || !m.text || !m.chat || m.chat.type !== 'private') return;
    const [c0, ...args] = m.text.trim().split(/\s+/), cmd = BL.CMD[c0.toLowerCase().replace(/@.*$/, '')] || '';
    if (cmd === '/start' && args[0]) {
      const code = String(args[0]).toUpperCase().replace(/[^A-Z0-9]/g, ''), v = await db.kvGet('tgc:' + code);
      if (!v || v.exp < Date.now()) return send(m.chat.id, BL.t(tgLang(m.from && m.from.language_code), 'badCode'));
      await db.kvDel('tgc:' + code);
      await db.q("INSERT INTO tg(chat_id,user_id,prefs) VALUES($1,$2,'{}') ON CONFLICT(chat_id) DO UPDATE SET user_id=EXCLUDED.user_id, linked_at=now()", [m.chat.id, v.uid]);
      db.audit(v.uid, 'tg.link', String(m.chat.id), null);
      return send(m.chat.id, BL.t(langOf(await linkOf(m.chat.id), m.from), 'linked'));
    }
    const link = await linkOf(m.chat.id), l = langOf(link, m.from);
    if (!link) return send(m.chat.id, BL.t(l, 'notLinked'));
    const fn = H.cmd[cmd] || H.cmd['/yordam']; if (!fn) return;
    const out = await fn({ chat: m.chat.id, link, args, lang: l }); if (out) await send(m.chat.id, out.text || out, out.kb);
  }
  return { start, stop: () => { stopped = true; }, api, send, me: () => me, err: () => err, H, esc };
}
module.exports = { make, esc };
