/* Sham yopilishigacha sanoq — TradingView’dagi kabi: narx yorligʻi tagida MM:SS, har soniyada, taymfreymga qarab.
   Soat bilan hisoblanadi (serverdan soʻralmaydi): oxirgi shamning ochilish vaqtidan keyingi sham chegarasigacha.
   Bozor yopiq (dam olish kuni, tanaffus) boʻlsa — yangi sham kelmayapti — sanoq koʻrinmaydi.
   Grafik: Lightweight Charts v4.2 primitivi (priceAxisViews — kutubxonaning oʻz narx yorliqlari qatori, SL/TP yorliqlari bilan birga joylashadi). */
(function (G) {
  'use strict';
  const SEC = { M1: 60, M5: 300, M15: 900, H1: 3600, H4: 14400, D1: 86400 };
  // Oxirgi sham ochilganidan beri (sham uzunligi + zaxira) shuncha soniya oʻtgan boʻlsa, yangi sham kelmayapti: bozor yopiq, sanoq yashirinadi.
  // Zaxira — maʼlumot yangilanish davridan (M1 1 daq, M5/M15 2 daq, H1 10 daq, H4 30 daq, D1 1 soat) biroz katta.
  const GRACE = { M1: 90, M5: 150, M15: 150, H1: 630, H4: 1830, D1: 3630 };
  const pad = n => (n < 10 ? '0' : '') + n;

  /* ---------- sof hisob-kitob (testlanadi) ---------- */
  // t — oxirgi shamning ochilish vaqti (soniya), sec — sham uzunligi. Qaytaradi: {end: sham yopilish vaqti (ms), ms: qolgan vaqt} yoki null (yashirin).
  function left(nowMs, t, sec, grace) {
    if (!(sec > 0) || !Number.isFinite(t) || !Number.isFinite(nowMs)) return null;
    const age = nowMs / 1000 - t;
    if (age < -120) return null;                              // qurilma soati juda orqada — ishonib boʻlmaydi
    if (age >= sec + (grace == null ? 90 : grace)) return null; // yangi sham kelmayapti
    const k = Math.max(0, Math.floor(age / sec)), end = (t + (k + 1) * sec) * 1000;
    return { end, ms: Math.min(end - nowMs, sec * 1000) };
  }
  // qolgan vaqt (ms) → «04:59», 1 soatdan koʻp boʻlsa «2:38:42»
  function fmt(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), q = s % 60;
    return h ? h + ':' + pad(m) + ':' + pad(q) : pad(m) + ':' + pad(q);
  }
  // LWC yorligʻidagi kabi: fon och boʻlsa qora, toʻq boʻlsa oq matn
  function rgb(c) {
    const s = String(c || '').trim();
    let m = /^#([0-9a-f]{3})$/i.exec(s);
    if (m) return [...m[1]].map(x => parseInt(x + x, 16));
    m = /^#([0-9a-f]{6})/i.exec(s);
    if (m) return [0, 2, 4].map(i => parseInt(m[1].substr(i, 2), 16));
    m = /^rgba?\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)/i.exec(s);
    return m ? [+m[1], +m[2], +m[3]] : null;
  }
  function ink(bg) { const c = rgb(bg); return c && .199 * c[0] + .687 * c[1] + .114 * c[2] > 160 ? '#000' : '#fff'; }

  /* ---------- grafik primitivi: narx yorligʻi tagidagi sanoq ----------
     Yorliq LWC ning oʻz narx yorliqlari qatorida (priceAxisViews): SL/TP/Kirish yorliqlari bilan toʻqnashsa, kutubxona ularni siljitib joylaydi — hech biri yashirinmaydi. */
  const COL = { up: '#2e9e6f', down: '#d9534f' };
  const PR = new Set();
  let MC; // matn oʻlchash uchun yashirin canvas
  function measure(text, font) {
    if (MC === undefined) { try { MC = document.createElement('canvas').getContext('2d'); } catch (e) { MC = null; } }
    if (!MC) return text.length * 7;
    MC.font = font; return MC.measureText(text).width;
  }
  // matnni ikki tomondan boʻsh joy bilan toʻldirib, narx yorligʻi bilan bir xil kenglikka keltiradi (yorliq matnga qarab kengayadi)
  function padTo(text, ref, font) {
    const w = measure(text, font), r = measure(ref, font), sp = measure('\u00a0', font);
    if (!(sp > 0) || w >= r) return text;
    const n = Math.floor((r - w) / sp), a = Math.ceil(n / 2);   // kengligi hech qachon narx yorligʻidan oshmaydi — oʻq kengligi sakramaydi
    return '\u00a0'.repeat(a) + text + '\u00a0'.repeat(n - a);
  }

  class Prim {
    constructor(info) {
      this._info = info; this._ch = null; this._s = null; this._up = null;
      const st = this._st = { on: false, text: '', y: 0, bg: COL.up, fg: '#fff', fs: 12 };
      this._views = [{ coordinate: () => st.y, text: () => st.text, textColor: () => st.fg, backColor: () => st.bg, visible: () => st.on, tickVisible: () => false }];
    }
    attached(p) { this._ch = p.chart; this._s = p.series; this._up = p.requestUpdate; PR.add(this); start(); }
    detached() { PR.delete(this); this._ch = this._s = this._up = null; }
    priceAxisViews() { return this._views; }
    updateAllViews() { this._calc(); }
    kick() { if (this._up) this._up(); }
    shown() { try { return !!this._ch && this._ch.chartElement().offsetParent !== null; } catch (e) { return false; } }
    _calc() {
      const st = this._st; st.on = false;
      if (!this._s || !this._ch) return;
      let I = null; try { I = this._info(); } catch (e) { I = null; }
      if (!I) return;
      const L = left(Date.now(), I.t, I.sec, I.grace); if (!L) return;
      const y = this._s.priceToCoordinate(I.c); if (y == null || !Number.isFinite(y)) return;
      let H = 0; try { H = this._ch.paneSize().height; } catch (e) { H = 0; }
      const lay = this._ch.options().layout || {}, fs = lay.fontSize || 12, font = fs + 'px ' + (lay.fontFamily || 'sans-serif');
      if (H && (y < -fs || y > H + fs)) return;                 // oxirgi narx koʻrinadigan oraliqdan tashqarida
      let ref = ''; try { const lf = (this._ch.options().localization || {}).priceFormatter; ref = String(lf ? lf(I.c) : this._s.priceFormatter().format(I.c)); } catch (e) { ref = ''; }
      st.fs = fs; st.text = padTo(fmt(L.ms), ref, font);
      st.y = y + Math.round(fs * 19 / 12);                       // narx yorligʻi (17 px) tagida, oraliqsiz: markazlar orasi (17+21)/2 = 19 px
      st.bg = I.c >= I.o ? COL.up : COL.down; st.fg = ink(st.bg); st.on = true;
    }
  }

  /* ---------- soniya sanagich: har soniya boshida (soat chegarasiga tekislangan) ---------- */
  let timer = 0;
  function render() {
    for (const p of PR) if (p.shown()) p.kick();
  }
  function frame() {
    timer = setTimeout(frame, 1000 - (Date.now() % 1000) + 12);   // avval keyingisini rejalaymiz: render xatosi sanoqni toʻxtatmasin
    if (!document.hidden) { try { render(); } catch (e) { /* grafik yoʻq qilingan boʻlishi mumkin */ } }
  }
  function start() { if (!timer && typeof document !== 'undefined') timer = setTimeout(frame, 50); }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden && timer) { clearTimeout(timer); frame(); } });

  G.CD = {
    SEC, GRACE, left, fmt, ink, rgb,
    // series ga sanoqni ulaydi. info() — {t, o, c, sec, grace} (oxirgi sham) yoki null (koʻrsatilmasin)
    attach(series, info) { if (!series || !series.attachPrimitive) return null; const p = new Prim(info); series.attachPrimitive(p); return p; },
    colors(up, down) { if (up) COL.up = up; if (down) COL.down = down; for (const p of PR) p.kick(); },
    now() { render(); },
    state() { return [...PR].map(p => Object.assign({}, p._st)); }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = G.CD;
})(typeof window !== 'undefined' ? window : globalThis);
