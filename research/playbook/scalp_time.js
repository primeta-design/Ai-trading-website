'use strict';
// Skalp: vaqt chegarasi (15/30/60/120 daqiqa) va M1 asosidagi tekshiruv.
// Robotning (v49) «base» nomzodlari (M5 impuls → Fib OTE → M1 CHoCH) M1 shamlarda qayta oʻynaladi:
//   kirish = nomzodning haqiqiy toʻldirilish vaqti (`opened`), SL/TP1 = reja darajalari, N daqiqadan keyin bozor narxida yopish.
// usage: node research/playbook/scalp_time.js
const fs = require('fs'), RE = '/home/claude/research46/re/', RS = '/home/claude/research/';
const files = [['jul', RS + 'm1_xau_jul.json'], ['sep', RS + 'm1_xau_sep.json'], ['oct', RS + 'm1_xau.json']];
const SPR = +(process.env.SPR || 0.25), kinds = (process.env.KINDS || 'base').split(',');
const Ns = [10, 15, 30, 45, 60, 90, 120, 240, 1440];
const fx = (v, d = 2) => (v >= 0 ? '+' : '') + v.toFixed(d), pct = v => (v * 100).toFixed(1) + '%';
const rows = [];
for (const [nm, mf] of files) {
  const raw = JSON.parse(fs.readFileSync(mf)).map(([t, o, h, l, c]) => ({ t: t - 39600, o, h: Math.max(h, o, c), l: Math.min(l, o, c), c }));
  const idx = new Map(raw.map((b, i) => [b.t, i]));
  const cand = JSON.parse(fs.readFileSync(RE + nm + '_025.json')).filter(c => kinds.includes(c.kind) && c.res !== 'skip' && c.res !== 'exp' && c.opened);
  for (const c of cand) {
    const sg = c.dir === 'buy' ? 1 : -1, t0 = Math.floor(c.opened / 1000 / 60) * 60;
    let i0 = idx.get(t0); if (i0 == null) { let k = 0; while (k < 5 && idx.get(t0 + 60 * k) == null) k++; i0 = idx.get(t0 + 60 * k); if (i0 == null) continue; }
    const e = c.e, sl = c.sl, tp = c.t1, R0 = Math.abs(e - sl), g = Math.abs(tp - e) / R0;
    if (!(R0 > 0)) continue;
    const row = { nm, dir: sg, e, R0, g, t: c.opened, kind: c.kind, eng: c.R, engRes: c.res, opened: c.opened, xt: c.xt, d: Math.floor(c.opened / 86400000), age: c.age };
    // oʻynatish: i0 (toʻldirilish shami) da faqat SL tekshiriladi (konservativ)
    const out = {}; for (const N of Ns) out[N] = null;
    let st = null; // {res,at}
    for (let k = 0, j = i0; j < raw.length && k <= 1440; j++, k++) {
      const b = raw[j], hiF = (b.h - e) * sg, loF = (b.l - e) * sg, adv = sg > 0 ? loF : -((b.h - e) * 1) * (-1);
      const worst = sg > 0 ? (b.l - e) : (e - b.h), best = sg > 0 ? (b.h - e) : (e - b.l);
      if (!st) {
        if (worst <= -R0) { st = { res: 'sl', k }; }
        else if (k > 0 && best >= g * R0) { st = { res: 'tp', k }; }
        else if (k === 0 && best >= g * R0 && false) { st = { res: 'tp', k }; }
      }
      for (const N of Ns) if (out[N] == null) {
        if (st) out[N] = st.k < N || (st.k === N) ? st.res : null;
        if (out[N] == null && k + 1 >= N) { out[N] = { mark: (b.c - e) * sg }; }
      }
      if (st && Ns.every(N => out[N] != null)) break;
    }
    row.out = {};
    for (const N of Ns) {
      const o = out[N]; if (o == null) continue;
      let R; if (o === 'sl') R = -1; else if (o === 'tp') R = g; else R = Math.max(-1, Math.min(g, o.mark / R0));
      row.out[N] = { res: typeof o === 'string' ? o : (o.mark > 0 ? 'timeW' : 'timeL'), R, Rn: R - SPR / R0 };
    }
    // TP1 qancha vaqtda kelgan (gross), SL qancha vaqtda
    row.tk = st ? st.k : null; row.tres = st ? st.res : null;
    rows.push(row);
  }
}
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const sd = a => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)); };
console.log('nomzod (toʻldirilgan, base):', rows.length, '| spred', SPR, '| turlar', kinds.join(','));
console.log('oʻrt. SL masofasi $', mean(rows.map(r => r.R0)).toFixed(2), '| TP1 masofasi (R) oʻrt.', mean(rows.map(r => r.g)).toFixed(2), '| zararsiz urish (TP1) ≈', pct(1 / (1 + mean(rows.map(r => r.g)))));
console.log('— vaqt chegarasi N daqiqa: TP1 / SL / vaqt (foyda/zarar) | oʻrt. R (spreddan keyin) t | spredsiz —');
for (const N of Ns) {
  const L = rows.map(r => r.out[N]).filter(Boolean), R = L.map(x => x.Rn), Rg = L.map(x => x.R);
  const c = k => L.filter(x => x.res === k).length;
  const t = mean(R) / (sd(R) / Math.sqrt(R.length));
  console.log('N=' + String(N).padStart(4), 'n', L.length, '| TP1', c('tp'), pct(c('tp') / L.length), '| SL', c('sl'), pct(c('sl') / L.length), '| vaqt', c('timeW') + c('timeL'), `(f${c('timeW')}/z${c('timeL')})`, '| R', fx(mean(R)), 't', t.toFixed(2), '| spredsiz', fx(mean(Rg)));
}
// TP1 gacha daqiqalar taqsimoti (G'olib TP1 lar)
const w = rows.filter(r => r.tres === 'tp' && r.tk != null).map(r => r.tk).sort((a, b) => a - b), l = rows.filter(r => r.tres === 'sl').map(r => r.tk).sort((a, b) => a - b);
const q = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : null;
console.log('TP1 gacha daqiqa (gʻolib):', 'n', w.length, 'mediana', q(w, .5), 'p25', q(w, .25), 'p75', q(w, .75), 'p90', q(w, .9), '| ≤15:', w.filter(x => x <= 15).length, '≤30:', w.filter(x => x <= 30).length, '≤60:', w.filter(x => x <= 60).length);
console.log('SL gacha daqiqa (magʻlub):', 'n', l.length, 'mediana', q(l, .5), 'p25', q(l, .25), 'p75', q(l, .75), '| ≤15:', l.filter(x => x <= 15).length, '≤30:', l.filter(x => x <= 30).length, '≤60:', l.filter(x => x <= 60).length);
// yarim yoʻl: TP gacha oʻtgan eng yaxshi (MFE) hisobi: N daqiqa ichida narx TP1 ning necha foiziga yetdi
console.log('— robot (haqiqiy boshqaruv: BE/qisman) natijasi, shu nomzodlarda —');
const E = rows.filter(r => r.eng != null), er = E.map(r => r.eng);
console.log('n', E.length, 'oʻrt. R', fx(mean(er)), 't', (mean(er) / (sd(er) / Math.sqrt(er.length))).toFixed(2), 'TP1/TP2', E.filter(r => r.engRes === 'tp1' || r.engRes === 'tp2').length, 'SL', E.filter(r => r.engRes === 'sl').length, 'vaqt', E.filter(r => r.engRes === 'time').length);
{
  const T = { n: rows.length, spr: SPR, sl: +mean(rows.map(r => r.R0)).toFixed(2), g: +mean(rows.map(r => r.g)).toFixed(2), be: +(1 / (1 + mean(rows.map(r => r.g)))).toFixed(4), caps: [], win: { n: w.length, med: q(w, .5), p25: q(w, .25), p75: q(w, .75), p90: q(w, .9), le15: w.filter(x => x <= 15).length, le30: w.filter(x => x <= 30).length, le60: w.filter(x => x <= 60).length }, loss: { n: l.length, med: q(l, .5), le15: l.filter(x => x <= 15).length, le30: l.filter(x => x <= 30).length, le60: l.filter(x => x <= 60).length } };
  for (const N of Ns) { const L = rows.map(r => r.out[N]).filter(Boolean), R = L.map(x => x.Rn), c = k => L.filter(x => x.res === k).length; T.caps.push({ N, n: L.length, tp: c('tp'), sl: c('sl'), time: c('timeW') + c('timeL'), R: +mean(R).toFixed(3), t: +(mean(R) / (sd(R) / Math.sqrt(R.length))).toFixed(2), Rg: +mean(L.map(x => x.R)).toFixed(3) }); }
  T.eng = { n: E.length, R: +mean(er).toFixed(3), t: +(mean(er) / (sd(er) / Math.sqrt(er.length))).toFixed(2) };
  fs.mkdirSync(__dirname + '/out', { recursive: true });
  fs.writeFileSync(__dirname + '/out/scalp_time.json', JSON.stringify(T));
}
