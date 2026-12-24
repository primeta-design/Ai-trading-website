/* v63: «Day trade» va «Skalping» sahifalari — bir xil tuzilish: hozirgi holat va darajalar narvoni, signallar jadvali, natija, qoida.
   Maʼlumot serverdan: `day` (lib/day.js) va `scalp` (lib/sc.js). Holat har 4 soniyada, jadval esa yangi signal yoki natija boʻlganda qayta olinadi (ver). */
(function(){
 'use strict';
 const A=()=>window.APP||{},el=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const MIN=6e4,L=v=>(+v).toLocaleString('en-US'),fx=v=>v==null?'—':(+v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),nu=v=>(v>=0?'+':'−')+(Math.abs(v)<10?String(+Math.abs(v).toFixed(1)):L(Math.round(Math.abs(v)))),pf=v=>nu(v)+' pips',cl=v=>v>0?'buy':v<0?'sell':'';
 const pct=x=>x.n?Math.round(x.w/x.n*100):0,side=s=>s>0?'BUY':'SELL',cs=s=>s>0?'buy':'sell',lvl=(v,k)=>k==='n'?fx(v):L(v),knm=(k,s)=>k==='n'?(s>0?'10 kunlik choʻqqi':'10 kunlik tub'):'yaxlit $100';
 const dur=x=>{const m=Math.max(1,Math.round(x)),h=Math.floor(m/60);return h?`${h} soat${m%60?` ${m%60} daq`:''}`:`${m} daq`},RES={sl:'SL ishladi',lk:'foyda qulflandi',tp:'nishon ✓',time:'vaqt tugadi'};
 const d1=t=>{const s=A().dt?A().dt(t):'',i=s.lastIndexOf(' ');return[s.slice(0,i),s.slice(i+1)]},hm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
 /* «Bir xil qoida, boshqa darajalar» (research/day3y, OANDA 2024-yanvar … 2026-dekabr, kirish keyingi daqiqada, 2.5 pips spreddan keyin): [guruh, savdo, foydada, jami pips] */
 const CF={
  day:{tab:'asosiy',rpc:'day',box:'dtpg',now:'dtnow',tb:'dttab',sm:'dtsum',cap:'day trade',lot:1,
   G:[['⭐ Kuchli darajalar',227,187,7564],['$100, 24 soat ichida tegilgan',1877,1367,-1653],['$50 darajalar',2338,1694,4349],['3–10 kunlik choʻqqi va tub',372,272,1027],['Tasodifiy kirish',4000,2836,-4553]]},
  sc:{tab:'skalp',rpc:'scalp',box:'scpg',now:'scnow',tb:'sctab',sm:'scsum',cap:'skalping',lot:1,
   G:[['⭐ Kuchli darajalar',227,191,5069],['$100, 24 soat ichida tegilgan',1877,1336,195],['$50 darajalar',2338,1658,-7807],['3–10 kunlik choʻqqi va tub',372,271,182],['Tasodifiy kirish',4000,2973,-5186]]}
 };
 const PLN={q:[30,10],b:[60,10],p:null},PLT={q:'Tez foyda: +30 → SL +10',b:'Muvozanatli: +60 → SL +10',p:'Sabrli: SL surilmaydi'};
 for(const k in CF)Object.assign(CF[k],{k,v:null,list:[],n:30,f:'all',busy:false,err:'',seen:null,lk:null,bg:0,sk:null});

 /* ---- darajalar narvoni: yuqorida BUY, pastda SELL darajalari, oʻrtada hozirgi narx ---- */
 function ladder(C,key){
  const q=key.lv;if(!q)return'';const up=q.u.concat(q.wait.filter(x=>x.s>0)).sort((a,b)=>a.L-b.L).slice(0,3).reverse(),dn=q.d.concat(q.wait.filter(x=>x.s<0)).sort((a,b)=>b.L-a.L).slice(0,3),nu_=q.u[0],nd=q.d[0];
  const row=x=>{
   const w=x.t!=null,nx=x===nu_||x===nd,s=x.s!=null?x.s:q.u.includes(x)?1:-1,d=w?Math.round(Math.abs(x.L-key.p)*10):x.d,O=nx?ordr(C,x,s):null;
   return `<li class="${cs(s)}${w?' wt':''}${nx?' nx':''}"><span class="sd">${s>0?'▲ BUY':'▼ SELL'}</span><span class="lv"><b class="n" translate="no">${lvl(x.L,x.k)}</b><small>${knm(x.k,s)}</small></span><span class="ds"><b>${L(d)} pips</b><small>${w?`tegilgan · ${A().dtU(x.t)} dan kuchli`:`${ageT(x)} tegilmagan`}</small></span>`
    +(O?`<span class="od"><span><small>${s>0?'Buy Stop':'Sell Stop'}</small> <b translate="no">${fx(O.px)}</b></span><span><small>SL</small> <b translate="no">${fx(O.sl)}</b></span><span><small>TP</small> <b translate="no">${fx(O.tp)}</b></span></span>`:'')+'</li>'};
  const px=`<li class="px"><span class="sd">${key.live?'<i class="dot"></i>':''}</span><span class="lv"><b class="n" translate="no">${fx(key.p)}</b></span><span class="ds"><small>${key.live?'hozirgi narx':`oxirgi narx · ${A().dtU(key.at)}`}</small></span></li>`;
  return `<ol class="kl">${up.map(row).join('')||'<li class="off"><small>Yuqorida yaqin daraja yoʻq</small></li>'}${px}${dn.map(row).join('')||'<li class="off"><small>Pastda yaqin daraja yoʻq</small></li>'}</ol>`;
 }
 const ageT=x=>{const h=Math.floor(x.m/60);return h>=48?`${Math.floor(h/24)}${x.o?'+':''} kun`:`${h}${x.o?'+':''} soat`};
 const ordr=(C,x,s)=>C.k==='sc'?{px:x.px,sl:x.px-s*10,tp:x.px+s*30}:x.sl!=null?{px:x.px,sl:x.sl,tp:x.tp}:null;
 const lot=(e,sl)=>{const c=A().calcL?A().calcL(e,sl):null;return c&&c.ok?['Lot',c.lot.toFixed(2),`SL da ${A().money(-c.real)}`]:null};
 /* ochiq savdo chizigʻi: SL — kirish — qulf — nishon va hozirgi narx */
 function bar(o,p){
  if(p==null)return'';const s=o.s,T=(o.t3-o.e)*s,R=Math.abs(o.e-o.sl),K=o.lk!=null?(o.t1-o.e)*s:null,d=(p-o.e)*s,x=d<=0?30*(1+d/R):K!=null?(d<K?30+25*d/K:55+45*(d-K)/(T-K)):30+70*d/T;
  const S=K!=null?[[0,30,'r'],[30,55,'m'],[55,100,'g']]:[[0,30,'r'],[30,100,'g']],B=[[0,'SL','l'],[30,'Kirish'],...(K!=null?[[55,'Qulf']]:[]),[100,'Nishon','r']];
  return `<div class="znbar" role="img" aria-label="SL, kirish, qulf va nishon oraligʻida hozirgi narx">${S.map(g=>`<i class="${g[2]}" style="left:${g[0]}%;width:${g[1]-g[0]}%"></i>`).join('')}<b style="left:${Math.max(1,Math.min(99,x)).toFixed(1)}%"></b></div><div class="znx" aria-hidden="true">${B.map(b=>`<span style="left:${b[0]}%"${b[2]?` class="${b[2]}"`:''}>${b[1]}</span>`).join('')}</div>`;
 }
 /* ---- yuqoridagi karta ---- */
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
  if(n.d<=100)return[`${side(n.s)} · ${lvl(n.L,n.k)} yaqin — tayyor turing`,[`Yana ${n.d} pips.`,'Narx kesib oʻtsa, shu yerda «hozir kiring» chiqadi.']];
  return['Keyingi signal kutilmoqda',[`Eng yaqini: ${side(n.s)} ${lvl(n.L,n.k)} — yana ${L(n.d)} pips.`,'Kesib oʻtsa, «hozir kiring» chiqadi.']];
 }
 function nowHTML(C,v){
  const key=v.key||{},o=v.open,p=key.p,[h,s,c]=head(C,v),pl=v.plan||'q',PL=C.k==='sc'?[20,5]:PLN[pl],x0=key.lv&&(key.lv.u[0]||key.lv.d[0]),R=C.k==='sc'?100:x0&&x0.R||150;let P,b='';
  if(o){
   const now=p!=null&&key.live?p:null;b=`<div class="zn scb"><div class="znh"><span class="znt ${cs(o.s)}">${side(o.s)} <span translate="no">${lvl(o.L,o.k)}</span></span><b class="znv n ${o.now==null?'':cl(o.now)}">${o.now==null?'':pf(o.now)}</b></div>${bar(o,now)}</div>`;
   const far=now!=null&&Math.abs(now-o.e)>.3*Math.abs(o.e-o.sl);
   P=[['Kirish',fx(o.e)],['Stop-loss',fx(o.slNow!=null?o.slNow:o.sl),`${Math.round(Math.abs(o.e-(o.slNow!=null?o.slNow:o.sl))*10)} pips`],o.lk!=null?[o.lkd?'Qulf narxi ✓':'Qulf narxi',fx(o.t1),`SL → ${fx(o.lk)}`]:null,['Nishon',fx(o.t3),`${Math.round(Math.abs(o.t3-o.e)*10)} pips`],['Eng kechi yopilish',hm(o.end),`yana ${dur((o.end-Date.now())/MIN)}`],lot(o.e,o.sl)];
   b+=C.k==='day'?`<div class="acts">${far||o.lkd?'':'<button type="button" class="p" data-sgtake="1">Savdoga kirdim</button>'}<button type="button" class="q" data-tadd="1">+ Savdo qoʻshish</button></div>`:'';
  }else{
   b=ladder(C,key);
   P=[['Stop-loss',`${C.k==='sc'?'':'≈'}${R} pips`],PL?['Qulf narxi',`+${PL[0]} pips`,`SL → +${PL[1]}`]:['Qulf narxi','yoʻq','SL surilmaydi'],['Nishon',`${C.k==='sc'?'+300':'≈'+Math.min(500,4*R)} pips`],['Eng koʻp ushlash',C.k==='sc'?'2 soat':'4 soat'],p?lot(p,p-R/10):null];
  }
  const w=A().minWarn&&p&&A().calcL?A().minWarn(A().calcL(p,p-(o?Math.abs(o.e-o.sl):R/10))):'',nw=key.news&&key.news.t-Date.now()<864e5?key.news:null;
  return `<div class="fh"><p class="mute"><span translate="no">XAUUSD</span> · <span>${C.cap}</span></p>${C.k==='sc'?'<span class="pill pw">sinov</span>':''}</div><p class="gr ${c||''}">${esc(h)}</p><p class="mute">${[].concat(s).filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join(' ')}</p>${b}<dl class="lvls">${P.filter(Boolean).map(([a,z,q])=>`<div><dt>${esc(a)}</dt><dd>${esc(z)}</dd>${q?`<dd class="sub">${esc(q)}</dd>`:''}</div>`).join('')}</dl>`
   +(!o&&key.lv?'<p class="mute kn">Orderni oldindan qoʻysa ham boʻladi. Kuchli yangilik oldidan va juma kechqurun uni oʻchiring.</p>':'')+(nw?`<p class="mute kn"><span>Keyingi kuchli yangilik: ${esc(nw.cur)} ${A().dtU(nw.t)}</span> · <span translate="no">${esc(nw.title)}</span></p>`:'')+(w?`<p class="warn mw">${esc(w)}</p>`:'');
 }
 /* ---- jadval ---- */
 const MNT={uz:'yanvar fevral mart aprel may iyun iyul avgust sentabr oktabr noyabr dekabr',en:'January February March April May June July August September October November December',ru:'Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь'},mname=k=>{const l=window.I18N&&window.I18N.lang||'uz',n=(MNT[l]||MNT.uz).split(' ')[+k.slice(5)-1],y=k.slice(0,4);return l==='uz'?`${y}-yil ${n}`:`${n} ${y}`};
 const kn=r=>r.k==='n'?'n':'r',FL={all:()=>1,buy:r=>r.s>0,sell:r=>r.s<0,live:r=>!r.h};
 function row(C,r){
  const [d,h]=d1(r.t),o=r.st==='open',V=C.v,p=o?(V.open&&V.open.id===r.id?V.open.now:null):r.p;
  return `<tr class="${o?'op':''}"><td><time>${esc(d)}</time><small>${esc(h)}</small>${r.h?'':'<small class="jl">jonli</small>'}</td><td><b class="${cs(r.s)}">${r.s>0?'▲ BUY':'▼ SELL'}</b><small translate="no">${lvl(r.L,r.k)}</small>${kn(r)==='n'?'<small>10 kunlik</small>':''}</td>`
   +`<td class="n"><b>${fx(r.e)}</b><small class="m">SL ${fx(r.sl)}</small><small class="m">TP ${fx(r.t3)}</small></td><td class="n w">${fx(r.sl)}<small>${Math.round(Math.abs(r.e-r.sl)*10)} pips</small></td><td class="n w">${r.lk==null?'—':`${fx(r.t1)}<small>SL → ${fx(r.lk)}</small>`}</td><td class="n w">${fx(r.t3)}<small>${Math.round(Math.abs(r.t3-r.e)*10)} pips</small></td><td class="n w">${o?'—':`${fx(r.exit)}<small>${dur(Math.floor((r.xt-r.t)/MIN))}</small>`}</td>`
   +`<td class="r"><b class="n ${p==null?'':cl(p)}">${p==null?'—':pf(p)}</b><small>${o?(r.lkd?'foyda qulflangan':'ochiq'):r.res==='lk'&&r.p<=0?'narx sakradi':RES[r.res]||''}</small></td></tr>`;
 }
 const sum=a=>{let n=0,w=0,p=0;for(const r of a)if(r.st==='closed'&&r.p!=null){n++;if(r.p>0)w++;p+=r.p}return{n,w,p}};
 function tabHTML(C){
  const R=C.list.filter(FL[C.f]),V=R.slice(0,C.n),k=sum(R),mo=r=>{const x=new Date(r.t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')},M={},cnt=f=>` <span class="cnt">${L(C.list.filter(FL[f]).length)}</span>`,H=C.v.hist||{};let b='',m='';
  for(const r of R)if(r.st==='closed'){const q=M[mo(r)]||(M[mo(r)]={n:0,p:0});q.n++;q.p+=r.p}
  for(const r of V){if(mo(r)!==m){m=mo(r);const q=M[m];b+=`<tr class="dv"><td colspan="8"><span translate="no">${mname(m)}</span>${q?` · <span>${q.n} savdo</span> · <b class="${cl(q.p)}">${pf(q.p)}</b>`:''}</td></tr>`}b+=row(C,r)}
  const ld=!H.done?`<p class="mute">2024-yildan beri signallar haqiqiy narxlarda hisoblanmoqda: ${H.next?esc(new Date(H.next*1e3).toISOString().slice(0,7)):'boshlanmoqda'}. Bu bir marta, taxminan 8 daqiqa.</p>`:'';
  return `<div class="fh"><h3>Signallar jadvali</h3>${k.n?`<span class="mute"><span>${pct(k)}% foydada</span> · <b class="${cl(k.p)}">${pf(k.p)}</b></span>`:''}</div>`
   +`<div class="seg" role="group" aria-label="Qaysi signallar">${[['all','Hammasi'],['buy','BUY'],['sell','SELL'],['live','Jonli']].map(([f,t])=>`<button type="button" data-sgf="${C.k}|${f}" aria-pressed="${C.f===f}"><span>${t}</span>${cnt(f)}</button>`).join('')}</div>${ld}`
   +(V.length?`<div class="scw"><table class="sct"><thead><tr><th scope="col">Vaqt</th><th scope="col">Signal</th><th scope="col">Kirish</th><th scope="col" class="w">SL</th><th scope="col" class="w">Qulf narxi</th><th scope="col" class="w">Nishon</th><th scope="col" class="w">Chiqish</th><th scope="col" class="r">Natija</th></tr></thead><tbody>${b}</tbody></table></div>${R.length>V.length?`<button type="button" class="q sm" data-sgmo="${C.k}">Yana koʻrsatish</button>`:''}`
    :C.f==='live'?'<p class="mute">Jonli signal hali yoʻq: robot kuchli daraja kesilishini kutmoqda. Haftasiga odatda 2–3 ta.</p>':ld?'':'<p class="mute">Hali signal yoʻq.</p>')
   +'<p class="mute kn">Haqiqiy OANDA narxlarida, 2.5 pips spred ayirilgan. «jonli» — robot shu sahifada bergan signal, qolgani — xuddi shu qoida bilan qayta hisoblangan tarix.</p>';
 }
 /* ---- natija: yillar, chiqish rejalari (Day), boshqa darajalar bilan taqqoslash ---- */
 function sumHTML(C,v){
  const S=v.star,r=(l,x,on)=>`<tr${on?' class="on"':''}><th scope="row">${esc(l)}</th><td>${L(x.n)}</td><td>${x.n?pct(x)+'%':'—'}</td><td class="${x.n?cl(x.p):''}">${x.n?nu(x.p):'—'}</td><td class="${x.n?cl(x.p):''}">${x.n?nu(x.p/x.n):'—'}</td></tr>`;
  const tb=(c,rows)=>`<table class="st tpt scs"><caption>${esc(c)}</caption><thead><tr><th scope="col"><span class="sr">Guruh</span></th><th scope="col">Soni</th><th scope="col">Yutuq</th><th scope="col">Jami<small>pips</small></th><th scope="col">Oʻrtacha<small>pips</small></th></tr></thead><tbody>${rows}</tbody></table>`;
  let c=0;const pt=C.list.filter(x=>x.st==='closed'&&x.p!=null).reverse().map(x=>[x.xt,+(c+=x.p).toFixed(1)]),P=v.plans;
  return `<h3>Natija</h3>${tb('⭐ Kuchli signallar',Object.keys(S.yr).sort().map(y=>r(y,S.yr[y])).join('')+r('Jami',S.all)+r('Shundan jonli',S.live))}${pt.length>4&&A().curveSVG?A().curveSVG(pt,'p',el(C.sm).clientWidth<600?360:640):''}`
   +(P&&P.q&&P.q.n?tb('Chiqish rejalari (tarix)',Object.keys(PLT).map(k=>r(PLT[k],P[k],k===v.plan)).join(''))+'<p class="mute kn"><a href="#sozlama">Rejani Sozlamalarda tanlaysiz</a></p>':'')
   +tb('Bir xil qoida, boshqa darajalar',C.G.map(([l,n,w,p],i)=>r(l,{n,w,p},!i)).join(''))+'<p class="mute kn">Yutuq foizi hamma qatorda 70% atrofida: uni yaqin qulf beradi. Haqiqiy farq «Oʻrtacha» ustunida: sezilarli foyda faqat ⭐ darajalarda. Bu jadvalda kirish keyingi daqiqada.</p>';
 }
 /* ---- «Strategiyalar» sahifasi: oʻz strategiyamiz va sinab koʻrilgan gʻoyalar (research/day3y: bir xil OANDA narxlari, spreddan keyin) ---- [nom, manba, natija, 1 — ishlatamiz, 2 — faqat taqqoslash] */
 const TST=[
  ['Yaxlit $100 daraja, 24 soat tegilmagan','Nyu-York Fed tadqiqoti (C. Osler) va oʻz shartimiz',['227 savdo','83% yutuq','oʻrtacha +31 pips'],1],
  ['10 kunlik choʻqqi yoki tub yorilishi','Donchian, «Toshbaqalar» qoidasi',['104 savdo','76% yutuq','oʻrtacha ≈0 pips']],
  ['$50 darajalar va yaqinda tegilgan $100 darajalar','oʻz sinovimiz',['4,215 savdo','73% yutuq','oʻrtacha +0.6 pips']],
  ['Kun ochilishi diapazonining yorilishi (ORB)','Forex Tester blogi',['2024–2026 da foydali, 2006–2023 da foydasi yoʻq']],
  ['Kechasi BUY (Nyu-York 16:50–20:50)','«overnight drift» maqolalari',['596 savdo','73% yutuq','kechalik swap foydani yeydi']],
  ['Juda kuchli kunda harakatga ergashish','Caporale va Plastun, 2021',['Haqiqiy kirish narxida zarar']],
  ['Kun oxiridagi momentum','Baltussen va boshqalar, 2021',['Juda kuchsiz: tasodifdan farq qilmaydi']],
  ['Bollinger chegarasidan qaytish','treyding bloglari',['Spreddan keyin zarar yoki nol']],
  ['Yangilik sakrashiga ergashish','treyding bloglari',['Spreddan keyin zarar yoki nol']],
  ['Trendda orqaga qaytish (robotning eski signali)','oʻz qoidamiz',['69% yutuq','oʻrtacha +2 pips','deyarli nol, oʻchirildi']],
  ['Tasodifiy kirish — taqqoslash uchun','oʻz sinovimiz',['4,000 savdo','71% yutuq','oʻrtacha −1.1 pips'],2]
 ];
 function stratPage(){
  const v=CF.day.v,pl=v&&v.plan||'q',a=v&&v.star&&v.star.all,P=window.LAB&&window.LAB.PLSL&&window.LAB.PLSL[pl],S=a&&a.n>=50?{n:a.n,g:pct(a),av:a.p/a.n}:P?{n:P.n,g:Math.round(P.g),av:P.avg}:null;
  put('stour',`<h3 id="hst0">⭐ Bizning strategiya: kuchli darajalar</h3><p>Yaxlit narxlar ortida koʻp stop order turadi — bu Nyu-York Fed tadqiqotida koʻrsatilgan. Biz oʻz shartlarimizni qoʻshdik: darajaga 24 soat tegilmagan boʻlsin, sust soatlarda kirilmasin, foyda +30 pips da qulflansin. Birinchi shartsiz xuddi shu darajalar pul ishlamaydi.</p>`
   +(S?`<div class="sth"><div class="stk on"><b>${S.g}%</b><span>savdo foydada yopilgan</span></div><div class="stk on"><b>${nu(S.av)}</b><span>pips — oʻrtacha savdo, zararlar bilan</span></div><div class="stk"><b>${L(S.n)}</b><span>savdo, 2024-yildan beri</span></div></div>`:'')
   +'<ol class="steps"><li>Daraja: yaxlit $100 — 3,500, 3,600, 3,700 …</li><li>Unga kamida 24 soat tegilmagan boʻlsin.</li><li>Narx kesib oʻtsa, shu tomonga darhol kiramiz.</li><li>+30 pips da SL kirishdan +10 pips ga suriladi. Eng koʻpi 4 soat.</li></ol><div class="acts"><a class="btn p" href="#asosiy">Day trade signallari</a><a class="btn" href="#skalp">Skalping signallari</a></div>');
  put('sttst',`<h3 id="hst1">Sinab koʻrilgan strategiyalar</h3><p class="mute">Internet va ilmiy maqolalardan olingan gʻoyalar. Hammasi haqiqiy oltin narxlarida, spreddan keyin tekshirilgan. Faqat pul ishlagani qoldirilgan.</p><ul class="tsl">${TST.map(([n,q,z,ok])=>`<li${ok===1?' class="ok"':''}><span class="tn"><b>${esc(n)}</b><small>${esc(q)}</small></span><span class="tr">${z.map(x=>`<span>${esc(x)}</span>`).join(' · ')}</span>${ok===2?'':`<span class="pill ${ok?'pb':''}">${ok?'✓ ishlatamiz':'✕ rad etildi'}</span>`}</li>`).join('')}</ul><p class="mute">Yuqori yutuq foizi yetarli emas: tasodifiy kirish ham 71% yutadi, lekin pul yoʻqotadi. Shuning uchun har strategiyada oʻrtacha foydaga qaraymiz.</p>`);
 }
 /* «Bugun» sahifasidagi qisqa holat: Day trade bilan bir xil matn */
 function todayBox(){const v=CF.day.v;if(!v||!v.key)return;const [h,s,c]=head(CF.day,v);put('tdsig',`<a class="tds" href="#asosiy"><b class="${c||''}">${esc(h)}</b><span class="mute">${[].concat(s).filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join(' ')}</span></a>`)}
 window.sigToday=todayBox;
 function put(id,h){const e=el(id);if(e&&e._h!==h){e._h=h;e.innerHTML=h}}
 function render(C){
  if(!A().S)return;if(C.k==='day'){if(A().S.tab==='bugun')todayBox();else if(A().S.tab==='strategiya')stratPage()}
  if(A().S.tab!==C.tab)return;const bx=el(C.box);
  if(!A().SRV){if(C.k==='sc'){bx.hidden=false;put(C.now,'<p class="mute">Bu sahifa serverda (Railway) ishlaydi.</p>');for(const i of[C.tb,C.sm,'scinfo'])el(i).hidden=true}return}
  bx.hidden=false;const v=C.v,ok=!!v&&!!v.star;el(C.tb).hidden=el(C.sm).hidden=!ok;if(!ok){put(C.now,`<p class="mute">${esc(C.err||'Yuklanmoqda…')}</p>`);return}
  put(C.now,nowHTML(C,v));put(C.tb,tabHTML(C));put(C.sm,sumHTML(C,v));if(C.k==='sc'){const c=el('sctg');if(c&&C.sk!=null&&!c._b)c.checked=C.sk}
 }
 /* yangi signal, qulf va natija. Day trade xabarlari app.js da (signals roʻyxati bilan bir xil, takrorlanmaydi); bu yerda faqat skalping */
 function alerts(C,was,o){
  const m=t=>A().alertMe('⚡ Skalping (sinov): '+t),id=o?o.id:0;
  if(was&&was.id!==id){const z=C.list.find(x=>x.id===was.id);if(z&&z.st==='closed')m(`${side(z.s)} ${lvl(z.L,z.k)} yopildi — ${pf(z.p)}, ${RES[z.res]}.`)}
  if(!o)return;
  if(C.seen!=null&&id>C.seen&&Date.now()-o.t<9e4)m(`${side(o.s)} ${lvl(o.L,o.k)} — hozir kiring: ${fx(o.e)}. SL ${fx(o.sl)}, nishon ${fx(o.t3)}.`);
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
 function tick(){if(!A().S)return;for(const k in CF){const C=CF[k];if(A().S.tab===C.tab&&!document.hidden)load(C,!C.v);else if(k==='day'&&(A().S.tab==='bugun'||A().S.tab==='strategiya')&&!document.hidden){if(++C.bg%2===0)load(C,false)}else if(k==='sc'&&C.sk!==false&&++C.bg%4===0)load(C,false)}}   // skalping xabari yoqilgan boʻlsa boshqa sahifada ham kuzatadi (≈16 s)
 window.sigOpen=t=>{if(t==='strategiya')stratPage();if(t==='bugun'||t==='strategiya')load(CF.day,false);for(const k in CF)if(CF[k].tab===t){render(CF[k]);load(CF[k],true)}};
 document.addEventListener('click',e=>{
  const f=e.target.closest('[data-sgf]'),m=e.target.closest('[data-sgmo]'),t=e.target.closest('[data-sgtake]');
  if(f){const [k,x]=f.dataset.sgf.split('|');CF[k].f=x;CF[k].n=30;render(CF[k])}else if(m){const C=CF[m.dataset.sgmo];C.n+=50;render(C)}
  else if(t){const v=CF.day.v,o=v&&v.open;if(o&&A().dlgOpen){const p=v.key&&v.key.live?v.key.p:null;A().dlgOpen({mode:'swing',e:p!=null&&Math.abs(p-o.e)<=.3*Math.abs(o.e-o.sl)?p:o.e,sl:o.sl,t1:o.t3,sc:90,model:o.k==='n'?(o.s>0?'10 kunlik eng yuqori narx yorilishi':'10 kunlik eng past narx yorilishi'):'Yaxlit daraja yorilishi ($100)',pl:o.pl})}}
 });
 const cb=el('sctg');if(cb)cb.addEventListener('change',async()=>{const C=CF.sc;cb._b=1;C.sk=cb.checked;try{const r=await A().auCall('prefs',{sk:cb.checked});if(!r.ok)throw r}catch(e){cb.checked=C.sk=!cb.checked}finally{cb._b=0}});
 setInterval(tick,4000);
 if(A().S)window.sigOpen(A().S.tab);
})();
