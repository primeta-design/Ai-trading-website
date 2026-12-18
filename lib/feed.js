'use strict';
// MT5 koʻprigi. Kompyuterdagi MetaTrader 5 (Exness, OANDA yoki boshqa broker) ichidagi AITT_Feed EA shamlarni shu serverga yuborib turadi:
// limit yoʻq, narx aynan brokeringizniki. EA jim qolsa (kompyuter oʻchsa yoki uxlasa) market.js oʻzi OANDA / Twelve Data ga qaytadi.
//
// Protokol — oddiy matn (MQL5 da yozish va oʻqish oson):
//   EA → server:  AITT1 <broker vaqti, s> <ulangan 0|1> <build> <EA versiyasi> <grafik instrumenti> <nusxa id>
//                 A <server> <kompaniya>
//                 M <XAUUSD> <brokerdagi nomi | -> <xonalar>
//                 C <XAUUSD> <M1|M5|M15|H1> <u|f>                 u — oxirgi shamlar, f — toʻliq tarix
//                 <vaqt> <open> <high> <low> <close> <hajm>        vaqt broker vaqtida (soniya), eski → yangi
//   server → EA:  OK <unix> <broker farqi, s>
//                 W XAUUSD EURUSD …                                qaysi instrumentlar kerak
//                 F XAUUSD M15 5000                                shu qatorning toʻliq tarixi kerak
//                 G <id> <intra|scalp> <buy|sell> <pending|open> <bal> <kirish> <SL> <TP1> <TP2> <TP3> <zona past> <zona yuqori>
//                 E <xabar>
// Broker vaqti UTC ga shu yerda oʻtkaziladi: NY yopilishi boʻyicha ishlaydigan GMT+2/+3 serverlarda (OANDA, IC Markets …) eski shamlar
// uchun ham AQSh yozgi vaqti hisobga olinadi. H4 va kunlik shamlar H1 dan 00:00 UTC chegarasida yigʻiladi (OANDA yoʻli bilan bir xil).
const TFS = { M1: 60, M5: 300, M15: 900, H1: 3600 }, CAP = { M1: 5000, M5: 2500, M15: 5000, H1: 5000 };
const IV = { '1min': 'M1', '5min': 'M5', '15min': 'M15', '1h': 'H1' }, DER = { '4h': 14400, '1day': 86400 };
const ALIVE = 45e3, TOUCH = 30 * 60e3, MISS = 10 * 60e3, REQ = 30e3, RETRY = 10 * 60e3, MAXW = 8;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const iso = t => new Date(t * 1000).toISOString().slice(0, 19).replace('T', ' ');

// AQSh yozgi vaqti: mart 2-yakshanba 07:00 UTC dan noyabr 1-yakshanba 06:00 UTC gacha
function usDst(sec) {
  const y = new Date(sec * 1000).getUTCFullYear(), sun = (m, k) => { const d = new Date(Date.UTC(y, m, 1)).getUTCDay(); return Date.UTC(y, m, 1 + (7 - d) % 7 + 7 * (k - 1)) / 1000; };
  return sec >= sun(2, 2) + 7 * 3600 && sec < sun(10, 1) + 6 * 3600;
}
const nyOff = sec => usDst(sec) ? 10800 : 7200;
// off: hozirgi broker farqi (broker vaqti − UTC). Qaytadi: broker vaqti → UTC funksiyasi
function conv(off, nowS) {
  if ((off === 7200 || off === 10800) && nyOff(nowS) === off) return t => usDst(t - 10800) ? t - 10800 : t - 7200;
  return t => t - off;
}

// syms(): { XAUUSD: 'XAU/USD', … } (LAB.TD); seed(): doim kerak instrumentlar (robot kuzatuvi); sigs(base): grafikda chiziladigan G qatorlari
function make({ log = console.log, now = () => Date.now(), syms = () => ({}), seed = () => [], sigs = null } = {}) {
  const st = { at: 0, first: 0, inst: '', ts: 0, off: 0, conn: 0, build: 0, ver: '', chart: '', server: '', company: '', ip: '', syms: {}, posts: 0, bars: 0, gaps: 0 };
  const S = new Map(), D = new Map(), E = new Map(), T = new Map(), miss = new Map(), nowait = new Map();
  const t2b = tds => { const m = syms(); for (const b in m) if (m[b] === tds) return b; return null; };
  const alive = () => !!st.at && now() - st.at < ALIVE && st.conn === 1;
  const missing = b => miss.has(b) && now() - miss.get(b) < MISS;
  const touch = tds => { if (t2b(tds)) T.set(tds, now()); };
  function want() {
    const m = syms(), t = now(), out = [];
    const add = b => { if (m[b] && !out.includes(b) && !missing(b)) out.push(b); };
    for (const b of seed() || []) add(String(b).toUpperCase());
    [...T.entries()].filter(([, at]) => t - at < TOUCH).sort((a, b) => b[1] - a[1]).forEach(([tds]) => { const b = t2b(tds); if (b) add(b); });
    return out.slice(0, MAXW);
  }
  const ser = (tds, tf) => { const k = tds + '|' + tf; let s = S.get(k); if (!s) { s = { b: [], full: false, short: false, tries: 0, req: 0, at: 0, ver: 0 }; S.set(k, s); } return s; };
  function put(tds, tf, bars, mode) {
    const s = ser(tds, tf), cap = CAP[tf];
    if (mode === 'f') {
      s.b = bars.length > cap ? bars.slice(-cap) : bars; s.tries++; s.req = now();
      s.full = s.b.length >= Math.min(300, cap); s.short = s.b.length < cap * 0.9;   // MT5 tarixni hali yuklayotgan boʻlsa — keyinroq yana soʻraymiz
    } else {
      if (!s.full || !s.b.length) return 0;   // toʻliq tarix kelmaguncha mayda yangilanishlar yigʻilmaydi
      if (bars[0][0] > s.b[s.b.length - 1][0]) { s.full = false; s.req = 0; st.gaps++; return 0; }   // oraliqda shamlar yoʻq (EA uzilgan edi) — toʻliq tarix qayta soʻraladi
      let i = s.b.length; while (i > 0 && s.b[i - 1][0] >= bars[0][0]) i--;
      s.b.splice(i, s.b.length - i, ...bars); if (s.b.length > cap + 500) s.b.splice(0, s.b.length - cap);
    }
    s.at = now(); s.ver++; return bars.length;
  }
  async function ingest(body, { ip = '' } = {}) {
    const L = String(body || '').split('\n'), h = (L[0] || '').trim().split(/\s+/);
    if (h[0] !== 'AITT1') return { code: 400, text: "E So'rov noto'g'ri - EA faylini saytdan qayta yuklab oling\n" };
    const t = now(), nowS = t / 1000, ts = +h[1], inst = String(h[6] || '').slice(0, 32);
    if (!Number.isFinite(ts) || Math.abs(ts - nowS) > 15 * 3600) return { code: 400, text: "E Broker vaqti noto'g'ri\n" };
    if (st.inst && inst !== st.inst && t - st.at < ALIVE) return { code: 409, text: `E Boshqa MT5 ulangan (${st.server || "noma'lum"}). EA ni faqat bitta grafikda qoldiring.\n` };
    const off = Math.round((ts - nowS) / 1800) * 1800, cv = conv(off, nowS), m = syms(), ch = String(h[5] || '').toUpperCase();
    if (!st.first) st.first = t;
    Object.assign(st, { at: t, inst, ts, off, conn: h[2] === '1' ? 1 : 0, build: +h[3] || 0, ver: String(h[4] || '').slice(0, 12), chart: m[ch] ? ch : Object.keys(m).find(b => ch.startsWith(b)) || '', ip, posts: st.posts + 1 });
    let cur = null, n = 0;
    const done = () => {
      if (cur && cur.bars.length) {
        cur.bars.sort((a, b) => a[0] - b[0]); const u = [];
        for (const x of cur.bars) { if (u.length && u[u.length - 1][0] === x[0]) u[u.length - 1] = x; else u.push(x); }
        n += put(cur.tds, cur.tf, u, cur.mode);
      }
      cur = null;
    };
    for (let i = 1; i < L.length; i++) {
      const line = L[i].trim(); if (!line) continue;
      const f = line.split(/\s+/), c0 = line.charCodeAt(0);
      if (c0 >= 48 && c0 <= 57) {   // sham qatori
        if (!cur || f.length < 5) continue;
        const bt = +f[0], o = +f[1], hi = +f[2], lo = +f[3], cl = +f[4], v = +f[5] || 0;
        if (![bt, o, hi, lo, cl].every(Number.isFinite) || o <= 0 || hi <= 0 || lo <= 0 || cl <= 0 || bt < 946684800) continue;
        const u = cv(Math.round(bt)); if (u > nowS + 3600) continue;
        cur.bars.push([u, o, Math.max(hi, o, cl), Math.min(lo, o, cl), cl, v > 0 ? v : 0]);
        continue;
      }
      done();
      if (f[0] === 'C') { const tds = m[String(f[1] || '').toUpperCase()], tf = String(f[2] || '').toUpperCase(); if (tds && TFS[tf]) cur = { tds, tf, mode: f[3] === 'f' ? 'f' : 'u', bars: [] }; }
      else if (f[0] === 'A') {
        const sv = String(f[1] || '').slice(0, 64);
        if (st.server && sv !== st.server) { S.clear(); D.clear(); E.clear(); log(`MT5: boshqa hisob (${st.server} → ${sv}) — tarix qaytadan olinadi`); }   // ikki broker narxi aralashmasin
        st.server = sv; st.company = f.slice(2).join(' ').slice(0, 96);
      }
      else if (f[0] === 'M') { const b = String(f[1] || '').toUpperCase(); if (!m[b]) continue; if (!f[2] || f[2] === '-') { miss.set(b, t); delete st.syms[b]; } else { st.syms[b] = String(f[2]).slice(0, 32); miss.delete(b); } }
    }
    done(); st.bars += n;
    const W = want(), out = [`OK ${Math.floor(nowS)} ${off}`, 'W ' + W.join(' ')];
    for (const b of W) {
      if (!st.syms[b]) continue;   // EA hali brokerdagi nomini topmagan
      for (const tf of Object.keys(TFS)) {
        const s = ser(m[b], tf), need = !s.full || (s.short && s.tries < 3 && t - s.req > RETRY);
        if (need && t - s.req > REQ) { s.req = t; out.push(`F ${b} ${tf} ${CAP[tf]}`); }
      }
    }
    if (sigs && st.chart) { try { for (const g of (await sigs(st.chart)) || []) out.push('G ' + g); } catch (e) { log('feed sigs: ' + e.message); } }
    return { code: 200, text: out.join('\n') + '\n' };
  }
  function derive(tds, iv, s) {
    const k = tds + '|' + iv, c = D.get(k); if (c && c.ver === s.ver) return c.b;
    const sec = DER[iv], out = []; let cur = null;
    for (const x of s.b) {
      const t0 = Math.floor(x[0] / sec) * sec;
      if (!cur || cur[0] !== t0) { cur = [t0, x[1], x[2], x[3], x[4], x[5] || 0]; out.push(cur); }
      else { if (x[2] > cur[2]) cur[2] = x[2]; if (x[3] < cur[3]) cur[3] = x[3]; cur[4] = x[4]; cur[5] += x[5] || 0; }
    }
    if (out.length > 1 && s.b.length && s.b[0][0] > out[0][0]) out.shift();   // tarix guruh oʻrtasidan boshlangan — chala sham kerak emas
    D.set(k, { ver: s.ver, b: out }); return out;
  }
  // Twelve Data koʻrinishida (eng yangisi birinchi, datetime UTC) — qolgan kod oʻzgarmaydi. Yetarli tarix boʻlmasa null.
  function get(tds, iv, n) {
    if (!alive()) return null;
    n = Math.max(1, Math.min(5000, Math.round(+n) || 300));
    const tf = IV[iv] || (DER[iv] ? 'H1' : null); if (!tf) return null;
    const s = S.get(tds + '|' + tf); if (!s || !s.full) return null;
    const b = IV[iv] ? s.b : derive(tds, iv, s); if (b.length < n) return null;
    const k = tds + '|' + iv, c = E.get(k); if (c && c.ver === s.ver && c.n === n) return c.ent;
    const sl = b.slice(-n), L = sl.length, values = new Array(L);
    for (let i = 0; i < L; i++) { const x = sl[L - 1 - i]; values[i] = { datetime: iso(x[0]), open: String(x[1]), high: String(x[2]), low: String(x[3]), close: String(x[4]), volume: String(x[5] || 0) }; }
    const ent = { values, meta: { symbol: tds, interval: iv, provider: 'mt5', broker: st.server }, at: s.at, src: 'mt5' };
    E.set(k, { ver: s.ver, n, ent }); return ent;
  }
  // Kutishga arziydimi: EA ulangan, instrument roʻyxatda, tarix hali kelmagan (birinchi marta yoki uzilishdan keyin).
  // prio (robot) — kutadi; sayt — faqat tarix allaqachon soʻralgan boʻlsa (aks holda darhol boshqa manbadan, keyingi safar MT5 dan).
  function can(tds, iv, prio = true) {
    if (!alive() || !(IV[iv] || DER[iv])) return false;
    const b = t2b(tds); if (!b || missing(b) || !want().includes(b)) return false;
    const s = S.get(tds + '|' + (IV[iv] || 'H1')); if (s && s.full) return false;
    if (!prio && !(s && s.req && now() - s.req < REQ)) return false;
    const k = tds + '|' + iv; return !(nowait.has(k) && now() - nowait.get(k) < 5 * 60e3);
  }
  async function wait(tds, iv, n, ms) {
    for (let i = 0; i < Math.ceil(ms / 250); i++) { await sleep(250); const e = get(tds, iv, n); if (e) return e; if (!alive()) break; }
    nowait.set(tds + '|' + iv, now()); return null;
  }
  function status() {
    const sr = [];
    for (const [k, s] of S) { if (!s.b.length && !s.req) continue; const [sym, tf] = k.split('|'); sr.push({ sym, tf, n: s.b.length, full: s.full, last: s.b.length ? s.b[s.b.length - 1][0] : 0 }); }
    return { alive: alive(), age: st.at ? Math.round((now() - st.at) / 1000) : null, first: st.first, server: st.server, company: st.company, build: st.build, ver: st.ver, conn: st.conn, off: st.off,
      chart: st.chart, syms: Object.assign({}, st.syms), miss: [...miss.keys()].filter(missing), want: want(), posts: st.posts, bars: st.bars, gaps: st.gaps, series: sr };
  }
  function drop() { st.at = 0; st.inst = ''; st.conn = 0; }   // kalit yangilanganda eski EA darhol uziladi
  return { ingest, get, can, wait, touch, want, alive, status, drop, st, S };
}
module.exports = { make, usDst, conv, TFS, CAP };
