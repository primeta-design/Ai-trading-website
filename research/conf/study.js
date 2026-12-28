/* v82: skalping tasdiqlari (lib/conf.js) tarixda — «7 tasdiqdan nechtasi boʻlsa, savdo necha foiz foydada yopiladi?»
   Har M15 yopilishida saytning oʻz tahlili (lib/analyze.js facts → conf.check) faqat oʻsha paytgacha yopilgan shamlardan hisoblanadi, keyin ikkala tomonga savdo: kirish — keyingi M5 ochilishi, SL va nishon conf.js dagidek, eng koʻpi 2 soat, spred 3 pips.
   Bir M5 shamda SL ham, nishon ham boʻlsa — SL. Bozor uzilsa, savdo oʻsha joyda yopiladi. Taqiqlangan soatlar (NY 16:00–18:05) kirmaydi.
     node research/conf/study.js scan M5.bin M15.bin out0.json 0 2     — belgilar va natijalar (2 qism, har biri ≈10 daqiqa)
     node research/conf/study.js table out0.json out1.json [write]     — jadvallar; write — lib/conf.json
   Shamlar: float64 (t, o, h, l, c), UTC soniya. */
'use strict';
const fs = require('fs'), path = require('path'), G = require('../../lib/brain').loadLibs(); for (const k of ['SMC', 'LV', 'ZONE', 'TREND']) globalThis[k] = G[k];
const { facts } = require('../../lib/analyze'), { K, KEYS, cell } = require('../../lib/conf'), T = G.TREND;
const load = f => { const b = fs.readFileSync(f), a = new Float64Array(b.buffer, b.byteOffset, b.length / 8), o = []; for (let i = 0; i + 4 < a.length; i += 5) o.push({ t: a[i], o: a[i + 1], h: a[i + 2], l: a[i + 3], c: a[i + 4] }); return o; };
const lb = (a, t) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m].t < t) lo = m + 1; else hi = m; } return lo; }, cut = (a, t, sec, n) => { const i = lb(a, t - sec + 1); return a.slice(Math.max(0, i - n), i); };
const agg = (B, key) => { const o = []; let k = null; for (const b of B) { const q = key(b.t); if (q !== k) { k = q; o.push({ t: q, o: b.o, h: b.h, l: b.l, c: b.c }); } else { const y = o[o.length - 1]; if (b.h > y.h) y.h = b.h; if (b.l < y.l) y.l = b.l; y.c = b.c; } } return o; }, ny = s => t => { const o = T.nyOff(t) + 25200; return Math.floor((t + o) / s) * s - o; };
/* savdo: [belgi: 1 nishon, −1 SL, 0 vaqt; sof natija $] */
function play(M, j, s, sl, tp) { const e = M[j].o, t0 = M[j].t; let l = 0; for (let k = j; k < M.length && M[k].t - t0 < K.cap; k++) { if (k > j && M[k].t - M[k - 1].t > 1800) break; const up = s > 0 ? M[k].h - e : e - M[k].l, dn = s > 0 ? M[k].l - e : e - M[k].h; l = (M[k].c - e) * s; if (dn - K.spr <= -sl) return [-1, -sl]; if (up - K.spr >= tp) return [1, tp]; } return [0, l - K.spr]; }

function scan(f5, f15, out, part, parts) {
  const M5 = load(f5), M15 = load(f15), H1 = agg(M15, t => Math.floor(t / 3600) * 3600), H4 = agg(M15, ny(14400)), D1 = agg(M15, ny(86400)), t0 = M5[0].t + 5 * 86400, I = M15.map((b, i) => i).filter(i => M15[i].t >= t0), a = Math.floor(I.length * part / parts), b = Math.floor(I.length * (part + 1) / parts), R = [];
  for (let q = a; q < b; q++) {
    const t = M15[I[q]].t + 900, j = lb(M5, t); if (j >= M5.length - 24 || M5[j].t - t > 600 || T.quiet(t)) continue; const B = { M5: cut(M5, t, 300, 500), M15: cut(M15, t, 900, 500), H1: cut(H1, t, 3600, 400), H4: cut(H4, t, 14400, 300), D1: cut(D1, t, 86400, 320) }; if (B.M5.length < 300 || t - B.M5[B.M5.length - 1].t > 600) continue;
    const c = facts(B, B.M5[B.M5.length - 1].c, G).cf, d = c.d / 10; for (const [i, s] of [[0, 1], [1, -1]]) { const x = play(M5, j, s, d, d), y = play(M5, j, s, d, d / K.small); R.push([t, s, c.tr.filter(v => v === s).length, ...c.c.map(v => v[i]), x[0], +(x[1] / d).toFixed(4), y[0], +(y[1] / d).toFixed(4), c.d]); }
    if (R.length % 10000 === 0) console.log(part, R.length, new Date(t * 1e3).toISOString());
  }
  fs.writeFileSync(out, JSON.stringify(R)); console.log('tayyor', part, R.length);
}

/* statistika: w — foydada %, need — zarar qilmaslik uchun kerak %, m — oʻrtacha R, e — 95% xato (kunlar boʻyicha guruhlangan) */
function st(X, p) { const n = X.length; if (!n) return null; const W = X.filter(x => x[p] > 0), L = X.filter(x => x[p] <= 0), avg = a => a.reduce((s, x) => s + x[p], 0) / Math.max(1, a.length), aw = avg(W), al = -avg(L), w = W.length / n, by = new Map(); for (const x of X) { const d = Math.floor(x[0] / 86400); by.set(d, (by.get(d) || 0) + (x[p] > 0 ? 1 : 0) - w); } let v = 0; for (const e of by.values()) v += e * e; return { n, w: w * 100, need: al / (al + aw) * 100, m: avg(X), e: 1.96 * Math.sqrt(v) / n * 100 }; }
const f = q => (q ? `${String(q.n).padStart(7)} ta  foydada ${q.w.toFixed(1)}% ±${q.e.toFixed(1)}  kerak ${q.need.toFixed(1)}%  oʻrtacha ${q.m >= 0 ? '+' : ''}${q.m.toFixed(3)}R` : '—');
function table(files, write) {
  const R = files.flatMap(x => JSON.parse(fs.readFileSync(x))).sort((a, b) => a[0] - b[0]), P1 = 11, P2 = 13, k = x => x.slice(3, 10).reduce((a, b) => a + b, 0), cl = x => cell(x[2], k(x), x[7]), day = t => new Date(t * 1e3).toISOString().slice(0, 10), pick = q => (q ? [Math.round(q.w), Math.round(q.need), q.n] : null);
  console.log(`${R.length / 2} vaqt, ${day(R[0][0])} … ${day(R[R.length - 1][0])}, SL oʻrtacha ${(R.reduce((s, x) => s + x[14], 0) / R.length).toFixed(0)} pips\nhammasi, 1:1        ${f(st(R, P1))}\nhammasi, kichik     ${f(st(R, P2))}`);
  console.log('\nHar tasdiq alohida (1:1)'); KEYS.forEach((n, i) => console.log(n.padEnd(7), 'bor ', f(st(R.filter(x => x[3 + i]), P1)), ' yoʻq', f(st(R.filter(x => !x[3 + i]), P1))));
  console.log('\nTasdiqlar soni (1:1 | kichik nishon)'); for (let i = 0; i <= 7; i++) { const X = R.filter(x => k(x) === i); if (X.length) console.log(i, f(st(X, P1)), '|', f(st(X, P2))); }
  console.log('\nTrend: 4 taymfreymdan nechtasi shu tomonda'); for (let i = 0; i <= 4; i++) console.log(i, f(st(R.filter(x => x[2] === i), P1)));
  console.log('\nTrend × qolgan tasdiqlar (0–1, 2, 3, 4–6)'); const now = []; for (let i = 0; i <= 4; i++) { now.push([]); for (let j = 0; j < 4; j++) { const q = st(R.filter(x => { const c = cl(x); return c[0] === i && c[1] === j; }), P1); now[i].push(pick(q)); console.log(i, j, f(q)); } }
  const o = { from: day(R[0][0]), to: day(R[R.length - 1][0]), now, many: pick(st(R.filter(x => k(x) >= 6), P1)), small: pick(st(R, P2)), robot: [82, 69, 220] }; console.log('\n' + JSON.stringify(o)); if (write) fs.writeFileSync(path.join(__dirname, '../../lib/conf.json'), JSON.stringify(o) + '\n');
}
if (require.main === module) { const [c, ...a] = process.argv.slice(2); if (c === 'scan') scan(a[0], a[1], a[2], +a[3] || 0, +a[4] || 1); else table(a.filter(x => x !== 'write'), a.includes('write')); }
module.exports = { play, st, load, cut, agg, ny };
