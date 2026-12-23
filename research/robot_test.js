'use strict';
/* v56: robotning toʻliq aylanishi (brain.tick) soxta bozor va xotiradagi baza bilan: signal → qulf (3 soniyalik narx) → natija, zona xabari, keng spred, reja almashtirish.
   node research/robot_test.js */
const MKT = require('../lib/market'), BRAIN = require('../lib/brain');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) ok++; else { bad++; console.log('XATO', n, x === undefined ? '' : x); } };
const real = Date.now; let NOW = 0; Date.now = () => NOW;
let sd = 11; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, g = () => { let s = 0; for (let i = 0; i < 6; i++) s += rnd(); return (s - 3) / .707; };
const SEC = { '1min': 60, '5min': 300, '15min': 900, '1h': 3600, '4h': 14400, '1day': 86400 }, t0 = Date.UTC(2026, 5, 1) / 1e3, DAYS = 100;
const px = new Float64Array(DAYS * 17280); { let p = 3600, d = 0; for (let i = 0; i < px.length; i++) { if (i % (17280 * 5) === 0) d = .0009 + rnd() * .0012; p += d + g() * .11; px[i] = p; } if (Math.min(...px.filter((_, i) => i % 720 === 0)) < 500) throw new Error('sunʼiy narx manfiyga ketdi'); }
const idx = t => Math.floor((t - t0) / 5), memo = new Map(), at = t => px[idx(t)];
function bar(t, sec, end) { const a = idx(t), b = Math.min(px.length, idx(end)); if (b <= a) return null; let h = -1e9, l = 1e9; for (let i = a; i < b; i++) { if (px[i] > h) h = px[i]; if (px[i] < l) l = px[i]; } return { t, o: px[a], h, l, c: px[b - 1] }; }
const full = (t, sec) => { const k = sec + '|' + t; let v = memo.get(k); if (!v) memo.set(k, v = bar(t, sec, t + sec)); return v; };
const iso = t => new Date(t * 1e3).toISOString().slice(0, 19).replace('T', ' ');
let SPR = .2;
const src = { name: 'OANDA', st: { calls: 0, err: '' }, supports: s => s === 'XAU/USD' || s === 'EUR/USD', tick: async s => (s === 'XAU/USD' ? { p: at(NOW / 1e3), t: NOW, b: at(NOW / 1e3) - SPR / 2, a: at(NOW / 1e3) + SPR / 2 } : null),
  candles: async (sym, iv, n) => { const sec = SEC[iv], now = NOW / 1e3, L = Math.floor(now / sec) * sec, o = []; for (let t = L; t >= t0 && o.length < n; t -= sec) { const b = t === L ? bar(t, sec, now) : full(t, sec); if (b) o.push({ datetime: iso(b.t), open: String(b.o), high: String(b.h), low: String(b.l), close: String(b.c) }); } return { values: o, meta: {} }; } };
/* xotiradagi baza: brain.js ishlatadigan soʻrovlar */
function memDb() {
  const R = []; let id = 0;
  return { R, q: async (s, p = []) => {
    const rows = a => ({ rows: a });
    if (/^INSERT INTO signals/.test(s)) { if (R.some(x => x.uk === p[0])) return rows([]); const x = { id: ++id, uk: p[0], src: p[1], sym: p[2], dir: p[3], sc: p[4], st: p[5], rec: JSON.parse(p[6]), feat: JSON.parse(p[7]), msgs: [{ c: 1, m: id }], marks: {}, created_at: new Date(NOW) }; R.push(x); return rows([{ id: x.id }]); }
    if (/^UPDATE signals SET rec=\$2, st=\$3/.test(s)) { const x = R.find(v => v.id === p[0]); Object.assign(x, { rec: JSON.parse(p[1]), st: p[2], res: p[3], r: p[4] }); return rows([]); }
    if (/^UPDATE signals SET rec=\$2 WHERE/.test(s)) { R.find(v => v.id === p[0]).rec = JSON.parse(p[1]); return rows([]); }
    if (/WHERE uk=\$1/.test(s)) return rows(R.filter(x => x.uk === p[0]));
    if (/rec->>'lk' IS NOT NULL/.test(s)) return rows(R.filter(x => x.sym === p[0] && x.st === 'open' && x.rec.lk != null && !(x.rec.fl && x.rec.fl.tp1)).map(x => ({ ...x, rec: JSON.parse(JSON.stringify(x.rec)) })));
    if (/::numeric > \$2/.test(s)) return rows(R.filter(x => x.sym === p[0] && x.src === 'intra' && x.rec.eng === 'trend' && (!/'pl' IS NOT NULL/.test(s) || x.rec.pl) && (x.st !== 'closed' || x.rec.created > p[1])).slice(0, 1));
    if (/rec->>'eng'='trend' LIMIT 1/.test(s)) return rows(R.filter(x => x.sym === p[0] && x.src === 'intra' && x.st !== 'closed' && x.rec.eng === 'trend').slice(0, 1));
    if (/st<>'closed' AND sym=\$1 AND src=\$2/.test(s)) return rows(R.filter(x => x.st !== 'closed' && x.sym === p[0] && x.src === p[1]).map(x => ({ ...x, rec: JSON.parse(JSON.stringify(x.rec)) })));
    if (/created_at > now\(\) - interval/.test(s)) return rows(R.filter(x => x.sym === p[0] && x.src === p[1] && x.dir === p[2]).map(x => ({ rec: x.rec })));
    if (/SELECT DISTINCT sym/.test(s)) return rows([...new Set(R.filter(x => x.st !== 'closed' && x.src === p[0]).map(x => x.sym))].map(sym => ({ sym })));
    throw new Error('soʻrov nomaʼlum: ' + s.slice(0, 90));
  } };
}
(async () => {
  const db = memDb(), mk = MKT.make({ oanda: src, log: () => {} }), errs = [], ev = { lock: [], res: [], zone: [], neu: [] }; let plan = 'q';
  const B = BRAIN.make({ db, mk, log: m => { if (!/^(signal|qulf) #/.test(m)) errs.push(m); }, watch: ['XAUUSD'], plan: () => plan,
    onNew: async x => ev.neu.push({ at: NOW, id: x.id }), onLock: async x => ev.lock.push({ at: NOW, id: x.id, sl: x.rec.sl }), onResult: async x => ev.res.push({ at: NOW, id: x.id, rec: x.rec }), onZone: async z => ev.zone.push({ at: NOW, ...z, open: db.R.some(r => r.st !== 'closed') }) });
  const a0 = Date.UTC(2026, 7, 31) / 1e3, a1 = a0 + 4 * 86400;   // dushanba–juma
  const cross = {}; let wasOpen = 0;
  for (let t = a0; t < a1; t += 3) {
    NOW = t * 1e3 + 400; const op = db.R.find(x => x.st === 'open' && !(x.rec.fl && x.rec.fl.tp1));
    if (op && op.rec.lk != null && !cross[op.id]) { const s = op.dir === 'buy' ? 1 : -1; if ((at(t) - op.rec.t1) * s >= 0) cross[op.id] = NOW; }
    const edge = t % 60 < 12; if (!op && !edge) continue;   // tezlik uchun: ochiq savdo boʻlmasa faqat daqiqa boshida
    await B.tick();
  }
  const S = db.R, cl = S.filter(x => x.st === 'closed' && x.rec.R != null), pn = r => B.LAB.pipsNet(r);
  T('xato yoʻq', errs.length === 0, errs.slice(0, 5)); T('signallar bor', S.length >= 6, S.length);
  T('har signal: oltin, trend, tez reja, qulf narxi, be=0', S.every(x => x.sym === 'XAUUSD' && x.rec.eng === 'trend' && x.rec.pl === 'q' && x.rec.lk != null && x.rec.be === 0 && x.rec.om === 240));
  T('har signalda zona (kirish oraligʻi) bor', S.every(x => x.feat.el < x.rec.e && x.feat.eh > x.rec.e));
  const srt = S.slice().sort((a, b) => a.rec.created - b.rec.created);
  T('bir vaqtda bitta savdo, 30 daqiqa tanaffus', srt.every((x, i) => !i || (x.rec.created >= srt[i - 1].rec.xt - 1 && x.rec.created - srt[i - 1].rec.created >= 30 * 60e3 - 1)));
  const lk = S.filter(x => x.rec.fl && x.rec.fl.tp1 && x.rec.res !== 'tp2');
  T('qulf boʻlgan savdolar bor va har biriga bitta xabar', lk.length >= 3 && lk.every(x => ev.lock.filter(e => e.id === x.id).length === 1 || x.rec.xt - x.rec.slAt < 60e3), [lk.length, ev.lock.length]);
  const dl = Object.keys(cross).map(id => { const e = ev.lock.find(z => z.id === +id); return e ? e.at - cross[id] : null; }).filter(v => v != null);
  T('narx +30 pips boʻlgach xabar 3 soniya ichida', dl.length >= 3 && Math.max(...dl) <= 3e3, dl);
  T('qulflangan savdo zarar bermaydi (≥ +9.9 pips)', cl.filter(x => x.rec.fl.tp1).every(x => pn(x.rec) >= 9.9), cl.filter(x => x.rec.fl.tp1).map(x => +pn(x.rec).toFixed(1)));
  T('qulflanmaganlar: SL yoki vaqt', cl.filter(x => !x.rec.fl.tp1).every(x => ['sl', 'time', 'tp1', 'be'].includes(x.rec.res)), cl.map(x => x.rec.res));
  T('natija xabari har yopilgan savdoga bitta', cl.every(x => ev.res.filter(e => e.id === x.id).length === 1));
  T('4 soatdan uzoq ushlanmaydi', cl.every(x => x.rec.xt - x.rec.opened <= 242 * 60e3), Math.max(...cl.map(x => (x.rec.xt - x.rec.opened) / 6e4)));
  const by = { buy: [], sell: [] }; for (const z of ev.zone) by[z.dir].push(z);
  T('zona xabarlari bor; bir tomonga soatiga bittadan koʻp emas; ochiq savdoda yoʻq', ev.zone.length >= 3 && Object.values(by).every(a => a.every((z, i) => !i || z.at - a[i - 1].at >= 3600e3 - 1)) && ev.zone.every(z => !z.open), ev.zone.length);
  T('zona: pastki < yuqori chegara, masofa SL ning 1/3 idan yaqin', ev.zone.every(z => z.lo < z.hi && z.dist <= Math.max(1.5, z.R / 3) + 1e-9));
  T('robot holati: reja, zona, yurak urishi', B.status().plan === 'q' && B.status().sc && B.status().last.XAUUSD.tr);
  // keng spred: signal yozilmaydi
  const n0 = S.length; SPR = 3; for (let t = a1; t < a1 + 6 * 3600; t += 60) for (const d of [3, 9]) { NOW = (t + d) * 1e3; await B.tick(); } T('spred 3 barobardan keng → yangi signal yoʻq', S.length === n0, S.length - n0);
  // sabrli reja: qulf yoʻq
  SPR = .2; plan = 'p'; const n1 = S.length; for (let t = a0 + 7 * 86400; t < a0 + 9 * 86400; t += 60) for (const d of [3, 9]) { NOW = (t + d) * 1e3; await B.tick(); }
  const P = S.slice(n1); T('sabrli reja: yangi signallarda qulf yoʻq, eskilariga taʼsir qilmaydi', P.length >= 1 && P.every(x => x.rec.pl === 'p' && x.rec.lk == null && x.rec.t1 === x.rec.t3) && S.slice(0, n0).every(x => x.rec.pl === 'q'), P.length);
  // v55 dan qolgan eski qoida savdosi ochiq turganda ham yangi qoida signali keladi (takror hisoblanmaydi), eskisi oʻz qoidasi bilan kuzatiladi
  { const f = srt[0].rec, db2 = memDb(), n2 = []; plan = 'q'; const c0 = f.created - 10 * 60e3, e0 = at(c0 / 1e3), s2 = f.dir === 'buy' ? 1 : -1, old = Object.assign(JSON.parse(JSON.stringify(f)), { key: 'intra|XAUUSD|eski', created: c0, t: c0, opened: c0, e: e0, sl: e0 - s2 * 40, sl0: e0 - s2 * 40, t1: e0 + s2 * 60, t2: null, t3: null, st: 'open', fl: {}, lt: Math.floor(c0 / 1e3), R: null, res: null, xt: null }); delete old.pl; delete old.lk;
    db2.R.push({ id: 900, uk: 'eski', src: 'intra', sym: 'XAUUSD', dir: f.dir, sc: 90, st: 'open', rec: old, feat: {}, msgs: [], marks: {} });
    const B2 = BRAIN.make({ db: db2, mk: MKT.make({ oanda: src, log: () => {} }), log: () => {}, watch: ['XAUUSD'], plan: () => plan, onNew: async x => n2.push(x), onLock: async () => {}, onResult: async () => {}, onZone: async () => {} });
    for (let t = c0 / 1e3 + 5; t < f.created / 1e3 + 30; t += 3) { NOW = Math.round(t * 1e3); await B2.tick(); }
    T('eski qoidaning ochiq savdosi yangi signalni toʻsmaydi', n2.length === 1 && n2[0].rec.pl === 'q' && !n2[0].rec.dup && db2.R.find(x => x.id === 900).st === 'open', [n2.length, n2[0] && n2[0].rec.dup, db2.R.map(x => [x.id, x.st])]); }
  // kuchli USD yangiligi oynasida: signal ham, zona xabari ham yoʻq
  { const f = srt[0].rec, db3 = memDb(), n3 = [], z3 = []; const NW = require('../lib/news').make({ log: () => {}, fetchImpl: async () => ({ json: async () => [{ title: 'Core PCE', country: 'USD', date: new Date(f.created + 40 * 60e3).toISOString(), impact: 'High' }, { title: 'CB Confidence', country: 'USD', date: new Date(f.created + 115 * 60e3).toISOString(), impact: 'High' }, { title: 'GDP', country: 'CAD', date: new Date(f.created - 5 * 60e3).toISOString(), impact: 'High' }] }) });
    NOW = f.created; await NW.refresh(true); const rk = NW.risk('XAUUSD', f.created);
    T('yangilik oynasi: ketma-ket yangiliklar birlashadi, boshqa valyuta hisobga olinmaydi', rk && rk.title === 'Core PCE' && rk.m === 40 && rk.until === f.created + 145 * 60e3 && !NW.risk('XAUUSD', f.created - 21 * 60e3) && !NW.risk('XAUUSD', f.created + 146 * 60e3), rk);
    const B3 = BRAIN.make({ db: db3, mk: MKT.make({ oanda: src, log: () => {} }), news: NW, log: () => {}, watch: ['XAUUSD'], plan: () => 'q', onNew: async x => n3.push(x), onLock: async () => {}, onResult: async () => {}, onZone: async z => z3.push(z) });
    for (let t = f.created / 1e3 - 15 * 60; t < f.created / 1e3 + 60; t += 3) { NOW = Math.round(t * 1e3); await B3.tick(); }
    T('yangilik oynasida yangi signal va zona xabari yoʻq', n3.length === 0 && z3.length === 0 && db3.R.length === 0, [n3.length, z3.length]); }
  Date.now = real; console.log(`robot_test: ${ok} PASS, ${bad} FAIL (signal ${n0}, qulf ${ev.lock.length}, zona ${ev.zone.length}, natija ${cl.map(x => Math.round(pn(x.rec))).join(' ')})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
