/* Uch til: oʻzbek (asl matn), English, Русский.
   Sahifadagi matnlar — app.js keyin yozadiganlari ham — lugʻat (i18n-dict.js) boʻyicha almashtiriladi.
   Raqamlar, vaqtlar, sanalar va tikerlar {0}, {1} … joy egalariga aylantirilib qidiriladi, shuning uchun
   «bugun 3 ta setap» va «bugun 12 ta setap» bitta yozuv bilan tarjima qilinadi.
   Tarjima qilinmasin desangiz elementga translate="no" qoʻying. */
(function(G){
 'use strict';
 const KEY='aitt_lang',LANGS=['uz','en','ru'];
 let lang='uz';try{lang=localStorage.getItem(KEY)||''}catch(e){}
 if(!LANGS.includes(lang))lang='uz';
 const D=Object.create(null);
 const add=o=>{for(const k in o)D[norm(k)]=o[k]};
 const MON={yan:['Jan','янв'],fev:['Feb','фев'],mar:['Mar','мар'],apr:['Apr','апр'],may:['May','мая'],iyn:['Jun','июн'],iyl:['Jul','июл'],avg:['Aug','авг'],sen:['Sep','сен'],okt:['Oct','окт'],noy:['Nov','ноя'],dek:['Dec','дек']};
 const TOK=/\d{1,2}-(?:yan|fev|mar|apr|may|iyn|iyl|avg|sen|okt|noy|dek)\b|[+\-−]?\$?\d[\d.,:]*(?:%|R\b|x\b)?|#\d+|@[A-Za-z0-9_]{3,}|\b[A-Z][A-Z0-9]+(?:\/[A-Z]{3})?(?:\.[a-z]+)?\b/g;
 const SEP=/( · | — | – | \| |: |\. |; |, )/;
 const LETTER=/[A-Za-zʻʼ‘’'А-Яа-я]/;
 function norm(s){return String(s).replace(/\s+/g,' ').trim()}
 const pick=v=>lang==='en'?v[0]:v[1];
 const loc=t=>{const m=/^(\d{1,2})-([a-z]{3})$/.exec(t);return m&&MON[m[2]]?m[1]+' '+MON[m[2]][lang==='en'?0:1]:t};
 function tpl(t){const vals=[];const k=t.replace(TOK,m=>{vals.push(m);return '{'+(vals.length-1)+'}'});return [k,vals]}
 function look(t){
  if(!t)return null;let v=D[t];if(v)return pick(v);
  const [k,vals]=tpl(t);if(!vals.length)return null;v=D[k];if(!v)return null;
  return pick(v).replace(/\{(\d+)\}/g,(m,i)=>loc(vals[+i]==null?'':vals[+i]));
 }
 const PL=' + ';   // «M1 sweep + M5 CHoCH impulsi + Fib OTE» kabi birikmalar: butunicha topilmasa, boʻlaklab tarjima qilinadi
 function lookP(t){const x=look(t);if(x!=null||t.indexOf(PL)<0)return x;const a=t.split(PL),b=a.map(look);return b.some(z=>z!=null)?b.map((z,i)=>z==null?a[i]:z).join(PL):null}
 const miss=new Map();
 function tr(src){
  if(lang==='uz')return null;
  const t=norm(src);if(!t||(!LETTER.test(t.replace(TOK,''))&&!/\d-(?:yan|fev|mar|apr|may|iyn|iyl|avg|sen|okt|noy|dek)\b/.test(t)))return null;
  let r=look(t);
  if(r==null){
   const parts=t.split(SEP);
   if(parts.length>1){let any=false;const out=parts.map((p,i)=>{if(i%2)return p;const x=lookP(p);if(x!=null){any=true;return x}if(p&&LETTER.test(p.replace(TOK,''))&&miss.size<3000)miss.set(tpl(p)[0],p);return p});if(any)r=out.join('')} else r=lookP(t);
  }
  if(r==null){if(miss.size<3000)miss.set(tpl(t)[0],t);return null}
  const lead=/^\s*/.exec(src)[0],tail=/\s*$/.exec(src)[0];return lead+r+tail;
 }
 const SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,CODE:1,PRE:1,NOSCRIPT:1};
 const skip=el=>{for(let e=el;e&&e.nodeType===1;e=e.parentElement){if(SKIP[e.tagName]||e.getAttribute('translate')==='no'||e.isContentEditable)return true}return false};
 const OT=new WeakMap(),OA=new WeakMap(),ATTR=['placeholder','title','aria-label'];
 function doText(n){
  const cur=n.data,rec=OT.get(n),src=rec&&cur===rec.out?rec.src:cur;
  const out=lang==='uz'?src:(tr(src)??src);
  OT.set(n,{src,out});if(cur!==out)n.data=out;
 }
 function doAttr(el,a){
  if(!el.hasAttribute(a))return;let m=OA.get(el);if(!m){m={};OA.set(el,m)}
  const cur=el.getAttribute(a),rec=m[a],src=rec&&cur===rec.out?rec.src:cur;
  const out=lang==='uz'?src:(tr(src)??src);m[a]={src,out};if(cur!==out)el.setAttribute(a,out);
 }
 function walk(root){
  if(root.nodeType===3){if(!skip(root.parentElement))doText(root);return}
  if(root.nodeType!==1||skip(root))return;
  for(const a of ATTR)doAttr(root,a);
  for(const el of root.querySelectorAll('[placeholder],[title],[aria-label]'))if(!skip(el))for(const a of ATTR)doAttr(el,a);
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);for(let n=w.nextNode();n;n=w.nextNode())if(n.data.trim()&&!skip(n.parentElement))doText(n);
 }
 let title0=null;
 function all(){
  document.documentElement.lang=lang;
  if(title0==null)title0=document.title;document.title=lang==='uz'?title0:(tr(title0)??title0);
  if(document.body)walk(document.body);
 }
 const mo=new MutationObserver(ms=>{
  if(lang==='uz')return;
  for(const m of ms){
   if(m.type==='characterData'){if(!skip(m.target.parentElement))doText(m.target)}
   else if(m.type==='attributes'){if(!skip(m.target))doAttr(m.target,m.attributeName)}
   else for(const x of m.addedNodes)walk(x);
  }
 });
 function start(){mo.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR});all()}
 G.I18N={
  get lang(){return lang},
  set(l){if(!LANGS.includes(l)||l===lang)return;lang=l;try{localStorage.setItem(KEY,l)}catch(e){}all();try{dispatchEvent(new CustomEvent('langchange',{detail:l}))}catch(e){}},
  t(s){return lang==='uz'?s:(tr(String(s))??s)},   // DOM dan tashqaridagi matnlar uchun (bildirishnoma, confirm)
  add,miss,norm,tpl,
  orig(n){const r=OT.get(n);return r?r.src:n.data},attrOrig(el,a){const m=OA.get(el);return m&&m[a]?m[a].src:el.getAttribute(a)},
 };
 add(G.I18N_DICT||{});
 if(document.body)start();else addEventListener('DOMContentLoaded',start);
})(window);
