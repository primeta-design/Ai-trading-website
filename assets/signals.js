/* SIGNAL sahifasi: hozirgi zonalar (ochiq yoki kuchsiz) va hisob boshlangan kundan beri berilgan har bir signal — robotniki (Day trade, Skalping) va AI signallari (lib/idea.js: bot topgani, suhbatdagi gʻoya, SMC rejasi).
   Har qator ochiladi — toʻliq tahlil: soat nechida berilgani, foyda qachon qulflangani, TP yoki SL qachon olingani, narx yoʻli (grafik), eng katta foyda va minus, zona tekshiruvi, xulosa.
   Maʼlumot: RPC «sigs» (roʻyxat, versiyasi oʻzgarganda qayta olinadi) va «sig» (bitta signalning narx yoʻli, ochilganda). */
(() => {
 'use strict';
 const A = window.APP, { S, T, $, put, txt, LS, rpc, errT, f2, f0, pip, hm, hms, dhm, dur, ago, money, lot, now, side, TY, SES, MIN } = A, U = A.UI, { cs, arr, ring, chips, pass, ist, pct, trg, why3, DEAD, SRC } = U;
 const L = { v: null, f: ['', 'd', 's', 'a'].includes(LS.get('flt')) ? LS.get('flt') : '', busy: false, err: '', det: new Map(), ch: new Map(), go: '' };
 const COST = 2.5, net = (r, p) => Math.round(((p - r.e) * r.s * 10 - COST) * 10) / 10, key = r => r.m + r.id;
 const st = r => (r.st === 'open' ? (r.lkd ? ['y', 'Foyda qulflangan'] : ['o', 'Savdo ochiq']) : r.p > 0 ? ['y', 'Ishladi'] : ['n', 'Ishlamadi']), why = r => ({ tp: 'nishon olindi', lk: 'qulflangan SL', sl: 'SL olindi', time: 'vaqt tugadi' }[r.res] || '');
 const chip = (c, t) => `<em class="st ${c}">${T(t)}</em>`, head = (s, l) => `<b class="${cs(s)}">${arr(s)} ${side(s)} ${f0(l)}</b>`;
 const live = r => { if (r.m === 'a') return U.ideas().find(x => x.id === r.id) || r; const o = S.d && S.d.open[r.m]; return o && o.id === r.id ? o : r; }, on = r => r.st === 'open' || r.p != null;   // on — savdo ochilgan (AI gʻoyasining sharti bajarilgan)

 // ---------- bitta signal: qator va toʻliq tahlil ----------
 /* ustunlar: tekshiruv · signal · kirish · SL · nishon · holat · vaqt · natija. e, l, g — [qiymat, izoh], c — [rang, son, birlik] */
 const cells = (z, a, e, l, g, b, t, c) => `${ring(z, 'sm')}<span class="a">${a}</span><span class="e"><i>${T('Kirish')}</i>${e[0]}<small>${e[1]}</small></span><span class="l"><i>SL</i>${l[0]}<small>${l[1]}</small></span><span class="t"><i>${T('Nishon')}</i>${g[0]}<small>${g[1]}</small></span><span class="b">${b}</span><time>${t}</time><span class="c n ${c[0]}">${c[1]}<small>${c[2]}</small></span>`;
 function sum(r0) {
  const r = live(r0), o = r.st === 'open', p = o ? U.livePips(r) : r.p, [c, t] = r.m === 'a' ? ist(r) : st(r);
  if (r.m === 'a') { const w = r.st === 'wait', q = w && S.p ? Math.abs(S.p - r.L) * 10 : null; return cells(r.z, `${head(r.s, r.e)}<small>AI signal · ${T(SRC[r.src])}</small>`, [f2(r.e), on(r) ? T('bozor narxida') : r.kd === 'm5' ? T('M5 yopilishi') : r.kd === 'lim' ? 'limit' : r.kd === 'stp' ? 'stop' : ''], [f2(r.sl), U.pp(r.sl, r.e)], [f2(r.tp), U.pp(r.tp, r.e)], `${chip(c, t)}<small>${r.h ? `${r.h[0]}%, ${T('kerak {0}%', r.h[1])}` : ''}</small>`, `${dhm(w || !on(r) ? r.tw : r.t)}${r.st === 'closed' ? ` → ${hm(r.xt)}` : ''}<small>${w ? T('{0} gacha', hm(r.exp)) : o ? T('{0} oldin', dur(now() - r.t)) : on(r) ? T(why(r)) : ''}</small>`, q != null ? ['', f0(q), T('pips qoldi')] : [p == null ? '' : p > 0 ? 'buy' : 'sell', p == null ? '—' : pip(p), p == null ? '' : 'pips']); }
  return cells(r.z, `${head(r.s, r.L)}<small>${TY(r.m)}</small>`, [f2(r.e), T('bozor narxida')], [f2(r.sl), U.pp(r.sl, r.e)], [f2(r.tp), U.pp(r.tp, r.e)], `${chip(c, t)}<small>${o ? '' : T(why(r))}</small>`, `${dhm(r.t)}${o ? '' : ` → ${hm(r.xt)}`}<small>${o ? T('{0} oldin', dur(now() - r.t)) : dur(r.xt - r.t)}</small>`, [p == null ? '' : p > 0 ? 'buy' : 'sell', p == null ? '—' : pip(p), 'pips']);
 }
 function steps(r) {
  const A1 = [], d0 = new Date(r.t).toDateString(), add = (t, c, x) => A1.push(`<li class="${c}"><time>${new Date(t).toDateString() === d0 ? hms(t) : dhm(t)}</time><span>${x}</span></li>`), lk = r.lk != null ? net(r, r.lk) : 0;
  if (r.nr) add(r.nr, '', T('Narx zonaga yaqinlashdi — oldindan xabar yuborildi.'));
  if (r.m === 'a') {
   if (r.src !== 'b') add(r.tw, 'o', T(r.src === 'c' ? 'AI gʻoyani suhbatda berdi.' : 'SMC rejasi paydo boʻldi.')); if (r.zt && r.zt > r.tw) add(r.zt, '', T('Narx {0}–{1} zonasiga yetdi.', f2(r.zn[0]), f2(r.zn[1])));
   if (on(r)) add(r.t, 'o', T(r.src === 'b' ? 'Uch sabab birga keldi. Kirish {0}, SL {1}, nishon {2}.' : 'Sharti bajarildi. Kirish {0}, SL {1}, nishon {2}.', f2(r.e), f2(r.sl), f2(r.tp))); else if (r.st === 'closed') { add(r.xt, 'n', T(DEAD[r.res] || '')); return `<ol class="tm">${A1.join('')}</ol>`; } else return `<ol class="tm">${A1.join('')}<li class="w"><time>${T('hozir')}</time><span>${trg(r)} ${T('{0} gacha kutiladi.', hm(r.exp))}</span></li></ol>`;
  } else add(r.t, 'o', T('Signal berildi: narx {0} ni kesib oʻtdi. Kirish {1}, SL {2}, nishon {3}.', f0(r.L), f2(r.e), f2(r.sl), f2(r.tp)));
  if (r.la) add(r.la, 'y', T('Narx {0} ga yetdi: SL {1} ga surildi, {2} pips foyda qulflandi.', f2(r.t1), f2(r.lk), pip(lk)));
  if (r.st === 'closed') add(r.xt, r.p > 0 ? 'y' : 'n', r.res === 'tp' ? T('Nishon (TP) olindi: {0}.', f2(r.x)) : r.res === 'lk' ? T('Narx qaytdi va qulflangan SL ishladi: {0}.', f2(r.x)) : r.res === 'sl' ? T('SL olindi: {0}.', f2(r.x)) : T('Vaqt tugadi — savdo {0} da yopildi.', f2(r.x)));
  else A1.push(`<li class="w"><time>${T('hozir')}</time><span>${r.lkd ? T('Nishon {0} kutilmoqda. Eng kechi {1} da yopiladi.', f2(r.tp), hm(r.end)) : T(r.t1 != null ? 'Narx {0} ga yetsa — foyda qulflanadi, {1} ga yetsa — SL. Eng kechi {2} da yopiladi.' : 'Narx {0} ga yetsa — nishon, {1} ga yetsa — SL. Eng kechi {2} da yopiladi.', f2(r.t1 != null ? r.t1 : r.tp), f2(r.sl), hm(r.end))}</span></li>`);
  return `<ol class="tm">${A1.join('')}</ol>`;
 }
 function verdict(r) {
  if (r.st === 'open' || !on(r)) return ''; const b = r.mx ? net(r, r.mx[0]) : null, w = r.mn ? net(r, r.mn[0]) : null, d = dur(r.xt - r.t), o = [];
  if (r.res === 'tp') o.push(T('Signal ishladi: narx {0} ichida nishonga yetdi.', d), w != null ? T('Eng yomon paytda {0} pips boʻldi.', pip(Math.min(w, 0))) : '');
  else if (r.res === 'lk') o.push(r.p > 0 ? T('Signal ishladi, lekin foyda kichik: narx eng koʻpi {0} pips yurdi, keyin qaytib qulflangan SL da yopildi.', pip(b == null ? r.p : b)) : T('Foyda qulflangan edi, lekin narx SL dan sakrab oʻtdi.'));
  else if (r.res === 'sl') o.push(b != null && b >= 5 ? T('Signal ishlamadi: narx avval {0} pips yurdi, qulf narxiga yetmay qaytdi va SL ni oldi.', pip(b)) : T('Signal ishlamadi: narx kirgandan keyin teskari ketdi va SL ni oldi.'));
  else o.push(T('{0} ichida narx nishonga ham, SL ga ham yetmadi — savdo bozor narxida yopildi.', d));
  if (r.af) { const [g, k] = r.af, R = Math.abs(r.x - r.e) * 10;
   if (r.res === 'sl') o.push(g >= R ? T('SL dan keyin 30 daqiqada narx signal tomonga {0} pips qaytdi.', f0(g)) : k >= 30 ? T('SL dan keyin narx yana {0} pips teskari ketdi — SL toʻgʻri ishladi.', f0(k)) : ''); else if (g >= 30 && g > k) o.push(T('Yopilgandan keyin 30 daqiqada narx yana {0} pips shu tomonga yurdi.', f0(g))); else if (k >= 30) o.push(T('Yopilgandan keyin narx {0} pips teskari ketdi — vaqtida yopildi.', f0(k))); }
  return `<p class="vd">${o.filter(Boolean).join(' ')}</p>`;
 }
 function body(r0) {
  if (r0.m === 'a' && !on(live(r0))) { const r = live(r0); return `<div class="g"><div class="gl">${steps(r)}</div><div class="gl">${pct(r.h)}${why3(r)}</div></div>`; }
  const D = L.det.get(key(r0)), r = { ...r0, ...(D && D.r ? { mx: D.r.mx, mn: D.r.mn, af: D.r.af } : {}), ...(live(r0) !== r0 ? { sn: live(r0).sn, lkd: live(r0).lkd, la: live(r0).la, now: live(r0).now } : {}) }, o = r.st === 'open', p = o ? U.livePips(r) : r.p, l = lot(r.e, r.sl), ss = A.sesOf(A.ny(new Date(r.t)));
  const kv = [[T('Natija'), p == null ? '—' : `<b class="${p > 0 ? 'buy' : 'sell'}">${pip(p)} pips</b>`, l && p != null ? T('{0} lot: {1}', l.l.toFixed(2), (p > 0 ? '+' : '') + money(l.of(p))) : ''], [T('Eng katta foyda'), r.mx ? `${pip(Math.max(0, net(r, r.mx[0])))} pips` : '—', r.mx && net(r, r.mx[0]) > 0 ? hm(r.mx[1]) : ''], [T('Eng katta minus'), r.mn ? `${pip(Math.min(0, net(r, r.mn[0])))} pips` : '—', r.mn && net(r, r.mn[0]) < 0 ? hm(r.mn[1]) : ''], [T('Davomiyligi'), dur((o ? now() : r.xt) - r.t), SES[ss] ? T(SES[ss]) : '']];
  return `<div class="g"><div class="gl">${steps(r)}${verdict(r)}</div><div class="pth" data-keep></div></div><dl class="tl">${kv.map(([a, b, c]) => `<div><dt>${a}</dt><dd>${b}<small>${c}</small></dd></div>`).join('')}</dl>${r.m === 'a' ? `<div class="g"><div class="gl"><h3>${T('Tarixda')}</h3>${pct(r.h)}</div><div class="gl"><h3>${T('Tasdiq')} — ${r.z ? r.z.n : 0}/3</h3>${why3(r)}</div></div>` : r.z ? `<h3>${T('Zona tekshiruvi')} — ${r.z.n}/5</h3>${chips(r.z)}` : ''}`;
 }
 // ---------- kutilayotgan zona. m — 'd' yoki 's'; boʻsh — ikkalasi bitta qatorda (SL va nishon — oraliq, aniq narxlari ichida) ----------
 const plans = (x, m) => (m ? [m] : ['s', 'd']).map(k => ({ k, ...U.plan(x, k) })), span = (P, f) => { const v = P.map(p => Math.abs(f(p) - p.e) * 10).sort((a, b) => a - b), a = f0(v[0]), b = f0(v[v.length - 1]); return (a === b ? a : a + '–' + b) + ' pips'; };
 function zsum(x, m) {
  const P = plans(x, m), p = P[0], one = !!m; return cells(x.z, `${head(x.s, x.L)}<small>${one ? TY(m) : T('Day trade va Skalping')}</small>`, [f2(p.e), x.s > 0 ? 'Buy Stop' : 'Sell Stop'], one ? [f2(p.sl), U.pp(p.sl, p.e)] : [span(P, q => q.sl), ''], one ? [f2(p.tp), U.pp(p.tp, p.e)] : [span(P, q => q.tp), ''],
   `${pass(x.z) ? chip('o', 'Ochiq zona') : chip('w', 'Kuchsiz zona')}<small>${U.isOff() ? T('robot pauzada') : ''}</small>`, `${T('narx kutilmoqda')}<small>${T('{0} tegilmagan', ago(x.m * MIN))}</small>`, ['', f0(U.dist(x)), T('pips qoldi')]);
 }
 const ptab = (P, s) => `<table class="pt pl"><thead><tr><th></th>${P.map(p => `<th scope="col">${TY(p.k)}</th>`).join('')}</tr></thead><tbody>${[[T('Kirish') + ` <small>${s > 0 ? 'Buy Stop' : 'Sell Stop'}</small>`, p => f2(p.e)], ['SL', p => `<b class="sell">${f2(p.sl)}</b> <small>${U.pp(p.sl, p.e)}</small>`], [T('Qulf narxi'), p => (p.t1 == null ? '—' : f2(p.t1))], [T('Nishon'), p => `<b class="buy">${f2(p.tp)}</b> <small>${U.pp(p.tp, p.e)}</small>`], [T('Eng koʻpi'), p => (p.k === 's' ? T('2 soat') : T('4 soat'))]].map(([h, f]) => `<tr><th scope="row">${h}</th>${P.map(p => `<td>${f(p)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 const zbody = (x, m) => `<div class="g"><div class="gl"><p>${pass(x.z) ? T('Narx {0} ni kesib oʻtsa, robot shu zahoti signal beradi. Reja shunday boʻladi:', f0(x.L)) : T('5 strategiyadan {0} tasi rozi. Kamida 3 tasi rozi boʻlmasa, robot signal bermaydi.', x.z ? x.z.n : 0)}</p>${ptab(plans(x, m).reverse(), x.s)}</div><div class="gl">${chips(x.z)}<a class="btn" href="${(m || S.m) === 's' ? '#skalping' : '#day'}">${T('Grafikda koʻrish')}</a></div></div>`;
 const skip = k => `${ring(k.ok ? { n: k.n, ok: k.ok } : null, 'sm')}<span class="a">${head(k.s, k.L)}<small>${T('zona kesildi')}</small></span><span class="b w3">${chip('w', 'Signal berilmadi')}<small>${U.skipT(k)}</small></span><time>${dhm(k.t)}</time><span class="c"></span>`;

 // ---------- narx yoʻli grafigi ----------
 async function path(k) {
  const D = L.det.get(k) || {}; if (D.busy) return; D.busy = true; L.det.set(k, D);
  try { D.r = (await rpc('sig', { m: k[0], id: +k.slice(1) })).sig; D.at = Date.now(); D.err = ''; } catch (e) { D.err = errT(e); D.at = Date.now(); } finally { D.busy = false; }
  if (S.tab === 'signal') { render(); draw(k); }
 }
 function draw(k) {
  const n = row(k), e = n && n.open && n.querySelector('.pth'), D = L.det.get(k); if (!e || !D) return; const r = D.r, q = r && r.pth;
  if (!q || !q.d.length || !window.LightweightCharts) { if (!L.ch.has(k)) e.textContent = D.err || T('Narx yoʻli hali tayyor emas.'); return; }
  let c = L.ch.get(k); if (!c) { e.textContent = ''; c = A.CH.mk(e, { still: 1, right: 2, wheel: false }); L.ch.set(k, c); }
  const B = []; for (let i = 0; i < q.d.length; i += 5) B.push({ time: q.t0 + q.d[i] * 60, open: q.b + q.d[i + 1] / 100, high: q.b + q.d[i + 2] / 100, low: q.b + q.d[i + 3] / 100, close: q.b + q.d[i + 4] / 100 });
  const at = t => { let z = B[0].time; for (const b of B) if (b.time <= t / 1e3) z = b.time; else break; return z; }, s = r.s > 0, m = [{ time: at(r.t), position: s ? 'belowBar' : 'aboveBar', color: 'cob', shape: s ? 'arrowUp' : 'arrowDown', text: side(r.s) }];
  if (r.la) m.push({ time: at(r.la), position: s ? 'aboveBar' : 'belowBar', color: 'buy', shape: 'circle', text: T('Qulf') }); const nr = r.la && r.xt - r.la < 6 * MIN; if (r.st === 'closed') m.push({ time: at(r.xt), position: s !== !!nr ? 'aboveBar' : 'belowBar', color: r.p > 0 ? 'buy' : 'sell', shape: 'square', text: r.res === 'tp' ? 'TP' : r.res === 'time' ? T('Vaqt') : 'SL' });
  c.set(B, 0); m.sort((a, b) => a.time - b.time); c.marks(m); c.box({ t: at(r.t), x: r.st === 'closed' ? at(r.xt) : null, e: r.e, sl: r.sl, tp: r.tp });
  const hi = Math.max(...B.map(b => b.high)), lo = Math.min(...B.map(b => b.low)), in1 = p => p != null && p <= hi + 3 && p >= lo - 3;   // uzoq nishon grafikni siqib qoʻymasin
  c.lines([{ p: r.e, c: 'cob', t: T('Kirish') }, { p: r.sl, c: 'sell', t: 'SL' }, ...(r.lk != null ? [{ p: r.lk, c: 'buy', t: T('Qulf'), d: 1, a: false }] : []), ...(in1(r.tp) ? [{ p: r.tp, c: 'buy', t: T('Nishon') }] : [])]); c.range([Math.min(r.e, r.sl), Math.max(r.e, r.sl)]); c.fit();
 }
 const row = k => $('v-signal').querySelector(`.list>[data-k="${k}"]`), opened = () => [...$('v-signal').querySelectorAll('#ops>details[open],#sigs>details[open],#sms>details[open]')];
 function gone(k) { const c = L.ch.get(k); if (c) { c.rm(); L.ch.delete(k); } }

 // ---------- roʻyxat ----------
 /* kalit boʻyicha: qator oʻz joyida yangilanadi, ochilgani ochiq qoladi (savdo yopilib, boshqa roʻyxatga oʻtganda ham). it: {k, c, s — ustki qator, b — ichi (ochilganda hisoblanadi)} */
 const M = new Map();
 function list(el, I) {
  const K = new Set(); let prev = null;
  for (const it of I) {
   let n = M.get(it.k); if (!n) { n = document.createElement(it.b ? 'details' : 'div'); n.dataset.k = it.k; n.innerHTML = it.b ? '<summary></summary><div class="bd"></div>' : '<div class="rw"></div>'; M.set(it.k, n); }
   K.add(it.k); n.className = 'it ' + (it.c || ''); n._b = it.b; put(n.firstChild, it.s); if (it.b && n.open) put(n.lastChild, it.b()); if (prev ? prev.nextSibling !== n : el.firstChild !== n) el.insertBefore(n, prev ? prev.nextSibling : el.firstChild); prev = n;
  }
  for (const [k, n] of M) if (!K.has(k) && n.parentNode === el) { gone(k); n.remove(); M.delete(k); }
 }
 function render() {
  for (const b of $('flt').children) b.setAttribute('aria-pressed', String(b.dataset.f === L.f)); const Z = U.zones(), v = L.v && { ...L.v, list: L.v.list.concat(L.v.ai || []) }, ok = r => !L.f || r.m === L.f, W = L.f === 'd' || L.f === 's' ? [] : U.ideas().filter(r => r.ow && r.st === 'wait').map(r => ({ k: 'a' + r.id, c: 'zo', s: sum(r), b: () => body(r) }));
  const Q = L.f === 'a' ? [] : Z.filter(x => plans(x, L.f).every(p => p.sl != null)).sort((a, b) => pass(b.z) - pass(a.z) || U.dist(a) - U.dist(b));
  list($('zones'), Q.length || W.length ? W.concat(Q.map(x => ({ k: 'z' + L.f + x.s + x.L, c: 'zo', s: zsum(x, L.f), b: () => zbody(x, L.f) }))) : L.f === 'a' ? [{ k: 'noidea', c: 'em', s: `<p>${T('Hozir kutilayotgan gʻoya yoʻq.')} <a href="#skalping">${T('Uch sababning hozirgi holati')}</a></p>` }] : [{ k: 'nozone', c: 'em', s: `<p>${S.d ? T('Hozir ochiq zona yoʻq. Yaqin darajalarga oxirgi 24 soatda tegilgan.') : T('Yuklanmoqda…')}</p>` }]);
  if (!v) { list($('sigs'), [{ k: 'nosig', c: 'em', s: `<p>${L.err || T('Yuklanmoqda…')}</p>` }]); return; }
  const R = v.list.filter(r => ok(r) && on(r) && r.ow !== 0), dead = v.list.filter(r => ok(r) && r.src === 'c' && r.st === 'closed' && !on(r) && r.res !== 'new'), C = R.filter(r => r.st === 'closed'), w = C.filter(r => r.p > 0).length, p = C.reduce((a, r) => a + r.p, 0), l = C.length - w;
  txt($('since'), T('{0} dan beri', I18N.day(v.start)));
  put($('tot'), [[T('Berildi'), R.length, ''], [T('Ishladi'), w, 'buy', C.length ? Math.round(w / C.length * 100) + '%' : ''], [T('Ishlamadi'), l, 'sell', C.length ? Math.round(l / C.length * 100) + '%' : ''], [T('Ochiq'), R.length - C.length, ''], [T('Jami'), C.length ? pip(p) : '0', p > 0 ? 'buy' : p < 0 ? 'sell' : '', 'pips']].map(([a, b, c, d]) => `<div><dt>${a}</dt><dd class="n ${b === 0 || b === '0' ? '' : c}">${b}${d ? `<small>${d}</small>` : ''}</dd></div>`).join(''));
  { const F = ['', 'a'].includes(L.f) ? C.filter(r => r.m === 'a') : [], g = y => { const X = F.filter(r => (r.z && r.z.n === 3) === y), n = X.filter(r => r.p > 0).length; return X.length ? T(y ? 'Tasdiqlangan AI signallari: {0} ta, {1} tasi ishladi, {2} pips.' : 'Tasdiqlanmaganlari: {0} ta, {1} tasi ishladi, {2} pips.', X.length, n, pip(X.reduce((s, r) => s + r.p, 0))) : ''; }, t = [g(true), g(false)].filter(Boolean).join('\n'); $('sga').hidden = !t; txt($('sga'), t); }
  const it = (r, c) => ({ t: r.t, k: key(r), c, s: sum(r), b: () => body(r) }), I = C.map(r => it(r, r.p > 0 ? 'w' : 'l')).concat(dead.map(r => ({ ...it(r, 'sk'), t: r.xt })), (L.f === 'a' ? [] : v.skips).map(k => ({ t: k.t, k: 'x' + k.t, c: 'sk', s: skip(k) }))).sort((a, b) => b.t - a.t), O = R.filter(r => r.st === 'open').map(r => it(r, 'op'));
  /* grafikda chizilgan, lekin 3 sababi toʻliq boʻlmagan SMC rejalari: natijasi kuzatiladi, yuqoridagi hisobga kirmaydi */
  { const Y = L.f === 'a' ? v.list.filter(r => r.ow === 0) : [], X = Y.filter(on).sort((a, b) => b.t - a.t), D = X.filter(r => r.st === 'closed'); $('s-sm').hidden = !Y.length; list($('sms'), X.map(r => it(r, r.st === 'open' ? 'op' : r.p > 0 ? 'w' : 'l'))); txt($('smn'), Y.length ? T('Grafikda chizilgan, lekin 3 sababi toʻliq boʻlmagan rejalar: {0} ta, {1} tasiga kirildi, {2} tasi ishladi, {3} pips. Yuqoridagi hisobga kirmaydi.', Y.length, X.length, D.filter(r => r.p > 0).length, D.length ? pip(D.reduce((q, r) => q + r.p, 0)) : '0') : ''); }
  const why0 = () => { const t = window.ANS && ANS.lack(S.d && S.d.a && S.d.a.v, T, f2); return t ? `<p>${t}</p>` : ''; };
  if (!R.length) I.unshift({ k: 'nosig' + (L.f === 'a' ? 'a' : ''), c: 'em', s: L.f === 'a' ? `<p><b>${T('Hali AI signal boʻlmadi.')}</b> ${T('Bot uch sababni birga topsa yoki suhbatdagi gʻoyaning sharti bajarilsa, signal shu yerda chiqadi va oxirigacha kuzatiladi. Oʻrtacha haftasiga 6 ta bot signali boʻladi.')}</p>${why0()}` : `<p><b>${T('Hali signal berilmadi.')}</b> ${T('Narx ochiq zonani kesib oʻtganda signal shu yerda chiqadi: soat nechida berilgani, TP yoki SL qachon olingani va toʻliq tahlil. Oʻrtacha haftasiga 2 ta signal boʻladi.')}</p>` });
  $('s-op').hidden = !O.length; $('s-sg').hidden = !I.length; list($('sigs'), I); list($('ops'), O); txt($('sgn'), !R.length ? '' : L.f === 'a' ? T('Pips — spreddan (2.5) keyin. Foiz — 2024-yildan beri shunday savdolar natijasi, kelajak vaʼdasi emas.') : T('Pips — spreddan (2.5) keyin. Day trade va Skalping bir xil zonada signal beradi — faqat bittasiga kiring.'));
 }
 async function load() { if (L.busy) return; L.busy = true; try { L.v = await rpc('sigs'); L.err = ''; } catch (e) { L.err = errT(e); } finally { L.busy = false; } if (S.tab === 'signal') { render(); focus(); } }
 /* Trade sahifasidan «Toʻliq tahlil» bosilgan boʻlsa — oʻsha signal ochiladi */
 function focus() { const n = L.go && row(L.go); if (!n) return; L.go = ''; n.open = true; setTimeout(() => n.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80); }
 addEventListener('toggle', e => { const n = e.target; if (!n.dataset || !n.dataset.k || !n._b) return; const k = n.dataset.k; if (!n.open) return gone(k); put(n.lastChild, n._b()); if (n.querySelector('.pth')) { const D = L.det.get(k); if (D && D.r && D.r.st === 'closed' && D.r.pth) draw(k); else path(k); } }, true);
 A.VIEW.signal = {
  open: () => { if (L.v) focus(); load(); },
  render: () => { if (S.d && L.v && (S.d.ver !== L.v.ver || (S.d.a && S.d.a.k !== L.v.ak))) load(); render(); for (const n of opened()) { const k = n.dataset.k, D = L.det.get(k); if (D && !D.busy && (!D.r || D.r.st === 'open' || !D.r.pth) && Date.now() - (D.at || 0) > 2e4) path(k); } },
  tick: () => render(), close: () => { for (const k of [...L.ch.keys()]) gone(k); for (const n of opened()) n.open = false; }
 };
 $('flt').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; L.f = b.dataset.f; LS.set('flt', L.f); render(); });
 document.addEventListener('click', e => { const a = e.target.closest('[data-sig]'), f = e.target.closest('a[data-flt]'); if (a) L.go = a.dataset.sig; if (f) { L.f = f.dataset.flt; LS.set('flt', L.f); } });
})();
