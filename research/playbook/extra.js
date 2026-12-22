'use strict';
// Gold playbook (v50) qoʻshimcha tekshiruvlar: (1) EMA/BOS hamfikrligi mustahkamligi (yillar, BUY/SELL), (2) robotning haqiqiy Day setaplari.
// Ishga tushirish: DATA=/yoʻl/gold6 node research/playbook/extra.js
const fs = require('fs'), Q = require('./lib.js'), D = Q.load(), TR = Q.trends(D), sim = Q.mkSim(D, Q.COST), S = Q.summarize, pct = Q.pct, f2 = Q.f2;
const { n, O, A, Y } = D, log = console.log;
const line = (label, s) => s ? `${label.padEnd(34)} n=${String(s.n).padStart(6)}  urish ${pct(s.hr)}  R ${f2(s.m)} (t ${s.t.toFixed(2)})` : label + ' —';
const al = (j, d, k) => (TR[k + '1'][j] === d) + (TR[k + '4'][j] === d) + (TR[k + 'd'][j] === d);
// (1) universal kirishlar
const U = [];
for (let j = 300; j < n - 60; j += 4) { const a = A[j]; if (!(a > 0)) continue; for (const dir of [1, -1]) { const e = O[j + 1], risk = 1.5 * a, r = sim(j + 1, dir, e, e - dir * risk, e + dir * 1.5 * risk, 48, false); if (!r) continue; U.push({ j, dir, ab: al(j, dir, 'b'), ae: al(j, dir, 'e'), R: r.R, hit: r.hit, d: D.dk[j], y: Y[j] }); } }
log('=== (1) universal kirish (SL 1.5 ATR, TP 1.5R, 48 sham): EMA(20/50) hamfikrlik, D1/H4/H1 ===');
for (const k of ['ae', 'ab']) { for (let c = 0; c <= 3; c++) log(line((k === 'ae' ? 'EMA ' : 'BOS ') + c + '/3', S(U.filter(x => x[k] === c)))); const a = S(U.filter(x => x[k] === 3)), b = S(U.filter(x => x[k] === 0)), d = Q.diffStat(a, b); log('  3/3 − 0/3: R', f2(d.m), 't', d.t.toFixed(2), ' urish farqi', ((a.hr - b.hr) * 100).toFixed(1) + ' punkt'); }
log('— EMA 3/3 − 0/3 yil boʻyicha (R) va BUY/SELL —');
for (const y of [2020, 2021, 2022, 2023, 2024, 2025, 2026]) { const a = S(U.filter(x => x.y === y && x.ae === 3)), b = S(U.filter(x => x.y === y && x.ae === 0)); log('  ' + y, 'aligned', f2(a.m), pct(a.hr), 'n', a.n, '| qarshi', f2(b.m), pct(b.hr), 'n', b.n, '| farq', f2(a.m - b.m)); }
for (const dir of [1, -1]) { const a = S(U.filter(x => x.dir === dir && x.ae === 3)), b = S(U.filter(x => x.dir === dir && x.ae === 0)); log(' ', dir > 0 ? 'BUY ' : 'SELL', 'aligned', f2(a.m), pct(a.hr), 'n', a.n, '| qarshi', f2(b.m), pct(b.hr), 'n', b.n); }
{ const tr = U.filter(x => x.y <= 2023), te = U.filter(x => x.y >= 2024); for (const [nm, L] of [['2020–2023', tr], ['2024–2026', te]]) { const a = S(L.filter(x => x.ae === 3)), b = S(L.filter(x => x.ae < 3)), d = Q.diffStat(a, b); log('  ' + nm, '3/3', f2(a.m), pct(a.hr), '| <3', f2(b.m), pct(b.hr), '| farq', f2(d.m), 't', d.t.toFixed(2)); } }
// (2) robotning Day setaplari
const recs = JSON.parse(fs.readFileSync((process.env.WALK || Q.DATA + 'recs6.json')));
const tr = recs.filter(r => r.src === 'intra' && r.st === 'closed' && r.res !== 'skip' && r.R != null && r.i != null && r.i < n).map(r => ({ i: r.i, dir: r.dir === 'buy' ? 1 : -1, R: r.R, hit: (r.res === 'tp1' || r.res === 'tp2') ? 1 : 0, d: D.dk[r.i], y: Y[r.i], sc: r.sc, mode: r.mode, ae: al(r.i, r.dir === 'buy' ? 1 : -1, 'e'), ab: al(r.i, r.dir === 'buy' ? 1 : -1, 'b') }));
log('\n=== (2) robotning Day setaplari (yopilgan, kirilgan): jami', tr.length, '===');
log(line('hamma', S(tr)));
for (const k of ['ae', 'ab']) { for (let c = 0; c <= 3; c++) log(line((k === 'ae' ? 'EMA ' : 'BOS ') + 'hamfikr ' + c + '/3', S(tr.filter(x => x[k] === c)))); const a = S(tr.filter(x => x[k] === 3)), b = S(tr.filter(x => x[k] < 3)); log('  3/3 − <3:', f2(Q.diffStat(a, b).m), 't', Q.diffStat(a, b).t.toFixed(2)); }
for (const [nm, L] of [['2020–2023', tr.filter(x => x.y <= 2023)], ['2024–2026', tr.filter(x => x.y >= 2024)]]) { const a = S(L.filter(x => x.ae === 3)), b = S(L.filter(x => x.ae < 3)); log('  ' + nm, 'EMA 3/3', a ? f2(a.m) + ' n' + a.n : '—', '| <3', b ? f2(b.m) + ' n' + b.n : '—'); }
log('— BUY/SELL —'); for (const dir of [1, -1]) log(line(dir > 0 ? 'BUY' : 'SELL', S(tr.filter(x => x.dir === dir))), '| EMA 3/3:', f2(S(tr.filter(x => x.dir === dir && x.ae === 3)).m));
log('— bal boʻyicha —'); for (const [a, b] of [[0, 60], [60, 75], [75, 90], [90, 101]]) log(line(`bal ${a}–${b - 1}`, S(tr.filter(x => (x.sc || 0) >= a && (x.sc || 0) < b))));

// (2b) «3 sabab» ning robot setaplarida takrorlanishi: oldingi (umumiy trigger) tadqiqotda faqat HTF hamfikrlik va kill zone ishlagan edi —
// bu yerda ular robotning 3569 haqiqiy Day setapida (boshqa tanlama) tekshiriladi.
{
  const kzOf = j => { const t = D.tm[j]; return (t >= 540 && t < 720) || (t >= 840 && t < 1020) ? 1 : 0; };
  const tr2 = tr.map(x => ({ ...x, kz: kzOf(x.i), hte: x.ae === 3 ? 1 : 0, htb: x.ab === 3 ? 1 : 0 }));
  log('\n=== (2b) robot setaplarida «HTF hamfikr (EMA)» va «kill zone» (oldindan belgilangan ikki sabab) ===');
  for (const [h, k] of [[0, 0], [0, 1], [1, 0], [1, 1]]) log(line(`EMA3/3=${h} KZ=${k}`, S(tr2.filter(x => x.hte === h && x.kz === k))));
  const both = tr2.filter(x => x.hte && x.kz), rest = tr2.filter(x => !(x.hte && x.kz)), dd = Q.diffStat(S(both), S(rest));
  log('ikkalasi bor − qolgani:', f2(dd.m), 't', dd.t.toFixed(2));
  for (const yy of [2020, 2021, 2022, 2023, 2024, 2025, 2026]) { const a = S(tr2.filter(x => x.y === yy && x.hte && x.kz)), b = S(tr2.filter(x => x.y === yy && !(x.hte && x.kz))); log('  ' + yy, a ? 'ikkalasi n' + a.n + ' ' + f2(a.m) : '—', '| qolgani', b ? 'n' + b.n + ' ' + f2(b.m) : '—'); }
  const c2 = tr2.map(x => ({ ...x, cnt: x.hte + x.kz })); for (let c = 0; c <= 2; c++) log(line('sabablar (EMA3/3+KZ) = ' + c, S(c2.filter(x => x.cnt === c))));
  // BUY/SELL alohida (oltin koʻtarilishi taʼsirini ajratish uchun)
  for (const dir of [1, -1]) log(line((dir > 0 ? 'BUY ' : 'SELL') + ' EMA3/3+KZ', S(tr2.filter(x => x.dir === dir && x.hte && x.kz))), '| qolgani', f2(S(tr2.filter(x => x.dir === dir && !(x.hte && x.kz))).m));
}

// JSON natija (saytdagi karta uchun): research/playbook/out/extra.json
{
  const o = (s) => s ? { n: s.n, hr: +s.hr.toFixed(4), m: +s.m.toFixed(4), t: +s.t.toFixed(2) } : null, dd = (a, b) => { const d = Q.diffStat(a, b); return { m: +d.m.toFixed(4), t: +d.t.toFixed(2) }; };
  const EX = { cost: Q.COST, bars: n, U: {}, robot: {} };
  const e3 = S(U.filter(x => x.ae === 3)), e0 = S(U.filter(x => x.ae === 0)), b3 = S(U.filter(x => x.ab === 3)), b0 = S(U.filter(x => x.ab === 0));
  EX.U = { ema3: o(e3), ema0: o(e0), emaDiff: dd(e3, e0), bos3: o(b3), bos0: o(b0), bosDiff: dd(b3, b0), years: {} };
  for (const y of [2020, 2021, 2022, 2023, 2024, 2025, 2026]) { const a = S(U.filter(x => x.y === y && x.ae === 3)), b = S(U.filter(x => x.y === y && x.ae === 0)); EX.U.years[y] = { a: o(a), b: o(b), d: +(a.m - b.m).toFixed(4) }; }
  for (const [k, f] of [['early', x => x.y <= 2023], ['late', x => x.y >= 2024]]) { const L = U.filter(f); EX.U[k] = dd(S(L.filter(x => x.ae === 3)), S(L.filter(x => x.ae < 3))); }
  const rall = S(tr), re3 = S(tr.filter(x => x.ae === 3)), rl3 = S(tr.filter(x => x.ae < 3)), rb3 = S(tr.filter(x => x.ab === 3)), rbl = S(tr.filter(x => x.ab < 3));
  EX.robot = { all: o(rall), ema3: o(re3), emaLt3: o(rl3), emaDiff: dd(re3, rl3), bos3: o(rb3), bosLt3: o(rbl), bosDiff: dd(rb3, rbl), early3: o(S(tr.filter(x => x.y <= 2023 && x.ae === 3))), earlyL: o(S(tr.filter(x => x.y <= 2023 && x.ae < 3))), late3: o(S(tr.filter(x => x.y >= 2024 && x.ae === 3))), lateL: o(S(tr.filter(x => x.y >= 2024 && x.ae < 3))) };
  const kzOf = j => { const t = D.tm[j]; return (t >= 540 && t < 720) || (t >= 840 && t < 1020) ? 1 : 0; };
  const t2 = tr.map(x => ({ ...x, kz: kzOf(x.i), hte: x.ae === 3 ? 1 : 0 }));
  EX.robot.kz1 = o(S(t2.filter(x => x.kz))); EX.robot.kz0 = o(S(t2.filter(x => !x.kz))); EX.robot.kzDiff = dd(S(t2.filter(x => x.kz)), S(t2.filter(x => !x.kz)));
  EX.robot.both = o(S(t2.filter(x => x.hte && x.kz))); EX.robot.rest = o(S(t2.filter(x => !(x.hte && x.kz)))); EX.robot.bothDiff = dd(S(t2.filter(x => x.hte && x.kz)), S(t2.filter(x => !(x.hte && x.kz))));
  fs.mkdirSync(__dirname + '/out', { recursive: true });
  fs.writeFileSync(__dirname + '/out/' + (process.env.OUT || 'extra.json'), JSON.stringify(EX));
}
