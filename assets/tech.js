/* «Texnik oʻqish» kartasi va grafikdagi indikator qatlamlari (v37).
   Karta 13 ta indikatorni uch oilaga (trend, momentum, joylashuv) boʻlib koʻrsatadi: bir oiladagi indikatorlar deyarli bir narsani oʻlchaydi,
   shuning uchun «9 ta oʻsish» 9 ta mustaqil tasdiq emas. Har bir indikator oʻz strategiyalarining laboratoriyadagi tarixiy natijasi bilan bogʻlanadi.
   Hisob — assets/ind.js (laboratoriya bilan bir xil formulalar). Karta holatni tasvirlaydi, bashorat emas, ballga qoʻshilmaydi. */
(function () {
  'use strict';
  const A = () => window.APP || {}, $ = id => document.getElementById(id), IND = window.IND;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tr = s => window.I18N ? I18N.t(s) : s;
  const TFS = ['M15', 'H1', 'H4', 'D1'], FAMN = { trend: 'Trend', mom: 'Momentum', pos: 'Joylashuv' };
  const ARR = { '1': '▲', '0': '●', '-1': '▼' }, VN = { '1': 'Oʻsish', '0': 'Neytral', '-1': 'Tushish' }, VC = { '1': 'up', '0': 'nu', '-1': 'dn' };
  const STN = { proven: 'Isbotlangan', maybe: 'Istiqbolli', none: 'Ustunligi yoʻq', bad: 'Zararli', few: 'Kam savdo' }, RK = { proven: 0, maybe: 1, none: 2, few: 3, bad: 4 };
  const Rf = v => v == null || !isFinite(v) ? '—' : (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2) + 'R';
  const LSget = k => { try { return JSON.parse(localStorage.getItem('aitt.' + k)); } catch (e) { return null; } };
  const LSset = (k, v) => { try { localStorage.setItem('aitt.' + k, JSON.stringify(v)); } catch (e) { /* xotira yopiq */ } };
  const T = { tf: null, ev: new Map(), evAt: new Map(), names: {}, busy: '', timer: 0 };

  /* ---------- grafik qatlamlari ---------- */
  // id → [seriya kaliti, rang oʻzgaruvchisi, chiziq turi (0 yaxlit, 1 nuqtali, 2 shtrixli, 3 uzun shtrixli), qalinlik]
  const OV = {
    e20: { nm: 'EMA 20', s: [['e20', '--i1', 0, 1.6]] },
    e50: { nm: 'EMA 50', s: [['e50', '--i2', 0, 1.6]] },
    e200: { nm: 'EMA 200', s: [['e200', '--i3', 0, 2]] },
    bb: { nm: 'Bollinger', s: [['bbu', '--mute', 1, 1.3], ['bbm', '--mute', 2, 1], ['bbl', '--mute', 1, 1.3]] },
    st: { nm: 'Supertrend', s: [['stu', '--buy', 0, 1.8], ['std', '--sell', 0, 1.8]] },
    vwap: { nm: 'VWAP', s: [['vwap', '--i4', 2, 1.8]], max: 3600 },
    don: { nm: 'Donchian', s: [['dnu', '--mute', 3, 1.2], ['dnl', '--mute', 3, 1.2]] },
    as: { nm: 'Osiyo diapazoni', max: 3600 }
  };
  let probe = null;
  const col = v => { if (!probe) { probe = document.createElement('span'); probe.hidden = true; probe.style.cssText = 'display:none'; document.body.appendChild(probe); } probe.style.color = 'var(' + v + ')'; return getComputedStyle(probe).color; };
  const on = () => Object.assign({}, LSget('ind') || {});
  const cfg = k => { for (const id in OV) for (const s of OV[id].s || []) if (s[0] === k) return s; return null; };
  /* Chiziqlarni oʻzimiz chizamiz: Lightweight Charts 4.2 boʻsh nuqtada chiziqni uzmaydi, Supertrend va VWAP esa
     trend almashganda/yangi kunda uzilishi kerak (aks holda ikki segment orasida soxta qiya chiziq paydo boʻladi). */
  const DASH = [[], [1.5, 3.5], [6, 4], [10, 5]];
  const PV = { d: [], cs: null, chart: null, series: null, req: null };
  const view = { zOrder: () => 'top', renderer: () => ({ draw: t => drawLines(t) }) };
  const prim = {
    attached(p) { PV.chart = p.chart; PV.series = p.series; PV.req = p.requestUpdate; },
    detached() { PV.chart = null; PV.series = null; PV.req = null; },
    updateAllViews() {}, paneViews() { return [view]; }
  };
  const redraw = () => { if (PV.req) { try { PV.req(); } catch (e) { /* grafik yopilgan */ } } };
  function attach(cs) {
    if (PV.cs === cs) return; if (PV.cs && PV.cs.detachPrimitive) { try { PV.cs.detachPrimitive(prim); } catch (e) { /* eski grafik */ } }
    PV.cs = cs; if (cs && cs.attachPrimitive) cs.attachPrimitive(prim);
  }
  function drawLines(target) {
    const ch = PV.chart; if (!ch || !PV.d.length) return; const ts = ch.timeScale(), vr = ts.getVisibleRange(); if (!vr) return;
    target.useMediaCoordinateSpace(({ context: x }) => {
      x.lineJoin = 'round'; x.lineCap = 'butt';
      for (const L of PV.d) {
        const P = L.pts; let lo = 0, hi = P.length; while (lo < hi) { const m = (lo + hi) >> 1; if (P[m].time < vr.from) lo = m + 1; else hi = m; }
        let i = Math.max(0, lo - 2), pen = false; x.strokeStyle = L.c; x.lineWidth = L.w; x.setLineDash(L.dash); x.beginPath();
        for (; i < P.length; i++) {
          const q = P[i]; if (q.time > vr.to) { if (pen) { const X = ts.timeToCoordinate(q.time); if (X != null && q.value != null) x.lineTo(X, PV.series.priceToCoordinate(q.value)); } break; }
          if (q.value == null) { pen = false; continue; }
          const X = ts.timeToCoordinate(q.time), Y = PV.series.priceToCoordinate(q.value); if (X == null || Y == null) { pen = false; continue; }
          if (pen) x.lineTo(X, Y); else { x.moveTo(X, Y); pen = true; }
        }
        x.stroke();
      }
      x.setLineDash([]);
    });
  }
  function plot() {
    const c = A().chart && A().chart(); if (!c || !c.ch || !c.cs || !c.bars || !c.bars.bars) return;
    attach(c.cs);
    const B = c.bars.bars, O = on(), out = []; let note = '';
    for (const id in OV) {
      if (!O[id] || id === 'as') continue;
      const d = OV[id];
      if (d.max && c.sec > d.max) { note = d.nm + ' — faqat H1 va undan kichik taymfreymda'; continue; }
      const data = IND.overlay(B, id);
      if (!data.length) { note = d.nm + ' — bu taymfreymda tarix yetarli emas'; continue; }
      for (const s of data) { const k = cfg(s.k); if (k) out.push({ k: s.k, pts: s.data, v: k[1], c: col(k[1]), w: k[3], dash: DASH[k[2]] || [] }); }
    }
    PV.d = out; redraw();
    if (O.as && c.sec > OV.as.max) note = OV.as.nm + ' — faqat H1 va undan kichik taymfreymda';
    const h = $('gindh'); if (h) { h.textContent = note; h.hidden = !note; }
  }
  // Osiyo diapazoni (00:00–08:00 London) — marks() dagi chiziqlar roʻyxatiga qoʻshiladi; London oynasi 12:00 gacha davom etadi
  function lines(b, l, C) {
    if (!on().as || !b || b.length < 10) return;
    const g = IND.asia(b, 3); if (!g.length) return;
    g.forEach((x, i) => {
      const end = (x.d * 864e5 + 12 * 36e5) / 1000 - IND.ldnOff(x.t1 * 1000) * 60, last = i === g.length - 1;
      l.push({ t1: x.t1, t2: end, p: x.hi, c: C.cob, w: last ? 1.6 : 1, dash: [6, 4], la: 2, lab: last ? tr('Diapazon yuqori') : null });
      l.push({ t1: x.t1, t2: end, p: x.lo, c: C.cob, w: last ? 1.6 : 1, dash: [6, 4], la: 2, lab: last ? tr('Diapazon quyi') : null });
    });
  }
  function clear() { PV.d = []; redraw(); }
  function theme() { for (const L of PV.d) L.c = col(L.v); redraw(); }
  function btns() { const O = on(); let n = 0; for (const b of $('gind').children) { const v = !!O[b.dataset.i]; if (v) n++; b.setAttribute('aria-pressed', String(v)); } const s = $('gindn'); if (s) s.textContent = n ? String(n) : ''; }

  /* ---------- laboratoriya dalili ---------- */
  async function loadEv(sym) {
    if (!A().SRV || !sym || T.busy === sym) return;
    const at = T.evAt.get(sym); if (at && Date.now() - at < 3e5) return;
    T.busy = sym;
    try {
      const r = await A().auCall('strats', { sym, mode: 'd', cat: Object.keys(T.names).length ? 0 : 1 });
      if (r && r.ok) { if (r.cat) for (const x of r.cat.list) if (x.id) T.names[x.id] = x.name; if (r.rep && r.rep.rows) T.ev.set(sym, r.rep); T.evAt.set(sym, Date.now()); }
      else T.evAt.set(sym, Date.now() - 24e4);
    } catch (e) { T.evAt.set(sym, Date.now() - 24e4); } finally { T.busy = ''; schedule(); }
  }
  const evMap = sym => { const rep = T.ev.get(sym); return rep && rep.rows ? new Map(rep.rows.map(r => [r.id, r])) : null; };
  function rowEv(d, M) {
    if (!M) return ''; const c = d.lab.map(i => M.get(i)).filter(r => r && r.st !== 'na'); if (!c.length) return '';
    c.sort((a, b) => (RK[a.st] ?? 9) - (RK[b.st] ?? 9) || b.avg - a.avg); const r = c[0];
    return `<small class="txe ${esc(r.st)}" title="${esc(T.names[r.id] || r.id)}">Sinov: ${esc(STN[r.st] || r.st)} · ${r.n} savdo · ${Rf(r.avg)}</small>`;
  }
  function evSum(M, sym) {
    if (!M) return ''; const ids = new Set(); IND.DEF.forEach(d => d.lab.forEach(i => ids.add(i)));
    let pv = 0, mb = 0, no = 0; for (const id of ids) { const r = M.get(id); if (!r || r.st === 'na') continue; if (r.st === 'proven') pv++; else if (r.st === 'maybe') mb++; else no++; }
    const tot = pv + mb + no; if (!tot) return '';
    return `<p class="txev ${pv ? 'on' : ''}">${esc(sym)} · Day trade sinovi: bu indikatorlarga asoslangan ${tot} ta strategiyadan ${pv} tasi isbotlangan, ${mb} tasi istiqbolli, ${no} tasida ustunlik yoʻq.</p>`;
  }

  /* ---------- karta ---------- */
  function setup() { // robot setapining yoʻnalishi bilan solishtirish (agar faol setap boʻlsa)
    const a = A().act && A().act(); if (!a || a.dir === 'none' || (a.dir !== 'buy' && a.dir !== 'sell')) return null;
    if (a.sym && A().sym && a.sym !== A().sym()) return null; return { d: a.dir === 'buy' ? 1 : -1, sc: a.sc != null ? a.sc : null };
  }
  function html(R, sym) {
    const have = TFS.filter(t => R[t]), r = R[T.tf], M = evMap(sym), tot = r.buy + r.neu + r.sell, sg = x => x > 0 ? 1 : x < 0 ? -1 : 0;
    const tfb = have.map(t => `<button type="button" data-tf="${t}" aria-pressed="${t === T.tf}">${t}<i class="${VC[sg(R[t].agree)]}" aria-hidden="true">${ARR[sg(R[t].agree)]}</i></button>`).join('');
    const bar = `<div class="txbar" role="img" aria-label="${r.buy} ta oʻsish, ${r.neu} ta neytral, ${r.sell} ta tushish"><i class="b" style="flex:${r.buy}"></i><i class="z" style="flex:${r.neu}"></i><i class="s" style="flex:${r.sell}"></i></div>`;
    const ag = r.agree, verdict = ag === 2 ? 'Uchala oila ham oʻsish tomonda.' : ag === -2 ? 'Uchala oila ham tushish tomonda.' : ag === 1 ? 'Oilalarning koʻpi oʻsish tomonda, qarshisi yoʻq.' : ag === -1 ? 'Oilalarning koʻpi tushish tomonda, qarshisi yoʻq.' : 'Oilalar kelishmayapti — holat aralash.';
    const fam = IND.FAM.map(f => { const g = r.fam[f], k = g.dir > 0 ? g.b : g.dir < 0 ? g.s : Math.max(g.b, g.s); return `<div class="${VC[g.dir]}"><b>${FAMN[f]}</b><span><i aria-hidden="true">${ARR[g.dir]}</i>${VN[g.dir]}</span><small>${k}/${g.n}</small></div>`; }).join('');
    const sp = setup(); let spl = '';
    if (sp) spl = `<p class="txsp"><b class="${sp.d > 0 ? 'buy' : 'sell'}">${sp.d > 0 ? 'BUY' : 'SELL'}</b><span>Robot setapi</span>${IND.FAM.map(f => { const dd = r.fam[f].dir; return `<span class="txsf">${FAMN[f]}<i class="${dd === 0 ? 'nu' : dd === sp.d ? 'up' : 'dn'}" aria-label="${dd === 0 ? 'neytral' : dd === sp.d ? 'mos' : 'qarshi'}">${dd === 0 ? '●' : dd === sp.d ? '✓' : '✗'}</i></span>`; }).join('')}</p>`;
    const rows = IND.FAM.map(f => { const L = r.rows.filter(x => x.fam === f), g = r.fam[f];
      return `<li class="txf"><div class="txfh"><b>${FAMN[f]}</b><span class="${VC[g.dir]}"><i aria-hidden="true">${ARR[g.dir]}</i>${VN[g.dir]}</span></div><ul class="txl">${L.map(x => { const v = x.v;
        if (v == null) return `<li class="txr na"><span class="txn"><b translate="no">${esc(x.nm)}</b><small>${esc(x.s || 'Hisoblab boʻlmadi')}</small></span><span class="txv na">—</span></li>`;
        const d = IND.DEF.find(q => q.id === x.id);
        return `<li class="txr"><span class="txn"><b translate="no">${esc(x.nm)}</b><small><span>${esc(x.s || '')}</span>${x.x != null ? `<span class="num">${String(x.x).replace('-', '−')}</span>` : ''}</small>${rowEv(d, M)}</span><span class="txv ${VC[v]}"><i aria-hidden="true">${ARR[v]}</i>${VN[v]}</span></li>`; }).join('')}</ul></li>`; }).join('');
    const at = r.rows.find(x => x.id === 'atr'), atl = at && at.x != null ? `<p class="txat"><b translate="no">ATR 14</b><span>${esc(at.s)}</span><span class="num">${at.x}%</span></p>` : '';
    return `<div class="txhd"><div><h3 id="txh" class="h3">Texnik oʻqish</h3><p class="mute">${esc(sym)} · ${T.tf} · ${tot} ta indikator · oxirgi yopilgan sham</p></div><div class="seg txseg" id="txtf" role="group" aria-label="Taymfreym">${tfb}</div></div>
     <div class="txsum">${bar}<p class="txcnt"><span><b class="up">${r.buy}</b> oʻsish</span><span><b>${r.neu}</b> neytral</span><span><b class="dn">${r.sell}</b> tushish</span></p><p class="txvd ${VC[sg(ag)]}">${verdict}</p></div>
     <div class="txfam">${fam}</div>${spl}
     <ul class="txfl">${rows}</ul>${atl}${evSum(M, sym)}
     <p class="mute txnote">Bu — hozirgi holatning tavsifi, bashorat emas. Bir oiladagi indikatorlar bir xil narsani oʻlchaydi, shuning uchun «9 ta oʻsish» 9 ta mustaqil tasdiq emas.</p>
     <p class="mute txnote">Robotning 2026-yil iyul–dekabrdagi 208 ta Day trade va 124 ta skalp savdosida kirish paytidagi kelishuv TP1 ehtimolini ishonchli oshirmadi (koʻp sinov nazorati bilan tekshirildi), shuning uchun ballga qoʻshilmaydi.</p>`;
  }
  function card() {
    const box = $('texnik'); if (!box || !IND) return;
    const S = A().S; if (!S || S.tab !== 'grafik') return;
    const sym = A().sym ? A().sym() : '', R = {}; let any = false;
    for (const tf of TFS) { const B = A().bars && A().bars(tf); if (B && B.bars && B.bars.length >= 60) { const x = IND.read(B.bars); if (x.ok) { R[tf] = x; any = true; } } }
    box.hidden = !any; if (!any) return;
    if (!T.tf || !R[T.tf]) T.tf = R[S.ctf] ? S.ctf : R.H1 ? 'H1' : TFS.find(t => R[t]);
    loadEv(sym);
    box.innerHTML = html(R, sym);
  }
  function schedule() { if (T.timer) return; T.timer = setTimeout(() => { T.timer = 0; try { card(); } catch (e) { /* karta sahifani buzmasin */ } }, 60); }

  function wire() {
    const g = $('gind'); if (g) { g.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; const O = on(); O[b.dataset.i] = O[b.dataset.i] ? 0 : 1; LSset('ind', O); btns(); plot(); if (A().marks) A().marks(); }); btns(); }
    const box = $('texnik'); if (box) box.addEventListener('click', e => { const b = e.target.closest('#txtf [data-tf]'); if (!b) return; T.tf = b.dataset.tf; schedule(); });
    addEventListener('langchange', schedule);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
  window.TX = { plot, lines, theme, clear, count: () => PV.d.length, card: schedule, open() { btns(); schedule(); } };
})();
