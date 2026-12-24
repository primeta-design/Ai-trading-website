/* v67: ROBOT SIGNALLARI jadvali — «Day trade» va «Skalping» sahifalarida. Faqat robot haqiqatan bergan signallar: 2024-yildan qayta hisoblangan tarix sahifada koʻrsatilmaydi.
   Tartib: 1) yangi setap — ochiq signal yoki narx kutayotgan eng yaqin BUY va SELL darajasi; 2) berilgan signallar, yangisi tepada; 3) oʻchirilgan eski qoida signallari.
   Day trade sahifasidagi qolgan kartalar — app.js (renderLive), Skalping sahifasidagi chap karta shu yerda. Maʼlumot: RPC `day` (lib/day.js) va `scalp` (lib/sc.js), har 4 soniyada; roʻyxat ver oʻzgarganda qayta olinadi. */
(function(){
 'use strict';
 const A=()=>window.APP||{},el=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const MIN=6e4,L=v=>(+v).toLocaleString('en-US'),fx=v=>v==null?'—':(+v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),nu=v=>(v>=0?'+':'−')+(Math.abs(v)<10?String(+Math.abs(v).toFixed(1)):L(Math.round(Math.abs(v)))),pf=v=>nu(v)+' pips',cl=v=>v>0?'buy':v<0?'sell':'';
 const side=s=>s>0?'BUY':'SELL',cs=s=>s>0?'buy':'sell',pp=(a,b)=>Math.round(Math.abs(a-b)*10),dur=x=>{const m=Math.max(1,Math.round(x)),h=Math.floor(m/60);return h?`${h} soat${m%60?` ${m%60} daq`:''}`:`${m} daq`};
 const RES={sl:'SL ishladi',be:'kirish narxida yopildi',lk:'foyda qulflandi',tp1:'TP1 ✓',tp:'nishon ✓',time:'vaqt tugadi'},hm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')},d1=t=>{const s=A().dt?A().dt(t):'',i=s.lastIndexOf(' ');return[s.slice(0,i),s.slice(i+1)]};
 const CF={day:{tab:'asosiy',rpc:'day',tb:'dttab'},sc:{tab:'skalp',rpc:'scalp',tb:'sctab'}};
 for(const k in CF)Object.assign(CF[k],{k,v:null,list:[],n:8,busy:false,err:'',seen:null,lk:null,bg:0,sk:null});
 const isNew=r=>r.st==='open'&&!r.lkd&&Date.now()-r.t<5*MIN,sum=a=>{let n=0,w=0,p=0;for(const r of a)if(r.st==='closed'&&r.p!=null){n++;if(r.p>0)w++;p+=r.p}return{n,w,p}};

 /* ---- hozirgi holat: [sarlavha, gaplar, rang] ---- */
 function head(C,v){
  const key=v.key||{},st=key.stop||{k:'data'},o=v.open,q=key.lv,u=t=>t?A().dtU(t):'';
  if(o){const nw=Date.now()-o.t<MIN&&!o.lkd,sl=o.slNow!=null?o.slNow:o.sl,g=C.k==='sc'?5:10;
   return[nw?`⭐ ${side(o.s)} — hozir kiring`:`⭐ ${side(o.s)} savdosi ochiq`,o.lkd?`Foyda qulflangan: SL ${fx(sl)}. Nishon ${fx(o.t3)}.`:nw?'Bozor narxida kiring, SL va nishonni darhol qoʻying.':o.lk!=null?`Narx ${fx(o.t1)} ga yetsa, SL ni ${fx(o.lk)} ga suring: +${g} pips qulflanadi.`:`SL ni surmang. Nishon ${fx(o.t3)}.`,cs(o.s)]}
  if(st.k==='closed')return['Bozor yopiq',st.until?`Signallar ${u(st.until)} dan keyin.`:'Signallar bozor ochilganda davom etadi.'];
  if(st.k==='sun')return['Hozir yangi signal yoʻq',['Yakshanba kechasi bozor sust.',`Signallar ${u(st.until)} dan keyin.`]];
  if(st.k==='brk')return['Hozir yangi signal yoʻq',['Kunlik tanaffus vaqti.',`Signallar ${u(st.until)} dan keyin.`]];
  if(st.k==='off')return['Hozir yangi signal yoʻq',[/^Juma/.test(st.t||'')?'Juma kechqurun yangi signal berilmaydi.':'Bayram oldidan yangi signal berilmaydi.',st.until?`Signallar ${u(st.until)} dan keyin.`:'']];
  if(st.k==='news')return['Yangilik vaqti — hozir kirmang',[`${st.cur} yangiligi ${hm(st.t)} da.`,`Signallar ${hm(st.until)} dan keyin.`]];
  if(st.k==='data'||key.p==null)return['Narx kutilmoqda','Server jonli narxni hozircha olmadi.'];
  const n=q&&[q.u[0]&&{...q.u[0],s:1},q.d[0]&&{...q.d[0],s:-1}].filter(Boolean).sort((a,b)=>a.d-b.d)[0];
  if(!n)return['Hozir kuchli daraja yoʻq','Yaqin darajalarga oxirgi 24 soatda tegilgan. Kuting.'];
  if(n.d<=100)return[`${side(n.s)} · ${L(n.L)} yaqin — tayyor turing`,[`Yana ${n.d} pips.`,'Narx kesib oʻtsa, shu yerda «hozir kiring» chiqadi.']];
  return['Keyingi signal kutilmoqda',[`Eng yaqini: ${side(n.s)} ${L(n.L)} — yana ${L(n.d)} pips.`,'Kesib oʻtsa, «hozir kiring» chiqadi.']];
 }
 const say=s=>[].concat(s).filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join(' ');

 /* ---- jadval ---- */
 const cells=(e,sl,t1,lk,t3,od)=>`<td class="n"><b>${fx(e)}</b>${od?`<small>${od}</small>`:''}<small class="m">SL ${fx(sl)}</small><small class="m">TP ${fx(t3)}</small></td><td class="n w">${fx(sl)}<small>${pp(e,sl)} pips</small></td><td class="n w">${lk==null?'—':`${fx(t1)}<small>SL → ${fx(lk)}</small>`}</td><td class="n w">${fx(t3)}<small>${pp(t3,e)} pips</small></td>`;
 /* narx kutayotgan daraja: signal chiqsa, order shu narxlarda boʻladi */
 function waitRow(C,x,s){
  const sc=C.k==='sc',e=x.px,sl=sc?e-s*10:x.sl,t3=sc?e+s*30:x.tp,t1=sc?e+s*2:x.t1,lk=sc?e+s*.75:x.lk,nr=x.d<=100;if(sl==null||t3==null)return'';
  return `<tr class="nx${nr?' nr':''}"><td><small>${nr?'yaqin':'kutilmoqda'}</small></td><td><b class="${cs(s)}">${s>0?'▲ BUY':'▼ SELL'}</b><small translate="no">${L(x.L)}</small></td>${cells(e,sl,t1,lk,t3,s>0?'Buy Stop':'Sell Stop')}<td class="n w">—</td><td class="r"><b class="n">yana ${L(x.d)} pips</b><small>hali yetmadi</small></td></tr>`;
 }
 function row(C,r){
  const [d,h]=d1(r.t),o=r.st==='open',V=C.v,p=o?(V.open&&V.open.id===r.id?V.open.now:null):r.p,nw=isNew(r);
  return `<tr class="${o?'op':r.o?'old':''}"><td><time>${esc(d)}</time><small>${esc(h)}</small>${nw?'<small class="jl">yangi</small>':''}</td><td><b class="${cs(r.s)}">${r.s>0?'▲ BUY':'▼ SELL'}</b>${r.L==null?'':`<small translate="no">${L(r.L)}</small>`}</td>${cells(r.e,r.sl,r.t1,r.lk,r.t3)}<td class="n w">${o?'—':`${fx(r.exit)}<small>${dur(Math.floor((r.xt-r.t)/MIN))}</small>`}</td>`
   +`<td class="r"><b class="n ${p==null?'':cl(p)}">${p==null?'—':pf(p)}</b><small>${o?(r.lkd?'foyda qulflangan':nw?'hozir kiring':'ochiq'):r.res==='lk'&&r.p<=0?'narx sakradi':RES[r.res]||''}</small></td></tr>`;
 }
 function tabHTML(C){
  const v=C.v,key=v.key||{},q=key.lv,st=(key.stop||{k:'data'}).k,off=/^(closed|off|sun|brk|news|data)$/.test(st),O=C.list.find(r=>r.st==='open'),N=C.list.filter(r=>!r.o&&r!==O),X=C.list.filter(r=>r.o),[h,s]=head(C,v);
  const gh=(t,x)=>`<tr class="gh"><td colspan="8"><b>${t}</b>${x?` <span class="mute">${x}</span>`:''}</td></tr>`,tx=t=>`<tr class="tx"><td colspan="8">${t}</td></tr>`,tot=k=>k.n?`<span>${k.n} savdodan ${k.w} tasi foydada</span> · <b class="${cl(k.p)}">${pf(k.p)}</b>`:'';
  let b='';
  if(O)b+=gh(isNew(O)?'Yangi signal':'Ochiq signal')+row(C,O);
  else{
   const W=q?[[q.u[0],1],[q.d[0],-1]].filter(x=>x[0]).sort((a,c)=>a[0].d-c[0].d).map(([x,z])=>waitRow(C,x,z)).join(''):'';
   b+=gh('Keyingi setap')+(off||!W?tx(`<b>${esc(h)}</b> <span class="mute">${say(s)}</span>`):'')+W;
  }
  b+=gh('Robot bergan signallar',tot(sum(N)))+(N.length?N.slice(0,C.n+22).map(r=>row(C,r)).join(''):tx(O?'<span class="mute">Yangi qoida boʻyicha yopilgan signal hali yoʻq.</span>':`<span class="mute"><span>Yangi qoida ${v.start?A().dtU(v.start):''} da yoqilgan, hali signal bermadi.</span> <span>Birinchi signal shu yerda chiqadi.</span></span>`));
  if(X.length){const k=sum(X);b+=gh('Eski qoida signallari',`<span>${k.p<0?'zarar bergani uchun oʻchirilgan':'oʻchirilgan'}</span> · ${tot(k)}`)+X.slice(0,C.n).map(r=>row(C,r)).join('')}
  return `<div class="fh"><h3>Robot signallari</h3><span class="pill ${off?'pw':'on'}">${off?'pauza':'robot kuzatmoqda'}</span></div><p class="mute kn">${C.k==='sc'&&!C.sk?'Yangi signal chiqsa, shu jadvalning eng tepasida koʻrinadi.':'Yangi signal chiqsa, shu jadvalning eng tepasida koʻrinadi va Telegramga keladi.'}</p>`
   +`<div class="scw"><table class="sct"><thead><tr><th scope="col">Vaqt</th><th scope="col">Signal</th><th scope="col">Kirish</th><th scope="col" class="w">SL</th><th scope="col" class="w">Qulf narxi</th><th scope="col" class="w">Nishon</th><th scope="col" class="w">Chiqish</th><th scope="col" class="r">Natija</th></tr></thead><tbody>${b}</tbody></table></div>${X.length>C.n?`<button type="button" class="q sm" data-sgmo="${C.k}">Yana koʻrsatish</button>`:''}`;
 }

 /* ---- Skalping: chap karta (ochiq savdo yoki eng yaqin kuchli darajalar) ---- */
 const lot=(e,sl)=>{const c=A().calcL?A().calcL(e,sl):null;return c&&c.ok?['Lot',c.lot.toFixed(2),`SL da ${A().money(-c.real)}`]:null},ageT=x=>{const h=Math.floor(x.m/60);return h>=48?`${Math.floor(h/24)}${x.o?'+':''} kun`:`${h}${x.o?'+':''} soat`};
 function lvHTML(q){
  const line=(x,up)=>`<li class="${up?'buy':'sell'}${x?'':' off'}"><span>${up?'▲ BUY':'▼ SELL'}</span>${x?`<b class="n" translate="no">${fx(x.L)}</b><small><span>yana ${L(x.d)} pips</span><span>${ageT(x)} tegilmagan</span></small>`:'<small>yaqin atrofda yoʻq</small>'}</li>`;
  return `<div class="lzh"><span class="lzt">⭐ Kuchli darajalar</span><small>tarixda 100 tadan 82 tasi foydada</small></div><ul class="lzl">${line(q.u[0],true)}${line(q.d[0],false)}</ul>`+q.wait.map(x=>`<p class="lzp mute">${L(x.L)} yaqinda tegilgan: qayta tegilmasa, ${A().dtU(x.t)} dan keyin kuchli boʻladi.</p>`).join('');
 }
 function nowHTML(C,v){
  const key=v.key||{},o=v.open,p=key.live?key.p:null,[h,s,c]=head(C,v);let b='',P;
  if(o){
   b=`<div class="znh"><span class="znt ${cs(o.s)}">${side(o.s)} <span translate="no">${L(o.L)}</span></span><b class="znv n ${o.now==null?'':cl(o.now)}">${o.now==null?'':pf(o.now)}</b></div>`;
   P=[['Kirish',fx(o.e)],['Stop-loss',fx(o.slNow!=null?o.slNow:o.sl)],['Qulf narxi',fx(o.t1),`SL → ${fx(o.lk)}`],['Nishon',fx(o.t3)],['Yopilishiga',dur((o.end-Date.now())/MIN)],lot(o.e,o.sl)];
  }else{
   if(key.lv)b=lvHTML(key.lv);
   P=[['Stop-loss','100 pips'],['Qulf narxi','+20 pips','SL → +7.5'],['Nishon','+300 pips'],['Eng koʻp ushlash','2 soat'],p?lot(p,p-10):null];
  }
  const w=A().minWarn&&p&&A().calcL?A().minWarn(A().calcL(p,p-10)):'';
  return `<div class="fh"><p class="mute">XAUUSD · skalping</p><span class="pill pw">sinov</span></div><p class="gr ${c||''}">${esc(h)}</p><p class="mute">${say(s)}</p>${b?`<div class="zn scb">${b}</div>`:''}<dl class="lvls">${P.filter(Boolean).map(([a,x,z])=>`<div><dt>${esc(a)}</dt><dd>${esc(x)}</dd>${z?`<dd class="sub">${esc(z)}</dd>`:''}</div>`).join('')}</dl>${w?`<p class="warn mw">${esc(w)}</p>`:''}`;
 }

 function put(id,h){const e=el(id);if(e&&e._h!==h){e._h=h;e.innerHTML=h}}
 function render(C){
  if(!A().S||A().S.tab!==C.tab)return;const sc=C.k==='sc',v=C.v;
  if(!A().SRV){if(sc){put('scnow','<p class="mute">Bu sahifa serverda (Railway) ishlaydi.</p>');for(const i of['sctab','scinfo'])el(i).hidden=true}return}
  el(C.tb).hidden=false;
  if(!v){const m=`<p class="mute">${esc(C.err||'Yuklanmoqda…')}</p>`;put(C.tb,`<h3>Robot signallari</h3>${m}`);if(sc)put('scnow',m);return}
  put(C.tb,tabHTML(C));if(sc){put('scnow',nowHTML(C,v));const c=el('sctg');if(c&&C.sk!=null&&!c._b)c.checked=C.sk}
 }
 /* yangi signal, qulf va natija xabari — faqat skalping. Day trade xabarlari app.js da (signals roʻyxati bilan bir xil, takrorlanmaydi) */
 function alerts(C,was,o){
  const m=t=>A().alertMe('⚡ Skalping (sinov): '+t),id=o?o.id:0;
  if(was&&was.id!==id){const z=C.list.find(x=>x.id===was.id&&!x.o);if(z&&z.st==='closed')m(`${side(z.s)} ${L(z.L)} yopildi — ${pf(z.p)}, ${RES[z.res]}.`)}
  if(!o)return;
  if(C.seen!=null&&id>C.seen&&Date.now()-o.t<9e4)m(`${side(o.s)} ${L(o.L)} — hozir kiring: ${fx(o.e)}. SL ${fx(o.sl)}, nishon ${fx(o.t3)}.`);
  else if(o.lkd&&C.lk===id+'|0')m(`+20 pips ✓ SL ni ${fx(o.lk)} ga suring: +5 pips qulflanadi.`);
 }
 async function load(C,full){
  if(C.busy||!A().SRV||!A().AU||!A().AU.tok)return;C.busy=true;
  try{
   const was=C.v&&C.v.open,here=A().S.tab===C.tab;let r=await A().auCall(C.rpc,{full:!!full});if(!r.ok)throw r;
   if(!full&&C.v&&r.ver!==C.v.ver){r=await A().auCall(C.rpc,{full:true});if(!r.ok)throw r}
   const o=r.open;if(r.list)C.list=r.list;if(C.k==='sc'){C.sk=r.sk;if(here||C.sk)alerts(C,was,o)}else if(o&&(!was||was.id!==o.id||!!was.lkd!==!!o.lkd)&&A().sgLoad)A().sgLoad(true);   // yangi signal yoki qulf: umumiy roʻyxat (xabar, grafik) ham darhol yangilansin
   C.seen=Math.max(C.seen||0,o?o.id:0);C.lk=o?o.id+'|'+(o.lkd?1:0):null;C.v=r;C.err='';
  }catch(e){C.err=A().auErr?A().auErr(e):'Xato'}finally{C.busy=false}
  render(C);
 }
 function tick(){if(!A().S)return;for(const k in CF){const C=CF[k];if(A().S.tab===C.tab&&!document.hidden)load(C,!C.v);else if(k==='sc'&&C.sk!==false&&++C.bg%4===0)load(C,false)}}   // skalping xabari yoqilgan boʻlsa boshqa sahifada ham kuzatadi (≈16 s)
 window.sigOpen=t=>{for(const k in CF)if(CF[k].tab===t){render(CF[k]);load(CF[k],true)}};
 document.addEventListener('click',e=>{const m=e.target.closest('[data-sgmo]');if(m){const C=CF[m.dataset.sgmo];C.n+=30;render(C)}});
 const cb=el('sctg');if(cb)cb.addEventListener('change',async()=>{const C=CF.sc;cb._b=1;C.sk=cb.checked;try{const r=await A().auCall('prefs',{sk:cb.checked});if(!r.ok)throw r}catch(e){cb.checked=C.sk=!cb.checked}finally{cb._b=0}});
 setInterval(tick,4000);
 if(A().SRV){el('dtap').classList.add('srv');el('dttab').hidden=false}   // joylashuv boshidanoq toʻgʻri boʻlsin
 if(A().S)window.sigOpen(A().S.tab);
})();
