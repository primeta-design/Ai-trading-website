/* Claude bilan suhbat yadrosi. Ikki joyda ishlaydi: serverda (lib/ai.js — sayt egasining kaliti, foydalanuvchi hech qayerga kirmaydi) va brauzerda (ai.js — foydalanuvchining oʻz kaliti, ixtiyoriy).
   Tahlil savolga qoʻshib yuboriladi va Claude avval javobni yozib, oxirida chizadi — shuning uchun odatda bitta soʻrov yetadi (tez va arzon). MD — [nomi, kirish, chiqish] narxi, 1 mln token uchun $. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.CL = factory(); })(typeof self !== 'undefined' ? self : this, function () {
 'use strict';
 const BASE = 'https://api.anthropic.com/v1/', VERS = '2026-10-21', MD = { 'claude-haiku-5-5': ['Claude Haiku 5.5', .1, .5], 'claude-sonnet-5-6': ['Claude Sonnet 5.6', 2, 10], 'claude-opus-5-6': ['Claude Opus 5.6', 4, 20] }, LANG = { uz: 'Uzbek (Latin script)', en: 'English', ru: 'Russian' };
 const TFS = ['M1', 'M5', 'M15', 'H1', 'H4', 'D1'], num = { type: 'number' }, str = { type: 'string' }, obj = (p, r = []) => ({ type: 'object', additionalProperties: false, properties: p, required: r });
 const TOOLS = [
  { name: 'get_candles', description: 'Closed XAUUSD candles as CSV: UTC time, open, high, low, close. Use it only when the attached analysis is not enough.', input_schema: obj({ timeframe: { type: 'string', enum: TFS }, count: { type: 'integer', description: '10 to 300' } }, ['timeframe', 'count']) },
  { name: 'check_price', description: 'Checks one price with all 9 strategies: which of them point to that place.', input_schema: obj({ price: num }, ['price']) },
  { name: 'draw_on_chart', description: 'Draws on the live gold chart next to the chat; the user sees it at once. Replaces the previous drawing unless add is true. Call it once, as the last step, after your written answer.', input_schema: obj({ items: { type: 'array', items: obj({ type: { type: 'string', enum: ['level', 'zone', 'trendline', 'range', 'arrow'], description: 'level: line at price. zone: band price..price2 (from time1 if given). trendline: (time1, price) to (time2, price2), extended right. range: box price..price2 from time1 to time2. arrow: mark at time1, price' }, price: num, price2: num, time1: { ...str, description: 'UTC, e.g. 2026-12-24T15:45' }, time2: str, label: { ...str, description: 'Short label in the user\'s language' }, side: { type: 'string', enum: ['support', 'resistance', 'buy', 'sell', 'neutral'], description: 'support/buy green, resistance/sell red' } }, ['type', 'price']) }, timeframe: { type: 'string', enum: TFS, description: 'Timeframe the chart switches to' }, add: { type: 'boolean' } }, ['items']) },
  { type: 'web_search_20250305', name: 'web_search', max_uses: 3 }];
 const SYS = `You are the gold (XAUUSD) analyst built into the trader's own website. The trader types in a chat panel and reads your answer there; a live chart is next to it. The latest data is attached to the question: the analysis of every strategy on every timeframe, the status of the site's robot, the USD news calendar and the trader's settings. All of it was computed seconds ago.

How to answer: reply to exactly what was asked, and make the first sentence the answer. If your answer mentions prices, call draw_on_chart once as the very last step with the 2 to 10 items you talked about. Do not announce the drawing and write nothing after it. Use get_candles or check_price only when the attached data is not enough, and web_search only when the question needs news or the reason for a move. A question that is not about trading gets a short, friendly answer.

Rules: use only prices from the attached data, the tools or the trader's screenshot; never invent one. Name the timeframe of a level. Be honest: in 20 years of tests SNR lines, trendline touches, range retests and the number of agreeing strategies gave no stable edge after costs; they show where to watch. Never promise profit and never state a win probability. The trader decides. If asked whether to enter now, say what the site's tested rule says (robot: breakout of a $100 level with at least 3 of 5 checks) and what must happen first. The trader's style: day trades closed within 4 hours, scalps within 2 hours, stop 50 to 150 pips. 1 pip = $0.10; 1 lot = 100 ounces, so one pip on 0.01 lot is $0.10.

Format: write in the language of the question (the site language is in the context; write Uzbek in Latin script). Simple words, short sentences, usually 60 to 150 words. Short paragraphs or bullet lists, prices in bold, no headings in a short answer. Keep BOS, CHoCH, FVG, OB, SNR, BUY and SELL in English. Give times in the trader's time zone.`;

 /* savolga qoʻshiladigan maʼlumot; x — {analysis, robot, news, tz, lang, bal} */
 const context = x => [`<context>\nnow_utc: ${new Date(x.now).toISOString().slice(0, 16)}Z\ntrader_time_zone: ${x.tz || 'UTC'}\nsite_language: ${LANG[x.lang] || LANG.uz}${x.bal ? `\naccount: ${x.bal}` : ''}\n</context>`, x.analysis && `<gold_analysis>\n${JSON.stringify(x.analysis)}\n</gold_analysis>`, x.robot && `<robot>\n${JSON.stringify(x.robot)}\n</robot>`, x.news && x.news.length ? `<usd_news>\n${JSON.stringify(x.news)}\n</usd_news>` : ''].filter(Boolean).join('\n');

 const fail = async r => { let j = null; try { j = await r.json(); } catch (e) { } return { s: r.status, m: String((j && j.error && j.error.message) || 'HTTP ' + r.status).slice(0, 200) }; };
 /* bitta soʻrov: SSE oqimi yigʻiladi. on(blok, hamma bloklar) — har yangi matn boʻlagida va asbob boshlanganda */
 async function stream(o, body, on) {
  const r = await o.fetch((o.base || BASE) + 'messages', { method: 'POST', headers: { 'anthropic-version': VERS, 'content-type': 'application/json', ...o.headers }, signal: o.signal, body: JSON.stringify({ ...body, stream: true }) }); if (!r.ok) throw await fail(r); const C = [], use = {}, rd = r.body.getReader(), dc = new TextDecoder(); let buf = '', stop = '';
  const ev = j => {
   if (j.type === 'message_start') Object.assign(use, j.message.usage); else if (j.type === 'content_block_start') { C[j.index] = { ...j.content_block }; if (/tool_use$/.test(j.content_block.type)) { C[j.index]._j = ''; on(C[j.index], C); } }
   else if (j.type === 'content_block_delta') { const b = C[j.index], d = j.delta; if (d.type === 'text_delta') { b.text += d.text; on(b, C); } else if (d.type === 'input_json_delta') b._j += d.partial_json; else if (d.type === 'thinking_delta') b.thinking = (b.thinking || '') + d.thinking; else if (d.type === 'signature_delta') b.signature = (b.signature || '') + d.signature; else if (d.type === 'citations_delta') (b.citations = b.citations || []).push(d.citation); }
   else if (j.type === 'content_block_stop') { const b = C[j.index]; if (b && b._j != null) { if (b._j) b.input = JSON.parse(b._j); delete b._j; } } else if (j.type === 'message_delta') { stop = j.delta.stop_reason || stop; Object.assign(use, j.usage); } else if (j.type === 'error') throw { s: j.error && j.error.type === 'overloaded_error' ? 529 : 500, m: String((j.error && j.error.message) || 'error') };
  };
  for (;;) { const { done, value } = await rd.read(); if (done) break; buf += dc.decode(value, { stream: true }).replace(/\r/g, ''); for (let i; (i = buf.indexOf('\n\n')) >= 0; buf = buf.slice(i + 2)) { const d = buf.slice(0, i).split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5)).join(''); if (d.trim()) ev(JSON.parse(d)); } }
  return { C: C.filter(b => b && !(b.type === 'text' && !b.text)), stop, use };
 }
 const text = C => C.filter(b => b && b.type === 'text').map(b => b.text).join(''); let webOff = 0;   // webOff — API hisobida qidiruv oʻchirilgan boʻlsa, bir soat usiz soʻraladi
 /* o: {fetch, base, headers, signal, model, effort, messages, exec(nom, kirish) → {t — matn, err}, on({x — hozirgacha yozilgan matn | st — ishlayotgan asbob})}
    → {x — javob, c — narxi ($), src: [[url, sarlavha]], er: '' | refusal | long, n — soʻrovlar soni}. Xato (kalit, limit, aloqa) — throw {s, m} */
 async function chat(o) {
  const [, ci, co] = MD[o.model] || MD['claude-haiku-5-5'], R = { x: '', c: 0, src: [], er: '', n: 0 }, src = new Map(); let ms = o.messages.slice(), TL = Date.now() - webOff < 36e5 ? TOOLS.filter(t => t.name !== 'web_search') : TOOLS;
  for (let i = 0; i < 6; i++) {
   const pre = R.x ? R.x + '\n\n' : '', go = () => stream(o, { model: o.model, max_tokens: o.max || 12000, system: SYS, tools: TL, messages: ms, output_config: { effort: o.effort || 'medium' } }, (b, C) => o.on(b.type === 'text' ? { x: pre + text(C) } : { st: b.name }));
   const r = await go().catch(e => { if (!(e && e.s === 400 && /web.?search/i.test(e.m) && TL === TOOLS)) throw e; webOff = Date.now(); TL = TOOLS.filter(t => t.name !== 'web_search'); return go(); }), u = r.use; R.n++;
   R.x = pre + text(r.C); if (!R.x.trim()) R.x = pre.trim(); R.c += ((u.input_tokens || 0) * ci + (u.cache_creation_input_tokens || 0) * ci * 1.25 + (u.cache_read_input_tokens || 0) * ci * .1 + (u.output_tokens || 0) * co) / 1e6 + ((u.server_tool_use || {}).web_search_requests || 0) * .01;
   for (const b of r.C) if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const x of b.content) if (/^https:\/\//i.test(x.url || '')) src.set(x.url, String(x.title || x.url).slice(0, 90));
   if (r.stop === 'pause_turn') { ms = [...ms, { role: 'assistant', content: r.C }]; continue; }
   if (r.stop === 'tool_use') {
    const T = r.C.filter(b => b.type === 'tool_use'), out = []; for (const b of T) { o.on({ st: b.name }); let v; try { v = await o.exec(b.name, b.input || {}); } catch (e) { v = { t: 'The site could not answer right now.', err: 1 }; } out.push(v); }
    const wait = r.C.some(b => b.type === 'server_tool_use' && !r.C.some(q => q.tool_use_id === b.id));   // qidiruv boshqa asbob bilan birga chaqirilsa, keyingi soʻrovda bajariladi
    if (R.x.trim() && !wait && T.every((b, j) => b.name === 'draw_on_chart' && !out[j].err)) break;   // javob yozilgan va chizilgan — yana soʻrov yuborish shart emas
    ms = [...ms, { role: 'assistant', content: r.C }, { role: 'user', content: T.map((b, j) => ({ type: 'tool_result', tool_use_id: b.id, content: String(out[j].t), ...(out[j].err ? { is_error: true } : {}) })) }]; continue;
   }
   if (r.stop === 'refusal') R.er = 'refusal'; else if (r.stop === 'max_tokens') R.er = 'long'; break;
  }
  R.x = R.x.trim(); R.src = R.x ? [...src].slice(0, 6) : []; return R;
 }
 return { BASE, VERS, MD, LANG, TFS, TOOLS, SYS, context, stream, chat, fail };
});
