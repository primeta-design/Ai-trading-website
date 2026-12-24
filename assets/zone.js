/* v71: DARAJA TEKSHIRUVI — har bir kuchli daraja signaldan OLDIN beshta mustaqil strategiya bilan solishtiriladi (window.ZONE; sayt, server roboti va testlar uchun bir xil toza funksiya).
     tr  — Trend (top-down): D1, H4, H1 da EMA20/EMA50 daraja tomonga qaragan — 3 tadan kamida 2 tasi;
     smc — SMC: H1 tuzilmasi (oxirgi BOS/CHoCH) shu tomonda, oxirgi 4 soatda M15 BOS, narx orqasida buzilmagan H1 order blok — kamida 2 tasi;
     ict — ICT: shu tomonga ochiq FVG (M15 yoki H1), qarshi likvidlik olingan (M15 sweep), darajada olinmagan likvidlik (swing yoki EQH/EQL) — kamida 2 tasi;
     fib — Fibonachchi: H1/H4 oyogʻining chizigʻi (0.236–0.786 yoki uzaytma 1–2.618) aynan shu darajada (±0.25 ATR H1);
     snr — tayanch/qarshilik: H1/H4 swing yoki kecha/oʻtgan hafta High-Low aynan shu darajada (±0.25 ATR H1).
   Qoida: robot signalni faqat 5 tadan kamida 3 tasi rozi boʻlsa beradi (K.pass). Hisob faqat berilgan vaqtgacha YOPILGAN shamlardan (kelajakka qaramaydi).
   Sinov (research/zone, OANDA 2006–2026, 2 846 ta 24 soat tegilmagan daraja yorilishi — $100, $50 va $25 larda): 0–2 tasi rozi boʻlganda natija 3–5 tasi rozi boʻlgandagidan savdoga oʻrtacha 0.14R past (t 2.5);
   3, 4 va 5 orasida farq yoʻq; hech bir strategiya yolgʻiz oʻzi yaxshi va yomon darajani ajratmaydi; 5/5 boʻlib yaxlit $100 boʻlmagan darajalar foydasiz. Shuning uchun bu — tekshiruv, kafolat emas. */
(function (G) {
 'use strict';
 const SM = G.SMC, LV = G.LV;
 const SEC = { M15: 900, H1: 3600, H4: 14400, D1: 86400 }, LEN = { M15: 400, H1: 400, H4: 260, D1: 120 }, MIN = { M15: 200, H1: 200, H4: 100, D1: 55 };
 const K = { tol: .25, liq: .4, need: 2, pass: 3 }, KEYS = ['tr', 'smc', 'ict', 'fib', 'snr'];   // tol, liq — ATR(H1) ulushi; need — strategiya ichida nechta belgi; pass — signal uchun nechta strategiya rozi boʻlishi kerak
 /* now gacha yopilgan oxirgi n sham */
 const cut = (B, sec, now, n) => { let k = B ? B.length : 0; while (k && B[k - 1].t + sec > now) k--; return k ? B.slice(Math.max(0, k - n), k) : []; };
 const last = a => a[a.length - 1];
 const ema = (B, p) => { const k = 2 / (p + 1); let v = null; for (const x of B) v = v == null ? x.c : x.c * k + v * (1 - k); return v; };
 const side = B => Math.sign(ema(B, 20) - ema(B, 50));
 /* Bir marta hisoblanadigan qism. B: {M15, H1, H4, D1} — sham massivlari (eski → yangi), now — soniya. Tarix yetmasa null */
 function prep(B, now) {
  if (!SM || !LV || !B) return null;
  const m = cut(B.M15, SEC.M15, now, LEN.M15), h = cut(B.H1, SEC.H1, now, LEN.H1), q = cut(B.H4, SEC.H4, now, LEN.H4), d = cut(B.D1, SEC.D1, now, LEN.D1);
  if (m.length < MIN.M15 || h.length < MIN.H1 || q.length < MIN.H4 || d.length < MIN.D1) return null;
  const am = SM.atrA(m), ah = SM.atrA(h), Pm = SM.pivots(m, 3), Ph = SM.pivots(h, 3), Pq = SM.pivots(q, 2);
  const X = { now, atr: last(ah), td: [side(d), side(q), side(h)], Sm: SM.structure(m, Pm, 3), Sh: SM.structure(h, Ph, 3), m, h, q, Pm, Ph, Pq, by: {} };
  X.F = SM.fvgs(m, am).filter(z => z.filled < 0 && m.length - 1 - z.i <= 16).concat(SM.fvgs(h, ah).filter(z => z.filled < 0 && h.length - 1 - z.i <= 24)); X.eq = SM.eqLiq(m, Pm, am).filter(z => !z.swept);
  let map = null; try { map = LV.build(m, h, q); } catch (e) { map = null; } X.lv = map ? map.levels.filter(x => x.k !== 'round') : [];
  return X;
 }
 /* Yoʻnalishga bogʻliq, darajaga bogʻliq boʻlmagan belgilar */
 function dirPart(X, s) {
  if (X.by[s]) return X.by[s];
  const nm = X.m.length, nh = X.h.length;
  const ob = X.Sh.ev.some(e => { if (e.dir !== s || nh - 1 - e.i > 72) return false; return SM.zoneState(X.h, SM.obFor(X.h, e), e.i + 1).broken < 0; });
  return X.by[s] = {
   tr: X.td.map(v => (v === s ? 1 : 0)),
   smc: [X.Sh.tr === s ? 1 : 0, X.Sm.ev.some(e => e.dir === s && nm - 1 - e.i <= 16) ? 1 : 0, ob ? 1 : 0],
   fvg: X.F.some(z => z.dir === s) ? 1 : 0, swp: SM.findSweep(X.m, X.Pm, s, nm - 2, 48) ? 1 : 0
  };
 }
 /* L da olinmagan (hali tegilmagan) swing bormi */
 function openSwing(B, P, s, L, w) {
  for (const p of P) { if (p.k !== (s > 0 ? 'H' : 'L') || Math.abs(p.p - L) > w) continue; let ok = true; for (let j = p.i + 1; j < B.length; j++) if (s > 0 ? B[j].h > p.p : B[j].l < p.p) { ok = false; break; } if (ok) return true; }
  return false;
 }
 const sum = a => a.reduce((x, y) => x + y, 0), isFib = x => x.k === 'fibret' || x.k === 'fibext', isSnr = x => x.k === 'swing' || (x.k === 'ref' && /^P/.test(x.r));
 const fibTx = x => `${+(+x.r).toFixed(3)} · ${x.tf}`, snrTx = x => (x.k === 'swing' ? `${x.s === 'H' ? 'High' : 'Low'} · ${x.tf}` : x.lab);
 /* Bitta daraja: X — prep(), s — +1 BUY / −1 SELL, L — daraja.
    → {n — nechta strategiya rozi (0–5), ok: [tr, smc, ict, fib, snr] (1/0), tr: [D1, H4, H1], smc: [tuzilma, BOS, order blok], ict: [FVG, sweep, likvidlik], fib, snr — darajadagi chiziq nomi yoki ''}. Tarix yetmasa — null */
 function at(X, s, L) {
  if (!X || !(L > 0) || !s) return null;
  const D = dirPart(X, s), w = K.tol * X.atr, wl = K.liq * X.atr, near = X.lv.filter(x => Math.abs(x.p - L) <= w).sort((a, b) => Math.abs(a.p - L) - Math.abs(b.p - L));
  const liq = openSwing(X.h, X.Ph, s, L, wl) || openSwing(X.q, X.Pq, s, L, wl) || X.eq.some(z => z.kind === (s > 0 ? 'EQH' : 'EQL') && Math.abs(z.price - L) <= wl) ? 1 : 0;
  const f = near.find(isFib), r = near.find(isSnr), ict = [D.fvg, D.swp, liq], ok = [sum(D.tr) >= K.need, sum(D.smc) >= K.need, sum(ict) >= K.need, !!f, !!r].map(Number);
  return { n: sum(ok), ok, tr: D.tr, smc: D.smc, ict, fib: f ? fibTx(f) : '', snr: r ? snrTx(r) : '' };
 }
 const check = (B, s, L, now) => at(prep(B, now), s, L), pass = z => !!z && z.n >= K.pass;
 G.ZONE = { K, KEYS, prep, at, check, pass };
})(typeof window !== 'undefined' ? window : globalThis);
