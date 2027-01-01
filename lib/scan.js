'use strict';
/* «Trade» grafigi uchun maʼlumot — FAQAT KOʻRISH UCHUN, robot signaliga taʼsir qilmaydi (RPC «scan»):
   tf  — har taymfreymda: t — trend (EMA 20/50: zona tekshiruvi va «Bugun» sahifasi bilan bir xil qoida), s — tuzilma (oxirgi BOS/CHoCH tomoni), v — 13 indikator ovozi (assets/ind.js DEF tartibida);
   lv  — eski choʻqqi va tublar: kecha, oʻtgan hafta, Osiyo va London sessiyasi, H1/H4 swing;
   sn  — H1 va H4 dagi kuchli SNR (bir necha marta qaytgan narxlar, assets/lines.js);
   pl  — SMC rejasi (assets/scalp.js: M5 impulsi → OTE → M1 CHoCH): kirish, SL, TP1–3. OANDA tarixida ustunligi yoʻq (497 savdo, oʻrtacha −0.06R), shuning uchun signal emas; bozor yopiq boʻlsa (oxirgi M1 10 daqiqadan eski) — null;
   sig — roʻyxatdagi strategiyalardan oxirgi yopilgan shamlarda signal berganlari va ularning sinov natijasi (lib/stratlab.js).
   Hisob faqat yopilgan shamlardan; har taymfreym yangi sham yopilgandagina qayta hisoblanadi. */
const IND = require('../assets/ind.js'), LN = require('../assets/lines.js'), SYM = 'XAUUSD';
const TF = { M1: ['1min', 60, 500], M5: ['5min', 300, 500], M15: ['15min', 900, 500], H1: ['1h', 3600, 400], H4: ['4h', 14400, 300], D1: ['1day', 86400, 320] };
const r2 = v => (v == null || !isFinite(v) ? null : Math.round(v * 100) / 100);

function make({ mk, G, strat, log = console.log }) {
  const { LAB, SMC, SCALP, LV, TREND } = G, TDS = LAB.TD[SYM], I = LAB.INS[SYM], C = new Map(); let V = null, job = null, X = {};
  const bars = async k => { const [iv, sec, n] = TF[k], e = await mk.series(TDS, iv, n, {}), t = Date.now() / 1e3; return LAB.fin(LAB.clean(mk.bars(e), sec, TDS, false), sec, e.at).filter(b => b.t + sec <= t); };
  /* bitta taymfreym: yangi sham yopilmaguncha oldingi natija */
  function one(k, B) {
    const L = B[B.length - 1], id = L ? L.t + '|' + L.c + '|' + B.length : '', c = C.get(k); if (c && c.id === id) return c.v; if (B.length < 61) return null;
    const p = k === 'H4' || k === 'D1' ? 2 : 3, v = { t: TREND.dirOf(B, TF[k][1], L.t + TF[k][1]), s: SMC.structure(B, SMC.pivots(B, p), p).tr, v: IND.votes(B) }; C.set(k, { id, v }); return v;
  }
  /* narxga eng yaqin eski choʻqqi va tublar: har tomonda koʻpi bilan 5 ta; u — hali tegilmagan */
  function levels(m, h, q) {
    const map = LV.build(m, h, q); if (!map) return []; const o = [], w = .12 * map.atr;
    for (const x of map.levels.filter(x => (x.k === 'ref' || (x.k === 'swing' && x.u)) && x.da <= 8).sort((a, b) => (b.k === 'ref') - (a.k === 'ref') || a.da - b.da)) if (!o.some(y => Math.abs(y.p - x.p) < w)) o.push({ p: r2(x.p), n: x.k === 'ref' ? x.r : `${x.s === 'H' ? 'High' : 'Low'} ${x.tf}`, u: x.u ? 1 : 0 });
    const near = s => o.filter(x => (x.p - map.price) * s > 0).sort((a, b) => (a.p - b.p) * s).slice(0, 5); return [...near(1), ...near(-1)];
  }
  function plan(m1, m15) {
    if (m1.length < 150 || m15.length < 60) return null; const e = m15[m15.length - 1].t + 900, se = LAB.sessAt(new Date(), false, SYM);
    const r = SCALP.build(m1, m15.slice(-300).concat(SCALP.agg(m1.filter(b => b.t >= e), 15)), { fmt: v => (+v).toFixed(2), rn: I.rn, spread: I.sp || 0, kz: se.kz, kzLabel: se.label, lim: LAB.limOf(SYM, 'scalp') });
    if (!r || r.dir === 'none' || r.e == null || !r.fib) return null; const z = r.rz, c = r.choch, w = r.sweep;
    return { d: r.dir === 'buy' ? 1 : -1, st: r.state, e: r2(r.e), sl: r2(r.sl), t: [r2(r.t1), r2(r.t2), r2(r.t3)], x0: r2(r.fib.x0), x1: r2(r.fib.x1), a: r.fib.t0, b: r.fib.t1, lo: r2(r.zone.lo), hi: r2(r.zone.hi), c: c ? { a: c.t1, b: c.t2, p: r2(c.p), n: c.type } : null, z: z ? { a: z.t, lo: r2(z.lo), hi: r2(z.hi), n: z.k } : null, w: w ? r2(w.p) : null };
  }
  async function build() {
    const ks = Object.keys(TF), R = await Promise.allSettled(ks.map(bars)), B = {}, o = { at: Date.now(), tf: {}, lv: [], sn: [], pl: null, err: 0 };
    ks.forEach((k, i) => { if (R[i].status === 'fulfilled') { B[k] = R[i].value; try { o.tf[k] = one(k, B[k]); } catch (e) { o.tf[k] = null; log(`koʻrinish ${k}: ${e.message}`); } } else { o.tf[k] = (C.get(k) || {}).v || null; o.err++; } });
    const id = ['M1', 'M15', 'H1', 'H4'].map(k => (B[k] && B[k].length ? B[k][B[k].length - 1].t : 0)).join(); const m1 = B.M1 && B.M1[B.M1.length - 1], live = m1 && Date.now() / 1e3 - m1.t - 60 < 600; if (X.id === id) { o.lv = X.lv; o.sn = X.sn; o.pl = live ? X.pl : null; return o; }
    if (B.M15 && B.H1 && B.H4) try { o.lv = levels(B.M15, B.H1, B.H4); } catch (e) { log('koʻrinish darajalari: ' + e.message); }
    for (const k of ['H1', 'H4']) if (B[k]) o.sn.push(...LN.snr(B[k]).filter(z => !z.x || z.f).slice(0, 10).map(z => ({ p: r2(z.p), hi: r2(z.hi), lo: r2(z.lo), n: z.n, tf: k })));
    if (live && B.M15) try { o.pl = plan(B.M1, B.M15); } catch (e) { log('koʻrinish rejasi: ' + e.message); }
    X = { id, lv: o.lv, sn: o.sn, pl: o.pl }; return o;
  }
  /* mode: 'd' — M15 dagi strategiya signallari, 's' — M5 dagi */
  async function base() { if (!V || Date.now() - V.at > 1e4) { if (!job) job = build().then(v => (V = v)).finally(() => { job = null; }); await job; } return V; }
  async function get(mode) {
    await base();
    let sig = null, at = 0; if (strat) try { const [n, r] = await Promise.all([strat.now(SYM, mode), strat.get(SYM, mode)]), S = new Map(((r && r.rows) || []).map(x => [x.id, x])); at = (r && r.at) || 0; sig = n && n.map(x => { const q = S.get(x.id) || {}; return { n: strat.name(x.id), d: x.d, g: x.ago, st: q.st || '', a: q.avg == null ? null : q.avg }; }); } catch (e) { sig = null; }
    return { ...V, sig, sat: at };
  }
  return { get, base, bars };
}
module.exports = { make, TF };
