'use strict';
// Kirish tizimi (TOPGFLEET kabi): parol (scrypt), HttpOnly cookie sessiya, 5 xato → 15 daqiqa blok, IP limitlari,
// Authenticator (TOTP) + bir martalik tiklash kodlari, faqat taklif bilan kirish, audit jurnali, egaga Telegram xabari.
const S = require('./sec');
const CK = 'aitt_sid', DAY = 864e5, LIFE = 30 * DAY, LOCK_AFTER = 5, LOCK_MIN = 15;
const okMail = e => /^[^@\s]{1,64}@[^@\s]{1,200}\.[^@\s]{2,}$/.test(e);
const normEmail = e => String(e || '').trim().toLowerCase().slice(0, 200);

function make({ db, notify = () => {}, log = console.log }) {
  const { q } = db;
  const RL = new Map();
  const limit = (key, max, ms) => { const now = Date.now(); let e = RL.get(key); if (!e || e.reset <= now) { e = { n: 0, reset: now + ms }; RL.set(key, e); } return ++e.n <= max; };
  setInterval(() => { const now = Date.now(); for (const [k, e] of RL) if (e.reset <= now) RL.delete(k); }, 6e4).unref();

  const https = req => req.secure || req.headers['x-forwarded-proto'] === 'https' || !!process.env.RAILWAY_ENVIRONMENT;
  const setCookie = (req, res, val, sec) => res.append('Set-Cookie', `${CK}=${val}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${sec}${https(req) ? '; Secure' : ''}`);
  const readCookie = req => { const m = String(req.headers.cookie || '').match(/(?:^|;\s*)aitt_sid=([A-Za-z0-9_-]{20,})/); return m ? m[1] : null; };
  const origin = req => (process.env.PUBLIC_URL || (process.env.RAILWAY_PUBLIC_DOMAIN ? 'https://' + process.env.RAILWAY_PUBLIC_DOMAIN : (https(req) ? 'https' : 'http') + '://' + req.get('host'))).replace(/\/$/, '');
  const info = u => ({ ok: true, tok: 'cookie', email: u.email, role: u.role, totp: !!u.totp_on });
  const ownerExists = async () => (await q("SELECT 1 FROM users WHERE role='owner' LIMIT 1")).rows.length > 0;

  async function newSession(req, res, uid, kind, dev) {
    const t = S.token(32), life = kind === 'full' ? LIFE : 10 * 60e3;
    await q('INSERT INTO sessions(id,user_id,kind,dev,ip,expires_at) VALUES($1,$2,$3,$4,$5,$6)', [S.sha(t), uid, kind, String(dev || '').slice(0, 60), req.ip, new Date(Date.now() + life)]);
    setCookie(req, res, t, Math.floor(life / 1000));
  }
  async function session(req, res) {
    const t = readCookie(req); if (!t) return null;
    const r = await q('SELECT s.id AS sid, s.kind, s.expires_at, s.seen_at AS s_seen, u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=$1', [S.sha(t)]);
    const x = r.rows[0]; if (!x) return null;
    if (new Date(x.expires_at) < new Date() || x.disabled) { await q('DELETE FROM sessions WHERE id=$1', [x.sid]); return null; }
    if (x.kind === 'full' && Date.now() - new Date(x.s_seen) > 5 * 60e3) {   // faol foydalanuvchida sessiya 30 kunga uzayib boradi
      await q('UPDATE sessions SET seen_at=now(), expires_at=$2 WHERE id=$1', [x.sid, new Date(Date.now() + LIFE)]);
      await q('UPDATE users SET seen_at=now() WHERE id=$1', [x.id]);
      if (res) setCookie(req, res, t, Math.floor(LIFE / 1000));
    }
    return x;
  }
  async function fail(u, req, what) {
    const r = await q(`UPDATE users SET failed=failed+1, locked_until=CASE WHEN failed+1>=$2 THEN now()+make_interval(mins=>$3) ELSE locked_until END WHERE id=$1 RETURNING failed, locked_until`, [u.id, LOCK_AFTER, LOCK_MIN]);
    db.audit(u.id, what, null, req.ip);
    const f = r.rows[0]; if (f && f.failed === LOCK_AFTER) notify(`🔒 <b>${u.email}</b> — ${LOCK_AFTER} marta xato, ${LOCK_MIN} daqiqaga bloklandi · IP ${req.ip}`);
    return f;
  }
  const locked = u => u.locked_until && new Date(u.locked_until) > new Date();
  async function signedIn(u, req, res, dev) {
    await q('UPDATE users SET failed=0, locked_until=NULL, seen_at=now() WHERE id=$1', [u.id]);
    await newSession(req, res, u.id, 'full', dev); db.audit(u.id, 'login.ok', dev, req.ip);
    if (u.role !== 'owner') notify(`🟢 <b>${u.email}</b> saytga kirdi · ${String(dev || 'qurilma').slice(0, 40)} · IP ${req.ip}`);
    return info(u);
  }
  async function bootstrap() {
    if (!(await ownerExists())) {
      const code = S.newCode(12); await db.kvSet('setup', { h: S.sha(S.normCode(code)), at: Date.now() });
      log(`\n========================================\n BIRINCHI KIRISH KODI: ${code.replace(/(.{4})(?=.)/g, '$1-')}\n Saytni oching → "Birinchi sozlash" → shu kod, emailingiz va yangi parol.\n========================================\n`);
    } else if (process.env.OWNER_RESET === '1') {
      const o = (await q("SELECT id,email FROM users WHERE role='owner' LIMIT 1")).rows[0], t = S.token(24);
      await q("INSERT INTO invites(id,email,kind,expires_at) VALUES($1,$2,'reset',now()+interval '1 hour')", [S.sha(t), o.email]);
      await q('UPDATE users SET totp_on=FALSE, totp_secret=NULL, failed=0, locked_until=NULL WHERE id=$1', [o.id]);
      const base = process.env.PUBLIC_URL || (process.env.RAILWAY_PUBLIC_DOMAIN ? 'https://' + process.env.RAILWAY_PUBLIC_DOMAIN : '');
      log(`\n Egasi (${o.email}) uchun parolni tiklash havolasi (1 soat): ${base}/?invite=${t}\n Ishlatgach Railway'da OWNER_RESET oʻzgaruvchisini oʻchiring.\n`);
    }
  }
  async function useInvite(token) {
    const r = await q('SELECT * FROM invites WHERE id=$1 AND used_at IS NULL AND expires_at>now()', [S.sha(String(token || ''))]); return r.rows[0] || null;
  }
  const weak = pw => String(pw || '').length < 8;

  // need: none | pw (parol bosqichi oʻtgan) | full | owner ;  rl: [nom, maks, oyna ms]
  const ACT = {
    hello: { need: 'none', fn: async () => ({ ok: true, server: true }) },
    state: { need: 'none', fn: async () => ({ ok: true, server: true, setup: !(await ownerExists()) }) },
    setup: { need: 'none', rl: ['setup', 8, 36e5], fn: async ({ b, req, res }) => {
      if (await ownerExists()) return { ok: false, err: 'done' };
      const want = await db.kvGet('setup'), email = normEmail(b.email);
      if (!want || S.sha(S.normCode(b.code)) !== want.h) { db.audit(null, 'setup.fail', email, req.ip); return { ok: false, err: 'setup' }; }
      if (!okMail(email)) return { ok: false, err: 'email' }; if (weak(b.password)) return { ok: false, err: 'weak' };
      const u = (await q("INSERT INTO users(email,pass_hash,role) VALUES($1,$2,'owner') RETURNING *", [email, await S.hashPw(b.password)])).rows[0];
      await db.kvDel('setup'); db.audit(u.id, 'setup.owner', email, req.ip); return signedIn(u, req, res, b.dev);
    } },
    login: { need: 'none', rl: ['login', 12, 10 * 60e3], fn: async ({ b, req, res }) => {
      const email = normEmail(b.email), pw = String(b.password || '').slice(0, 300);
      const u = (await q('SELECT * FROM users WHERE lower(email)=$1', [email])).rows[0];
      if (!u || u.disabled || !u.pass_hash) { await S.dummyVerify(pw); db.audit(null, 'login.fail', email, req.ip); return { ok: false, err: 'creds' }; }
      if (locked(u)) { db.audit(u.id, 'login.locked', null, req.ip); return { ok: false, err: 'locked' }; }
      if (!(await S.verifyPw(pw, u.pass_hash))) { const f = await fail(u, req, 'login.fail'); return { ok: false, err: f && f.failed >= LOCK_AFTER ? 'locked' : 'creds', left: Math.max(0, LOCK_AFTER - (f ? f.failed : 0)) }; }
      if (u.totp_on) { await q('UPDATE users SET failed=0 WHERE id=$1', [u.id]); await newSession(req, res, u.id, 'pw', b.dev); return { ok: true, need: 'totp' }; }
      return signedIn(u, req, res, b.dev);
    } },
    verify2: { need: 'pw', rl: ['totp', 12, 10 * 60e3], fn: async ({ b, req, res, u }) => {
      if (locked(u)) return { ok: false, err: 'locked' };
      const c = String(b.code || '').trim(); let ok = false;
      if (S.normCode(c).length === 10) ok = (await q('UPDATE recovery SET used_at=now() WHERE user_id=$1 AND hash=$2 AND used_at IS NULL RETURNING 1', [u.id, S.codeHash(u.id, c)])).rows.length > 0;
      else { const st = S.totpCheck(S.unseal(u.totp_secret), c, u.totp_last); if (st) { ok = true; await q('UPDATE users SET totp_last=$2 WHERE id=$1', [u.id, st]); } }
      if (!ok) { const f = await fail(u, req, 'login.totp_fail'); return { ok: false, err: f && f.failed >= LOCK_AFTER ? 'locked' : 'wrong' }; }
      await q('DELETE FROM sessions WHERE id=$1', [u.sid]); return signedIn(u, req, res, b.dev);
    } },
    invite_info: { need: 'none', rl: ['inv', 40, 10 * 60e3], fn: async ({ b }) => { const i = await useInvite(b.token); return i ? { ok: true, email: i.email, kind: i.kind } : { ok: false, err: 'invite_bad' }; } },
    accept: { need: 'none', rl: ['inv', 40, 10 * 60e3], fn: async ({ b, req, res }) => {
      const i = await useInvite(b.token); if (!i) return { ok: false, err: 'invite_bad' }; if (weak(b.password)) return { ok: false, err: 'weak' };
      const h = await S.hashPw(b.password); let u = (await q('SELECT * FROM users WHERE lower(email)=$1', [i.email])).rows[0];
      if (i.kind === 'reset') { if (!u) return { ok: false, err: 'invite_bad' }; await q('UPDATE users SET pass_hash=$2 WHERE id=$1', [u.id, h]); await q('DELETE FROM sessions WHERE user_id=$1', [u.id]); }
      else if (!u) u = (await q("INSERT INTO users(email,pass_hash,role) VALUES($1,$2,'user') RETURNING *", [i.email, h])).rows[0];
      else return { ok: false, err: 'invite_bad' };
      await q('UPDATE invites SET used_at=now() WHERE id=$1', [i.id]); db.audit(u.id, 'invite.' + i.kind, null, req.ip);
      return signedIn((await q('SELECT * FROM users WHERE id=$1', [u.id])).rows[0], req, res, b.dev);
    } },
    logout: { need: 'none', fn: async ({ req, res, u }) => { if (u) await q('DELETE FROM sessions WHERE id=$1', [u.sid]); setCookie(req, res, 'x', 0); return { ok: true }; } },
    me: { need: 'full', fn: async ({ u }) => Object.assign(info(u), { rc: +(await q('SELECT count(*) FROM recovery WHERE user_id=$1 AND used_at IS NULL', [u.id])).rows[0].count }) },
    passwd: { need: 'full', rl: ['pw', 10, 36e5], fn: async ({ b, req, u }) => {
      if (!(await S.verifyPw(String(b.old || ''), u.pass_hash))) { await fail(u, req, 'passwd.fail'); return { ok: false, err: 'creds' }; }
      if (weak(b.password)) return { ok: false, err: 'weak' };
      await q('UPDATE users SET pass_hash=$2 WHERE id=$1', [u.id, await S.hashPw(b.password)]); await q('DELETE FROM sessions WHERE user_id=$1 AND id<>$2', [u.id, u.sid]);
      db.audit(u.id, 'passwd', null, req.ip); return { ok: true };
    } },
    totp_init: { need: 'full', fn: async ({ u }) => {
      if (u.totp_on) return { ok: false, err: 'on' };
      const sec = S.newTotp(); await q('UPDATE users SET totp_secret=$2 WHERE id=$1', [u.id, S.seal(sec)]); return { ok: true, secret: sec, uri: S.totpUri(sec, u.email) };
    } },
    totp_on: { need: 'full', rl: ['totp', 12, 10 * 60e3], fn: async ({ b, req, u }) => {
      const st = S.totpCheck(S.unseal(u.totp_secret), b.code, u.totp_last); if (!st) return { ok: false, err: 'wrong' };
      const codes = Array.from({ length: 8 }, () => S.newCode(10));
      await q('UPDATE users SET totp_on=TRUE, totp_last=$2 WHERE id=$1', [u.id, st]); await q('DELETE FROM recovery WHERE user_id=$1', [u.id]);
      for (const c of codes) await q('INSERT INTO recovery(user_id,hash) VALUES($1,$2)', [u.id, S.codeHash(u.id, c)]);
      db.audit(u.id, '2fa.on', null, req.ip); return { ok: true, totp: true, codes: codes.map(c => c.replace(/(.{5})/, '$1-')) };
    } },
    totp_off: { need: 'full', rl: ['totp', 12, 10 * 60e3], fn: async ({ b, req, u }) => {
      const st = S.totpCheck(S.unseal(u.totp_secret), b.code, u.totp_last); if (!st) return { ok: false, err: 'wrong' };
      await q('UPDATE users SET totp_on=FALSE, totp_secret=NULL, totp_last=$2 WHERE id=$1', [u.id, st]); await q('DELETE FROM recovery WHERE user_id=$1', [u.id]);
      db.audit(u.id, '2fa.off', null, req.ip); return { ok: true, totp: false };
    } },
    users: { need: 'owner', fn: async () => {
      const r = await q("SELECT u.email,u.role,u.seen_at,u.totp_on,(SELECT count(*) FROM sessions s WHERE s.user_id=u.id AND s.kind='full' AND s.expires_at>now()) AS dev, (SELECT count(*) FROM tg t WHERE t.user_id=u.id) AS tg FROM users u ORDER BY u.role DESC, u.email");
      const inv = await q("SELECT email, expires_at FROM invites WHERE used_at IS NULL AND kind='invite' AND expires_at>now() ORDER BY created_at DESC");
      return { ok: true, users: r.rows.map(x => ({ email: x.email, role: x.role, seen: x.seen_at && +new Date(x.seen_at), dev: +x.dev, totp: x.totp_on, tg: +x.tg })), pending: inv.rows.map(x => ({ email: x.email, exp: +new Date(x.expires_at) })) };
    } },
    invite: { need: 'owner', rl: ['invite', 30, 36e5], fn: async ({ b, req, u }) => {
      const email = normEmail(b.email); if (!okMail(email)) return { ok: false, err: 'email' };
      if ((await q('SELECT 1 FROM users WHERE lower(email)=$1', [email])).rows.length) return { ok: false, err: 'exists' };
      const t = S.token(24); await q("INSERT INTO invites(id,email,kind,by_user,expires_at) VALUES($1,$2,'invite',$3,now()+interval '7 days')", [S.sha(t), email, u.id]);
      db.audit(u.id, 'invite', email, req.ip); return { ok: true, link: origin(req) + '/?invite=' + t };
    } },
    reset: { need: 'owner', rl: ['invite', 30, 36e5], fn: async ({ b, req, u }) => {
      const email = normEmail(b.email), t = (await q('SELECT id FROM users WHERE lower(email)=$1', [email])).rows[0]; if (!t) return { ok: false, err: 'email' };
      const tok = S.token(24); await q("INSERT INTO invites(id,email,kind,by_user,expires_at) VALUES($1,$2,'reset',$3,now()+interval '1 day')", [S.sha(tok), email, u.id]);
      db.audit(u.id, 'reset', email, req.ip); return { ok: true, link: origin(req) + '/?invite=' + tok };
    } },
    remove: { need: 'owner', fn: async ({ b, req, u }) => {
      const email = normEmail(b.email); const r = await q("DELETE FROM users WHERE lower(email)=$1 AND role<>'owner' RETURNING id", [email]);
      await q('DELETE FROM invites WHERE lower(email)=$1 AND used_at IS NULL', [email]);
      db.audit(u.id, 'remove', email, req.ip); return r.rows.length ? { ok: true } : { ok: true, none: true };
    } },
    pull: { need: 'full', fn: async ({ u }) => { const r = (await q('SELECT ver,data FROM docs WHERE user_id=$1', [u.id])).rows[0]; return { ok: true, ver: r ? r.ver : 0, data: r ? r.data : null }; } },
    push: { need: 'full', rl: ['push', 120, 36e5], fn: async ({ b, u }) => {
      const data = b.data; if (!data || typeof data !== 'object') return { ok: false, err: 'bad' };
      if (JSON.stringify(data).length > 3e6) return { ok: false, err: 'big' };
      const r = await q(`INSERT INTO docs(user_id,ver,data) VALUES($1,1,$2) ON CONFLICT(user_id) DO UPDATE SET ver=docs.ver+1, data=EXCLUDED.data, updated_at=now() WHERE docs.ver=$3 RETURNING ver`, [u.id, JSON.stringify(data), +b.base || 0]);
      if (r.rows.length) return { ok: true, ver: r.rows[0].ver };
      const cur = (await q('SELECT ver,data FROM docs WHERE user_id=$1', [u.id])).rows[0]; return { ok: false, err: 'conflict', ver: cur.ver, data: cur.data };
    } },
  };
  return { ACT, session, limit, origin, readCookie, bootstrap };
}
module.exports = { make, normEmail };
