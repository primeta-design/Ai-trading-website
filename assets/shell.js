/* Chap menyu, sahifa nomi va til tugmalari. app.js showTab() har safar shellTab(t) ni chaqiradi. */
(function(){
 const $=id=>document.getElementById(id),D=$('drawer'),S=$('scrim'),M=$('menu');if(!D||!M)return;
 const TT={bugun:'Bugun',asosiy:'Day trade',prognoz:'Prognoz',skalping:'Skalping',signal:'Signallar',grafik:'Grafik',signallar:'Signallar tahlili',strategiya:'Strategiyalar',jurnal:'Jurnal',sozlama:'Sozlamalar',ai:'Pullik AI'};
 let back=null,timer=0;
 const isOpen=()=>D.classList.contains('on');
 function open(){clearTimeout(timer);back=document.activeElement;D.hidden=false;S.hidden=false;D.getBoundingClientRect();D.classList.add('on');S.classList.add('on');document.documentElement.classList.add('dopen');M.setAttribute('aria-expanded','true');(D.querySelector('a[aria-current=page]')||D.querySelector('a')).focus({preventScroll:true})}
 function close(focus){D.classList.remove('on');S.classList.remove('on');document.documentElement.classList.remove('dopen');M.setAttribute('aria-expanded','false');timer=setTimeout(()=>{D.hidden=true;S.hidden=true},230);if(focus!==false&&back&&back.focus)back.focus({preventScroll:true})}
 M.addEventListener('click',()=>isOpen()?close():open());
 $('dclose').addEventListener('click',()=>close());S.addEventListener('click',()=>close());
 D.addEventListener('click',e=>{if(e.target.closest('a'))close(false)});
 D.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const f=[...D.querySelectorAll('a,button')].filter(x=>!x.hidden&&x.offsetParent),a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen())close()});
 window.shellTab=t=>{for(const a of D.querySelectorAll('a[data-nav]')){if(a.dataset.nav===t)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}const p=$('pgt');if(p)p.textContent=TT[t]||''};
 { const v=document.querySelector('section[id^="v-"]:not([hidden])');if(v)shellTab(v.id.slice(2)); }   // app.js birinchi showTab() ni shell.js yuklanmasdan oldin chaqiradi — sahifa nomi shu yerda toʻgʻrilanadi
 const LS2=[$('zlang')].filter(Boolean);   // til faqat Sozlamalar → Til da
 function langUi(){const l=window.I18N?I18N.lang:'uz';for(const L of LS2)for(const b of L.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.lang===l));const c=$('tgcmds');if(c)c.textContent=l==='uz'?'/holat, /zona, /skalp, /signallar, /stat, /prognoz, /til en':'/status, /zone, /scalp, /signals, /stat, /forecast, /lang uz'}
 for(const L of LS2)L.addEventListener('click',e=>{const b=e.target.closest('button[data-lang]');if(!b||!window.I18N)return;I18N.set(b.dataset.lang);langUi()});
 addEventListener('langchange',langUi);
 langUi();
})();
