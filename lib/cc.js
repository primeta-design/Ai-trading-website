'use strict';
/* API kalitsiz javob: sayt egasining OʻZ Claude tarifi (Pro, Max, Ultra yoki Team) bilan. Serverda Anthropicʼning rasmiy dasturi — Claude Code (npm: @anthropic-ai/claude-code-linux-x64, oʻzgartirilmagan) — `claude -p` rejimida ishlaydi.
   Ulash (bir marta): dastur `claude setup-token` bilan kirish havolasini beradi, egasi Anthropic sahifasida emaili bilan kiradi, chiqqan kodni saytga qoʻyadi; 1 yillik token bazada shifrlangan holda turadi (KV `cctok`) va faqat shu dasturga beriladi.
   FAQAT EGASI UCHUN: Anthropic obunani boshqa odamlarga ishlatishga ruxsat bermaydi (code.claude.com/docs/en/legal-and-compliance). Boshqa foydalanuvchining savoli bu yerdan oʻtmaydi — buni lib/ai.js va server.js (need: owner) tekshiradi. Ularga — bepul tahlil yoki API kalit.
   Dastur alohida boʻsh papkada, saytning maxfiy oʻzgaruvchilarisiz, fayl va buyruq asboblarisiz ishga tushadi: faqat savol matni, rasm va internet qidiruvi. */
const { spawn, execFile } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const URLRX = /https:\/\/(?:claude\.(?:ai|com)|platform\.claude\.com|console\.anthropic\.com)\/[^\s"'<>]+/, TOK = /sk-ant-oat\d\d-[\w-]{20,}/;
/* terminal matnidan boshqaruv belgilarini olib tashlash */
const plain = s => String(s).replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '').replace(/\x1b\[(\d*)C/g, (m, n) => ' '.repeat(+n || 1)).replace(/\x1b\[[0-9;?>=<]*[ -/]*[@-~]/g, '').replace(/\x1b[()][A-Z0-9]|\x1b[=>78]/g, '').replace(/\r/g, '\n');
/* dastur xatosi → qisqa kod: limit | auth | plan | busy */
const kind = (m, st) => (/hit your|usage limit|session limit|weekly limit|limit reached|out of (extra )?usage/i.test(m) ? 'sublimit' : st === 401 || st === 403 || /authenticat|not logged in|log ?in|oauth|revoked|expired token|token has expired/i.test(m) ? 'auth' : /not available (on|with|in) your|subscription|upgrade to|does not have access/i.test(m) ? 'plan' : 'busy');

function make({ db, S, log = console.log, bin = process.env.CLAUDE_BIN || path.join(__dirname, '..', 'node_modules', '@anthropic-ai', 'claude-code-linux-x64', 'claude'), base = '', dir = path.join(os.tmpdir(), 'aitt-claude') }) {
  const st = { ok: false, ver: '', tok: '', uid: 0, at: 0, err: '', lim: null, last: '', why: '' }; let L = null;   // L — ochiq kirish jarayoni
  const env = x => ({ PATH: process.env.PATH, HOME: dir, CLAUDE_CONFIG_DIR: path.join(dir, 'cfg'), LANG: 'C.UTF-8', TZ: 'UTC', DISABLE_AUTOUPDATER: '1', CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', CLAUDE_CODE_MAX_RETRIES: '2', ...(base ? { ANTHROPIC_BASE_URL: base } : {}), ...x });
  const cwd = () => { const w = path.join(dir, 'work'); fs.mkdirSync(w, { recursive: true, mode: 0o700 }); return w; };
  /* dastur oʻrnatilganmi va ishga tushadimi; saqlangan token */
  async function start() {
    if (fs.existsSync(bin)) await new Promise(r => execFile(bin, ['--version'], { env: env({}), timeout: 6e4 }, (e, o) => { st.ver = e ? '' : (/[\d.]+/.exec(o) || [''])[0]; st.ok = !!st.ver; if (e) log('Claude Code ishga tushmadi: ' + String(e.message).slice(0, 200)); r(); }));
    try { const v = await db.kvGet('cctok'), t = v && S.unseal(v.k); if (t && v.uid) Object.assign(st, { tok: t, uid: v.uid, at: v.at || 0 }); } catch (e) { } log(`Claude Code: ${st.ok ? st.ver : 'yoʻq'}, tarif ${st.tok ? 'ulangan' : 'ulanmagan'}`);
  }
  /* faqat tokenni ulagan odamning oʻzi (uid) ishlata oladi */
  const mine = uid => !!st.tok && st.uid === uid, on = uid => st.ok && mine(uid) && st.err !== 'auth', view = uid => ({ ok: st.ok ? 1 : 0, on: on(uid) ? 1 : 0, ...(mine(uid) ? { at: st.at, err: st.err, lim: st.lim && st.lim > Date.now() ? st.lim : 0, last: st.last } : { err: '', lim: 0, last: '' }) });

  // ---------- bir martalik kirish ----------
  function stop() { if (L) { const l = L; L = null; clearTimeout(l.tm); try { l.p.stdin.end(); } catch (e) { } try { process.kill(-l.p.pid, 'SIGKILL'); } catch (e) { try { l.p.kill('SIGKILL'); } catch (x) { } } } }
  /* → {url} — Anthropicʼning kirish sahifasi. Jarayon kod kelguncha 10 daqiqa kutadi. Dasturga terminal kerak, shuning uchun `script` orqali */
  async function login() {
    if (!st.ok) return { er: 'noprog' }; stop(); const p = spawn('script', ['-qfec', `stty cols 1000 rows 50; exec '${bin}' setup-token`, '/dev/null'], { env: env({ TERM: 'xterm-256color', BROWSER: 'true' }), cwd: cwd(), stdio: ['pipe', 'pipe', 'ignore'], detached: true }), l = { p, out: '', dead: false, tm: setTimeout(stop, 6e5) }; L = l; l.tm.unref();
    p.on('error', () => { l.dead = true; }); p.on('exit', () => { l.dead = true; }); p.stdin.on('error', () => { }); p.stdout.on('data', d => { l.out = (l.out + d).slice(-2e5); });
    const u = await until(l, 3e4, t => { const m = URLRX.exec(t); return m && /Paste\s*code/i.test(t) ? m[0] : ''; }); if (!u) { log('Claude kirish havolasi chiqmadi: ' + plain(l.out).replace(/\s+/g, ' ').slice(-200)); if (L === l) stop(); return { er: 'nolink' }; } return { url: u };
  }
  const until = async (l, ms, f) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { const r = f(plain(l.out)); if (r) return r; if (l.dead) return f(plain(l.out)) || ''; await new Promise(r => setTimeout(r, 150)); } return ''; };
  /* kod → token, keyin bitta qisqa savol bilan tekshiriladi. '' — ulandi; aks holda sababi: old (jarayon tugagan), code (kod oʻtmadi), plan (tarif toʻgʻri kelmaydi), auth … */
  async function code(c, uid) {
    c = String(c || '').trim(); st.why = ''; let r = new RegExp('^' + TOK.source + '$').test(c) ? c : ''; const l = L;   // oʻz kompyuterida `claude setup-token` qilgan boʻlsa, tokenning oʻzi ham boʻladi
    if (!r) {
      if (!l || l.dead) return 'old'; if (!/^[\w.~#+/=-]{8,2000}$/.test(c)) return 'code'; l.out = ''; l.p.stdin.write(c); await new Promise(q => setTimeout(q, 500)); l.p.stdin.write('\r');
      r = await until(l, 6e4, t => { const m = TOK.exec(t), n = m && t.slice(m.index + m[0].length)[0]; if (m && (n ? /\s/.test(n) : l.dead)) return m[0]; return /OAuth error|Press\s*Enter\s*to\s*retry/i.test(t) ? '!' + t.replace(/\s+/g, ' ').slice(0, 300) : ''; });
    }
    if (L === l) stop(); if (!r || r[0] === '!') { st.why = r ? (/OAuth error:?\s*(.*?)(?:Press\s*Enter|$)/i.exec(r.slice(1)) || [0, ''])[1].trim().slice(0, 160) : 'timeout'; log('Claude kirish: ' + (st.why || 'nomaʼlum xato')); return r && /subscription|plan/i.test(r) ? 'plan' : 'code'; }
    Object.assign(st, { tok: r, uid, at: Date.now(), err: '', lim: null, last: '' }); const q = await run({ model: 'haiku', effort: 'low', system: 'Reply with one word: ok', content: [{ type: 'text', text: '<question>ok?</question>' }], on() { } });
    if (q.er === 'auth' || q.er === 'plan') { st.why = q.m.replace(TOK, '…').slice(0, 160); log('Claude tarifi ulanmadi: ' + st.last); Object.assign(st, { tok: '', uid: 0, at: 0, err: '' }); return q.er; }
    await db.kvSet('cctok', { k: S.seal(r), uid, at: st.at }); log('Claude tarifi ulandi (faqat egasi uchun)'); return '';
  }
  async function drop() { stop(); await db.kvDel('cctok'); Object.assign(st, { tok: '', uid: 0, at: 0, err: '', lim: null, last: '' }); log('Claude tarifi uzildi'); }

  // ---------- savol ----------
  /* o: {model, effort, system, content — [{type: image | text}], signal, on({x — matn shu paytgacha | st — asbob})} → {x, src: [[url, sarlavha]], md, er: '' | sublimit | auth | plan | busy | net | stop, at — limit tugash vaqti (ms)} */
  function run(o) {
    return new Promise(res => {
      const a = ['-p', '--model', o.model || 'sonnet', '--effort', o.effort || 'medium', '--system-prompt', o.system, '--tools', 'WebSearch', '--allowedTools', 'WebSearch', '--restricted', '--strict-mcp-config', '--disable-slash-commands', '--permission-prompts', 'none', '--no-session-persistence', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--include-partial-messages'];
      if (o.model && o.model !== 'sonnet') a.push('--fallback-model', 'sonnet');
      let p; try { p = spawn(bin, a, { env: env({ CLAUDE_CODE_OAUTH_TOKEN: st.tok }), cwd: cwd(), stdio: ['pipe', 'pipe', 'pipe'] }); } catch (e) { return res({ x: '', src: [], er: 'busy', m: String(e.message) }); }
      const R = { x: '', src: [], md: '', er: '', at: 0, m: '' }, src = new Map(); let buf = '', err = '', cur = '', prev = '', done = false, code = 0, limAt = 0; const out = () => cur.trim() || prev, tm = setTimeout(() => { R.er = 'net'; p.kill('SIGTERM'); }, 24e4), kill = () => { R.er = 'stop'; p.kill('SIGTERM'); }; if (o.signal) { if (o.signal.aborted) kill(); else o.signal.addEventListener('abort', kill, { once: true }); }
      const links = t => { for (const m of String(t).matchAll(/Links: (\[[\s\S]*?\])(?:\n|$)/g)) { try { for (const v of JSON.parse(m[1])) if (/^https:\/\//i.test(v.url || '')) src.set(v.url, String(v.title || v.url).slice(0, 90)); } catch (e) { } } };
      const ev = j => {
        if (j.type === 'stream_event' && !j.parent_tool_use_id) { const e = j.event; if (e.type === 'message_start') { if (cur.trim()) prev = cur.trim(); cur = ''; R.md = e.message.model || R.md; } else if (e.type === 'content_block_start' && e.content_block.type === 'tool_use') o.on({ st: e.content_block.name === 'WebSearch' ? 'web_search' : '' }); else if (e.type === 'content_block_delta' && e.delta.type === 'text_delta') { cur += e.delta.text; o.on({ x: out() }); } }
        else if (j.type === 'user' && j.message && Array.isArray(j.message.content)) { for (const b of j.message.content) if (b.type === 'tool_result') links(typeof b.content === 'string' ? b.content : (b.content || []).map(q => q.text || '').join('\n')); }
        else if (j.type === 'system' && j.subtype === 'api_retry') { code = j.error_status || code; if (j.error === 'authentication_failed' || j.error === 'oauth_org_not_allowed' || j.error === 'account_on_hold') code = 401; }
        else if (j.type === 'rate_limit_event' && j.rate_limit_info) { if (j.rate_limit_info.status === 'rejected') limAt = (j.rate_limit_info.resetsAt || 0) * 1e3; }
        else if (j.type === 'result') { done = true; const t = typeof j.result === 'string' ? j.result.trim() : ''; if (j.is_error) { R.m = t || (j.errors || []).join(' ') || j.subtype || 'xato'; R.er = R.er || kind(R.m, j.api_error_status || code); } else R.x = t || out(); }
      };
      p.on('error', e => { err += e.message; }); p.stdin.on('error', () => { }); p.stderr.on('data', d => { err = (err + d).slice(-2000); });
      p.stdout.on('data', d => { buf += d; for (let i; (i = buf.indexOf('\n')) >= 0; buf = buf.slice(i + 1)) { const l = buf.slice(0, i); if (l.trim()) { let j = null; try { j = JSON.parse(l); } catch (e) { } if (j) ev(j); } } });
      p.on('close', c => {
        clearTimeout(tm); if (o.signal) o.signal.removeEventListener('abort', kill); if (!done && !R.er) { R.m = err.trim() || 'exit ' + c; R.er = kind(R.m, code); } if (R.er && !R.x) R.x = R.er === 'stop' || R.er === 'net' || (done && cur.trim() && cur.trim() !== R.m) ? out() : ''; R.src = R.x ? [...src].slice(0, 6) : [];
        if (R.er === 'sublimit') { st.lim = R.at = limAt || Date.now() + 36e5; } else if (!R.er) { st.lim = null; } if (R.er === 'auth') st.err = 'auth'; else if (!R.er) st.err = ''; st.last = ['busy', 'net', 'plan'].includes(R.er) ? `${R.er}: ${R.m || err}`.replace(TOK, '…').slice(0, 200) : ''; res(R);
      });
      p.stdin.end(JSON.stringify({ type: 'user', message: { role: 'user', content: o.content } }) + '\n');
    });
  }
  return { start, on, view, login, code, stop, drop, run, st };   // st.why — kod oʻtmaganining sababi (egasiga koʻrsatiladi)
}
module.exports = { make, plain, kind };
