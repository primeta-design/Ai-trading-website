'use strict';
/* AI sahifasidagi grafik taxtasi: foydalanuvchining oʻz Claude ilovasi (lib/mcp.js) chizgan chiziqlar va yozgan xulosalari. Har foydalanuvchiga alohida, KV `board:<id>`.
   {v — oxirgi oʻzgarish vaqti, tf — taymfreym, items — chizmalar (assets/lines.js draws), msgs: [{t, x}] — oxirgi 20 xulosa, u — Claude oxirgi marta murojaat qilgan vaqt}
   Ulanish havolasi: tasodifiy kalit. Kalitning oʻzi shifrlangan holda (qayta koʻrsatish uchun), qidirish uchun faqat xeshi saqlanadi. */
function make({ db, S }) {
  const M = new Map(), K = new Map(), key = uid => 'board:' + uid, NEW = () => ({ v: 0, tf: '', items: [], msgs: [] });
  async function get(uid) { if (!M.has(uid)) M.set(uid, (await db.kvGet(key(uid))) || NEW()); return M.get(uid); }
  const put = async (uid, f) => { const b = await get(uid), n = { ...b, ...f(b), v: Math.max(Date.now(), b.v + 1) }; M.set(uid, n); await db.kvSet(key(uid), n); return n; };
  const mark = async uid => { const b = await get(uid); return { bv: b.v, cu: b.u || 0 }; };
  const draw = (uid, items, o = {}) => put(uid, b => ({ items: (o.add ? b.items.concat(items) : items).slice(-60), tf: o.tf || b.tf, msgs: o.msg ? b.msgs.concat({ t: Date.now(), x: String(o.msg).slice(0, 4000) }).slice(-20) : b.msgs }));
  const clear = uid => put(uid, () => ({ items: [], msgs: [], tf: '' }));
  /* havola: fresh — yangisi yaratiladi, eskisi oʻsha zahoti ishlamay qoladi */
  async function link(uid, fresh) {
    const u = await db.kvGet('mcpu:' + uid), old = u && S.unseal(u.k); if (old && !fresh) return old; if (u && u.h) { await db.kvDel('mcpk:' + u.h); K.delete(u.h); }
    const t = S.token(24), h = S.sha(t); await db.kvSet('mcpk:' + h, { uid }); await db.kvSet('mcpu:' + uid, { h, k: S.seal(t), at: Date.now() }); return t;
  }
  /* kalit → foydalanuvchi id si yoki null (1 daqiqa kesh; notoʻgʻrisi ham keshlanadi) */
  async function user(t) { if (!/^[\w-]{20,64}$/.test(String(t || ''))) return null; const h = S.sha(t), c = K.get(h); if (c && Date.now() - c.at < 6e4) return c.uid; const r = await db.kvGet('mcpk:' + h), uid = r && r.uid ? r.uid : null; if (K.size > 500) K.clear(); K.set(h, { at: Date.now(), uid }); return uid; }
  /* Claude oxirgi marta qachon murojaat qilgani: xotirada, bazaga 10 daqiqada bir marta */
  async function use(uid) { const b = await get(uid), t = Date.now(), n = { ...b, u: t }; M.set(uid, n); if (t - (b.u || 0) > 6e5) await db.kvSet(key(uid), n); }
  return { get, mark, draw, clear, link, user, use };
}
module.exports = { make };
