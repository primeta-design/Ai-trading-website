/* AI treyding — sayt asosi: kirish, server bilan aloqa, sahifalar, sarlavha, xabarlar.
   Sahifalar (chap menyu): Bugun (today.js), Trade (trade.js, grafik — chart.js), Signallar (signals.js), Strategiyalar (strats.js), AI (ai.js), Sozlama (settings.js). Hisob serverda: RPC «now» (3 s), «sigs», «sig», «today», «bt», «strats». */
(() => {
 'use strict';
 const V = '84', T = I18N.T, $ = i => document.getElementById(i), MIN = 6e4, H = 36e5, DAY = 864e5;
 const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
 const LS = { get: k => { try { return JSON.parse(localStorage.getItem('aitt.' + k)); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem('aitt.' + k, JSON.stringify(v)); } catch (e) { } } };
 const S = { d: null, p: null, pt: 0, skew: 0, tab: '', m: 'd', me: null, cfg: {}, snd: LS.get('snd') === true, ntf: LS.get('ntf') === true, fail: 0 };
 const VIEW = {}, txt = (e, t) => { if (e && e._x !== t) { e._x = t; e.textContent = t; e.classList.remove('bad'); } };
 /* put(e, html): faqat oʻzgargan joylar yangilanadi — har soniyada narx kelganda ham bosilayotgan tugma, fokus va ochilgan boʻlim joyida qoladi. data-keep — ichiga tegilmaydi (grafik) */
 function morph(a, b) {
  const x = [...a.childNodes], y = [...b.childNodes];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
   const p = x[i], q = y[i]; if (!q) { p.remove(); continue; } if (!p) { a.append(q); continue; } if (p.nodeName !== q.nodeName) { p.replaceWith(q); continue; }
   if (p.nodeType === 3) { if (p.data !== q.data) p.data = q.data; continue; } if (p.nodeType !== 1) continue;
   for (const t of [...p.attributes]) if (!q.hasAttribute(t.name) && t.name !== 'open') p.removeAttribute(t.name); for (const t of q.attributes) if (t.name !== 'open' && p.getAttribute(t.name) !== t.value) p.setAttribute(t.name, t.value); if (!q.hasAttribute('data-keep')) morph(p, q);
  }
 }
 const put = (e, h) => { if (!e || e._h === h) return false; e._h = h; const t = document.createElement('template'); t.innerHTML = h; morph(e, t.content); return true; };

 /* yigʻiladigan boʻlim (^): uzun matn va jadvallar. k — kalit: ochiq/yopiqligi eslab qolinadi, v — yopiq turganda ham koʻrinadigan qisqa natija, d — boshida ochiqmi */
 const FO = LS.get('fold') || {}, fold = (k, title, v, body, d) => `<details class="fold" data-f="${k}"${(FO[k] == null ? d : FO[k]) ? ' open' : ''}><summary><span>${title}</span>${v ? `<em>${v}</em>` : ''}</summary><div class="fb">${body}</div></details>`;
 document.addEventListener('click', e => { const s = e.target.closest('details[data-f]>summary'); if (s) setTimeout(() => { FO[s.parentNode.dataset.f] = s.parentNode.open; LS.set('fold', FO); }, 0); });

 // ---------- raqam va vaqt ----------
 const f2 = v => (v == null ? '—' : (+v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })), f0 = v => Math.round(+v).toLocaleString('en-US');
 const pip = v => (Math.abs(v) < .05 ? '' : v > 0 ? '+' : '−') + (Math.abs(v) < 10 ? String(+Math.abs(v).toFixed(1)) : f0(Math.abs(v)));
 const now = () => Date.now() + S.skew, p2 = n => String(n).padStart(2, '0'), hm = t => { const d = new Date(t); return p2(d.getHours()) + ':' + p2(d.getMinutes()); }, hms = t => hm(t) + ':' + p2(new Date(t).getSeconds()), dhm = t => I18N.day(t) + ' ' + hm(t);
 const dur = ms => { const s = Math.max(0, Math.round(ms / 1e3)), m = Math.round(s / 60), h = Math.floor(m / 60), d = Math.floor(h / 24); return s < 60 ? T('{0} soniya', s) : m < 60 ? T('{0} daqiqa', m) : h < 48 ? T('{0} soat', h) + (m % 60 ? ' ' + T('{0} daq', m % 60) : '') : T('{0} kun', d) + (h % 24 ? ' ' + T('{0} soat', h % 24) : ''); };
 const ago = ms => { const h = Math.floor(ms / H); return h >= 10 && h < 48 ? T('{0} soat', h) : h >= 48 ? T('{0} kun', Math.floor(h / 24)) : dur(ms); };   // faqat eng katta birlik
 const money = v => { const c = S.cfg.acct === 'USC', a = f2(Math.abs(v)); return (v < 0 ? '−' : '') + (c ? a + ' USC' : '$' + a); };
 /* Lot: balans va riskdan, spred (2.5 pips) bilan. 1 lot = 100 unsiya; eng kichigi 0.01 */
 const SPR = .25;
 function lot(e, sl) { const c = S.cfg, d = Math.abs(e - sl) + SPR; if (!(c.bal > 0) || !(d > SPR)) return null; let l = Math.floor(c.bal * c.risk / 100 / (d * 100) / .01 + 1e-9) / 100; const min = l < .01; if (min) l = .01; const loss = l * d * 100; return { l, min, loss, pc: loss / c.bal * 100, of: p => l * p * 10 }; }

 // ---------- server ----------
 const ERR = { creds: 'Email yoki parol notoʻgʻri.', locked: '5 marta xato kiritildi — akkaunt 15 daqiqaga bloklandi.', weak: 'Parol kamida 8 belgidan iborat boʻlsin.', setup: 'Birinchi kirish kodi notoʻgʻri.', done: 'Sayt egasi allaqachon yaratilgan — oddiy kiring.', invite_bad: 'Taklif havolasi eskirgan yoki ishlatilgan. Sayt egasidan yangisini soʻrang.', exists: 'Bu email bilan akkaunt allaqachon bor.', email: 'Email notoʻgʻri.', wrong: 'Kod notoʻgʻri.', auth: 'Sessiya tugagan — qayta kiring.', role: 'Bu amal faqat sayt egasi uchun.', rate: 'Juda koʻp urinish — birozdan keyin qayta urinib koʻring.', notg: 'Serverda Telegram bot ulanmagan.', tgdown: 'Telegram bot hozir ishlamayapti.', server: 'Server xatosi.' };
 const errT = e => (e instanceof TypeError ? T('Server bilan aloqa yoʻq.') : T(ERR[e && e.err] || 'Xato yuz berdi — qayta urinib koʻring.'));
 async function rpc(a, o) {
  const r = await fetch('/api/rpc', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', cache: 'no-store', body: JSON.stringify(Object.assign({ a }, o || {})) });
  if (!r.ok) throw { err: r.status === 429 ? 'rate' : 'server' }; const j = await r.json(); if (!j.ok) { if (j.err === 'auth' && a !== 'me') gate(ERR.auth); throw j; } return j;
 }

 // ---------- kirish ----------
 const G = { mode: 'login', inv: '' }, dev = () => { const u = navigator.userAgent; return (/iPhone|iPad/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : 'Windows') + ' · ' + (/Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'brauzer'); };
 function step(n) { $('auf1').hidden = n !== 1; $('auf3').hidden = n !== 3; setTimeout(() => (n === 1 ? ($('aue').value ? $('aup') : $('aue')) : $('aut')).focus(), 60); }
 function gateText() {
  const m = G.mode; $('auh').textContent = T(m === 'setup' ? 'Birinchi sozlash' : m === 'invite' ? 'Taklif' : m === 'reset' ? 'Yangi parol' : 'Saytga kirish');
  $('aun').textContent = T(m === 'setup' ? 'Siz sayt egasisiz: serverdagi birinchi kirish kodi, emailingiz va yangi parol.' : m === 'login' ? 'Email va parolingiz bilan kiring.' : 'Parol oʻylab toping (kamida 8 belgi).');
  $('aus').textContent = T(m === 'login' ? 'Kirish' : 'Saqlash va kirish'); $('ausc').hidden = m !== 'setup'; $('aupw2').hidden = m === 'login'; $('aup').autocomplete = m === 'login' ? 'current-password' : 'new-password';
 }
 async function gate(msg) {
  if (S.gate) { $('aum').textContent = msg ? T(msg) : ''; step(1); return; } S.gate = true; S.me = null; document.body.classList.add('locked'); $('auth').hidden = false; $('aum').textContent = msg ? T(msg) : ''; G.mode = 'login'; gateText(); step(1);
  let inv = null; try { inv = new URLSearchParams(location.search).get('invite'); } catch (e) { }
  try {
   if (inv) { try { const r = await rpc('invite_info', { token: inv }); G.mode = r.kind === 'reset' ? 'reset' : 'invite'; G.inv = inv; $('aue').value = r.email; $('aue').readOnly = true; gateText(); return; } catch (e) { $('aum').textContent = errT(e); } }
   const r = await rpc('state'); if (r.setup) { G.mode = 'setup'; gateText(); }
  } catch (e) { $('aum').textContent = errT(e); }
 }
 async function login(r) {
  S.gate = false; document.body.classList.remove('locked'); $('auth').hidden = true; for (const i of ['aup', 'aup2', 'aut', 'ausci']) $(i).value = ''; if (G.mode !== 'login') { G.mode = 'login'; $('aue').readOnly = false; try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { } }
  await enter(r && r.cfg ? r : null);
 }
 const busy = async (b, f) => { b.disabled = true; $('aum').textContent = ''; try { await f(); } catch (e) { $('aum').textContent = errT(e) + (e && e.err === 'creds' && e.left != null && e.left < 3 ? ' ' + T('Yana {0} ta urinish qoldi.', e.left) : ''); } finally { b.disabled = false; } };
 $('auf1').addEventListener('submit', ev => { ev.preventDefault(); const e = $('aue').value.trim().toLowerCase(), p = $('aup').value;
  if (!p) { $('aum').textContent = T('Parolni kiriting.'); return; } if (G.mode !== 'login') { if (p.length < 8) { $('aum').textContent = T(ERR.weak); return; } if (p !== $('aup2').value) { $('aum').textContent = T('Parollar bir xil emas.'); return; } }
  busy($('aus'), async () => { const r = await (G.mode === 'setup' ? rpc('setup', { code: $('ausci').value, email: e, password: p, dev: dev() }) : G.mode === 'login' ? rpc('login', { email: e, password: p, dev: dev() }) : rpc('accept', { token: G.inv, password: p, dev: dev() })); if (r.need === 'totp') { $('aut').value = ''; $('aun').textContent = T('Authenticator kodi yoki 10 belgili tiklash kodi.'); step(3); } else await login(r); }); });
 $('auf3').addEventListener('submit', ev => { ev.preventDefault(); busy($('auf3').querySelector('button'), async () => login(await rpc('verify2', { code: $('aut').value, dev: dev() }))); });
 async function enter(r) {
  try { S.me = r || await rpc('me'); } catch (e) { if (e && e.err === 'auth') return gate(); net(e); setTimeout(() => enter(), 4e3); return; }
  S.cfg = S.me.cfg || {}; const o = {}; let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { } if (tz && LS.get('tz') !== tz) o.tz = tz; if (S.cfg.lang !== I18N.lang) o.lang = I18N.lang; if (Object.keys(o).length) rpc('prefs', o).then(() => LS.set('tz', tz)).catch(() => { });   // Telegram xabarlari shu tilda va shu vaqtda
  net(null); show(); poll();
 }

 // ---------- holat: har 3 soniyada ----------
 let pb = false, bg = 0;
 async function poll() {
  if (pb || !S.me) return; pb = true;
  try { const r = await rpc('now'); S.skew = Math.abs(r.t - Date.now()) > 2e3 ? r.t - Date.now() : 0; if (r.v && r.v !== V && reload(r.v)) return; const a = S.d; S.d = r; if (r.p != null && (S.p == null || r.at >= S.pt || !r.live)) { S.p = r.p; S.pt = r.at || 0; } net(null); alerts(a, r); render(); } catch (e) { if (e && e.err !== 'auth') net(e); } finally { pb = false; }
 }
 /* server yangilangan — sahifa bir marta oʻzi qayta yuklanadi (matn kiritilayotgan boʻlsa kutadi) */
 function reload(v) { try { if (/INPUT|SELECT/.test((document.activeElement || {}).tagName || '') || sessionStorage.getItem('aitt.rl') === v) return false; sessionStorage.setItem('aitt.rl', v); } catch (e) { return false; } location.reload(); return true; }
 function net(e) { S.fail = e ? S.fail + 1 : 0; const n = $('net'); n.hidden = S.fail < 2; if (S.fail > 1) n.textContent = errT(e) + ' ' + T('Qayta urinilmoqda…'); }
 const openMkt = () => S.d && S.d.stop.k !== 'closed';
 /* jonli narx: har soniyada, bozor ochiq va sahifa koʻrinib turganda */
 let tb = false;
 async function tick() {
  if (tb || !S.me || document.hidden || !['today', 'trade', 'signal', 'ai'].includes(S.tab) || !openMkt()) return; tb = true;
  try { const r = await fetch('/api/tick', { cache: 'no-store', credentials: 'same-origin' }), j = r.ok ? await r.json() : null; if (j && j.ok && j.p > 0) { S.p = j.p; S.b = j.b; S.a = j.a; S.pt = Math.max(S.pt, now()); S.lv = Date.now(); const v = VIEW[S.tab]; price(); if (v && v.tick) v.tick(j.p); } } catch (e) { } finally { tb = false; }
 }

 // ---------- signal xabarlari (oyna, ovoz, brauzer bildirishnomasi) ----------
 let ac = null, tm = 0; const seen = new Set(LS.get('seen') || []);
 const sd = s => (s > 0 ? 'BUY' : 'SELL'), TY = m => (m === 's' ? T('Skalping') : m === 'a' ? 'AI signal' : 'Day trade');
 function beep() { if (!S.snd) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume && ac.resume(); const t = ac.currentTime; for (let i = 0; i < 3; i++) { const o = ac.createOscillator(), g = ac.createGain(), s = t + i * .28; o.frequency.value = i === 2 ? 1175 : 880; g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(.25, s + .02); g.gain.exponentialRampToValueAtTime(.0001, s + .2); o.connect(g); g.connect(ac.destination); o.start(s); o.stop(s + .22); } } catch (e) { } }
 function push(m, go) { try { if (!S.ntf || !('Notification' in window) || Notification.permission !== 'granted') return; const o = { body: m, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'aitt' + Date.now(), vibrate: [200, 100, 200], data: { go } }; if (navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.showNotification('AI treyding', o)).catch(() => { }); else new Notification('AI treyding', o); } catch (e) { } }
 function say(k, m, go) { if (seen.has(k)) return; seen.add(k); LS.set('seen', [...seen].slice(-60)); $('tt').textContent = m; $('tgo').href = go; $('toast').hidden = false; clearTimeout(tm); tm = setTimeout(() => { $('toast').hidden = true; }, 45e3); beep(); push(m, go); }
 function alerts(a, r) {
  const t = now(); for (const m of ['d', 's']) {
   const o = r.open[m], w = `${TY(m)}: `; if (o && !o.lkd && t - o.t < 3 * MIN) say('n' + m + o.id, w + T('{0} {1} — hozir kiring: {2}. SL {3}, nishon {4}.', sd(o.s), f0(o.L), f2(o.e), f2(o.sl), f2(o.tp)), m === 's' ? '#skalping' : '#day');
   if (o && o.lkd && t - (o.la || 0) < 5 * MIN) say('l' + m + o.id, w + T('SL ni {0} ga suring — foyda qulflanadi.', f2(o.sn)), m === 's' ? '#skalping' : '#day');
  }
  /* AI signallari: bot topgani va suhbatdagi gʻoya (sharti bajarilganda); SMC rejasi — faqat tasdiqlangan boʻlsa */
  for (const o of (r.a && r.a.L) || []) {
   if (o.src === 's' && !(o.z && o.z.n === 3 && o.h && o.h[3] > 1)) continue; if (o.st === 'open' && !o.lkd && t - o.t < 3 * MIN) say('na' + o.id, 'AI signal: ' + T('{0} — sharti bajarildi, hozir kiring: {1}. SL {2}, nishon {3}.', sd(o.s), f2(o.e), f2(o.sl), f2(o.tp)), '#skalping');
   if (o.st === 'open' && o.lkd && t - (o.la || 0) < 5 * MIN) say('la' + o.id, 'AI signal: ' + T('SL ni {0} ga suring — foyda qulflanadi.', f2(o.sn)), '#skalping'); if (a && o.st === 'closed' && o.p != null && t - o.xt < 3 * MIN) say('ea' + o.id, 'AI signal: ' + T('{0} {1} yopildi: {2} pips.', sd(o.s), f2(o.e), pip(o.p)), '#signal');
  }
  if (a && r.bv > a.bv && S.tab !== 'ai') say('b' + r.bv, T('Claude grafigingizga chizdi.'), '#ai');
  if (a) for (const x of r.end) if (t - x.xt < 3 * MIN) say('e' + x.m + x.id, `${TY(x.m)}: ` + T('{0} {1} yopildi: {2} pips.', sd(x.s), f0(x.L), pip(x.p)), '#signal');
 }
 $('tx').addEventListener('click', () => { $('toast').hidden = true; }); $('tgo').addEventListener('click', () => { $('toast').hidden = true; });

 // ---------- sarlavha: soat va sessiyalar tasmasi ----------
 const ny = d => { const o = {}; for (const p of new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(d)) o[p.type] = +p.value; return (o.hour % 24) * 60 + o.minute; };
 const SES = { as: 'Osiyo', lo: 'London', ny: 'New York' }, sesOf = m => (m >= 1200 || m < 120 ? 'as' : m < 420 ? 'lo' : m < 720 ? 'ny' : '');
 let rk = '';
 function clock() {
  const t = now(), d = new Date(t), d0 = new Date(t); d0.setHours(0, 0, 0, 0); txt($('now'), hm(t)); const k = d0.getTime() + I18N.lang;
  if (rk !== k) { rk = k; const A = []; let c = null; for (let i = 0; i < 96; i++) { const s = sesOf(ny(new Date(d0.getTime() + i * 9e5))); if (c && c.s === s) c.b = i + 1; else { if (c && c.s) A.push(c); c = { s, a: i, b: i + 1 }; } } if (c && c.s) A.push(c);
   $('rib').innerHTML = A.map(g => `<i class="${g.s}" style="left:${g.a / .96}%;width:${(g.b - g.a) / .96}%"><span>${T(SES[g.s])}</span><small>${hm(d0.getTime() + g.a * 9e5)}</small></i>`).join('') + '<s></s>'; $('rib').setAttribute('aria-label', T('Savdo sessiyalari') + ': ' + A.map(g => `${T(SES[g.s])} ${hm(d0.getTime() + g.a * 9e5)}–${hm(d0.getTime() + g.b * 9e5)}`).join(', ')); }
  $('rib').lastElementChild.style.left = ((t - d0) / 864e3).toFixed(2) + '%';
  const s = sesOf(ny(d)), cl = S.d && !openMkt(); txt($('ses'), cl ? T('Bozor yopiq') : s ? T(SES[s]) : T('Bozor ochiq')); $('ses').className = 'ses' + (cl ? '' : ' on');
 }
 function price() { txt($('px'), S.p == null ? '—' : f2(S.p)); }

 // ---------- sahifalar ----------
 const PG = { bugun: ['today'], day: ['trade', 'd'], skalping: ['trade', 's'], signal: ['signal'], strategiya: ['strat'], ai: ['ai'], sozlama: ['set'], prognoz: ['today'], asosiy: ['trade', 'd'], grafik: ['trade', 'd'], signallar: ['signal'], jurnal: ['strat'] }, TT = { today: 'Bugun', trade: 'Trade', signal: 'Signallar', strat: 'Strategiyalar', ai: 'AI tahlil', set: 'Sozlama' };   // prognoz … jurnal — eski havolalar
 function show() {
  const [t, m] = PG[location.hash.slice(1)] || PG.bugun; if (m) { S.m = m; LS.set('m', m); } else if (!S.tab && LS.get('m') === 's') S.m = 's'; const was = S.tab; S.tab = t;
  for (const v of Object.keys(TT)) $('v-' + v).hidden = v !== t; for (const a of $('side').querySelectorAll('a')) if (a.dataset.p === t) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  for (const a of document.querySelectorAll('[data-p=trade]')) a.href = S.m === 's' ? '#skalping' : '#day';
  if (was !== t) { scrollTo(0, 0); if (VIEW[was] && VIEW[was].close) VIEW[was].close(); } if (VIEW[t] && VIEW[t].open) VIEW[t].open(was !== t); render(); if (was !== t && was) poll();
 }
 function render() {
  if (!S.me) return; clock(); price(); txt($('pgt'), T(TT[S.tab] || '')); title(); const d = S.d, st = $('mst'), [c, w] = robot(); $('ndot').hidden = !(d && (d.open.d || d.open.s || (d.a && d.a.L.some(r => r.st === 'open')))); txt(st, w); st.className = 'mst ' + c;
  $('px').classList.toggle('old', !(d && d.live)); if (VIEW[S.tab] && VIEW[S.tab].render) VIEW[S.tab].render();
 }
 /* brauzer yorligʻi: ochiq savdo boʻlsa — u, boʻlmasa sahifa nomi */
 const title = () => { const o = S.d && (S.d.open[S.m] || S.d.open.d || S.d.open.s), t = (o ? `● ${sd(o.s)} ${f0(o.L)} · ` : '') + `${T(TT[S.tab] || '')} — AI treyding`; if (document.title !== t) document.title = t; };
 /* robot holati: [rang, matn] */
 const robot = () => { const d = S.d; return !d ? ['', T('Yuklanmoqda…')] : d.hb != null && d.hb > 15 * MIN ? ['er', T('Robot javob bermayapti')] : ['closed', 'off', 'sun', 'brk', 'news', 'data'].includes(d.stop.k) ? ['pw', T('Pauza')] : ['on', T('Robot kuzatmoqda')]; };

 // ---------- chap menyu: keng ekranda yonda turadi (☰ bilan yigʻiladi), tor ekranda ☰ bilan ustiga chiqadi ----------
 const wide = matchMedia('(min-width:1180px)'), side = $('side'), isOpen = () => (wide.matches ? !document.body.classList.contains('noside') : side.classList.contains('on'));
 function menu(on, save) {
  if (wide.matches) { side.classList.remove('on'); $('scrim').hidden = true; document.body.classList.toggle('noside', !on); if (save) LS.set('side', on); } else { document.body.classList.remove('noside'); side.classList.toggle('on', on); $('scrim').hidden = !on; if (save && on) (side.querySelector('[aria-current]') || side.querySelector('a')).focus({ preventScroll: true }); else if (save) $('menu').focus({ preventScroll: true }); }
  side.inert = !on; $('menu').setAttribute('aria-expanded', String(on));
 }
 $('menu').addEventListener('click', () => menu(!isOpen(), 1)); $('sx').addEventListener('click', () => menu(false, 1)); $('scrim').addEventListener('click', () => menu(false, 1)); side.addEventListener('click', e => { if (e.target.closest('a') && !wide.matches) menu(false); });
 addEventListener('keydown', e => { if (e.key === 'Escape' && !wide.matches && isOpen()) menu(false, 1); }); const lay = () => menu(wide.matches && LS.get('side') !== false); wide.addEventListener('change', lay); lay();
 addEventListener('hashchange', () => { if (S.me) show(); });
 addEventListener('visibilitychange', () => { if (!document.hidden) { poll(); render(); } });
 setInterval(() => { if (document.hidden && ++bg % 4) return; poll(); }, 3e3); setInterval(tick, 1e3); setInterval(() => { if (!document.hidden) clock(); }, 1e3);

 window.APP = { V, S, T, $, esc, put, txt, fold, LS, VIEW, rpc, errT, ERR, f2, f0, pip, hm, hms, dhm, dur, ago, money, lot, now, side: sd, robot, TY, SES, sesOf, ny, render, poll, show, gate, MIN, H, DAY, beep, SPR };
 function start() { I18N.page(); clock(); if ('serviceWorker' in navigator && location.protocol === 'https:') { navigator.serviceWorker.register('./sw.js').catch(() => { }); navigator.serviceWorker.addEventListener('message', e => { if (e.data && /^#\w+$/.test(e.data.go || '')) location.hash = e.data.go; }); } enter(); }
 addEventListener('DOMContentLoaded', start);
})();
