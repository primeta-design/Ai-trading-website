/* v61: «Skalping» sahifasi — shu sahifa beradigan signallar alohida jadvalda (76% qoidasi, sinov rejimi; robot — lib/sc.js).
   Holat har 4 soniyada, jadval esa yangi signal yoki natija boʻlganda qayta olinadi (ver). */
(function(){
 'use strict';
 const A=()=>window.APP||{},el=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const T={v:null,list:[],n:30,k:0,busy:false,err:'',seen:null,lk:null,f:'all',sk:null},MIN=6e4;
 const L=v=>(+v).toLocaleString('en-US'),fx=v=>v==null?'—':(+v).toFixed(2),pf=v=>(v>=0?'+':'−')+(Math.abs(v)<10?String(+Math.abs(v).toFixed(1)):Math.round(Math.abs(v)))+' pips',cl=v=>v>0?'buy':v<0?'sell':'';
 const side=r=>r.s>0?'BUY':'SELL',cs=r=>r.s>0?'buy':'sell',dur=x=>{const m=Math.max(1,Math.round(x)),h=Math.floor(m/60);return h?`${h} soat${m%60?` ${m%60} daq`:''}`:`${m} daq`};
 const res=r=>r.st==='open'?(r.lkd?'foyda qulflangan':'ochiq'):{sl:'SL ishladi',lk:'foyda qulflandi',tp:'nishon ✓',time:'2 soat tugadi'}[r.res]||'';
 const d1=t=>{const s=A().dt?A().dt(t):'',i=s.lastIndexOf(' ');return[s.slice(0,i),s.slice(i+1)]};
 /* ---- yuqoridagi karta: ochiq savdo yoki keyingi darajalar ---- */
 function lot(e,sl){const c=A().calcL?A().calcL(e,sl):null;return c&&c.ok?['Lot',c.lot.toFixed(2),`SL da ${A().money(-c.real)}`]:null}
 const ago=(m,o)=>m<60?`${Math.max(1,m)} daq oldin tegilgan`:`${Math.floor(m/60)}${o?'+':''} soat tegilmagan`;
 function nowHTML(v){
  const o=v.open,p=v.p;let h,s,b='',P;
  if(o){
   const nw=Date.now()-o.t<MIN&&!o.lkd;h=nw?`${side(o)} — hozir kiring`:`${side(o)} savdosi ochiq`;
   s=o.lkd?`Foyda qulflangan: SL ${fx(o.sl)}. Nishon ${fx(o.t3)}.`:nw?'Bozor narxida kiring, SL va nishonni darhol qoʻying.':`Narx ${fx(o.t1)} ga yetsa, SL ni ${fx(o.lk)} ga suring: +5 pips qulflanadi.`;
   b=`<div class="znh"><span class="znt ${cs(o)}">${side(o)} <span translate="no">${L(o.L)}</span></span><b class="znv n ${o.now==null?'':cl(o.now)}">${o.now==null?'':pf(o.now)}</b></div>`;
   P=[['Kirish',fx(o.e)],['Stop-loss',fx(o.sl)],['Qulf narxi',fx(o.t1),`SL → ${fx(o.lk)}`],['Nishon',fx(o.t3)],['Yopilishiga',dur(120-(Date.now()-o.t)/MIN)],lot(o.e,o.e-(o.t1>o.e?10:-10))];
  }else{
   const cd=v.stop==='closed',np=!cd&&!p;h=cd?'Bozor yopiq':np?'Narx kutilmoqda':v.stop?'Hozir yangi signal yoʻq':'Keyingi signal kutilmoqda';
   s=cd?'Signallar bozor ochilganda davom etadi.':np?'Server jonli narxni hozircha olmadi.':v.stop==='yangilik'?'Kuchli USD yangiligi vaqti: robot kutadi.':v.stop?v.stop:'Narx shu darajalardan birini kesib oʻtsa, signal jadvalga tushadi.';
   if(!cd&&v.lv)b=`<ul class="lzl">${v.lv.map(x=>x?`<li class="${x.s>0?'buy':'sell'}"><span>${x.s>0?'▲ BUY':'▼ SELL'}</span><b class="n" translate="no">${fx(x.L)}</b><small><span>yana ${x.d} pips</span>${x.m==null?'':`<span>${ago(x.m,x.o)}</span>`}</small></li>`:'').join('')}</ul>`;
   P=[['Stop-loss','100 pips'],['Qulf narxi','+20 pips','SL → +7.5 pips'],['Nishon','+300 pips'],['Eng koʻp ushlash','2 soat'],p?lot(p,p-10):null];
  }
  const w=A().minWarn&&p&&A().calcL?A().minWarn(A().calcL(p,p-10)):'';
  return `<div class="fh"><p class="mute">XAUUSD · skalping</p><span class="pill pw">sinov</span></div><p class="gr ${o?cs(o):''}" id="scgr">${esc(h)}</p><p class="mute">${esc(s)}</p>${b?`<div class="zn scb">${b}</div>`:''}<dl class="lvls">${P.filter(Boolean).map(([a,x,c])=>`<div><dt>${esc(a)}</dt><dd>${esc(x)}</dd>${c?`<dd class="sub">${esc(c)}</dd>`:''}</div>`).join('')}</dl>${w?`<p class="mw">${esc(w)}</p>`:''}`;
 }
 /* ---- jadval ---- */
 const FL={all:()=>true,win:r=>r.st==='closed'&&r.p>0,los:r=>r.st==='closed'&&r.p<=0};
 function row(r){
  const [d,h]=d1(r.t),o=r.st==='open',p=o?(T.v&&T.v.open&&T.v.open.id===r.id?T.v.open.now:null):r.p;
  return `<tr class="${o?'op':''}"><td><time>${esc(d)}</time><small>${esc(h)}</small></td><td><b class="${cs(r)}">${r.s>0?'▲ BUY':'▼ SELL'}</b><small translate="no">${L(r.L)}</small></td>`
   +`<td class="n"><b>${fx(r.e)}</b><small class="m">SL ${fx(r.sl)}</small><small class="m">TP ${fx(r.t3)}</small></td><td class="n w">${fx(r.sl)}</td><td class="n w">${fx(r.t1)}<small>SL → ${fx(r.lk)}</small></td><td class="n w">${fx(r.t3)}</td><td class="n w">${o?'—':`${fx(r.exit)}<small>${dur((r.xt-r.t)/MIN)}</small>`}</td>`
   +`<td class="r"><b class="n ${p==null?'':cl(p)}">${p==null?'—':pf(p)}</b><small>${esc(res(r))}</small></td></tr>`;
 }
 function tabHTML(){
  const R=T.list.filter(FL[T.f]),V=R.slice(0,T.n);let dv=false,b='';
  for(const r of V){if(r.h&&!dv){dv=true;b+=`<tr class="dv"><td colspan="8">Pastdagilar — robot yoqilishidan oldingi 4 hafta: haqiqiy narxlarda shu qoida bilan qayta hisoblangan</td></tr>`}b+=row(r)}
  const k=T.v.sum.all;
  return `<div class="fh"><h3>Signallar jadvali</h3>${k.n?`<span class="mute"><span>${k.n} savdo</span> · <b class="${cl(k.p)}">${pf(k.p)}</b></span>`:''}</div>`
   +`<div class="seg" role="group" aria-label="Natija boʻyicha">${[['all','Hammasi'],['win','Foydada'],['los','Zararda']].map(([a,l])=>`<button type="button" data-scf="${a}" aria-pressed="${T.f===a}">${l} <span class="cnt">${T.list.filter(FL[a]).length}</span></button>`).join('')}</div>`
   +(V.length?`<div class="scw"><table class="sct"><thead><tr><th scope="col">Vaqt</th><th scope="col">Signal</th><th scope="col">Kirish</th><th scope="col" class="w">SL</th><th scope="col" class="w">Qulf narxi</th><th scope="col" class="w">Nishon</th><th scope="col" class="w">Chiqish</th><th scope="col" class="r">Natija</th></tr></thead><tbody>${b}</tbody></table></div>${R.length>V.length?`<button type="button" class="q sm" data-scmore="1">Yana koʻrsatish</button>`:''}`
    :`<p class="mute">${T.v.hist==='run'?'Oxirgi 4 hafta hisoblanmoqda — 1–2 daqiqa kuting.':T.f==='all'?'Hali signal yoʻq. Birinchi signal shu yerga oʻzi tushadi.':'Bunday savdo hali yoʻq.'}</p>`);
 }
 /* ---- xulosa: davrlar va daraja yoshi boʻyicha ---- */
 function sumHTML(v){
  const S=v.sum,G=v.age,r=(l,x)=>`<tr><th scope="row">${esc(l)}</th><td>${x.n}</td><td>${x.n?Math.round(x.w/x.n*100)+'%':'—'}</td><td class="${x.n?cl(x.p):''}">${x.n?nu(x.p):'—'}</td><td class="${x.n?cl(x.p):''}">${x.n?nu(x.p/x.n):'—'}</td></tr>`,nu=v=>pf(v).replace(' pips','');
  const tb=(c,rows)=>`<table class="st tpt scs"><caption>${esc(c)}</caption><thead><tr><th scope="col"><span class="sr">Guruh</span></th><th scope="col">Soni</th><th scope="col">Yutuq</th><th scope="col">Jami<small>pips</small></th><th scope="col">Oʻrtacha<small>pips</small></th></tr></thead><tbody>${rows}</tbody></table>`;
  let c=0;const pt=T.list.filter(x=>x.st==='closed').reverse().map(x=>[x.xt,+(c+=x.p).toFixed(1)]);
  return `<h3>Natija</h3>${tb('Davr boʻyicha',r('Oxirgi 24 soat',S.day)+r('Jonli, boshidan',S.live)+r('Oldingi 4 hafta (qayta hisob)',S.hist)+r('Hammasi',S.all))}${pt.length>4&&A().curveSVG?A().curveSVG(pt,'p',el('scsum').clientWidth<600?360:640):''}${tb('Daraja oldin necha vaqt tegilmagan edi',r('1 soatdan kam',G.a1)+r('1–4 soat',G.a4)+r('4–24 soat',G.a24)+r('24 soatdan koʻp',G.ab))}<p class="mute">«Yutuq» yuqori boʻlsa ham «Jami» manfiy boʻlishi mumkin: bitta SL −103 pips, qulflangan savdo esa +5 pips. Hal qiluvchi ustun — «Oʻrtacha».</p>`;
 }
 function put(id,h){const e=el(id);if(e&&e._h!==h){e._h=h;e.innerHTML=h}}
 function render(){
  if(!A().S||A().S.tab!=='skalp')return;
  if(!A().SRV){put('scnow','<p class="mute">Bu sahifa serverda (Railway) ishlaydi.</p>');for(const i of['sctab','scsum','scinfo'])el(i).hidden=true;return}
  const v=T.v,ok=!!v;el('sctab').hidden=el('scsum').hidden=!ok;if(!ok){put('scnow',`<p class="mute">${esc(T.err||'Yuklanmoqda…')}</p>`);return}
  put('scnow',nowHTML(v));put('sctab',tabHTML());put('scsum',sumHTML(v));const c=el('sctg');if(c&&T.sk!=null&&!c._b)c.checked=T.sk;
 }
 /* yangi signal, qulf va natija — sahifa ochiq yoki xabar yoqilgan boʻlsa */
 function alerts(was,o){
  const m=t=>A().alertMe('⚡ Skalping (sinov): '+t),id=o?o.id:0;
  if(was&&was.id!==id){const z=T.list.find(x=>x.id===was.id);if(z&&z.st==='closed')m(`${side(z)} ${L(z.L)} yopildi — ${pf(z.p)}, ${res(z)}.`)}
  if(!o)return;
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
