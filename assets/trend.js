/* Oltin signali dvigateli. Ikki xil signal, chiqish rejalari bir xil, 4 soatgacha:
   KUCHLI (v59) — yaxlit $100 daraja (3 500, 3 600 …) yorilishi: daraja kamida 24 soat tegilmagan boʻlsa va narx uni kesib oʻtsa — shu tomonga darhol kirish.
     Katta yaxlit narxlar ortida stop orderlar toʻplanadi; kesilganda narx odatda shu tomonga davom etadi. OANDA 5 soniyalik narxlari, 2024–2026, kesilgandan keyingi 0–30 soniyada kirish,
     haqiqiy spred ayirilgan: 248 savdo, tez rejada 78% foydada, oʻrtacha +20 pips (t 2.8); 2010–2023 da ham ishlagan (459 savdo, t 4.6, har yili foydali). 24 soat ichida tegilgan darajada va $50 li
     (3 550) darajalarda ustunlik yoʻq. Tadqiqot: research/rounds.
   ODDIY — «top-down trend + zonaga qaytish (pullback)».
   Qoida: D1, H4 va H1 (tugagan shamlarda EMA20/50) uchalasi bir tomonda → M5 da narx zonaga (EMA20–EMA50) qaytadi va shu tomonga yopiladi → kirish.
   Kirish — sham yopilgan narxda (bozor). SL = 1.5×ATR(M15). Chiqish — uch rejadan biri (PLAN):
     q (tez foyda, sukut) — narx +30 pips yurishi bilan SL kirishdan +10 pips ga suriladi: foyda qulflanadi;
     b (muvozanatli) — xuddi shu, lekin +60 pips da;   p (sabrli) — SL surilmaydi.   Uchalasida nishon 4R, eng koʻpi 4 soat.
   v56: «mom» (yorilishda kirish) olib tashlandi — 14 yillik OANDA tarixida ustunligi yoʻq, 14–23-dekabrda 6 tadan 6 tasi zarar bergan.
   Tarix: research/quick/README.md (OANDA M1 bid/ask, 2024–2026, 1 288 signal; 2010–2023, 4 523 signal).
   Toza funksiyalar: brauzer, server va testlar bir xil kodni ishlatadi (window.TREND). */
(function (G) {
 'use strict';
 const SEC = { M5: 300, M15: 900, H1: 3600, H4: 14400, D1: 86400 };
 /* Pips chegaralari (narx birligida emas, pipsda): foydalanuvchi qoidasi — day TP 30–500 pips. */
 const LIM = { XAUUSD: { pip: .1, slMin: 30, slMax: 150, tpMin: 30, tpMax: 500 } };
 const K = { sl: 1.5, tp: 4, om: 240, cool: 30, cost: .08, fresh: 600, score: 90 };   // tp — nishon (R); cool — signallar orasidagi tanaffus (daq); cost — spred SL ning 8% idan oshsa signal yoʻq; score — barcha shartlar bajarilganda ball
 /* Chiqish rejalari (pips): at — narx shuncha foydaga yurganda SL kirishdan lk pips foydaga suriladi. p — qulflanmaydi. */
 const PLAN = { q: { at: 30, lk: 10 }, b: { at: 60, lk: 10 }, p: null }, DEF = 'q', planOf = v => (PLAN[v] !== undefined ? v : DEF);

 /* ---- v59: yaxlit $100 darajalar ---- step — qadam ($), age — necha soniya tegilmagan boʻlsa «kuchli», near — oldindan xabar masofasi (pips), far — darajadan shuncha R uzoqlashgan boʻlsa quvilmaydi, cost — jonli spred SL ning shuncha ulushidan keng boʻlsa signal yoʻq (OANDA tarixida ≤12% guruh foydali, undan kengi — yoʻq) */
 const LVL = { step: 100, age: 86400, near: 100, far: .5, cost: .12, model: 'Yaxlit daraja yorilishi ($100)' };
 /* L ga oxirgi tegish vaqti (s): M5 shamlari va jonli kuzatuv (touch: {L: s}). null — mavjud tarixda tegilmagan */
 function touchOf(B, L, now, touch) { let t = null; for (let i = (B ? B.length : 0) - 1; i >= 0; i--) if (B[i].l <= L && B[i].h >= L) { t = Math.min(now, B[i].t + SEC.M5); break; } const q = touch && +touch[L]; return q > 0 && (t == null || q > t) ? q : t; }
 /* Bitta daraja holati: {L, s (+1 BUY / −1 SELL), dist (narx birligida), at — oxirgi tegish, age (s), fresh — kuchli, ready — qachon kuchli boʻladi (s)} */
 function levelOf(B, L, s, px, now, touch) { const at = touchOf(B, L, now, touch), age = at == null ? (B && B.length ? now - B[0].t : 0) : now - at; return { L, s, dist: (L - px) * s, at, age, fresh: age >= LVL.age, ready: at == null ? null : at + LVL.age }; }
 /* Narxga eng yaqin darajalar, har tomonda n ta: {up: [...], dn: [...]} — yaqinidan uzogʻiga */
 function rounds(B, px, now, o) {
  o = o || {}; const st = LVL.step, out = { up: [], dn: [] }, n = o.n || 3; if (!(px > 0) || !B || !B.length) return out;
  const u = Math.floor(px / st) * st + st, d = Math.ceil(px / st) * st - st;
  for (let i = 0; i < n; i++) { out.up.push(levelOf(B, u + i * st, 1, px, now, o.touch)); if (d - i * st > 0) out.dn.push(levelOf(B, d - i * st, -1, px, now, o.touch)); }
  return out;
 }
 /* Kesilish paytida «oldin tegilganmi» savoli faqat oldingi narx vaqtigacha (t, s) yopilgan shamlarga qaraydi: shakllanayotgan shamda shu kesilishning oʻzi bor va daraja «tegilgan» boʻlib koʻrinardi.
    from — jonli kuzatuv boshlangan vaqt: undan oldin boshlangan sham qoldiriladi (undagi tegishni touch bilmaydi). */
 function before(B, t, from) { let n = B.length; while (n && B[n - 1].t + SEC.M5 > t && (from == null || B[n - 1].t >= from)) n--; return n === B.length ? B : B.slice(0, n); }
 /* Narx p0 dan keyin yaxlit darajaga yetdimi: {L, s} yoki null. hi / lo — shu orada koʻrilgan eng yuqori va eng past narx */
 function hit(p0, hi, lo) { const st = LVL.step; if (!(p0 > 0)) return null; const u = Math.floor(p0 / st) * st + st, d = Math.ceil(p0 / st) * st - st; return hi >= u ? { L: u, s: 1 } : lo <= d && d > 0 ? { L: d, s: -1 } : null; }

 const emaArr = (c, p) => { const o = new Float64Array(c.length), k = 2 / (p + 1); let e = c.length ? c[0] : 0; for (let i = 0; i < c.length; i++) { e = i ? c[i] * k + e * (1 - k) : c[0]; o[i] = e; } return o; };
 const rsiArr = (c, p) => { const n = c.length, o = new Float64Array(n).fill(50); let g = 0, l = 0; for (let i = 1; i < n; i++) { const d = c[i] - c[i - 1]; g += (Math.max(d, 0) - g) / p; l += (Math.max(-d, 0) - l) / p; o[i] = l > 0 ? 100 - 100 / (1 + g / l) : g > 0 ? 100 : 50; } return o; };
 const done = (B, sec, now) => { let n = B ? B.length : 0; while (n > 0 && B[n - 1].t + sec > now) n--; return n; };   // tugagan shamlar soni
 /* Bitta taymfreym tendensiyasi (topdown.js bilan bir xil): +1 / −1 / 0 (maʼlumot kam) */
 function dirOf(B, sec, now) { const n = done(B, sec, now); if (n < 61) return 0; const c = new Array(n); for (let i = 0; i < n; i++) c[i] = B[i].c; const d = emaArr(c, 20)[n - 1] - emaArr(c, 50)[n - 1]; return d > 0 ? 1 : d < 0 ? -1 : 0; }
 /* ATR(14, M15) — oxirgi 14 ta tugagan sham haqiqiy diapazoni oʻrtachasi */
 function atr15(M, now) { const n = done(M, SEC.M15, now); if (n < 16) return 0; let s = 0; for (let k = n - 14; k < n; k++) { const x = M[k], p = M[k - 1]; s += Math.max(x.h - x.l, Math.abs(x.h - p.c), Math.abs(x.l - p.c)); } return s / 14; }
 /* M5 koʻrsatkichlari (bir marta hisoblanadi) */
 function prep(B) { const n = B.length, c = new Array(n); for (let i = 0; i < n; i++) c[i] = B[i].c; return { B, n, e9: emaArr(c, 9), e20: emaArr(c, 20), e50: emaArr(c, 50), rsi: rsiArr(c, 14) }; }
 /* i-sham yopilganda trigger bormi: {d: ±1, k: 'pb'} yoki null. Oldingi sham EMA20 ga tegdi, bu sham trend tomonga EMA9 dan nariga yopildi. */
 function trig(P, i) {
  if (i < 60) return null; const B = P.B, x = B[i], p = B[i - 1];
  if (P.e9[i] > P.e20[i] && P.e20[i] > P.e50[i] && p.l <= P.e20[i - 1] && x.c > P.e9[i] && x.c > x.o) return { d: 1, k: 'pb' };
  if (P.e9[i] < P.e20[i] && P.e20[i] < P.e50[i] && p.h >= P.e20[i - 1] && x.c < P.e9[i] && x.c < x.o) return { d: -1, k: 'pb' };
  return null;
 }
 /* Qulf: kirish e, nishon t3 → {t1 — narx shu yerga yetsa, lk — SL shu yerga suriladi}. Nishon qulfdan yaqin boʻlsa yoki p rejada — qulf yoʻq (t1 = nishon). */
 function lockOf(d, e, t3, sym, sp, pl) {
  const q = PLAN[planOf(pl)], pip = (LIM[sym] || {}).pip || 0, s = sp > 0 ? sp : 0, on = !!q && pip > 0 && q.at * pip + s < Math.abs(t3 - e);
  return { t1: on ? e + d * (q.at * pip + s) : t3, lk: on ? e + d * (q.lk * pip + s) : null };
 }
 /* Darajalar: d — ±1, e — kirish (oʻrta narx), atr — ATR(M15), sp — spred, pl — reja. t1 — qulflash narxi (+at pips), lk — SL suriladigan narx (+lk pips), t3 — nishon (4R).
    Spred t1 va lk ga qoʻshiladi: «+10 pips» — savdogar qoʻliga tegadigan sof foyda. p rejada t1 = t3 (qulf yoʻq). */
 function levels(d, e, atr, sym, sp, pl) {
  const L = LIM[sym] || null; let R = K.sl * atr; if (L) R = Math.min(L.slMax * L.pip, Math.max(L.slMin * L.pip, R));
  if (!(R > 0)) return null;
  const t3 = e + d * Math.min(K.tp * R, L ? L.tpMax * L.pip : Infinity), q = lockOf(d, e, t3, sym, sp, pl);
  return { sl: e - d * R, t1: q.t1, t2: null, t3, lk: q.lk, R, cost: sp > 0 ? sp / R : 0, pl: planOf(pl) };
 }
 /* mkRec uchun reja maydonlari: qulf narxi, reja nomi, 1R da SL→kirish oʻchirilgan (sinovda ham shunday) */
 const recO = v => ({ om: K.om, be: 0, pl: v.pl, lk: v.lk });
 const modelOf = g => 'D1/H4/H1 ' + (g.d > 0 ? '▲' : '▼') + ' + M5 EMA20 pullback';
 /* Jonli holat. B: {M5, M15, H1, H4, D1 — sham massivlari}, o: {now (s), sym, fmt, hm (vaqt matni), spread (narx birligida), off (yangi savdo ochilmaydi — sabab matni), pl (chiqish rejasi)}.
    zone — kirish zonasi OLDINDAN: M5 EMA20–EMA50 oraligʻi {lo, hi, ok (EMA lar tartibda), dist (narx zonaga necha birlik yetmadi), in, past, trg (tasdiq narxi — EMA9)}.
    state: go — hozirgina tasdiqlangan signal (≤10 daqiqa, narx 0.3R dan uzoqlashmagan), late — signal bor edi, narx ketib qoldi, wait — 3/3 mos, M5 tasdiq kutilmoqda,
    none — taymfreymlar kelishmagan, off — bozor/hafta sababli yangi savdo yoʻq, nodata — maʼlumot yetarli emas. */
 const AR = v => (v > 0 ? '▲' : v < 0 ? '▼' : '–');
 function build(B, o) {
  o = o || {}; const now = o.now, f = o.fmt || (v => String(+(+v).toFixed(5))), hm = o.hm || (() => ''), sp = o.spread > 0 ? +o.spread : 0, sym = o.sym || null, pl = planOf(o.pl), M = B.M5 || [];
  const n = done(M, SEC.M5, now), td = { d1: dirOf(B.D1, SEC.D1, now), h4: dirOf(B.H4, SEC.H4, now), h1: dirOf(B.H1, SEC.H1, now) }, atr = atr15(B.M15, now);
  const out = { eng: 'trend', sym, dir: 'none', state: 'nodata', d: 0, td, atr, price: M.length ? M[M.length - 1].c : null, checks: {}, wait: '', model: '', trigger: '', inval: '' };
  if (n < 120 || !(atr > 0) || !td.d1 || !td.h4 || !td.h1) { out.wait = 'Maʼlumot yetarli emas: D1, H4, H1 va M5 shamlari yuklanmoqda.'; return out; }
  const sum = td.d1 + td.h4 + td.h1, d = sum === 3 ? 1 : sum === -3 ? -1 : 0, P = prep(M.slice(Math.max(0, n - 500), n)), i = P.n - 1; out.d = d;
  const lv0 = levels(d || 1, P.B[i].c, atr, sym, sp, pl), pip = (LIM[sym] || {}).pip || 0; out.pl = pl; out.R = lv0 ? lv0.R : null; out.cost = lv0 ? lv0.cost : 0; out.e20 = P.e20[i]; out.rsi = P.rsi[i];
  if (o.off) { out.state = 'off'; out.wait = o.off; return out; }
  if (out.cost > K.cost) { out.state = 'off'; out.wait = `Spred SL ning ${Math.round(out.cost * 100)}% ini yeydi — bunday tinch bozorda savdo ochilmaydi.`; return out; }
  if (!d) { out.state = 'none'; out.wait = `Yoʻnalish kelishmagan: D1 ${AR(td.d1)} · H4 ${AR(td.h4)} · H1 ${AR(td.h1)}. Uchalasi bir tomonga qaraganda signal qidiriladi.`; return out; }
  const up = d > 0, name = up ? 'BUY' : 'SELL', a9 = P.e9[i], a20 = P.e20[i], a50 = P.e50[i], px0 = out.price;
  const z = out.zone = { lo: Math.min(a20, a50), hi: Math.max(a20, a50), ok: up ? a9 > a20 && a20 > a50 : a9 < a20 && a20 < a50, dist: (px0 - a20) * d, in: px0 >= Math.min(a20, a50) && px0 <= Math.max(a20, a50), past: (px0 - a50) * d < 0, trg: a9 };
  /* oxirgi 30 daqiqadagi signal: yangi boʻlsa — kirish, aks holda «kech» */
  let sig = null; for (let j = i; j >= Math.max(60, i - 5); j--) { const t = P.B[j].t + SEC.M5; if (now - t > K.cool * 60) break; const g = trig(P, j); if (g && g.d === d && dirOf(B.H1, SEC.H1, t) === d && dirOf(B.H4, SEC.H4, t) === d) { sig = { j, t, k: g.k, d }; break; } }
  if (sig) {
   const e0 = P.B[sig.j].c, px = out.price, a0 = atr15(B.M15, sig.t) || atr, L0 = levels(d, e0, a0, sym, sp, pl), run = (px - e0) * d / L0.R, age = now - sig.t;
   const e = age <= 120 ? e0 : px, v = levels(d, e, a0, sym, sp, pl);
   Object.assign(out, { sig: sig.t, k: sig.k, run });
   if (age <= K.fresh && Math.abs(run) <= .3) {
    Object.assign(out, { dir: up ? 'buy' : 'sell', state: 'go', st: sig.t, e, sl: v.sl, t1: v.t1, t2: v.t2, t3: v.t3, lk: v.lk, R: v.R, cost: v.cost, model: modelOf(sig), ez: [e0 - .15 * L0.R, e0 + .15 * L0.R],
     trigger: 'M5 shami tasdiqladi — hozirgi narxda (bozor) kiring.', inval: `${f(v.sl)} (SL) ga tegsa yoki ${K.om / 60} soat ichida natija boʻlmasa — yoping.` });
   } else { out.state = 'late'; out.wait = `${name} signali ${hm(sig.t)} da chiqqan edi, hozir kirish uchun kech — narxni quvmang. Keyingi M5 tasdiq kutilmoqda.`; }
  }
  if (out.state === 'nodata') {
   out.state = 'wait'; const trg = `M5 shami ${f(z.trg)} dan ${up ? 'yuqorida' : 'pastda'} yopilsa — kirish.`;
   out.wait = !z.ok ? `${name} tomon (3/3), lekin zona hali yoʻq: M5 da trend tiklanishini kuting.`
    : z.past ? `Narx ${name} zonasidan oʻtib ketdi. Shoshilmang: ${trg}`
    : z.in ? `Narx ${name} zonasida. Hali kirmang: ${trg}`
    : `${name} zonasi: ${f(z.lo)}–${f(z.hi)}. Narx zonaga qaytishini kuting${pip ? ` (yana ${Math.max(1, Math.round(z.dist / pip))} pips)` : ''}.`;
  }
  return out;
 }
 /* Shartlar roʻyxati va ball (30 asosiy + quyidagilar = 90). Ball — shartlar toʻliqligi, EHTIMOL EMAS. */
 const W = [['d1', 'D1 trendi shu tomonda (EMA20/50)', 10], ['h4', 'H4 trendi shu tomonda (EMA20/50)', 10], ['h1', 'H1 trendi shu tomonda (EMA20/50)', 15], ['trg', 'M5 tasdiq: zonadan (EMA20) qaytib yopildi', 20], ['cost', 'Spred SL ning 8% idan kam', 5], ['kz', 'Kill zone vaqti', 0]];
 const ck = (ok, note) => ({ ok: !!ok, note: note || '' }), nm = v => (v > 0 ? 'yuqoriga' : v < 0 ? 'pastga' : 'aniq emas');
 /* Signal yoʻq paytda roʻyxat: qaysi shart tayyor, qaysi biri kutilmoqda (ball berilmaydi) */
 function preview(A, o) {
  o = o || {}; const s = A.d || 0, td = A.td || {}, t = (k, n) => (s ? ck(td[k] === s, n + ': ' + nm(td[k])) : { ok: false, na: true, note: n + ': ' + nm(td[k]) });
  return { sc: null, c: { d1: t('d1', 'D1'), h4: t('h4', 'H4'), h1: t('h1', 'H1'), trg: { ok: false, na: true, note: s ? 'M5 tasdiq kutilmoqda' : '' }, cost: A.cost > 0 ? ck(A.cost <= K.cost, `Spred SL ning ${(A.cost * 100).toFixed(1)}% i`) : { ok: false, na: true, note: '' }, kz: ck(o.kz && o.kz.kz, o.kz ? o.kz.label : '') } };
 }
 function score(A, o) {
  o = o || {}; const s = A.dir === 'buy' ? 1 : A.dir === 'sell' ? -1 : 0, td = A.td || {}; if (!s) return null;
  const c = { d1: ck(td.d1 === s, 'D1: ' + nm(td.d1)), h4: ck(td.h4 === s, 'H4: ' + nm(td.h4)), h1: ck(td.h1 === s, 'H1: ' + nm(td.h1)), trg: ck(true, A.model || ''), cost: ck((A.cost || 0) <= K.cost, A.cost > 0 ? `Spred SL ning ${(A.cost * 100).toFixed(1)}% i` : ''), kz: ck(o.kz && o.kz.kz, o.kz ? o.kz.label : '') };
  let sc = 30 + W.reduce((a, [k, , w]) => a + (c[k].ok ? w : 0), 0); if (o.gate) sc = Math.min(sc, 50);
  return { sc, c, gate: o.gate || null, v: 3 };
 }
 /* KUCHLI signal shartlari (sayt roʻyxati). A — signal yoki kutilayotgan daraja: {L, fresh, age, brk — narx kesib oʻtdi, cost, news, closed} */
 const WL = [['lv', 'Yaxlit $100 daraja', 25], ['age', '24 soatdan beri tegilmagan', 20], ['brk', 'Narx darajani kesib oʻtdi', 10], ['cost', 'Spred SL ning 12% idan kam', 5], ['kz', 'Kill zone vaqti', 0]];
 function lvScore(A, o) {
  o = o || {}; const h = A.age > 0 ? Math.floor(A.age / 3600) : 0, tx = h >= 48 ? `${Math.floor(h / 24)} kundan beri tegilmagan` : `${h} soatdan beri tegilmagan`;
  const c = { lv: ck(true, `${A.s > 0 ? 'BUY' : 'SELL'}: ${o.fmt ? o.fmt(A.L) : A.L}`), age: ck(A.fresh !== false, A.age > 0 ? tx : ''), brk: A.brk ? ck(true, 'Signal berildi') : { ok: false, na: true, note: 'Narx darajaga yetishi kutilmoqda' }, cost: A.cost > 0 ? ck(A.cost <= LVL.cost, `Spred SL ning ${(A.cost * 100).toFixed(1)}% i`) : { ok: false, na: true, note: '' }, kz: ck(o.kz && o.kz.kz, o.kz ? o.kz.label : '') };
  return { sc: K.score, c, gate: null, v: 3 };
 }
 /* Har vaqt uchun tendensiya (backtest): tugagan sham vaqti → ±1/0. t gacha yopilgan oxirgi shamniki qaytadi */
 function dirSeries(B, sec) { const c = B.map(x => x.c), a = emaArr(c, 20), b = emaArr(c, 50), n = B.length; return t => { let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (B[m].t + sec <= t) lo = m + 1; else hi = m; } return lo >= 61 ? Math.sign(a[lo - 1] - b[lo - 1]) : 0; }; }
 function atrSeries(M) { const n = M.length, s = new Float64Array(n + 1); for (let i = 0; i < n; i++) s[i + 1] = s[i] + (i ? Math.max(M[i].h - M[i].l, Math.abs(M[i].h - M[i - 1].c), Math.abs(M[i].l - M[i - 1].c)) : 0); return t => { let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (M[m].t + SEC.M15 <= t) lo = m + 1; else hi = m; } return lo >= 16 ? (s[lo] - s[lo - 14]) / 14 : 0; }; }

 G.TREND = { K, LIM, SEC, PLAN, DEF, LVL, WL, lvScore, touchOf, levelOf, rounds, before, hit, planOf, recO, lockOf, emaArr, rsiArr, done, dirOf, atr15, prep, trig, levels, modelOf, build, W, score, preview, dirSeries, atrSeries };
})(typeof window !== 'undefined' ? window : globalThis);
