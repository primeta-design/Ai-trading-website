/* v62: «Skalping» sahifasi — shu sahifa beradigan signallar alohida jadvalda (robot — lib/sc.js, ⭐ tarixi — lib/scstar.js).
   ⭐ — yaxlit $100 daraja, kamida 24 soat tegilmagan: signal va xabar faqat shularda. Qolgan $50 darajalar «Hamma daraja» da hisob uchun turadi.
   Holat har 4 soniyada, jadval esa yangi signal yoki natija boʻlganda qayta olinadi (ver). */
(function(){
 'use strict';
 const A=()=>window.APP||{},el=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const T={v:null,list:[],n:30,k:0,busy:false,err:'',seen:null,lk:null,f:'star',sk:null},MIN=6e4,ST=r=>r.age!=null&&r.age>=86400&&r.L%100===0;
 /* 3 yillik tekshiruv (research/scalp3y, OANDA 2024-yanvar … 2026-dekabr, 2.5 pips spreddan keyin): [guruh, savdo, foydada, jami pips] */
 const G3=[['⭐ $100 daraja, 24 soat tegilmagan',262,217,4197],['$50 daraja, 24 soat tegilmagan',277,224,705],['4–24 soat oldin tegilgan',546,427,-1690],['4 soat ichida tegilgan',4957,3654,-18292]];
 const L=v=>(+v).toLocaleString('en-US'),fx=v=>v==null?'—':(+v).toFixed(2),nu=v=>(v>=0?'+':'−')+(Math.abs(v)<10?String(+Math.abs(v).toFixed(1)):L(Math.round(Math.abs(v)))),pf=v=>nu(v)+' pips',cl=v=>v>0?'buy':v<0?'sell':'';
 const side=r=>r.s>0?'BUY':'SELL',cs=r=>r.s>0?'buy':'sell',dur=x=>{const m=Math.max(1,Math.round(x)),h=Math.floor(m/60);return h?`${h} soat${m%60?` ${m%60} daq`:''}`:`${m} daq`};
 const res=r=>r.st==='open'?(r.lkd?'foyda qulflangan':'ochiq'):{sl:'SL ishladi',lk:'foyda qulflandi',tp:'nishon ✓',time:'2 soat tugadi'}[r.res]||'';
 const d1=t=>{const s=A().dt?A().dt(t):'',i=s.lastIndexOf(' ');return[s.slice(0,i),s.slice(i+1)]};
 /* ---- yuqoridagi karta: ochiq ⭐ savdo yoki keyingi ⭐ darajalar ---- */
 function lot(e,sl){const c=A().calcL?A().calcL(e,sl):null;return c&&c.ok?['Lot',c.lot.toFixed(2),`SL da ${A().money(-c.real)}`]:null}
 function lvHTML(q,g){
  const row=(x,up)=>`<li class="${up?'buy':'sell'}${x?'':' off'}"><span>${up?'▲ BUY':'▼ SELL'}</span>${x?`<b class="n" translate="no">${fx(x.L)}</b><small><span>yana ${L(x.d)} pips</span><span>${Math.floor(x.m/60)}${x.o?'+':''} soat tegilmagan</span></small>`:'<small>yaqin atrofda yoʻq</small>'}</li>`;
  return `<div class="lzh"><span class="lzt">⭐ Kuchli darajalar</span><small>tarixda 100 tadan ${g} tasi foydada</small></div><ul class="lzl">${row(q.u,true)}${row(q.d,false)}</ul>`+q.wait.map(x=>`<p class="lzp mute">${A().fL(x.L)} yaqinda tegilgan: qayta tegilmasa, ${A().dtU(x.t)} dan keyin kuchli boʻladi.</p>`).join('');
 }
 function nowHTML(v){
  const o=v.open&&ST(v.open)?v.open:null,p=v.p,S=v.star.all,g=Math.round(S.n>=100?S.w/S.n*100:G3[0][2]/G3[0][1]*100);let h,s,b='',P;
  if(o){
   const nw=Date.now()-o.t<MIN&&!o.lkd;h=nw?`⭐ ${side(o)} — hozir kiring`:`⭐ ${side(o)} savdosi ochiq`;
   s=o.lkd?`Foyda qulflangan: SL ${fx(o.sl)}. Nishon ${fx(o.t3)}.`:nw?'Bozor narxida kiring, SL va nishonni darhol qoʻying.':`Narx ${fx(o.t1)} ga yetsa, SL ni ${fx(o.lk)} ga suring: +5 pips qulflanadi.`;
   b=`<div class="znh"><span class="znt ${cs(o)}">${side(o)} <span translate="no">${L(o.L)}</span></span><b class="znv n ${o.now==null?'':cl(o.now)}">${o.now==null?'':pf(o.now)}</b></div>`;
   P=[['Kirish',fx(o.e)],['Stop-loss',fx(o.sl)],['Qulf narxi',fx(o.t1),`SL → ${fx(o.lk)}`],['Nishon',fx(o.t3)],['Yopilishiga',dur(120-(Date.now()-o.t)/MIN)],lot(o.e,o.e-(o.t1>o.e?10:-10))];
  }else{
   const cd=v.stop==='closed',np=!cd&&!p;h=cd?'Bozor yopiq':np?'Narx kutilmoqda':v.stop?'Hozir yangi signal yoʻq':'Keyingi ⭐ signal kutilmoqda';
   s=cd?'Signallar bozor ochilganda davom etadi.':np?'Server jonli narxni hozircha olmadi.':v.stop==='yangilik'?'Kuchli USD yangiligi vaqti: robot kutadi.':v.stop?v.stop:'Narx kuchli darajani kesib oʻtsa, shu yerda «hozir kiring» chiqadi.';
   if(!cd&&v.lv)b=lvHTML(v.lv,g);
   P=[['Stop-loss','100 pips'],['Qulf narxi','+20 pips','SL → +7.5'],['Nishon','+300 pips'],['Eng koʻp ushlash','2 soat'],p?lot(p,p-10):null];
  }
  const w=A().minWarn&&p&&A().calcL?A().minWarn(A().calcL(p,p-10)):'';
  return `<div class="fh"><p class="mute">XAUUSD · skalping</p><span class="pill pw">sinov</span></div><p class="gr ${o?cs(o):''}" id="scgr">${esc(h)}</p><p class="mute">${esc(s)}</p>${b?`<div class="zn scb">${b}</div>`:''}<dl class="lvls">${P.filter(Boolean).map(([a,x,c])=>`<div><dt>${esc(a)}</dt><dd>${esc(x)}</dd>${c?`<dd class="sub">${esc(c)}</dd>`:''}</div>`).join('')}</dl>${w?`<p class="mw">${esc(w)}</p>`:''}`;
 }
 /* ---- jadval ---- */
 const inF=r=>T.f==='star'?ST(r):r.t>=T.v.w0;
 function row(r){
  const [d,h]=d1(r.t),o=r.st==='open',p=o?(T.v.open&&T.v.open.id===r.id?T.v.open.now:null):r.p;
  return `<tr class="${o?'op':''}"><td><time>${esc(d)}</time><small>${esc(h)}</small>${r.h?'':'<small class="jl">jonli</small>'}</td><td><b class="${cs(r)}">${r.s>0?'▲ BUY':'▼ SELL'}</b><small translate="no">${L(r.L)}${T.f!=='star'&&ST(r)?' ⭐':''}</small></td>`
   +`<td class="n"><b>${fx(r.e)}</b><small class="m">SL ${fx(r.sl)}</small><small class="m">TP ${fx(r.t3)}</small></td><td class="n w">${fx(r.sl)}</td><td class="n w">${fx(r.t1)}<small>SL → ${fx(r.lk)}</small></td><td class="n w">${fx(r.t3)}</td><td class="n w">${o?'—':`${fx(r.exit)}<small>${dur((r.xt-r.t)/MIN)}</small>`}</td>`
   +`<td class="r"><b class="n ${p==null?'':cl(p)}">${p==null?'—':pf(p)}</b><small>${esc(res(r))}</small></td></tr>`;
 }
 function tabHTML(){
  const st=T.f==='star',R=T.list.filter(inF),V=R.slice(0,T.n),k=st?T.v.star.all:T.v.sum.all,mo=r=>{const x=new Date(r.t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')},M={};let b='',m='';
  for(const r of R)if(r.st==='closed'){const q=M[mo(r)]||(M[mo(r)]={n:0,p:0});q.n++;q.p+=r.p}
  for(const r of V){if(st&&mo(r)!==m){m=mo(r);const q=M[m];b+=`<tr class="dv"><td colspan="8"><span translate="no">${m}</span>${q?` · <span>${q.n} savdo</span> · <b class="${cl(q.p)}">${pf(q.p)}</b>`:''}</td></tr>`}b+=row(r)}
  const cnt=n=>` <span class="cnt">${L(n)}</span>`;
  return `<div class="fh"><h3>Signallar jadvali</h3>${k.n?`<span class="mute"><span>${Math.round(k.w/k.n*100)}% foydada</span> · <b class="${cl(k.p)}">${pf(k.p)}</b></span>`:''}</div>`
   +`<div class="seg" role="group" aria-label="Qaysi signallar"><button type="button" data-scf="star" aria-pressed="${st}">⭐ Kuchlilar${cnt(T.list.filter(ST).length)}</button><button type="button" data-scf="all" aria-pressed="${!st}">Hamma daraja${cnt(T.list.filter(r=>r.t>=T.v.w0).length)}</button></div>`
   +(st?`<p class="mute">2024-yildan beri hamma ⭐ signal, haqiqiy OANDA narxlarida. «jonli» — robot shu sahifada bergan signal.</p>`:`<p class="warn">Bularga kirmang: oxirgi 4 hafta, hisob uchun. 2024-yildan beri bunday 6,059 savdoning 74% i foydada yopilgan, lekin jami −15,747 pips.</p>`)
   +(V.length?`<div class="scw"><table class="sct"><thead><tr><th scope="col">Vaqt</th><th scope="col">Signal</th><th scope="col">Kirish</th><th scope="col" class="w">SL</th><th scope="col" class="w">Qulf narxi</th><th scope="col" class="w">Nishon</th><th scope="col" class="w">Chiqish</th><th scope="col" class="r">Natija</th></tr></thead><tbody>${b}</tbody></table></div>${R.length>V.length?`<button type="button" class="q sm" data-scmore="1">Yana koʻrsatish</button>`:''}`
    :`<p class="mute">Tarix hisoblanmoqda — bir necha daqiqa kuting.</p>`);
 }
 /* ---- xulosa: yillar boʻyicha va 3 yillik tekshiruv ---- */
 function sumHTML(v){
  const S=v.star,r=(l,x)=>`<tr><th scope="row">${esc(l)}</th><td>${L(x.n)}</td><td>${x.n?Math.round(x.w/x.n*100)+'%':'—'}</td><td class="${x.n?cl(x.p):''}">${x.n?nu(x.p):'—'}</td><td class="${x.n?cl(x.p):''}">${x.n?nu(x.p/x.n):'—'}</td></tr>`;
  const tb=(c,rows)=>`<table class="st tpt scs"><caption>${esc(c)}</caption><thead><tr><th scope="col"><span class="sr">Guruh</span></th><th scope="col">Soni</th><th scope="col">Yutuq</th><th scope="col">Jami<small>pips</small></th><th scope="col">Oʻrtacha<small>pips</small></th></tr></thead><tbody>${rows}</tbody></table>`;
  let c=0;const pt=T.list.filter(x=>x.st==='closed'&&ST(x)).reverse().map(x=>[x.xt,+(c+=x.p).toFixed(1)]);
  return `<h3>Natija</h3>${tb('⭐ Kuchli signallar',Object.keys(S.yr).sort().map(y=>r(y,S.yr[y])).join('')+r('Shundan jonli',S.live))}${pt.length>4&&A().curveSVG?A().curveSVG(pt,'p',el('scsum').clientWidth<600?360:640):''}`
   +tb('3 yillik tekshiruv: bir xil qoida, har xil darajalar',G3.map(([l,n,w,p])=>r(l,{n,w,p})).join(''))+`<p class="mute">Yutuq foizi hamma qatorda 74–83%, lekin faqat ⭐ darajalar foyda bergan. Hal qiluvchi ustun — «Oʻrtacha».</p><p class="mute">Kirish — daraja kesilgandan 8 soniya keyin. 30–60 soniya kechiksangiz, ⭐ da oʻrtacha foyda ≈ +9 pips.</p>`;
 }
 function put(id,h){const e=el(id);if(e&&e._h!==h){e._h=h;e.innerHTML=h}}
 function render(){
  if(!A().S||A().S.tab!=='skalp')return;
  if(!A().SRV){put('scnow','<p class="mute">Bu sahifa serverda (Railway) ishlaydi.</p>');for(const i of['sctab','scsum','scinfo'])el(i).hidden=true;return}
  const v=T.v,ok=!!v&&!!v.star;el('sctab').hidden=el('scsum').hidden=!ok;if(!ok){put('scnow',`<p class="mute">${esc(T.err||'Yuklanmoqda…')}</p>`);return}
  put('scnow',nowHTML(v));put('sctab',tabHTML());put('scsum',sumHTML(v));const c=el('sctg');if(c&&T.sk!=null&&!c._b)c.checked=T.sk;
 }
 /* yangi ⭐ signal, qulf va natija — sahifa ochiq yoki xabar yoqilgan boʻlsa */
 function alerts(was,o){
  const m=t=>A().alertMe('⚡ Skalping (sinov): '+t),id=o?o.id:0;
  if(was&&ST(was)&&was.id!==id){const z=T.list.find(x=>x.id===was.id);if(z&&z.st==='closed')m(`${side(z)} ${L(z.L)} yopildi — ${pf(z.p)}, ${res(z)}.`)}
  if(!o||!ST(o))return;
  if(T.seen!=null&&id>T.seen&&Date.now()-o.t<9e4)m(`${side(o)} ${L(o.L)} — hozir kiring: ${fx(o.e)}. SL ${fx(o.sl)}, nishon ${fx(o.t3)}.`);
  else if(o.lkd&&T.lk===id+'|0')m(`+20 pips ✓ SL ni ${fx(o.lk)} ga suring: +5 pips qulflanadi.`);
 }
 async function load(full){
  if(T.busy||!A().SRV||!A().AU||!A().AU.tok)return;T.busy=true;
  try{
   const was=T.v&&T.v.open,on=()=>A().S.tab==='skalp'||T.sk;let r=await A().auCall('scalp',{full:!!full});if(!r.ok)throw r;
   if(!full&&T.v&&r.ver!==T.v.ver){r=await A().auCall('scalp',{full:true});if(!r.ok)throw r}
   const o=r.open;T.sk=r.sk;if(r.list)T.list=r.list;if(on())alerts(was,o);
   T.seen=Math.max(T.seen||0,o?o.id:0);T.lk=o?o.id+'|'+(o.lkd?1:0):null;T.v=r;T.err='';
  }catch(e){T.err=A().auErr?A().auErr(e):'Xato'}finally{T.busy=false}
  render();
 }
 function tick(){if(!A().S)return;if(A().S.tab==='skalp'&&!document.hidden)load(!T.v);else if(T.sk!==false&&++T.k%4===0)load(false)}   // xabar yoqilgan boʻlsa boshqa sahifada ham kuzatadi (≈16 s)
 window.scOpen=function(){render();load(true)};
 document.addEventListener('click',e=>{const f=e.target.closest('[data-scf]'),m=e.target.closest('[data-scmore]');if(f){T.f=f.dataset.scf;T.n=30;render()}else if(m){T.n+=50;render()}});
 const cb=el('sctg');if(cb)cb.addEventListener('change',async()=>{cb._b=1;T.sk=cb.checked;try{const r=await A().auCall('prefs',{sk:cb.checked});if(!r.ok)throw r}catch(e){cb.checked=T.sk=!cb.checked}finally{cb._b=0}});
 setInterval(tick,4000);
 if(A().S&&A().S.tab==='skalp')window.scOpen();
})();
