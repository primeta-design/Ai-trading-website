'use strict';
// Ishga tushirish: DATA=/yoʻl/gold6 node research/levels/events.js   (≈ 10–15 daqiqa, 2 yadroda)
// Daraja reaksiyasi tadqiqoti (oltin, M15 shamlarida, 2020-01 … 2026-12, kelajakka qaramasdan).
// Savol: narx Fibonachchi / SNR / yaxlit narx / kechagi High-Low darajasiga BIRINCHI marta tekkanda nima qiladi:
//   qaytadimi (reverse), oʻtib ketadimi (break), oʻtib ketib qaytib kelib sinaydimi (retest), qancha reaksiya beradi?
// Taqqoslash: tasodifiy darajalar (nol-model). Daraja «maʼlum» boʻlgan paytdan boshlab birinchi tegish hisoblanadi.
const fs = require('fs');
const D = (process.env.DATA || '.') + '/';            // M15.json, H1.json, H4.json: [t,o,h,l,c] (UTC, soniya)
const OD = (process.env.OUT || D + 'out') + '/';     // chiqish (ev.bin ≈90 MB — repoga qoʻshilmaydi)
require('fs').mkdirSync(OD, { recursive: true });
const core = require('../../lib/strat/core.js');
const M = JSON.parse(fs.readFileSync(D + 'M15.json')), B1 = JSON.parse(fs.readFileSync(D + 'H1.json')), B4 = JSON.parse(fs.readFileSync(D + 'H4.json'));
const n = M.length, COST = 0.4;
const T = new Float64Array(n), O = new Float64Array(n), HI = new Float64Array(n), LO = new Float64Array(n), C = new Float64Array(n);
for (let i = 0; i < n; i++) { const b = M[i]; T[i] = b[0]; O[i] = b[1]; HI[i] = Math.max(b[2], b[1], b[4]); LO[i] = Math.min(b[3], b[1], b[4]); C[i] = b[4]; }
const X = core.prep(M.map(b => ({ t: b[0], o: b[1], h: b[2], l: b[3], c: b[4], v: 0 })), { sym: 'XAUUSD', mode: 's' });   // dk/wk/mk/tm: savdo kuni (NY 17:00)
function tfOf(B, sec) {
  const m = B.length, t = new Float64Array(m), o = new Float64Array(m), h = new Float64Array(m), l = new Float64Array(m), c = new Float64Array(m), a = new Float64Array(m);
  let v = 0;
  for (let i = 0; i < m; i++) { const b = B[i]; t[i] = b[0]; o[i] = b[1]; h[i] = Math.max(b[2], b[1], b[4]); l[i] = Math.min(b[3], b[1], b[4]); c[i] = b[4]; const tr = i ? Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1])) : h[i] - l[i]; v = i < 14 ? (v * i + tr) / (i + 1) : (v * 13 + tr) / 14; a[i] = v; }
  return { n: m, t, o, h, l, c, a, sec };
}
const TF = { M15: tfOf(M, 900), H1: tfOf(B1, 3600), H4: tfOf(B4, 14400) };
const PL = { M15: 3, H1: 3, H4: 2 }, MINLEG = { M15: 3, H1: 3, H4: 2.5 }, K = { M15: 48, H1: 96, H4: 288 };
const TTLLEG = { M15: 192, H1: 960, H4: 1920 }, TTLPIV = { M15: 480, H1: 2000, H4: 3200 };
const lb = (t) => { let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (T[m] < t) lo = m + 1; else hi = m; } return lo; };
// deterministik tasodifiy son
let rs = 123456789; const rnd = () => { rs ^= rs << 13; rs >>>= 0; rs ^= rs >>> 17; rs ^= rs << 5; rs >>>= 0; return rs / 4294967296; };

// ---------- natija (touch dan keyin) ----------
const BAR = [0.5, 1, 2];
const PAIRS = [[0.5, 0.5], [1, 1], [2, 2], [0.5, 1], [0.5, 1.5], [0.75, 1.5], [1, 1.5], [1, 2]];   // [SL, TP] ATR da
function walk(j, L, side, A, Kk) {
  if (j + Kk > n - 1) return null;
  let mae = side > 0 ? (L - LO[j]) / A : (HI[j] - L) / A; if (mae < 0) mae = 0;
  let mfe = 0, mfeStop = 0, stopped = mae >= 1;
  const res = [0, 0, 0]; for (let q = 0; q < 3; q++) if (mae >= BAR[q]) res[q] = -1;
  let kb = res[1] === -1 ? j : -1;
  const end = j + Kk;
  for (let k = j + 1; k <= end; k++) {
    const fav = side > 0 ? (HI[k] - L) / A : (L - LO[k]) / A, adv = side > 0 ? (L - LO[k]) / A : (HI[k] - L) / A;
    for (let q = 0; q < 3; q++) if (res[q] === 0) { if (adv >= BAR[q]) { res[q] = -1; if (q === 1) kb = k; } else if (fav >= BAR[q]) res[q] = 1; }
    if (!stopped) { if (adv >= 1) stopped = true; else if (fav > mfeStop) mfeStop = fav; }
    if (fav > mfe) mfe = fav; if (adv > mae) mae = adv;
  }
  const mtm = Math.max(-1, Math.min(1, side * (C[end] - L) / A));
  const pr = PAIRS.map(([sl, tp]) => {
    let mx0 = side > 0 ? (L - LO[j]) / A : (HI[j] - L) / A; if (mx0 >= sl) return -1;
    for (let k = j + 1; k <= end; k++) {
      const fav = side > 0 ? (HI[k] - L) / A : (L - LO[k]) / A, adv = side > 0 ? (L - LO[k]) / A : (HI[k] - L) / A;
      if (adv >= sl) return -1; if (fav >= tp) return tp / sl;
    }
    return Math.max(-1, Math.min(tp / sl, side * (C[end] - L) / (sl * A)));
  });
  const r11 = res[1] === 1 ? 1 : res[1] === -1 ? -1 : mtm;
  // sinf: 1 reverse, 2 break (retestsiz), 3 break+retest+rad (flip ishladi), 4 break+retest+qaytib kirdi (soxta), 5 hal boʻlmadi, 0 hech narsa
  let cls = res[1] === 1 ? 1 : res[1] === 0 ? 0 : 2;
  if (res[1] === -1) {
    let kr = -1; const e2 = Math.min(n - 1, kb + 96);
    for (let k = kb + 1; k <= e2; k++) if (side > 0 ? HI[k] >= L - 0.1 * A : LO[k] <= L + 0.1 * A) { kr = k; break; }
    if (kr >= 0) {
      cls = 5; const e3 = Math.min(n - 1, kr + 96);
      for (let k = kr + 1; k <= e3; k++) {
        const rej = side > 0 ? (L - LO[k]) / A >= 1 : (HI[k] - L) / A >= 1, rec = side > 0 ? (HI[k] - L) / A >= 1 : (L - LO[k]) / A >= 1;
        if (rej && rec) break; if (rej) { cls = 3; break; } if (rec) { cls = 4; break; }
      }
    }
  }
  return { res, mfe, mfeStop, mae, r11, cls, pr };
}
// klassik Fibonachchi savdosi: kirish L (retracement), SL = 0 (swing boshi), TP = 1.0 / 1.272 / 1.618 (gross R)
function walkFib(j, L, dir, p0, p1, Kk) {
  const risk = Math.abs(L - p0); if (!(risk > 0) || j + Kk > n - 1) return null;
  const len = p1 - p0, tps = [p1, p0 + 1.272 * len, p0 + 1.618 * len], out = [0, 0, 0], done = [0, 0, 0];
  const rr = tps.map(t => Math.abs(t - L) / risk);
  const end = j + Kk; let slHit = dir > 0 ? LO[j] <= p0 : HI[j] >= p0, ret1 = -1, ret1b = -1;
  if (slHit) { for (let q = 0; q < 3; q++) { out[q] = -1; done[q] = 1; } }
  for (let k = j + 1; k <= end && done.some(x => !x); k++) {
    const hitSL = dir > 0 ? LO[k] <= p0 : HI[k] >= p0, gap = dir > 0 ? O[k] <= p0 : O[k] >= p0;
    for (let q = 0; q < 3; q++) if (!done[q]) {
      const hitTP = dir > 0 ? HI[k] >= tps[q] : LO[k] <= tps[q];
      if (hitSL) { done[q] = 1; out[q] = gap ? dir * (O[k] - L) / risk : -1; } else if (hitTP) { done[q] = 1; out[q] = rr[q]; }
    }
    if (ret1 < 0 && (dir > 0 ? HI[k] >= p1 : LO[k] <= p1)) ret1 = k - j;
  }
  for (let q = 0; q < 3; q++) if (!done[q]) out[q] = Math.max(-1, Math.min(rr[q], dir * (C[end] - L) / risk));
  return { r: out, rr, risk, ret1: ret1 };
}
function walkRet1(j, L, p1, side, Kk) {   // uzaytma: narx 1 (swing oxiri) ga qaytdimi
  if (j + Kk > n - 1) return null;
  for (let k = j + 1; k <= j + Kk; k++) if (side < 0 ? LO[k] <= p1 : HI[k] >= p1) return k - j;
  return -1;
}

// ---------- hodisalar ombori ----------
const FAM = [], SUB = [], fi = new Map(), si = new Map();
const idOf = (s, L, m) => { let v = m.get(s); if (v == null) { v = L.length; L.push(s); m.set(s, v); } return v; };
const E = { fam: [], sub: [], tf: [], side: [], j: [], day: [], A: [], b05: [], b1: [], b2: [], mfe: [], mfeS: [], mae: [], r11: [], cls: [], cnt: [], lsz: [], dir: [], f1: [], f2: [], f3: [], fr: [], rt96: [], rt480: [], fRisk: [], cf: [], cm: [], tfm: [], fm: [], std: [], tfn: [], p0: [], p1: [], p2: [], p3: [], p4: [], p5: [], p6: [], p7: [] };
function push(lv, j, side, o, fb, rt96, rt480, cf) {
  E.fam.push(idOf(lv.fam, FAM, fi)); E.sub.push(idOf(lv.sub, SUB, si)); E.tf.push(lv.tf); E.side.push(side); E.j.push(j); E.day.push(X.dk[j]); E.A.push(lv.A);
  E.b05.push(o.res[0]); E.b1.push(o.res[1]); E.b2.push(o.res[2]); E.mfe.push(o.mfe); E.mfeS.push(o.mfeStop); E.mae.push(o.mae); E.r11.push(o.r11); E.cls.push(o.cls);
  E.cnt.push(lv.cnt == null ? -1 : lv.cnt); E.lsz.push(lv.lsz || 0); E.dir.push(lv.dir || 0);
  E.f1.push(fb ? fb.r[0] : NaN); E.f2.push(fb ? fb.r[1] : NaN); E.f3.push(fb ? fb.r[2] : NaN); E.fr.push(fb ? fb.rr[0] : NaN); E.fRisk.push(fb ? fb.risk : NaN);
  E.rt96.push(rt96 == null ? NaN : rt96); E.rt480.push(rt480 == null ? NaN : rt480);
  E.cf.push(cf.n); E.cm.push(cf.mask); E.tfm.push(cf.tfm); E.fm.push(lv.fm || 0); E.std.push(lv.std ? 1 : 0); E.tfn.push(lv.tf === 'M15' ? 0 : lv.tf === 'H1' ? 1 : 2);
  for (let q = 0; q < 8; q++) E['p' + q].push(o.pr[q]);
}

// ---------- faol darajalar ----------
let act = [], alive = new Set();   // alive: yaxlit/PD darajalarning faol kalitlari
const legs = []; let legId = 0; const legCnt = { M15: 0, H1: 0, H4: 0 };
const STDRET = new Set([0.236, 0.382, 0.5, 0.618, 0.705, 0.786]), STDEXT = new Set([1.0, 1.272, 1.618, 2.0, 2.618]);
const ZZ = { M15: [], H1: [], H4: [] }, PIV = { M15: [], H1: [], H4: [] };
const RETR = (() => { const s = new Set(); for (let r = 0.2; r <= 0.9001; r += 0.02) s.add(+r.toFixed(2)); for (const r of [0.236, 0.382, 0.5, 0.618, 0.705, 0.786, 0.886]) s.add(r); return [...s].sort((a, b) => a - b); })();
const EXT = [1.0, 1.1, 1.13, 1.2, 1.272, 1.35, 1.414, 1.5, 1.618, 1.8, 2.0, 2.2, 2.4, 2.618, 3.0, 3.618];
function minMax(from, to) { let mn = Infinity, mx = -Infinity; for (let k = from; k < to; k++) { if (LO[k] < mn) mn = LO[k]; if (HI[k] > mx) mx = HI[k]; } return [mn, mx]; }
function add(lv) { lv.dead = 0; act.push(lv); }

function onClose(tfn, m, j) {   // tfn shami m yopildi; j — hozirgi M15 indeksi (tugʻilish shami)
  const tf = TF[tfn], L = PL[tfn], i = m - L; if (i < L) return;
  let isH = true, isL = true;
  for (let k = 1; k <= L; k++) { if (!(tf.h[i] > tf.h[i - k] && tf.h[i] >= tf.h[i + k])) isH = false; if (!(tf.l[i] < tf.l[i - k] && tf.l[i] <= tf.l[i + k])) isL = false; }
  if (isH === isL) return;
  const q = { i, p: isH ? tf.h[i] : tf.l[i], k: isH ? 'H' : 'L', m };
  const A = tf.a[m], scanFrom = tfn === 'M15' ? i + 1 : lb(tf.t[i] + tf.sec), [mn, mx] = minMax(scanFrom, j);
  // --- S/R: pivotning oʻzi daraja (hali tegilmagan boʻlsa) ---
  const pl = PIV[tfn]; let cnt = 0;
  for (let u = pl.length - 1; u >= 0 && u >= pl.length - 400; u--) { const o = pl[u]; if (q.i - o.i >= 6 && Math.abs(o.p - q.p) <= 0.3 * A) cnt++; }
  pl.push(q);
  const touched = isH ? mx >= q.p : mn <= q.p;
  if (!touched) add({ fam: 'swing', sub: (isH ? 'H' : 'L') + Math.min(cnt, 3), tf: tfn, L: q.p, A, j0: j, exp: j + TTLPIV[tfn], cnt: Math.min(cnt, 3), tag: 'sr', std: tfn !== 'M15', fm: 2, tfb: tfn === 'H1' ? 2 : tfn === 'H4' ? 4 : 1, src: 'sw|' + tfn + '|' + q.i });
  // --- zigzag va Fibonachchi oyoq ---
  const Z = ZZ[tfn]; let ext = false;
  if (!Z.length) Z.push(q); else { const last = Z[Z.length - 1]; if (last.k === q.k) { if (q.k === 'H' ? q.p > last.p : q.p < last.p) { Z[Z.length - 1] = q; ext = true; } else return; } else Z.push(q); }
  if (Z.length < 2) return;
  const p1 = Z[Z.length - 1], p0 = Z[Z.length - 2], size = Math.abs(p1.p - p0.p);
  if (size < MINLEG[tfn] * A) return;
  if (ext) for (const g of legs) if (!g.dead && g.tf === tfn && g.p0i === p0.i && g.dir === (p1.p > p0.p ? 1 : -1)) g.dead = 1;
  legCnt[tfn]++; const dir = p1.p > p0.p ? 1 : -1, leg = { id: ++legId, tf: tfn, dir, p0: p0.p, p1: p1.p, p0i: p0.i, dead: 0, exp: j + TTLLEG[tfn] }; legs.push(leg);
  const sf = tfn === 'M15' ? p1.i + 1 : lb(tf.t[p1.i] + tf.sec), [mn2, mx2] = minMax(sf, j);
  const mk = (kind, ratio, pos) => {
    const Lp = p0.p + pos * (p1.p - p0.p);
    const done = dir > 0 ? (kind === 'ret' ? mn2 <= Lp : mx2 >= Lp) : (kind === 'ret' ? mx2 >= Lp : mn2 <= Lp);
    if (done) return;
    add({ fam: kind === 'ret' ? 'fibret' : 'fibext', sub: String(ratio), tf: tfn, L: Lp, A, j0: j, exp: leg.exp, leg, p0: p0.p, p1: p1.p, dir, lsz: size / A, kind, std: kind === 'ret' ? STDRET.has(ratio) : STDEXT.has(ratio), fm: 1, tfb: tfn === 'H1' ? 2 : tfn === 'H4' ? 4 : 1, src: 'leg|' + leg.id });
  };
  for (const r of RETR) mk('ret', r, 1 - r);
  for (const e of EXT) mk('ext', e, e);
}

function touchLoop(j) {
  const cp = C[j - 1], hits = [];
  for (let q = 0; q < act.length; q++) {
    const lv = act[q]; if (lv.dead) continue;
    if (j > lv.exp || (lv.leg && lv.leg.dead)) { lv.dead = 1; if (lv.key) alive.delete(lv.key); continue; }
    const L = lv.L; if (!(LO[j] <= L && L <= HI[j])) continue;
    lv.dead = 1; lv.dj = j; if (lv.key) alive.delete(lv.key); hits.push(lv);
  }
  for (const lv of hits) {
    const L = lv.L, side = cp > L ? 1 : cp < L ? -1 : 0; if (!side) continue;
    if (side > 0 ? O[j] < L : O[j] > L) continue;   // gap bilan oʻtib ketgan — limit buyurtma toʻldirilmaydi
    const Kk = K[lv.tf], o = walk(j, L, side, lv.A, Kk); if (!o) continue;
    let fb = null, rt96 = null, rt480 = null;
    if (lv.kind === 'ret') fb = walkFib(j, L, lv.dir, lv.p0, lv.p1, 480);
    if (lv.kind === 'ret' || lv.kind === 'ext') { const a = walkRet1(j, L, lv.p1, side, 96), b = walkRet1(j, L, lv.p1, side, 480); rt96 = a == null ? null : a >= 0 ? 1 : 0; rt480 = b == null ? null : b >= 0 ? 1 : 0; }
    // konfluensiya: boshqa manbalardan (oyoq / swing / yaxlit / kecha-hafta) 0.25 ATR ichidagi standart darajalar
    const tol = 0.25 * lv.A, srcs = []; let mask = 0, tfm = 0;
    for (let u = 0; u < act.length; u++) {
      const x = act[u]; if (x === lv || !x.std) continue; if (x.dead && x.dj !== j) continue; if (Math.abs(x.L - L) > tol) continue;
      if (lv.src && x.src === lv.src) continue; if (srcs.indexOf(x.src) >= 0) continue; srcs.push(x.src); mask |= x.fm; tfm |= x.tfb || 0;
    }
    push(lv, j, side, o, fb, rt96, rt480, { n: srcs.length, mask, tfm });
  }
  if ((j & 511) === 0) act = act.filter(x => !x.dead);
}

// ---------- asosiy sikl ----------
const ptr = { M15: -1, H1: -1, H4: -1 };
let lastDk = X.dk[0], lastWk = X.wk[0], lastMk = X.mk[0], dH = -Infinity, dL = Infinity, wH = -Infinity, wL = Infinity, mH = -Infinity, mL = Infinity, aH = -Infinity, aL = Infinity, loH = -Infinity, loL = Infinity, asiaDone = false, lonDone = false;
const rollLevels = [];   // dk/wk/mk boʻyicha tugaydigan darajalar
function addRef(sub, L, j, A, expKind) {
  const c = C[j - 1]; if (Math.abs(c - L) < 0.5 * A) return;
  add({ fam: 'ref', sub, tf: 'H1', L, A, j0: j, exp: j + (expKind === 'm' ? 7000 : expKind === 'w' ? 1700 : 400), std: sub !== 'PDM', fm: 8, tfb: 0, src: 'ref|' + sub });
}
for (let j = 1; j < n; j++) {
  // 1) shamlari yopilgan TF lar
  for (const tn of ['M15', 'H1', 'H4']) {
    const tf = TF[tn];
    if (tn === 'M15') { ptr.M15 = j - 1; onClose('M15', j - 1, j); continue; }
    while (ptr[tn] + 1 < tf.n && tf.t[ptr[tn] + 1] + tf.sec <= T[j]) {
      ptr[tn]++; const m = ptr[tn]; onClose(tn, m, j);
      if (tn === 'H1') {
        const c1 = tf.c[m], A = tf.a[m];
        // yaxlit narxlar (5 ga karrali): hozirgi narxga yaqinlari
        for (let v = Math.ceil((c1 - 4 * A) / 5) * 5; v <= c1 + 4 * A; v += 5) {
          const key = 'rn' + v; if (alive.has(key)) continue; if (Math.abs(c1 - v) < 0.5 * A) continue;
          const cl = v % 100 === 0 ? 'r100' : v % 50 === 0 ? 'r50' : v % 10 === 0 ? 'r10' : 'r5';
          alive.add(key); add({ fam: 'round', sub: cl, tf: 'H1', L: v, A, j0: j, exp: j + 192, key, std: cl === 'r100' || cl === 'r50', fm: 4, tfb: 0, src: 'rn|' + v });
        }
        // nol-model: tasodifiy darajalar (tepada va pastda bittadan)
        for (const sg of [1, -1]) add({ fam: 'null', sub: 'h1', tf: 'H1', L: c1 + sg * (0.5 + 2.5 * rnd()) * A, A, j0: j, exp: j + 96 });
      }
      if (tn === 'H4') { const c4 = tf.c[m], A = tf.a[m]; for (const sg of [1, -1]) add({ fam: 'null', sub: 'h4', tf: 'H4', L: c4 + sg * (0.5 + 2.5 * rnd()) * A, A, j0: j, exp: j + 960 }); }
    }
  }
  if (rnd() < 0.25) { const A = TF.M15.a[j - 1], c = C[j - 1]; for (const sg of [1, -1]) add({ fam: 'null', sub: 'm15', tf: 'M15', L: c + sg * (0.5 + 2.5 * rnd()) * A, A, j0: j, exp: j + 96 }); }
  // 2) kun / hafta / oy oʻzgarishi: kechagi/oʻtgan hafta/oy High-Low
  const A1 = TF.H1.a[Math.max(0, ptr.H1)];
  if (X.dk[j] !== lastDk) {
    if (dH > -Infinity) { addRef('PDH', dH, j, A1, 'd'); addRef('PDL', dL, j, A1, 'd'); addRef('PDM', (dH + dL) / 2, j, A1, 'd'); }
    lastDk = X.dk[j]; dH = -Infinity; dL = Infinity; aH = -Infinity; aL = Infinity; loH = -Infinity; loL = Infinity; asiaDone = false; lonDone = false;
  }
  if (X.wk[j] !== lastWk) { if (wH > -Infinity) { addRef('PWH', wH, j, A1, 'w'); addRef('PWL', wL, j, A1, 'w'); } lastWk = X.wk[j]; wH = -Infinity; wL = Infinity; }
  if (X.mk[j] !== lastMk) { if (mH > -Infinity) { addRef('PMH', mH, j, A1, 'm'); addRef('PML', mL, j, A1, 'm'); } lastMk = X.mk[j]; mH = -Infinity; mL = Infinity; }
  const tm = X.tm[j];
  if (tm >= 180 && tm < 420) { if (HI[j] > aH) aH = HI[j]; if (LO[j] < aL) aL = LO[j]; }
  if (tm >= 420 && !asiaDone && aH > -Infinity) { asiaDone = true; addRef('AsH', aH, j, A1, 'd'); addRef('AsL', aL, j, A1, 'd'); }
  if (tm >= 540 && tm < 840) { if (HI[j] > loH) loH = HI[j]; if (LO[j] < loL) loL = LO[j]; }
  if (tm >= 840 && !lonDone && loH > -Infinity) { lonDone = true; addRef('LoH', loH, j, A1, 'd'); addRef('LoL', loL, j, A1, 'd'); }
  // joriy kun/hafta/oy chegaralari oldingi shamlargacha (j ning oʻzi hisobga olinmaydi — keyingi aylanishda qoʻshiladi)
  if (HI[j] > dH) dH = HI[j]; if (LO[j] < dL) dL = LO[j]; if (HI[j] > wH) wH = HI[j]; if (LO[j] < wL) wL = LO[j]; if (HI[j] > mH) mH = HI[j]; if (LO[j] < mL) mL = LO[j];
  // oyoq bekor boʻlishi: yopilish 0 dan nariga oʻtsa
  for (const g of legs) if (!g.dead) { if (j > g.exp || (g.dir > 0 ? C[j - 1] < g.p0 : C[j - 1] > g.p0)) g.dead = 1; }
  if ((j & 1023) === 0) { for (let u = legs.length - 1; u >= 0; u--) if (legs[u].dead) legs.splice(u, 1); }
  // 3) tegishlar
  touchLoop(j);
}
const NE = E.fam.length;
console.log('hodisalar:', NE, 'oilalar:', FAM.join(','), 'oyoqlar:', JSON.stringify(legCnt));

// ---------- statistika ----------
const P1 = Date.UTC(2024, 0, 1) / 1000, P2 = Date.UTC(2026, 4, 18) / 1000;
const per = (j) => T[j] < P1 ? 0 : T[j] < P2 ? 1 : 2;
function agg(idx) {
  const o = { n: idx.length, b: 0, k: 0, z: 0, mfeS: 0, mfe: 0, mae: 0, r: 0, rn: 0, c1: 0, c2: 0, c3: 0, c4: 0, c5: 0, b05: 0, k05: 0, b2: 0, k2: 0, A: 0, mfeSd: [] };
  const days = new Map();
  for (const e of idx) {
    const r = E.b1[e]; if (r === 1) o.b++; else if (r === -1) o.k++; else o.z++;
    if (E.b05[e] === 1) o.b05++; else if (E.b05[e] === -1) o.k05++; if (E.b2[e] === 1) o.b2++; else if (E.b2[e] === -1) o.k2++;
    o.mfeS += E.mfeS[e]; o.mfe += E.mfe[e]; o.mae += E.mae[e]; o.r += E.r11[e]; o.rn += E.r11[e] - COST / E.A[e]; o.A += E.A[e]; o.mfeSd.push(E.mfeS[e]);
    const c = E.cls[e]; if (c === 3) o.c3++; else if (c === 4) o.c4++; else if (c === 2) o.c2++; else if (c === 5) o.c5++;
    const d = E.day[e]; let q = days.get(d); if (!q) days.set(d, q = [0, 0]); if (r === 1) q[0]++; else if (r === -1) q[1]++;
  }
  o.days = days; return o;
}
function boot(days, B = 300) {   // kun boʻyicha klaster bootstrap: qaytish ulushi (qaror topilganlar ichida)
  const arr = [...days.values()], Kd = arr.length; if (Kd < 5) return [NaN, NaN];
  let s = 987654321; const rr = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const res = []; for (let b = 0; b < B; b++) { let u = 0, v = 0; for (let k = 0; k < Kd; k++) { const q = arr[Math.floor(rr() * Kd)]; u += q[0]; v += q[1]; } res.push(u / Math.max(1, u + v)); }
  res.sort((a, b) => a - b); return [res[Math.floor(B * 0.025)], res[Math.floor(B * 0.975)]];
}
const groups = new Map();
function gadd(key, e) { let a = groups.get(key); if (!a) groups.set(key, a = []); a.push(e); }
for (let e = 0; e < NE; e++) {
  const f = FAM[E.fam[e]], s = SUB[E.sub[e]], tf = E.tf[e], sd = E.side[e] > 0 ? 'S' : 'R', pr = per(E.j[e]);
  gadd([f, s, tf, 'all', 'all'].join('|'), e);
  gadd([f, s, tf, sd, 'all'].join('|'), e);
  gadd([f, s, tf, 'all', 'p' + pr].join('|'), e);
  if (f === 'fibret' || f === 'fibext') gadd([f, 'ALL', tf, 'all', 'all'].join('|'), e);
  if (f === 'swing' || f === 'round' || f === 'ref') gadd([f, 'ALL', tf, 'all', 'all'].join('|'), e);
}
const rows = [];
for (const [key, idx] of groups) {
  const [f, s, tf, sd, p] = key.split('|'); if (idx.length < 30) continue;
  const o = agg(idx), dec = o.b + o.k, pB = dec ? o.b / dec : NaN, ci = (sd === 'all' && p === 'all' && idx.length >= 200) ? boot(o.days) : [NaN, NaN];
  const md = o.mfeSd.sort((a, b) => a - b)[o.mfeSd.length >> 1];
  rows.push({ fam: f, sub: s, tf, side: sd, per: p, n: o.n, pB1: +pB.toFixed(4), ciLo: +ci[0].toFixed(4), ciHi: +ci[1].toFixed(4), pBounce: +(o.b / o.n).toFixed(4), pBreak: +(o.k / o.n).toFixed(4), pNone: +(o.z / o.n).toFixed(4),
    pB05: +(o.b05 / Math.max(1, o.b05 + o.k05)).toFixed(4), pB2: +(o.b2 / Math.max(1, o.b2 + o.k2)).toFixed(4),
    mfeStop: +(o.mfeS / o.n).toFixed(3), mfeStopMed: +md.toFixed(3), mfe: +(o.mfe / o.n).toFixed(3), mae: +(o.mae / o.n).toFixed(3), r11: +(o.r / o.n).toFixed(4), r11net: +(o.rn / o.n).toFixed(4), Adol: +(o.A / o.n).toFixed(2),
    cNoRt: +(o.c2 / Math.max(1, o.k)).toFixed(3), cRej: +(o.c3 / Math.max(1, o.k)).toFixed(3), cFail: +(o.c4 / Math.max(1, o.k)).toFixed(3), cUnres: +(o.c5 / Math.max(1, o.k)).toFixed(3) });
}
// klassik fib savdosi va 1 ga qaytish
const fib = [];
const fg = new Map();
for (let e = 0; e < NE; e++) {
  const f = FAM[E.fam[e]]; if (f !== 'fibret' && f !== 'fibext') continue;
  const k = [f, SUB[E.sub[e]], E.tf[e], 'p' + per(E.j[e])].join('|'), k2 = [f, SUB[E.sub[e]], E.tf[e], 'all'].join('|');
  for (const kk of [k, k2]) { let a = fg.get(kk); if (!a) fg.set(kk, a = { n: 0, f1: 0, f2: 0, f3: 0, f1n: 0, f2n: 0, f3n: 0, fr: 0, w1: 0, rt96: 0, rt480: 0, nrt: 0, risk: 0 }); a.n++;
    if (f === 'fibret' && !Number.isNaN(E.f1[e])) { const cst = COST / E.fRisk[e]; a.f1 += E.f1[e]; a.f2 += E.f2[e]; a.f3 += E.f3[e]; a.f1n += E.f1[e] - cst; a.f2n += E.f2[e] - cst; a.f3n += E.f3[e] - cst; a.fr += E.fr[e]; a.risk += E.fRisk[e]; if (E.f1[e] > 0) a.w1++; }
    if (!Number.isNaN(E.rt480[e])) { a.nrt++; a.rt96 += E.rt96[e] || 0; a.rt480 += E.rt480[e] || 0; } }
}
for (const [k, a] of fg) { const [f, s, tf, p] = k.split('|'); if (a.n < 30) continue; fib.push({ fam: f, sub: s, tf, per: p, n: a.n, win1: +(a.w1 / a.n).toFixed(4), rrTP1: +(a.fr / a.n).toFixed(3), R1: +(a.f1 / a.n).toFixed(4), R2: +(a.f2 / a.n).toFixed(4), R3: +(a.f3 / a.n).toFixed(4), R1net: +(a.f1n / a.n).toFixed(4), R2net: +(a.f2n / a.n).toFixed(4), R3net: +(a.f3n / a.n).toFixed(4), riskDol: +(a.risk / a.n).toFixed(2), ret96: +(a.rt96 / Math.max(1, a.nrt)).toFixed(4), ret480: +(a.rt480 / Math.max(1, a.nrt)).toFixed(4) }); }
fs.writeFileSync(OD + 'level_react.json', JSON.stringify({ rows, fib, n: NE, fam: FAM, sub: SUB }));
{ // hodisalarni ikkilik faylga yozish (keyingi tahlil uchun)
  const cols = Object.keys(E).filter(c => c !== 'tf'), hdr = { n: NE, cols, fam: FAM, sub: SUB, T0: T[0] };
  const hb = Buffer.from(JSON.stringify(hdr)), len = Buffer.alloc(4); len.writeUInt32LE(hb.length);
  const bufs = [len, hb]; for (const c of cols) bufs.push(Buffer.from(Float32Array.from(E[c]).buffer));
  fs.writeFileSync(OD + 'ev.bin', Buffer.concat(bufs));
  fs.writeFileSync(OD + 'ev_T.json', JSON.stringify(Array.from(E.j, j => T[j])));
}
// yilma-yil: asosiy oilalar
const yrs = {};
for (let e = 0; e < NE; e++) { const f = FAM[E.fam[e]], s = SUB[E.sub[e]], tf = E.tf[e]; let key = null;
  if (f === 'null') key = 'null|' + s; else if (f === 'fibret' && ['0.5', '0.618', '0.382', '0.786'].includes(s)) key = 'fibret|' + tf + '|' + s; else if (f === 'fibext' && ['1', '1.272', '1.618', '2.618'].includes(s)) key = 'fibext|' + tf + '|' + s; else if (f === 'round') key = 'round|' + s; else if (f === 'ref') key = 'ref|' + s; else if (f === 'swing') key = 'swing|' + tf + '|' + s;
  if (!key) continue; const y = new Date(T[E.j[e]] * 1000).getUTCFullYear(); const k2 = key + '|' + y; const a = yrs[k2] || (yrs[k2] = [0, 0]); if (E.b1[e] === 1) a[0]++; else if (E.b1[e] === -1) a[1]++; }
fs.writeFileSync(OD + 'level_react_years.json', JSON.stringify(yrs));
console.log('rows', rows.length, 'fib', fib.length);
