/* «Bugun» sahifasi: hozirgi holat, yangiliklar va ssenariylar, instrumentlar boʻyicha kun yoʻnalishi, robotning faol gʻoyalari.
   Maʼlumot serverdan (today RPC, 60 s kesh). app.js oynasi: window.APP (auCall, SRV, S). */
(function(){
 const A=()=>window.APP||{};
 const el=id=>document.getElementById(id);
 const T={d:null,timer:0,busy:false,err:''};
 const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const hm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
 const dayW=t=>{const a=new Date(t),b=new Date();a.setHours(0,0,0,0);b.setHours(0,0,0,0);const k=Math.round((a-b)/864e5);return k===0?'bugun':k===1?'ertaga':k===-1?'kecha':''};
 const inT=t=>{const m=Math.round((t-Date.now())/6e4);if(m<=0)return 'hozir';const h=Math.floor(m/60),r=m%60;return h>=48?`${Math.round(h/24)} kundan keyin`:h?(r?`${h} soat ${r} daqiqadan keyin`:`${h} soatdan keyin`):`${m} daqiqadan keyin`},wh=t=>{const k=dayW(t);return k?`<span>${k}</span> <span>${hm(t)}</span>`:`<span>${A().dtU?A().dtU(t):hm(t)}</span>`};
 const fx=(v,dp)=>v==null||!isFinite(v)?'—':(+v).toFixed(dp);
 const ar=d=>d>0?'<span class="up">↑</span>':d<0?'<span class="dn">↓</span>':'<span class="mute">↔</span>';
 const ORDER=['XAUUSD'];   /* v56: faqat oltin */
 function effList(aff,s){return aff.slice().sort((a,b)=>ORDER.indexOf(a[0])-ORDER.indexOf(b[0])).slice(0,6).map(([sym,e])=>`<span class="fxi" translate="no">${sym} ${ar(e*s)}</span>`).join('')}
 function evHTML(e){
  const hi=e.imp==='high',num=[e.fc&&`Prognoz ${esc(e.fc)}`,e.pv&&`Oldingi ${esc(e.pv)}`,e.ac&&`Haqiqiy ${esc(e.ac)}`].filter(Boolean).join(' · ');
  let sc='';
  if(e.kind==='data'){
   const hint=e.pol<0?'(raqam prognozdan past)':'(raqam prognozdan yuqori)',hint2=e.pol<0?'(raqam prognozdan yuqori)':'(raqam prognozdan past)';
   sc=`<div class="scn"><p><b class="up">Kutilganidan yaxshi chiqsa</b> <span class="mute">${hint}</span>: <span translate="no">${e.cur}</span> kuchayadi</p><div class="fxl">${effList(e.aff,1)}</div></div>
    <div class="scn"><p><b class="dn">Yomon chiqsa</b> <span class="mute">${hint2}</span>: <span translate="no">${e.cur}</span> zaiflashadi</p><div class="fxl">${effList(e.aff,-1)}</div></div>`;
  }else if(e.kind==='tone'){
   sc=`<div class="scn"><p><b class="up">Qattiq ohang (hawkish)</b>: <span translate="no">${e.cur}</span> kuchayadi</p><div class="fxl">${effList(e.aff,1)}</div></div>
    <div class="scn"><p><b class="dn">Yumshoq ohang (dovish)</b>: <span translate="no">${e.cur}</span> zaiflashadi</p><div class="fxl">${effList(e.aff,-1)}</div></div>`;
  }
  let rx='';
  if(e.react){const r=e.react,mv=Object.entries(r.moves).map(([s,p])=>`<span class="fxi" translate="no">${s} <span class="${p>0?'up':p<0?'dn':'mute'}">${p>0?'+':''}${p.toFixed(2)}%</span></span>`).join('');
   rx=`<div class="rx"><p><b>Chiqdi · bozor reaksiyasi (15 daqiqa)</b>: ${r.cur>0?`<span translate="no">${e.cur}</span> kuchaydi`:r.cur<0?`<span translate="no">${e.cur}</span> zaiflashdi`:'aniq yoʻnalish yoʻq'}</p><div class="fxl">${mv}</div></div>`}
  else if(e.done)rx=`<p class="mute rx">Chiqdi${hi?' — reaksiya hisoblanmoqda':''}</p>`;
  return `<li class="ev${hi?' hi':''}${e.done?' done':''}"><div class="evh"><time>${hm(e.t)}</time><span class="mute">${dayW(e.t)}</span><span class="cur" translate="no">${esc(e.cur)}</span><span class="imp ${hi?'hi':''}">${hi?'Kuchli':'Oʻrta'}</span></div>
   <p class="evt" translate="no">${esc(e.title)}</p>${num?`<p class="mute evn">${num}</p>`:''}${e.done?'':sc}${rx}</li>`;
 }
 function biasHTML(b){
  const pos=b.pos>=.7?'premium':b.pos<=.3?'discount':'oʻrtada';
  const dir=b.bias>0?'<span class="bdir up">BUY</span>':b.bias<0?'<span class="bdir dn">SELL</span>':'<span class="bdir mute">aralash</span>';
  const su=b.setup&&(b.setup.kd==='lv'||!A().normOn||A().normOn())?`<span class="pill ${b.setup.dir==='buy'?'pb':'ps'}">Signal: <span translate="no">${b.setup.dir.toUpperCase()}</span> · ${b.setup.st==='open'?'savdo ochiq':'zona kutilmoqda'}</span>`:'';
  const nw=b.news?`<span class="pill pw">Yangilik: <span translate="no">${esc(b.news.cur)}</span> ${b.news.m>0?b.news.m+' daqiqadan keyin':'hozir'}</span>`:'';
  const sw=b.sweep==='pdh'?'<span class="pill">Kechagi maksimum olindi</span>':b.sweep==='pdl'?'<span class="pill">Kechagi minimum olindi</span>':'';
  const ex=sw+su+nw;
  return `<li class="bi"><button type="button" class="bih" data-sym="${b.sym}"><b class="bs" translate="no">${b.sym}</b><span class="px" translate="no">${fx(b.price,b.dp)}</span><span class="bc ${b.chg>0?'up':b.chg<0?'dn':'mute'}" translate="no">${b.chg>0?'+':''}${b.chg.toFixed(2)}%</span><span class="btr" translate="no">H4 ${ar(b.tr4)} · H1 ${ar(b.tr1)}</span><span class="bpos mute">${pos}</span>${dir}</button>${ex?`<div class="bits">${ex}</div>`:''}</li>`;
 }
 function ideaHTML(i){
  const z=i.mk?null:i.el&&i.eh?`${fx(i.el,i.dp)}–${fx(i.eh,i.dp)}`:fx(i.e,i.dp);
  return `<li class="idea"><a href="#signallar"><b class="ids" translate="no">${i.sym} <span class="${i.dir==='buy'?'up':'dn'}">${String(i.dir).toUpperCase()}</span></b><span class="pill ${i.st==='open'?'pb':''}">${i.st!=='open'?'Kutilmoqda':i.lk!=null&&i.fl&&i.fl.tp1?'Foyda qulflangan':'Savdo ochiq'}</span><span class="idl2 mute"><span class="nw">${!i.pl?'Eski qoida':i.kd==='lv'?'⭐ Kuchli signal':'Oddiy signal'}</span><span> · </span>${i.pl&&A().accChip?A().accChip({e:i.e,sl:i.sl0!=null?i.sl0:i.sl,t1:i.t1,mode:i.src==='scalp'?'scalp':'swing',sym:i.sym,mkt:!!i.mk,eng:i.eng,pl:i.pl,kd:i.kd}):''}${z?`<span class="nw">Zona <span translate="no">${z}</span> ·</span>`:`<span class="nw">Kirish <span translate="no">${fx(i.e,i.dp)}</span> (darhol)<span> ·</span></span>`} <span class="nw">SL <span translate="no">${fx(i.sl,i.dp)}</span> ·</span> ${i.pl?`${i.lk!=null&&!(i.fl&&i.fl.tp1)?`<span class="nw">Qulf <span translate="no">${fx(i.t1,i.dp)}</span> ·</span> `:''}<span class="nw">Nishon <span translate="no">${fx(i.t3,i.dp)}</span></span>`:`<span class="nw">TP1 <span translate="no">${fx(i.t1,i.dp)}</span></span>`}</span></a></li>`;
 }
 function render(){
  const box=el('today');if(!box)return;
  if(!A().SRV){box.innerHTML='<section class="card"><p class="mute">Bu sahifa serverda (Railway) ishlaydi.</p></section>';return}
  const d=T.d;if(!d){box.innerHTML=`<section class="card"><p class="mute">${T.err?esc(T.err):'Yuklanmoqda…'}</p></section>`;return}
  const nx=d.next?`<p class="tnx">Keyingi kuchli yangilik: <b translate="no">${esc(d.next.cur)} · ${esc(d.next.title)}</b> — ${wh(d.next.t)}, <span>${inT(d.next.t)}</span></p>`:'<p class="tnx">Yaqin kunlarda kuchli yangilik yoʻq.</p>';
  const evs=d.events.filter(e=>!e.done||Date.now()-e.t<12*36e5);
  const nowC=`<section class="card tnow o1"><div class="fh"><h3>Hozir</h3><span class="pill">${esc(d.ses?d.ses.label:'')}</span></div><div id="tdsig"></div>${nx}<p class="mute">Kuchli yangilikdan 60 daqiqa oldin va 30 daqiqa keyin robot yangi signal bermaydi — bu vaqtda savdo xavfli.</p>${d.newsErr?`<p class="mute">${esc(d.newsErr)}</p>`:''}</section>`,
  newsC=`<section class="card o2"><div class="fh"><h3>Oltinga taʼsir qiladigan yangiliklar</h3><span class="mute">${evs.length} ta</span></div>${evs.length?`<ul class="evl">${evs.map(evHTML).join('')}</ul>`:'<p class="mute">Bugun va ertaga muhim yangilik yoʻq.</p>'}<p class="mute">Ssenariy — yangilik qaysi tomonga itarishi mumkinligi. Bozor baʼzan teskari reaksiya beradi: chiqqandan keyin narx tasdiqlashini kuting.</p></section>`,
  dirC=`<section class="card o3"><div class="fh"><h3>Oltin: kun yoʻnalishi</h3><a href="#asosiy" class="mute">⭐ Kuchli darajalar</a></div>${d.bias.length?`<div class="bhd" aria-hidden="true"><span>Juftlik</span><span>Narx</span><span>Kun</span><span>Trend</span><span>Diapazon</span><span>Yoʻnalish</span></div><ul class="bil">${d.bias.map(biasHTML).join('')}</ul>`:'<p class="mute">Maʼlumot kutilmoqda.</p>'}<p class="mute">Yoʻnalish — H4 va H1 dagi EMA 20/50 trendi bir xil boʻlsa BUY yoki SELL, boʻlmasa «aralash». Bu kirish signali emas: kirishni robot signali beradi.</p></section>`,
  trC=`<section class="card o4"><div class="fh"><h3>Robotning ochiq savdolari</h3><a href="#signallar" class="mute">Hammasi</a></div>${d.ideas.length?`<ul class="idl">${d.ideas.slice(0,5).map(ideaHTML).join('')}</ul>${d.ideas.length>5?`<p class="mute">Yana ${d.ideas.length-5} ta — «Signallar tahlili»da.</p>`:''}`:'<p class="mute">Hozir ochiq savdo yoʻq. Signal chiqishi bilan shu yerda va Telegramda koʻrinadi.</p>'}</section>`;
  box.innerHTML=`<div class="tdc">${nowC}${dirC}</div><div class="tdc">${newsC}${trC}</div>`;
  if(window.sigToday)window.sigToday();
 }
 async function load(){
  if(T.busy||!A().SRV)return;T.busy=true;
  try{const r=await A().auCall('today');if(!r.ok)throw r;T.d=r;T.err=''}catch(e){T.err=A().auErr?A().auErr(e):'Xato'}finally{T.busy=false}
  render();
 }
 window.todayRender=function(){render();load();clearInterval(T.timer);T.timer=setInterval(()=>{if(A().S.tab!=='bugun'){clearInterval(T.timer);return}if(!document.hidden)load()},6e4)};
 document.addEventListener('click',e=>{const b=e.target.closest('#today .bih');if(!b)return;const s=el('sym');if(s){s.value=b.dataset.sym;s.dispatchEvent(new Event('change',{bubbles:true}))}location.hash='#asosiy'});
 if(A().S&&A().S.tab==='bugun')window.todayRender();
})();
