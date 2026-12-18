'use strict';
// Xavfsizlik yordamchilari: parol (scrypt), tasodifiy tokenlar, shifrlash (AES-256-GCM), TOTP (RFC 6238), tiklash kodlari.
const crypto = require('crypto');
const { promisify } = require('util');
const scrypt = promisify(crypto.scrypt);
const SOPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

async function hashPw(pw) {
  const salt = crypto.randomBytes(16), key = await scrypt(String(pw), salt, 64, SOPT);
  return `s1$${salt.toString('base64')}$${key.toString('base64')}`;
}
async function verifyPw(pw, stored) {
  try {
    const [v, s, k] = String(stored || '').split('$'); if (v !== 's1') return false;
    const want = Buffer.from(k, 'base64'), got = await scrypt(String(pw), Buffer.from(s, 'base64'), want.length, SOPT);
    return crypto.timingSafeEqual(want, got);
  } catch (e) { return false; }
}
let DUMMY = null;   // nomaʼlum email uchun ham bir xil vaqt sarflanadi — qaysi email borligi bilinmaydi
async function dummyVerify(pw) { if (!DUMMY) DUMMY = await hashPw('x' + Math.random()); await verifyPw(pw, DUMMY); return false; }

const token = (n = 32) => crypto.randomBytes(n).toString('base64url');
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');

let KEY = null;
function setKey(secret) { KEY = crypto.createHash('sha256').update('aitt:' + String(secret)).digest(); }
function seal(txt) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const enc = Buffer.concat([c.update(String(txt), 'utf8'), c.final()]);
  return 'g1$' + Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64');
}
function unseal(s) {
  try {
    if (!s || !String(s).startsWith('g1$')) return null;
    const b = Buffer.from(String(s).slice(3), 'base64'), d = crypto.createDecipheriv('aes-256-gcm', KEY, b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
  } catch (e) { return null; }
}

// ---- TOTP (Google Authenticator va boshqalar) ----
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32enc(buf) { let bits = 0, v = 0, out = ''; for (const x of buf) { v = (v << 8) | x; bits += 8; while (bits >= 5) { out += B32[(v >>> (bits - 5)) & 31]; bits -= 5; } } if (bits > 0) out += B32[(v << (5 - bits)) & 31]; return out; }
function b32dec(s) { const c = String(s).toUpperCase().replace(/[^A-Z2-7]/g, ''); let bits = 0, v = 0; const out = []; for (const ch of c) { v = (v << 5) | B32.indexOf(ch); bits += 5; if (bits >= 8) { out.push((v >>> (bits - 8)) & 255); bits -= 8; } } return Buffer.from(out); }
function hotp(key, ctr) {
  const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(ctr));
  const h = crypto.createHmac('sha1', key).update(b).digest(), o = h[19] & 15;
  return String(((h.readUInt32BE(o) & 0x7fffffff) % 1e6)).padStart(6, '0');
}
const newTotp = () => b32enc(crypto.randomBytes(20));
// kod toʻgʻri boʻlsa vaqt qadamini qaytaradi (qayta ishlatishga yoʻl qoʻymaslik uchun last dan katta boʻlishi shart), aks holda 0
function totpCheck(secret, code, last, now = Date.now()) {
  const c = String(code || '').replace(/\D/g, ''); if (c.length !== 6 || !secret) return 0;
  const key = b32dec(secret), st = Math.floor(now / 30000);
  for (const d of [0, -1, 1]) { const s = st + d; if (s > (+last || 0) && crypto.timingSafeEqual(Buffer.from(hotp(key, s)), Buffer.from(c))) return s; }
  return 0;
}
const totpUri = (secret, email) => `otpauth://totp/${encodeURIComponent('AI treyding:' + email)}?secret=${secret}&issuer=${encodeURIComponent('AI treyding')}&period=30&digits=6`;

// ---- bir martalik tiklash kodlari (10 belgi, 0/O/1/I yoʻq) ----
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const normCode = s => String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, '');
const newCode = (n = 10) => Array.from(crypto.randomBytes(n), x => ALPHA[x % 32]).join('');
const codeHash = (uid, code) => crypto.createHmac('sha256', KEY).update('rc:' + uid + ':' + normCode(code)).digest('hex');

module.exports = { hashPw, verifyPw, dummyVerify, token, sha, setKey, seal, unseal, newTotp, totpCheck, totpUri, hotp, b32dec, newCode, normCode, codeHash };
