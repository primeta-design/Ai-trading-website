/* TRADE sahifasi: tepada ikki tab — Day trade va Skalping. Bitta setap kartasi (keyingi zona yoki ochiq savdo), jonli grafik, zona tekshiruvi va qisqa maʼlumot.
   Hamma raqam serverdan (RPC «now»): zonalar bitta, faqat chiqish rejasi har xil — Day trade (SL 50–150 pips, 4 soat) va Skalping (SL 100 pips, 2 soat). */
(() => {
 'use strict';
 const A = window.APP, { S, T, $, esc, put, txt, fold, LS, f2, f0, pip, hm, dhm, dur, money, lot, now, side, MIN } = A;
 const pass = z => !!z && z.n >= 3, cs = s => (s > 0 ? 'buy' : 'sell'), arr = s => (s > 0 ? '▲' : '▼'), dist = x => (S.p != null ? Math.max(0, Math.round((x.L - S.p) * x.s * 10)) : x.d);

 // ---------- umumiy boʻlaklar (Signal sahifasi ham ishlatadi) ----------
 const ZN = [['Trend', 'D1, H4, H1 yoʻnalishi', ['D1', 'H4', 'H1']], ['SMC', 'H1 va M15 tuzilmasi', ['tuzilma', 'BOS', 'order blok']], ['ICT', 'M15 va H1', ['FVG', 'sweep', 'likvidlik']], ['Fibonachchi', 'H1 va H4 chiziqlari', null], ['High / Low', 'eski choʻqqi va tublar', null]], ZK = ['tr', 'smc', 'ict', 'fib', 'snr'];
 /* Halqa: 5 strategiya — 5 boʻlak. Yashil — rozi, kulrang — rozi emas; 3 tadan kam boʻlsa hammasi sariq (kuchsiz zona) */
 function ring(z, c = '') {
  const C = 263.9, g = C / 5, n = z ? z.n : 0, ok = z ? z.ok : [0, 0, 0, 0, 0], lab = z ? T('Tekshiruv {0}/5', n) + ': ' + ZN.map((x, i) => `${T(x[0])} ${ok[i] ? '✓' : '✗'}`).join(', ') : T('Zona tekshirilmagan');
  return `<svg class="ring ${pass(z) ? 'ok' : z ? 'wk' : ''} ${c}" viewBox="0 0 100 100" role="img" aria-label="${esc(lab)}"><title>${esc(lab)}</title>${ok.map((v, i) => `<circle cx="50" cy="50" r="42" pathLength="${C}" stroke-dasharray="${(g - 9).toFixed(1)} 300" stroke-dashoffset="${(-i * g - 4.5).toFixed(1)}" transform="rotate(-90 50 50)" class="${v ? 'y' : ''}"/>`).join('')}<text x="50" y="59">${z ? n : '–'}<tspan>/5</tspan></text></svg>`;
 }
 const words = (z, i) => { const v = z[ZK[i]], P = ZN[i][2]; return P ? P.filter((_, j) => v[j]).map(w => T(w)).join(', ') : v ? (v.includes(' · ') ? v : T(v)) : ''; };
 const chips = z => (z ? `<ul class="zch">${ZN.map((x, i) => `<li class="${z.ok[i] ? 'y' : ''}"><b>${z.ok[i] ? '✓' : '✗'} ${T(x[0])}</b><span>${esc(words(z, i)) || '—'}</span></li>`).join('')}</ul>` : '');
 const tiles = L => `<dl class="tl">${L.map(([a, v, b, c]) => `<div><dt>${a}</dt><dd><button type="button" class="cp ${c || ''}" data-cp="${v == null ? '' : (+v).toFixed(2)}" title="${esc(T('Nusxa olish'))}">${f2(v)}</button><small>${b || ''}</small></dd></div>`).join('')}</dl>`;
 const pp = (a, b) => f0(Math.abs(a - b) * 10) + ' pips';
 const plan = (x, m) => (m === 's' ? { e: x.px, ...x.sc } : { e: x.px, sl: x.sl, t1: x.t1, lk: x.lk, tp: x.tp });
 /* lot, SL va nishondagi pul. lk — foyda qulflangan boʻlsa: SL dagi foyda (pips) */
 const lotLine = (e, sl, tp, lk = null) => { const l = lot(e, sl); if (!l) return `<p class="lt"><a href="#sozlama">${T('Balansni kiriting — lot hisoblanadi')}</a></p>`; const pc = l.pc >= 10 ? Math.round(l.pc) : +l.pc.toFixed(1);
  return `<p class="lt"><span>${T('Lot')} <b class="n">${l.l.toFixed(2)}</b></span><span>${T('SL boʻlsa')} ${lk == null ? `<b class="sell">${money(-l.loss)}</b> (${pc}%)` : `<b class="buy">+${money(l.of(lk))}</b>`}</span><span>${T('Nishonda')} <b class="buy">+${money(l.of(Math.abs(tp - e) * 10 - 2.5))}</b></span></p>${lk == null && l.min && l.pc >= 3 && l.pc >= 2 * S.cfg.risk ? `<p class="wr">${T('Balans kichik: eng kichik lotda ham xavf {0}% — siz tanlagan {1}% dan koʻp. Cent hisob yoki demo maʼqul.', pc, S.cfg.risk)}</p>` : ''}`; };
 /* yangi signal nega berilmayotgani: [sarlavha, izoh] */
 function stopT(st) {
  const u = st.until ? T('Signallar {0} dan keyin ({1}).', dhm(st.until), dur(st.until - now())) : '';
  return st.k === 'closed' ? [T('Bozor yopiq'), u || T('Signallar bozor ochilganda davom etadi.')] : st.k === 'news' ? [T('Yangilik vaqti — kirmang'), T('{0} yangiligi {1} da.', esc(st.cur || 'USD'), hm(st.t)) + ' ' + u] : st.k === 'data' ? [T('Narx kutilmoqda'), T('Server jonli narxni hozircha olmadi.')]
   : [T('Tanaffus — yangi signal yoʻq'), (st.k === 'sun' ? T('Yakshanba kechasi bozor sust.') : st.k === 'brk' ? T('Kunlik tanaffus vaqti.') : /^Juma/.test(st.t || '') ? T('Juma kechqurun yangi signal berilmaydi.') : T('Bayram oldidan yangi signal berilmaydi.')) + ' ' + u];
 }
 const OFF = ['closed', 'off', 'sun', 'brk', 'news', 'data'], isOff = () => !S.d || OFF.includes(S.d.stop.k);
 const SKT = { weak: 'Tekshiruvdan oʻtmadi: 5 strategiyadan {0} tasi rozi edi.', news: 'Kuchli yangilik vaqti edi.', sun: 'Yakshanba kechasi — signal berilmaydigan vaqt.', brk: 'Kunlik tanaffus vaqti edi.', off: 'Bozor yopilishiga yaqin vaqt edi.', closed: 'Bozor yopiq edi.', busy: 'Oldingi savdo hali ochiq edi.', cost: 'Spred juda keng edi.', far: 'Narx sakrab uzoqlashib ketdi.', data: 'Tekshiruv uchun maʼlumot yetmadi.' }, skipT = k => T(SKT[k.k] || SKT.data, k.n);
 /* zonalar: narxga eng yaqin BUY va SELL; asosiysi — tekshiruvdan oʻtganlarining eng yaqini */
 const zones = () => { const l = S.d && S.d.lv; return l ? [l.u[0], l.d[0]].filter(Boolean) : []; }, sel = { d: 0, s: 0 };
 const best = () => { const Z = zones(), P = sel[S.m] && Z.find(x => x.s === sel[S.m]); return P || Z.slice().sort((a, b) => pass(b.z) - pass(a.z) || dist(a) - dist(b))[0] || null; };
 /* kirsa boʻladimi: Day trade 3 daqiqa, skalping 1 daqiqa (kech kirilsa ustunlik kamayadi) */
 const fresh = o => !o.lkd && now() - o.t < (o.m === 's' ? 1 : 3) * MIN, livePips = o => (S.p != null && S.d.live ? Math.round(((S.p - o.e) * o.s * 10 - 2.5) * 10) / 10 : o.now);
 A.UI = { ZN, pass, cs, arr, dist, ring, words, chips, tiles, pp, plan, lotLine, stopT, isOff, skipT, zones, fresh, livePips, loc: m => loc(m) };

 // ---------- setap kartasi ----------
 function bar(o) {   // SL — kirish — qulf — nishon, hozirgi narx
  if (S.p == null) return ''; const d = (S.p - o.e) * o.s, R = Math.abs(o.e - o.sl), D = Math.abs(o.tp - o.e), k = o.t1 != null ? Math.abs(o.t1 - o.e) : null, x = d <= 0 ? 30 * (1 + d / R) : k != null ? (d < k ? 30 + 25 * d / k : 55 + 45 * (d - k) / (D - k)) : 30 + 70 * d / D;
  return `<div class="pb" role="img" aria-label="${esc(T('Hozirgi narx SL va nishon oraligʻida'))}"><i></i>${k != null ? '<u></u>' : ''}<s style="left:${Math.max(1, Math.min(99, x)).toFixed(1)}%"></s><small>SL</small><small style="left:30%">${T('Kirish')}</small>${k != null ? `<small style="left:55%">${T('Qulf')}</small>` : ''}<small class="r">${T('Nishon')}</small></div>`;
 }
 function openCard(o) {
  const f = fresh(o), p = livePips(o);
  return `<div class="hd">${ring(o.z)}<div><h2 class="${cs(o.s)}">${f ? T('{0} — hozir kiring', side(o.s)) : T('{0} {1} — savdo ochiq', side(o.s), f0(o.L))}</h2><p>${f ? T('Zona kesildi. Bozor narxida kiring, SL va nishonni darhol qoʻying.') : o.lkd ? T('Foyda qulflangan: SL {0} da. Nishonni kuting yoki hoziroq yoping.', f2(o.sn)) : T('Yangi kirish uchun kech — keyingi signalni kuting.')}</p></div></div>
   <p class="big"><b class="n ${p == null ? '' : p >= 0 ? 'buy' : 'sell'}">${p == null ? '—' : pip(p)}</b> pips <small>${T('{0} da berildi, eng kechi {1} da yopiladi', hm(o.t), hm(o.end))}</small></p>${bar(o)}
   ${tiles([[T('Kirish'), o.e, ''], [o.lkd ? T('SL (surilgan)') : 'SL', o.sn, (o.lkd ? '+' : '') + pp(o.sn, o.e), o.lkd ? 'buy' : 'sell'], ...(o.lk != null && !o.lkd ? [[T('Qulf narxi'), o.t1, 'SL ' + f2(o.lk), '']] : []), [T('Nishon'), o.tp, pp(o.tp, o.e), 'buy']])}
   ${o.lkd || o.lk == null ? '' : `<p class="nx">${T('Narx {0} ga yetsa, SL ni {1} ga suring — foyda qulflanadi.', f2(o.t1), f2(o.lk))}</p>`}${lotLine(o.e, o.sl, o.tp, o.lkd ? (o.sn - o.e) * o.s * 10 - 2.5 : null)}<a class="btn" href="#signal" data-sig="${o.m}${o.id}">${T('Toʻliq tahlil')}</a>`;
 }
 function waitCard(x, Z) {
  const d = S.d, off = isOff(), st = off ? stopT(d.stop) : null, k = d.skip, ok = pass(x.z), n = dist(x), nm = `${side(x.s)} ${f0(x.L)}`;
  const [h, t, c] = off ? [...st, ''] : k ? [T('{0} kesildi, lekin signal yoʻq', f0(k.L)), skipT(k), ''] : !x.z ? [nm, T('Zona tekshirilmoqda…'), ''] : !ok ? [T('{0} — kuchsiz zona', nm), T('5 strategiyadan {0} tasi rozi. Kamida 3 tasi rozi boʻlmasa, robot signal bermaydi.', x.z.n), '']
   : n <= 100 ? [T('{0} yaqin — yana {1} pips', nm, f0(n)), T('Narx zonani kesib oʻtsa, signal darhol chiqadi. Tayyor turing.'), cs(x.s)] : [T('{0} — kutilmoqda', nm), T(x.s > 0 ? 'Narx yana {0} pips koʻtarilsa, robot signal beradi.' : 'Narx yana {0} pips tushsa, robot signal beradi.', f0(n)), cs(x.s)], P = plan(x, S.m);
  return `<div class="hd">${ring(x.z)}<div><h2 class="${c}">${h}</h2><p>${t}</p></div></div>
   <div class="lvs" role="group" aria-label="${esc(T('Zonani tanlash'))}">${Z.map(q => `<button type="button" data-s="${q.s}" aria-pressed="${q === x}"><b class="${cs(q.s)}">${arr(q.s)} ${side(q.s)} ${f0(q.L)}</b><span>${T('yana {0} pips', f0(dist(q)))}</span>${q.z ? `<em class="${pass(q.z) ? 'y' : 'w'}">${pass(q.z) ? T('ochiq zona') : T('kuchsiz')} ${q.z.n}/5</em>` : ''}</button>`).join('')}</div>
   ${P.sl == null ? '' : `<p class="cap">${ok ? T('Signal chiqsa, reja shunday boʻladi') : T('Tekshiruvdan oʻtsa, reja shunday boʻladi')}</p>${tiles([[T('Kirish'), P.e, x.s > 0 ? 'Buy Stop' : 'Sell Stop'], ['SL', P.sl, pp(P.sl, P.e), 'sell'], ...(P.lk != null ? [[T('Qulf narxi'), P.t1, 'SL ' + f2(P.lk)]] : []), [T('Nishon'), P.tp, pp(P.tp, P.e), 'buy']])}${lotLine(P.e, P.sl, P.tp)}`}`;
 }
 function card() {
  const d = S.d; if (!d) return `<p class="mute ld">${T('Yuklanmoqda…')}</p>`; const o = d.open[S.m]; if (o) return openCard(o); const x = best(), Z = zones(); if (x) return waitCard(x, Z);
  const st = isOff() ? stopT(d.stop) : [T('Hozir ochiq zona yoʻq'), T('Yaqin darajalarga oxirgi 24 soatda tegilgan. Yangisi ochilganda shu yerda chiqadi.')]; return `<div class="hd">${ring(null)}<div><h2>${st[0]}</h2><p>${st[1]}</p></div></div>`;
 }
 // ---------- zona tekshiruvi ----------
 function check() {
  const o = S.d.open[S.m], C = o ? [o] : zones(); if (!C.some(x => x.z)) return ''; const cell = (z, i) => (!z ? '<td>—</td>' : `<td class="${z.ok[i] ? 'y' : ''}"><b>${z.ok[i] ? '✓' : '✗'}</b> <span>${esc(words(z, i)) || '—'}</span></td>`);
  return fold('chk', T('Zona tekshiruvi'), C.filter(x => x.z).map(x => `<span class="${pass(x.z) ? 'y' : 'w'}">${side(x.s)} ${x.z.n}/5</span>`).join(' '), `<p class="mute">${o ? T('Signal paytidagi natija.') : T('Kamida 3 tasi rozi boʻlsa, zona ochiq. Narx kesgan paytda yana tekshiriladi.')}</p><table class="zt"><thead><tr><th scope="col">${T('Strategiya')}</th>${C.map(x => `<th scope="col" class="${cs(x.s)}">${side(x.s)} ${f0(x.L)}</th>`).join('')}</tr></thead><tbody>${ZN.map((q, i) => `<tr><th scope="row">${T(q[0])}<small>${T(q[1])}</small></th>${C.map(x => cell(x.z, i)).join('')}</tr>`).join('')}</tbody><tfoot><tr><th scope="row">${T('Natija')}</th>${C.map(x => `<td class="${pass(x.z) ? 'y' : 'w'}"><b>${x.z ? x.z.n : '–'}/5</b> <span>${pass(x.z) ? T('ochiq zona') : T('kuchsiz')}</span></td>`).join('')}</tr></tfoot></table>`, false);
 }
 // ---------- qisqa maʼlumot ----------
 /* NY vaqti (daqiqa) → shu qurilmadagi soat */
 const loc = m => { const t = now(), n = A.ny(new Date(t)); return hm(t + (((m - n) % 1440 + 1440) % 1440) * 6e4); };
 function info() {
  const d = S.d, R = [], nw = d.stop.k === 'news' ? d.stop : d.news;
  if (nw) R.push([T('Yangilik'), `<b>${dhm(nw.t)}</b> ${esc(nw.title || nw.cur)}. ${T('Signal berilmaydi: {0}–{1}.', hm(nw.t - 60 * MIN), hm(nw.t + 30 * MIN))}`]);
  for (const w of (d.lv && d.lv.wait) || []) R.push([T('Tez orada'), T('{0} yaqinda tegilgan. Qayta tegilmasa, {1} dan keyin zona boʻladi.', f0(w.L), dhm(w.t))]);
  R.push([T('Dam olish'), T('Signal berilmaydi: har kuni {0}–{1}, juma {2} dan keyin, yakshanba kechasi.', loc(960), loc(1085), loc(780))], [T('Yopilish'), S.m === 's' ? T('Narx kirishdan +20 pips yursa, SL foydali tomonga suriladi. Savdo eng koʻpi 2 soat ushlanadi.') : T('Narx kirishdan +30 pips yursa, SL foydali tomonga suriladi. Savdo eng koʻpi 4 soat ushlanadi.')], [T('Muhim'), T('Day trade va Skalping bir xil zonada signal beradi — faqat bittasiga kiring.')]);
  return fold('inf', T('Bilib turing'), nw ? `<span>${T('yangilik {0}', dhm(nw.t))}</span>` : '', `<dl class="kv">${R.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`, false);
 }

 // ---------- jonli grafik ----------
 const TF = { M1: ['1min', 60, 140], M5: ['5min', 300, 130], M15: ['15min', 900, 110], H1: ['1h', 3600, 110] }, G = { c: null, tf: '', at: 0, busy: '', err: '', key: '' };
 const tf = () => { const v = (LS.get('tf') || {})[S.m]; return TF[v] ? v : S.m === 's' ? 'M1' : 'M15'; };
 async function load() {
  const k = tf(); if (G.busy === k) return; G.busy = k;
  try {
   const r = await fetch(`/api/td/time_series?symbol=${encodeURIComponent('XAU/USD')}&interval=${TF[k][0]}&outputsize=500`, { cache: 'no-store', credentials: 'same-origin' }), j = await r.json(); if (!r.ok || j.status === 'error') throw new Error(j.message || r.status); if (k !== tf() || !G.c) return;
   const D = []; for (const v of j.values || []) { const t = Date.parse(String(v.datetime).replace(' ', 'T') + 'Z') / 1e3, o = +v.open, h = +v.high, l = +v.low, c = +v.close; if (t > 0 && o > 0 && h > 0 && l > 0 && c > 0) D.push({ time: t, open: o, high: Math.max(h, o, c), low: Math.min(l, o, c), close: c }); }
   D.sort((a, b) => a.time - b.time); const U = D.filter((b, i) => !i || b.time !== D[i - 1].time); if (!U.length) throw new Error('0'); const nw = G.tf !== k; G.tf = k; G.at = Date.now(); G.err = ''; if (nw) G.c.series.setData([]); G.c.set(U, nw ? TF[k][2] : 0); if (S.lv && Date.now() - S.lv < 5e3) G.c.tick(S.p, now(), TF[k][1]); marks();
  } catch (e) { G.err = T('Grafik maʼlumoti kelmadi — qayta urinilmoqda…'); G.at = Date.now() - 15e3; } finally { G.busy = ''; note(); }
 }
 /* chiziqlar: ochiq savdo — kirish, SL, qulf, nishon va quti; kutilayotgan zona — xuddi shu reja, ikkinchi tomoni — bitta chiziq */
 function marks() {
  if (!G.c || !S.d) return; const o = S.d.open[S.m], x = o ? null : best(), Z = zones(), k = tf(), near = q => dist(q) <= (k === 'M1' || k === 'M5' ? 150 : 1200), key = JSON.stringify([k, S.m, I18N.lang, o ? [o.id, o.sn, o.lkd] : x && [x.L, x.sl, x.tp, near(x)], o ? 0 : Z.map(q => [q.L, near(q)]), G.c.bars.length > 0]); if (G.key === key) return; G.key = key;
  const L = []; let r = null, P = null;
  if (o) { P = o; L.push({ p: o.e, c: 'cob', t: T('Kirish'), w: 2 }, { p: o.sn, c: o.lkd ? 'buy' : 'sell', t: 'SL', w: 2 }); if (!o.lkd && o.lk != null) L.push({ p: o.t1, c: 'buy', t: T('Qulf'), d: 1 }); L.push({ p: o.tp, c: 'buy', t: T('Nishon'), w: 2 }); r = [Math.min(o.e, o.sn, o.t1 == null ? o.e : o.t1), Math.max(o.e, o.sn, o.t1 == null ? o.e : o.t1)]; G.c.box({ t: Math.floor(o.t / 1e3 / TF[k][1]) * TF[k][1], e: o.e, sl: o.lkd ? null : o.sl, tp: o.tp }); G.c.marks([{ time: Math.floor(o.t / 1e3 / TF[k][1]) * TF[k][1], position: o.s > 0 ? 'belowBar' : 'aboveBar', color: o.s > 0 ? 'buy' : 'sell', shape: o.s > 0 ? 'arrowUp' : 'arrowDown', text: side(o.s) }]); }
  else {
   G.c.marks([]); if (x) { P = plan(x, S.m); L.push({ p: P.e, c: cs(x.s), t: `${side(x.s)} ${f0(x.L)}`, w: 2 }); if (P.sl != null) { L.push({ p: P.sl, c: 'sell', t: 'SL', d: 1 }); L.push({ p: P.tp, c: 'buy', t: T('Nishon'), d: 1 }); G.c.box({ e: P.e, sl: P.sl, tp: P.tp, dim: 1 }); } } else G.c.box(null);
   for (const q of Z) { if (q !== x) L.push({ p: q.px, c: cs(q.s), t: `${side(q.s)} ${f0(q.L)}`, d: 1 }); if (near(q)) r = r ? [Math.min(r[0], q.px), Math.max(r[1], q.px)] : [q.px, q.px]; }
  }
  G.c.lines(L); G.c.range(r); setTimeout(edge, 60);
 }
 /* zona grafikdan tashqarida boʻlsa — chetda koʻrsatiladi */
 function edge() {
  const h = $('chart').clientHeight, Z = S.d && !S.d.open[S.m] ? zones() : [], f = (e, q) => { const y = q && G.c ? G.c.y(q.px) : null, out = q && G.c && G.c.bars.length && (y == null || y < 4 || y > h - 34); e.hidden = !out; if (out) txt(e, `${arr(q.s)} ${side(q.s)} ${f0(q.L)} · ${T('yana {0} pips', f0(dist(q)))}`); };
  f($('chu'), Z.find(q => q.s > 0)); f($('chd'), Z.find(q => q.s < 0));
 }
 function note() { txt($('chm'), G.err || (!G.c || !G.c.bars.length ? T('Grafik yuklanmoqda…') : S.d && S.d.stop.k === 'closed' ? T('Bozor yopiq') : '')); }
 function chart() {
  if (!G.c) { if (!window.LightweightCharts) { G.err = T('Grafik yuklanmadi — sahifani yangilang.'); return note(); } G.c = A.CH.mk($('chart'), { count: () => (G.tf ? TF[G.tf][1] : 0), wheel: true }); G.c.chart.timeScale().subscribeVisibleLogicalRangeChange(() => edge()); }
  for (const b of $('tfs').children) b.setAttribute('aria-pressed', String(b.textContent === tf()));
  const live = S.d && S.d.stop.k !== 'closed'; if (G.tf !== tf() || Date.now() - G.at > (live ? (tf() === 'M1' ? 2e4 : 3e4) : 6e5)) load(); marks(); edge(); note();
 }

 // ---------- sahifa ----------
 function render() {
  put($('card'), card()); for (const b of $('mode').children) b.setAttribute('aria-pressed', String(b.dataset.m === S.m)); if (!S.d) return;
  put($('more'), check() + info()); chart();
 }
 A.VIEW.trade = { open: () => { G.key = ''; }, render, tick: p => { if (G.c && G.tf) G.c.tick(p, now(), TF[G.tf][1]); put($('card'), card()); edge(); }, close: () => full(false) };
 $('mode').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) location.hash = b.dataset.m === 's' ? '#skalping' : '#day'; });
 $('tfs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; LS.set('tf', { ...(LS.get('tf') || {}), [S.m]: b.textContent }); G.key = ''; chart(); });
 $('card').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; sel[S.m] = +b.dataset.s; G.key = ''; render(); const q = $('card').querySelector(`[data-s="${b.dataset.s}"]`); if (q) q.focus(); });
 const full = on => { document.body.classList.toggle('full', on); $('full').setAttribute('aria-pressed', String(on)); setTimeout(edge, 80); };
 $('full').addEventListener('click', () => full(!document.body.classList.contains('full'))); addEventListener('keydown', e => { if (e.key === 'Escape') full(false); });
 /* narx ustiga bosilsa — MT5 ga qoʻyish uchun nusxa olinadi */
 document.addEventListener('click', async e => { const b = e.target.closest('[data-cp]'); if (!b || !b.dataset.cp) return; try { await navigator.clipboard.writeText(b.dataset.cp); b.classList.add('dn'); setTimeout(() => b.classList.remove('dn'), 1200); } catch (x) { } });
})();
