'use strict';
/* assets/lab.js dagi PRIOR (aniqlik jadvali) raqamlarini tarixiy yurish fayllaridan hisoblaydi — spreddan keyin (rec.cs), robotning oʻz kodi bilan.
   node research/mkprior.js --swing walk_gold.json[,boshqa.json] [--scalp sw1.json,sw2.json,… --m1 m1.json] [--out prior.json]
   swing  — `research/walk_gold.js` natijasi (oltin M15 kun ichi); har bir yopilgan va kirilgan savdo guruhga: bozor kirishi (opened===created) yoki limit.
   scalp  — `LAB.walkScalp` natijalari (M1 oynalar). Limit kirishda buyurtma BID grafigida emas, ASK da bajariladi: buy limit uchun sham pasti
            kirishdan kamida spred (0.25) pastga tushishi shart (aks holda savdo hisobga olinmaydi); sell limit uchun bid yetarli.
   Maydonlar: n — kirilgan savdolar, h — TP1 ga yetgani, s — stopga tekkani, R / Q — sof R va R² yigʻindisi, B — tasodifiy kirishda TP1 ga yetish ehtimollari
   yigʻindisi, Rw / Rl — TP1 ga yetgan / yetmagan savdolar R yigʻindisi. Chiqish: PRIOR qatorlari (lab.js ga qoʻyiladi). */
const fs = require('fs');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const list = s => (s || '').split(',').filter(Boolean);
const J = f => JSON.parse(fs.readFileSync(f));
const SPREAD = +arg('spread', 0.25);
const rand1 = r => { const R0 = Math.abs(r.e - r.sl0), a = r.t1 != null && R0 > 0 ? Math.abs(r.t1 - r.e) / R0 : 0; if (!(a > 0)) return null; const b = r.be != null ? +r.be : (r.mode === 'scalp' ? 1.5 : 1); return b > 0 && b < a ? b / ((1 + b) * a) : 1 / (1 + a); };
const win = r => !!((r.fl && r.fl.tp1) || r.res === 'tp2');
const ok = r => r.st === 'closed' && r.R != null && r.opened && r.cs != null && r.res !== 'nodata';
const G = {};
const add = (k, r) => { const b = rand1(r); if (b == null) return; const x = G[k] = G[k] || { n: 0, h: 0, s: 0, R: 0, Q: 0, B: 0, Rw: 0, Rl: 0 }, w = win(r); x.n++; x.h += w ? 1 : 0; x.s += r.res === 'sl' && !w ? 1 : 0; x.R += r.R; x.Q += r.R * r.R; x.B += b; if (w) x.Rw += r.R; else x.Rl += r.R; };
for (const f of list(arg('swing'))) for (const r of J(f)) if (ok(r)) add('swing:gold:' + (r.opened === r.created ? 'mkt' : 'lim'), r);
let drop = 0;
if (arg('scalp')) {
  const idx = new Map(J(arg('m1')).map(x => [x[0], x]));
  for (const f of list(arg('scalp'))) for (const r of J(f)) {
    if (!ok(r)) continue;
    if (r.opened !== r.created) { const ts = Math.floor(r.opened / 60000) * 60, b = idx.get(ts) || idx.get(ts - 60); if (!b) continue; if (!(r.dir === 'buy' ? b[3] <= r.e - SPREAD : b[2] >= r.e)) { drop++; continue; } }
    add('scalp', r);
  }
}
const out = {}; for (const k of Object.keys(G).sort()) { const x = G[k]; out[k] = { n: x.n, h: x.h, s: x.s, R: +x.R.toFixed(2), Q: +x.Q.toFixed(2), B: +x.B.toFixed(2), Rw: +x.Rw.toFixed(2), Rl: +x.Rl.toFixed(2) }; }
for (const k in out) { const x = out[k], W = x.Rw / x.h, L = -x.Rl / (x.n - x.h), avg = x.R / x.n, sd = Math.sqrt((x.Q - x.n * avg * avg) / (x.n - 1));
  console.log(k.padEnd(16), `n=${x.n} TP1 ${(x.h / x.n * 100).toFixed(1)}% tasodif ${(x.B / x.n * 100).toFixed(1)}% | gʻalaba +${W.toFixed(2)}R zarar −${L.toFixed(2)}R zararsizlik ${(L / (W + L) * 100).toFixed(1)}% | oʻrt ${avg.toFixed(3)}R t ${(avg / (sd / Math.sqrt(x.n))).toFixed(2)}`); }
if (drop) console.log('limit buy: ask tegmagani uchun hisobga olinmagan', drop);
console.log('\n' + Object.keys(out).map(k => ` '${k}':${JSON.stringify(out[k]).replace(/"/g, '')}`).join(',\n'));
if (arg('out')) fs.writeFileSync(arg('out'), JSON.stringify(out));
