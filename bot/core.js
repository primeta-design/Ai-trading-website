/* AI treyding tahlilchisi — Telegram bot yadrosi.
   Google Apps Scriptʼda har daqiqada ishlaydi (bot/gas.js orqali), sinov uchun Nodeʼda ham.
   Sayt bilan bir xil robotlar: engine.js (SMC/ICT), scalp.js (Fibonacci OTE skalp), lab.js (bal, lot, sessiya).
   E (muhit): get(url), post(url,obj) -> {code,text}; now(); load(); save(s); sig(k[,v]); cget(k); cput(k,v,sek); b64(s); log(m). */
var AITT=(function(){
'use strict';
const W=typeof window!=='undefined'?window:globalThis;
const IV={M1:'1min',M15:'15min',H1:'1h',H4:'4h'},OUT={M1:600,M15:500,H1:400,H4:260},PER={M1:60,M15:900,H1:3600,H4:14400};
const MON=['yan','fev','mar','apr','may','iyn','iyl','avg','sen','okt','noy','dek'],WDN={Mon:'Dushanba',Tue:'Seshanba',Wed:'Chorshanba',Thu:'Payshanba',Fri:'Juma',Sat:'Shanba',Sun:'Yakshanba'};
const D=d=>d==='buy'?'BUY':d==='sell'?'SELL':'—';
const SST={wait:'OTE ga qaytishi kutilmoqda',zone:'narx OTE zonasida',go:'kirish',pending:'limit order',late:'kech qoldi',invalid:'bekor boʻldi'};

function cfgOf(E,raw){
 raw=String(raw||'').trim();if(!raw)return null;
 try{const j=JSON.parse(E.b64(raw.replace(/^AITT1:/,'')));return j&&j.v===1&&j.td&&j.tg&&j.code?j:null}catch(e){return null}
}

function run(E,raw){
 const L=W.LAB,SMC=W.SMC,SC=W.SCALP,C=cfgOf(E,raw);
 if(!L||!SMC||!SC){E.log('Robot kodi yuklanmadi.');return{ok:false,why:'code'}}
 if(!C){E.log('AITT_BOT sozlamasi yoʻq yoki notoʻgʻri — saytdagi «Kalit matnini nusxalash» bilan qayta oling.');return{ok:false,why:'cfg'}}
 const now=E.now(),S=E.load()||{};
 S.sent=S.sent||{};S.tr=S.tr||[];S.ov=S.ov||{};S.st=S.st||{};S.day=S.day||{};S.cnt=S.cnt||{};
 const TG='https://api.telegram.org/bot'+C.tg,out=[];
 const send=t=>{if(!S.chat)return false;let r=null;try{r=E.post(TG+'/sendMessage',{chat_id:S.chat,text:t,disable_web_page_preview:true})}catch(e){r=null}out.push(t);return!!(r&&r.code===200)};
 const AC=L.accMk?L.accMk([]):null;
 /* Aniqlik: shu turdagi setaplarning tarixiy TP1 ulushi (ball bilan bogʻliq emas, kafolat emas) */
 const GT={A:'isbotlangan',B:'umidli, isbotlanmagan',C:'noaniq — ustunlik isbotlanmagan',D:'zaif — tarixda zarar bergan, oʻtkazib yuboring'};
 const acA=(e,sl,t1,mode,sy,mkt)=>AC?AC({e,sl,t1,mode,sym:sy,mkt}):null;
 /* tarixda ustunligi koʻrinmagan (C, D) setaplar Telegramga yuborilmaydi — faqat «hammasi» yoqilgan boʻlsa (saytdagi sozlama, kalit matniga qoʻshiladi) */
 const held=a=>!C.all&&!!a&&(a.g==='C'||a.g==='D');
 const acL=a=>a?(a.n?`🎯 Aniqlik ≈${Math.round(a.p*100)}% · daraja ${a.g} (${GT[a.g]}) — shu turdagi setaplar tarixda TP1 ga shuncha yetgan: ${a.n} savdo, spreddan keyin. Tasodifiy kirishda ≈${Math.round(a.rand*100)}%${a.be!=null?`, zararsiz boʻlish uchun ≈${Math.round(a.be*100)}%`:''}. Kafolat emas.`:`🎯 Aniqlik ≈${Math.round(a.p*100)}% · daraja ${a.g} (${GT[a.g]}) — bu instrument uchun tarixiy sinov yoʻq, foiz faqat tasodifiy kirishdan hisoblangan. Kafolat emas.`):'';
 const sym=()=>L.TD[S.ov.sym]?S.ov.sym:L.TD[C.sym]?C.sym:'XAUUSD';
 const syms=()=>{const a=[sym()];for(const k of(C.syms||[]))if(L.TD[k]&&a.indexOf(k)<0)a.push(k);return a.slice(0,3)};
 const bal=()=>+S.ov.bal>0?+S.ov.bal:+C.bal||0,rk=()=>+S.ov.risk>0?+S.ov.risk:+C.risk||1,srk=()=>+S.ov.srisk>0?+S.ov.srisk:+C.srisk||rk();
 const thr=()=>+C.thr||90,sthr=()=>Math.min(80,+C.sthr||75),usc=C.acct==='USC';
 const fm=(v,k)=>L.fmtN(v,(L.INS[k]||{dp:2}).dp);
 const money=v=>(v<0?'−':'')+(usc?'':'$')+Math.abs(v).toFixed(2)+(usc?' USC':'');
 let tzf=null;try{tzf=new Intl.DateTimeFormat('en-GB',{timeZone:C.tz||'UTC',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}catch(e){tzf=null}
 const hm=ms=>{if(tzf){try{return tzf.format(new Date(ms))}catch(e){}}const d=new Date(ms);return String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0')+' UTC'};
 const dayKey=ms=>new Date(ms).toISOString().slice(0,10),today=dayKey(now);
 if(S.day.d!==today)S.day={d:today,n:0};
 const cap=+C.cap>0?+C.cap:400;

 /* ---------- Twelve Data (kesh bilan: har sham yopilganda bir marta) ---------- */
 const stale=(tf,at,gap)=>Math.floor((now/1000-20)/PER[tf])>Math.floor((at/1000-20)/PER[tf])&&now-at>=(gap||0);
 function bars(k,tf,gap){const b=bars0(k,tf,gap);return b&&L.clean?L.clean(b,PER[tf],k):b}
 function bars0(k,tf,gap){
  const s=L.TD[k];if(!s)return null;const ck='b|'+s+'|'+tf,c=E.cget(ck);
  const have=c&&Array.isArray(c.b)?c.b.map(x=>({t:x[0],o:x[1],h:x[2],l:x[3],c:x[4]})):null;
  if(have&&!stale(tf,c.at,gap))return have;
  if((S.tdStop||0)>now||S.day.n>=cap)return have;
  let r=null;try{r=E.get('https://api.twelvedata.com/time_series?symbol='+encodeURIComponent(s)+'&interval='+IV[tf]+'&outputsize='+OUT[tf]+'&timezone=UTC&apikey='+encodeURIComponent(C.td))}catch(e){r=null}
  S.day.n++;
  let j=null;try{j=r&&JSON.parse(r.text)}catch(e){j=null}
  if(!r||r.code!==200||!j||j.status==='error'||!Array.isArray(j.values)){
   const m=String(j&&j.message||'');
   if(/credits|limit/i.test(m)||(r&&r.code===429)||(j&&+j.code===429))S.tdStop=/day|daily|kun/i.test(m)?Date.UTC(+today.slice(0,4),+today.slice(5,7)-1,+today.slice(8,10)+1):now+65e3;
   E.log('Twelve Data: '+(j&&j.code?j.code+' ':'')+(m?m.slice(0,120):'javob yoʻq'));return have;
  }
  const b=j.values.map(v=>{const t=Date.parse(String(v.datetime).replace(' ','T')+'Z')/1000;return[t,+v.open,+v.high,+v.low,+v.close]}).filter(x=>x.every(Number.isFinite)).sort((a,b2)=>a[0]-b2[0]);
  if(b.length<20)return have;
  E.cput(ck,{at:now,b},21600);
  return b.map(x=>({t:x[0],o:x[1],h:x[2],l:x[3],c:x[4]}));
 }

 /* ---------- yordamchi matnlar ---------- */
 function lotOf(k,E0,SL,T1,T2,rp,add){
  const I=L.INS[k];if(!I)return null;const q=I.q==='USD'?1:I.base?1/E0:0;if(!q)return null;
  const r=L.lotCore(E0,SL,T1,T2,{bal:bal(),rp,cs:I.cs,q,add});return r.ok?r:null;
 }
 function help(){return['Buyruqlar:','/holat — robotlar va kuzatilayotgan savdolar','/reja — bugungi reja','/kirdim — oxirgi signalni savdo sifatida kuzatish','/yopdim — kuzatishni toʻxtatish','/savdolar — kuzatilayotgan savdolar','/balans 1500 · /risk 1 · /instrument EURUSD','/pauza · /davom — signallarni toʻxtatish va yoqish','','Signallar texnik tahlil asosida, moliyaviy maslahat emas. Kirishdan oldin narxni brokerda tekshiring.'].join('\n')}
 function trendOf(A,tf){let e=null;for(const x of(A.structure||[]))if(x.tf===tf)e=x;return e?e.dir:'range'}
 const arr=d=>d==='bullish'?'↑':d==='bearish'?'↓':'↔';

 /* ---------- intraday (M15) ---------- */
 function intra(k,alerts){
  const M=bars(k,'M15'),H1=bars(k,'H1'),H4=bars(k,'H4');if(!M||!H1||!H4)return null;
  const I=L.INS[k],f=v=>fm(v,k);let A=null;try{A=L.guard?L.guard(SMC.build(M,H1,H4,f),M):SMC.build(M,H1,H4,f)}catch(e){A=null}
  if(!A)return null;A.sym=k;
  const se=L.sessAt(new Date(now),!!I.c),R=A.dir!=='none'?L.scoreCore(A,{kz:se}):null;
  const pc=M[M.length-2];
  S.st[k]={at:now,dir:A.dir,sc:R?R.sc:null,state:A.state,el:A.el,eh:A.eh,sl:A.sl,t1:A.t1,t2:A.t2,px:A.price,pc:pc.c,pt:pc.t,wait:A.wait||'',model:A.model||''};
  if(alerts&&R&&!S.paused&&(A.state==='wait'||A.state==='in')&&A.st!=null){
   const key='i|'+k+'|'+A.dir+'|'+A.st,E0=(A.el+A.eh)/2;
   if(R.sc>=thr()&&!S.sent[key]){
    S.sent[key]=now;const a0=acA(E0,A.sl,A.t1,'swing',k,A.state==='in');
    if(held(a0)){S.sent['h'+key]=now;E.log(`${k}: signal yuborilmadi — ustunligi isbotlanmagan (daraja ${a0.g}).`)}else{const lo=lotOf(k,E0,A.sl,A.t1,A.t2,rk(),0),rr=Math.abs(A.t1-E0)/Math.abs(E0-A.sl);
    send([`🔔 ${k} ${D(A.dir)} — bal ${R.sc}/100 (Intraday M15)`,acL(a0),`Kirish zonasi: ${f(A.el)}–${f(A.eh)} (limit ${f(E0)})`,`SL: ${f(A.sl)} · TP1: ${f(A.t1)} (1:${rr.toFixed(1)}) · TP2: ${f(A.t2)}`,lo?`Lot: ${lo.lot.toFixed(2)} (balans ${money(bal())}, risk ${rk()}%)`:'',A.model?`Model: ${A.model}`:'',`Narx hozir: ${f(A.price)} · ${hm(now)}`,'Kirsangiz: /kirdim — bot savdoni kuzatadi.'].filter(Boolean).join('\n'));
    S.last={src:'intra',sym:k,dir:A.dir,e:E0,sl:A.sl,t1:A.t1,t2:A.t2,t3:null,mode:'swing',lim:A.state!=='in',at:now,sc:R.sc,lot:lo?lo.lot:null}}
   }else if(A.state==='in'&&S.sent[key]&&!S.sent['h'+key]&&!S.sent['z'+key]){S.sent['z'+key]=now;send(`📍 ${k}: narx kirish zonasida (${f(A.el)}–${f(A.eh)}). M5 da tasdiq (CHoCH) kuting.`)}
  }
  return A;
 }

 /* ---------- skalp (M1/M5) ---------- */
 function scalp(k){
  const m1=bars(k,'M1',105e3),m15=bars(k,'M15');if(!m1||!m15)return null;
  const I=L.INS[k],f=v=>fm(v,k),se=L.sessAt(new Date(now),!!I.c);let r=null;
  try{r=SC.build(m1,m15,{fmt:f,rn:I.rn,spread:+C.spr||0,kz:se.kz,kzLabel:se.label})}catch(e){r=null}
  if(!r)return null;
  S.sc={at:now,sym:k,dir:r.dir,state:r.state,score:r.score,e:r.e,sl:r.sl,t1:r.t1,t2:r.t2,t3:r.t3,px:r.price,pt:m1[m1.length-1].t};
  if(!S.paused&&r.dir!=='none'&&(r.state==='go'||r.state==='pending')&&r.score>=sthr()&&r.choch&&r.fib){
   const key='s|'+k+'|'+r.dir+'|'+r.fib.t0+'|'+r.choch.t2,busy=S.tr.some(t=>t.st!=='closed'&&t.sym===k&&t.mode==='scalp'&&t.dir===r.dir);
   if(!busy&&!S.sent[key]){
    S.sent[key]=now;const go=r.state==='go',a1=acA(go?r.price:r.e,r.sl,r.t1,'scalp',k,go);
    if(held(a1)){E.log(`${k}: skalp signal yuborilmadi — ustunligi isbotlanmagan (daraja ${a1.g}).`)}else{const lo=lotOf(k,r.e,r.sl,r.t1,r.t2,srk(),+C.spr||0);
    send([`⚡ ${go?'KIRISH':'LIMIT'} ${k} ${D(r.dir)} — skalp, bal ${r.score}/100`,acL(a1),`${go?'Kirish':'Limit order'}: ${f(r.e)}${go?'':' (narx qaytsa ochiladi)'}`,`SL: ${f(r.sl)} · TP1: ${f(r.t1)} · TP2: ${f(r.t2)} · TP3: ${f(r.t3)}`,lo?`Lot: ${lo.lot.toFixed(2)} (risk ${srk()}%)`:'',r.model?`Model: ${r.model}`:'',`Narx hozir: ${f(r.price)} · ${hm(now)} — kirishdan oldin brokerdagi narxni tekshiring.`,'Kirsangiz: /kirdim'].filter(Boolean).join('\n'));
    S.last={src:'scalp',sym:k,dir:r.dir,e:go?r.price:r.e,sl:r.sl,t1:r.t1,t2:r.t2,t3:r.t3,mode:'scalp',lim:!go,at:now,sc:r.score,lot:lo?lo.lot:null}}
   }
  }
  return r;
 }

 /* ---------- kuzatilayotgan savdolar ---------- */
 function trades(){
  for(const T of S.tr){
   if(T.st==='closed')continue;const sc=T.mode==='scalp',b=bars(T.sym,sc?'M1':'M15',sc?50e3:0);if(!b||b.length<5)continue;
   const f=v=>fm(v,T.sym);let r=null;
   try{r=SC.manage(T,{bars:b,tf:sc?60:900,sb:sc?SC.agg(b,5):b,stf:sc?'M5':'M15',now,fmt:f})}catch(e){r=null}
   if(!r)continue;
   for(const k of['st','sl','slAt','opened','lt','fl','part','real','best','worst','R','res','exit','xt','next'])if(r.T[k]!==undefined)T[k]=r.T[k];
   for(const ev of r.ev)send(`${T.sym} ${D(T.dir)}: ${ev.m}`);
   if(T.st==='closed'&&!T.said){T.said=1;if(T.res!=='skip')send(`✅ ${T.sym} ${D(T.dir)} yopildi: ${T.R>=0?'+':''}${(+T.R||0).toFixed(2)}R. Saytdagi jurnalga ham yozib qoʻying.`)}
  }
  S.tr=S.tr.filter(t=>t.st!=='closed'||now-(t.xt||now)<36e5).slice(-6);
 }

 /* ---------- bugungi reja ---------- */
 function plan(k){
  const A=intra(k,false);if(!A)return`${k}: maʼlumot hali yoʻq (Twelve Data). Birozdan keyin /reja deb yozing.`;
  const f=v=>fm(v,k),h4=trendOf(A,'H4'),h1=trendOf(A,'H1'),m15=trendOf(A,'M15'),p=L.nyAt(new Date(now));
  const bias=h4===h1&&h4!=='range'?`${h4==='bullish'?'BUY':'SELL'} ustun`:'aniq emas — faqat eng kuchli setapni oling';
  const NM={'PDH':'Kechagi high','PDL':'Kechagi low','Asia H':'Osiyo high','Asia L':'Osiyo low'};
  const lv=(A.liq||[]).filter(q=>NM[q.kind]).map(q=>`• ${NM[q.kind]} ${f(q.price)}${q.swept?' (olingan ✓)':''}`);
  const r=A.range,pos=r&&r.high>r.low?(A.price-r.low)/(r.high-r.low):null;
  const lo=L.nyToday(120,new Date(now)),lz=L.nyToday(300,new Date(now)),no=L.nyToday(420,new Date(now)),nz=L.nyToday(600,new Date(now));
  const d=new Date(now);
  return[`☀️ Bugungi reja — ${k} (${d.getUTCDate()}-${MON[d.getUTCMonth()]}, ${WDN[p&&p.wd]||''})`,`Yoʻnalish: ${bias} (H4 ${arr(h4)}, H1 ${arr(h1)}, M15 ${arr(m15)})`,lv.length?'Muhim darajalar:\n'+lv.join('\n'):'',
   `Narx: ${f(A.price)}${pos!=null?` — kunlik diapazonning ${Math.round(pos*100)}% (${pos>.5?'premium':'discount'})`:''}`,
   lo&&no?`Sessiyalar: London KZ ${hm(lo)}–${hm(lz)} · New York KZ ${hm(no)}–${hm(nz)}`:'',
   A.dir!=='none'?`Robot: ${D(A.dir)} setap — zona ${f(A.el)}–${f(A.eh)}, SL ${f(A.sl)}, TP1 ${f(A.t1)}`:`Robot: ${A.wait||'hozir setap yoʻq'}`,
   `Qoida: har savdoda ${rk()}% risk, ketma-ket 2 ta stopdan keyin bugun toʻxtang.`].filter(Boolean).join('\n');
 }
 function status(){
  const k=sym(),a=S.st[k],s=S.sc,f=v=>fm(v,k),L1=[`📊 Holat — ${k}${S.paused?' (signallar toʻxtatilgan)':''}`];
  L1.push(a?(a.dir!=='none'?`Intraday: ${D(a.dir)}, bal ${a.sc}, ${a.state==='in'?'narx zonada':'zonaga qaytishi kutilmoqda'} (${f(a.el)}–${f(a.eh)}, SL ${f(a.sl)})`:`Intraday: ${a.wait||'setap yoʻq'}`)+` · ${hm(a.at)}`:'Intraday: hali tahlil qilinmadi.');
  L1.push(s&&s.sym===k?(s.dir!=='none'?`Skalp: ${D(s.dir)} — ${SST[s.state]||s.state}, bal ${s.score}`:'Skalp: setap yoʻq')+` · ${hm(s.at)}`:C.scalp?'Skalp: kill zone vaqtida ishlaydi.':'Skalp: oʻchiq.');
  for(const x of syms().slice(1)){const b=S.st[x];if(b)L1.push(`${x}: ${b.dir!=='none'?D(b.dir)+', bal '+b.sc:'setap yoʻq'}`)}
  const op=S.tr.filter(t=>t.st!=='closed');L1.push(op.length?`Kuzatilmoqda: ${op.map(t=>`${t.sym} ${D(t.dir)} (${t.st==='pending'?'limit':'ochiq'})`).join(', ')}`:'Kuzatilayotgan savdo yoʻq.');
  L1.push(`Balans ${money(bal())}, risk ${rk()}% · bugun ${S.day.n} ta Twelve Data soʻrovi (chegara ${cap}).`);
  return L1.join('\n');
 }

 /* ---------- Telegram buyruqlari ---------- */
 function commands(){
  let r=null;try{r=E.get(TG+'/getUpdates?timeout=0&allowed_updates=%5B%22message%22%5D&offset='+((S.off||0)+1))}catch(e){r=null}
  let j=null;try{j=r&&JSON.parse(r.text)}catch(e){j=null}
  if(!j||!j.ok||!Array.isArray(j.result)){if(r&&r.code===401)E.log('Telegram tokeni notoʻgʻri.');return}
  for(const u of j.result){
   S.off=Math.max(S.off||0,u.update_id||0);const m=u.message;if(!m||!m.chat||typeof m.text!=='string')continue;
   const t=m.text.trim(),id=m.chat.id;
   if(!S.chat){if(t.toUpperCase().replace(/\s+/g,'').indexOf(String(C.code).toUpperCase())>=0&&m.chat.type==='private'){S.chat=id;send(`Ulandi ✅\nRobot ${sym()} ni kuzatadi: intraday setap bal ${thr()}+ boʻlsa, skalp bal ${sthr()}+ boʻlsa xabar keladi${C.win==='all'?' (ish kuni davomida)':' (kill zone atrofida)'}. ${C.brief==='off'?'':C.brief==='ny'?'Har kuni New York sessiyasi oldidan ertalabki reja keladi.':'Har kuni London sessiyasi oldidan ertalabki reja keladi.'}\n\n`+help())}continue}
   if(id!==S.chat)continue;
   const a=t.split(/\s+/),c=a[0].toLowerCase().replace(/@.*$/,''),v=a[1];
   if(c==='/start'||c==='/yordam'||c==='/help')send(help());
   else if(c==='/holat'||c==='/status')send(status());
   else if(c==='/reja')send(plan(sym()));
   else if(c==='/pauza'){S.paused=true;send('Signallar toʻxtatildi. Kuzatilayotgan savdolar boʻyicha xabarlar davom etadi. Qayta yoqish: /davom')}
   else if(c==='/davom'){S.paused=false;send('Signallar yoqildi.')}
   else if(c==='/balans'){const x=parseFloat(String(v||'').replace(',','.'));if(x>0){S.ov.bal=x;send(`Balans: ${money(x)}. Lot shunga qarab hisoblanadi.`)}else send('Masalan: /balans 1500')}
   else if(c==='/risk'){const x=parseFloat(String(v||'').replace(',','.'));if(x>0&&x<=10){S.ov.risk=x;S.ov.srisk=x;send(`Risk: har savdoda ${x}%.`)}else send('Masalan: /risk 1 (0.1 dan 10 gacha)')}
   else if(c==='/instrument'){const k=String(v||'').toUpperCase();if(L.TD[k]){S.ov.sym=k;send(`Endi ${k} kuzatiladi.`)}else send('Masalan: /instrument XAUUSD. Mavjud: '+Object.keys(L.TD).join(', '))}
   else if(c==='/kirdim'){const x=S.last;
    if(!x||now-x.at>3*36e5)send('Oxirgi 3 soatda signal yoʻq. Kuzatish uchun signal kelgach /kirdim deb yozing.');
    else if(S.tr.some(q=>q.st!=='closed'&&q.sym===x.sym&&q.dir===x.dir&&Math.abs(q.e-x.e)<1e-9))send('Bu savdo allaqachon kuzatilmoqda.');
    else{S.tr.push({id:now.toString(36),sym:x.sym,dir:x.dir,e:x.e,sl0:x.sl,sl:x.sl,t1:x.t1,t2:x.t2,t3:x.t3,mode:x.mode,created:now,opened:x.lim?null:now,st:x.lim?'pending':'open',fl:{},part:0,real:0,lt:0});
     send(`👀 Kuzatilmoqda: ${x.sym} ${D(x.dir)} ${fm(x.e,x.sym)}${x.lim?' (limit order)':''}, SL ${fm(x.sl,x.sym)}. TP1, breakeven, SL va teskari signal boʻlsa yozaman. Toʻxtatish: /yopdim`)}}
   else if(c==='/yopdim'){const n=S.tr.filter(q=>q.st!=='closed').length;S.tr=[];send(n?`Kuzatish toʻxtatildi (${n} ta savdo).`:'Kuzatilayotgan savdo yoʻq edi.')}
   else if(c==='/savdolar'){const op=S.tr.filter(q=>q.st!=='closed');send(op.length?op.map(q=>`${q.sym} ${D(q.dir)} ${fm(q.e,q.sym)} · SL ${fm(q.sl,q.sym)} · ${q.st==='pending'?'limit kutilmoqda':'ochiq'}${q.next?'\n'+q.next:''}`).join('\n\n'):'Kuzatilayotgan savdo yoʻq.')}
   else send('Tushunmadim. /yordam — buyruqlar roʻyxati.');
  }
 }

 /* ---------- MT5 uchun signal matni ---------- */
 function signal(k){
  const a=S.st[k],s=S.sc&&S.sc.sym===k?S.sc:null,f=v=>v==null||!Number.isFinite(+v)?'':String(+(+v).toFixed((L.INS[k]||{dp:2}).dp));
  const lines=['v=1','sym='+k,'t='+Math.floor(now/1000)];
  if(a){lines.push('px='+f(a.px),'pc='+f(a.pc),'pt='+a.pt,'idir='+(a.dir||'none'),'isc='+(a.sc==null?'':a.sc),'ist='+(a.state||''),'iel='+f(a.el),'ieh='+f(a.eh),'isl='+f(a.sl),'it1='+f(a.t1),'it2='+f(a.t2),'iat='+Math.floor(a.at/1000))}
  if(s){lines.push('sdir='+(s.dir||'none'),'ssc='+(s.score==null?'':s.score),'sst='+(s.state||''),'se='+f(s.e),'ssl='+f(s.sl),'st1='+f(s.t1),'st2='+f(s.t2),'st3='+f(s.t3),'spx='+f(s.px),'spt='+s.pt,'sat='+Math.floor(s.at/1000))}
  return lines.join('\n');
 }

 /* ---------- asosiy qadam ---------- */
 commands();
 if(S.chat){
  const k=sym(),I=L.INS[k],se=L.sessAt(new Date(now),!!I.c),kzw=se.t>=90&&se.t<330||se.t>=390&&se.t<630;
  const act=!se.closed&&(C.win==='all'||kzw);
  trades();
  if(act){for(const x of syms())intra(x,true)}
  if(act&&C.scalp!==false&&kzw&&!se.closed)scalp(k);
  const bw=C.brief==='ny'?[360,420]:C.brief==='off'||C.brief===false?null:[60,120];
  if(bw&&!se.closed&&se.t>=bw[0]&&se.t<bw[1]&&S.brief!==today){S.brief=today;send(plan(k))}
  if(act||S.tr.some(t=>t.st!=='closed'))for(const x of syms())if(S.st[x])E.sig(x,signal(x));
 }
 const ks=Object.keys(S.sent).sort((a,b)=>S.sent[b]-S.sent[a]);ks.forEach((key,i)=>{if(i>=120||now-S.sent[key]>2*864e5)delete S.sent[key]});
 for(const t of S.tr)if(t.next&&t.next.length>300)t.next=t.next.slice(0,300);
 E.save(S);
 return{ok:true,sent:out,chat:!!S.chat,req:S.day.n};
}
return{run,cfgOf};
})();
