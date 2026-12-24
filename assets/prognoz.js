/* «Prognoz» sahifasi (v52): zona, sham yopilishi, darajaga yetish ehtimoli, soatlar boʻyicha harakat, yoʻnalish va prognoz aniqligi.
   Hisob — assets/forecast.js (FC). Server modelni va tekshiruv natijalarini beradi (RPC «forecast»), zona va ehtimollar esa shu yerda jonli narxda hisoblanadi.
   Serversiz nusxada (GitHub Pages) model brauzerning oʻzida Twelve Data dan olingan 5000 ta M15 shamda moslanadi. */
(function(){
 'use strict';
 const A=()=>window.APP||{},el=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const LSG=(k,d)=>{try{const v=localStorage.getItem('aitt_'+k);return v==null?d:v}catch(e){return d}},LSS=(k,v)=>{try{localStorage.setItem('aitt_'+k,v)}catch(e){}};
 const P={sym:'',d:null,px:null,pt:0,err:'',busy:false,at:0,h:+LSG('fch',4)||4,per:LSG('fcper','y5'),own:'',t:null,tk:null,loc:null,tick:false};
 if(![1,4,24].includes(P.h))P.h=4;if(!['y5','d30','live'].includes(P.per))P.per='y5';
 /* 5 yillik sinov (2022-yanvar … 2026-dekabr, oltin): har oy model oldingi 20 000 shamda moslangan, prognozlar u koʻrmagan oyda tekshirilgan — research/forecast/README.md.
    z: [n, 50% ushladi, 80%, 90%]; lv: [n, toʻgʻri, ishonchli, shundan toʻgʻri]; c — sham; d — yoʻnalish [n, toʻgʻri] (koʻrilmagan choraklar) */
 const Y5={XAUUSD:{z:{1:[27796,13810,22144,25025],4:[24018,11664,19154,21618],24:[22844,11874,18641,20696]},lv:{1:[213453,189897,161344,155807],4:[185100,152880,110074,103476],24:[175546,136408,86641,78756]},c:{H4:[20326,15429,8348,7677],D1:[26640,20357,9669,9259],W1:[27580,21329,11564,10912]},d:{1:[27896,14394],4:[24119,12494]}}};
 const I=()=>(window.LAB&&LAB.INS[P.sym])||{dp:2,pip:.1},fx=v=>v==null||!isFinite(v)?'—':(+v).toLocaleString('en-US',{minimumFractionDigits:I().dp,maximumFractionDigits:I().dp});
 const pips=d=>{const i=I(),x=Math.abs(d);return i.pt?`${x.toLocaleString('en-US',{maximumFractionDigits:0})} punkt`:`${Math.round(x/(i.pip||.1)).toLocaleString('en-US')} pips`};
 const hm=t=>{const d=new Date(t*1e3);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')},MON=['yan','fev','mar','apr','may','iyn','iyl','avg','sen','okt','noy','dek'];
 const when=t=>{const d=new Date(t*1e3),n=new Date();return d.toDateString()===n.toDateString()?hm(t):`${d.getDate()}-${MON[d.getMonth()]} ${hm(t)}`};
 const pc=p=>p>=.995?'99%':p<=.005?'1%':Math.round(p*100)+'%',left=s=>{const m=Math.max(1,Math.round(s/60)),h=Math.floor(m/60),d=Math.floor(h/24);return d>=1?`${d} kun ${h%24} soat`:h>=1?(m%60?`${h} soat ${m%60} daqiqa`:`${h} soat`):`${m} daqiqa`};
 const loc=s=>window.I18N?I18N.t(s):s;   // SVG ichidagi matn (translate=no)
 const now=()=>Date.now()/1e3,set=(id,h)=>{const e=el(id);if(e&&e._h!==h){e._h=h;e.innerHTML=h}},txt=(id,s)=>{const e=el(id);if(e&&e._t!==s){e._t=s;e.textContent=s}},hide=(id,v)=>{const e=el(id);if(e&&e.hidden!==!!v)e.hidden=!!v};
 const FCm=()=>{const d=P.d;if(!d||!d.m||P.px==null)return null;return FC.make(d.m,d.st,now(),P.px,d.evs||(d.evs=FC.evs(d.ev)))};

 /* ---------- maʼlumot ---------- */
 async function load(force){
  const a=A(),s=a.sym?a.sym():'XAUUSD';if(P.busy){if(s!==P.sym)P.again=true;return}if(s!==P.sym){P.sym=s;P.d=null;P.px=null;P.err='';P.at=0;P.own='';const q=el('fcin');if(q)q.value='';render()}
  if(!force&&P.d&&Date.now()-P.at<(P.err?15e3:55e3))return;P.busy=true;
  try{
   if(a.SRV){const r=await a.auCall('forecast',{sym:s});if(!r.ok)throw r;if(s!==P.sym)return;r.evs=null;P.d=r;if(P.px==null||Date.now()-P.pt>2e4)P.px=r.px}
   else{const r=await local(s);if(s!==P.sym)return;P.d=r;P.px=r.px}
   P.err='';P.at=Date.now();
  }catch(e){P.err=e&&e.err==='src'?'Bu instrument uchun prognoz yoʻq: uzun narx tarixi OANDA yoki Bitstamp dan olinadi.':e&&e.err==='calc'?'Prognoz modeli tayyorlanmoqda — bir daqiqadan keyin yana urinib koʻring.':e&&e.err==='key'?'Prognoz uchun ⚙ Sozlamada bepul Twelve Data API kalitini kiriting.':a.auErr&&e&&e.err?a.auErr(e):'Prognoz olinmadi — internetni tekshiring.';P.at=Date.now()}
  finally{P.busy=false}
  render();if(P.again){P.again=false;load(true)}
 }
 /* serversiz: 5000 ta M15 sham → model, oxirgi 14 kun qayta sinovi */
 async function local(s){
  const a=A(),tds=window.LAB&&LAB.TD[s];if(!tds)throw{err:'src'};if(!a.hasKey||!a.hasKey())throw{err:'key'};
  let L=P.loc;if(!L||L.sym!==s||Date.now()-L.at>6*36e5){
   const r=await a.td('time_series',{symbol:tds,interval:'15min',outputsize:5000,timezone:'UTC'}),B=LAB.clean(a.objBars(r.values||[]),900,tds,!!I().c),C=B.filter(b=>b.t+900<=now()),m=FC.fit(C,s);if(!m)throw{err:'calc'};
   const i=C.findIndex(b=>b.t>=now()-14*86400);let rep=null;if(i>=FC.MINB){const m0=FC.fit(C.slice(0,i),s);if(m0){const R=await FC.replay(C,m0,C[i].t,{rn:I().rn});rep={from:C[i].t,to:C[C.length-1].t,s:FC.tally(R)}}}
   L=P.loc={sym:s,at:Date.now(),m,rep,B};
  }
  const x=a.bars('M15'),nb=x&&x.bars?x.bars:[],B=L.B.filter(b=>!nb.length||b.t<nb[0].t).concat(nb),C=B.filter(b=>b.t+900<=now()),st=FC.state(L.m,C),o={},g=t=>{const y=a.bars(t);return y&&y.bars||null};
  for(const tf of['H1','H4','D1','W1']){const k=FC.candle(tf,B,now());if(k)o[tf]=k.o}
  const dir={},H1=g('H1'),H4=g('H4'),D1=g('D1');if(FC.DW[s]&&H1&&H4&&D1&&C.length>461){const X=FC.dirX(C,L.m,st,{h1:TREND.dirOf(H1,3600,now()),h4:TREND.dirOf(H4,14400,now()),d1:TREND.dirOf(D1,86400,now())});for(const h of[1,4])dir[h]=FC.dirP(s,h,X)}
  return{ok:true,sym:s,m:L.m,st,px:B[B.length-1].c,x:FC.dayHL(B,now()),o,dir,ev:[],b:B.slice(-110).map(b=>[b.t,b.c]),rep:L.rep,live:null};
 }
 async function tick(){   // jonli narx: sahifa ochiq turganda har 3 soniyada
  const a=A();if(P.tick||document.hidden||!P.d)return;
  if(!a.SRV){const x=a.bars('M15');if(x&&x.bars&&x.bars.length){P.px=x.bars[x.bars.length-1].c;P.pt=Date.now()}live();return}
  P.tick=true;try{const r=await fetch('/api/tick?s='+encodeURIComponent(LAB.TD[P.sym]||''),{cache:'no-store',credentials:'same-origin'}),j=r.ok?await r.json():null;if(j&&j.ok&&isFinite(j.p)){P.px=j.p;P.pt=Date.now()}}catch(e){}finally{P.tick=false}
  live();
 }

 /* ---------- grafik: oxirgi soatlar va kelajak konusi ---------- */
 const G={};
 function cone(f){
  const box=el('fcc');if(!box)return;const W=Math.max(300,Math.round(box.clientWidth||340)),Hh=W<520?230:280,h=P.h,n0=now(),T=n0+h*3600,back=(h===1?3:h===4?9:26)*3600,R=Math.max(54,Math.round(fx(P.px).length*6.4)+8),L=6,top=12,bot=24;
  const hist=(P.d.b||[]).filter(b=>b[0]>=n0-back-900).map(b=>[Math.min(b[0]+900,n0),b[1]]);hist.push([n0,P.px]);
  const xn=L+(W-L-R)*.42,X=t=>t<=n0?L+(xn-L)*(1-(n0-t)/back):xn+(W-R-xn)*(t-n0)/(T-n0),N=24,pts=[];
  for(let i=0;i<=N;i++){const t=n0+(T-n0)*Math.pow(i/N,1.35),z=i?[.5,.8,.9].map(p=>f.zone(t,p)):[[P.px,P.px],[P.px,P.px],[P.px,P.px]];pts.push([t,z.map((q,k)=>q||(pts.length?pts[pts.length-1][1][k]:[P.px,P.px]))])}
  const E=pts[N][1];let lo=E[2][0],hi=E[2][1];for(const q of hist){if(q[1]<lo)lo=q[1];if(q[1]>hi)hi=q[1]}const pd=(hi-lo)*.06||1;lo-=pd;hi+=pd;
  const Y=v=>top+(Hh-top-bot)*(1-(v-lo)/(hi-lo)),q=v=>v.toFixed(1),band=k=>'M'+pts.map(p=>q(X(p[0]))+' '+q(Y(p[1][k][1]))).join('L')+'L'+pts.slice().reverse().map(p=>q(X(p[0]))+' '+q(Y(p[1][k][0]))).join('L')+'Z';
  const lab=(v,c,t)=>`<text x="${W-R+6}" y="${q(Math.max(top+4,Math.min(Hh-bot-2,Y(v)))+4)}" class="${c}">${t||fx(v)}</text>`,g=[];
  g.push(`<path class="b90" d="${band(2)}"/><path class="b80" d="${band(1)}"/><path class="b50" d="${band(0)}"/>`);
  for(const e of P.d.ev||[]){const t=e.t/1e3;if(t>n0&&t<T)g.push(`<line class="nw" x1="${q(X(t))}" x2="${q(X(t))}" y1="${top}" y2="${Hh-bot}"/><circle class="nwd" cx="${q(X(t))}" cy="${top}" r="3.5"/>`)}
  g.push(`<line class="now" x1="${q(xn)}" x2="${q(xn)}" y1="${top}" y2="${Hh-bot}"/><path class="px" d="M${hist.map(p=>q(X(p[0]))+' '+q(Y(p[1]))).join('L')}"/><circle class="pd" cx="${q(xn)}" cy="${q(Y(P.px))}" r="4.5"/>`);
  /* yorliqlar bir-biriga tegmasin: 80% chegaralari va joriy narx */
  let y1=Y(E[1][1]),y0=Y(E[1][0]);g.push(lab(E[1][1],'t80'),lab(E[1][0],'t80'));if(y0-y1>34)g.push(lab(P.px,'tpx'));
  const ax=[[L,n0-back,'start'],[xn,n0,'middle'],[W-R,T,'end']];for(const[x,t,an]of ax)g.push(`<text x="${q(x)}" y="${Hh-6}" text-anchor="${an}" class="tax">${h===24&&t!==n0?loc(when(t)):hm(t)}</text>`);
  Object.assign(G,{X,Y,xn,W,Hh,R,T,n0,top,bot,f});
  set('fcc',`<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}" role="img" aria-label="${loc('Prognoz konusi')}" translate="no">${g.join('')}<g id="fcx" class="fcx" hidden></g></svg><figcaption class="fckey"><span><i class="k50"></i>50%</span><span><i class="k80"></i>80%</span><span><i class="k90"></i>90%</span>${(P.d.ev||[]).some(e=>e.t/1e3>n0&&e.t/1e3<T)?'<span><i class="knw"></i>kuchli yangilik</span>':''}</figcaption>`);
 }
 function cross(ev){   // barmoq yoki sichqoncha bilan: shu vaqtdagi 80% zona
  const s=el('fcc')&&el('fcc').querySelector('svg'),x=el('fcx');if(!s||!x||!G.f)return;const r=s.getBoundingClientRect(),px=(ev.clientX-r.left)*G.W/r.width;if(px<=G.xn+4||px>G.W-G.R){x.setAttribute('hidden','');return}
  const t=G.n0+(G.T-G.n0)*(px-G.xn)/(G.W-G.R-G.xn),z=G.f.zone(t,.8);if(!z)return;const y1=G.Y(z[1]),y0=G.Y(z[0]),tx=Math.min(G.W-G.R-2,Math.max(G.xn+2,px)),an=px>(G.xn+G.W-G.R)/2?'end':'start',dx=an==='end'?-8:8;
  x.innerHTML=`<line x1="${tx}" x2="${tx}" y1="${G.top}" y2="${G.Hh-G.bot}"/><circle cx="${tx}" cy="${y1}" r="3.5"/><circle cx="${tx}" cy="${y0}" r="3.5"/><text x="${tx+dx}" y="${G.top+12}" text-anchor="${an}">${loc(when(t))}</text><text x="${tx+dx}" y="${G.top+28}" text-anchor="${an}">${fx(z[0])}–${fx(z[1])}</text>`;x.removeAttribute('hidden');
 }

 /* ---------- boʻlimlar ---------- */
 const TFN={H1:'1 soatlik sham',H4:'4 soatlik sham',D1:'Kunlik sham',W1:'Haftalik sham'};
 function candles(f){
  const o=P.d.o||{},t=now(),R=[];
  for(const tf of['H1','H4','D1','W1']){if(o[tf]==null)continue;const T=FC.cStart(tf,t)+FC.CSEC[tf];if(T-t<120)continue;const p=f.up(o[tf],T),up=p>=.5,q=up?p:1-p;
   R.push(`<li><div class="fkh"><b><span translate="no">${tf}</span> <span class="mute">${TFN[tf]}</span></b><b class="${up?'buy':'sell'}">${up?'▲':'▼'} <span>${up?'yashil':'qizil'} ${pc(q)}</span></b></div><div class="fkb ${up?'up':'dn'}" aria-hidden="true"><i style="width:${(q*100).toFixed(0)}%"></i></div><p class="mute"><span>Ochilish ${fx(o[tf])}</span> · <span>yopilishiga ${left(T-t)}</span></p></li>`)}
  set('fck',R.join('')||'<li class="mute">Bozor yopiq.</li>');
 }
 const LN={dh:'Bugungi High',dl:'Bugungi Low',ph:'Kechagi High',pl:'Kechagi Low'};
 function cell(p){return p==null?'<td>—</td>':`<td class="fcp-c" style="--p:${Math.round(p*100)}%">${pc(p)}</td>`}
 function levels(f){
  const x=P.d.x||{},px=P.px,L=[],add=(p,n)=>{if(p!=null&&isFinite(p)&&Math.abs(p/px-1)>2e-5&&!L.some(q=>Math.abs(q.p-p)<(I().pip||.1)*5))L.push({p,n})},rn=I().rn||0;
  add(x.h,LN.dh);add(x.l,LN.dl);add(x.ph,LN.ph);add(x.pl,LN.pl);if(rn)for(const k of[2,10]){const g=rn*k;add(Math.ceil(px/g+1e-9)*g,'Yaxlit narx');add(Math.floor(px/g-1e-9)*g,'Yaxlit narx')}
  {const q=el('fcin'),g=rn*2;if(q&&g)q.placeholder=fx(Math.round(px/g)*g)}
  const T=[1,4,24].map(h=>now()+h*3600),ok=[1,4,24].map((h,i)=>f.sig(T[i]).k>=h*4*.6),row=q=>`<tr><th scope="row"><span class="lvp" translate="no">${fx(q.p)}</span><small>${q.n}</small></th>${T.map((t,i)=>cell(ok[i]?f.reach(q.p,t):null)).join('')}</tr>`;
  L.sort((a,b)=>b.p-a.p);const up=L.filter(q=>q.p>px),dn=L.filter(q=>q.p<px);
  set('fclv',up.map(row).join('')+`<tr class="fcn"><th scope="row"><span class="lvp" translate="no">${fx(px)}</span><small>Hozirgi narx</small></th><td></td><td></td><td></td></tr>`+dn.map(row).join(''));
  const v=parseFloat(String(P.own).replace(/[\s,]/g,''));
  if(!(v>0)){txt('fcir','Istalgan narxni yozing — masalan TP yoki SL darajangizni.');return}
  if(Math.abs(v/px-1)>.25){txt('fcir','Bu narx hozirgi narxdan juda uzoq — raqamni tekshiring.');return}
  txt('fcir',`${fx(v)} ga yetish ehtimoli: ${T.map((t,i)=>ok[i]?`${[1,4,24][i]} soatda ${pc(f.reach(v,t))}`:'').filter(Boolean).join(', ')}.`);
 }
 function hours(f){
  const n0=now(),h0=Math.floor(n0/3600)*3600,B=[];for(let i=0;i<24;i++){const a=h0+i*3600,v=f.hour(a,a+3600);B.push([a,v,(P.d.ev||[]).some(e=>e.t/1e3>=a&&e.t/1e3<a+3600)])}
  const mx=Math.max(...B.map(b=>b[1]));if(!(mx>0)){set('fch24','<p class="mute">Keyingi 24 soatda bozor yopiq.</p>');txt('fchs','');return}
  const srt=B.slice(1).sort((a,b)=>b[1]-a[1]),tp=new Set(srt.slice(0,3).map(b=>b[0]));
  set('fch24',`<div class="fhb" role="img" aria-label="${loc('Soatlar boʻyicha kutilgan harakat')}" translate="no">${B.map((b,i)=>`<div class="${tp.has(b[0])?'tp':''}${b[1]?'':' cl'}" title="${hm(b[0])} · ${b[1]?pips(b[1]):'—'}"><i style="height:${Math.max(3,b[1]/mx*100).toFixed(0)}%"></i>${b[2]?'<em></em>':''}<span>${i%6===0?hm(b[0]):''}</span></div>`).join('')}</div>`);
  const t3=srt.slice(0,3).sort((a,b)=>a[0]-b[0]);txt('fchs',`Eng harakatli soatlar: ${t3.map(b=>`${hm(b[0])} (≈${pips(b[1])})`).join(', ')}.`);
 }
 function direction(){
  const d=P.d.dir||{},R=[];for(const h of[1,4]){const p=d[h];if(p==null)continue;const up=p>=.5,q=Math.max(p,1-p);R.push(`<li><span>Keyingi ${h} soat</span><b class="${up?'buy':'sell'}">${up?'▲':'▼'} <span>${up?'yuqoriga':'pastga'} ${(q*100).toFixed(0)}%</span></b></li>`)}
  hide('fcdc',!R.length);set('fcd',R.join(''));
 }
 const rate=(a,b)=>!b?'<td>—</td>':b<20?`<td>${a} / ${b}</td>`:`<td>${(a/b*100).toFixed(1)}%</td>`;
 function accuracy(){
  const y=Y5[P.sym],rp=P.d.rep,lv=P.d.live;let per=P.per;if(per==='y5'&&!y)per='d30';for(const b of el('fcper').children){const k=b.dataset.p;b.setAttribute('aria-pressed',String(k===per));if(k==='d30')b.textContent=A().SRV?'30 kun':'14 kun';b.hidden=k==='y5'?!y:k==='live'?!A().SRV:false}
  const s=per==='y5'?y:per==='d30'?rp&&rp.s:lv&&lv.all;
  txt('fcpd',per==='y5'?'2022-yil yanvar — 2026-yil dekabr, oltin. Model har oy faqat oldingi shamlarda moslandi va oʻzi koʻrmagan keyingi oyda tekshirildi: 27,916 prognoz.':per==='d30'?(rp?`Qayta sinov: ${when(rp.from).split(' ')[0]} dan beri har soat boshidagi prognoz, model shu davrni koʻrmagan (${rp.s.n} ta).`:'Qayta sinov hali tayyor emas.'):lv&&lv.all&&lv.all.n?`Jonli: ${lv.all.n} ta prognoz oldindan yozib qoʻyilgan va keyin haqiqiy narx bilan tekshirilgan. Yozuvlar oʻzgartirilmaydi.`:'Jonli hisob hozirgina boshlandi: har soat boshida prognoz yoziladi va muddati oʻtgach tekshiriladi.');
  if(!s||!s.z){set('fcac','');set('fcac2','');return}
  const H=[1,4,24],Z=k=>H.map(h=>rate(s.z[h][k],s.z[h][0])).join('');
  set('fcac',`<thead><tr><th scope="col">Prognoz</th><th scope="col">1 soat</th><th scope="col">4 soat</th><th scope="col">24 soat</th></tr></thead><tbody><tr class="hi"><th scope="row">80% zona<small>narx zonadan chiqmadi</small></th>${Z(2)}</tr><tr><th scope="row">90% zona<small>narx zonadan chiqmadi</small></th>${Z(3)}</tr><tr class="hi"><th scope="row">Narx darajasi<small>«yetadi / yetmaydi», ishonch 80%+</small></th>${H.map(h=>rate(s.lv[h][3],s.lv[h][2])).join('')}</tr>${s.d&&H.some(h=>s.d[h]&&s.d[h][0])?`<tr><th scope="row">Yoʻnalish<small>yuqoriga / pastga</small></th>${H.map(h=>s.d[h]?rate(s.d[h][1],s.d[h][0]):'<td>—</td>').join('')}</tr>`:''}</tbody>`);
  set('fcac2',`<thead><tr><th scope="col">Sham rangi</th><th scope="col">H4</th><th scope="col">D1</th><th scope="col">W1</th></tr></thead><tbody><tr class="hi"><th scope="row">Hamma prognoz</th>${['H4','D1','W1'].map(k=>rate(s.c[k][1],s.c[k][0])).join('')}</tr><tr><th scope="row">Ishonch 80%+</th>${['H4','D1','W1'].map(k=>rate(s.c[k][3],s.c[k][2])).join('')}</tr></tbody>`);
 }
 function journal(){
  const lv=P.d.live,h=P.h,L=(lv&&lv.last||[]).filter(x=>x.z&&x.z[h]).slice(0,10);hide('fcjw',!L.length);if(!L.length)return;
  set('fcj',L.map(x=>{const w=x.z[h][1],a=x.px*Math.exp(-w),b=x.px*Math.exp(w),r=x.r&&x.r[h],T=x.t+h*3600,ok=r?FC.zHit(x,x.r,h,1)>0:null;
   return `<li><span class="fjt">${when(x.t)}</span><span class="fjz" translate="no">${fx(a)}–${fx(b)}</span><span class="${ok==null?'mute':ok?'buy':'sell'}">${ok==null?`⏳ <span>${hm(T)} da tekshiriladi</span>`:ok?'✓ <span>ushladi</span>':'✗ <span>chiqib ketdi</span>'}</span></li>`}).join(''));
 }
 function main(f){
  const h=P.h,T=now()+h*3600,r=f.sig(T),z=f.zone(T,.8);for(const b of el('fchz').children)b.setAttribute('aria-pressed',String(+b.dataset.h===h));
  hide('fcz',!z);hide('fcc',!z);hide('fcb',!z);hide('fcst',!!z);
  if(!z){txt('fcst','Bu muddatda bozor yopiq. Prognoz bozor ochilganda davom etadi.');hide('fcnw',true);return}
  txt('fczt',`${when(T)} gacha narx 80% ehtimol bilan shu zonadan chiqmaydi`);txt('fclo',fx(z[0]));txt('fchi',fx(z[1]));txt('fczp',`Hozirgi narxdan ±${pips(z[1]-P.px)}`+(r.k<h*4*.6?' · bozor shu oraliqda yopiladi':''));
  {const y=Y5[P.sym],q=y?y.z[h]:P.d.rep&&P.d.rep.s.z[h];txt('fczq',q&&q[0]>=20?(y?`Tekshirilgan: 5 yilda ${q[0].toLocaleString('en-US')} ta shunday prognozning ${(q[2]/q[0]*100).toFixed(1)}% i toʻgʻri chiqqan`:`Tekshirilgan: ${A().SRV?30:14} kunda ${q[0]} ta shunday prognozning ${(q[2]/q[0]*100).toFixed(1)}% i toʻgʻri chiqqan`):'');hide('fczq',!(q&&q[0]>=20));const e=el('fczq');if(e&&q&&q[0])e.classList.toggle('lo',q[2]/q[0]<.76)}
  set('fcb',[.5,.8,.9].map(p=>{const q=f.zone(T,p);return `<div${p===.8?' class="on"':''}><dt>${p*100}%</dt><dd translate="no">${fx(q[0])}–${fx(q[1])}</dd></div>`}).join(''));
  const nw=(P.d.ev||[]).filter(e=>e.t/1e3>now()&&e.t/1e3<T);hide('fcnw',!nw.length);if(nw.length)set('fcnw',`<span>Shu vaqt ichida kuchli yangilik bor</span>: <b translate="no">${esc(nw[0].cur)} · ${esc(nw[0].title)}</b>, <span>${when(nw[0].t/1e3)}</span>. <span>Zona shuning uchun kengroq.</span>`);
  cone(f);
 }
 let lastDraw=0;
 function live(){   // narx oʻzgarganda: 2 soniyada koʻpi bilan bir marta
  if(!vis())return mini();if(Date.now()-lastDraw<1500)return;lastDraw=Date.now();txt('fcpx',P.px==null?'—':fx(P.px));const f=FCm();if(!f)return;main(f);candles(f);levels(f);
 }
 const vis=()=>!!(el('v-prognoz')&&!el('v-prognoz').hidden);
 function render(){
  mini();if(!vis())return;txt('fcpx',P.px==null?'—':fx(P.px));
  const f=FCm(),ok=!!f;for(const id of['fcz','fcc','fcb'])hide(id,!ok);for(const c of document.querySelectorAll('#v-prognoz .fcdep'))c.hidden=!ok;
  if(!ok){hide('fcst',false);hide('fcnw',true);txt('fcst',P.err||'Prognoz hisoblanmoqda…');return}
  main(f);candles(f);levels(f);hours(f);direction();accuracy();journal();txt('fcup',`Yangilandi ${hm(P.at/1e3)}. Har soat boshida yangi prognoz yoziladi va keyin tekshiriladi.`);
 }
 /* Day trade sahifasidagi qisqa qator */
 function mini(){
  const e=el('fcmini');if(!e)return;const f=P.d&&P.sym===(A().sym&&A().sym())?FCm():null,T=now()+4*3600,z=f&&f.zone(T,.8);e.hidden=!z;if(!z)return;
  const o=P.d.o||{},Td=FC.cStart('D1',now())+86400;let pd=o.D1!=null&&Td-now()>7200?f.up(o.D1,Td):null;if(pd!=null&&Math.max(pd,1-pd)>=.97)pd=null;   // kun tugashiga oz qolganda yoki natija deyarli aniq boʻlsa («99%») koʻrsatilmaydi — foydasi yoʻq
  set('fcmini',`<span class="fmh"><b>Prognoz</b><span class="mute">keyingi 4 soat</span></span><span class="fmz"><b class="n" translate="no">${fx(z[0])}–${fx(z[1])}</b><span class="mute">80% ehtimol: narx shu zonada qoladi</span></span>${pd==null?'':`<span class="fmd"><b class="${pd>=.5?'buy':'sell'}">${pd>=.5?'▲':'▼'} <span>${pc(Math.max(pd,1-pd))}</span></b><span class="mute">${pd>=.5?'kunlik sham yashil yopiladi':'kunlik sham qizil yopiladi'}</span></span>`}`);
 }
 /* signal kartasi uchun: darajalarga h soat ichida yetish ehtimoli, % (model shu instrument uchun yuklangan boʻlsa) */
 window.prognozReach=(L,h)=>{if(!(h>.1))return null;const f=P.d&&P.sym===(A().sym&&A().sym())?FCm():null;if(!f)return null;const T=now()+h*3600;if(f.sig(T).k<h*4*.5)return null;return L.filter(v=>v!=null&&isFinite(v)).map(v=>Math.max(1,Math.min(99,Math.round(f.reach(v,T)*100))))};
 /* ---------- ishga tushirish ---------- */
 window.prognozOpen=function(){load(!P.d);render();clearInterval(P.t);clearInterval(P.tk);P.t=setInterval(()=>{if(!vis()){clearInterval(P.t);clearInterval(P.tk);P.t=P.tk=null;return}if(!document.hidden)load()},15e3);P.tk=setInterval(tick,3e3)};
 window.prognozMini=function(){if(vis())return;if(!P.d||P.sym!==A().sym()||Date.now()-P.at>3*60e3)load(true);else{const x=A().bars&&A().bars('M15');if(x&&x.bars&&x.bars.length&&Date.now()-P.pt>5e3)P.px=x.bars[x.bars.length-1].c;mini()}};
 const on=(id,ev,fn)=>{const e=el(id);if(e)e.addEventListener(ev,fn)};
 on('fsym','change',()=>setTimeout(()=>load(true),0));   // tanlov app.js da #sym ga koʻchiriladi
 on('fchz','click',e=>{const b=e.target.closest('button[data-h]');if(!b)return;P.h=+b.dataset.h;LSS('fch',P.h);render()});
 on('fcper','click',e=>{const b=e.target.closest('button[data-p]');if(!b)return;P.per=b.dataset.p;LSS('fcper',P.per);if(P.d)accuracy()});
 on('fcin','input',e=>{P.own=e.target.value;const f=FCm();if(f)levels(f)});
 on('fcc','pointermove',cross);on('fcc','pointerdown',cross);on('fcc','pointerleave',()=>{const x=el('fcx');if(x)x.setAttribute('hidden','')});
 let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(vis())render()},200)});
 addEventListener('langchange',()=>{if(vis())render()});
 if(A().S&&A().S.tab==='prognoz')window.prognozOpen();
})();
