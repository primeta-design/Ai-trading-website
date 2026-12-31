'use strict';
/* v73: SIGNAL YOʻLI — «Signal» sahifasidagi toʻliq tahlil uchun: savdo davomida narx qayerlarga borgani.
   mark() — ochiq savdoda har 3 soniyada: eng katta foyda (mx) va eng katta minus (mn), ikkalasi [narx, vaqt (ms)].
   snap() — M1 shamlaridan: signaldan 45 daqiqa oldindan yopilgandan 30 daqiqa keyingacha narx (pth), aniqlashtirilgan mx / mn va yopilgandan keyin narx yana qancha yurgani (af, pips).
   run()  — savdo yopilib 31 daqiqa oʻtgach, shu hisobni yozuvga bir marta saqlaydi (keyin M1 tarixi oʻzgarmaydi va qayta soʻralmaydi). */
const PRE = 45 * 6e4, POST = 30 * 6e4, PIP = .1, r2 = v => Math.round(v * 100) / 100;

/* r — yozuv, s — +1 BUY / −1 SELL, hi / lo — shu orada koʻrilgan eng yuqori va eng past narx. true — yangi eng yaxshi yoki eng yomon narx */
function mark(r, s, hi, lo, t) {
  if (!r.mx) r.mx = [r2(r.e), t]; if (!r.mn) r.mn = [r2(r.e), t];
  const f = s > 0 ? hi : lo, a = s > 0 ? lo : hi; let ch = false;
  if ((f - r.mx[0]) * s > .004) { r.mx = [r2(f), t]; ch = true; }
  if ((a - r.mn[0]) * s < -.004) { r.mn = [r2(a), t]; ch = true; }
  return ch;
}
/* x — {t, xt | null, s, e, mx, mn}, B — M1 shamlari (eski → yangi, t — soniya).
   pth — {t0 (s), b — asos narx, d — [daqiqa, o, h, l, c, …]: narxlar asosdan farq, sentda}. af — [davom etgan tomonga, teskari tomonga] pips, yopilish narxidan */
function snap(x, B, now = Date.now()) {
  const end = x.xt || now, r = { e: x.e, mx: x.mx && x.mx.slice(), mn: x.mn && x.mn.slice() }, A = B.filter(b => b.t * 1e3 >= x.t - PRE && b.t * 1e3 < end + POST), b0 = r2(x.e), d = [], c = v => Math.round((v - b0) * 100);
  if (!r.mx) r.mx = [b0, x.t]; if (!r.mn) r.mn = [b0, x.t];
  let up = 0, dn = 0, n = 0;
  for (const q of A) {
    d.push(Math.round((q.t - A[0].t) / 60), c(q.o), c(q.h), c(q.l), c(q.c)); const a = q.t * 1e3, z = a + 6e4;
    if (a >= x.t && z <= end) mark(r, x.s, q.h, q.l, a);
    if (x.xt && a >= x.xt && x.x != null) { n++; up = Math.max(up, ((x.s > 0 ? q.h : q.l) - x.x) * x.s / PIP); dn = Math.max(dn, (x.x - (x.s > 0 ? q.l : q.h)) * x.s / PIP); }
  }
  return { pth: A.length ? { t0: A[0].t, b: b0, d } : null, mx: r.mx, mn: r.mn, af: n >= 20 ? [Math.round(up), Math.round(dn)] : null };
}
/* jadval yozuvi → snap() uchun bir xil koʻrinish */
const norm = (tb, r) => (tb !== 'signals' ? { t: r.t, xt: r.st === 'closed' ? r.xt : null, x: r.exit, s: r.s, e: r.e, mx: r.mx, mn: r.mn } : { t: r.opened || r.created, xt: r.st === 'closed' ? r.xt : null, x: r.exit, s: r.dir === 'buy' ? 1 : -1, e: r.e, mx: r.mx, mn: r.mn });

function make({ db, mk, oanda = null, LAB, start = 0, log = console.log, onSave = () => {} }) {
  const TDS = LAB.TD.XAUUSD, tries = new Map(); let busy = false;
  /* a … b (ms) oraligʻidagi M1 shamlar: ochiq savdo uchun — umumiy kesh, yopilgani uchun — OANDA tarixi (vaqti qancha eski boʻlsa ham) */
  async function bars(a, b, live) {
    if (!live && oanda && oanda.page) { const r = await oanda.page(TDS, 'M1', { to: Math.ceil(b / 6e4) * 60, n: Math.ceil((b - a) / 6e4) + 5 }); return r.rows.map(x => ({ t: x[0], o: (x[1] + x[5] / 2) / 1e3, h: (x[2] + x[6] / 2) / 1e3, l: (x[3] + x[7] / 2) / 1e3, c: (x[4] + x[8] / 2) / 1e3 })).filter(x => x.t * 1e3 >= a); }
    const e = await mk.series(TDS, '1min', live ? 300 : Math.min(1500, Math.ceil((Date.now() - a) / 6e4) + 5), { prio: true, live: true }); return LAB.clean(mk.bars(e), 60, TDS, false).filter(x => x.t * 1e3 >= a);
  }
  /* hozirgi holat (saqlanmagan savdo): ochiq yoki endigina yopilgan */
  async function live(tb, r) { const x = norm(tb, r), now = Date.now(); return snap(x, await bars(x.t - PRE, (x.xt || now) + POST, now - x.t < 300 * 6e4 - PRE), now); }
  const Q = { signals: "SELECT id, rec FROM signals WHERE st='closed' AND rec->>'kd'='lv' AND rec->>'pth' IS NULL AND (rec->>'created')::numeric >= $1 ORDER BY id DESC LIMIT 6", sc: "SELECT id, rec FROM sc WHERE st='closed' AND rec->>'h' IS NULL AND rec->>'pth' IS NULL AND (rec->>'t')::numeric >= $1 ORDER BY id DESC LIMIT 6", ideas: "SELECT id, rec FROM ideas WHERE st='closed' AND rec->>'exit' IS NOT NULL AND rec->>'pth' IS NULL AND (rec->>'t')::numeric >= $1 ORDER BY id DESC LIMIT 6" };
  async function run() {
    if (busy) return 0; busy = true; let n = 0; const now = Date.now();
    try {
      for (const tb of ['signals', 'sc', 'ideas']) for (const { id, rec } of (await db.q(Q[tb], [start])).rows) {
        const k = tb + id, w = tries.get(k) || { n: 0, at: 0 }; if (!(rec.xt > 0) || now - rec.xt < POST + 6e4 || rec.exit == null || now - w.at < Math.min(60, 2 ** w.n) * 6e4) continue;   // xato boʻlsa: 1, 2, 4 … 60 daqiqadan keyin qayta
        tries.set(k, { n: w.n + 1, at: now });
        try { const x = norm(tb, rec), p = snap(x, await bars(x.t - PRE, x.xt + POST), now); if (!p.pth) continue; await db.q(`UPDATE ${tb} SET rec = rec || $2::jsonb WHERE id=$1`, [id, JSON.stringify(p)]); tries.delete(k); n++; } catch (e) { log(`yoʻl ${k}: ` + ((e && e.message) || e)); }
      }
    } finally { busy = false; }
    if (n) onSave(n); return n;
  }
  let tm = null;
  return { run, live, bars, start: () => { if (!tm) { tm = setInterval(() => run().catch(e => log('yoʻl: ' + e.message)), 6e4); tm.unref(); } }, stop: () => { clearInterval(tm); tm = null; } };
}
module.exports = { make, mark, snap, norm, PRE, POST };
