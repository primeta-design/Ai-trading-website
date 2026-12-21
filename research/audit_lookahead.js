'use strict';
/* Strategiyalar laboratoriyasi detektorlarini «kelajakka qarash» (look-ahead) boʻyicha tekshiruvchi doimiy test.
   Sintetik (urugʻli) narx qatori ustida ishlaydi — tashqi maʼlumot kerak emas:  node research/audit_lookahead.js
   A) KELAJAKNI BUZISH: kesim nuqtasidan keyingi barcha shamlar tasodifiy axlatga almashtiriladi; kesimgacha boʻlgan signallar aynan oʻzgarmasligi shart.
   B) KIRISH SHAMI YOPILISHI: limit signal (kirish narxi `e` bor) berilgan shamning FAQAT yopilishi kirishga eng qarshi tomonga surilsa ham,
      signal oʻsha shamda, oʻsha yoʻnalish va oʻsha kirish narxi bilan qolishi shart — limit buyurtma sham yopilishini bilmaydi.
   Sabab: avval BPR/IFVG/brk/uni/rjb/2022 detektorlari «yopilish zonadan oʻtdimi» deb kirish shamining yopilishiga qarab, shundan keyingina
   zonaga tegdimi deb tekshirgan; bu tarixda yolgʻon «ustunlik» (t≈4) berib, ballga ±10 bonus qoʻshgan. Chiqish kodi 0 — hammasi toza. */
const path = require('path');
const C = require(path.join(__dirname, '..', 'lib', 'strat', 'core.js'));
const { D } = require(path.join(__dirname, '..', 'lib', 'strat', 'det.js'));
const S0 = require(path.join(__dirname, '..', 'lib', 'strat', 'index.js'));

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Oltinga oʻxshash M15 qator: hafta kunlari 24 soat, ogʻir dumli, tebranish klasterlari, ora-sira trend rejimlari
function synth(n, seed) {
  const r = rng(seed), gauss = () => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const out = []; let p = 2000, t = Date.UTC(2024, 0, 1) / 1000, vol = 0.9, drift = 0;
  while (out.length < n) {
    const wd = new Date(t * 1000).getUTCDay();
    if (wd === 6 || (wd === 0 && new Date(t * 1000).getUTCHours() < 22) || (wd === 5 && new Date(t * 1000).getUTCHours() >= 21)) { t += 900; continue; }
    if (r() < 0.004) vol = 0.4 + r() * 1.6;
    if (r() < 0.004) drift = (r() - 0.5) * 0.35;
    const o = p, step = (drift + gauss() * vol) * (1 + (r() < 0.03 ? 2.5 : 0));
    const c = o + step, h = Math.max(o, c) + Math.abs(gauss()) * vol * 0.6, l = Math.min(o, c) - Math.abs(gauss()) * vol * 0.6;
    out.push({ t, o, h, l, c, v: 0 }); p = c; t += 900;
  }
  return out;
}
const mkX = B => C.prep(B, { sym: 'XAUUSD', mode: 'd' });
const sig = s => s ? (s.d + '|' + (s.e != null ? 'L' + Math.round(s.e * 100) : 'M')) : '';
const ids = S0.IDS.filter(id => !S0.CAT[id].v && !S0.CAT[id].p);
const N = +process.env.N || 6000, SEED = +process.env.SEED || 7, PER = +process.env.PER || 14;
const B0 = synth(N, SEED), X0 = mkX(B0), base = {};
for (const id of ids) { const S = []; try { D[id](X0, S); } catch (e) { continue; } base[id] = S; }
let bad = 0;
// A
const cuts = [N * 0.35, N * 0.55, N * 0.8].map(Math.floor), flagA = {};
const gr = rng(99);
for (const cut of cuts) {
  const B2 = B0.map((b, i) => i <= cut ? b : { t: b.t, o: b.o * 1.7 + 13 + gr() * 5, h: b.h * 1.7 + 25 + gr() * 5, l: b.l * 1.7 + 3 + gr() * 5, c: b.c * 1.7 + 13 + gr() * 5, v: 0 });
  const X2 = mkX(B2);
  for (const id of Object.keys(base)) {
    const S = []; try { D[id](X2, S); } catch (e) { (flagA[id] = flagA[id] || { d: 0, t: 0 }).d += 9999; continue; }
    let diff = 0, tot = 0; for (let k = 100; k <= cut; k++) { const a = sig(base[id][k]), b = sig(S[k]); if (a || b) { tot++; if (a !== b) diff++; } }
    if (diff) { const f = flagA[id] = flagA[id] || { d: 0, t: 0 }; f.d += diff; f.t += tot; }
  }
}
console.log('A) kelajakni buzish: ' + (Object.keys(flagA).length ? 'XATO' : 'toza') + ' (' + Object.keys(base).length + ' detektor, ' + cuts.length + ' kesim)');
for (const [id, v] of Object.entries(flagA)) { console.log('   ✗', id.padEnd(14), 'oʻzgargan signal', v.d, '/', v.t); bad++; }
// B
const flagB = []; let nLim = 0;
for (const id of Object.keys(base)) {
  const S = base[id], ks = []; for (let k = 0; k < S.length; k++) if (S[k] && S[k].e != null && k > 150) ks.push(k);
  if (ks.length < 4) continue; nLim++;
  const pick = ks.length <= PER ? ks : Array.from({ length: PER }, (_, j) => ks[Math.floor(j * ks.length / PER)]);
  let gone = 0;
  for (const k of pick) {
    const B2 = B0.slice(); const b = B0[k], d = S[k].d; B2[k] = { t: b.t, o: b.o, h: b.h, l: b.l, c: d > 0 ? b.l : b.h, v: 0 };
    const S2 = []; try { D[id](mkX(B2), S2); } catch (e) { gone++; continue; }
    const q = S2[k]; if (!q || q.d !== S[k].d || q.e == null || Math.abs(q.e - S[k].e) > 1e-6) gone++;
  }
  if (gone) flagB.push([id, pick.length, gone]);
}
console.log('B) kirish shami yopilishi: ' + (flagB.length ? 'XATO' : 'toza') + ' (' + nLim + ' limit detektor)');
for (const [id, n, g] of flagB) { console.log('   ✗', id.padEnd(14), 'tekshirilgan', n, 'yoʻqoldi', g); bad++; }
process.exit(bad ? 1 : 0);
