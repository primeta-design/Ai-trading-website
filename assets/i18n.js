/* Uch til. Asl matn — oʻzbekcha, u lugʻatda kalit (assets/texts.js): T('Narx yana {0} pips', 5).
   HTML dagi oʻzgarmas matnlar: data-t (element matni) va data-ta="aria-label" (atribut). */
(function (G) {
 'use strict';
 const KEY = 'aitt_lang', LS = ['uz', 'en', 'ru'], D = G.TXT || {}, miss = new Set(); let l = 'uz';
 try { l = localStorage.getItem(KEY) || 'uz'; } catch (e) { } if (!LS.includes(l)) l = 'uz';
 const T = (k, ...a) => { let s = k; if (l !== 'uz') { const d = D[k]; if (d) s = d[l === 'en' ? 0 : 1]; else miss.add(k); } return a.length ? s.replace(/\{(\d)\}/g, (m, i) => (a[i] == null ? '' : a[i])) : s; };
 const MON = { uz: 'yan fev mar apr may iyn iyl avg sen okt noy dek', en: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec', ru: 'янв фев мар апр мая июн июл авг сен окт ноя дек' };
 const day = t => { const d = new Date(t), m = MON[l].split(' ')[d.getMonth()]; return l === 'uz' ? `${d.getDate()}-${m}` : `${d.getDate()} ${m}`; };
 function page() {
  document.documentElement.lang = l;
  for (const e of document.querySelectorAll('[data-t]')) { if (e._k == null) e._k = e.textContent; e.textContent = T(e._k); }
  for (const e of document.querySelectorAll('[data-ta]')) for (const a of e.dataset.ta.split(',')) { const k = '_k' + a; if (e[k] == null) e[k] = e.getAttribute(a); e.setAttribute(a, T(e[k])); }
 }
 G.I18N = { T, day, page, miss, get lang() { return l; }, set(v) { if (!LS.includes(v) || v === l) return false; l = v; try { localStorage.setItem(KEY, v); } catch (e) { } page(); return true; } };
})(window);
