'use strict';
/* AI signallari (v84): skalping gʻoyasi ham signal — foizi, tasdigʻi va isboti koʻrsatiladi, natijasi oxirigacha kuzatiladi (jadval `ideas`). Uch manba (rec.src):
     b — bot oʻzi topadi: 3 sabab bir vaqtda boʻlsa — trend (M15, H1, H4 va D1 hammasi shu tomonda), kuchli zona (oxirgi bir soatning cheti 9 strategiyadan 5+ tasi koʻrsatgan joyda), M5 burilishi (M5 shami oxirgi choʻqqi yoki tubdan nariga yopildi);
     c — Claude suhbatda bergan gʻoya (lib/ai.js): sharti kutiladi, bajarilsa — savdo kabi kuzatiladi;
     s — grafikdagi SMC rejasi (assets/scalp.js): M5 impulsi → OTE → M1 CHoCH.
   Tasdiq — shu 3 sababdan nechtasi bor. Foiz va isbot — lib/ideahist.js: 2024-yildan beri xuddi shunday trend holatida xuddi shunday SL va nishon bilan savdo necha foiz foydada yopilgani va zarar qilmaslik uchun nechasi kerakligi. */
const SC = require('./sc'), { mark } = require('./path'), { facts, meet, span } = require('./analyze');
const K = { al: 4, zn: 5, look: 12, buf: .1, sl: [5, 11], at: 3, lk: 1, tp: 2, max: 20, cap: 120, late: .25, wait: 240, smc: 30, act: 5 };   // look — necha M5 sham; buf — ATR(H1) ulushi; sl, at, lk, max — $ (10 pips = $1); tp — SL ga nisbatan; cap, wait, smc — daqiqa; late — narx shamdan keyin SL ning shuncha qismidan uzoqlashsa, kech; act — bitta foydalanuvchida nechta gʻoya
const TF4 = [['M15', 900], ['H1', 3600], ['H4', 14400], ['D1', 86400]], r2 = v => (v == null ? null : Math.round(v * 100) / 100), last = a => a[a.length - 1], clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- hisob (sof funksiyalar: jonli bot ham, tarixiy sinov ham shu kodda) ----------
/* M5 tuzilmasi: e — oxirgi shamning oʻzida yorilish boʻlsa (BOS/CHoCH), v — oxirgi yorilish, P — choʻqqi va tublar */
function turn(q, SMC) { const P = SMC.pivots(q, 3), v = last(SMC.structure(q, P, 3).ev); return { P, v, e: v && v.i === q.length - 1 ? v : null }; }
/* Hozirgi manzara: BUY (b) va SELL (s) uchun uch sabab. B — {M5, M15, H1, H4, D1} yopilgan shamlar, px — narx.
   al — 4 ta taymfreymdan nechtasi shu tomonda; ex — oxirgi bir soatning cheti; z — [past, yuqori, 9 tadan nechta]: shu chetdagi zona, u kuchsiz boʻlsa — narx borishi kerak boʻlgan keyingi kuchli zona; g — M5 shu narxdan nariga yopilsa burilish;
   ok — [trend, zona, burilish]; rt — burilish oxirgi bir soatda boʻlgan */
function look(B, px, G) {
  const { SMC, TREND } = G, q = B.M5.slice(-400), n = q.length - 1, t = q[n].t + 300, { P, v, e } = turn(q, SMC), f = facts({ ...B, M5: q }, px, G), A = f.atr, near = p => meet(f.pts, p, .35 * A), tr = TF4.map(([k, s]) => TREND.dirOf(B[k], s, t));
  const one = s => {
    const ex = q.slice(-K.look).reduce((m, b) => (s > 0 ? Math.min(m, b.l) : Math.max(m, b.h)), s * Infinity), z0 = near(ex), zn = z0.n >= K.zn; let z = zn ? z0 : null; for (let d = .1 * A; !z && d <= 4 * A; d += .1 * A) { const y = near(px - s * d); if (y.n >= K.zn) z = y; }
    const p = [...P].reverse().find(x => x.k === (s > 0 ? 'H' : 'L')), free = p && !q.slice(p.i + 1).some(b => (b.c - p.p) * s > 0), al = tr.filter(x => x === s).length, tn = !!e && e.dir === s, w = z && span(z, A);
    return { s, al, ex: r2(ex), z: z ? [w.lo, w.hi, z.n] : null, g: r2(tn ? e.lvl : free ? p.p : null), ok: [al >= K.al, zn, tn].map(Number), rt: v && v.dir === s && n - v.i < K.look ? 1 : 0 };
  };
  return { t, px: r2(px), A: r2(A), tr, near, b: one(1), s: one(-1) };
}
/* Bot rejasi: SL — qaytish chetidan biroz narida (50–110 pips); foyda qulfi; nishon — SL ning 2 barobari (koʻpi bilan 200 pips); eng koʻpi 2 soat. o: {at, lk, cap} */
function open(x, A, e, t, o = {}) {
  const s = x.s, d = clamp((e - x.ex) * s + K.buf * A, ...K.sl), at = o.at === undefined ? K.at : o.at, lk = o.lk === undefined ? K.lk : o.lk;
  return { s, L: x.g, e: r2(e), sl0: r2(e - s * d), sl: r2(e - s * d), t1: at ? r2(e + s * at) : null, lk: at ? r2(e + s * lk) : null, t3: r2(e + s * Math.min(K.max, (o.tp || K.tp) * d)), t, lt: t, cap: o.cap || K.cap, lkd: 0, st: 'open' };
}
const hit = x => x.ok.every(Boolean);

/* Claude gʻoyasi → yozuv: {side, entry: now | limit | break | m5_close, price, stop, target, zone, hours}. Mantiqsiz reja (SL boshqa tomonda, narx juda uzoq) qabul qilinmaydi — null */
function parse(x, px, A, now, from = now) {
  const n = v => (typeof v === 'string' ? +v.replace(/[, ]/g, '') : +v); if (!x || typeof x !== 'object') return null; const s = /^(buy|long)$/i.test(x.side) ? 1 : /^(sell|short)$/i.test(x.side) ? -1 : 0, q = n(x.price), sl = n(x.stop), tp = n(x.target); if (!s || ![q, sl, tp].every(v => v > 0 && v < 1e6)) return null;
  const R = (q - sl) * s, W = (tp - q) * s, f = (px - q) * s; if (R < 1 || R > 30 || W < 1 || W > 60 || Math.abs(px - q) > Math.max(30, 6 * A)) return null; let kd = { now: 'now', market: 'now', limit: 'lim', touch: 'lim', break: 'stp', stop: 'stp' }[String(x.entry || '').toLowerCase()] || 'm5';
  if (kd === 'now' && Math.abs(f) > .25 * R) kd = f > 0 ? 'lim' : 'stp'; if (kd === 'lim' && f <= 0) kd = 'now'; if (kd === 'stp' && f >= 0) { if (f > .25 * R) return null; kd = 'now'; }
  const z = Array.isArray(x.zone) ? x.zone.map(n).sort((a, b) => a - b) : [], zn = z.length === 2 && z.every(v => v > 0 && Math.abs(v - q) < 60) && kd === 'm5' ? z.map(r2) : null, h = n(x.hours); return { src: 'c', s, kd, q: r2(q), L: r2(q), zn, ...(zn && px >= zn[0] && px <= zn[1] ? { zt: now } : {}), sl0: r2(sl), sl: r2(sl), t1: null, lk: null, t3: r2(tp), cap: Math.round(clamp((h > 0 ? h : 2) * 60, 30, 240)), tw: now, lt: now, exp: from + K.wait * 6e4, lkd: 0, st: 'wait' };
}
/* bekor: exp — vaqti oʻtdi, gone — narx kirishsiz nishonga yetdi, brk — SL narxi kirishdan oldin buzildi, new — yangisi bilan almashdi */
const drop = (r, res, t) => { r.st = 'closed'; r.res = res; r.xt = t; return 'x'; };
/* sharti bajarildi — savdo ochildi */
function go(r, e, t) { if ((e - r.sl) * r.s < .3) return drop(r, 'brk', t); if ((r.t3 - e) * r.s < .3) return drop(r, 'gone', t); r.st = 'open'; r.e = r2(e); r.t = r.lt = t; return 'in'; }
/* Kutilayotgan gʻoya, bitta narx oraligʻi (tik yoki M1 sham); m5 — shu paytda yopilgan M5 shamining yopilish narxi yoki null. Qaytaradi: '' | 'in' — kirildi | 'x' — bekor */
function wait(r, hi, lo, c, t, m5 = null) {
  const s = r.s, fv = s > 0 ? hi : lo, ad = s > 0 ? lo : hi; r.lt = t; if (t >= r.exp) return drop(r, 'exp', t); if (r.kd === 'now') return go(r, c, t);
  if (r.zn && !r.zt && hi >= r.zn[0] && lo <= r.zn[1]) r.zt = t;
  if (r.kd === 'lim') return (ad - r.q) * s <= 0 ? go(r, r.q, t) : (fv - r.t3) * s >= 0 ? drop(r, 'gone', t) : ''; if (r.kd === 'stp') return (fv - r.q) * s >= 0 ? go(r, (c - r.q) * s > 0 ? c : r.q, t) : (ad - r.sl) * s <= 0 ? drop(r, 'brk', t) : '';
  if ((fv - r.t3) * s >= 0) return drop(r, 'gone', t); if (m5 == null) return ''; if ((m5 - r.sl) * s <= 0) return drop(r, 'brk', t); return (!r.zn || r.zt) && (m5 - r.q) * s > 0 ? go(r, c, t) : '';
}
/* hisobga kiradimi: grafikdagi SMC rejasi — faqat 3/3 tasdiq boʻlsa (qolgani ham oxirigacha kuzatiladi, lekin alohida koʻrsatiladi), bot topgani va Claude gʻoyasi — har doim */
const own = r => (r.src !== 's' || (r.z && r.z.n === 3) ? 1 : 0);
/* sayt qatori (lib/site.js dagi Day trade va Skalping qatorlari bilan bir xil koʻrinish, m: 'a') */
function row(id, r) {
  const cl = r.st === 'closed', on = r.t != null; return { m: 'a', id, src: r.src, ow: own(r), s: r.s, kd: r.kd || 'now', st: r.st, L: r2(on ? r.e : r.q), tw: r.tw || r.t, t: on ? r.t : r.tw, e: r2(on ? r.e : r.q), sl: r2(r.sl0), t1: r2(r.t1), lk: r2(r.lk), tp: r2(r.t3), lkd: r.lkd ? 1 : 0, la: r.lat || null, end: on ? r.t + r.cap * 6e4 : null, exp: r.exp || null, zn: r.zn || null, zt: r.zt || null, z: r.z || null, h: r.h || null,
    ...(cl ? { xt: r.xt, res: r.res, ...(on ? { x: r2(r.exit), p: r.p } : {}) } : { sn: r2(r.sl) }), mx: r.mx || null, mn: r.mn || null, af: r.af || null, pth: r.pth ? 1 : 0 };
}

// ---------- jonli kuzatuv ----------
function make({ db, mk, G, scan, ih, news = null, keys = async () => null, start = 0, eye = look, log = console.log, onNew = async () => {}, onStep = async () => {} }) {
  const { LAB, TREND } = G, SYM = 'XAUUSD', TDS = LAB.TD[SYM], st = { v: null, smc: null, act: [], ready: false, busy: false, m5: 0, m1: 0, err: '' }; let C = null, n = 0;
  const fail = (w, e) => { st.err = w + ': ' + ((e && e.message) || e); log('AI signal ' + st.err); }, save = async o => { o.sv = Date.now(); n++; await db.q("UPDATE ideas SET rec=$2, st=$3, closed_at=CASE WHEN $3='closed' THEN now() ELSE closed_at END WHERE id=$1", [o.id, JSON.stringify(o.rec), o.rec.st]); };
  async function init() { st.act = (await db.q("SELECT id, rec FROM ideas WHERE st<>'closed' ORDER BY id")).rows.map(x => ({ id: x.id, rec: x.rec, sv: 0 })); st.ready = true; }
  /* hozirgi manzara (oxirgi yopilgan M5 da); jonli narx boʻlmasa ham oxirgi shamlardan */
  async function scene() { const ks = ['M5', 'M15', 'H1', 'H4', 'D1'], R = await Promise.all(ks.map(scan.bars)), B = Object.fromEntries(ks.map((k, i) => [k, R[i]])); if (B.M5.length < 120 || B.D1.length < 61) return null; st.v = eye(B, last(B.M5).c, G); st.at = Date.now(); n++; return st.v; }
  /* tasdiq va foiz: z — {ok: [trend, zona, burilish], n, al, zn: [past, yuqori, 9 tadan nechta]}. tn — burilish sharti gʻoyaning oʻzida bajarilgan */
  function judge(r, tn) {
    const v = st.v; if (!v) return r; const x = r.s > 0 ? v.b : v.s, zs = r.zn ? [r.zn[0], (r.zn[0] + r.zn[1]) / 2, r.zn[1]].map(p => v.near(p).n) : null, k = zs ? Math.max(...zs) : x.ok[1] ? x.z[2] : v.near(x.ex).n, ok = [x.al >= K.al, k >= K.zn, tn || x.rt].map(Number), e = r.t != null ? r.e : r.q;
    r.A = v.A; r.z = { ok, n: ok[0] + ok[1] + ok[2], al: x.al, zn: r.zn ? [...r.zn, k] : [r2(x.ex), null, k] }; r.h = ih ? (r.src === 'b' ? (ih.rule() || {}).h || null : ih.pct({ al: x.al, sl: Math.abs(e - r.sl0), tp: Math.abs(r.t3 - e), A: v.A })) : null; return r;
  }
  async function add(k, rec) { const r = await db.q('INSERT INTO ideas(k,st,rec) VALUES($1,$2,$3) ON CONFLICT(k) DO NOTHING RETURNING id', [k, rec.st, JSON.stringify(rec)]); if (!r.rows.length) return null; const o = { id: r.rows[0].id, rec, sv: Date.now() }; if (rec.st !== 'closed') st.act.push(o); n++; log(`AI signal #${o.id} (${rec.src}) ${rec.s > 0 ? 'BUY' : 'SELL'} ${rec.st} ${r2(rec.t != null ? rec.e : rec.q)}`); return o; }
  const emit = async (f, o, ev) => { try { await f({ id: o.id, rec: o.rec, ev }); } catch (e) { log('AI signal xabari: ' + ((e && e.message) || e)); } };
  /* bitta gʻoya, bitta narx oraligʻi; m5 — yopilgan M5 narxi; o0 — sham ochilishi (uzilishdan keyin oʻtkazib yuborilgan daqiqalar uchun) */
  async function step(o, hi, lo, c, t, m5 = null, o0 = null) {
    const r = o.rec, zt = r.zt, w = r.st === 'wait'; let ev; if (w) { ev = wait(r, hi, lo, c, t, m5); if (ev === 'in') { r.cap = TREND.capOf(t / 1e3, r.cap); judge(r, r.kd === 'm5' || r.src === 's'); mark(r, r.s, c, c, t); } } else { mark(r, r.s, hi, lo, t); ev = SC.step(r, hi, lo, c, t, o0); }
    if (!ev) { if (r.zt !== zt || Date.now() - o.sv > 6e4) await save(o); return; } await save(o); if (r.st === 'closed') { st.act = st.act.filter(x => x !== o); log(`AI signal #${o.id} ${r.res}${r.p == null ? '' : ` ${r.p} pips`}`); } if (ev === 'in') await emit(onNew, o, ev); else if (!w) await emit(onStep, o, ev);
  }
  const m1 = async () => { const e = await mk.series(TDS, '1min', 300, { prio: true, live: true }); return LAB.fin(LAB.clean(mk.bars(e), 60, TDS, false), 60, e.at); };
  /* yangi savdoga toʻsiq: hafta oxiri, bayram, taqiqlangan soat, yangilik, keng spred */
  const block = (now, t) => LAB.dayOff(new Date(now), SYM) || TREND.quiet(now / 1e3) || (news && news.risk(SYM, now) ? 'yangilik' : t.b > 0 && t.a - t.b > SC.K.spr * SC.K.pip ? 'spred' : '');
  /* M5 yopildi: manzara yangilanadi, bot oʻz signalini qidiradi */
  async function onM5(t, now) {
    const v = await scene(); if (!v || now / 1e3 - v.t > 90 || st.act.some(o => o.rec.src === 'b') || block(now, t)) return v; const x = [v.b, v.s].find(hit); if (!x) return v;
    const rec = open(x, v.A, t.p, now, { cap: TREND.capOf(now / 1e3, K.cap) }); if ((t.p - v.px) * x.s > K.late * Math.abs(rec.e - rec.sl0)) return v; Object.assign(rec, { src: 'b', kd: 'm5', q: x.g, tw: now }); judge(rec, 1); rec.z.zn = x.z; mark(rec, rec.s, t.p, t.p, now); const o = await add('b|' + v.t, rec); if (o) await emit(onNew, o, 'in'); return v;
  }
  /* grafikdagi SMC rejasi: tasdigʻi va foizi yonida koʻrsatiladi; M1 da CHoCH chiqqan va hali eskirmagan boʻlsa — kuzatuvga olinadi */
  const smc = P => { if (!P || P.t[0] == null || !st.v) return null; const r = judge({ src: 's', s: P.d, q: P.e, sl0: P.sl, t3: P.t[0] }, P.c ? 1 : 0); return { s: P.d, e: P.e, sl: P.sl, tp: P.t[0], st: P.st, z: r.z, h: r.h }; };
  async function onM1(t, now) {
    const P = (await scan.base()).pl; st.smc = smc(P); if (!P || !P.c || !['go', 'pending'].includes(P.st) || P.t[0] == null || st.act.some(o => o.rec.src === 's') || block(now, t) || !st.v) return;
    const f = (t.p - P.e) * P.d, R = Math.abs(P.e - P.sl); if ((t.p - P.sl) * P.d <= 0 || f > R) return; const rec = { src: 's', s: P.d, kd: f <= .3 * R ? 'now' : 'lim', q: P.e, L: P.e, zn: null, sl0: P.sl, sl: P.sl, t1: null, lk: null, t3: P.t[0], cap: K.cap, tw: now, lt: now, exp: now + K.smc * 6e4, lkd: 0, st: 'wait' }; judge(rec, 1); await add(['s', P.d, P.a, P.c.b].join('|'), rec);
  }
  /* har 3 soniyada */
  async function tick() {
    if (st.busy || !mk.tick) return; st.busy = true;
    try {
      if (!st.ready) await init(); const now = Date.now(), shut = LAB.sessAt(new Date(now), false, SYM).closed; if (shut) { if (!st.v) await scene(); return; } const t = await mk.tick(TDS); if (!t || !(t.p > 0) || now - t.t > 6e4) return;
      const b5 = Math.floor((now / 1e3 - 8) / 300), b1 = Math.floor((now / 1e3 - 6) / 60), old = st.act.filter(o => now - o.rec.lt > 45e3); let q = null;
      if (old.length) { const M = await m1(); for (const o of old) for (const b of M) if (o.rec.st !== 'closed' && b.t * 1e3 >= o.rec.lt && (b.t + 60) * 1e3 <= now) await step(o, b.h, b.l, b.c, (b.t + 60) * 1e3, (b.t + 60) % 300 ? null : b.c, o.rec.t != null && b.t * 1e3 > o.rec.t ? b.o : null); }   // uzilishdan keyin: oʻtkazib yuborilgan daqiqalar
      if (st.m5 !== b5) { st.m5 = b5; try { const v = await onM5(t, now); q = v && now / 1e3 - v.t < 300 ? v : null; } catch (e) { fail('M5', e); } }
      for (const o of st.act.slice()) { const r = o.rec, w = now - (r.t != null ? r.t : r.tw) > 12e3, hi = w ? Math.max(t.p, t.h || 0) : t.p, lo = w ? Math.min(t.p, t.l || Infinity) : t.p; if (r.t !== now) await step(o, hi, lo, t.p, now, q && r.st === 'wait' && q.t * 1e3 > r.tw ? q.px : null); }
      if (st.m1 !== b1) { st.m1 = b1; try { await onM1(t, now); } catch (e) { fail('SMC', e); } } st.err = '';
    } catch (e) { fail('kuzatuv', e); } finally { st.busy = false; }
  }
  /* Claude gʻoyalari (suhbatdan): foydalanuvchiniki, koʻpi bilan 2 ta. Shu tomondagi oldingi kutilayotgani oʻrniga yangisi yoziladi; shu narxda savdosi ochiq boʻlsa — ikkinchi marta hisoblanmaydi → sayt qatorlari */
  async function take(uid, L, now = Date.now()) {
    if (!Array.isArray(L) || !L.length) return []; if (!st.ready) await init(); if (!st.v) await scene(); const v = st.v; if (!v) return []; const t = await Promise.resolve(mk.tick ? mk.tick(TDS) : null).catch(() => null), live = t && t.p > 0 && now - t.t < 6e4, px = live ? t.p : v.px, shut = LAB.shut(now / 1e3, SYM), k = shut ? await keys().catch(() => null) : null, from = shut ? Math.max(now, (k && k.stop && k.stop.until) || now + 48 * 36e5) : now, out = [];
    for (const [i, x] of L.slice(0, 2).entries()) {
      const r = parse(x, px, v.A, now, from); if (!r) continue; if (shut && r.kd === 'now') r.kd = 'lim'; r.uid = uid; const same = st.act.find(o => o.rec.src === 'c' && o.rec.uid === uid && o.rec.st === 'open' && o.rec.s === r.s && Math.abs(o.rec.q - r.q) <= .35 * v.A); if (same) { out.push(row(same.id, same.rec)); continue; } judge(r, 0); const mine = st.act.filter(o => o.rec.src === 'c' && o.rec.uid === uid && o.rec.st === 'wait'), ex = mine.filter(o => o.rec.s === r.s && now - o.rec.tw > 0).concat(mine.length >= K.act ? mine.slice(0, 1) : []);
      for (const o of new Set(ex)) { drop(o.rec, 'new', now); await save(o); st.act = st.act.filter(y => y !== o); } const o = await add(['c', uid, now, i].join('|'), r); if (o) out.push(row(o.id, o.rec));
    }
    return out;
  }
  // ---------- sayt uchun ----------
  const see = uid => r => r.src !== 'c' || r.uid === uid;
  async function rows() { if (C && C.n === n && Date.now() - C.at < 6e4) return C.L; const k = n, L = (await db.q("SELECT id, rec FROM ideas WHERE coalesce((rec->>'tw')::numeric, 0) >= $1 ORDER BY id DESC LIMIT 600", [start])).rows; C = { n: k, at: Date.now(), L }; return L; }
  const fresh = L => { const M = new Map(st.act.map(o => [o.id, o.rec])); return L.map(x => ({ id: x.id, rec: M.get(x.id) || x.rec })); };
  const list = async uid => fresh(await rows()).filter(x => see(uid)(x.rec)).map(x => row(x.id, x.rec)), sum = L => { const o = { n: 0, w: 0, l: 0, o: 0, p: 0 }; for (const r of L) if (r.ow === 0) continue; else if (r.st === 'open') o.o++; else if (r.p != null) { o.n++; r.p > 0 ? o.w++ : o.l++; o.p += r.p; } o.p = Math.round(o.p * 10) / 10; return o; };
  /* har 3 soniyada soʻraladi: hozirgi manzara (v), grafikdagi SMC rejasining tasdigʻi (smc), ochiq va kutilayotganlar hamda oxirgi sutkadagilar (L), hisob (sum), bot qoidasining tarixi (h) */
  async function view(uid) { const L = await list(uid), t = Date.now(), v = st.v, R = ih && ih.rule(); return { v: v ? { t: v.t, A: v.A, tr: v.tr, b: v.b, s: v.s } : null, smc: st.smc, L: L.filter(r => r.st !== 'closed').concat(L.filter(r => r.st === 'closed' && t - r.xt < 864e5)).slice(0, 24), n: L.length, k: `${L.length}.${L.filter(r => r.st === 'closed').length}.${L.filter(r => r.pth).length}`, sum: sum(L), h: R ? R.h : null, from: R && R.from ? R.from : null }; }
  let tm = null; return { tick, take, view, list, sum, scene, st, touch: () => { n++; }, start: () => { if (!tm) tm = setInterval(tick, 3000); }, stop: () => { clearInterval(tm); tm = null; } };
}
module.exports = { K, turn, look, open, hit, parse, wait, go, own, row, make, r2, last };
