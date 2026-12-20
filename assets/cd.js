/* Sham yopilishigacha sanoq — TradingView’dagi kabi: narx yorligʻi tagida MM:SS, har soniyada, taymfreymga qarab.
   Soat bilan hisoblanadi (serverdan soʻralmaydi): oxirgi shamning ochilish vaqtidan keyingi sham chegarasigacha.
   Bozor yopiq (dam olish kuni, tanaffus) boʻlsa — yangi sham kelmayapti — sanoq koʻrinmaydi.
   Grafik: Lightweight Charts v4.2 primitivi (priceAxisViews — kutubxonaning oʻz narx yorliqlari qatori, SL/TP yorliqlari bilan birga joylashadi).
   TradingView vidjetida sanoqni foydalanuvchining oʻzi yoqadi (grafik pastki-oʻng burchagidagi ⚙ → Labels → Countdown to bar close),
   lekin vidjet buni har yuklanganda unutadi va uni URL, overrides yoki enabled_features bilan oldindan yoqib boʻlmaydi (ikkala vidjetda ham sinab koʻrilgan),
   shuning uchun u koʻrinishda — grafik tagida barcha taymfreymlar uchun shu sanoq (va bozor yopiq boʻlsa, ochilishigacha vaqt) chiqadi. */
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

  /* Nyu-York soati: forex/metall/indeks kuni 17:00 (NY) da almashadi (OANDA va TradingView shunday). Kripto — UTC. */
  let NYF;
  function nyParts(ms) {
    if (NYF === undefined) { try { NYF = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }); } catch (e) { NYF = null; } }
    if (!NYF) { const d = new Date(ms - 5 * 36e5); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours() }; }
    const o = {}; for (const p of NYF.formatToParts(ms)) if (p.type !== 'literal') o[p.type] = +p.value;
    o.hour %= 24; return o;
  }
  const nyOff = ms => { const o = nyParts(ms); return Math.round((Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute || 0, o.second || 0) - Math.floor(ms / 1000) * 1000) / 6e4); };
  // ms dagi NY kalendar kuniga add kun qoʻshib, shu kunning 17:00 (NY) vaqti (UTC ms)
  function ny17(ms, add) {
    const o0 = nyOff(ms), L = new Date(ms + o0 * 6e4), y = L.getUTCFullYear(), m = L.getUTCMonth(), d = L.getUTCDate() + add;
    let t = Date.UTC(y, m, d, 17, 0, 0) - o0 * 6e4; const o1 = nyOff(t);
    if (o1 !== o0) t = Date.UTC(y, m, d, 17, 0, 0) - o1 * 6e4;
    return t;
  }
  const dayStart = ms => { const a = ny17(ms, 0); return a <= ms ? a : ny17(ms, -1); };
  const dayEnd = ms => { const a = ny17(ms, 0); return a <= ms ? ny17(ms, 1) : a; };
  // taymfreym boʻyicha joriy shamning yopilish vaqti (ms) — maʼlumotsiz, faqat soatdan
  function gridEnd(nowMs, tf, crypto) {
    const sec = SEC[tf]; if (!sec) return null;
    const ms = sec * 1000;
    if (crypto || sec <= 3600) return (Math.floor(nowMs / ms) + 1) * ms;
    const s0 = dayStart(nowMs), e0 = dayEnd(nowMs);
    if (tf === 'D1') return e0;
    return Math.min(s0 + (Math.floor((nowMs - s0) / ms) + 1) * ms, e0);
  }
  // forex/metall/indeks: juma 17:00 (NY) dan yakshanba 17:00 gacha yopiq
  function fxClosed(nowMs) {
    const o = nyParts(nowMs), wd = new Date(Date.UTC(o.year, o.month - 1, o.day)).getUTCDay();
    return wd === 6 || (wd === 5 && o.hour >= 17) || (wd === 0 && o.hour < 17);
  }
  // forex/metall/indeks yopiq boʻlsa — keyingi ochilish vaqti (yakshanba 17:00 NY, UTC ms); ochiq boʻlsa null
  function fxOpenAt(nowMs) {
    if (!fxClosed(nowMs)) return null;
    const o = nyParts(nowMs), wd = new Date(Date.UTC(o.year, o.month - 1, o.day)).getUTCDay();
    return ny17(nowMs, wd === 6 ? 1 : wd === 5 ? 2 : 0);
  }
  function utc(nowMs) {
    const m = -new Date(nowMs).getTimezoneOffset(), a = Math.abs(m);
    return 'UTC' + (m < 0 ? '−' : '+') + Math.floor(a / 60) + (a % 60 ? ':' + pad(a % 60) : '');
  }
  function hms(nowMs) { const d = new Date(nowMs); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }

  /* ---------- grafik primitivi: narx yorligʻi tagidagi sanoq ----------
     Yorliq LWC ning oʻz narx yorliqlari qatorida (priceAxisViews): SL/TP/Kirish yorliqlari bilan toʻqnashsa, kutubxona ularni siljitib joylaydi — hech biri yashirinmaydi. */
  const COL = { up: '#2e9e6f', down: '#d9534f' };
  const PR = new Set(), STR = [], CLK = [];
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

  /* ---------- DOM: «barcha taymfreymlar» qatori (TradingView koʻrinishi uchun) va grafik burchagidagi soat ---------- */
  function mkStrip(el, o) {
    const v = el.querySelector('.cdv'), k = el.querySelector('.cdk'), x = el.querySelector('.cdx'), op = el.querySelector('.cdo'), lb = el.querySelector('.cdl');
    const items = (o.tfs || Object.keys(SEC)).map(tf => {
      const w = document.createElement('span'), b = document.createElement('b'), i = document.createElement('i');
      w.className = 'cdc'; b.textContent = tf; i.textContent = '--:--'; w.append(b, i); v.append(w); return { tf, i, last: '' };
    });
    return {
      el, render(now) {
        if (el.hidden || !el.offsetParent) return;
        const cr = !!(o.crypto && o.crypto()), closed = !cr && fxClosed(now);
        if (x) x.hidden = !closed; v.hidden = closed; if (lb) lb.hidden = closed;
        if (closed && op) { const e = fxOpenAt(now), s = e == null ? '' : fmt(e - now); if (s !== op.textContent) op.textContent = s; }
        if (!closed) for (const it of items) { const e = gridEnd(now, it.tf, cr), s = e == null ? '' : fmt(e - now); if (s !== it.last) { it.last = s; it.i.textContent = s; } }
        if (k) { const s = hms(now) + ' ' + utc(now); if (s !== k.textContent) k.textContent = s; }
      }
    };
  }
  function mkClock(el, getChart) {
    const t = el.querySelector('b'), u = el.querySelector('i');
    return {
      el, render(now) {
        if (!el.offsetParent) return;
        const s = hms(now); if (t.textContent !== s) t.textContent = s;
        const z = utc(now); if (u.textContent !== z) u.textContent = z;
        let ch = null; try { ch = getChart(); } catch (e) { ch = null; }
        if (ch) { try { const w = ch.priceScale('right').width(), h = ch.timeScale().height(); if (w > 20) el.style.width = w + 'px'; if (h > 10) el.style.height = h + 'px'; } catch (e) { } }
      }
    };
  }

  /* ---------- soniya sanagich: har soniya boshida (soat chegarasiga tekislangan) ---------- */
  let timer = 0;
  function render() {
    const now = Date.now();
    for (const p of PR) if (p.shown()) p.kick();
    for (const s of STR) s.render(now);
    for (const c of CLK) c.render(now);
  }
  function frame() {
    timer = setTimeout(frame, 1000 - (Date.now() % 1000) + 12);   // avval keyingisini rejalaymiz: render xatosi sanoqni toʻxtatmasin
    if (!document.hidden) { try { render(); } catch (e) { /* grafik yoʻq qilingan boʻlishi mumkin */ } }
  }
  function start() { if (!timer && typeof document !== 'undefined') timer = setTimeout(frame, 50); }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden && timer) { clearTimeout(timer); frame(); } });

  G.CD = {
    SEC, GRACE, left, fmt, ink, rgb, gridEnd, fxClosed, fxOpenAt, utc, hms, nyOff, ny17, dayStart, dayEnd,
    // series ga sanoqni ulaydi. info() — {t, o, c, sec, grace} (oxirgi sham) yoki null (koʻrsatilmasin)
    attach(series, info) { if (!series || !series.attachPrimitive) return null; const p = new Prim(info); series.attachPrimitive(p); return p; },
    colors(up, down) { if (up) COL.up = up; if (down) COL.down = down; for (const p of PR) p.kick(); },
    strip(el, o) { if (!el) return null; const s = mkStrip(el, o || {}); STR.push(s); start(); s.render(Date.now()); return s; },
    clock(el, getChart) { if (!el) return null; const c = mkClock(el, getChart); CLK.push(c); start(); c.render(Date.now()); return c; },
    now() { render(); },
    state() { return [...PR].map(p => Object.assign({}, p._st)); }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = G.CD;
})(typeof window !== 'undefined' ? window : globalThis);
