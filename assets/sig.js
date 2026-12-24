/* v69: ROBOT SIGNALLARI roʻyxati — alohida «Signallar» sahifasida (Day trade va Skalping birga) hamda ikkala savdo sahifasida.
   Tepada hozirgi signallar: ochiq savdo yoki narx kutayotgan order (kirish, SL, qulf, nishon). Pastida — oldin berilganlari, yangisi tepada; qaysi biri eski (oʻchirilgan) qoidadan ekani jadval ostida yozilgan.
   2024-yildan qayta hisoblangan tarix hech qayerda koʻrsatilmaydi. Maʼlumot: RPC `day` (lib/day.js) va `scalp` (lib/sc.js), har 4 soniyada; roʻyxat ver oʻzgarganda qayta olinadi.
   Day trade sahifasidagi qolgan kartalar — app.js (renderLive), Skalping sahifasidagi chap karta shu yerda. */
(function(){
 'use strict';
 const A=()=>window.APP||{},el=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const MIN=6e4,L=v=>(+v).toLocaleString('en-US'),fx=v=>v==null?'—':(+v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),nu=v=>(v>=0?'+':'−')+(Math.abs(v)<10?String(+Math.abs(v).toFixed(1)):L(Math.round(Math.abs(v)))),pf=v=>nu(v)+' pips',cl=v=>v>0?'buy':v<0?'sell':'';
 const side=s=>s>0?'BUY':'SELL',cs=s=>s>0?'buy':'sell',pp=(a,b)=>Math.round(Math.abs(a-b)*10),dur=x=>{const m=Math.max(1,Math.round(x)),h=Math.floor(m/60);return h?`${h} soat${m%60?` ${m%60} daq`:''}`:`${m} daq`};
 const RES={sl:'SL ishladi',be:'kirish narxida yopildi',lk:'foyda qulflandi',tp1:'TP1 ✓',tp:'nishon ✓',time:'vaqt tugadi'},hm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')},d1=t=>{const s=A().dt?A().dt(t):'',i=s.lastIndexOf(' ');return[s.slice(0,i),s.slice(i+1)]};
 const CF={day:{tab:'asosiy',rpc:'day',tb:'dttab'},sc:{tab:'skalp',rpc:'scalp',tb:'sctab'}};
 for(const k in CF)Object.assign(CF[k],{k,v:null,list:[],busy:false,err:'',seen:null,lk:null,bg:0,sk:null});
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

 /* Hamma joyda bitta narx: sahifaning jonli narxi (3 s), boʻlmasa serverniki — karta, jadval va umumiy roʻyxatda pips bir xil chiqadi. Pips — spreddan (2.5) keyin */
 function fresh(v){
  const k=v.key||{},P=A().px?A().px():null,p=P!=null?P:k.p,o=v.open;if(p==null)return v;const f=x=>({...x,d:Math.round(Math.abs(x.L-p)*10)});
  return{...v,open:o&&(P!=null||k.live)?{...o,now:Math.round(((p-o.e)*o.s/.1-2.5)*10)/10}:o,key:{...k,p,lv:k.lv&&{...k.lv,u:k.lv.u.map(f),d:k.lv.d.map(f)}}};
 }
 /* ---- roʻyxat ---- */
 const TY={day:'Day trade',sc:'Skalping'},OFF=/^(closed|off|sun|brk|news|data)$/,ALL={n:30},live=C=>{const t=A().S&&A().S.tab;return t===C.tab||t==='signal'};
 const slTp=(sl,t3)=>`<small class="m">SL ${fx(sl)}</small><small class="m">TP ${fx(t3)}</small>`,nm=(s,l)=>`<b class="${cs(s)}">${s>0?'▲ BUY':'▼ SELL'}</b>${l==null?'':`<small translate="no">${L(l)}</small>`}`;
 /* ikki xil koʻrinish: Day trade / Skalping sahifasida — hamma narx (qulf, chiqish), «Signallar» sahifasida (al) — bitta qator: tur, kirish, SL, nishon, holat, natija */
 const tds=(C,al,o)=>al
  ?`<td class="w">${TY[C.k]}</td><td>${nm(o.s,o.L)}<small class="m">${TY[C.k]}</small></td><td class="n"><b>${fx(o.e)}</b>${o.od?`<small>${o.od}</small>`:''}${slTp(o.sl,o.t3)}</td><td class="n w">${fx(o.sl)}<small>${pp(o.e,o.sl)} pips</small></td><td class="n w">${fx(o.t3)}<small>${pp(o.t3,o.e)} pips</small></td><td class="w ${o.sc||''}">${o.st}</td><td class="r"><b class="n ${o.c||''}">${o.p}</b><small class="m">${o.st}</small></td>`
  :`<td>${nm(o.s,o.L)}</td><td class="n"><b>${fx(o.e)}</b>${o.od?`<small>${o.od}</small>`:''}${slTp(o.sl,o.t3)}</td><td class="n w">${fx(o.sl)}<small>${pp(o.e,o.sl)} pips</small></td><td class="n w">${o.lk==null?'—':`${fx(o.t1)}<small>SL → ${fx(o.lk)}</small>`}</td><td class="n w">${fx(o.t3)}<small>${pp(o.t3,o.e)} pips</small></td><td class="n w">${o.x||'—'}</td><td class="r"><b class="n ${o.c||''}">${o.p}</b><small>${o.w||o.st}</small></td>`;
 /* narx kutayotgan order: narx darajani kesib oʻtsa, savdo shu narxlarda ochiladi */
 function waitRow(C,x,s,off,al){
  const sc=C.k==='sc',e=x.px,sl=sc?e-s*10:x.sl,t3=sc?e+s*30:x.tp,nr=!off&&x.d<=100,st=off?'pauza':nr?'yaqin':'kutilmoqda';if(sl==null||t3==null)return'';
  return `<tr class="nx${nr?' nr':''}"><td><small>${al?off?'—':'hozir':st}</small></td>${tds(C,al,{s,L:x.L,e,sl,t3,t1:sc?e+s*2:x.t1,lk:sc?e+s*.75:x.lk,od:s>0?'Buy Stop':'Sell Stop',st,sc:'ws',w:'hali yetmadi',p:`yana ${L(x.d)} pips`})}</tr>`;
 }
 function row(C,r,al){
  const [d,h]=d1(r.t),o=r.st==='open',V=C.f,p=o?(V.open&&V.open.id===r.id?V.open.now:null):r.p,nw=isNew(r);
  return `<tr class="${o?'op':''}"><td><time>${esc(d)}</time><small>${esc(h)}</small>${nw?'<small class="jl">yangi</small>':''}</td>${tds(C,al,{...r,x:o?'':`${fx(r.exit)}<small>${dur(Math.floor((r.xt-(r.ot||r.t))/MIN))}</small>`,st:o?(r.lkd?'foyda qulflangan':nw?'hozir kiring':'ochiq'):r.res==='lk'&&r.p<=0?'narx sakradi':RES[r.res]||'',c:p==null?'':cl(p),p:p==null?'—':pf(p)})}</tr>`;
 }
 const HD={pg:[['Vaqt'],['Signal'],['Kirish'],['SL','w'],['Qulf narxi','w'],['Nishon','w'],['Chiqish','w'],['Natija','r']],al:[['Vaqt'],['Turi','w'],['Signal'],['Kirish'],['SL','w'],['Nishon','w'],['Holat','w'],['Natija','r']]};
 /* Cs — [Day], [Skalping] yoki ikkalasi (umumiy «Signallar» sahifasi) */
 function listHTML(Cs){
  const al=Cs.length>1,R=Cs.filter(C=>C.v);for(const C of R)C.f=fresh(C.v);const v=R[0].f,key=v.key||{},off=OFF.test((key.stop||{k:'data'}).k),O=[],W=[],G=[],F=[];
  for(const C of R){
   const o=C.f.open,q=C.f.key&&C.f.key.lv;if(o)O.push([C,C.list.find(r=>r.id===o.id&&!r.o)||o]);else if(q)for(const [x,z] of [[q.u[0],1],[q.d[0],-1]])if(x)W.push([C,x,z]);
   for(const r of C.list)if(r.st==='closed')G.push([C,r]);
  }
  const far=x=>Math.abs(x.L-(key.p||x.L));O.sort((a,b)=>b[1].t-a[1].t);W.sort((a,b)=>far(a[1])-far(b[1]));G.sort((a,b)=>b[1].t-a[1].t);
  const [h,s]=head(R[0],{...v,open:null}),k=sum(G.map(x=>x[1])),e=sum(G.map(x=>x[1]).filter(r=>r.o)),n=al?ALL.n:6;
  const gh=(t,x)=>`<tr class="gh"><td colspan="8"><b>${t}</b>${x?` <span class="mute">${x}</span>`:''}</td></tr>`,tx=t=>`<tr class="tx"><td colspan="8">${t}</td></tr>`;
  const b=gh('Hozirgi signallar')+(!O.length&&(off||!W.length)?tx(`<b>${esc(h)}</b> <span class="mute">${say(s)}</span>`):'')+O.map(([C,r])=>row(C,r,al)).join('')+W.map(([C,x,z])=>waitRow(C,x,z,off,al)).join('')
   +gh('Oldin berilgan signallar',k.n?`<span>${k.n} savdodan ${k.w} tasi foydada</span> · <b class="${cl(k.p)}">${pf(k.p)}</b>`:'')+(G.length?G.slice(0,n).map(([C,r])=>row(C,r,al)).join(''):tx('<span class="mute">Hali signal yoʻq.</span>'));
  if(W.length&&!off)F.push('Orderni oldindan qoʻysa ham boʻladi. Kuchli yangilik oldidan va juma kechqurun uni oʻchiring.');
  if(al)F.push('Day trade va Skalping bir xil darajalarda signal beradi — faqat bittasiga kiring.');
  if(e.n&&v.start)F.push(e.p<0?`${A().dtU(v.start)} gacha boʻlgan signallar — eski qoidadan. U zarar bergan va oʻchirilgan.`:`${A().dtU(v.start)} gacha boʻlgan signallar — eski qoidadan. U oʻchirilgan.`);
  return `<div class="fh"><h3>Robot signallari</h3><span class="pill ${off?'pw':'on'}">${off?'pauza':'robot kuzatmoqda'}</span></div>`
   +`<div class="scw"><table class="sct${al?' al':''}"><thead><tr>${HD[al?'al':'pg'].map(([t,c])=>`<th scope="col"${c?` class="${c}"`:''}>${t}</th>`).join('')}</tr></thead><tbody>${b}</tbody></table></div>`
   +(al?G.length>n?'<button type="button" class="q sm" data-sgmo="1">Yana koʻrsatish</button>':'':'<p class="sgsk"><a href="#signal">Hamma signallar</a></p>')+F.map(t=>`<p class="mute kn">${esc(t)}</p>`).join('');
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
 function renderAll(){
  const Cs=[CF.day,CF.sc];if(!A().SRV){put('sigtab','<p class="mute">Bu sahifa serverda (Railway) ishlaydi.</p>');return}
  put('sigtab',Cs.every(C=>C.v||C.err)&&Cs.some(C=>C.v)?listHTML(Cs):`<h3>Robot signallari</h3><p class="mute">${esc(CF.day.err||CF.sc.err||'Yuklanmoqda…')}</p>`);
 }
 /* ochiq signal bor — «Signallar» yorligʻida va menyuda yashil nuqta */
 function dot(){const on=[CF.day,CF.sc].some(C=>C.v&&C.v.open);for(const e of document.querySelectorAll('.nd'))e.hidden=!on}
 function render(C){
  if(!A().S)return;dot();if(A().S.tab==='signal')return renderAll();if(A().S.tab!==C.tab)return;const sc=C.k==='sc',v=C.v;
  if(!A().SRV){if(sc){put('scnow','<p class="mute">Bu sahifa serverda (Railway) ishlaydi.</p>');for(const i of['sctab','scinfo'])el(i).hidden=true}return}
  el(C.tb).hidden=false;
  if(!v){const m=`<p class="mute">${esc(C.err||'Yuklanmoqda…')}</p>`;put(C.tb,`<h3>Robot signallari</h3>${m}`);if(sc)put('scnow',m);return}
  put(C.tb,listHTML([C]));if(sc){put('scnow',nowHTML(C,C.f));const c=el('sctg');if(c&&C.sk!=null&&!c._b)c.checked=C.sk}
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
   const was=C.v&&C.v.open,here=live(C);let r=await A().auCall(C.rpc,{full:!!full});if(!r.ok)throw r;
   if(!full&&C.v&&r.ver!==C.v.ver){r=await A().auCall(C.rpc,{full:true});if(!r.ok)throw r}
   const o=r.open;if(r.list)C.list=r.list;if(C.k==='sc'){C.sk=r.sk;if(here||C.sk)alerts(C,was,o)}else if(o&&(!was||was.id!==o.id||!!was.lkd!==!!o.lkd)&&A().sgLoad)A().sgLoad(true);   // yangi signal yoki qulf: umumiy roʻyxat (xabar, grafik) ham darhol yangilansin
   C.seen=Math.max(C.seen||0,o?o.id:0);C.lk=o?o.id+'|'+(o.lkd?1:0):null;C.v=r;C.err='';
  }catch(e){C.err=A().auErr?A().auErr(e):'Xato'}finally{C.busy=false}
  render(C);
 }
 /* ochiq sahifa — har 4 soniyada; boshqa savdo sahifasi (ochiq signal nuqtasi uchun) va xabari yoqilgan skalping — har 16 soniyada */
 function tick(){
  if(!A().S)return;const t=A().S.tab;
  for(const k in CF){const C=CF[k];if(live(C)&&!document.hidden)load(C,!C.v);else if((k==='sc'&&C.sk!==false||(t==='asosiy'||t==='skalp')&&!document.hidden)&&++C.bg%4===0)load(C,false)}
 }
 window.sigTick=()=>{for(const k in CF)if(CF[k].v&&live(CF[k]))render(CF[k])};   // jonli narx yangilandi (app.js goldTick)
 window.sigOpen=()=>{for(const k in CF)if(live(CF[k])){render(CF[k]);load(CF[k],true)}};
 document.addEventListener('click',e=>{const m=e.target.closest('[data-sgmo]');if(m){ALL.n+=30;renderAll()}});
 const cb=el('sctg');if(cb)cb.addEventListener('change',async()=>{const C=CF.sc;cb._b=1;C.sk=cb.checked;try{const r=await A().auCall('prefs',{sk:cb.checked});if(!r.ok)throw r}catch(e){cb.checked=C.sk=!cb.checked}finally{cb._b=0}});
 setInterval(tick,4000);
 if(A().SRV){el('dtap').classList.add('srv');el('dttab').hidden=false;for(const e of document.querySelectorAll('.ptabs,[data-nav=signal]'))e.hidden=false}   // joylashuv boshidanoq toʻgʻri boʻlsin
 if(A().S)window.sigOpen(A().S.tab);
})();
