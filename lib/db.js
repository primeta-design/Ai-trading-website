'use strict';
// PostgreSQL: Railway'da Postgres qoʻshilganda DATABASE_URL avtomatik beriladi. Jadvallar birinchi ishga tushishda yaratiladi.
const { Pool } = require('pg');
let pool = null;
const SCHEMA = `
CREATE TABLE IF NOT EXISTS users(id SERIAL PRIMARY KEY, email TEXT UNIQUE NOT NULL, pass_hash TEXT, role TEXT NOT NULL DEFAULT 'user',
  disabled BOOLEAN NOT NULL DEFAULT FALSE, failed INT NOT NULL DEFAULT 0, locked_until TIMESTAMPTZ, totp_secret TEXT, totp_on BOOLEAN NOT NULL DEFAULT FALSE,
  totp_last BIGINT NOT NULL DEFAULT 0, prefs JSONB NOT NULL DEFAULT '{}', created_at TIMESTAMPTZ NOT NULL DEFAULT now(), seen_at TIMESTAMPTZ);
CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, dev TEXT, ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), seen_at TIMESTAMPTZ NOT NULL DEFAULT now(), expires_at TIMESTAMPTZ NOT NULL);
CREATE TABLE IF NOT EXISTS recovery(user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE, hash TEXT NOT NULL, used_at TIMESTAMPTZ, PRIMARY KEY(user_id, hash));
CREATE TABLE IF NOT EXISTS invites(id TEXT PRIMARY KEY, email TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'invite', by_user INT, expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS docs(user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, ver INT NOT NULL DEFAULT 0, data JSONB, updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS signals(id SERIAL PRIMARY KEY, uk TEXT UNIQUE NOT NULL, src TEXT NOT NULL, sym TEXT NOT NULL, dir TEXT NOT NULL, sc INT, st TEXT NOT NULL,
  res TEXT, r REAL, rec JSONB NOT NULL, feat JSONB NOT NULL DEFAULT '{}', marks JSONB NOT NULL DEFAULT '{}', msgs JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), closed_at TIMESTAMPTZ);
CREATE INDEX IF NOT EXISTS signals_open ON signals(st) WHERE st<>'closed';
CREATE INDEX IF NOT EXISTS signals_time ON signals(created_at DESC);
CREATE TABLE IF NOT EXISTS tg(chat_id BIGINT PRIMARY KEY, user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE, prefs JSONB NOT NULL DEFAULT '{}',
  linked_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS fc(sym TEXT NOT NULL, t BIGINT NOT NULL, f JSONB NOT NULL, r JSONB NOT NULL DEFAULT '{}', done BOOLEAN NOT NULL DEFAULT FALSE, PRIMARY KEY(sym, t));
CREATE INDEX IF NOT EXISTS fc_open ON fc(sym) WHERE NOT done;
CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v JSONB, updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS sc(id SERIAL PRIMARY KEY, k TEXT UNIQUE NOT NULL, st TEXT NOT NULL, rec JSONB NOT NULL, msgs JSONB NOT NULL DEFAULT '[]', created_at TIMESTAMPTZ NOT NULL DEFAULT now(), closed_at TIMESTAMPTZ);
CREATE INDEX IF NOT EXISTS sc_time ON sc(created_at DESC);
CREATE TABLE IF NOT EXISTS ideas(id SERIAL PRIMARY KEY, k TEXT UNIQUE NOT NULL, st TEXT NOT NULL, rec JSONB NOT NULL, msgs JSONB NOT NULL DEFAULT '[]', created_at TIMESTAMPTZ NOT NULL DEFAULT now(), closed_at TIMESTAMPTZ);
CREATE INDEX IF NOT EXISTS ideas_open ON ideas(st) WHERE st<>'closed';
CREATE TABLE IF NOT EXISTS audit(id BIGSERIAL PRIMARY KEY, user_id INT, what TEXT NOT NULL, detail TEXT, ip TEXT, at TIMESTAMPTZ NOT NULL DEFAULT now());
`;
async function init() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL yoʻq — Railway'da loyihaga Postgres qoʻshing va bu servisga ulang (Variables → Add reference → DATABASE_URL).");
  pool = new Pool({ connectionString: url, ssl: process.env.PGSSL === '1' ? { rejectUnauthorized: false } : false, max: 5 });
  pool.on('error', e => console.error('pg:', e.message));
  await pool.query(SCHEMA);
}
const q = (t, p) => pool.query(t, p);
async function kvGet(k) { const r = await q('SELECT v FROM kv WHERE k=$1', [k]); return r.rows.length ? r.rows[0].v : null; }
async function kvSet(k, v) { await q('INSERT INTO kv(k,v,updated_at) VALUES($1,$2,now()) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v, updated_at=now()', [k, JSON.stringify(v)]); }
async function kvDel(k) { await q('DELETE FROM kv WHERE k=$1', [k]); }
async function audit(uid, what, detail, ip) { try { await q('INSERT INTO audit(user_id,what,detail,ip) VALUES($1,$2,$3,$4)', [uid || null, what, detail == null ? null : String(detail).slice(0, 300), ip || null]); } catch (e) {} }
const end = () => pool && pool.end();
module.exports = { init, q, kvGet, kvSet, kvDel, audit, end };
