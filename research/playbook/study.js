'use strict';
// Gold playbook tadqiqoti (v50). Ishga tushirish: DATA=/yoʻl/gold6 node research/playbook/study.js [chiqish.json]   (≈ 1–3 daqiqa)
// Foydalanuvchi gʻoyalari (ustoz qoidalari) oldindan belgilangan parametrlar bilan, 6.9 yillik oltin M15 da, spreddan keyin sinaladi:
//  U  — D1/H4/H1 hamfikrligi (BOS asosida tendensiya) har qanday kirishning oldindan filtri sifatida
//  L  — malay SNR: H4/H1 yopilish chiziqlarining choʻqqi (A) / vodiy (V) darajalari; tegilmagan (fresh) daraja → rad etish; yopilish orqali oʻtish → flip → retest; oʻtishdan keyin davom
//       nazorat: tasodifiy chiziqlar (xuddi shu mashina, xuddi shu kirish va SL/TP qoidasi)
//  E  — engulfing + Fibo 0.5 limit → 1.272 / 1.618 uzaytma (M15, H1); nazorat: moslashtirilgan tasodifiy vaqt
//  K  — «3 sabab»: umumiy trigger (engulfing / pin-bar) + 5 mustaqil sabab (HTF hamfikr, daraja, OTE, likvidlik supurish, kill zone) soni boʻyicha natija
const fs = require('fs'), Q = require('./lib.js');
const LIMIT = +(process.env.LIMIT || 0), OUT = process.argv[2] || (Q.DATA + 'out/playbook.json');
const D = Q.load(LIMIT), { n, T, O, H: HI, L: LW, C, A, Y } = D, TR = Q.trends(D), sim = Q.mkSim(D, Q.COST);
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rnd = mulberry32(20261221);
const MULT = [1, 1.5, 2], PRIM = 1;                    // asosiy geometriya: TP = 1.5R
const alc = (j, dir) => (TR.b1[j] === dir) + (TR.b4[j] === dir) + (TR.bd[j] === dir);
const ale = (j, dir) => (TR.e1[j] === dir) + (TR.e4[j] === dir) + (TR.ed[j] === dir);
const inKZ = j => { const m = D.tm[j]; return (m >= 540 && m < 720) || (m >= 840 && m < 1020) ? 1 : 0; };
const rowOf = (r, j) => ({ R: r.R, hit: r.hit, d: D.dk[j], y: Y[j] });
const t0 = Date.now(), log = (...a) => console.log(...a);

// ---------- pivotlar (M15, k=3, kechikish bilan) ----------
const PHv = new Float64Array(n).fill(NaN), PHi = new Int32Array(n).fill(-1), PLv = new Float64Array(n).fill(NaN), PLi = new Int32Array(n).fill(-1);
{ let ch = NaN, chi = -1, cl = NaN, cli = -1;
  for (let j = 0; j < n; j++) {
    const p = j - 3;
    if (p >= 3) { let isH = true, isL = true; for (let q = 1; q <= 3; q++) { if (!(HI[p] > HI[p - q]) || !(HI[p] >= HI[p + q])) isH = false; if (!(LW[p] < LW[p - q]) || !(LW[p] <= LW[p + q])) isL = false; }
      if (isH) { ch = HI[p]; chi = p; } if (isL) { cl = LW[p]; cli = p; } }
    PHv[j] = ch; PHi[j] = chi; PLv[j] = cl; PLi[j] = cli;
  } }

// ---------- nazorat uchun soat/yil chelaklari ----------
const bucket = new Map();
for (let j = 300; j < n - 200; j++) { const k = Y[j] * 24 + Math.floor(D.tm[j] / 60); let a = bucket.get(k); if (!a) bucket.set(k, a = []); a.push(j); }
const NPL = 8;
function placebo(j, dir, rk, m, maxB) {      // j — hodisa shami; geometriya ATR ga nisbatan; tasodifiy vaqtda bozor kirishi
  const a = bucket.get(Y[j] * 24 + Math.floor(D.tm[j] / 60)); if (!a || a.length < 20) return null;
  let s = 0, h = 0, c = 0;
  for (let q = 0; q < NPL; q++) {
    const jp = a[Math.floor(rnd() * a.length)]; if (jp + 1 >= n) continue;
    const e = O[jp + 1], risk = rk * A[jp]; if (!(risk > 0)) continue;
    const r = sim(jp + 1, dir, e, e - dir * risk, e + dir * m * risk, maxB, false); if (!r) continue; s += r.R; h += r.hit; c++;
  }
  return c ? { R: s / c, hit: h / c } : null;
}

// ---------- U: hamfikrlik filtri (har 4-sham, ikkala yoʻnalish) ----------
const U = [];
for (let j = 300; j < n - 60; j += 4) {
  const a = A[j]; if (!(a > 0)) continue;
  for (const dir of [1, -1]) {
    const e = O[j + 1], risk = 1.5 * a, r = sim(j + 1, dir, e, e - dir * risk, e + dir * 1.5 * risk, 48, false); if (!r) continue;
    U.push({ j, dir, al: alc(j, dir), ae: ale(j, dir), ...rowOf(r, j) });
  }
}
log('U tayyor', U.length, Math.round((Date.now() - t0) / 1000) + 's');

// ---------- L: daraja mashinasi ----------
function buildLevels(agg, tf, ttl) {
  const out = [];
  for (let k = 1; k < agg.n - 1; k++) {
    const c0 = agg.c[k - 1], c1 = agg.c[k], c2 = agg.c[k + 1]; let origin = null;
    if (c1 > c0 && c1 > c2) origin = 'A'; else if (c1 < c0 && c1 < c2) origin = 'V'; if (!origin) continue;
    const born = agg.i1[k + 1] + 1; if (born >= n - 50) continue;
    out.push({ L: c1, born, origin, tf, ttl });
  }
  return out;
}
const lv = [...buildLevels(TR.a4, 'H4', 1920), ...buildLevels(TR.a1, 'H1', 480)];
const NULLP = 0.06; let nNull = 0;
for (let j = 300; j < n - 150; j++) if (rnd() < NULLP) for (const sg of [1, -1]) { lv.push({ L: C[j - 1] + sg * (0.5 + 2.5 * rnd()) * A[j - 1], born: j, origin: 'N', tf: 'N', ttl: 480 }); nNull++; }
lv.sort((a, b) => a.born - b.born);
const EV = [], nearSup = new Uint8Array(n), nearRes = new Uint8Array(n);
function pushEv(src, kind, dir, j, e, sl, extra) {
  const a = A[j], risk = (e - sl) * dir; if (!(risk > 0) || !(a > 0)) return;
  const rs = MULT.map(m => sim(j + 1, dir, e, sl, e + dir * m * risk, 48, false)); if (rs.some(x => !x)) return;
  EV.push({ src, kind, dir, j, y: Y[j], d: D.dk[j], al: alc(j, dir), ae: ale(j, dir), kz: inKZ(j), rk: risk / a, r: rs, ...extra });
}
function rej(l, j) {          // tegish shami yopilganda daraja tomonida: keyingi ochilishda bozor kirishi
  if (j + 1 >= n) return; const a = A[j], dir = l.side, e = O[j + 1];
  let sl = dir > 0 ? Math.min(LW[j], l.L) - 0.1 * a : Math.max(HI[j], l.L) + 0.1 * a;
  if ((e - sl) * dir <= 0) return; if ((e - sl) * dir < 0.5 * a) sl = e - dir * 0.5 * a;
  const kind = l.flip ? 'flip' : l.fresh ? 'fresh' : 'unfresh';
  pushEv(l.tf, kind, dir, j, e, sl, { age: j - l.born, fa: l.flip ? j - l.flipAt : -1 });
}
function brk(l, j) {          // yopilish daraja orqali oʻtdi: oʻtish yoʻnalishida davom (SL — daraja ortida 1 ATR)
  if (j + 1 >= n) return; const a = A[j], dir = -l.side, e = O[j + 1], sl = l.L - dir * 1.0 * a;
  pushEv(l.tf, 'brk', dir, j, e, sl, { age: j - l.born });
}
{ let ptr = 0, active = [];
  for (let j = 0; j < n; j++) {
    while (ptr < lv.length && lv[ptr].born <= j) { const l = lv[ptr++]; l.side = C[Math.max(0, l.born - 1)] < l.L ? -1 : 1; l.fresh = true; l.flip = false; l.flipAt = -1; l.nb = 0; l.nt = 0; l.exp = l.born + l.ttl; active.push(l); }
    let w = 0; const a = A[j];
    for (let q = 0; q < active.length; q++) {
      const l = active[q]; if (j > l.exp) continue; active[w++] = l;
      const touched = l.side < 0 ? HI[j] >= l.L : LW[j] <= l.L;
      if (touched && j >= 300) {
        const beyond = l.side < 0 ? C[j] > l.L : C[j] < l.L;
        if (beyond) { if (l.nb === 0) brk(l, j); l.nb++; if (l.nb >= 2) l.exp = -1; else { l.side = -l.side; l.flip = true; l.flipAt = j; l.fresh = true; l.nt = 0; l.exp = Math.max(l.exp, j + 480); } }
        else { rej(l, j); l.fresh = false; l.flip = false; l.nt++; if (l.nt >= 3) l.exp = -1; }
      }
      if (l.tf !== 'N' && a > 0) { if (l.side > 0 && Math.abs(l.L - LW[j]) <= 0.5 * a) nearSup[j] = 1; if (l.side < 0 && Math.abs(l.L - HI[j]) <= 0.5 * a) nearRes[j] = 1; }
    }
    active.length = w;
  } }
log('L tayyor: daraja', lv.length, 'null', nNull, 'hodisa', EV.length, Math.round((Date.now() - t0) / 1000) + 's');

// ---------- E: engulfing + Fibo 0.5 → uzaytma ----------
function atrArr(h, l, c) { const m = h.length, a = new Float64Array(m); let s = 0; const tr = new Float64Array(m); for (let i = 0; i < m; i++) { const p = i ? c[i - 1] : c[0]; tr[i] = Math.max(h[i] - l[i], Math.abs(h[i] - p), Math.abs(l[i] - p)); s += tr[i]; if (i >= 14) s -= tr[i - 14]; a[i] = i >= 13 ? s / 14 : NaN; } return a; }
const ENG = [], ENGN = { M15: { cand: 0, fill: 0 }, H1: { cand: 0, fill: 0 } };
function engulf(tfName) {
  const isM = tfName === 'M15', ag = isM ? null : TR.a1;
  const o = isM ? D.O : ag.o, h = isM ? D.H : ag.h, l = isM ? D.L : ag.l, c = isM ? D.C : ag.c, m = isM ? n : ag.n;
  const at = isM ? A : atrArr(h, l, c), mult = isM ? 1 : 4, fillB = 8 * mult, maxB = 48 * mult;
  for (let i = 15; i < m - 1; i++) {
    const rg = h[i] - l[i], a = at[i]; if (!(a > 0) || rg < 1.0 * a) continue;
    let dir = 0;
    if (c[i] > o[i] && c[i - 1] < o[i - 1] && o[i] <= c[i - 1] && c[i] >= o[i - 1]) dir = 1;
    else if (c[i] < o[i] && c[i - 1] > o[i - 1] && o[i] >= c[i - 1] && c[i] <= o[i - 1]) dir = -1; if (!dir) continue;
    const iEnd = isM ? i : ag.i1[i]; if (iEnd < 300 || iEnd + fillB + 2 >= n) continue;
    ENGN[tfName].cand++;
    const P = dir > 0 ? l[i] + 0.5 * rg : h[i] - 0.5 * rg, sl = dir > 0 ? l[i] - 0.1 * a : h[i] + 0.1 * a;
    let jf = -1, fp = 0;
    for (let j = iEnd + 1; j <= iEnd + fillB; j++) { if (dir > 0 ? LW[j] <= P : HI[j] >= P) { jf = j; fp = dir > 0 ? Math.min(P, O[j]) : Math.max(P, O[j]); break; } if (dir > 0 ? LW[j] <= sl : HI[j] >= sl) break; }
    if (jf < 0 || (fp - sl) * dir <= 0) continue; ENGN[tfName].fill++;
    const risk = (fp - sl) * dir, tps = [0.272, 0.618].map(x => dir > 0 ? h[i] + x * rg : l[i] - x * rg);
    const rs = tps.map(tp => sim(jf, dir, fp, sl, tp, maxB, true)); if (rs.some(x => !x)) continue;
    const rr = tps.map(tp => (tp - fp) * dir / risk);
    ENG.push({ tf: tfName, dir, j: jf, y: Y[jf], d: D.dk[jf], al: alc(iEnd, dir), ae: ale(iEnd, dir), kz: inKZ(iEnd), rr, rk: risk / A[jf], r: rs, maxB });
  }
}
engulf('M15'); engulf('H1');
log('E tayyor', ENG.length, JSON.stringify(ENGN), Math.round((Date.now() - t0) / 1000) + 's');

// ---------- K: «3 sabab» ----------
const KT = [];
for (let i = 300; i < n - 40; i++) {
  const a = A[i]; if (!(a > 0)) continue; const rg = HI[i] - LW[i]; if (rg < 1.0 * a) continue;
  const body = Math.abs(C[i] - O[i]), up = HI[i] - Math.max(O[i], C[i]), dn = Math.min(O[i], C[i]) - LW[i]; let dir = 0, kind = '';
  if (C[i] > O[i] && C[i - 1] < O[i - 1] && O[i] <= C[i - 1] && C[i] >= O[i - 1]) { dir = 1; kind = 'eng'; }
  else if (C[i] < O[i] && C[i - 1] > O[i - 1] && O[i] >= C[i - 1] && C[i] <= O[i - 1]) { dir = -1; kind = 'eng'; }
  else if (dn >= 0.6 * rg && body <= 0.3 * rg && C[i] >= LW[i] + 0.6 * rg) { dir = 1; kind = 'pin'; }
  else if (up >= 0.6 * rg && body <= 0.3 * rg && C[i] <= HI[i] - 0.6 * rg) { dir = -1; kind = 'pin'; }
  if (!dir) continue;
  const e = O[i + 1]; let sl = dir > 0 ? LW[i] - 0.1 * a : HI[i] + 0.1 * a; if ((e - sl) * dir <= 0) continue; if ((e - sl) * dir < 0.75 * a) sl = e - dir * 0.75 * a;
  const risk = (e - sl) * dir, r = sim(i + 1, dir, e, sl, e + dir * 1.5 * risk, 24, false); if (!r) continue;
  // sabablar
  const f = { htf: alc(i, dir) === 3 ? 1 : 0, hte: ale(i, dir) === 3 ? 1 : 0, lvl: (dir > 0 ? nearSup[i] : nearRes[i]) ? 1 : 0, kz: inKZ(i), ote: 0, swp: 0 };
  const ph = PHv[i], pl = PLv[i];
  if (dir > 0 && PHi[i] > PLi[i] && PLi[i] >= 0) { const sz = ph - pl; if (sz >= 2 * a) { const hi = ph - 0.5 * sz, lo = ph - 0.786 * sz; if (C[i] <= hi + 0.1 * a && C[i] >= lo - 0.1 * a) f.ote = 1; } }
  if (dir < 0 && PLi[i] > PHi[i] && PHi[i] >= 0) { const sz = ph - pl; if (sz >= 2 * a) { const lo = pl + 0.5 * sz, hi = pl + 0.786 * sz; if (C[i] >= lo - 0.1 * a && C[i] <= hi + 0.1 * a) f.ote = 1; } }
  if (i - 6 >= 0) {
    if (dir > 0 && PLi[i - 6] >= 0 && i - 6 - PLi[i - 6] <= 96) { let mn = Infinity; for (let q = i - 5; q <= i; q++) mn = Math.min(mn, LW[q]); if (mn < PLv[i - 6] && C[i] > PLv[i - 6]) f.swp = 1; }
    if (dir < 0 && PHi[i - 6] >= 0 && i - 6 - PHi[i - 6] <= 96) { let mx = -Infinity; for (let q = i - 5; q <= i; q++) mx = Math.max(mx, HI[q]); if (mx > PHv[i - 6] && C[i] < PHv[i - 6]) f.swp = 1; }
  }
  const cnt = f.htf + f.lvl + f.kz + f.ote + f.swp, cnt2 = f.hte + f.lvl + f.kz + f.ote + f.swp;
  KT.push({ j: i, dir, kind, f, cnt, cnt2, rk: risk / a, ...rowOf(r, i) });
}
log('K tayyor', KT.length, Math.round((Date.now() - t0) / 1000) + 's');

// ---------- hisob-kitob va jadvallar ----------
const S = Q.summarize, pct = Q.pct, f2 = Q.f2;
const line = (label, s) => s ? `${label.padEnd(30)} n=${String(s.n).padStart(6)}  urish ${pct(s.hr)} [${Q.wilson(s.hr, s.n).map(pct).join('–')}]  R ${f2(s.m)} (t ${s.t.toFixed(2)})` : label + ' —';
const rowsOf = (list, mi) => list.filter(x => x.r[mi]).map(x => ({ R: x.r[mi].R, hit: x.r[mi].hit, d: x.d, y: x.y }));
function yearsPos(ra, rb) { const ys = [...new Set(ra.map(x => x.y))].sort(); let pos = 0, tot = 0; for (const y of ys) { const a = ra.filter(x => x.y === y), b = rb.filter(x => x.y === y); if (a.length < 10 || b.length < 10) continue; tot++; if (S(a).m > S(b).m) pos++; } return pos + '/' + tot; }
const RES = { n, bars: n, cost: Q.COST, U: {}, L: {}, E: {}, K: {}, counts: { nullLines: nNull, levels: lv.length - nNull, events: EV.length } };

log('\n=== U: D1/H4/H1 hamfikrligi (tendensiya BOS asosida), har kirish SL=1.5 ATR, TP=1.5R, 48 sham ===');
for (const dir of [1, -1]) for (const al of [0, 1, 2, 3]) { const rows = U.filter(x => x.dir === dir && x.al === al); const s = S(rows); log(line((dir > 0 ? 'BUY ' : 'SELL') + ' hamfikr ' + al + '/3', s)); RES.U[(dir > 0 ? 'B' : 'S') + al] = s; }
{ const all = S(U), al3 = S(U.filter(x => x.al === 3)), al0 = S(U.filter(x => x.al === 0)); log(line('hamma', all)); log(line('hamfikr 3/3 (BUY+SELL)', al3)); log(line('hamfikr 0/3 (qarshi)', al0)); const d = Q.diffStat(al3, S(U.filter(x => x.al < 3))); log('3/3 − (<3):', f2(d.m), 't', d.t.toFixed(2)); RES.U.diff33 = d;
  const e3 = S(U.filter(x => x.ae === 3)), e0 = S(U.filter(x => x.ae === 0)); log(line('EMA hamfikr 3/3', e3)); log(line('EMA hamfikr 0/3', e0));
  log('yillar (3/3 hamfikr > boshqalar, R):', yearsPos(U.filter(x => x.al === 3), U.filter(x => x.al < 3))); }
for (const y of [2020, 2021, 2022, 2023, 2024, 2025, 2026]) { const a = S(U.filter(x => x.y === y && x.al === 3)), b = S(U.filter(x => x.y === y && x.al < 3)); if (a && b) log('  ' + y, '3/3 n', a.n, f2(a.m), '| <3 n', b.n, f2(b.m)); }

log('\n=== L: malay SNR darajalari (kirish: tegish shami yopilgach keyingi ochilishda; SL=0.1 ATR ortida; TP=1.5R) — nazorat: tasodifiy chiziqlar ===');
const GROUPS = [['H4', 'fresh'], ['H4', 'unfresh'], ['H4', 'flip'], ['H4', 'brk'], ['H1', 'fresh'], ['H1', 'unfresh'], ['H1', 'flip'], ['H1', 'brk'], ['N', 'fresh'], ['N', 'unfresh'], ['N', 'flip'], ['N', 'brk']];
for (const [src, kind] of GROUPS) {
  const L = EV.filter(x => x.src === src && x.kind === kind); const nullL = EV.filter(x => x.src === 'N' && x.kind === kind);
  const res = {}; let txt = '';
  MULT.forEach((m, mi) => { const a = rowsOf(L, mi), b = rowsOf(nullL, mi), sa = S(a), sb = S(b); const d = src === 'N' ? null : Q.diffStat(sa, sb); res['m' + m] = { a: sa, null: sb, d, yrs: src === 'N' ? null : yearsPos(a, b) }; if (mi === PRIM) txt = line(src + ' ' + kind + ' (TP1.5R)', sa) + (d ? `  | nazoratdan farq ${f2(d.m)} (t ${d.t.toFixed(2)}) yil ${res['m' + m].yrs}` : ''); });
  RES.L[src + '|' + kind] = res; log(txt);
}
log('— H4+H1 fresh/flip: hamfikr (3/3) vs qolgani (TP1.5R) —');
for (const kind of ['fresh', 'flip', 'brk']) { const L = EV.filter(x => x.src !== 'N' && x.kind === kind); const a = S(rowsOf(L.filter(x => x.al === 3), PRIM)), b = S(rowsOf(L.filter(x => x.al < 3), PRIM)); log(line(kind + ' hamfikr 3/3', a)); log(line(kind + ' hamfikr <3', b)); RES.L['al|' + kind] = { a, b, d: Q.diffStat(a, b) }; }
log('— flip (yopilishdan keyingi retest): oʻtgandan ≤24 sham ichida vs keyin —');
for (const src of ['H4', 'H1', 'N']) { const L = EV.filter(x => x.src === src && x.kind === 'flip'); log(line(src + ' flip ≤24', S(rowsOf(L.filter(x => x.fa <= 24), PRIM))), '|', line('>24', S(rowsOf(L.filter(x => x.fa > 24), PRIM)))); }

log('\n=== E: engulfing + Fibo 0.5 limit (SL=1.0 dan 0.1 ATR ortida) — TP: 1.272 / 1.618 uzaytma; nazorat: tasodifiy vaqt ===');
for (const tf of ['M15', 'H1']) {
  const E = ENG.filter(x => x.tf === tf); log(`${tf}: nomzod ${ENGN[tf].cand}, limit toʻldi ${ENGN[tf].fill} (${pct(ENGN[tf].fill / Math.max(1, ENGN[tf].cand))})`);
  ['1.272', '1.618'].forEach((nm, mi) => {
    const real = rowsOf(E, mi), s = S(real); const rrAvg = E.reduce((a, x) => a + x.rr[mi], 0) / E.length;
    const plc = E.map(x => placebo(x.j, x.dir, x.rk, x.rr[mi], x.maxB)); const ok = E.map((x, i) => plc[i] ? i : -1).filter(i => i >= 0);
    const pr = Q.pairedRows(ok.map(i => ({ R: E[i].r[mi].R, hit: E[i].r[mi].hit, d: E[i].d, y: E[i].y })), ok.map(i => ({ R: plc[i].R, hit: plc[i].hit }))); const sp = S(pr);
    log(line(`${tf} TP ${nm} (oʻrt. R:R ${rrAvg.toFixed(2)})`, s), `| tasodifiy vaqt R ${f2(s.m - sp.m)} → farq ${f2(sp.m)} (t ${sp.t.toFixed(2)}) yil ${yearsPos(ok.map(i => ({ R: E[i].r[mi].R, y: E[i].y, d: E[i].d })), ok.map(i => ({ R: plc[i].R, y: E[i].y, d: E[i].d })))} zararsiz urish ≈ ${pct(1 / (1 + rrAvg))}`);
    RES.E[tf + '|' + nm] = { s, rr: rrAvg, paired: sp, cand: ENGN[tf].cand, fill: ENGN[tf].fill };
    const a3 = S(rowsOf(E.filter(x => x.al === 3), mi)), a0 = S(rowsOf(E.filter(x => x.al < 3), mi)); log('    hamfikr 3/3:', line('', a3).trim(), '\n    hamfikr <3:', line('', a0).trim()); RES.E[tf + '|' + nm].al3 = a3; RES.E[tf + '|' + nm].alLt3 = a0;
  });
}

log('\n=== K: «3 sabab» — umumiy trigger (engulfing/pin), kirish keyingi ochilishda, TP=1.5R, 24 sham; sabablar: HTF hamfikr, daraja, kill zone, OTE, likvidlik supurish ===');
const kplc = KT.map(x => placebo(x.j, x.dir, x.rk, 1.5, 24));
KT.forEach((x, i) => { x.p = kplc[i]; });
for (let c = 0; c <= 5; c++) { const L = KT.filter(x => x.cnt === c && x.p); if (L.length < 30) continue; const s = S(L), pr = S(Q.pairedRows(L, L.map(x => x.p))); log(line('sabablar soni = ' + c, s), `| tasodifiy vaqtdan farq ${f2(pr.m)} (t ${pr.t.toFixed(2)})`); RES.K['c' + c] = { s, paired: pr }; }
{ const L = KT.filter(x => x.p), s = S(L), pr = S(Q.pairedRows(L, L.map(x => x.p))); log(line('hamma trigger', s), `| farq ${f2(pr.m)} (t ${pr.t.toFixed(2)})`); RES.K.all = { s, paired: pr };
  // sabablar soniga chiziqli bogʻliqlik (klaster-barqaror)
  const xs = L.map(x => x.cnt), xm = xs.reduce((a, b) => a + b, 0) / xs.length, ym = L.reduce((a, x) => a + x.R, 0) / L.length; let sxx = 0, sxy = 0; L.forEach((x, i) => { sxx += (xs[i] - xm) ** 2; sxy += (xs[i] - xm) * (x.R - ym); }); const b = sxy / sxx, cl = new Map(); L.forEach((x, i) => { const e = x.R - ym - b * (xs[i] - xm); cl.set(x.d, (cl.get(x.d) || 0) + (xs[i] - xm) * e); }); let ss = 0; for (const v of cl.values()) ss += v * v; const se = Math.sqrt(ss) / sxx;
  log(`R ≈ a + b·(sabablar soni): b = ${f2(b)} har sababga (t ${(b / se).toFixed(2)})`); RES.K.slope = { b, se, t: b / se };
  const ge3 = S(L.filter(x => x.cnt >= 3)), lt3 = S(L.filter(x => x.cnt < 3)); log(line('≥3 sabab', ge3)); log(line('<3 sabab', lt3)); RES.K.ge3 = ge3; RES.K.lt3 = lt3; RES.K.dge3 = Q.diffStat(ge3, lt3);
  // variant: HTF hamfikrlik EMA(20/50) asosida
  for (let c = 0; c <= 5; c++) { const Lc = KT.filter(x => x.cnt2 === c && x.p); if (Lc.length < 30) continue; const s2 = S(Lc), pr2 = S(Q.pairedRows(Lc, Lc.map(x => x.p))); log(line('[EMA] sabablar soni = ' + c, s2), `| tasodifiy vaqtdan farq ${f2(pr2.m)} (t ${pr2.t.toFixed(2)})`); RES.K['e' + c] = { s: s2, paired: pr2 }; }
  { const xs2 = L.map(x => x.cnt2), xm2 = xs2.reduce((a, b) => a + b, 0) / xs2.length; let sxx2 = 0, sxy2 = 0; L.forEach((x, i) => { sxx2 += (xs2[i] - xm2) ** 2; sxy2 += (xs2[i] - xm2) * (x.R - ym); }); const b2 = sxy2 / sxx2, cl2 = new Map(); L.forEach((x, i) => { const e = x.R - ym - b2 * (xs2[i] - xm2); cl2.set(x.d, (cl2.get(x.d) || 0) + (xs2[i] - xm2) * e); }); let ss2 = 0; for (const v of cl2.values()) ss2 += v * v; const se2 = Math.sqrt(ss2) / sxx2; log(`[EMA] R ≈ a + b·(sabablar soni): b = ${f2(b2)} (t ${(b2 / se2).toFixed(2)})`); RES.K.slopeE = { b: b2, se: se2, t: b2 / se2 };
    const g3 = S(L.filter(x => x.cnt2 >= 3)), l3 = S(L.filter(x => x.cnt2 < 3)); log(line('[EMA] ≥3 sabab', g3)); log(line('[EMA] <3 sabab', l3)); RES.K.ge3E = g3; RES.K.lt3E = l3; RES.K.dge3E = Q.diffStat(g3, l3);
    for (const yy of [2020, 2021, 2022, 2023, 2024, 2025, 2026]) { const a = S(L.filter(x => x.y === yy && x.cnt2 >= 3)), b = S(L.filter(x => x.y === yy && x.cnt2 < 3)); if (a && b) log('   ' + yy, '≥3 n', a.n, f2(a.m), 'urish', pct(a.hr), '| <3 n', b.n, f2(b.m), 'urish', pct(b.hr)); } }
  for (const k of ['htf', 'hte', 'lvl', 'kz', 'ote', 'swp']) { const a = S(L.filter(x => x.f[k] === 1)), b2 = S(L.filter(x => x.f[k] === 0)), d = Q.diffStat(a, b2); log(`  sabab «${k}»: bor n=${a ? a.n : 0} R ${a ? f2(a.m) : '—'} | yoʻq n=${b2.n} R ${f2(b2.m)} | farq ${f2(d.m)} (t ${d.t.toFixed(2)})`); RES.K['f_' + k] = { a, b: b2, d }; } }

fs.mkdirSync(require('path').dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(RES));
log('\nyozildi', OUT, Math.round((Date.now() - t0) / 1000) + 's');
