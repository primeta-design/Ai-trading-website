/* AI sahifasi: chapda suhbat, oʻngda grafik (Trade sahifasidagi grafikning oʻzi — trade.js A.BD). Savolga javob beruvchilar:
   1) tezkor tahlil — bepul va bir zumda: assets/ans.js, hamma strategiya hisobidan (RPC «analyze»);
   2) foydalanuvchining oʻz Claude ilovasi — shaxsiy ulagich havolasi orqali (lib/mcp.js): Claude uning hisobidan ishlaydi, chizmasi va xulosasi shu yerga keladi (RPC «board»);
   3) Claude API kaliti — shu sahifaning oʻzida yozishish: soʻrov brauzerdan toʻgʻridan-toʻgʻri api.anthropic.com ga ketadi, kalit faqat shu qurilmada (localStorage) turadi.
   Hech biri robot signali emas va signallar hisobiga kirmaydi. */
(() => {
 'use strict';
 const A = window.APP, { S, T, $, esc, put, txt, LS, rpc, errT, f2, f0, hm, dhm, dur, now } = A, BD = A.BD, API = 'https://api.anthropic.com/v1/', KS = 'aitt.key.an', KEY = { get: () => { try { return localStorage.getItem(KS) || ''; } catch (e) { return ''; } }, set: v => { try { v ? localStorage.setItem(KS, v) : localStorage.removeItem(KS); } catch (e) { } } };
 const MD = { 'claude-sonnet-5-6': ['Claude Sonnet 5.6', 2, 10], 'claude-opus-5-6': ['Claude Opus 5.6', 4, 20], 'claude-haiku-5-5': ['Claude Haiku 5.5', .1, .5] }, LN = { uz: 'Uzbek (Latin script)', en: 'English', ru: 'Russian' };   // narx: 1 mln token uchun $ (kirish, chiqish)
 const SG = { full: 'Toʻliq tahlil', zone: 'Juda kuchli zonalar', snr: 'Kuchli SNR chiziqlari', trend: 'Trend chiziqlari', flat: 'Flat va retest', entry: 'Hozir kirsam boʻladimi?', smc: 'Order blok va FVG' }, SH = { full: 'Toʻliq', zone: 'Zonalar', snr: 'SNR', trend: 'Trend', flat: 'Flat', entry: 'Kirsam?', smc: 'OB, FVG' };   // SH — suhbat boshlangach, qisqa nomlari
 const M = { L: (LS.get('chat') || []).filter(m => m && m.i), cur: null, hot: null, ctl: null, st: '', t0: 0, files: [], bv: 0, sy: false, F: null, url: '', le: '', cp: '' }, eng = () => { const v = LS.get('eng'); return v === 'app' || MD[v] ? v : 'auto'; }, model = () => (MD[eng()] ? eng() : MD[LS.get('aim')] ? LS.get('aim') : 'claude-sonnet-5-6'), linked = () => !!(S.d && S.d.cu);

 // ---------- matn → HTML: sarlavha, roʻyxat, jadval, qalin ----------
 const inl = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])[*_]([^*_\s][^*_]*)[*_](?=[\s).,;:!?]|$)/g, '$1<i>$2</i>');
 function md(x) {
  const out = []; let L = null; const end = () => { if (L) out.push(L.k === 'table' ? `<div class="tw"><table class="pt">${L.a.map((r, i) => `<tr>${r.map(c => (i ? `<td>${c}</td>` : `<th scope="col">${c}</th>`)).join('')}</tr>`).join('')}</table></div>` : `<${L.k}>${L.a.map(v => `<li>${v}</li>`).join('')}</${L.k}>`); L = null; }, add = (k, v) => { if (!L || L.k !== k) { end(); L = { k, a: [] }; } L.a.push(v); };
  for (const q of String(x || '').split('\n')) { const s = q.trim(); let m; if (!s) end(); else if ((m = /^#{1,6}\s+(.*)/.exec(s))) { end(); out.push(`<h3>${inl(m[1])}</h3>`); } else if (/^\|.*\|$/.test(s)) { if (!/^\|[\s:|-]+\|$/.test(s)) add('table', s.slice(1, -1).split('|').map(c => inl(c.trim()))); } else if (/^([-*_])\1{2,}$/.test(s)) end(); else if ((m = /^[-*•]\s+(.*)/.exec(s))) add('ul', inl(m[1])); else if ((m = /^\d+[.)]\s+(.*)/.exec(s))) add('ol', inl(m[1])); else { end(); out.push(`<p>${inl(s)}</p>`); } }
  end(); return out.join('');
 }

 // ---------- suhbat koʻrinishi ----------
 const save = () => LS.set('chat', M.L.slice(-24).map(({ w, ...m }) => m)), push = m => { M.L.push({ i: Date.now() + M.L.length, t: now(), ...m }); return M.L[M.L.length - 1]; }, who = e => (e === 'fast' ? T('Tezkor tahlil') : e === 'app' ? T('Sizning Claudeʼingiz') : (MD[e] || [e])[0]), day = t => new Date(t).toDateString() === new Date(now()).toDateString();
 const chips = (L, m) => `<div class="asg">${L.map(k => (k === 'claude' ? `<button type="button" class="p" data-cl="${m.q || ''}">${T(linked() ? 'Claudeʼda soʻrash' : 'Claudeʼni ulash')}</button>` : `<button type="button" data-ask="${k}">${T(SG[k])}</button>`)).join('')}</div>`;
 const CL = { mute: 'mute', warn: 'wr', lead: 'ld2' }, row = (x, m) => { const c = x.s > 0 ? 'buy' : x.s < 0 ? 'sell' : '', on = M.cur === m.i && M.hot === x.k, h = `<b class="n">${esc(x.a)}</b><span>${esc(x.t)}</span>${x.g ? `<em title="${esc(T(['', 'oʻrtacha', 'kuchli', 'juda kuchli'][x.g]))}">${'●'.repeat(x.g)}<i>${'●'.repeat(3 - x.g)}</i></em>` : ''}<small>${esc(x.m)}</small>`; return x.k == null ? `<div class="rw1 ${c}">${h}</div>` : `<button type="button" class="rw1 ${c}" data-m="${m.i}" data-k="${x.k}" data-tf="${x.tf || ''}" aria-pressed="${on}">${h}</button>`; };
 function blocks(m) { let o = '', g = false; for (const x of m.b) { if (!!x.r !== g) { o += g ? '</div>' : '<div class="rws">'; g = !g; } o += x.h ? `<h3>${esc(x.h)}</h3>` : x.p ? `<p class="${CL[x.c] || ''}">${esc(x.p)}</p>` : x.r ? row(x.r, m) : x.x ? chips(x.x, m) : ''; } return o + (g ? '</div>' : ''); }
 function msg(m) {
  if (m.r === 'u') return `<div class="msg u" data-i="${m.i}">${m.n ? `<small>${T('{0} ta skrinshot', m.n)}</small>` : ''}${esc(m.x)}</div>`; const st = m.w ? `<p class="wt">${esc(M.st)} <span>${Math.max(0, Math.round((Date.now() - M.t0) / 1e3))} s</span></p>` : '';
  return `<div class="msg a" data-i="${m.i}">${m.b ? blocks(m) : m.x ? `<div class="md">${md(m.x)}</div>` : ''}${st}${m.er ? `<p class="wr">${esc(m.er)}</p>` : ''}${m.s && m.s.length ? `<p class="mute">${T('Manbalar')}: ${m.s.map(([u, t]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(', ')}</p>` : ''}${m.w ? '' : `<p class="mf"><span>${who(m.e)} · ${day(m.t) ? hm(m.t) : dhm(m.t)}${m.c ? ` · ≈$${m.c < .01 ? m.c.toFixed(3) : m.c.toFixed(2)}` : ''}</span>${m.d && m.d.length && M.cur !== m.i ? `<button type="button" class="q" data-show="${m.i}">${T('Grafikda koʻrsatish')}</button>` : ''}</p>`}</div>`;
 }
 function paint() {
  const e = !M.L.length, h = new Date(now()).getHours(), b = !!M.ctl; $('aic').classList.toggle('em0', e); put($('aim'), M.L.map(msg).join('')); txt($('aih'), T(h < 5 || h > 22 ? 'Xayrli tun' : h < 11 ? 'Xayrli tong' : h < 17 ? 'Xayrli kun' : 'Xayrli oqshom')); put($('aisg'), Object.entries(SG).map(([k, t]) => `<button type="button" data-ask="${k}"${e ? '' : ` title="${esc(T(t))}"`}>${e ? T(t) : window.TXT[SH[k]] ? T(SH[k]) : SH[k]}</button>`).join(''));
  put($('aien'), `<option value="auto">${T('Avto')}</option><option value="app">${T('Claude — oʻz hisobim')}</option><optgroup label="${esc(T('API kalit bilan'))}">${Object.entries(MD).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</optgroup>`); if ($('aien').value !== eng()) $('aien').value = eng();
  const l = linked(), g = MD[eng()]; txt($('aist'), g ? g[0] : l ? T('Claude ulangan') : T('Tezkor tahlil — bepul')); $('aist').className = 'mst' + (g || l ? ' on' : ''); $('aigo').classList.toggle('stop', b); $('aigo').setAttribute('aria-label', T(b ? 'Toʻxtatish' : 'Yuborish')); $('ainw').hidden = e; txt($('aicn'), T(l ? 'Ulanish' : 'Claudeʼni ulash')); txt($('aior'), T(l ? 'Claude ulangan — sozlash' : 'Yoki oʻz Claude hisobingizni ulang'));
  txt($('ails'), l ? T('Ulangan. Claude oxirgi marta {0} oldin murojaat qildi.', dur(now() - S.d.cu)) : T('Hali ulanmagan. Ulansa, shu yerda yashil chiqadi.')); $('ails').className = 'mst' + (l ? ' on' : ''); if (!$('aik').hidden) steps(); $('aikx').hidden = !KEY.get(); const ch = document.querySelector('#aig .chc'); if (ch) $('aig').style.setProperty('--ch', ch.offsetHeight + 'px');
 }
 /* savol yuqoriga chiqadi, javob uning ostida oʻqiladi */
 const top = () => setTimeout(() => { const u = [...$('aim').querySelectorAll('.msg.u')].pop(); if (!u) return; if (innerWidth >= 1000) $('aim').scrollTo({ top: u.offsetTop - $('aim').offsetTop - 4, behavior: 'smooth' }); else u.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 40);
 /* javob chizmalari grafikda; k — bosilgan qatorning chizmasi (u oʻz taymfreymida, qolganlari xira) */
 const show = (m, k = null, tf = '') => { M.cur = m.i; M.hot = k; BD.show(m.d, tf || m.tf, k); };
 function shots() { put($('aish'), M.files.map((f, i) => `<button type="button" data-i="${i}" title="${esc(T('Olib tashlash'))}"><img src="${f._u || (f._u = URL.createObjectURL(f))}" alt="${esc(T('Skrinshot {0}', i + 1))}"><span aria-hidden="true">×</span></button>`).join('')); }
 /* ulash qadamlari. Tugma nomlari Claudeʼdagi bilan bir xil (inglizcha), shuning uchun tarjima qilinmaydi */
 const PQ = 'Oltinni tahlil qil va grafigimga chiz', CON = 'https://claude.ai/customize/connectors', mask = u => u.replace(/^https:\/\//, '').replace(/(\/mcp\/.{4}).*/, '$1••••');
 function steps() {
  const k = t => `<kbd>${t}</kbd>`, ok = linked() ? ' class="ok"' : '', li = (h, d = ok) => `<li${d}>${h}</li>`;
  const S4 = li(`<p>${T('Koʻk tugmani bosing: havola nusxalanadi va Claude ochiladi. Kirish soʻrasa, emailingiz bilan kiring.')}</p><a class="btn${ok ? '' : ' p'}" data-lk="open" href="${CON}" target="_blank" rel="noopener">${M.cp === 'open' ? T('Nusxalandi ✓') : T('Nusxalash va Claudeʼni ochish')}</a><p class="lnk"><code id="ailk">${M.le ? esc(M.le) : M.cp === 'bad' ? esc(M.url) : M.url ? esc(mask(M.url)) : '…'}</code><button type="button" class="q" data-lk="copy">${M.cp === 'copy' ? T('Nusxalandi ✓') : M.cp === 'bad' ? T('Belgilang va nusxalang') : T('Faqat nusxalash')}</button></p>`)
   + li(`<p>${T('Claudeʼda {0} ni, keyin {1} ni bosing.', k('+ Add'), k('Add custom connector'))}</p>`) + li(`<p>${T('{0} joyiga havolani qoʻying ({1}) va {2} ni bosing.', k('URL'), k('Ctrl + V'), k('Continue'))}</p>`) + li(`<p>${T('Nomiga {0} deb yozing. {1} da {2} ni tanlab, {3} ni bosing.', '<b>AI treyding</b>', k('Sign-in method'), k('No sign-in'), k('Add'))}</p>`), Q = li(`<p>${T('Endi shu tugmani bosing: savol Claudeʼda tayyor turadi, uni yuboring. Ruxsat soʻrasa, {0} ni bosing.', k('Always allow'))}</p><a class="btn${ok ? ' p' : ''}" data-lk="ask" href="https://claude.ai/new?q=${encodeURIComponent(T(PQ))}" target="_blank" rel="noopener">${M.cp === 'ask' ? T('Nusxalandi ✓') : '«' + T(PQ) + '»'}</a>`, '');
  put($('ailst'), ok ? Q + S4 : S4 + Q);   // ulangach, keyingi ish (savol yuborish) birinchi turadi
 }
 const copy = (t, k) => { const done = v => { M.cp = v; steps(); if (v === 'bad') getSelection().selectAllChildren($('ailk')); setTimeout(() => { if (M.cp === v) { M.cp = ''; steps(); } }, v === 'bad' ? 2e4 : 3e3); }; try { navigator.clipboard.writeText(t).then(() => done(k), () => done('bad')); } catch (e) { done('bad'); } };
 /* kompyuterda Claude oynasi grafik ustida, oʻng tomonda ochiladi — qadamlar chapda koʻrinib turadi; oyna ochilmasa, oddiy yangi varaq */
 function beside(e, a) {
  if (innerWidth < 1000) return; const z = outerWidth / innerWidth, x = Math.round(screenX + $('aic').getBoundingClientRect().right * z + 6), w = Math.max(560, Math.round(screenX + outerWidth - x - 8)), p = window.open(a.href, 'aittClaude', `popup=yes,left=${x},top=${Math.round(screenY + outerHeight - innerHeight * z)},width=${w},height=${Math.round(innerHeight * z) - 8}`); if (!p) return; try { p.opener = null; p.focus(); } catch (x) { } e.preventDefault();
 }
 const panel = (on, key) => { $('aik').hidden = !on; $('aic').classList.toggle('pan', on); if (on) { if (key) $('aikd').open = true; steps(); link(); (key ? $('aikey') : $('ailst').querySelector('a')).focus({ preventScroll: true }); if (innerWidth < 1000) $('aic').scrollIntoView({ block: 'start' }); } };

 // ---------- 1) tezkor tahlil ----------
 const facts = async () => { if (!M.F || Date.now() - M.F.got > 15e3) { M.F = await rpc('analyze'); M.F.got = Date.now(); } return M.F; };
 async function fast(q, k) {
  const m = push({ r: 'a', e: 'fast', q: M.L[M.L.length - 1].i, w: 1 }); M.st = T('Hamma strategiya tekshirilmoqda…'); M.t0 = Date.now(); paint(); top();
  try { const F = await facts(), p = k ? { I: [k], tf: '', p: null } : ANS.parse(q, F.p), [chk, td] = await Promise.all([p.p != null ? rpc('analyze', { p: p.p }).then(x => x.chk) : null, p.I.includes('dir') ? rpc('today').catch(() => null) : null]), r = ANS.ask(p, F, { T, f2, f0, dhm, dur, now, d: S.d, ui: A.UI, m: S.m, chk, fc: td && td.fc, sm: innerWidth < 700 }); Object.assign(m, { b: r.b, d: r.d, tf: r.tf }); if (r.d.length) show(m); } catch (e) { m.er = errT(e); }
  delete m.w; save(); paint(); top();
 }

 // ---------- 2) oʻz Claude ilovasi: savol tayyor holda ochiladi, javobi ulagich orqali shu yerga keladi ----------
 function toApp(q) {
  if (!linked()) return panel(true); const t = `${q}\n\n${T('(«AI treyding» ulagichidan foydalan va natijani grafigimga chiz.)')}`; try { navigator.clipboard.writeText(t).catch(() => { }); } catch (e) { }
  window.open('https://claude.ai/new?q=' + encodeURIComponent(t), '_blank', 'noopener'); push({ r: 'u', x: q }); push({ r: 'a', e: 'app', x: T('Savol Claude ilovasida ochildi — yuborish tugmasini bosing (matn nusxalangan ham). Javob va chizmalar shu yerda chiqadi.') }); save(); paint(); top();
 }
 async function sync() {
  if (M.sy) return; M.sy = true;
  try {
   const r = await rpc('board'), bt = LS.get('bt') || 0; M.bv = S.d ? Math.max(S.d.bv, r.v) : r.v; if (r.v <= bt) return; const N = r.msgs.filter(x => x.t > bt); let m = null; for (const x of N) m = push({ r: 'a', e: 'app', t: x.t, x: x.x }); if (r.items.length && !m) m = push({ r: 'a', e: 'app', t: r.v, x: T('Claude grafikka chizdi.') });
   if (m) panel(false); if (m && r.items.length) { m.d = r.items; m.tf = r.tf; show(m); } else if (!r.items.length && !N.length) { const c = M.L.find(x => x.i === M.cur); if (c && c.e === 'app') wipe(); } LS.set('bt', r.v); save(); paint(); if (m) setTimeout(() => { const e = $('aim').querySelector(`[data-i="${m.i}"]`); if (e && innerWidth >= 1000) $('aim').scrollTo({ top: e.offsetTop - $('aim').offsetTop - 4, behavior: 'smooth' }); }, 60);
  } catch (e) { } finally { M.sy = false; }
 }
 async function link(fresh) { try { const r = await rpc('mcp_link', fresh ? { fresh: true } : {}); M.url = r.url; M.le = ''; } catch (e) { M.le = errT(e); } steps(); }

 // ---------- 3) Claude API: javob oqib keladi, asboblarni sahifa bajaradi (tahlil, shamlar, chizish) ----------
 const hdr = () => ({ 'x-api-key': KEY.get(), 'anthropic-version': '2026-10-21', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' }), TFS = ['M1', 'M5', 'M15', 'H1', 'H4', 'D1'], IV = { M1: '1min', M5: '5min', M15: '15min', H1: '1h', H4: '4h', D1: '1day' };
 const why = e => (e.name === 'AbortError' ? T('Toʻxtatildi.') : e instanceof TypeError ? T('Claude bilan aloqa yoʻq — internetni tekshiring.') : e.s === 401 ? T('Claude kaliti notoʻgʻri.') : e.s === 400 && /credit|balance/i.test(e.m) ? T('Claude hisobida mablagʻ yetarli emas.') : e.s === 429 ? T('Claude limiti tugadi — biroz kuting.') : e.s >= 500 ? T('Claude hozir band — keyinroq urinib koʻring.') : e.s ? 'Claude: ' + e.m : T('Javobni oʻqib boʻlmadi — qayta urinib koʻring.'));
 const num = { type: 'number' }, str = { type: 'string' }, obj = (p, r = []) => ({ type: 'object', additionalProperties: false, properties: p, required: r }), TOOLS = [
  { name: 'get_analysis', description: 'Current XAUUSD analysis from every strategy at once: strongest zones (how many of 9 strategies agree), SNR lines with touch counts, trendlines (touches, break, retest), ranges with breakout and retest, structure, order blocks, FVG, liquidity, Fibonacci, old highs/lows, moving averages, indicator votes, trend per timeframe, robot zones, strong USD news.', input_schema: obj({}) },
  { name: 'get_candles', description: 'XAUUSD candles as CSV: UTC time, open, high, low, close. The last one may still be forming.', input_schema: obj({ timeframe: { type: 'string', enum: TFS }, count: { type: 'integer', description: '10 to 300' } }, ['timeframe', 'count']) },
  { name: 'check_price', description: 'Checks one price with all 9 strategies: which of them point to that place.', input_schema: obj({ price: num }, ['price']) },
  { name: 'draw_on_chart', description: 'Draws on the live gold chart next to the chat. Replaces the previous drawing unless add is true.', input_schema: obj({ items: { type: 'array', items: obj({ type: { type: 'string', enum: ['level', 'zone', 'trendline', 'range', 'arrow'], description: 'level: line at price. zone: band price..price2 (from time1 if given). trendline: (time1, price) to (time2, price2), extended right. range: box price..price2 from time1 to time2. arrow: mark at time1, price' }, price: num, price2: num, time1: { ...str, description: 'UTC, e.g. 2026-12-24T15:45' }, time2: str, label: { ...str, description: 'Short label in the user\'s language' }, side: { type: 'string', enum: ['support', 'resistance', 'buy', 'sell', 'neutral'], description: 'support/buy green, resistance/sell red' } }, ['type', 'price']) }, timeframe: { type: 'string', enum: TFS, description: 'Timeframe the chart switches to' }, add: { type: 'boolean' } }, ['items']) },
  { type: 'web_search_20250305', name: 'web_search', max_uses: 3 }], STN = { get_analysis: 'Hamma strategiya tekshirilmoqda…', get_candles: 'Shamlar oʻqilmoqda…', check_price: 'Narx tekshirilmoqda…', draw_on_chart: 'Grafikka chizilmoqda…', web_search: 'Yangiliklar qidirilmoqda…' };
 const SYS = () => `You are the gold (XAUUSD) analyst inside the trader's own website. A live chart is next to this chat; whatever you draw with draw_on_chart appears on it at once.
How to work: for any question about the market call get_analysis first (every strategy is already computed on every timeframe). Use get_candles or check_price only when you need more. Then call draw_on_chart with the 3 to 10 items your answer talks about, and then answer. Search the web only when the question needs news or the reason for a move.
Rules: use only prices that come from the tools or the user's screenshot; never invent one. Name the timeframe of each level. Be honest: in 20 years of tests SNR lines, trendline touches, range retests and the number of agreeing strategies gave no stable edge after costs; they show where to watch. Never promise profit and never state a win probability. The trader decides. If asked whether to enter now, say what the site's tested rule says (robot_zones: breakout with 3 of 5 checks) and what must happen first. The trader's style: day trades closed within 4 hours, scalps within 2 hours, stop 50 to 150 pips; 1 pip = $0.10.
Format: write in ${LN[I18N.lang]}, simple words, short sentences, about 180 words at most unless asked for more. Short paragraphs or bullet lists; put prices in bold. Keep BOS, CHoCH, FVG, OB, SNR, BUY and SELL in English.`;
 async function b64(f) {   // rasm 1568 px gacha kichraytiriladi
  let o = f; try { const b = await createImageBitmap(f), k = Math.min(1, 1568 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); o = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)) || f; } catch (e) { }
  return { type: 'image', source: { type: 'base64', media_type: o.type || 'image/png', data: await new Promise((r, x) => { const q = new FileReader(); q.onload = () => r(String(q.result).split(',')[1]); q.onerror = x; q.readAsDataURL(o); }) } };
 }
 const fail = async r => { let j = null; try { j = await r.json(); } catch (e) { } return { s: r.status, m: String((j && j.error && j.error.message) || 'HTTP ' + r.status).slice(0, 200) }; };
 /* bitta soʻrov: SSE oqimi yigʻiladi. on(blok) — har yangi matn boʻlagida va asbob boshlanganda */
 async function stream(body, sig, on) {
  const r = await fetch(API + 'messages', { method: 'POST', headers: hdr(), signal: sig, body: JSON.stringify({ ...body, stream: true }) }); if (!r.ok) throw await fail(r); const C = [], use = {}, rd = r.body.getReader(), dc = new TextDecoder(); let buf = '', stop = '';
  const ev = j => {
   if (j.type === 'message_start') Object.assign(use, j.message.usage); else if (j.type === 'content_block_start') { C[j.index] = { ...j.content_block }; if (/tool_use$/.test(j.content_block.type)) { C[j.index]._j = ''; on(C[j.index]); } }
   else if (j.type === 'content_block_delta') { const b = C[j.index], d = j.delta; if (d.type === 'text_delta') { b.text += d.text; on(b); } else if (d.type === 'input_json_delta') b._j += d.partial_json; else if (d.type === 'thinking_delta') b.thinking = (b.thinking || '') + d.thinking; else if (d.type === 'signature_delta') b.signature = (b.signature || '') + d.signature; else if (d.type === 'citations_delta') (b.citations = b.citations || []).push(d.citation); }
   else if (j.type === 'content_block_stop') { const b = C[j.index]; if (b && b._j != null) { if (b._j) b.input = JSON.parse(b._j); delete b._j; } } else if (j.type === 'message_delta') { stop = j.delta.stop_reason || stop; Object.assign(use, j.usage); } else if (j.type === 'error') throw { s: j.error && j.error.type === 'overloaded_error' ? 529 : 500, m: String((j.error && j.error.message) || 'error') };
  };
  for (;;) { const { done, value } = await rd.read(); if (done) break; buf += dc.decode(value, { stream: true }).replace(/\r/g, ''); for (let i; (i = buf.indexOf('\n\n')) >= 0; buf = buf.slice(i + 2)) { const d = buf.slice(0, i).split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5)).join(''); if (d.trim()) ev(JSON.parse(d)); } }
  return { C: C.filter(b => b && !(b.type === 'text' && !b.text)), stop, use };
 }
 async function run(b, m) {
  const ok = v => ({ type: 'tool_result', tool_use_id: b.id, content: typeof v === 'string' ? v : JSON.stringify(v) }), a = b.input || {};
  try {
   if (b.name === 'get_analysis') return ok((await rpc('analyze', { ai: true })).ai); if (b.name === 'check_price') return ok((await rpc('analyze', { ai: true, p: +a.price })).ai);
   if (b.name === 'get_candles') { const n = Math.max(10, Math.min(300, Math.round(+a.count) || 100)), r = await fetch(`/api/td/time_series?symbol=${encodeURIComponent('XAU/USD')}&interval=${IV[a.timeframe] || '1h'}&outputsize=${n}`, { cache: 'no-store', credentials: 'same-origin' }), j = await r.json(); return ok('time,open,high,low,close\n' + (j.values || []).slice(0, n).reverse().map(v => [String(v.datetime).slice(0, 16), ...['open', 'high', 'low', 'close'].map(k => (+v[k]).toFixed(2))].join()).join('\n')); }
   if (b.name === 'draw_on_chart') { const D = LINES.draws(a.items, S.p); if (!D.length) return { ...ok('Nothing was drawn: every item needs a type and a real price (and time1/time2 for trendlines and ranges).'), is_error: true }; m.d = a.add && m.d ? m.d.concat(D) : D; if (IV[a.timeframe]) m.tf = a.timeframe; M.cur = null; show(m); return ok(`Drawn ${D.length} of ${a.items.length} items. The user sees them on the chart.`); }
  } catch (e) { return { ...ok('The site could not answer right now: ' + errT(e)), is_error: true }; } return { ...ok('Unknown tool'), is_error: true };
 }
 /* oldingi yozishuv — faqat matni (narxlar har savolda yangidan olinadi) */
 const past = L => L.filter(m => !m.er && (m.x || m.b)).slice(-8).map(m => ({ role: m.r === 'u' ? 'user' : 'assistant', content: m.b ? m.b.map(x => (x.h ? '## ' + x.h : x.p || (x.r ? `- ${x.r.a}: ${x.r.t} — ${x.r.m}` : ''))).filter(Boolean).join('\n') || '-' : m.x }));
 async function claude(q, md0) {
  const H = past(M.L.slice(0, -1)), files = M.files.splice(0), m = push({ r: 'a', e: md0, x: '', w: 1 }), [, ci, co] = MD[md0], src = new Map(); while (H.length && H[0].role !== 'user') H.shift(); M.ctl = new AbortController(); M.t0 = Date.now(); M.st = T('Oʻylamoqda…'); m.c = 0; shots(); paint(); top(); const tm = setInterval(paint, 1000); let last = 0;
  try {
   const body = { model: md0, max_tokens: 16000, cache_control: { type: 'ephemeral' }, system: SYS(), tools: TOOLS, messages: [...H, { role: 'user', content: [...await Promise.all(files.map(b64)), { type: 'text', text: q || 'Analyse the attached screenshot.' }] }], ...(md0 === 'claude-haiku-5-5' ? {} : { output_config: { effort: 'medium' } }) };
   for (let i = 0; i < 9; i++) {
    const base = m.x, r = await stream(body, M.ctl.signal, b => { if (b.type === 'text') { m.x = (base ? base + '\n\n' : '') + b.text; M.st = T('Yozmoqda…'); } else M.st = T(STN[b.name] || 'Oʻylamoqda…'); if (Date.now() - last > 90) { last = Date.now(); paint(); } }), u = r.use; m.x = [base, r.C.filter(b => b.type === 'text').map(b => b.text).join('')].filter(Boolean).join('\n\n');
    m.c += ((u.input_tokens || 0) * ci + (u.cache_creation_input_tokens || 0) * ci * 1.25 + (u.cache_read_input_tokens || 0) * ci * .1 + (u.output_tokens || 0) * co) / 1e6 + ((u.server_tool_use || {}).web_search_requests || 0) * .01; for (const b of r.C) if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const x of b.content) if (/^https:\/\//i.test(x.url || '')) src.set(x.url, String(x.title || x.url).slice(0, 90));
    body.messages = [...body.messages, { role: 'assistant', content: r.C }]; if (r.stop === 'pause_turn') continue; if (r.stop === 'tool_use') { const R = []; for (const b of r.C) if (b.type === 'tool_use') { M.st = T(STN[b.name] || 'Oʻylamoqda…'); paint(); R.push(await run(b, m)); } body.messages.push({ role: 'user', content: R }); M.st = T('Oʻylamoqda…'); paint(); continue; }
    if (r.stop === 'refusal') m.er = T('Claude bu savolga javob bermadi — savolni boshqacha yozib koʻring.'); else if (r.stop === 'max_tokens') m.er = T('Javob uzun boʻlib ketdi va toʻxtadi.'); break;
   }
   if (src.size && m.x) m.s = [...src].slice(0, 6);
  } catch (e) { m.er = why(e); if (e.s === 401) panel(true, true); } finally { clearInterval(tm); M.ctl = null; delete m.w; if (!m.x && !m.er) m.er = T('Javobni oʻqib boʻlmadi — qayta urinib koʻring.'); save(); paint(); }
 }

 // ---------- yuborish ----------
 function send(q, k) {
  q = String(q || '').trim(); if (M.ctl || (!q && !M.files.length) || (M.L.length && M.L[M.L.length - 1].w)) return; const e = eng(); if (e === 'app') { if (M.files.length) M.files = []; shots(); clear(); return toApp(q); }
  const api = KEY.get() && (MD[e] || M.files.length || (!k && !ANS.parse(q, S.p).I.length)); if (!api && (MD[e] || M.files.length)) { panel(true, true); return say(M.files.length ? T('Skrinshotni Claude oʻqiydi — avval kalitni kiriting.') : T('Avval Claude kalitini kiriting.')); }
  push({ r: 'u', x: q, ...(M.files.length ? { n: M.files.length } : {}) }); clear(); if (api) claude(q, model()); else fast(q, k);
 }
 const say = t => { $('aiks').textContent = t; }, clear = () => { $('aiq').value = ''; grow(); }, grow = () => { const e = $('aiq'); e.style.height = 'auto'; e.style.height = Math.min(e.scrollHeight + 2, 150) + 'px'; };
 /* grafikdagi AI chizmalarini oʻchirish; suhbat qoladi */
 function wipe() { M.cur = 0; M.hot = null; BD.show([], ''); if (S.tab === 'ai') paint(); }

 A.VIEW.ai = {
  open(first) { BD.dock($('aig')); if (first) panel(false); if (first && M.cur == null) { const m = M.L.slice().reverse().find(x => x.d && x.d.length); if (m && now() - m.t < 12 * A.H) show(m); } }, render() { BD.render(); paint(); if (S.d && S.d.bv > M.bv) sync(); }, tick: p => BD.tick(p), close: () => BD.full(false), wipe
 };
 $('aif').addEventListener('submit', e => { e.preventDefault(); if (M.ctl) M.ctl.abort(); else send($('aiq').value); });
 $('aiq').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!M.ctl) send($('aiq').value); } }); $('aiq').addEventListener('input', grow);
 $('aien').addEventListener('change', e => { const v = e.target.value; LS.set('eng', v); if (MD[v]) LS.set('aim', v); if (v === 'app' && !linked()) panel(true); if (MD[v] && !KEY.get()) panel(true, true); paint(); });
 $('aic').addEventListener('click', e => {
  const q = s => e.target.closest(s), a = q('[data-ask]'), r = q('[data-k]'), s = q('[data-show]'), c = q('[data-cl]'), find = i => M.L.find(m => m.i === +i); if (a) send(T(SG[a.dataset.ask]), a.dataset.ask); else if (r) { const m = find(r.dataset.m), k = +r.dataset.k; if (m) { M.cur === m.i && M.hot === k ? show(m) : show(m, k, r.dataset.tf); paint(); } } else if (s) { const m = find(s.dataset.show); if (m) { show(m); paint(); } }
  else if (c) { const m = find(c.dataset.cl); if (linked() && m) toApp(m.x); else panel(true); }
 });
 $('ainw').addEventListener('click', () => { if (M.ctl) M.ctl.abort(); M.L = []; save(); wipe(); if (S.d && S.d.bv) rpc('board_clear').catch(() => { }); $('aiq').focus({ preventScroll: true }); }); for (const i of ['aicn', 'aior']) $(i).addEventListener('click', () => panel(true)); $('aikc').addEventListener('click', () => { panel(false); $('aiq').focus({ preventScroll: true }); });
 const add = F => { for (const f of F) if (/^image\/(png|jpeg|webp)$/.test(f.type) && M.files.length < 4) M.files.push(f); shots(); }; $('aifi').addEventListener('change', e => { add(e.target.files); e.target.value = ''; }); $('aish').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { const [f] = M.files.splice(+b.dataset.i, 1); if (f && f._u) URL.revokeObjectURL(f._u); shots(); } }); addEventListener('paste', e => { if (S.tab === 'ai' && e.clipboardData && e.clipboardData.files.length) add(e.clipboardData.files); });
 // ulash oynasi: shaxsiy havola va API kalit
 $('ailst').addEventListener('click', e => { const a = e.target.closest('[data-lk]'); if (!a) return; const k = a.dataset.lk; if (k !== 'ask' && !M.url) return e.preventDefault(); copy(k === 'ask' ? T(PQ) : M.url, k); if (k !== 'copy') beside(e, a); });
 $('ailn').addEventListener('click', async () => { const b = $('ailn'); if (!b._y) { b._y = 1; b.textContent = T('Eski havola ishlamay qoladi. Davom etilsinmi?'); setTimeout(() => { b._y = 0; b.textContent = T('Yangi havola yaratish'); }, 5000); return; } b._y = 0; await link(true); b.textContent = T('Yangi havola tayyor — nusxalang.'); });
 $('aikf').addEventListener('submit', async e => { e.preventDefault(); const v = $('aikey').value.trim(), o = $('aiks'), old = KEY.get(); if (!v && !old) { say(T('Kalitni kiriting.')); return; } if (v) KEY.set(v); say(T('Tekshirilmoqda…')); o.classList.remove('bad'); try { const r = await fetch(API + 'models?limit=1', { headers: hdr() }); if (!r.ok) throw await fail(r); say(T('Kalit ishlayapti.')); $('aikey').value = ''; if (!MD[eng()]) LS.set('eng', model()); panel(false); } catch (x) { say(why(x)); o.classList.add('bad'); if (x.s === 401 && v) KEY.set(old); } paint(); });
 $('aikx').addEventListener('click', () => { KEY.set(''); $('aikey').value = ''; say(T('Kalit oʻchirildi.')); if (MD[eng()]) LS.set('eng', 'auto'); paint(); });
})();
