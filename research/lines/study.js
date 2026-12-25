/* v75: SNR, trend chizigʻi (3-tegish, yorilish, toʻsiq) va flat (yorilish, retest) kuchli darajaning ishonchliligini oshiradimi?
   Usul research/zone/study.js bilan bir xil: 24 soat tegilmagan yaxlit daraja kesiladi, robot rejasi bilan savdo, belgilar faqat kesilguncha yopilgan shamlardan (assets/lines.js).
   node research/lines/study.js M5.bin M15.bin   (float64: t,o,h,l,c) */
'use strict';
const fs = require('fs'), LN = require('../../assets/lines.js'), G = require('../../lib/brain').loadLibs(); for (const k of ['SMC', 'LV', 'ZONE', 'TREND']) globalThis[k] = G[k]; require('../zone/study.js'); const Z = globalThis.ZS;
const load = f => { const b = fs.readFileSync(f), a = new Float64Array(b.buffer, b.byteOffset, b.length / 8), n = Math.floor(a.length / 5), D = { n }; for (const k of 'tohlcs') D[k] = new Float64Array(n); for (let i = 0; i < n; i++) { D.t[i] = a[i * 5]; D.o[i] = a[i * 5 + 1]; D.h[i] = Math.max(a[i * 5 + 1], a[i * 5 + 2], a[i * 5 + 4]); D.l[i] = Math.min(a[i * 5 + 1], a[i * 5 + 3], a[i * 5 + 4]); D.c[i] = a[i * 5 + 4]; D.s[i] = .3; } return Z.prep(D); };
const lb = (a, t) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m].t < t) lo = m + 1; else hi = m; } return lo; }, cut = (a, t, sec, n) => { const i = lb(a, t - sec + 1); return a.slice(Math.max(0, i - n), i); };
function feat(D, x) {
  const m = cut(D.M15, x.t, 900, 420), h = cut(D.H1, x.t, 3600, 420); if (m.length < 200 || h.length < 200) return null; const s = x.s, A = LN.atrA(h)[h.length - 1], f = {}, L = x.L;
  const T = [LN.trend(m, s), LN.trend(h, s)], O = [LN.trend(m, -s), LN.trend(h, -s)], F = [LN.flat(m), LN.flat(h, { back: 24 })], S = LN.snr(h, { min: 2 }).filter(z => Math.abs(z.p - L) <= .35 * A), S4 = LN.snr(cut(D.H4, x.t, 14400, 280), { min: 2 }).filter(z => Math.abs(z.p - L) <= .5 * A);
  f.tl3 = T.some(t => t && t.x < 0 && t.n >= 3); f.tl3up = T.some(t => t && t.x < 0 && t.n >= 3 && t.k * s > 0); f.tlb = O.some(t => t && t.x >= 0); f.tlb3 = O.some(t => t && t.x >= 0 && t.n >= 3); f.tlbr = O.some(t => t && t.x >= 0 && t.r >= 0);
  f.tlx = O.some(t => t && t.x < 0 && t.n >= 3 && (t.now - L) * s > -.25 * A && (t.now - L) * s < A); f.tlagainst = T.some(t => t && t.x >= 0);
  f.flb = F.some(q => q && q.d === s); f.flr = F.some(q => q && q.d === s && q.r >= 0); f.flg = F.some(q => q && q.d === s && q.g); f.fli = F.some(q => q && !q.d && Math.abs((s > 0 ? q.hi : q.lo) - L) <= .4 * A); f.fln = F.some(q => q && !q.d); f.flx = F.some(q => q && q.d === -s);
  const n = Math.max(0, ...S.map(z => z.n), ...S4.map(z => z.n)); f.snr2 = n >= 2; f.snr3 = n >= 3; f.snr4 = n >= 4; return f;
}
if (require.main === module) {
  const [a, b] = process.argv.slice(2), D5 = load(a), D15 = load(b), P = [[D5, 'M5 2024–2026', 0], [D15, 'M15 2020–2026', 1]], S = {};
  for (const [D, nm, old] of P) for (const [st, of, w] of [[100, 0, '$100'], [100, 50, '$50'], [50, 25, '$25/$75']]) { const X = Z.trades(D, Z.breaks(D, st, of), old); S[`${nm} ${w}`] = X.filter(x => (x.f = feat(D, x))); }
  for (const k in S) { const X = S[k]; console.log(k, X.length, 'oʻrtacha', (X.reduce((q, x) => q + x.r, 0) / X.length).toFixed(3) + 'R'); }
  const N = { tl3: 'shu tomonda 3+ tegishli trend chizigʻi', tl3up: '… qiyaligi ham shu tomonga', tlb: 'qarshi trend chizigʻi yorilgan', tlb3: '… 3+ tegishlisi', tlbr: '… va retest boʻlgan', tlx: 'oldinda 3+ tegishli qarshi chiziq (toʻsiq)', tlagainst: 'oʻz tomonidagi chiziq buzilgan', flb: 'flat shu tomonga yorilgan', flr: '… va retest boʻlgan', flg: '… retestdan keyin davom etgan', fli: 'flat cheti aynan darajada', fln: 'hozir flat ichida', flx: 'flat qarshi tomonga yorilgan', snr2: 'darajada SNR ×2+', snr3: 'SNR ×3+', snr4: 'SNR ×4+' };
  for (const k in N) console.log('\n' + Z.diff(S, `${k} — ${N[k]}`, x => x.f[k]));
}
module.exports = { feat, load };
