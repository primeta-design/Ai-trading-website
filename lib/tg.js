'use strict';
// Telegram bot: long polling (Railway'da domen yoki webhook sozlash shart emas). Ulash kodi, buyruqlar, setap tugmalari.
const esc = s => String(s == null ? '' : s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const sleep = ms => new Promise(r => setTimeout(r, ms));
function make({ token, db, log = console.log, fetchImpl = globalThis.fetch, base = 'https://api.telegram.org' }) {
  let me = null, off = 0, stopped = false, err = '';
  const H = { cmd: {}, onMark: null };
  async function api(m, p) {
    try { const r = await fetchImpl(`${base}/bot${token}/${m}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p || {}), signal: AbortSignal.timeout(m === 'getUpdates' ? 65e3 : 20e3) }); return await r.json(); }
    catch (e) { return { ok: false, description: e.message }; }
  }
  const send = (chat, text, kb, reply) => api('sendMessage', { chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true, reply_markup: kb, reply_parameters: reply ? { message_id: reply, allow_sending_without_reply: true } : undefined });
  async function start() {
    const r = await api('getMe'); if (!r.ok) { err = 'Telegram token ishlamadi: ' + (r.description || ''); log(err); return false; }
    me = r.result; await api('deleteWebhook', {});
    await api('setMyCommands', { commands: [['holat', 'Bozor va robot holati'], ['signallar', 'Oxirgi signallar'], ['stat', 'Bal boʻyicha natija'], ['bal', 'Xabar uchun minimal bal: /bal 70'], ['skalp', 'Skalp xabarlari: /skalp on yoki off'], ['yordam', 'Buyruqlar']].map(([command, description]) => ({ command, description })) });
    log('Telegram: @' + me.username + ' ishga tushdi'); loop(); return true;
  }
  async function loop() {
    while (!stopped) {
      const r = await api('getUpdates', { offset: off, timeout: 50, allowed_updates: ['message', 'callback_query'] });
      if (!r.ok) {
        err = r.error_code === 409 ? 'Shu bot boshqa joyda ham ishlayapti (eski Apps Script bot?). U yerda «toxtatish» funksiyasini ishga tushiring.' : 'Telegram: ' + (r.description || 'xato');
        log(err); await sleep(r.error_code === 409 ? 3e4 : 5e3); continue;
      }
      err = '';
      for (const u of r.result) { off = u.update_id + 1; try { await handle(u); } catch (e) { log('tg handle: ' + e.message); } }
    }
  }
  async function handle(u) {
    if (u.callback_query) {
      const q = u.callback_query, m = /^m:(\d+):(in|no|miss)$/.exec(q.data || ''), link = (await db.q('SELECT * FROM tg WHERE chat_id=$1', [q.from.id])).rows[0];
      if (!m || !link) return api('answerCallbackQuery', { callback_query_id: q.id, text: link ? 'Nomaʼlum tugma' : 'Avval saytda ulang' });
      const t = await H.onMark(+m[1], link.user_id, m[2]);
      await api('answerCallbackQuery', { callback_query_id: q.id, text: t || 'Saqlandi' });
      if (q.message && H.kb) await api('editMessageReplyMarkup', { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: H.kb(+m[1], m[2]) });
      return;
    }
    const m = u.message; if (!m || !m.text || !m.chat || m.chat.type !== 'private') return;
    const [c0, ...args] = m.text.trim().split(/\s+/), cmd = c0.toLowerCase().replace(/@.*$/, '');
    if (cmd === '/start' && args[0]) {
      const code = String(args[0]).toUpperCase().replace(/[^A-Z0-9]/g, ''), v = await db.kvGet('tgc:' + code);
      if (!v || v.exp < Date.now()) return send(m.chat.id, 'Kod eskirgan yoki notoʻgʻri. Saytda «Botni ulash» ni qayta bosing.');
      await db.kvDel('tgc:' + code);
      await db.q("INSERT INTO tg(chat_id,user_id,prefs) VALUES($1,$2,'{}') ON CONFLICT(chat_id) DO UPDATE SET user_id=EXCLUDED.user_id, linked_at=now()", [m.chat.id, v.uid]);
      db.audit(v.uid, 'tg.link', String(m.chat.id), null);
      return send(m.chat.id, '✅ Ulandi. Endi setaplar shu yerga keladi.\nHar setap ostida: <b>Kirdim / Kirmadim / Oʻtkazib yubordim</b>. Signal natijasi baribir avtomatik kuzatiladi.\n/yordam — buyruqlar');
    }
    const link = (await db.q('SELECT * FROM tg WHERE chat_id=$1', [m.chat.id])).rows[0];
    if (!link) return send(m.chat.id, 'Avval saytda ulang: ⚙ Sozlama → Telegram → «Botni ulash».');
    const fn = H.cmd[cmd] || H.cmd['/yordam']; if (!fn) return;
    const out = await fn({ chat: m.chat.id, link, args }); if (out) await send(m.chat.id, out.text || out, out.kb);
  }
  return { start, stop: () => { stopped = true; }, api, send, me: () => me, err: () => err, H, esc };
}
module.exports = { make, esc };
