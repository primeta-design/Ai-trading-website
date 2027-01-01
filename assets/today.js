/* BUGUN sahifasi: bir qarashda oltin holati — narx va kun oraligʻi, yoʻnalish, zonalar, prognoz, yangiliklar va signallar hisobi. Batafsili ^ bilan ochiladi.
   Maʼlumot: RPC «today» (60 s) — lib/today.js; zonalar va robot holati — umumiy «now» dan. */
(() => {
 'use strict';
 const A = window.APP, { S, T, $, esc, put, fold, rpc, errT, f2, f0, pip, hm, dhm, dur, now, side, robot, MIN, H } = A, U = A.UI, D = { v: null, at: 0, busy: false, err: '' };
 const ar = v => (v > 0 ? '<b class="buy">▲</b>' : v < 0 ? '<b class="sell">▼</b>' : '<b>–</b>'), chg = (p, o) => (p - o) * 10;
 const card = (t, r, b, c) => `<section class="card ${c || ''}"><div class="fh"><h2>${t}</h2>${r || ''}</div>${b}</section>`;

 function gold() {
  const g = D.v && D.v.g, p = S.p != null ? S.p : g && g.p, [c, w] = robot(), st = `<span class="mst ${c}">${w}</span>`; if (!g || !g.d) return card(T('Oltin hozir'), st, `<p class="mute">${D.err || T('Yuklanmoqda…')}</p>`, 'ag');
  const lo = Math.min(g.d.l, p), hi = Math.max(g.d.h, p), k = hi > lo ? (p - lo) / (hi - lo) * 100 : 50, m = chg(p, g.d.o), [d1, h4, h1] = g.tr, up = [d1, h4, h1].filter(v => v > 0).length, dn = [d1, h4, h1].filter(v => v < 0).length, off = S.d && U.isOff() ? U.stopT(S.d.stop) : null;
  const tx = up === 3 ? T('Yuqoriga — uchala taymfreym ham') : dn === 3 ? T('Pastga — uchala taymfreym ham') : up === 2 ? T('Koʻproq yuqoriga') : dn === 2 ? T('Koʻproq pastga') : T('Aralash');
  return card(T('Oltin hozir'), st, `${off ? `<p class="wr"><b>${off[0]}.</b> ${off[1]}</p>` : ''}<p class="big"><b class="n">${f2(p)}</b><span class="${m >= 0 ? 'buy' : 'sell'}">${S.d && S.d.stop.k === 'closed' ? T('oxirgi kunda {0} pips', pip(m)) : T('bugun {0} pips', pip(m))}</span></p>
   <div class="rg" role="img" aria-label="${esc(T('Kunning eng past va eng yuqori narxi orasida'))}"><i></i><s style="left:${k.toFixed(1)}%"></s><span>${f2(lo)}<small>${T('eng past')}</small></span><span>${f2(hi)}<small>${T('eng yuqori')}</small></span></div>
   <p class="dr"><span>${T('Yoʻnalish')}: <b>${tx}</b></span><span>D1 ${ar(d1)} H4 ${ar(h4)} H1 ${ar(h1)}</span></p>
   ${fold('lv', T('Muhim narxlar'), '', `<dl class="kv">${[g.pd && [T('Kecha'), `High <b>${f2(g.pd.h)}</b> · Low <b>${f2(g.pd.l)}</b>`], g.pw && [T('Oʻtgan hafta'), `High <b>${f2(g.pw.h)}</b> · Low <b>${f2(g.pw.l)}</b>`], g.adr && [T('Kunlik yurish'), T('odatda {0} pips, bu kun {1} pips', f0(g.adr), f0((hi - lo) * 10))]].filter(Boolean).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p class="mute">${T('Yoʻnalish — EMA 20/50 boʻyicha. Bu kirish signali emas: kirishni robot signali beradi.')}</p>`, false)}`, 'ag');
 }
 function zones() {
  const Z = U.zones(), o = S.d && (S.d.open.d || S.d.open.s || U.ideaOn()), W = (S.d && S.d.lv && S.d.lv.wait) || [];
  return card(T('Zonalar'), `<a href="#${S.m === 's' ? 'skalping' : 'day'}">Trade</a>`, `${o ? `<a class="zr op" href="#${o.m === 'd' ? 'day' : 'skalping'}">${U.ring(o.z, 'sm')}<span><b class="${U.cs(o.s)}">${U.arr(o.s)} ${side(o.s)} ${f0(o.L)}</b><small>${o.m === 'a' ? 'AI signal · ' : ''}${T('Savdo ochiq')}</small></span><b class="n ${U.livePips(o) >= 0 ? 'buy' : 'sell'}">${U.livePips(o) == null ? '—' : pip(U.livePips(o))}</b></a>` : ''}
   ${Z.length ? Z.map(x => `<a class="zr" href="#${S.m === 's' ? 'skalping' : 'day'}">${U.ring(x.z, 'sm')}<span><b class="${U.cs(x.s)}">${U.arr(x.s)} ${side(x.s)} ${f0(x.L)}</b><small>${U.pass(x.z) ? T('Ochiq zona') : T('Kuchsiz zona')}</small></span><span class="r"><b class="n">${f0(U.dist(x))}</b><small>${T('pips qoldi')}</small></span></a>`).join('') : `<p class="mute">${S.d ? T('Hozir ochiq zona yoʻq. Yaqin darajalarga oxirgi 24 soatda tegilgan.') : T('Yuklanmoqda…')}</p>`}${W.slice(0, 1).map(w => `<p class="mute">${T('{0} yaqinda tegilgan. Qayta tegilmasa, {1} dan keyin zona boʻladi.', f0(w.L), dhm(w.t))}</p>`).join('')}`, 'az');
 }
 function forecast() {
  const f = D.v && D.v.fc, n = S.d && S.d.fc, z = f && f.z; if (!D.v) return ''; const Z = U.zones(), row = (h, a) => (a ? `<div><dt>${T('{0} soat', h)}</dt><dd><b class="n">${f0(a[0])} – ${f0(a[1])}</b></dd></div>` : ''), C = f && f.c, cn = (k, t) => { const q = C && C[k]; if (!q) return ''; const up = q.p >= .5; return `<div><dt>${t}</dt><dd><b class="${up ? 'buy' : 'sell'}">${up ? T('▲ yuqori yopiladi') : T('▼ past yopiladi')}</b> ${Math.round(Math.max(q.p, 1 - q.p) * 100)}%</dd></div>`; };
  if (!z || !(z[1] || z[4] || z[24])) return card(T('Prognoz'), '', `<p class="mute">${T('Bozor yopiq — prognoz bozor ochilganda chiqadi.')}</p>`, 'af');
  const a = f.rep && f.rep.s && f.rep.s.z && f.rep.s.z[4], rc = n && n.r ? Z.filter(x => n.r[x.L] != null).map(x => `<span class="nb">${side(x.s)} ${f0(x.L)} — <b>${n.r[x.L]}%</b></span>`).join(' ') : '';
  return card(T('Prognoz'), `<span class="mute">${T('80% ehtimol')}</span>`, `<dl class="kv">${row(1, z[1])}${row(4, z[4])}${row(24, z[24])}${rc ? `<div><dt>${T('24 soatda yetish')}</dt><dd>${rc}</dd></div>` : ''}</dl>${fold('fc', T('Sham yopilishi va aniqlik'), '', `<dl class="kv">${cn('H4', T('H4 shami'))}${cn('D1', T('Kunlik sham'))}${a && a[0] >= 30 ? `<div><dt>${T('Aniqlik')}</dt><dd>${T('oxirgi 30 kunda 4 soatlik oraliqlarning {0}% i toʻgʻri chiqdi', Math.round(a[2] / a[0] * 100))}</dd></div>` : ''}</dl><p class="mute">${T('Oraliq — narx chiqib ketmasligi kutilgan chegaralar. Yoʻnalish prognozi emas va kirish signali emas.')}</p>`, false)}`, 'af');
 }
 const chipN = e => `<em class="st ${e.hi ? 'n' : 'w'}">${e.hi ? T('Kuchli') : T('Oʻrta')}</em>`;
 function ev(e) {
  const t = now(), num = [e.fc && `${T('prognoz')} ${esc(e.fc)}`, e.pv && `${T('oldingi')} ${esc(e.pv)}`, e.ac && `${T('chiqdi')} <b>${esc(e.ac)}</b>`].filter(Boolean).join(' · '), up = `<b class="buy">${T('oltin odatda koʻtariladi')}</b>`, dn = `<b class="sell">${T('oltin odatda tushadi')}</b>`;
  const sc = e.k === 'tone' ? `<li>${T('Qattiq ohang (foiz yuqori qoladi)')}: ${dn}</li><li>${T('Yumshoq ohang (foiz tushadi)')}: ${up}</li>` : `<li>${T('Raqam prognozdan yuqori chiqsa')}: ${e.neg ? up : dn}</li><li>${T('Raqam prognozdan past chiqsa')}: ${e.neg ? dn : up}</li>`;
  return `<details class="nw ${e.t < t ? 'old' : ''}"><summary><time>${dhm(e.t)}</time><span>${esc(e.title)}</span>${chipN(e)}</summary>${num ? `<p class="mute">${num}</p>` : ''}${e.rx != null ? `<p>${T('Chiqqandan keyin 15 daqiqada oltin {0} pips yurdi.', `<b class="${e.rx >= 0 ? 'buy' : 'sell'}">${pip(e.rx)}</b>`)}</p>` : `<ul>${sc}</ul>`}</details>`;
 }
 function news() {
  const E = D.v ? D.v.ev : null; if (!E) return card(T('Yangiliklar'), '', `<p class="mute">${D.err || T('Yuklanmoqda…')}</p>`, 'an'); const t = now(), F = E.filter(e => e.t >= t - 30 * MIN), P = E.filter(e => e.t < t - 30 * MIN), nx = F.find(e => e.hi && e.t > t);
  return card(T('Yangiliklar'), '<span class="mute">USD</span>', `<p>${nx ? T('Keyingi kuchli yangilik: {0} — {1} dan keyin.', `<b>${esc(nx.title)}</b>`, dur(nx.t - t)) + (nx.t - t < 24 * H ? ' ' + T('Signal berilmaydi: {0}–{1}.', hm(nx.t - 60 * MIN), hm(nx.t + 30 * MIN)) : '') : !E.length && D.v.err ? T('Yangiliklar taqvimi hozircha olinmadi — keyinroq qayta soʻraladi.') : T('Bu hafta boshqa kuchli yangilik yoʻq.')}</p>${F.slice(0, 5).map(ev).join('')}${F.length > 5 ? fold('nf', T('Keyingi yangiliklar'), String(F.length - 5), F.slice(5).map(ev).join(''), false) : ''}${P.length ? fold('np', T('Chiqqan yangiliklar'), String(P.length), P.slice().reverse().map(ev).join(''), false) : ''}${F.length ? `<p class="mute">${T('Bozor baʼzan teskari reaksiya beradi — yangilik vaqtida savdoga kirmang.')}</p>` : ''}`, 'an');
 }
 function sigs() {
  const s = S.d && S.d.sum; if (!s) return ''; const ai = (S.d.a && S.d.a.sum) || {}, q = k => s.d[k] + s.s[k] + (ai[k] || 0), p = q('p'), n = q('n') + q('o');
  return card(`${T('Signallar')} <small class="mute">${T('{0} dan beri', I18N.day(S.d.start))}</small>`, `<a href="#signal">${T('Hammasi')}</a>`, `${n ? `<dl class="tl t4">${[[T('Berildi'), n, ''], [T('Ishladi'), q('w'), 'buy'], [T('Ishlamadi'), q('l'), 'sell'], [T('Jami'), q('n') ? pip(p) : '0', p > 0 ? 'buy' : p < 0 ? 'sell' : '']].map(([a, b, c]) => `<div><dt>${a}</dt><dd class="n ${b === 0 ? '' : c}">${b}</dd></div>`).join('')}</dl>` : `<p>${T('Hali signal berilmadi.')} ${T('Oʻrtacha haftasiga 2 ta zona signali va 6 ta AI signal boʻladi.')}</p>`}`, 'as');
 }
 function render() { put($('td'), gold() + zones() + forecast() + news() + sigs()); if (Date.now() - D.at > 6e4) load(); }
 async function load() { if (D.busy) return; D.busy = true; try { D.v = await rpc('today'); D.err = ''; } catch (e) { D.err = errT(e); } finally { D.busy = false; D.at = Date.now(); } if (S.tab === 'today') render(); }
 A.VIEW.today = { open: () => { if (Date.now() - D.at > 3e4) load(); }, render, tick: render };
})();
