'use strict';
/* AI signallari isboti (v84): 2024-yanvardan beri har M5 burilishi (BOS/CHoCH) va undan keyingi 2 soat — haqiqiy OANDA M1 narxlari, spred bilan. Serverda bir marta, fonda hisoblanadi (KV `idea_hist`), oyiga bir yangilanadi.
   Shamlar M1 dan yigʻiladi, har M5 yopilganda faqat yopilgan shamlar bilan lib/idea.js look() chaqiriladi, kirish — keyingi M1 ochilishi, kuzatuv — jonli savdodagi SC.step(). Bir shamda SL ham, nishon ham boʻlsa — SL. Yangilik filtri yoʻq (eski taqvim saqlanmaydi).
   Hodisa: [t, tomon, al, zona (0/1), kirish×100, SL masofasi×100, ATR×100, spred×100, …reja natijalari (pips×10, daqiqa, belgi) × PL, 2 soat oxiridagi yurish×100, yoʻl]. Yoʻl — [eng katta minus, eng katta foyda, …]: qaysi biri oldin yangi rekord qoʻyganini saqlaydi, shuning uchun istalgan SL va nishon uchun natija aniq chiqadi. */
const SC = require('./sc'), ID = require('./idea'), { K, last } = ID;
const SYM = 'XAU/USD', S0 = 'XAUUSD', VER = 1, KEY = 'idea_hist', WARM = Date.UTC(2023, 9, 1) / 1e3, FROM = Date.UTC(2024, 0, 1) / 1e3, FRESH = 30 * 864e5;
const SEC = { M5: 300, M15: 900, H1: 3600, H4: 14400, D1: 86400 }, LEN = { M5: 500, M15: 500, H1: 400, H4: 300, D1: 320 }, NK = Object.keys(SEC), PL = [{ at: 2, lk: .75 }, { at: 3, lk: 1 }], RP = 1, RES = ['sl', 'lk', 'tp', 'time'], M = 8, C0 = M + 3 * PL.length, SP = .25;
const c2 = v => Math.round(v * 100), pause = () => new Promise(r => setImmediate(r)), row = q => ({ t: q[0], o: (q[1] + q[5] / 2) / 1e3, h: (q[2] + q[6] / 2) / 1e3, l: (q[3] + q[7] / 2) / 1e3, c: (q[4] + q[8] / 2) / 1e3, sp: q[5] / 1e3 });
/* a — [[vaqt (s), foyda ($), SL masofasi ($)]], vaqt boʻyicha. n; w — foydada %; need — zarar qilmaslik uchun kerak %; p — oʻrtacha pips; t — ishonchlilik (R da, kunlar boʻyicha guruhlangan);
   v — isbot: 3 — bor (t ≥ 2.5, ikkala yarmi foydada), 2 — kuchsiz (t ≥ 1, ikkala yarmi foydada), 1 — yoʻq, 0 — bunday savdolar zarar qilgan (t ≤ −2) */
function stat(a) {
  const n = a.length; if (!n) return null; let w = 0, g = 0, l = 0, m = 0, h1 = 0; a.forEach(([, p, r], i) => { if (p > 0) { w++; g += p; } else l -= p; m += p / r; if (i < n / 2) h1 += p; });
  m /= n; const D = new Map(); for (const [t, p, r] of a) { const d = Math.floor(t / 86400); D.set(d, (D.get(d) || 0) + p / r - m); } let s = 0; for (const v of D.values()) s += v * v; const aw = w ? g / w : 0, al = n > w ? l / (n - w) : 0, t = s > 0 ? m * n / Math.sqrt(s) : 0, both = h1 > 0 && g - l - h1 > 0;
  return { n, w: w / n * 100, need: aw + al > 0 ? al / (aw + al) * 100 : 0, p: (g - l) / n * 10, t, v: t >= 2.5 && both ? 3 : t >= 1 && both ? 2 : t <= -2 ? 0 : 1 };
}
/* sahifaga: isbot darajasi yaxlitlangan foizlarga zid chiqmasin (43% va kerak 43% — «zararli» ham, «bor» ham emas) */
const short = q => { if (!q) return null; const w = Math.round(q.w), d = Math.round(q.need); return [w, d, q.n, w > d ? Math.max(1, q.v) : w < d ? Math.min(1, q.v) : 1]; };

function make({ db, oanda, G, base = 'M1', sec = 60, log = console.log, onDone = () => {} }) {
  const { LAB, TREND, SMC } = G; let Z = null, run = false, stop = false, prog = null, R = null; const memo = new Map();
  const set = z => { Z = z; R = null; memo.clear(); };
  /* bazadagi tayyor hisob: server ishga tushganda darhol oʻqiladi — foizlar kutib qolmaydi */
  async function load() { if (!Z) { const z = await db.kvGet(KEY); if (z && z.ver === VER && z.ev) set(z); } return !!Z; }
  async function start(now = Date.now()) {
    if (run || !oanda || !oanda.page) return 0; run = true; stop = false;
    try {
      if (await load() && now - Z.at < FRESH) return 0;
      const A = Object.fromEntries(NK.map(k => [k, []])), ev = []; let P = [], next = WARM, seen = 0; prog = { pages: 0, next, n: 0, m5: 0 };
      const upto = (k, T) => { const a = A[k]; let n = a.length; while (n && a[n - 1].t + SEC[k] > T) n--; return a.slice(Math.max(0, n - LEN[k]), n); };
      /* M5 yopildi (T), b — keyingi sham: burilish boʻlsa, hodisa ochiladi */
      const closed = (T, b) => {
        if (T < FROM || b.t - T > 120 || TREND.quiet(T) || LAB.shut(b.t, S0) || LAB.dayOff(new Date(T * 1e3), S0)) return; const q = upto('M5', T).slice(-400); if (q.length < 400 || T - q[340].t > 4 * 86400) return; const { e } = ID.turn(q, SMC); if (!e) return;
        const B = Object.fromEntries(NK.map(k => [k, upto(k, T)])); if (B.D1.length < 61 || B.H4.length < 120) return; const v = ID.look(B, last(q).c, G), x = e.dir > 0 ? v.b : v.s, t = b.t * 1e3, cap = TREND.capOf(T, K.cap), r = PL.map(p => ID.open(x, v.A, b.o, t, { ...p, cap }));
        P.push({ x, A: v.A, b, r, end: t + cap * 6e4, a: 0, f: 0, up: 0, w: [0, 0], c: 0 }); return 1;
      };
      const flush = p => { if (p.k) for (const r of p.r) if (r.st === 'open') SC.step(r, p.c, p.c, p.c, r.t + r.cap * 6e4, p.c); const r0 = p.r[0]; if (p.r.every(r => r.st === 'closed')) ev.push([r0.t / 1e3, p.x.s, p.x.al, p.x.ok[1], c2(r0.e), c2(Math.abs(r0.e - r0.sl0)), c2(p.A), c2(p.b.sp), ...p.r.flatMap(r => [Math.round(r.p * 10), Math.round((r.xt - r.t) / 6e4), RES.indexOf(r.res)]), c2((p.c - r0.e) * p.x.s), ...p.w]); };
      /* kuzatuvdagi hodisalar: rejalar va yoʻl (avval minus tomon — ehtiyotkor hisob) */
      const follow = (b, gap) => {
        const te = (b.t + sec) * 1e3; P = P.filter(p => {
          if (gap) { flush(p); return false; } p.k = 1; for (const r of p.r) SC.step(r, b.h, b.l, b.c, te, b.t * 1e3 > r.t ? b.o : null);
          const s = p.x.s, e = p.r[0].e, ad = c2(s > 0 ? e - b.l : b.h - e), fv = c2(s > 0 ? b.h - e : e - b.l); if (ad > p.a) { p.a = ad; if (p.up) { p.w.push(ad, p.f); p.up = 0; } else p.w[p.w.length - 2] = ad; } if (fv > p.f) { p.f = fv; p.w[p.w.length - 1] = fv; p.up = 1; } p.c = b.c;
          if (te < p.end) return true; flush(p); return false;
        });
      };
      for (let lt = 0; ;) {
        if (stop) return -1; const j = await oanda.page(SYM, base, { from: next, n: 5000 }), L = j.rows.filter(q => q[0] >= next && q.slice(0, 9).every(Number.isFinite)).map(row); prog.pages++;
        for (const b of L) {
          if (LAB.shut(b.t, S0)) continue; const m = last(A.M5); if (P.length) { const gap = b.t - lt > 1800; if (gap) follow(b, true); }
          if (m && b.t >= m.t + 300 && m.t !== seen) { seen = m.t; if (closed(m.t + 300, b)) { prog.n++; await pause(); } else if (++prog.m5 % 40 === 0) await pause(); } if (P.length) follow(b); lt = b.t;
          for (const k of NK) { const g = Math.floor(b.t / SEC[k]) * SEC[k], a = A[k], y = last(a); if (y && y.t === g) { if (b.h > y.h) y.h = b.h; if (b.l < y.l) y.l = b.l; y.c = b.c; } else { a.push({ t: g, o: b.o, h: b.h, l: b.l, c: b.c }); if (a.length > LEN[k] + 200) a.splice(0, 190); } }
        }
        if (L.length) next = last(L).t + sec; prog.next = next; await pause(); if (L.length < 1000 || next * 1e3 > now - 36e5) break;
      }
      set({ ver: VER, at: Date.now(), to: next, ev }); await db.kvSet(KEY, Z); log(`AI signallari tarixi: ${ev.length} burilish, ${prog.pages} sahifa`); onDone(); return 1;
    } catch (e) { log('AI signallari tarixi: ' + ((e && e.message) || e)); return -1; } finally { run = false; }
  }
  /* Istalgan reja uchun: shunday trend holatidagi (al) hamma burilishlarda shu SL va nishon bilan natija. Masofalar oʻsha paytdagi ATR(H1) ga moslanadi. q: {al, sl, tp ($), A, z — faqat kuchli zonada} → [foydada %, kerak %, nechta holat, isbot (stat v)] */
  function pct(q) {
    if (!Z || !(q.sl > 0) || !(q.tp > 0) || !(q.A > 0)) return null; const id = [q.al, q.z ? 1 : 0, (q.sl / q.A).toFixed(2), (q.tp / q.A).toFixed(2)].join(); if (memo.has(id)) return memo.get(id); const o = [];
    for (const e of Z.ev) { if (e[2] !== q.al || (q.z && !e[3])) continue; const k = e[6] / q.A, sl = q.sl * k, tp = q.tp * k; let p = null; for (let i = C0 + 1; i < e.length && p == null; i += 2) p = e[i] >= sl ? -sl : e[i + 1] >= tp ? tp : null; o.push([e[0], (p == null ? e[C0] : p) / 100 - SP, sl / 100]); }
    const v = o.length >= 100 ? short(stat(o)) : null; if (memo.size > 400) memo.clear(); memo.set(id, v); return v;
  }
  /* Bot qoidasi (3 sabab) tarixda: ketma-ket, bir vaqtda bitta savdo. i — reja raqami (PL) */
  function list(i = RP) { let busy = 0; const o = [], a = M + 3 * i; for (const e of Z ? Z.ev : []) { if (e[2] < K.al || !e[3] || e[0] < busy || e[7] > SC.K.spr * 10) continue; busy = e[0] + e[a + 1] * 60; o.push(e); } return o.map(e => ({ t: e[0], s: e[1], e: e[4] / 100, sl: (e[4] - e[1] * e[5]) / 100, p: e[a] / 10, xt: e[0] + e[a + 1] * 60, res: RES[e[a + 2]] })); }
  /* «Strategiyalar» sahifasi uchun (lib/btest.js view bilan bir xil ustunlar): [t, tomon, —, kirish, SL, chiqish, chiqish vaqti, natija, pips, 3 ta sabab] */
  const rows = () => list().map(r => [Math.round(r.t), r.s, null, r.e, r.sl, Math.round((r.e + r.s * (r.p + SC.K.cost) / 10) * 100) / 100, Math.round(r.xt), r.res, r.p, '111']);
  const rule = () => { if (!Z) return null; if (!R) { const L = list(), q = stat(L.map(r => [r.t, r.p / 10, Math.abs(r.e - r.sl)])); R = q ? { h: short(q), p: Math.round(q.p * 10) / 10, from: L[0].t, to: Z.to } : { h: null }; } return R; };
  /* /healthz?s=3 — hisobning oʻzini tekshirish uchun: trend va zona boʻyicha guruhlar, yarim yillar */
  function view() {
    if (!Z) return { done: 0, run, ...(prog || {}) }; const f = a => (q => q && `${q.n} | ${q.w.toFixed(1)}% / ${q.need.toFixed(1)}% | ${q.p.toFixed(1)} | t ${q.t.toFixed(1)}`)(stat(a)), g = (i, c) => f(Z.ev.filter(c).map(e => [e[0], e[M + 3 * i] / 100, e[5] / 100])), u = L => f(L.map(r => [r.t, r.p / 10, Math.abs(r.e - r.sl)])), hy = t => { const d = new Date(t * 1e3); return d.getUTCFullYear() + (d.getUTCMonth() < 6 ? '-I' : '-II'); };
    return { done: 1, at: Z.at, to: Z.to, n: Z.ev.length, run, h: (rule() || {}).h || null, plans: PL.map((_, i) => ({ al: [0, 1, 2, 3, 4].map(a => g(i, e => e[2] === a)), al4z: g(i, e => e[2] === 4 && e[3]), al4n: g(i, e => e[2] === 4 && !e[3]), rule: u(list(i)), half: Object.fromEntries([...new Set(list(i).map(r => hy(r.t)))].map(k => [k, u(list(i).filter(r => hy(r.t) === k))])) })), eq: [0, 1, 2, 3, 4].map(a => pct({ al: a, sl: 8, tp: 8, A: 10 })), spread: Z.ev.length ? Math.round(Z.ev.reduce((s, e) => s + e[7], 0) / Z.ev.length) / 10 : 0 };
  }
  return { load, start, stop: () => { stop = true; }, done: () => !!Z, pct, rule, rows, list, view, set, get ev() { return Z ? Z.ev : []; } };
}
module.exports = { make, stat, PL, RP, KEY, VER };
