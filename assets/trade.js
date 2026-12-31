/* TRADE sahifasi: tepada ikki tab — Day trade va Skalping. Bitta setap kartasi (keyingi zona yoki ochiq savdo), jonli grafik (hamma strategiya va indikator bilan — layers.js, faqat maʼlumot), zona tekshiruvi va qisqa maʼlumot.
   Hamma raqam serverdan (RPC «now»): zonalar bitta, faqat chiqish rejasi har xil — Day trade (SL 50–150 pips, 4 soat) va Skalping (SL 100 pips, 2 soat).
   Grafik bitta: AI sahifasi ochilganda oʻsha yerga koʻchadi (A.BD) — u yerda taymfreym va qatlamlar alohida eslab qolinadi, boshida faqat AI chizmalari yoqilgan. */
(() => {
 'use strict';
 const A = window.APP, IND = window.IND, { S, T, $, esc, put, txt, fold, LS, rpc, f2, f0, pip, hm, hms, dhm, dur, money, lot, now, side, MIN } = A;
 const pass = z => !!z && z.n >= 3, cs = s => (s > 0 ? 'buy' : 'sell'), arr = s => (s > 0 ? '▲' : '▼'), dist = x => (S.p != null ? Math.max(0, Math.round((x.L - S.p) * x.s * 10)) : x.d);

 // ---------- umumiy boʻlaklar (Signal sahifasi ham ishlatadi) ----------
 const ZN = [['Trend', 'D1, H4, H1 yoʻnalishi', ['D1', 'H4', 'H1']], ['SMC', 'H1 va M15 tuzilmasi', ['tuzilma', 'BOS', 'order blok']], ['ICT', 'M15 va H1', ['FVG', 'sweep', 'likvidlik']], ['Fibonachchi', 'H1 va H4 chiziqlari', null], ['High / Low', 'eski choʻqqi va tublar', null]], ZK = ['tr', 'smc', 'ict', 'fib', 'snr'], ZI = ['Trend', 'Kuchli zona', 'M5 burilishi'];
 /* Halqa: zona — 5 strategiya (5 boʻlak), AI signali — 3 sabab (3 boʻlak). Yashil — rozi, kulrang — rozi emas; 3 tadan kam boʻlsa hammasi sariq (kuchsiz) */
 function ring(z, c = '') {
  const ok = z ? z.ok : [0, 0, 0, 0, 0], N = ok.length, C = 263.9, g = C / N, n = z ? z.n : 0, lab = z ? T(N === 3 ? 'Tasdiq {0}/3' : 'Tekshiruv {0}/5', n) + ': ' + (N === 3 ? ZI : ZN.map(x => x[0])).map((x, i) => `${T(x)} ${ok[i] ? '✓' : '✗'}`).join(', ') : T('Zona tekshirilmagan');
  return `<svg class="ring ${pass(z) ? 'ok' : z ? 'wk' : ''} ${c}" viewBox="0 0 100 100" role="img" aria-label="${esc(lab)}"><title>${esc(lab)}</title>${ok.map((v, i) => `<circle cx="50" cy="50" r="42" pathLength="${C}" stroke-dasharray="${(g - 9).toFixed(1)} 300" stroke-dashoffset="${(-i * g - 4.5).toFixed(1)}" transform="rotate(-90 50 50)" class="${v ? 'y' : ''}"/>`).join('')}<text x="50" y="59">${z ? n : '–'}<tspan>/${N}</tspan></text></svg>`;
 }
 const words = (z, i) => { const v = z[ZK[i]], P = ZN[i][2]; return P ? P.filter((_, j) => v[j]).map(w => T(w)).join(', ') : v ? (v.includes(' · ') ? v : T(v)) : ''; };
 const chips = z => (z ? `<ul class="zch">${ZN.map((x, i) => `<li class="${z.ok[i] ? 'y' : ''}"><b>${z.ok[i] ? '✓' : '✗'} ${T(x[0])}</b><span>${esc(words(z, i)) || '—'}</span></li>`).join('')}</ul>` : '');
 const tiles = (L, k = '') => `<dl class="tl ${k}">${L.map(([a, v, b, c]) => `<div><dt>${a}</dt><dd><button type="button" class="cp ${c || ''}" data-cp="${v == null ? '' : (+v).toFixed(2)}" title="${esc(T('Nusxa olish'))}">${f2(v)}</button><small>${b || ''}</small></dd></div>`).join('')}</dl>`;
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

 // ---------- AI signali (lib/idea.js): 3 sabab, foiz, isbot va natija — Trade, Signallar va AI sahifalarida bir xil koʻrinadi ----------
 const PF = [['n', 'tarixda zararli'], ['', 'isbot yoʻq'], ['o', 'isbot kuchsiz'], ['y', 'isbotlangan']], SRC = { b: 'bot topdi', c: 'suhbatdan', s: 'SMC rejasi' }, DEAD = { exp: 'Sharti vaqtida bajarilmadi.', gone: 'Narx kirish sharti bajarilmasdan nishonga yetdi.', brk: 'SL narxi kirishdan oldin buzildi.', new: 'Oʻrniga yangi gʻoya berildi.' };
 const ist = r => (r.st === 'wait' ? ['o', 'Kutilmoqda'] : r.st === 'open' ? (r.lkd ? ['y', 'Foyda qulflangan'] : ['o', 'Savdo ochiq']) : r.p == null ? ['w', 'Kirilmadi'] : r.p > 0 ? ['y', 'Ishladi'] : ['n', 'Ishlamadi']), okT = r => { const n = r.z ? r.z.n : 0; return [n === 3 ? 'y' : 'w', T(n === 3 ? 'Tasdiqlandi {0}/3' : r.st === 'wait' ? 'Tasdiq {0}/3' : 'Tasdiqlanmadi {0}/3', n)]; };
 /* h — [foydada %, kerak %, nechta savdo, isbot 0–3] */
 const isb = h => (h ? `<em class="st ${PF[h[3]][0]}">${T(PF[h[3]][1])}</em>` : ''), pct = (h, x = isb(h)) => (h ? `<div class="pc"><p><b class="n ${h[3] > 1 ? 'buy' : h[3] ? '' : 'sell'}">${h[0]}%</b> ${T('foydada')}<span>${T('kerak {0}%', h[1])}</span>${x}</p><div class="pcb" aria-hidden="true"><i style="width:${h[0]}%"></i><s style="left:${h[1]}%"></s></div><small>${T('2024-yildan beri shunday {0} savdo, spred bilan', f0(h[2]))}</small></div>` : `<p class="mute">${T('Tarixiy foiz hisoblanmoqda…')}</p>`);
 /* kirish sharti */
 const trg = r => [r.zn && !r.zt && r.st === 'wait' ? T('Avval narx {0}–{1} zonasiga yetsin.', f2(r.zn[0]), f2(r.zn[1])) : '', r.kd === 'm5' ? T(r.s > 0 ? 'M5 shami {0} dan yuqorida yopilsa — kirish.' : 'M5 shami {0} dan pastda yopilsa — kirish.', f2(r.L)) : r.kd === 'lim' ? T('Narx {0} ga yetsa — kirish.', f2(r.L)) : r.kd === 'stp' ? T(r.s > 0 ? 'Narx {0} dan yuqoriga yorib oʻtsa — kirish.' : 'Narx {0} dan pastga yorib oʻtsa — kirish.', f2(r.L)) : T('Kirish — hozir, bozor narxida.')].filter(Boolean).join(' ');
 const why3 = r => { const z = r.z; if (!z) return ''; const [a, b, k] = z.zn || [null, null, 0], D = [T('{0}/4 taymfreym {1} tomonda', z.al, side(r.s)), a == null ? T('narx yonida kuchli zona yoʻq') : `${b == null ? f2(a) : f2(a) + '–' + f2(b)} · ${T('9 strategiyadan {0} tasi rozi', k)}`, T(z.ok[2] ? 'M5 shu tomonga burildi' : 'hali burilmagan')]; return `<ul class="y3">${ZI.map((n, i) => `<li class="${z.ok[i] ? 'y' : ''}"><b>${z.ok[i] ? '✓' : '✗'}</b><span>${T(n)}<small>${D[i]}</small></span></li>`).join('')}</ul>`; };
 /* qisqasi — bitta qatorda (karta uchun); toʻliq izohi — why3 (Signallar sahifasi) */
 const why1 = r => (r.z ? `<p class="y1">${ZI.map((n, i) => `<span class="${r.z.ok[i] ? 'y' : ''}"><b>${r.z.ok[i] ? '✓' : '✗'}</b> ${T(n)}${i === 0 ? ` ${r.z.al}/4` : i === 1 ? ` ${(r.z.zn && r.z.zn[2]) || 0}/9` : ''}</span>`).join('')}</p>` : '');
 function idea(r) {
  const w = r.st === 'wait', p = r.st === 'open' ? livePips(r) : r.p, [c, t] = ist(r), [c2, t2] = okT(r);
  return `<section class="idc ${cs(r.s)}"><div class="idh"><p><b class="${cs(r.s)}">${arr(r.s)} ${side(r.s)} ${f2(r.e)}</b><small>AI signal · ${T(SRC[r.src])}</small></p>${p == null ? '' : `<b class="n ${p > 0 ? 'buy' : 'sell'}">${pip(p)}<small> pips</small></b>`}</div><p class="ids"><em class="st ${c}">${T(t)}</em><em class="st ${c2}">${t2}</em>${isb(r.h)}</p>${w ? `<p>${trg(r)} <span class="mute">${T('{0} gacha kutiladi.', new Date(r.exp).toDateString() === new Date(now()).toDateString() ? hm(r.exp) : dhm(r.exp))}</span></p>` : DEAD[r.res] ? `<p class="mute">${T(DEAD[r.res])}</p>` : ''}
   ${tiles([[T('Kirish'), r.e, ''], [r.lkd && r.st === 'open' ? T('SL (surilgan)') : 'SL', r.st === 'open' ? r.sn : r.sl, pp(r.st === 'open' ? r.sn : r.sl, r.e), r.lkd ? 'buy' : 'sell'], [T('Nishon'), r.tp, pp(r.tp, r.e), 'buy']], 't3')}${r.st === 'open' && !r.lkd && r.lk != null ? `<p class="nx">${T('Narx {0} ga yetsa, SL ni {1} ga suring — foyda qulflanadi.', f2(r.t1), f2(r.lk))}</p>` : ''}${pct(r.h, '')}${why1(r)}</section>`;
 }
 const ideas = () => (S.d && S.d.a && S.d.a.L) || [], ideaOn = () => { const L = ideas().filter(r => r.ow && r.st === 'open'); return L.find(r => r.src === 'b') || L[0] || null; };
 Object.assign(A.UI, { idea, ideas, ideaOn, ist, okT, pct, trg, why3, DEAD, SRC });
 /* «AI signal» boʻlimi (Skalping): hozir BUY va SELL uchun 3 sababdan qaysilari bor; ochiq va kutilayotgan gʻoyalar */
 function aiSig() {
  const a = S.d.a; if (S.m !== 's' || !a) return ''; const v = a.v, L = ideas().filter(r => r.ow && r.st !== 'closed'), X = v && [v.b, v.s], n = x => x.ok[0] + x.ok[1] + x.ok[2], cell = (x, i) => { const y = x.ok[i], [t, u] = [[x.al + '/4', ''], [y ? x.z[2] + '/9' : '', x.z ? `${f0(x.z[0])}–${f0(x.z[1])}` : '—'], [y ? T('bor') : '', y ? '' : x.g ? `${x.s > 0 ? '>' : '<'} ${f2(x.g)}` : '—']][i]; return `<td class="${y ? 'y' : ''}"><b>${y ? '✓' : '✗'}</b>${t ? ` <span>${t}</span>` : ''}${u ? `<small>${u}</small>` : ''}</td>`; }, sub = ['M15, H1, H4, D1', '9 strategiyadan 5+ tasi', 'M5 shami yopilishi'];
  return fold('ais', 'AI signal', X ? X.map(x => `<span class="${n(x) === 3 ? 'y' : ''}">${side(x.s)} ${n(x)}/3</span>`).join(' ') : '', `${L.map(idea).join('')}<p>${T('Uch sabab bir tomonda birga kelsa, bot signal beradi — shu yerda va Telegramda.')}</p>${X ? `<table class="zt"><thead><tr><th scope="col">${T('Sabab')}</th>${X.map(x => `<th scope="col" class="${cs(x.s)}">${arr(x.s)} ${side(x.s)}</th>`).join('')}</tr></thead><tbody>${ZI.map((t, i) => `<tr><th scope="row">${T(t)}<small>${T(sub[i])}</small></th>${X.map(x => cell(x, i)).join('')}</tr>`).join('')}</tbody><tfoot><tr><th scope="row">${T('Natija')}</th>${X.map(x => `<td class="${n(x) === 3 ? 'y' : 'w'}"><b>${n(x)}/3</b><small>${T(n(x) === 3 ? 'signal' : 'kutilmoqda')}</small></td>`).join('')}</tr></tfoot></table>` : ''}${pct(a.h)}<a class="btn" href="#signal" data-flt="a">${T('AI signallari natijasi')}</a>`, true);
 }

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
 const XT = [['SNR', 'bir necha marta qaytgan narx', 'snr'], ['Trend chizigʻi', 'tegishlari bilan', 'tl'], ['Flat', 'oraliq cheti, retest joyi', 'flat']];
 function check() {
  const o = S.d.open[S.m], C = o ? [o] : zones(); if (!C.some(x => x.z)) return ''; const X = o || !(Q.v && Q.v.xz) ? null : C.map(x => Q.v.xz.find(y => y.L === x.L) || {}), cell = (z, i) => (!z ? '<td>—</td>' : `<td class="${z.ok[i] ? 'y' : ''}"><b>${z.ok[i] ? '✓' : '✗'}</b> <span>${esc(words(z, i)) || '—'}</span></td>`);
  return fold('chk', T('Zona tekshiruvi'), C.filter(x => x.z).map(x => `<span class="${pass(x.z) ? 'y' : 'w'}">${side(x.s)} ${x.z.n}/5</span>`).join(' '), `<p class="mute">${o ? T('Signal paytidagi natija.') : T('Kamida 3 tasi rozi boʻlsa, zona ochiq. Narx kesgan paytda yana tekshiriladi.')}</p><table class="zt"><thead><tr><th scope="col">${T('Strategiya')}</th>${C.map(x => `<th scope="col" class="${cs(x.s)}">${side(x.s)} ${f0(x.L)}</th>`).join('')}</tr></thead><tbody>${ZN.map((q, i) => `<tr><th scope="row">${T(q[0])}<small>${T(q[1])}</small></th>${C.map(x => cell(x.z, i)).join('')}</tr>`).join('')}</tbody><tfoot><tr><th scope="row">${T('Natija')}</th>${C.map(x => `<td class="${pass(x.z) ? 'y' : 'w'}"><b>${x.z ? x.z.n : '–'}/5</b> <span>${pass(x.z) ? T('ochiq zona') : T('kuchsiz')}</span></td>`).join('')}</tr></tfoot></table>${X ? `<table class="zt"><caption>${T('Qoʻshimcha — hisobga kirmaydi')}</caption><tbody>${XT.map(([n, i, k]) => `<tr><th scope="row">${window.TXT[n] ? T(n) : n}<small>${T(i)}</small></th>${X.map(x => `<td class="${x[k] ? 'y' : ''}"><b>${x[k] ? '✓' : '✗'}</b> <span>${esc(x[k]) || '—'}</span></td>`).join('')}</tr>`).join('')}</tbody></table><p class="mute">${T('20 yillik sinovda bular aniqlikni barqaror oshirmadi, shuning uchun signalga qoʻshilmagan.')}</p>` : ''}`, false);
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

 // ---------- koʻrinish maʼlumoti (RPC «scan», lib/scan.js): trend, indikatorlar, eski choʻqqi va tublar, SMC rejasi, hozir signal berayotgan strategiyalar. Faqat maʼlumot ----------
 const STN = { proven: ['y', 'isbotlangan'], maybe: ['o', 'istiqbolli'], none: ['', 'ustunligi yoʻq'], bad: ['n', 'zararli'], few: ['', 'savdo kam'], na: ['', 'sinab boʻlmaydi'] }, chip = s => { const [c, t] = STN[s] || ['', s]; return `<em class="st ${c}">${T(t)}</em>`; }, RR = v => (Math.abs(v) < .005 ? '' : v > 0 ? '+' : '−') + Math.abs(v).toFixed(2) + 'R';
 A.UI.chip = chip; A.UI.RR = RR;
 const Q = { v: null, m: '', nx: 0, busy: false }, ar = v => (v == null ? '<i>–</i>' : v > 0 ? '<i class="buy">▲</i>' : v < 0 ? '<i class="sell">▼</i>' : '<i>●</i>');
 async function scan() {
  if (Q.busy || (Q.m === S.m && Date.now() < Q.nx)) return; Q.busy = true; const m = S.m;
  try { const r = await rpc('scan', { m }); Q.v = r; Q.m = m; Q.nx = Date.now() + (S.d && S.d.stop.k === 'closed' ? 12e4 : 2e4); } catch (e) { Q.nx = Date.now() + 1e4; Q.m = m; } finally { Q.busy = false; if (S.tab === 'trade' || ai()) { G.key = ''; ai() ? chart() : render(); if (G.l) G.l.kick(); } }
 }
 /* grafikdagi SMC rejasi: holati, tasdigʻi va tarixdagi foizi (grafik ostida) */
 const PS = { wait: 'narx OTE zonasiga qaytishi kutilmoqda', zone: 'narx OTE zonasida, M1 da CHoCH kutilmoqda', go: 'M1 da CHoCH chiqdi', pending: 'M1 da CHoCH chiqdi, narx biroz uzoqlashdi' }, SOK = ['go', 'pending', 'zone', 'wait'];
 const cap = x => x[0].toUpperCase() + x.slice(1);
 function smcNote() { const P = smcPlan(), x = P && S.d.a && S.d.a.smc, e = $('chp'), z = x && x.s === P.d && x.z, h = z && x.h; e.hidden = !P; if (P) put(e, `<b class="${cs(P.d)}">SMC ${arr(P.d)} ${side(P.d)} ${f2(P.e)}</b> ${z ? `<em class="st ${z.n === 3 ? 'y' : 'w'}">${T(z.n === 3 ? 'Tasdiqlandi {0}/3' : 'Tasdiqlanmadi {0}/3', z.n)}</em> ` : ''}${cap(T(PS[P.st]))}. ${z && !z.al ? T('Trendga qarshi: 4 ta taymfreym ham boshqa tomonda.') + ' ' : ''}${h ? T('Tarixda shunday savdolarning {0}% i foydada, kerak {1}%.', h[0], h[1]) : ''}`); }
 function sigs() {
  const v = Q.v, L = v && Q.m === S.m && v.sig; if (!L) return ''; const O = { proven: 0, maybe: 1, none: 2, few: 3, bad: 4 }, k = S.m === 's' ? 'M5' : 'M15', n = S.m === 's' ? 4 : 3;
  const col = d => { const A1 = L.filter(x => x.d === d).sort((a, b) => (O[a.st] ?? 9) - (O[b.st] ?? 9) || b.a - a.a); return `<div><h3 class="${cs(d)}">${arr(d)} ${side(d)} ${A1.length}</h3>${A1.length ? `<ul class="sl">${A1.map(x => `<li><b>${esc(x.n)}</b>${['proven', 'maybe', 'bad'].includes(x.st) ? chip(x.st) : ''}</li>`).join('')}</ul>` : `<p class="mute">${T('hozircha yoʻq')}</p>`}</div>`; }, c = d => L.filter(x => x.d === d).length;
  return fold('sig', T('Strategiyalar hozir'), `<span class="buy">▲ ${c(1)}</span><span class="sell">▼ ${c(-1)}</span>`, `<p class="mute">${T('Oxirgi {0} ta {1} shamda signal bergan strategiyalar. Belgisi yoʻqlarining tarixda ustunligi yoʻq. Faqat maʼlumot — robot bularga qarab kirmaydi.', n, k)}</p><div class="two">${col(1)}${col(-1)}</div>`, false);
 }
 function inds() {
  const v = Q.v; if (!v || !v.tf) return ''; const ks = Object.keys(TF), c = tf(), D = IND.DEF, at = (k, i) => { const x = v.tf[k]; return !x ? null : i === 't' ? x.t : i === 's' ? x.s : x.v ? x.v[i] : null; }, cnt = k => { const a = D.map((_, i) => at(k, i)); return [a.filter(x => x > 0).length, a.filter(x => x < 0).length]; }, [b, s] = cnt(c);
  const row = (n, i) => `<tr><th scope="row">${n}</th>${ks.map(k => `<td${k === c ? ' class="cur"' : ''}>${ar(at(k, i))}</td>`).join('')}</tr>`, G1 = { t: T('Trend'), m: T('Tezlik'), p: T('Narx joylashuvi') };
  return fold('ind', T('Indikatorlar'), `<span>${c}</span><span class="buy">▲ ${b}</span><span class="sell">▼ ${s}</span>`, `<table class="mx"><thead><tr><td></td>${ks.map(k => `<th scope="col"${k === c ? ' class="cur"' : ''}>${k}</th>`).join('')}</tr></thead><tbody>${row(T('Tuzilma (BOS, CHoCH)'), 's')}${['t', 'm', 'p'].map(g => `<tr class="gr"><th scope="rowgroup" colspan="${ks.length + 1}">${G1[g]}</th></tr>` + D.map((d, i) => (d[2] === g ? row(d[1], i) : '')).join('')).join('')}</tbody><tfoot><tr><th scope="row">${T('Jami')}</th>${ks.map(k => { const [x, y] = cnt(k); return `<td${k === c ? ' class="cur"' : ''}><i class="buy">▲${x}</i><i class="sell">▼${y}</i></td>`; }).join('')}</tr></tfoot></table><p class="mute">${T('▲ oʻsish, ▼ tushish, ● neytral. Oxirgi yopilgan sham boʻyicha hozirgi holat — bashorat emas.')}</p>`, false);
 }

 // ---------- jonli grafik ----------
 const TF = { M1: ['1min', 60, 170], M5: ['5min', 300, 160], M15: ['15min', 900, 150], H1: ['1h', 3600, 140], H4: ['4h', 14400, 130], D1: ['1day', 86400, 130] }, G = { c: null, l: null, tf: '', at: 0, busy: '', err: '', key: '', h: null };
 const seen = () => Math.max(50, Math.min(TF[tf()][2], Math.round(($('chart').clientWidth - 70) / 5)));   // boshida koʻrinadigan shamlar soni
 const ai = () => S.tab === 'ai', vw = () => (ai() ? 'a' : S.m), tf = () => { const k = vw(), v = (LS.get('tf') || {})[k]; return TF[v] ? v : k === 's' ? 'M1' : k === 'a' ? 'H1' : 'M15'; };
 /* qatlamlar: [kalit, nom, izoh] — tugmalar ham legenda, ham yoqib-oʻchirish */
 const LY = [['tr', 'Trend', 'trend chizigʻi: 1, 2, 3 — nechanchi tegish, yorilgani va retest'], ['snr', 'SNR', 'narx kamida 3 marta qaytgan joylar, × — necha marta'], ['flat', 'Flat', 'yon oraliq: yorilish tomoni va retest'], ['smc', 'SMC', 'BOS, CHoCH, order blok (OB)'], ['ict', 'ICT', 'FVG, sweep, teng choʻqqi va tublar (EQH, EQL)'], ['fib', 'Fibonachchi', 'oxirgi impuls: OTE zonasi (0.618–0.79), 0, 0.5 va 1.0'], ['hl', 'High / Low', 'kechagi (PDH, PDL), oʻtgan haftadagi (PWH, PWL), sessiya va H1/H4 choʻqqi va tublari'], ['pl', 'SMC rejasi', 'M1 va M5 da, robot zonasi uzoqda boʻlganda: kirish, SL va TP1–TP3, tasdigʻi va tarixdagi foizi. Tasdiqlanmagani kulrang'], ['ema', 'EMA', ''], ['vwap', 'VWAP', 'kun boshidan oʻrtacha narx'], ['bb', 'Bollinger', '20, 2'], ['st', 'Supertrend', '10, 3'], ['rsi', 'RSI', '14'], ['macd', 'MACD', '12, 26, 9']];
 const LA = [['ai', 'AI chizmalari', 'oxirgi javobdagi chiziq va zonalar'], ['rz', 'Robot zonalari', 'BUY va SELL zonasi, kirish, SL va nishon'], ...LY.filter(x => x[0] !== 'pl')], DR = { items: [], hot: null, id: 0, fit: 0 };   // LA, DR — AI sahifasidagi grafik
 const ON = { ...Object.fromEntries(LY.map(x => [x[0], 1])), ...(LS.get('ly') || {}) }, OA = { ai: 1, ...(LS.get('la') || {}) }, on = k => !!(ai() ? OA : ON)[k], near = q => { const k = tf(); return dist(q) <= (k === 'M1' || k === 'M5' ? 150 : k === 'M15' || k === 'H1' ? 1200 : 1e4); };
 /* grafikdagi savdo: robotniki, Skalpingda u boʻlmasa — ochiq AI signali */
 const onCh = () => S.d.open[S.m] || (S.m === 's' && !ai() ? ideaOn() : null);
 /* SMC rejasi faqat M1 va M5 da, hali yaroqli boʻlsa (eskirgan yoki kuchsizi chizilmaydi) va robotning oʻz zonasi uzoqda, savdosi yoʻq boʻlganda chiziladi — ikki reja aralashmasin */
 const smcPlan = () => { const k = tf(), P = Q.v && Q.v.pl; return P && SOK.includes(P.st) && !ai() && ON.pl && (k === 'M1' || k === 'M5') && S.d && !onCh() && !zones().some(near) ? P : null; };
 const LN = { AsH: 'Osiyo High', AsL: 'Osiyo Low', LoH: 'London High', LoL: 'London Low' };
 async function load() {
  const k = tf(); if (G.busy === k) return; G.busy = k;
  try {
   const r = await fetch(`/api/td/time_series?symbol=${encodeURIComponent('XAU/USD')}&interval=${TF[k][0]}&outputsize=500`, { cache: 'no-store', credentials: 'same-origin' }), j = await r.json(); if (!r.ok || j.status === 'error') throw new Error(j.message || r.status); if (k !== tf() || !G.c) return;
   const D = []; for (const v of j.values || []) { const t = Date.parse(String(v.datetime).replace(' ', 'T') + (String(v.datetime).length > 10 ? 'Z' : 'T00:00:00Z')) / 1e3, o = +v.open, h = +v.high, l = +v.low, c = +v.close; if (t > 0 && o > 0 && h > 0 && l > 0 && c > 0) D.push({ time: t, open: o, high: Math.max(h, o, c), low: Math.min(l, o, c), close: c, v: +v.volume || 0 }); }
   D.sort((a, b) => a.time - b.time); const U = D.filter((b, i) => !i || b.time !== D[i - 1].time); if (!U.length) throw new Error('0'); const nw = G.tf !== k; G.tf = k; G.at = Date.now(); G.err = ''; if (nw) G.c.series.setData([]); G.c.set(U, nw ? seen() : 0); if (S.lv && Date.now() - S.lv < 5e3) G.c.tick(S.p, now(), TF[k][1]); G.l.calc(); marks();
  } catch (e) { G.err = T('Grafik maʼlumoti kelmadi — qayta urinilmoqda…'); G.at = Date.now() - 15e3; } finally { G.busy = ''; note(); }
 }
 /* chiziqlar: ochiq savdo — kirish, SL, qulf, nishon va quti; kutilayotgan zona — xuddi shu reja, ikkinchi tomoni — bitta chiziq; robot zonasi uzoqda boʻlsa — SMC rejasi (ingichka) */
 function marks() {
  if (!G.c || !S.d) return; const a = ai(), rz = !a || OA.rz, o = rz ? onCh() : null, x = rz && !o ? best() : null, Z = rz ? zones() : [], k = tf(), W = smcPlan(), wh = W && S.d.a && S.d.a.smc && S.d.a.smc.s === W.d ? S.d.a.smc : null, key = JSON.stringify([vw(), k, S.m, I18N.lang, a && [DR.id, OA.ai, G.tf === k], o ? [o.m, o.id, o.sn, o.lkd] : x && [x.L, x.sl, x.tp, near(x)], o ? 0 : Z.map(q => [q.L, near(q)]), W && [W.e, W.sl, W.t, W.st, wh && [wh.z && wh.z.n, wh.h]], G.c.bars.length > 0]); if (G.key === key) return; G.key = key;
  const L = []; let r = null, P = null;
  if (o) { P = o; L.push({ p: o.e, c: 'cob', t: o.m === 'a' ? 'AI ' + T('Kirish') : T('Kirish'), w: 2 }, { p: o.sn, c: o.lkd ? 'buy' : 'sell', t: 'SL', w: 2 }); if (!o.lkd && o.lk != null) L.push({ p: o.t1, c: 'buy', t: T('Qulf'), d: 1 }); L.push({ p: o.tp, c: 'buy', t: T('Nishon'), w: 2 }); r = [Math.min(o.e, o.sn, o.t1 == null ? o.e : o.t1), Math.max(o.e, o.sn, o.t1 == null ? o.e : o.t1)]; G.c.box({ t: Math.floor(o.t / 1e3 / TF[k][1]) * TF[k][1], e: o.e, sl: o.lkd ? null : o.sl, tp: o.tp }); G.c.marks([{ time: Math.floor(o.t / 1e3 / TF[k][1]) * TF[k][1], position: o.s > 0 ? 'belowBar' : 'aboveBar', color: o.s > 0 ? 'buy' : 'sell', shape: o.s > 0 ? 'arrowUp' : 'arrowDown', text: side(o.s) }]); }
  else {
   G.c.marks([]); if (x) { P = plan(x, S.m); L.push({ p: P.e, c: cs(x.s), t: `${side(x.s)} ${f0(x.L)}`, w: 2 }); if (P.sl != null) { L.push({ p: P.sl, c: 'sell', t: 'SL', d: 1 }); L.push({ p: P.tp, c: 'buy', t: T('Nishon'), d: 1 }); G.c.box({ e: P.e, sl: P.sl, tp: P.tp, dim: 1 }); } } else G.c.box(null);
   for (const q of Z) { if (q !== x) L.push({ p: q.px, c: cs(q.s), t: `${side(q.s)} ${f0(q.L)}`, d: 1 }); if (near(q)) r = r ? [Math.min(r[0], q.px), Math.max(r[1], q.px)] : [q.px, q.px]; }
   if (W) { const y = wh && wh.z && wh.z.n === 3 && wh.h && wh.h[3] > 1, a = y ? .9 : .45, g = c => (y ? c : 'mute'), E = G.c.bars.slice(-seen()), hi = Math.max(...E.map(b => b.high)), lo = Math.min(...E.map(b => b.low)), V = [W.e, W.sl, W.t[0]].filter(p => p < hi + .6 * (hi - lo) && p > lo - .6 * (hi - lo));   /* juda uzoq chiziqlar grafikni siqib qoʻymasin */
    L.push({ p: W.e, c: g('cob'), t: wh && wh.z ? `SMC ${wh.z.n}/3${wh.h ? ` · ${wh.h[0]}%` : ''}` : 'SMC ' + T('Kirish'), o: a }, { p: W.sl, c: g('sell'), t: 'SMC SL', o: a }); W.t.forEach((p, i) => { if (p != null) L.push({ p, c: g('buy'), t: 'TP' + (i + 1), d: i > 0, o: a }); });   /* tasdiqlanmagan reja kulrang chiziladi */ if (V.length) r = [Math.min(...V), Math.max(...V)]; }
  }
  if (a && OA.ai && G.tf === k && G.c.bars.length) r = mine(L, r);
  G.c.lines(L); G.c.range(r); setTimeout(edge, 60);
 }
 /* AI chizmalari: narx oʻqidagi yorliqlar, koʻrinadigan narx oraligʻi (juda uzoqdagisi grafikni siqmasin) va vaqt (trend chizigʻi hamda flat boshidan koʻrinsin) */
 function mine(L, r) {
  const B = G.c.bars, E = B.slice(-seen()), hi = Math.max(...E.map(b => b.high)), lo = Math.min(...E.map(b => b.low)), w = .7 * (hi - lo), V = r ? [...r] : [], T0 = [];
  for (const q of DR.hot != null && DR.items[DR.hot] ? [DR.items[DR.hot]] : DR.items.filter(q => !q.o)) { if (q.k === 'l') L.push({ p: q.p, c: q.s > 0 ? 'buy' : q.s < 0 ? 'sell' : 'cob', v: 0 }); V.push(...(q.k === 'l' || q.k === 'm' ? [q.p] : q.k === 't' ? [] : [q.hi, q.lo]).filter(p => p < hi + w && p > lo - w)); if (q.k === 't') T0.push(q.a[0]); else if (q.k === 'b') T0.push(q.t1); }
  if (DR.fit) { DR.fit = 0; G.c.auto(); const n = B.length, m = Math.max(seen(), Math.round($('chart').clientWidth / 3.4)), i = T0.length ? B.findIndex(b => b.time >= Math.min(...T0)) : n, from = Math.max(0, n - m, Math.min(n - seen(), (i < 0 ? n : i) - 8)); G.c.chart.timeScale().setVisibleLogicalRange({ from, to: n + 9 }); }
  return V.length ? [Math.min(...V), Math.max(...V)] : null;
 }
 /* zona grafikdan tashqarida boʻlsa — chetda koʻrsatiladi */
 function edge() {
  const h = $('chart').clientHeight, Z = S.d && !S.d.open[S.m] && (!ai() || OA.rz) ? zones() : [], f = (e, q) => { const y = q && G.c ? G.c.y(q.px) : null, out = q && G.c && G.c.bars.length && (y == null || y < 4 || y > h - 34); e.hidden = !out; if (out) put(e, `${arr(q.s)} ${side(q.s)} ${f0(q.L)}<span> · ${T('yana {0} pips', f0(dist(q)))}</span>`); };
  f($('chu'), Z.find(q => q.s > 0)); f($('chd'), Z.find(q => q.s < 0));
 }
 function note() { txt($('chm'), G.err || (!G.c || !G.c.bars.length ? T('Grafik yuklanmoqda…') : S.d && S.d.stop.k === 'closed' ? T('Bozor yopiq') : '')); }
 /* grafik tepasi: hamma taymfreymda trend (EMA 20/50) — tugmaning oʻzi taymfreymni ochadi */
 function head() {
  const v = Q.v && Q.v.tf, c = tf(), ks = Object.keys(TF); put($('tfs'), ks.map(k => { const d = v && v[k] ? v[k].t : 0; return `<button type="button" data-k="${k}" aria-pressed="${k === c}"${v ? ` title="${esc(`${k}: ${T(d > 0 ? 'trend yuqoriga' : d < 0 ? 'trend pastga' : 'trend yoʻq')}`)}"` : ''}>${k}${v ? ar(d) : ''}</button>`; }).join(''));
  if (!v) return put($('trn'), ''); const u = ks.filter(k => v[k] && v[k].t > 0).length, d = ks.filter(k => v[k] && v[k].t < 0).length, m = Math.max(u, d), s = m < 4 ? 0 : u > d ? 1 : -1;
  put($('trn'), `<b class="${s ? cs(s) : ''}">${s ? arr(s) + ' ' + T(s > 0 ? 'Trend yuqoriga' : 'Trend pastga') : T('Trend aralash')}</b> <span>${s ? T('{0} ta taymfreymdan {1} tasi', ks.length, m) : `▲ ${u} ▼ ${d}`}</span>`);
 }
 function legend() {
  const L = ai() ? LA : LY, all = L.every(x => on(x[0])), e = A.LY.emas(TF[tf()][1]).join(' · '), H = `<button type="button" data-l="*" aria-pressed="${all}">${T('Hammasi')}</button>`, few = ai() && !OA.more; put($('lys'), (ai() ? '' : H) + L.filter(([k], i) => !few || i < 2 || on(k)).map(([k, n, i]) => `<button type="button" data-l="${k}" aria-pressed="${on(k)}" title="${esc(/[a-z]{3}/.test(i) ? T(i) : i || e)}"><i class="sw ${k}"></i>${window.TXT[n] ? T(n) : n}${k === 'ema' ? ` <small>${e}</small>` : ''}</button>${k === 'ai' && DR.items.length ? `<button type="button" data-l="x" class="q">${T('Tozalash')}</button>` : ''}`).join('') + (ai() ? (few ? '' : H) + `<button type="button" data-l="+" class="q" aria-expanded="${!few}">${T(few ? 'Boshqa qatlamlar' : 'Yigʻish')}<i class="cv"></i></button>` : ''));
 }
 function stat() {
  const b = G.h != null && G.c ? G.c.bars[G.h] : null, z = -new Date().getTimezoneOffset(), q = Math.abs(z); if (G.c && G.at) txt($('chs'), b ? `${dhm(b.time * 1e3)}   O ${f2(b.open)}   H ${f2(b.high)}   L ${f2(b.low)}   C ${f2(b.close)}` : `${tf()} · ${T('yangilandi {0}', hms(G.at + S.skew))}${S.d && S.d.src ? ' · ' + S.d.src : ''}`);
  txt($('chk'), `${hms(now())} UTC${z < 0 ? '−' : '+'}${Math.floor(q / 60)}${q % 60 ? ':' + String(q % 60).padStart(2, '0') : ''}`);
 }
 /* grafik ustidagi yozuvlar egallagan joy: chizma yorliqlari ularning ostida qolib ketmasin */
 const hold = () => { const c = $('chart').getBoundingClientRect(); return ['baq', 'chu', 'chm', 'chd'].map(i => $(i).getBoundingClientRect()).filter(r => r.width).map(r => [r.left - c.left, r.top - c.top, r.width, r.height]); };
 const quote = () => { const e = $('baq'), on = S.d && S.d.stop.k !== 'closed' && S.b > 0 && S.a >= S.b && Date.now() - (S.lv || 0) < 1e4; e.hidden = !on; if (on) put(e, `<span>Bid </span><b>${f2(S.b)}</b><i title="${esc(T('spred'))}">${(S.a - S.b).toFixed(2)}</i><span>Ask </span><b>${f2(S.a)}</b>`); };
 function chart() {
  if (!G.c) {
   if (!window.LightweightCharts) { G.err = T('Grafik yuklanmadi — sahifani yangilang.'); return note(); } G.c = A.CH.mk($('chart'), { count: () => (G.tf ? TF[G.tf][1] : 0), wheel: true, moved: edge }); G.c.chart.timeScale().subscribeVisibleLogicalRangeChange(() => edge()); G.c.chart.subscribeCrosshairMove(p => { const i = p && p.logical != null && p.point && G.c.bars[p.logical] ? p.logical : null; if (i !== G.h) { G.h = i; stat(); } });
   G.l = A.LY.mk(G.c, { sec: () => (G.tf ? TF[G.tf][1] : 0), on, scan: () => Q.v, plan: smcPlan, draws: () => (ai() ? DR.items : []), hot: () => DR.hot, osc: $('osc'), label: n => (LN[n] ? T(LN[n]) : n), hold });
  }
  head(); legend(); const live = S.d && S.d.stop.k !== 'closed'; if (G.tf !== tf() || Date.now() - G.at > (live ? (tf() === 'M1' ? 2e4 : 3e4) : 6e5)) load(); marks(); smcNote(); edge(); note(); quote(); stat();
 }

 // ---------- bitta grafik ikki sahifada: Trade va AI ----------
 const CH = document.querySelector('.chc'), tick = p => { if (G.c && G.tf) { G.c.tick(p, now(), TF[G.tf][1]); G.l.calc(); } edge(); quote(); }, saveTf = k => LS.set('tf', { ...(LS.get('tf') || {}), [vw()]: k });
 A.BD = {
  dock(el, b) { if (CH.parentNode !== el) el.insertBefore(CH, b || null); G.key = ''; }, render() { scan(); if (S.d) chart(); }, tick, get items() { return DR.items; },
  /* javob chizmalari: d — LINES.draws() yoki ANS chizmalari, k — mos taymfreym, hot — tanlangan chizma raqami (boʻlmasa null) */
  show(d, k, hot = null) { DR.items = d || []; DR.hot = hot; DR.fit = 1; DR.id++; if (DR.items.length) OA.ai = 1; if (TF[k]) LS.set('tf', { ...(LS.get('tf') || {}), a: k }); G.key = ''; if (ai() && S.d) { chart(); if (G.l) G.l.kick(); } },
  full: v => full(v)
 };

 // ---------- sahifa ----------
 function render() {
  put($('card'), card()); for (const b of $('mode').children) b.setAttribute('aria-pressed', String(b.dataset.m === S.m)); if (!S.d) return; scan();
  put($('more'), aiSig() + check() + sigs() + inds() + info()); chart();
 }
 A.VIEW.trade = { open: () => A.BD.dock($('more').parentNode, $('more')), render, tick: p => { tick(p); put($('card'), card()); if (ideaOn()) put($('more'), aiSig() + check() + sigs() + inds() + info()); }, close: () => full(false) };
 $('mode').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) location.hash = b.dataset.m === 's' ? '#skalping' : '#day'; });
 $('tfs').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; saveTf(b.dataset.k); G.key = ''; ai() ? chart() : render(); });
 $('lys').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b) return; const k = b.dataset.l, v = b.getAttribute('aria-pressed') !== 'true' ? 1 : 0, O = ai() ? OA : ON; if (k === 'x') return A.VIEW.ai.wipe(); if (k === '+') { OA.more = OA.more ? 0 : 1; LS.set('la', OA); return legend(); } if (k === '*') for (const x of ai() ? LA : LY) O[x[0]] = v; else O[k] = v; LS.set(ai() ? 'la' : 'ly', O); G.key = ''; legend(); marks(); G.l.kick(); });
 $('card').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; sel[S.m] = +b.dataset.s; G.key = ''; render(); const q = $('card').querySelector(`[data-s="${b.dataset.s}"]`); if (q) q.focus(); });
 const full = on => { document.body.classList.toggle('full', on); $('full').setAttribute('aria-pressed', String(on)); if (G.c) G.c.free(on); setTimeout(edge, 80); };
 $('full').addEventListener('click', () => full(!document.body.classList.contains('full'))); addEventListener('keydown', e => { if (e.key === 'Escape') full(false); });
 setInterval(() => { if ((S.tab === 'trade' || ai()) && !document.hidden && G.c) stat(); }, 1e3);
 /* narx ustiga bosilsa — MT5 ga qoʻyish uchun nusxa olinadi */
 document.addEventListener('click', async e => { const b = e.target.closest('[data-cp]'); if (!b || !b.dataset.cp) return; try { await navigator.clipboard.writeText(b.dataset.cp); b.classList.add('dn'); setTimeout(() => b.classList.remove('dn'), 1200); } catch (x) { } });
})();
