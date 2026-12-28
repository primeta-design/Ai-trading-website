/* AI sahifasi: chapda suhbat, oʻngda grafik (Trade sahifasidagi grafikning oʻzi — trade.js A.BD). Savol ham, javob ham shu sahifada — hech qayerga kirish shart emas:
   1) Claude — yozilgan savolga (POST /api/ai, lib/ai.js): egasiga oʻz Claude tarifi bilan, API kalitsiz (lib/cc.js; bir marta ulanadi), kalit qoʻyilgan boʻlsa — hammaga. Javob oqib keladi va grafikka chiziladi;
   2) tezkor tahlil — bepul va bir zumda (assets/ans.js): tayyor tugmalar, Claude ulanmagan yoki limiti tugagan payt.
   Ixtiyoriy («Sozlash» oynasi): foydalanuvchining oʻz API kaliti — faqat shu brauzerda; Claude ilovasidan chizish — shaxsiy havola (lib/mcp.js, RPC «board»).
   Skalping va «BUY yoki SELL» savollarida javobdan oldin tasdiqlar jadvali chiqadi: 7 tekshiruv va shunday holatlar tarixda necha foiz foydada yopilgani (lib/conf.js).
   Javoblar robot signali emas va signallar hisobiga kirmaydi. */
(() => {
 'use strict';
 const A = window.APP, { S, T, $, esc, put, txt, LS, rpc, errT, f2, f0, hm, dhm, dur, now } = A, BD = A.BD, KS = 'aitt.key.an', KEY = { get: () => { try { return localStorage.getItem(KS) || ''; } catch (e) { return ''; } }, set: v => { try { v ? localStorage.setItem(KS, v) : localStorage.removeItem(KS); } catch (e) { } } }, MD = CL.MD;
 const SG = { full: 'Toʻliq tahlil', zone: 'Juda kuchli zonalar', snr: 'Kuchli SNR chiziqlari', trend: 'Trend chiziqlari', flat: 'Flat va retest', entry: 'Hozir kirsam boʻladimi?', smc: 'Order blok va FVG' }, SH = { full: 'Toʻliq', zone: 'Zonalar', snr: 'SNR', trend: 'Trend', flat: 'Flat', entry: 'Kirsam?', smc: 'OB, FVG' };   // SH — suhbat boshlangach, qisqa nomlari
 /* v78 dagi «savol Claudeʼda ochildi» yozuvlari kerak emas: savol endi shu yerda davom etadi */
 const OLD = /^(Savol Claude ilovasida ochildi|The question is open in Claude|Вопрос открыт в Claude)/, tidy = L => L.filter((m, i) => m && m.i && !(m.e === 'app' && OLD.test(m.x || '')) && !(m.r === 'u' && L[i + 1] && L[i + 1].e === 'app' && OLD.test(L[i + 1].x || '')));
 const M = { L: tidy(LS.get('chat') || []), cur: null, hot: null, ctl: null, st: '', t0: 0, files: [], bv: 0, sy: false, F: null, url: '', le: '', cp: '' }, site = () => !!(S.d && S.d.ai), own = () => !!(S.me && S.me.role === 'owner'), linked = () => !!(S.d && S.d.cu), cc = () => (S.d && S.d.cc) || {};
 /* kim javob beradi: auto — sayt Claudeʼi (tez), deep — sayt Claudeʼi (chuqurroq, sekinroq), model nomi — oʻz kaliti bilan shu brauzerdan */
 const eng = () => { const v = LS.get('eng'); return v === 'deep' && site() ? v : MD[v] && KEY.get() ? v : 'auto'; };

 // ---------- matn → HTML: sarlavha, roʻyxat, jadval, qalin ----------
 const inl = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])[*_]([^*_\s][^*_]*)[*_](?=[\s).,;:!?]|$)/g, '$1<i>$2</i>');
 function md(x) {
  const out = []; let L = null; const end = () => { if (L) out.push(L.k === 'table' ? `<div class="tw"><table class="pt">${L.a.map((r, i) => `<tr>${r.map(c => (i ? `<td>${c}</td>` : `<th scope="col">${c}</th>`)).join('')}</tr>`).join('')}</table></div>` : `<${L.k}>${L.a.map(v => `<li>${v}</li>`).join('')}</${L.k}>`); L = null; }, add = (k, v) => { if (!L || L.k !== k) { end(); L = { k, a: [] }; } L.a.push(v); };
  for (const q of String(x || '').split('\n')) { const s = q.trim(); let m; if (!s) end(); else if ((m = /^#{1,6}\s+(.*)/.exec(s))) { end(); out.push(`<h3>${inl(m[1])}</h3>`); } else if (/^\|.*\|$/.test(s)) { if (!/^\|[\s:|-]+\|$/.test(s)) add('table', s.slice(1, -1).split('|').map(c => inl(c.trim()))); } else if (/^([-*_])\1{2,}$/.test(s)) end(); else if ((m = /^[-*•]\s+(.*)/.exec(s))) add('ul', inl(m[1])); else if ((m = /^\d+[.)]\s+(.*)/.exec(s))) add('ol', inl(m[1])); else { end(); out.push(`<p>${inl(s)}</p>`); } }
  end(); return out.join('');
 }

 // ---------- suhbat koʻrinishi ----------
 const save = () => LS.set('chat', M.L.slice(-24).map(({ w, ...m }) => m)), push = m => { M.L.push({ i: Date.now() + M.L.length, t: now(), ...m }); return M.L[M.L.length - 1]; }, who = m => (m.e === 'fast' ? T('Tezkor tahlil') : m.e === 'app' ? T('Claude ilovasidan') : (MD[m.md || m.e] || ['Claude'])[0]), day = t => new Date(t).toDateString() === new Date(now()).toDateString();
 const chips = L => { const a = L.filter(k => k !== 'ai' || own()); return a.length ? `<div class="asg">${a.map(k => (k === 'ai' ? `<button type="button" class="p" data-on>${T('Claudeʼni ulash')}</button>` : `<button type="button" data-ask="${k}">${T(SG[k])}</button>`)).join('')}</div>` : ''; };
 const PC = { mute: 'mute', warn: 'wr', lead: 'ld2' }, row = (x, m) => { const c = x.s > 0 ? 'buy' : x.s < 0 ? 'sell' : '', on = M.cur === m.i && M.hot === x.k, h = `<b class="n">${esc(x.a)}</b><span>${esc(x.t)}</span>${x.g ? `<em title="${esc(T(['', 'oʻrtacha', 'kuchli', 'juda kuchli'][x.g]))}">${'●'.repeat(x.g)}<i>${'●'.repeat(3 - x.g)}</i></em>` : ''}<small>${esc(x.m)}</small>`; return x.k == null ? `<div class="rw1 ${c}">${h}</div>` : `<button type="button" class="rw1 ${c}" data-m="${m.i}" data-k="${x.k}" data-tf="${x.tf || ''}" aria-pressed="${on}">${h}</button>`; };
 function blocks(m) { let o = '', g = false; for (const x of m.b) { if (!!x.r !== g) { o += g ? '</div>' : '<div class="rws">'; g = !g; } o += x.h ? `<h3>${esc(x.h)}</h3>` : x.p ? `<p class="${PC[x.c] || ''}">${esc(x.p)}</p>` : x.r ? row(x.r, m) : x.x ? chips(x.x) : x.k && m.k ? cMore(m.k) : ''; } return o + (g ? '</div>' : ''); }
 /* tasdiqlar jadvali (x — lib/conf.js check() natijasi): cTop — javob boshida: xulosa, tasdiqlar soni va shunday holatlar tarixda necha foiz foydada yopilgani; cMore — matndan keyin: 7 tekshiruv va solishtirish uchun boshqa holatlar */
 const SD = ['BUY', 'SELL'], up = h => (h[0] - h[1] >= 3 ? ' class="y"' : ''), th = (t, q) => `<th scope="row">${esc(t)}${q ? `<small>${esc(q)}</small>` : ''}</th>`, tbl = (cap, cols, rows, side) => `<table class="pt cft"><caption>${cap}</caption><thead><tr><td></td>${cols.map((t, i) => `<th scope="col"${side ? ` class="${i ? 'sell' : 'buy'}"` : ''}>${t}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
 function cTop(x) {
  const [b, s] = x.k, n = Math.max(b, s); return tbl(n >= 5 && b !== s ? T('Skalping: {0} tomonda {1} ta tasdiq bor', SD[b > s ? 0 : 1], n) : T('Skalping: hozir toʻliq tasdiq yoʻq'), SD, `<tr class="t1">${th(T('Tasdiqlar'))}${x.k.map(k => `<td>${k}/7</td>`).join('')}</tr><tr class="t1">${th(T('Tarixda foydada'), T('shunday {0} va {1} ta holat', f0(x.h[0][2]), f0(x.h[1][2])))}${x.h.map(h => `<td${up(h)}>${h[0]}%<small>${T('kerak {0}%', h[1])}</small></td>`).join('')}</tr>`, 1);
 }
 function cMore(x) {
  const z = q => `${f2(q[0])}–${f2(q[1])} (${q[2]}/9)`, ar = v => (v > 0 ? '▲' : v < 0 ? '▼' : '–'), L = A.UI.loc, rz = S.d && S.d.lv, two = f => [0, 1].map(f).filter(Boolean).join(' · '), lv = rz && rz.u[0] && rz.d[0] ? T('{0} dan yuqori yoki {1} dan past', f0(rz.u[0].L), f0(rz.d[0].L)) + ' · ' : '', H = (t, q, h) => (h ? `<tr>${th(t, q)}<td${up(h)}>${h[0]}%</td><td class="n">${h[1]}%</td></tr>` : '');
  const D = [[T('Kuchli zona'), two(i => x.z[i] && `${T(i ? 'yuqorida' : 'pastda')} ${z(x.z[i])}`) || T('narx yonida kuchli zona yoʻq')], [T('M15 shami yopilishi'), `${hm(x.m[0] * 1e3)} · ${ar(x.m[2])} ${f2(x.m[1])}`], [T('Stoplar olingan (sweep)'), two(i => x.w[i] && T(i ? '{0} ustida' : '{0} ostida', f2(x.w[i]))) || T('oxirgi bir soatda boʻlmagan')], [T('M5 burilishi'), two(i => x.g[i] && (x.c[3][i] ? `${ar(i ? -1 : 1)} ${f2(x.g[i])} ${T('yorildi')}` : `${SD[i]} ${i ? '<' : '>'} ${f2(x.g[i])}`))],
   [T('Trend'), ['M15', 'H1', 'H4', 'D1'].map((k, i) => `${k} ${ar(x.tr[i])}`).join(' · ')], [T('Indikatorlar'), `H1 · ▲ ${x.v[0]} · ▼ ${x.v[1]}`], [T('Vaqt'), x.nw ? T('kuchli yangilik {0}: {1}', hm(x.nw.t), x.nw.n) : T('faol soatlar {0}–{1}', L(180), L(720))]];
  const yes = v => `<td class="${v ? 'y' : 'n'}"><span aria-hidden="true">${v ? '✓' : '✗'}</span><span class="sr">${T(v ? 'bor' : 'yoʻq')}</span></td>`;
  return tbl(T('7 ta tekshiruv'), SD, D.map(([t, q], i) => `<tr>${th(t, q)}${x.c[i].map(yes).join('')}</tr>`).join(''), 1) + tbl(T('Solishtirish uchun'), [T('Foydada'), T('Kerak')], H(T('7 tadan 6–7 tasdiq boʻlsa ham'), x.x[0] && T('{0} ta holat', f0(x.x[0][2])), x.x[0]) + H(T('Kichik nishon, {0} pips', Math.round(x.d / 3)), T('SL {0} pips', x.d), x.x[1]) + H(T('Robot qoidasi'), x.x[2] && lv + T('{0} savdo', x.x[2][2]), x.x[2])) + `<p class="mute">${T('2024–2026, spred bilan. SL va nishon {0} pips, eng koʻpi 2 soat. «Kerak» — zarar qilmaslik uchun kerak boʻlgan foiz.', x.d)}</p>`;
 }
 function msg(m) {
  if (m.r === 'u') return `<div class="msg u" data-i="${m.i}">${m.n ? `<small>${T('{0} ta skrinshot', m.n)}</small>` : ''}${esc(m.x)}</div>`; const st = m.w ? `<p class="wt">${esc(M.st)} <span>${Math.max(0, Math.round((Date.now() - M.t0) / 1e3))} s</span></p>` : '';
  return `<div class="msg a" data-i="${m.i}">${m.nt ? `<p class="mute">${esc(m.nt)}</p>` : ''}${m.k ? cTop(m.k) : ''}${m.b ? blocks(m) : m.x ? `<div class="md">${md(m.x)}</div>` : ''}${st}${m.er ? `<p class="wr">${esc(m.er)}</p>` : ''}${m.s && m.s.length ? `<p class="mute">${T('Manbalar')}: ${m.s.map(([u, t]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(', ')}</p>` : ''}${m.k && !m.b ? cMore(m.k) : ''}${m.w ? '' : `<p class="mf"><span>${who(m)} · ${day(m.t) ? hm(m.t) : dhm(m.t)}${m.c ? ` · ≈$${m.c < .01 ? m.c.toFixed(4) : m.c.toFixed(2)}` : ''}</span>${m.d && m.d.length && M.cur !== m.i ? `<button type="button" class="q" data-show="${m.i}">${T('Grafikda koʻrsatish')}</button>` : ''}</p>`}</div>`;
 }
 function paint() {
  const e = !M.L.length, h = new Date(now()).getHours(), b = !!M.ctl, a = site(), k = !!KEY.get(), g = MD[eng()], ask = own() && !a; $('aic').classList.toggle('em0', e); put($('aim'), M.L.map(msg).join('')); txt($('aih'), T(h < 5 || h > 22 ? 'Xayrli tun' : h < 11 ? 'Xayrli tong' : h < 17 ? 'Xayrli kun' : 'Xayrli oqshom')); put($('aisg'), Object.entries(SG).map(([k, t]) => `<button type="button" data-ask="${k}"${e ? '' : ` title="${esc(T(t))}"`}>${e ? T(t) : window.TXT[SH[k]] ? T(SH[k]) : SH[k]}</button>`).join(''));
  put($('aien'), `<option value="auto">${T(a ? 'Tez javob' : 'Avto')}</option>${a ? `<option value="deep">${T('Chuqur tahlil')}</option>` : ''}${k ? `<optgroup label="${esc(T('Oʻz kalitim bilan'))}">${Object.entries(MD).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</optgroup>` : ''}`); if ($('aien').value !== eng()) $('aien').value = eng(); $('aien').hidden = !a && !k;
  txt($('aist'), g ? g[0] : a ? T('Claude shu yerda javob beradi') : T('Tezkor tahlil — bepul')); $('aist').className = 'mst' + (g || a ? ' on' : ''); $('aigo').classList.toggle('stop', b); $('aigo').setAttribute('aria-label', T(b ? 'Toʻxtatish' : 'Yuborish')); $('ainw').hidden = e; txt($('aicn'), T(ask ? 'Claudeʼni ulash' : 'Sozlash')); $('aicn').hidden = e && ask; $('aior').hidden = !e || !ask; if (!$('aik').hidden) panelIn();
  const ch = document.querySelector('#aig .chc'); if (ch) $('aig').style.setProperty('--ch', ch.offsetHeight + 'px');
 }
 /* savol yuqoriga chiqadi, javob uning ostida oʻqiladi */
 const top = () => setTimeout(() => { const u = [...$('aim').querySelectorAll('.msg.u')].pop(); if (!u) return; if (innerWidth >= 1000) $('aim').scrollTo({ top: u.offsetTop - $('aim').offsetTop - 4, behavior: 'smooth' }); else u.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 40);
 /* javob yozilayotganda koʻrinish u bilan birga suriladi: savol tepaga chiqquncha. Foydalanuvchi oʻzi surgan boʻlsa — tegilmaydi (M.fw) */
 function follow() { const u = M.fw && [...$('aim').querySelectorAll('.msg.u')].pop(); if (!u) return; if (innerWidth >= 1000) { const y = u.offsetTop - $('aim').offsetTop - 4; if (y > $('aim').scrollTop + 1) $('aim').scrollTop = y; } else if (u.getBoundingClientRect().top > parseFloat(getComputedStyle(u).scrollMarginTop) + 1) u.scrollIntoView({ block: 'start' }); }
 /* javob chizmalari grafikda; k — bosilgan qatorning chizmasi (u oʻz taymfreymida, qolganlari xira) */
 const show = (m, k = null, tf = '') => { M.cur = m.i; M.hot = k; BD.show(m.d, tf || m.tf, k); };
 function shots() { put($('aish'), M.files.map((f, i) => `<button type="button" data-i="${i}" title="${esc(T('Olib tashlash'))}"><img src="${f._u || (f._u = URL.createObjectURL(f))}" alt="${esc(T('Skrinshot {0}', i + 1))}"><span aria-hidden="true">×</span></button>`).join('')); }

 // ---------- 1) tezkor tahlil ----------
 const facts = async () => { if (!M.F || Date.now() - M.F.got > 15e3) { M.F = await rpc('analyze'); M.F.got = Date.now(); } return M.F; };
 /* eng yaxshi strategiyalar: oxirgi kunlik sinovda isbotlangan yoki istiqbolli chiqqanlari */
 async function bests() {
  const r = await rpc('strats', { mode: S.m, cat: 1 }), N = new Map(((r.cat && r.cat.list) || []).map(x => [x.id, x.name])), p = r.rep, day = t => I18N.day(t * 1e3) + ' ' + new Date(t * 1e3).getFullYear();
  return { t: p && p.bars ? T('{0} ta sham, {1} dan {2} gacha. Har strategiya bir xil sharoitda, spred bilan sinalgan.', f0(p.bars), day(p.from), day(p.to)) : '', L: ((p && p.rows) || []).filter(x => x.st === 'proven' || x.st === 'maybe').sort((a, b) => (b.st === 'proven') - (a.st === 'proven') || b.avg - a.avg).slice(0, 5).map(x => ({ n: N.get(x.id) || x.id, st: x.st, w: Math.round(x.w * 100), a: x.avg, m: x.m })) };
 }
 /* m — Claude javob bera olmagan boʻlsa, oʻsha xabar oʻrniga bepul javob yoziladi (nt — sababi) */
 async function fast(q, k, m = push({ r: 'a', e: 'fast', w: 1 })) {
  m.w = 1; M.st = T('Hamma strategiya tekshirilmoqda…'); M.t0 = Date.now(); paint(); top();
  try {
   const F = await facts(), p = k ? { I: [k === 'entry' && S.m === 's' ? 'cf' : k], tf: '', p: null } : ANS.parse(q, F.p, S.m), has = x => p.I.includes(x), no = () => null, s = A.sesOf(A.ny(new Date(now()))), [chk, td, best] = await Promise.all([p.p != null ? rpc('analyze', { p: p.p }).then(x => x.chk) : null, has('dir') ? rpc('today').catch(no) : null, has('best') ? bests().catch(no) : null]);
   const r = ANS.ask(p, F, { T, f2, f0, dhm, dur, now, q, d: S.d, ui: A.UI, m: S.m, chk, fc: td && td.fc, best, lot: A.lot, cfg: S.cfg, ses: s ? T(A.SES[s]) : '', ai: site(), sm: innerWidth < 700 }); Object.assign(m, { b: r.b, d: r.d, tf: r.tf }); if (has('cf') && ANS.card(F)) m.k = F.cf; if (r.d.length) show(m);
  } catch (e) { m.er = errT(e); }
  delete m.w; save(); paint(); top();
 }

 // ---------- 2) Claude: javob shu sahifaga oqib keladi ----------
 const STN = { get_candles: 'Shamlar oʻqilmoqda…', check_price: 'Narx tekshirilmoqda…', draw_on_chart: 'Grafikka chizilmoqda…', web_search: 'Yangiliklar qidirilmoqda…' };
 /* oldingi yozishuv — faqat matni (narxlar har savolda yangidan olinadi) */
 const past = L => { const H = L.filter(m => !m.er && (m.x || m.b)).slice(-8).map(m => ({ r: m.r, x: (m.k ? `[confirmation table: BUY ${m.k.k[0]}/7, SELL ${m.k.k[1]}/7 at ${m.k.p}]\n` : '') + (m.b ? m.b.map(x => (x.h ? '## ' + x.h : x.p || (x.r ? `- ${x.r.a}: ${x.r.t} — ${x.r.m}` : ''))).filter(Boolean).join('\n') || '-' : m.x) })); while (H.length && H[0].r !== 'u') H.shift(); return H; };
 const begin = e => { const m = push({ r: 'a', e, x: '', w: 1 }); M.ctl = new AbortController(); M.t0 = Date.now(); M.st = T('Oʻylamoqda…'); M.fw = true; shots(); paint(); follow(); return m; }, live = m => { let at = 0; return v => { if (v.st) M.st = T(STN[v.st] || 'Oʻylamoqda…'); else { m.x = v.x; M.st = T('Yozmoqda…'); } if (v.st || Date.now() - at > 90) { at = Date.now(); paint(); follow(); } }; };
 const WHY = { sublimit: 'Claude limitingiz tugagan.', auth: 'Claude hisobidan chiqib ketilgan — qaytadan ulang.', plan: 'Bu Claude hisobida mos tarif yoʻq: Pro, Max yoki Team kerak.', wait: 'Oldingi savolga javob hali yozilmoqda.', limit: 'Bugungi AI savollari tugadi.', rate: 'Savollar juda tez yuborildi.', key: 'Saytdagi Claude kaliti qabul qilinmadi.', credit: 'Claude API hisobida mablagʻ tugagan.', off: 'AI hozir oʻchiq.', busy: 'Claude hozir band.', net: 'Claude bilan aloqa uzildi.', server: 'Server xatosi.' };
 async function b64(f) {   // rasm 1568 px gacha kichraytiriladi
  let o = f; try { const b = await createImageBitmap(f), k = Math.min(1, 1568 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); o = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)) || f; } catch (e) { }
  return { type: 'image', source: { type: 'base64', media_type: o.type || 'image/png', data: await new Promise((r, x) => { const q = new FileReader(); q.onload = () => r(String(q.result).split(',')[1]); q.onerror = x; q.readAsDataURL(o); }) } };
 }
 async function cloud(q, deep) {
  const h = past(M.L.slice(0, -1)), files = M.files.splice(0), m = begin('site'), on = live(m), tm = setInterval(paint, 1000); let er = '', until = 0;
  try {
   const img = (await Promise.all(files.map(b64))).map(x => x.source.data), r = await fetch('/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', cache: 'no-store', signal: M.ctl.signal, body: JSON.stringify({ q, h, img, deep, m: S.m, lang: I18N.lang }) }); if (r.status === 401) { er = 'server'; A.gate(A.ERR.auth); } else if (!r.ok) er = 'server';
   else {
    const rd = r.body.getReader(), dc = new TextDecoder(); let buf = '', end = false; const line = l => { if (!l.trim()) return; const v = JSON.parse(l); if (v.x != null) on({ x: v.x }); else if (v.k) { m.k = v.k; paint(); follow(); } else if (v.s) on({ st: v.s }); else if (v.d) { m.d = v.d; m.tf = v.tf || m.tf || ''; show(m); paint(); } else if (v.md) { m.md = v.md; if (own()) m.c = v.c; if (v.src && v.src.length) m.s = v.src; } if (v.e) { er = v.e; if (v.at) until = v.at; } if (v.end) end = true; };
    for (;;) { const { done, value } = await rd.read(); if (done) break; buf += dc.decode(value, { stream: true }); for (let i; (i = buf.indexOf('\n')) >= 0; buf = buf.slice(i + 1)) line(buf.slice(0, i)); } if (buf.trim()) line(buf); if (!end && !er) er = 'net';
   }
  } catch (e) { er = e.name === 'AbortError' ? 'stop' : 'net'; } clearInterval(tm); M.ctl = null; delete m.w;
  if (er === 'stop') m.er = T('Toʻxtatildi.'); else if (er === 'refusal') m.er = T('Claude bu savolga javob bermadi — savolni boshqacha yozib koʻring.'); else if (er === 'long') m.er = T('Javob uzun boʻlib ketdi va toʻxtadi.');
  else if (er && !m.x) { m.e = 'fast'; m.nt = `${until ? T('Claude limitingiz tugagan — {0} da yangilanadi.', dhm(until)) : T(WHY[er] || WHY.server)} ${T('Bepul tahlil javobi:')}`; delete m.x; delete m.k; return fast(q, '', m); }   // javobsiz qolmaydi
  else if (er) m.er = T(WHY[er] || WHY.server); save(); paint(); follow();
 }

 // ---------- oʻz kaliti bilan (ixtiyoriy, faqat shu brauzerda): soʻrov toʻgʻridan-toʻgʻri api.anthropic.com ga ----------
 const why = e => (e.name === 'AbortError' ? T('Toʻxtatildi.') : e instanceof TypeError ? T('Claude bilan aloqa yoʻq — internetni tekshiring.') : e.s === 401 ? T('Claude kaliti notoʻgʻri.') : e.s === 400 && /credit|balance/i.test(e.m) ? T('Claude API hisobida mablagʻ tugagan.') : e.s === 429 ? T('Claude limiti tugadi — biroz kuting.') : e.s >= 500 ? T('Claude hozir band — keyinroq urinib koʻring.') : e.s ? 'Claude: ' + e.m : T('Javobni oʻqib boʻlmadi — qayta urinib koʻring.')), hdr = () => ({ 'x-api-key': KEY.get(), 'anthropic-dangerous-direct-browser-access': 'true' });
 async function mine(q, md0) {
  const h = past(M.L.slice(0, -1)), files = M.files.splice(0), m = begin(md0), tm = setInterval(paint, 1000), IV = { M1: '1min', M5: '5min', M15: '15min', H1: '1h', H4: '4h', D1: '1day' };
  const exec = async (n, a) => {
   if (n === 'check_price') return { t: JSON.stringify((await rpc('analyze', { ai: true, p: +a.price })).ai) }; if (n === 'get_candles') { const c = Math.max(10, Math.min(300, Math.round(+a.count) || 100)), j = await (await fetch(`/api/td/time_series?symbol=${encodeURIComponent('XAU/USD')}&interval=${IV[a.timeframe] || '1h'}&outputsize=${c}`, { cache: 'no-store', credentials: 'same-origin' })).json(); return { t: 'time,open,high,low,close\n' + (j.values || []).slice(0, c).reverse().map(v => [String(v.datetime).slice(0, 16), ...['open', 'high', 'low', 'close'].map(k => (+v[k]).toFixed(2))].join()).join('\n') }; }
   if (n === 'draw_on_chart') { const D = LINES.draws(a.items, S.p); if (!D.length) return { t: 'Nothing was drawn: every item needs a type and a real price (and time1/time2 for trendlines and ranges).', err: 1 }; m.d = a.add && m.d ? m.d.concat(D) : D; if (IV[a.timeframe]) m.tf = a.timeframe; show(m); return { t: `Drawn ${D.length} of ${a.items.length} items.` }; } return { t: 'Unknown tool', err: 1 };
  };
  try {
   const { k, ...x } = await rpc('ai_data'), c = S.cfg; if (k && ANS.conf(q, S.m)) { m.k = k; paint(); } const r = await CL.chat({ fetch: (u, o) => fetch(u, o), headers: hdr(), signal: M.ctl.signal, model: md0, exec, on: live(m), messages: [...h.map(v => ({ role: v.r === 'u' ? 'user' : 'assistant', content: v.x })), { role: 'user', content: [...await Promise.all(files.map(b64)), { type: 'text', text: CL.context({ ...x, table: !!m.k, now: now(), lang: I18N.lang, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, bal: c.bal ? `balance ${c.bal} ${c.acct}, risk ${c.risk}% per trade` : '' }) }, { type: 'text', text: q || 'Analyse the attached screenshot.' }] }] }); m.x = r.x; m.c = r.c; if (r.src.length) m.s = r.src; if (r.er) m.er = r.er === 'refusal' ? T('Claude bu savolga javob bermadi — savolni boshqacha yozib koʻring.') : T('Javob uzun boʻlib ketdi va toʻxtadi.');
  } catch (e) { m.er = why(e); if (e.s === 401) panel(true, 'aikd'); } finally { clearInterval(tm); M.ctl = null; delete m.w; if (!m.x && !m.er) m.er = T('Javobni oʻqib boʻlmadi — qayta urinib koʻring.'); save(); paint(); follow(); }
 }

 // ---------- Claude ilovasidan kelgan chizma va xulosalar (ixtiyoriy ulagich) ----------
 async function sync() {
  if (M.sy) return; M.sy = true;
  try {
   const r = await rpc('board'), bt = LS.get('bt') || 0; M.bv = S.d ? Math.max(S.d.bv, r.v) : r.v; if (r.v <= bt) return; const N = r.msgs.filter(x => x.t > bt); let m = null; for (const x of N) m = push({ r: 'a', e: 'app', t: x.t, x: x.x }); if (r.items.length && !m) m = push({ r: 'a', e: 'app', t: r.v, x: T('Claude grafikka chizdi.') });
   if (m) panel(false); if (m && r.items.length) { m.d = r.items; m.tf = r.tf; show(m); } else if (!r.items.length && !N.length) { const c = M.L.find(x => x.i === M.cur); if (c && c.e === 'app') wipe(); } LS.set('bt', r.v); save(); paint(); if (m) setTimeout(() => { const e = $('aim').querySelector(`[data-i="${m.i}"]`); if (e && innerWidth >= 1000) $('aim').scrollTo({ top: e.offsetTop - $('aim').offsetTop - 4, behavior: 'smooth' }); }, 60);
  } catch (e) { } finally { M.sy = false; }
 }

 // ---------- «Sozlash» oynasi ----------
 const kb = t => `<kbd>${t}</kbd>`, ln = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`, CON = 'https://claude.ai/customize/connectors', mask = u => u.replace(/^https:\/\//, '').replace(/(\/mcp\/.{4}).*/, '$1••••');
 function panelIn() {
  const a = site(), o = own(), d = S.d || {}, K = d.aik, c = cc(), my = o && c.on, need = o && c.ok && !c.on, bad = my || d.ai ? '' : c.err === 'auth' ? T('Claude hisobidan chiqib ketilgan — qaytadan ulang.') : '', lim = my && c.lim ? T('Claude limitingiz tugagan — {0} da yangilanadi.', dhm(c.lim)) : '';
  txt($('ains'), lim || (my ? T('Ulangan: oʻz Claude tarifingiz javob beradi.') : a ? T('Yoqilgan: savolni yozasiz, javob shu sahifada chiqadi.') : bad || T('Hozir ulanmagan. Savollarga bepul tahlil javob beradi.'))); $('ains').className = 'mst' + (lim ? ' pw' : a ? ' on' : bad ? ' er' : '');
  txt($('aind'), my ? [T('Alohida pul yechilmaydi, odatdagi Claude limitingizdan ketadi. Bugun {0} ta savol.', c.n || 0), c.last && T('Oxirgi xato: {0}', c.last)].filter(Boolean).join(' ') : need ? T('API kalit kerak emas: oʻz tarifingiz (Pro, Max yoki Team) ishlaydi, alohida pul yechilmaydi. Faqat sizga javob beradi: obunani boshqalarga ishlatishga Anthropic ruxsat bermaydi.') : o || a ? '' : T('AI javobini sayt egasi yoqadi.'));
  $('ccs').hidden = !need; $('ccd').hidden = !(o && (c.on || c.err)); $('ccl').className = 'btn p' + (M.cw ? ' off' : ''); if (M.cl) $('ccl').href = M.cl; else $('ccl').removeAttribute('href'); txt($('ccl'), T(M.cl ? 'Claudeʼga kirish' : M.cw ? 'Tayyorlanmoqda…' : 'Havolani qayta olish'));
  const no = o && !K, kb1 = d.aie === 'key' ? T('Claude bu kalitni qabul qilmadi — yangisini qoʻying.') : d.aie === 'credit' ? T('Kalit bor, lekin API hisobida mablagʻ yoʻq.') : ''; $('aika').hidden = !o; if (o && !c.ok && !$('aika')._o) { $('aika')._o = 1; $('aika').open = true; }
  txt($('aian'), K ? [kb1 || T('Yoqilgan: saytning hamma foydalanuvchisiga javob beradi.'), T('Kalit: …{0}.', K[1]), d.aiu && T('Bugun {0} ta savol, sarflandi ≈${1}.', d.aiu[0], d.aiu[1].toFixed(d.aiu[1] < .1 ? 3 : 2)), d.aix && T('Oxirgi xato: {0}', d.aix)].filter(Boolean).join(' ') : T('Saytning boshqa foydalanuvchilariga ham Claude javob berishi uchun. Har savol API hisobidan toʻlanadi.'));
  put($('ainl'), no || (o && d.aie) ? [`${T('Claude API hisobiga mablagʻ qoʻshing: {0}. $5 yetadi.', ln('https://platform.claude.com/settings/billing', 'Buy credits'))} <span class="mute">${T('Max, Ultra yoki Team tarifingiz boʻlsa, toʻlamang: claude.ai da {0} boʻlimidan oylik bepul kreditni ulang.', kb('Settings › Billing › API credits'))}</span>`, T('{0} sahifasida {1} ni bosing va kalitni nusxalang.', ln('https://platform.claude.com/keys/api-keys', 'API keys'), kb('Create key')), T('Kalitni shu yerga qoʻying va saqlang:')].map(x => `<li><p>${x}</p></li>`).join('') : '');
  $('aisf').hidden = !(no || (o && d.aie)); $('aikr').hidden = !(o && K && (d.aie || K[0] === 'site')); $('airt').hidden = !d.aie; $('aikd0').hidden = !K || K[0] !== 'site'; $('aikd').hidden = o && !KEY.get();
  const l = linked(), ok = l ? ' class="ok"' : '', li = h => `<li${ok}>${h}</li>`; txt($('ails'), l ? T('Ulangan. Claude oxirgi marta {0} oldin murojaat qildi.', dur(now() - S.d.cu)) : T('Hali ulanmagan. Ulansa, shu yerda yashil chiqadi.')); $('ails').className = 'mst' + (l ? ' on' : ''); $('aikx').hidden = !KEY.get(); if (!$('aikm').open) return;
  put($('ailst'), li(`<p>${T('Koʻk tugmani bosing: havola nusxalanadi va Claude ochiladi. Kirish soʻrasa, emailingiz bilan kiring.')}</p><a class="btn${ok ? '' : ' p'}" data-lk="open" href="${CON}" target="_blank" rel="noopener">${M.cp === 'open' ? T('Nusxalandi ✓') : T('Nusxalash va Claudeʼni ochish')}</a><p class="lnk"><code id="ailk">${M.le ? esc(M.le) : M.cp === 'bad' ? esc(M.url) : M.url ? esc(mask(M.url)) : '…'}</code><button type="button" class="q" data-lk="copy">${M.cp === 'copy' ? T('Nusxalandi ✓') : M.cp === 'bad' ? T('Belgilang va nusxalang') : T('Faqat nusxalash')}</button></p>`)
   + li(`<p>${T('Claudeʼda {0} ni, keyin {1} ni bosing.', kb('+ Add'), kb('Add custom connector'))}</p>`) + li(`<p>${T('{0} joyiga havolani qoʻying ({1}) va {2} ni bosing.', kb('URL'), kb('Ctrl + V'), kb('Continue'))}</p>`) + li(`<p>${T('Nomiga {0} deb yozing. {1} da {2} ni tanlab, {3} ni bosing.', '<b>AI treyding</b>', kb('Sign-in method'), kb('No sign-in'), kb('Add'))}</p>`));
 }
 const copy = (t, k) => { const done = v => { M.cp = v; paint(); if (v === 'bad' && $('ailk')) getSelection().selectAllChildren($('ailk')); setTimeout(() => { if (M.cp === v) { M.cp = ''; paint(); } }, v === 'bad' ? 2e4 : 3e3); }; try { navigator.clipboard.writeText(t).then(() => done(k), () => done('bad')); } catch (e) { done('bad'); } };
 /* kompyuterda Claude oynasi grafik ustida, oʻng tomonda ochiladi — qadamlar chapda koʻrinib turadi; oyna ochilmasa, oddiy yangi varaq */
 function beside(e, a) {
  if (innerWidth < 1000) return; const z = outerWidth / innerWidth, x = Math.round(screenX + $('aic').getBoundingClientRect().right * z + 6), w = Math.max(560, Math.round(screenX + outerWidth - x - 8)), p = window.open(a.href, 'aittClaude', `popup=yes,left=${x},top=${Math.round(screenY + outerHeight - innerHeight * z)},width=${w},height=${Math.round(innerHeight * z) - 8}`); if (!p) return; try { p.opener = null; p.focus(); } catch (x) { } e.preventDefault();
 }
 const panel = (on, id) => { $('aik').hidden = !on; $('aic').classList.toggle('pan', on); if (on) { $('aism').textContent = ''; $('ccm').textContent = ''; if (own() && cc().ok && !cc().on && !M.cl) ccStart(); } else if (M.cl || M.cw) { M.cl = ''; M.cw = 0; rpc('cc_stop').catch(() => { }); } if (on) { if (id) $(id).open = true; panelIn(); (id === 'aikd' ? $('aikey') : $('aikc')).focus({ preventScroll: true }); if (innerWidth < 1000) $('aic').scrollIntoView({ block: 'start' }); } };
 async function link(fresh) { try { const r = await rpc('mcp_link', fresh ? { fresh: true } : {}); M.url = r.url; M.le = ''; } catch (e) { M.le = errT(e); } panelIn(); }

 // ---------- yuborish ----------
 function send(q, k) {
  q = String(q || '').trim(); if (M.ctl || (!q && !M.files.length) || (M.L.length && M.L[M.L.length - 1].w)) return; const e = eng(), f = M.files.length; push({ r: 'u', x: q, ...(f ? { n: f } : {}) }); clear();
  if (k && !f) return fast(q, k); if (MD[e]) return mine(q, e); if (site()) return cloud(q, e === 'deep'); if (KEY.get()) return mine(q, MD[LS.get('aim')] ? LS.get('aim') : 'claude-haiku-5-5');
  if (f) { M.files = []; shots(); push({ r: 'a', e: 'fast', b: [{ p: T('Skrinshotni oʻqish uchun AI yoqilgan boʻlishi kerak.') }, { x: ['ai'] }] }); save(); paint(); return top(); } fast(q);
 }
 const say = t => { $('aiks').textContent = t; }, clear = () => { $('aiq').value = ''; grow(); }, grow = () => { const e = $('aiq'); e.style.height = 'auto'; e.style.height = Math.min(e.scrollHeight + 2, 150) + 'px'; };
 /* grafikdagi AI chizmalarini oʻchirish; suhbat qoladi */
 function wipe() { M.cur = 0; M.hot = null; BD.show([], ''); if (S.tab === 'ai') paint(); }

 A.VIEW.ai = {
  open(first) { BD.dock($('aig')); if (first) panel(false); if (first && M.cur == null) { const m = M.L.slice().reverse().find(x => x.d && x.d.length); if (m && now() - m.t < 12 * A.H) show(m); } }, render() { BD.render(); paint(); if (S.d && S.d.bv > M.bv) sync(); }, tick: p => BD.tick(p), close: () => BD.full(false), wipe
 };
 $('aif').addEventListener('submit', e => { e.preventDefault(); if (M.ctl) M.ctl.abort(); else send($('aiq').value); });
 $('aiq').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!M.ctl) send($('aiq').value); } }); $('aiq').addEventListener('input', grow);
 for (const n of ['wheel', 'touchmove', 'pointerdown']) $('aim').addEventListener(n, () => { M.fw = false; }, { passive: true });
 $('aien').addEventListener('change', e => { const v = e.target.value; LS.set('eng', v); if (MD[v]) LS.set('aim', v); paint(); });
 $('aic').addEventListener('click', e => {
  const q = s => e.target.closest(s), a = q('[data-ask]'), r = q('[data-k]'), s = q('[data-show]'), find = i => M.L.find(m => m.i === +i); if (a) send(T(SG[a.dataset.ask]), a.dataset.ask); else if (r) { const m = find(r.dataset.m), k = +r.dataset.k; if (m) { M.cur === m.i && M.hot === k ? show(m) : show(m, k, r.dataset.tf); paint(); } } else if (s) { const m = find(s.dataset.show); if (m) { show(m); paint(); } } else if (q('[data-on]')) panel(true);
 });
 $('ainw').addEventListener('click', () => { if (M.ctl) M.ctl.abort(); M.L = []; save(); wipe(); if (S.d && S.d.bv) rpc('board_clear').catch(() => { }); $('aiq').focus({ preventScroll: true }); }); for (const i of ['aicn', 'aior']) $(i).addEventListener('click', () => panel(true)); $('aikc').addEventListener('click', () => { panel(false); $('aiq').focus({ preventScroll: true }); });
 const add = F => { for (const f of F) if (/^image\/(png|jpeg|webp)$/.test(f.type) && M.files.length < 4) M.files.push(f); shots(); }; $('aifi').addEventListener('change', e => { add(e.target.files); e.target.value = ''; }); $('aish').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { const [f] = M.files.splice(+b.dataset.i, 1); if (f && f._u) URL.revokeObjectURL(f._u); shots(); } }); addEventListener('paste', e => { if (S.tab === 'ai' && e.clipboardData && e.clipboardData.files.length) add(e.clipboardData.files); });
 /* oʻz Claude tarifini ulash (lib/cc.js): havola oyna ochilishi bilan tayyorlanadi, kod shu yerga qoʻyiladi. Parol va hisob — faqat Anthropic sahifasida */
 const CE = { old: 'Kirish vaqti oʻtib ketdi. Yangi havola tayyorlandi — qaytadan kiring.', code: 'Kod oʻtmadi. Yangi havola tayyorlandi — qaytadan kiring va kodni toʻliq nusxalang.', plan: WHY.plan, auth: 'Claude ruxsat bermadi — qaytadan urinib koʻring.', nolink: 'Kirish havolasi chiqmadi — qayta urinib koʻring.', noprog: 'Serverda Claude dasturi topilmadi.' }, csay = (t, x) => { $('ccm').textContent = t; $('ccm').className = x ? 'wr' : 'mute'; };
 async function ccStart() { const n = M.cw = Date.now(); M.cl = ''; panelIn(); let u = '', er = ''; try { const r = await rpc('cc_login'); u = r.url || ''; er = r.er || ''; } catch (e) { csay(errT(e), 1); } if (M.cw !== n) return; M.cw = 0; M.cl = u; if (er) csay(T(CE[er] || CE.nolink), 1); panelIn(); }
 async function ccCode() {
  const v = $('cck').value.trim(); if (!v || M.kb) return; M.kb = true; csay(T('Tekshirilmoqda… bir daqiqagacha choʻzilishi mumkin.'));
  try { const r = await rpc('cc_code', { code: v }), er = r.er; if (S.d) Object.assign(S.d, { ai: r.ai, cc: r.cc }); $('cck').value = ''; if (er) { csay(T(CE[er] || 'Claude hozir band.') + (r.why ? ` (${r.why})` : ''), 1); M.kb = false; if (er !== 'noprog') await ccStart(); return; } M.cl = ''; M.kb = false; panel(false); push({ r: 'a', e: 'fast', b: [{ p: T('Claude ulandi. Endi savolingizni yozing — javob shu yerda chiqadi.') }] }); save(); paint(); const w = $('aim').lastElementChild; setTimeout(() => { if (innerWidth >= 1000) $('aim').scrollTo({ top: 1e6, behavior: 'smooth' }); else if (w) w.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60); $('aiq').focus({ preventScroll: true }); return; } catch (e) { csay(errT(e), 1); }
  M.kb = false; paint();
 }
 $('ccf').addEventListener('submit', e => { e.preventDefault(); ccCode(); }); $('ccl').addEventListener('click', e => { if (!M.cl) { e.preventDefault(); if (!M.cw) ccStart(); } else setTimeout(() => $('cck').focus({ preventScroll: true }), 300); });
 $('ccd').addEventListener('click', async () => { const b = $('ccd'); if (!b._y) { b._y = 1; b.textContent = T('Rostdan uzilsinmi?'); setTimeout(() => { b._y = 0; b.textContent = T('Claudeʼni uzish'); }, 4000); return; } b._y = 0; b.textContent = T('Claudeʼni uzish'); try { const r = await rpc('cc_drop'); if (S.d) Object.assign(S.d, { ai: r.ai, cc: r.cc }); csay(T('Uzildi.')); ccStart(); } catch (e) { csay(errT(e), 1); } paint(); });
 // «Sozlash»: sayt kaliti (egasi — serverda shifrlangan holda saqlanadi), ulagich havolasi, oʻz kaliti
 const KE = { bad: 'Kalit «sk-ant-» bilan boshlanadi — uni toʻliq nusxalang.', none: 'Kalitni kiriting.', key: 'Claude bu kalitni qabul qilmadi — yangisini qoʻying.', credit: 'Kalit saqlandi, lekin API hisobida mablagʻ yoʻq. 1-qadamni bajaring va «Qayta tekshirish» ni bosing.', net: 'Claude bilan aloqa boʻlmadi — qayta urinib koʻring.' };
 async function siteKey(b) {
  const o = $('aism'), say = (t, x) => { o.textContent = t; o.className = x ? 'wr' : 'mute'; }; if (M.kb) return; M.kb = true; say(T('Tekshirilmoqda…'));
  try { const r = await rpc('ai_key', b), er = r.er; if (S.d) Object.assign(S.d, { ai: r.ai, aie: r.aie, aik: r.aik, aiu: r.aiu, aix: r.aix }); if (b.k && (!er || er === 'credit')) $('aisk').value = ''; if (er) say(T(KE[er] || 'Claude hozir band.'), 1); else { say(b.del ? T('Kalit oʻchirildi.') : ''); if (!b.del) { panel(false); $('aiq').focus({ preventScroll: true }); } } } catch (e) { say(errT(e), 1); } M.kb = false; paint();
 }
 $('aisf').addEventListener('submit', e => { e.preventDefault(); siteKey({ k: $('aisk').value }); }); $('airt').addEventListener('click', () => siteKey({}));
 $('aikd0').addEventListener('click', () => { const b = $('aikd0'); if (!b._y) { b._y = 1; b.textContent = T('Rostdan oʻchirilsinmi?'); setTimeout(() => { b._y = 0; b.textContent = T('Kalitni oʻchirish'); }, 4000); return; } b._y = 0; b.textContent = T('Kalitni oʻchirish'); siteKey({ del: true }); });
 $('aikm').addEventListener('toggle', () => { if ($('aikm').open) { panelIn(); if (!M.url) link(); } });
 $('aik').addEventListener('click', e => { const a = e.target.closest('[data-lk]'); if (!a) return; const k = a.dataset.lk; if (!M.url) return e.preventDefault(); copy(M.url, k); if (k === 'open') beside(e, a); });
 $('ailn').addEventListener('click', async () => { const b = $('ailn'); if (!b._y) { b._y = 1; b.textContent = T('Eski havola ishlamay qoladi. Davom etilsinmi?'); setTimeout(() => { b._y = 0; b.textContent = T('Yangi havola yaratish'); }, 5000); return; } b._y = 0; await link(true); b.textContent = T('Yangi havola tayyor — nusxalang.'); });
 $('aikf').addEventListener('submit', async e => { e.preventDefault(); const v = $('aikey').value.trim(), o = $('aiks'), old = KEY.get(); if (!v && !old) { say(T('Kalitni kiriting.')); return; } if (v) KEY.set(v); say(T('Tekshirilmoqda…')); o.classList.remove('bad'); try { const r = await fetch(CL.BASE + 'models?limit=1', { headers: { 'anthropic-version': CL.VERS, ...hdr() } }); if (!r.ok) throw await CL.fail(r); say(T('Kalit ishlayapti.')); $('aikey').value = ''; if (!site()) LS.set('eng', MD[LS.get('aim')] ? LS.get('aim') : 'claude-haiku-5-5'); panel(false); } catch (x) { say(why(x)); o.classList.add('bad'); if (x.s === 401 && v) KEY.set(old); } paint(); });
 $('aikx').addEventListener('click', () => { KEY.set(''); $('aikey').value = ''; say(T('Kalit oʻchirildi.')); if (MD[LS.get('eng')]) LS.set('eng', 'auto'); paint(); });
})();
