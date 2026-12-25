/* AI sahifasi: Claude oltinni tahlil qiladi — jonli shamlar, robot topgan zonalar va (xohlasa) skrinshot hamda internetdagi yangiliklar boʻyicha.
   Soʻrov brauzerdan toʻgʻridan-toʻgʻri api.anthropic.com ga ketadi, foydalanuvchining oʻz kaliti bilan; kalit faqat shu qurilmada (localStorage) saqlanadi, serverimizga yuborilmaydi.
   Javob — JSON (output_config.format): yoʻnalish, kirish, SL, TP, sabablar. Bu robot signali emas va signallar hisobiga kirmaydi. */
(() => {
 'use strict';
 const A = window.APP, { S, T, $, esc, put, fold, LS, rpc, f2, dhm, side, now } = A, U = A.UI, API = 'https://api.anthropic.com/v1/', KS = 'aitt.key.an', KEY = { get: () => { try { return localStorage.getItem(KS) || ''; } catch (e) { return ''; } }, set: v => { try { v ? localStorage.setItem(KS, v) : localStorage.removeItem(KS); } catch (e) { } } };
 const MD = { 'claude-sonnet-5-6': ['Sonnet 5.6', 2, 10], 'claude-opus-5-6': ['Opus 5.6', 4, 20], 'claude-haiku-5-5': ['Haiku 5.5', .1, .5] }, model = () => (MD[LS.get('aim')] ? LS.get('aim') : 'claude-sonnet-5-6');   // narx: 1 mln token uchun $ (kirish, chiqish)
 const L = { files: [], ctl: null, t0: 0, r: LS.get('air'), msg: '', bad: false }, num = v => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null), LN = { uz: 'Uzbek (Latin script)', en: 'English', ru: 'Russian' };
 const hdr = () => ({ 'x-api-key': KEY.get(), 'anthropic-version': '2026-10-21', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' });
 const N = { anyOf: [{ type: 'number' }, { type: 'null' }] }, X = { type: 'string' }, arr = p => ({ type: 'array', items: p }), obj = p => ({ type: 'object', additionalProperties: false, required: Object.keys(p), properties: p });
 const SCHEMA = obj({ direction: { type: 'string', enum: ['buy', 'sell', 'wait'] }, entry_low: N, entry_high: N, sl: N, tp1: N, tp2: N, summary: X, wait_for: X, reasons: arr(obj({ name: X, agrees: { type: 'boolean' }, note: X })), levels: arr(obj({ kind: { type: 'string', enum: ['support', 'resistance', 'liquidity', 'order_block', 'fvg'] }, price: { type: 'number' }, note: X })), news: arr(X), risks: arr(X) });

 // ---------- soʻrov matni ----------
 async function bars(iv, n) { const r = await fetch(`/api/td/time_series?symbol=${encodeURIComponent('XAU/USD')}&interval=${iv}&outputsize=${n}`, { cache: 'no-store', credentials: 'same-origin' }), j = await r.json(); return (j.values || []).slice(0, n).reverse().map(v => `${String(v.datetime).slice(5, 16)},${(+v.open).toFixed(1)},${(+v.high).toFixed(1)},${(+v.low).toFixed(1)},${(+v.close).toFixed(1)}`).join('\n'); }
 async function prompt(q, img, web) {
  const [m, h, d4, td] = await Promise.all([bars('15min', 110), bars('1h', 90), bars('4h', 60), rpc('today').catch(() => null)]), d = S.d || {}, z = U.zones().map(x => ({ level: x.L, side: side(x.s), pips_away: U.dist(x), strategies_agree: x.z ? `${x.z.n}/5` : null, robot_plan: { entry: x.px, sl: x.sl, tp: x.tp } })), g = td && td.g, D = v => (v > 0 ? 'up' : v < 0 ? 'down' : 'flat');
  return `You are a careful gold (XAUUSD) price-action analyst. Methods: market structure (BOS, CHoCH), order blocks, fair value gaps, liquidity sweeps, premium/discount, Fibonacci, support/resistance and higher-timeframe trend.
The trader makes the final decision; this is decision support on a demo account. Now: ${new Date(now()).toISOString()} UTC. Market: ${d.stop && d.stop.k === 'closed' ? 'closed' : 'open'}. Current price: ${S.p != null ? S.p.toFixed(2) : 'see candles'}. 1 pip = $0.10; spread about 2.5 pips.
Trader's rules: day trades only (closed within 4 hours) or quick scalps (within 2 hours); stop-loss 50 to 150 pips; target 30 to 500 pips; no trades 60 minutes before and 30 minutes after strong USD news.

Candles (UTC time,open,high,low,close; the last one may still be forming).
H4:
${d4}
H1:
${h}
M15:
${m}

What the trader's robot sees (round $100 levels untouched for 24 hours; verify it yourself): ${JSON.stringify(z)}.${g ? ` Trend by EMA 20/50: D1 ${D(g.tr[0])}, H4 ${D(g.tr[1])}, H1 ${D(g.tr[2])}. Yesterday high/low: ${g.pd ? g.pd.h + '/' + g.pd.l : 'n/a'}.` : ''}${td && td.ev ? ` USD news calendar: ${JSON.stringify(td.ev.filter(e => e.t > now() - 72e5).slice(0, 8).map(e => ({ utc: new Date(e.t).toISOString().slice(0, 16), title: e.title, strong: !!e.hi, forecast: e.fc, previous: e.pv, actual: e.ac })))}.` : ''}
${img ? '\nThe attached image(s) are the trader\'s own chart screenshots. Use them together with the candles; the candles win if they disagree.\n' : ''}${web ? '\nSearch the web for the most important news of the last 48 hours that moves gold (dollar, yields, central banks, geopolitics) and put it in "news", each with its source name.\n' : ''}${q ? `\nThe trader's question: """${q.replace(/"""/g, '')}""" Answer it inside "summary".\n` : ''}
Rules: never invent prices. Work from the higher timeframe down. Propose "buy" or "sell" only if a clear setup exists now or at a nearby level; otherwise use "wait", set the price fields to null and say in "wait_for" exactly what must happen first. The stop-loss goes beyond the level that proves the idea wrong; tp1 is the nearest opposing liquidity. Do not state any win probability. "reasons": 4 to 6 items, each one method, whether it agrees with the direction, and a short note. Write every text in ${LN[I18N.lang]}, simple and short; keep terms such as BOS, FVG and OB in English.`;
 }
 async function b64(f) {   // rasm 1568 px gacha kichraytiriladi
  let o = f; try { const b = await createImageBitmap(f), k = Math.min(1, 1568 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); o = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)) || f; } catch (e) { }
  return { type: 'image', source: { type: 'base64', media_type: o.type || 'image/png', data: await new Promise((r, x) => { const q = new FileReader(); q.onload = () => r(String(q.result).split(',')[1]); q.onerror = x; q.readAsDataURL(o); }) } };
 }
 const why = e => (e.name === 'AbortError' ? T('Toʻxtatildi.') : e instanceof TypeError ? T('Claude bilan aloqa yoʻq — internetni tekshiring.') : e.s === 401 ? T('Claude kaliti notoʻgʻri.') : e.s === 400 && /credit|balance/i.test(e.m) ? T('Claude hisobida mablagʻ yetarli emas.') : e.s === 429 ? T('Claude limiti tugadi — biroz kuting.') : e.s >= 500 ? T('Claude hozir band — keyinroq urinib koʻring.') : e.s ? 'Claude: ' + e.m : T('Javobni oʻqib boʻlmadi — qayta urinib koʻring.'));
 async function call(path, body, sig) { const r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: hdr(), signal: sig, ...(body ? { body: JSON.stringify(body) } : {}) }); let j = null; try { j = await r.json(); } catch (e) { } if (!r.ok) throw { s: r.status, m: String((j && j.error && j.error.message) || 'HTTP ' + r.status).slice(0, 200) }; return j; }
 async function ask(q, web, sig) {
  const md = model(), im = await Promise.all(L.files.map(b64)), body = { model: md, max_tokens: 16000, output_config: { format: { type: 'json_schema', schema: SCHEMA } }, messages: [{ role: 'user', content: [...im, { type: 'text', text: await prompt(q, im.length > 0, web) }] }] }; if (web) body.tools = [{ type: 'web_search_20250305', name: 'web_search', max_uses: 4 }];
  let j, c = 0; const src = new Map(), [, ci, co] = MD[md];
  for (let i = 0; i < 4; i++) { j = await call('messages', body, sig); const u = j.usage || {}; c += ((u.input_tokens || 0) * ci + (u.output_tokens || 0) * co) / 1e6 + ((u.server_tool_use || {}).web_search_requests || 0) * .01; for (const b of j.content || []) if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const x of b.content) if (/^https:\/\//i.test(x.url || '')) src.set(x.url, String(x.title || x.url).slice(0, 140)); if (j.stop_reason !== 'pause_turn') break; body.messages = [...body.messages, { role: 'assistant', content: j.content }]; }
  const t = (j.content || []).filter(b => b.type === 'text'), a = JSON.parse(t[t.length - 1].text), r = { t: Date.now(), md, c, img: im.length, q, dir: ['buy', 'sell'].includes(a.direction) ? a.direction : 'wait', lo: num(a.entry_low), hi: num(a.entry_high), sl: num(a.sl), t1: num(a.tp1), t2: num(a.tp2), sum: String(a.summary || ''), wait: String(a.wait_for || ''), why: (a.reasons || []).slice(0, 8), lv: (a.levels || []).slice(0, 8), nw: (a.news || []).slice(0, 8), rk: (a.risks || []).slice(0, 6), src: [...src].slice(0, 8), warn: '' };
  if (r.lo == null) r.lo = r.hi; if (r.hi == null) r.hi = r.lo; if (r.lo > r.hi) [r.lo, r.hi] = [r.hi, r.lo]; const s = r.dir === 'buy' ? 1 : -1;
  if (r.dir !== 'wait' && (r.lo == null || r.sl == null || r.t1 == null || (s > 0 ? !(r.sl < r.lo && r.hi < r.t1) : !(r.sl > r.hi && r.lo > r.t1)))) { r.dir = 'wait'; r.warn = T('Claude bergan narxlar bir-biriga mos kelmadi — savdo rejasi olib tashlandi.'); } if (r.t2 != null && (r.t2 - r.t1) * s <= 0) r.t2 = null; return r;
 }

 // ---------- koʻrinish ----------
 const KD = { support: 'tayanch', resistance: 'qarshilik', liquidity: 'likvidlik', order_block: 'order blok', fvg: 'FVG' };
 function out() {
  const r = L.r; if (!r || !r.dir) return `<h2>${T('Natija')}</h2><p class="mute">${T('Bu yerda Claude fikri chiqadi: yoʻnalish, kirish, SL, nishon va sabablari.')}</p>`; const w = r.dir === 'wait', s = r.dir === 'buy' ? 1 : -1, e = w ? 0 : (r.lo + r.hi) / 2, ok = r.why.filter(x => x.agrees).length;
  return `<div class="fh"><h2>${T('Natija')}</h2><span class="mute">${dhm(r.t)} · ${(MD[r.md] || [r.md])[0]} · ≈$${r.c < .01 ? r.c.toFixed(3) : r.c.toFixed(2)}</span></div>${r.warn ? `<p class="wr">${esc(r.warn)}</p>` : ''}<p class="ld1 ${w ? '' : U.cs(s)}"><b>${w ? T('Hozir kirmang — kuting') : `${U.arr(s)} ${side(s)} ${f2(r.lo)}${r.hi - r.lo > .05 ? '–' + f2(r.hi) : ''}`}</b></p><p>${esc(r.sum)}</p>
   ${w ? '' : U.tiles([[T('Kirish'), e, ''], ['SL', r.sl, U.pp(r.sl, e), 'sell'], ['TP1', r.t1, U.pp(r.t1, e), 'buy'], ...(r.t2 != null ? [['TP2', r.t2, U.pp(r.t2, e), 'buy']] : [])]) + U.lotLine(e, r.sl, r.t1)}${r.wait ? `<p class="nx">${T('Nimani kutish kerak')}: ${esc(r.wait)}</p>` : ''}
   ${r.why.length ? fold('aw', T('Sabablar'), T('{0} tadan {1} tasi rozi', r.why.length, ok), `<ul class="ck">${r.why.map(x => `<li class="${x.agrees ? 'y' : ''}"><b>${x.agrees ? '✓' : '✗'} ${esc(x.name)}</b><span>${esc(x.note)}</span></li>`).join('')}</ul>`, true) : ''}${r.lv.length ? fold('al', T('Muhim narxlar'), String(r.lv.length), `<dl class="kv">${r.lv.map(x => `<div><dt><b class="n">${f2(x.price)}</b></dt><dd>${T(KD[x.kind] || 'likvidlik')}${x.note ? ' — ' + esc(x.note) : ''}</dd></div>`).join('')}</dl>`, false) : ''}
   ${r.nw.length ? fold('an', T('Yangiliklar'), String(r.nw.length), `<ul class="ul">${r.nw.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${r.src.length ? `<p class="mute">${T('Manbalar')}: ${r.src.map(([u, t]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(', ')}</p>` : ''}`, false) : ''}${r.rk.length ? fold('ar', T('Xavflar'), String(r.rk.length), `<ul class="ul">${r.rk.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`, false) : ''}<p class="mute">${T('Bu Claude fikri — robot signali emas va kafolat emas.')}</p>`;
 }
 function shots() { put($('aish'), L.files.map((f, i) => `<button type="button" data-i="${i}" title="${esc(T('Olib tashlash'))}"><img src="${f._u || (f._u = URL.createObjectURL(f))}" alt="${esc(T('Skrinshot {0}', i + 1))}"><span aria-hidden="true">×</span></button>`).join('')); }
 function render() {
  put($('aio'), out()); shots(); const k = !!KEY.get(), b = !!L.ctl; $('aig').disabled = b; $('aig').textContent = b ? T('Tahlil qilinmoqda… {0} s', Math.round((Date.now() - L.t0) / 1e3)) : T('Tahlil qilish'); $('aix').hidden = !b; $('ais').textContent = L.msg || (k ? '' : T('Avval pastda Claude kalitini kiriting.')); $('ais').classList.toggle('bad', L.bad);
  $('aim').value = model(); if (!$('aiks').textContent && k) $('aiks').textContent = T('Kalit saqlangan.'); $('aikx').hidden = !k;
 }
 const say = (m, bad) => { L.msg = m; L.bad = !!bad; render(); }, add = F => { for (const f of F) if (/^image\/(png|jpeg|webp)$/.test(f.type) && L.files.length < 4) L.files.push(f); shots(); };
 let tm = 0; A.VIEW.ai = { open: f => { if (f && !KEY.get()) $('aik').open = true; }, render };
 $('aif').addEventListener('submit', async e => {
  e.preventDefault(); if (L.ctl) return; if (!KEY.get()) { $('aik').open = true; $('aikey').focus(); return say(T('Avval pastda Claude kalitini kiriting.'), 1); }
  L.ctl = new AbortController(); L.t0 = Date.now(); say(''); tm = setInterval(render, 1000); let m = '', bad = false;
  try { L.r = await ask($('aiq').value.trim(), $('aiw').checked, L.ctl.signal); LS.set('air', L.r); m = T('Tahlil tayyor.'); } catch (x) { m = why(x); bad = true; } finally { clearInterval(tm); L.ctl = null; say(m, bad); if (!bad && innerWidth < 1000 && S.tab === 'ai') $('aio').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
 });
 $('aix').addEventListener('click', () => { if (L.ctl) L.ctl.abort(); }); $('aifi').addEventListener('change', e => { add(e.target.files); e.target.value = ''; }); $('aish').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { const [f] = L.files.splice(+b.dataset.i, 1); if (f && f._u) URL.revokeObjectURL(f._u); shots(); } });
 addEventListener('paste', e => { if (S.tab === 'ai' && e.clipboardData && e.clipboardData.files.length) add(e.clipboardData.files); });
 $('aim').addEventListener('change', e => { LS.set('aim', e.target.value); render(); });
 $('aikf').addEventListener('submit', async e => { e.preventDefault(); const v = $('aikey').value.trim(), o = $('aiks'), old = KEY.get(); if (!v && !old) { o.textContent = T('Kalitni kiriting.'); return; } if (v) KEY.set(v); o.textContent = T('Tekshirilmoqda…'); o.classList.remove('bad'); try { await call('models?limit=1'); o.textContent = T('Kalit saqlangan.'); $('aikey').value = ''; $('aik').open = false; return say(T('Kalit ishlayapti.')); } catch (x) { o.textContent = why(x); o.classList.add('bad'); if (x.s === 401 && v) KEY.set(old); } L.msg = ''; render(); });
 $('aikx').addEventListener('click', () => { KEY.set(''); $('aikey').value = ''; $('aiks').textContent = T('Kalit oʻchirildi.'); render(); });
})();
