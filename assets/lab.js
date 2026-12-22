/* AI treyding tahlilchisi — umumiy hisob moduli.
   Sayt, backtest (Web Worker) va Telegram bot (Node) bir xil kodni ishlatadi:
   instrumentlar, sessiyalar, konfluens bali, lot, robot statistikasi va backtest. */
(function(G){
'use strict';

const INS={
 XAUUSD:{n:'oltin',tv:'OANDA:XAUUSD',cs:100,pip:.1,q:'USD',cur:'USD',dp:2,rn:5,sp:0.25},
 XAGUSD:{n:'kumush',tv:'OANDA:XAGUSD',cs:5000,pip:.01,q:'USD',cur:'USD',dp:3,rn:.25,sp:0.025},
 EURUSD:{tv:'OANDA:EURUSD',cs:1e5,pip:1e-4,q:'USD',cur:'EUR, USD',dp:5,rn:.005,sp:0.0001},
 GBPUSD:{tv:'OANDA:GBPUSD',cs:1e5,pip:1e-4,q:'USD',cur:'GBP, USD',dp:5,rn:.005,sp:0.00015},
 AUDUSD:{tv:'OANDA:AUDUSD',cs:1e5,pip:1e-4,q:'USD',cur:'AUD, USD',dp:5,rn:.005,sp:0.00012},
 USDJPY:{tv:'OANDA:USDJPY',cs:1e5,pip:.01,q:'JPY',base:1,cur:'USD, JPY',dp:3,rn:.5,sp:0.012},
 USDCAD:{tv:'OANDA:USDCAD',cs:1e5,pip:1e-4,q:'CAD',base:1,cur:'USD, CAD',dp:5,rn:.005,sp:0.00016},
 USDCHF:{tv:'OANDA:USDCHF',cs:1e5,pip:1e-4,q:'CHF',base:1,cur:'USD, CHF',dp:5,rn:.005,sp:0.00016},
 GBPJPY:{tv:'OANDA:GBPJPY',cs:1e5,pip:.01,q:'JPY',cur:'GBP, JPY',dp:3,rn:.5,sp:0.03},
 EURJPY:{tv:'OANDA:EURJPY',cs:1e5,pip:.01,q:'JPY',cur:'EUR, JPY',dp:3,rn:.5,sp:0.02},
 BTCUSD:{n:'Bitcoin',tv:'BITSTAMP:BTCUSD',cs:1,pip:1,q:'USD',cur:'USD',dp:2,c:1,pt:1,rn:500,sp:15},
 ETHUSD:{n:'Ethereum',tv:'BITSTAMP:ETHUSD',cs:1,pip:1,q:'USD',cur:'USD',dp:2,c:1,pt:1,rn:25,sp:1},
 US30:{n:'Dow Jones index',tv:'OANDA:US30USD',cs:1,pip:1,q:'USD',cur:'USD',dp:1,pt:1,rn:100,sp:2},
 NAS100:{n:'Nasdaq 100 index',tv:'OANDA:NAS100USD',cs:1,pip:1,q:'USD',cur:'USD',dp:1,pt:1,rn:50,sp:1.5},
 CUSTOM:{tv:'',cs:1,pip:1e-4,q:'USD',cur:'',dp:5}
};
const TD={XAUUSD:'XAU/USD',XAGUSD:'XAG/USD',EURUSD:'EUR/USD',GBPUSD:'GBP/USD',AUDUSD:'AUD/USD',USDJPY:'USD/JPY',USDCAD:'USD/CAD',USDCHF:'USD/CHF',GBPJPY:'GBP/JPY',EURJPY:'EUR/JPY',BTCUSD:'BTC/USD',ETHUSD:'ETH/USD'};
/* WI — ishonch bali omillari (ball beradi); W — setap tuzilishi (ICT/SMC), faqat maʼlumot uchun koʻrsatiladi */
const WI=[['h1t','H1 trendi bilan bir yoʻnalishda',20],['bos','Trend davomi (BOS), qaytish emas',15],['mom','RSI momentum: BUY da ≥70, SELL da ≤30',15],['nfri','Juma emas',10]];
const W=[['htf','Katta taymfreym trendi mos',14],['shift','Kichik TF da CHoCH / BOS',12],['sweep','Likvidlik olingan (sweep)',12],['ob','Order block zonasi',10],['fvg','FVG (imbalans)',9],['pd','Premium / discount, OTE',9],['snr','Kuchli S/R darajasi',8],['crt','CRT modeli',4],['kz','Kill zone vaqti',6],['fund','Fundamental yoʻnalish mos',10],['rr','R:R kamida 1:2',6]];
const fmtN=(v,dp)=>{if(v==null||!Number.isFinite(+v))return'—';const p=(+v).toFixed(dp).split('.'),ng=p[0][0]==='-',i=(ng?p[0].slice(1):p[0]).replace(/\B(?=(\d{3})+(?!\d))/g,',');return(ng?'-':'')+i+(p[1]?'.'+p[1]:'')};

/* ---------- sessiyalar (New York vaqti boʻyicha) ---------- */
let NYF=null;try{NYF=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',hour:'numeric',minute:'numeric',hourCycle:'h23'})}catch(e){}
/* AQSh sharqiy vaqti: martning 2-yakshanbasi 02:00 dan noyabrning 1-yakshanbasi 02:00 gacha UTC−4, qolgan vaqtda UTC−5 */
function nyOff(ms){const y=new Date(ms).getUTCFullYear(),sun=(m,k)=>{const dw=new Date(Date.UTC(y,m,1)).getUTCDay();return 1+((7-dw)%7)+7*(k-1)};return ms>=Date.UTC(y,2,sun(2,2),7)&&ms<Date.UTC(y,10,sun(10,1),6)?-240:-300}
function nyAt(d){
 if(NYF){try{const p=NYF.formatToParts(d),g=k=>(p.find(x=>x.type===k)||{}).value,h=+g('hour'),m=+g('minute');if(Number.isFinite(h)&&Number.isFinite(m)&&g('weekday'))return{wd:g('weekday'),t:(h%24)*60+m}}catch(e){}}
 const x=new Date(d.getTime()+nyOff(d.getTime())*6e4);return{wd:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][x.getUTCDay()],t:x.getUTCHours()*60+x.getUTCMinutes()};
}
const sesKeyT=t=>t>=1200||t<120?'as':t<420?'lo':t<720?'ny':'x';
const SES={as:'Osiyo',lo:'London',ny:'New York',x:'Boshqa vaqt'};
function sesKey(ms){const p=nyAt(new Date(ms));return p?sesKeyT(p.t):'x'}
function sessAt(d,crypto){
 d=d||new Date();const p=nyAt(d);if(!p)return{kz:false,label:'—',closed:false,next:null,ny:'',key:'x',t:0,wd:''};
 const t=p.t,wd=p.wd;
 const closed=!crypto&&(wd==='Sat'||(wd==='Sun'&&t<1020)||(wd==='Fri'&&t>=1020));
 const z=[['London kill zone',120,300,1],['New York kill zone',420,600,1],['London close',600,720,0],['Osiyo sessiyasi',1200,1440,0]].find(x=>t>=x[1]&&t<x[2]);
 const sb=[[180,240],[600,660],[840,900]].some(x=>t>=x[0]&&t<x[1]);
 const kz=!closed&&(!!(z&&z[3])||sb);
 const label=closed?'Bozor yopiq (dam olish)':z?z[0]+(sb?' · Silver Bullet':''):sb?'Silver Bullet oynasi':'Sessiyalar oraligʻi';
 const nx=[[120,'London kill zone'],[420,'New York kill zone']].map(([a,n])=>({n,m:(((a-t)%1440)+1440)%1440||1440})).sort((a,b)=>a.m-b.m)[0];
 return{kz,label,closed,next:{n:nx.n,at:d.getTime()+nx.m*6e4},ny:String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'),key:sesKeyT(t),t,wd};
}
/* Kirish usuli (v2). Real maʼlumot: ishonch bali ≥75 boʻlgan setaplarda narx zonaga deyarli qaytmaydi, lekin kutmasdan
   bozor narxida kirish 3 ta alohida davrda ham musbat chiqdi (+0.40 / +0.14 / +0.11 R har savdoga). Shuning uchun:
   bal ≥75 → hozirgi narxda kirish, SL setapniki, TP1 = 2R, TP2 = 3R; bal <75 → zona oʻrtasiga limit (oldingidek). */
function entry(A,sc,price){
 const sg=A.dir==='buy'?1:-1;
 if(sc!=null&&sc>=75&&price!=null&&(price-A.sl)*sg>0){const R0=Math.abs(price-A.sl);return{e:price,market:true,sl:A.sl,t1:price+sg*2*R0,t2:price+sg*3*R0,mode:'market'}}
 const mk=A.state==='in'&&price!=null;return{e:mk?price:(A.el+A.eh)/2,market:mk,sl:A.sl,t1:A.t1,t2:A.t2,mode:mk?'in':'limit'};
}
/* Bozor yopiq payti (NY vaqti): dam olish kunlari, metallarda esa har kungi 17:15–18:00 tanaffusi ham.
   Twelve Data bu paytda ham deyarli harakatsiz "tekis" shamlar beradi — ular tuzilma va zonalarni buzadi, shuning uchun olib tashlanadi. */
function shut(sec,sym){const p=nyAt(new Date(sec*1000));if(!p)return false;const t=p.t,w=p.wd,met=/^XA[UG]/i.test(sym||'');
 if(w==='Sat')return true;if(w==='Fri')return t>=1035;if(w==='Sun')return t<(met?1080:1020);return met&&t>=1035&&t<1080}
function clean(bars,tf,sym,crypto){if(crypto||!Array.isArray(bars)||!bars.length)return bars;const out=bars.filter(b=>!(shut(b.t,sym)&&shut(b.t+tf-60,sym)));return out.length?out:bars}
/* Himoyalangan darajalar (intraday M15). 23 haftalik real XAU/USD sinovi koʻrsatdi: SL zonaga juda yaqin boʻlsa
   (1.5×ATR dan kam) koʻpincha shovqindan uriladi, struktura TP1 esa oʻrtacha 2.4R uzoqda edi va kam yetardi.
   Shuning uchun: SL kamida 1.5×ATR(14, M15), TP1 koʻpi bilan 2R; struktura nishoni TP2 boʻlib qoladi.
   Asl (struktura) darajalar A.g da saqlanadi — bal (RR sharti) aynan shular boʻyicha hisoblanadi. */
function guard(A,M,off){
 if(off||!A||A.dir==='none'||A.g||A.sl==null||A.t1==null||A.el==null||A.eh==null||!Array.isArray(M)||M.length<16)return A;
 const sg=A.dir==='buy'?1:-1,e=(A.el+A.eh)/2,n=M.length;let atr=0;
 for(let j=n-14;j<n;j++){const b=M[j],p=M[j-1];atr+=Math.max(b.h-b.l,Math.abs(b.h-p.c),Math.abs(b.l-p.c))}atr/=14;
 A.g={sl:A.sl,t1:A.t1,t2:A.t2};
 if(atr>0&&(e-A.sl)*sg<1.5*atr)A.sl=e-sg*1.5*atr;
 const R=Math.abs(e-A.sl),cap=e+sg*2*R;
 if((A.t1-cap)*sg>0){A.t2=A.t1;A.t1=cap}
 if(A.t2!=null&&(A.t2-A.t1)*sg<=0)A.t2=null;
 return A;
}
/* NY vaqtidagi daqiqani (0–1439) shu kunning haqiqiy vaqtiga aylantirish */
function nyToday(min,ref){
 ref=ref||new Date();const p=nyAt(ref);if(!p)return null;
 const base=ref.getTime()-p.t*6e4;let x=base+min*6e4;
 for(let k=0;k<2;k++){const q=nyAt(new Date(x));if(!q)break;const diff=(q.t-min+1440)%1440;if(!diff)break;x-=(diff>720?diff-1440:diff)*6e4}
 return x;
}

/* ---------- konfluens bali ---------- */
function scoreCore(A,o){
 o=o||{};if(!A||A.dir==='none')return null;
 const dir=A.dir,c={};
 for(const k of['htf','shift','sweep','ob','fvg','pd','snr','crt']){const x=(A.checks||{})[k]||{};c[k]={ok:!!x.ok,note:x.note||''}}
 const E=o.E!=null?o.E:(A.el+A.eh)/2,r=A.range;
 if(r&&r.high>r.low&&E){const pos=(E-r.low)/(r.high-r.low),ote=dir==='buy'?pos>=.21&&pos<=.38:pos>=.62&&pos<=.79;c.pd=pos<0||pos>1?{ok:false,note:'Kirish narxi diapazondan tashqarida'}:{ok:dir==='buy'?pos<.5:pos>.5,note:`Kirish diapazonning ${Math.round(pos*100)}% qismida — ${pos<.5?'discount':'premium'}${ote?', OTE ichida':''}`}}
 c.kz={ok:!!(o.kz&&o.kz.kz),note:o.kz?o.kz.label:''};
 c.fund=o.fund||{ok:false,na:true,note:'Fundamental hisobga olinmadi — bal texnik shartlardan hisoblandi.'};
 let rr=o.rr1;
 if(rr===undefined){const g=A.g||A,R=g.sl!=null?Math.abs(E-g.sl):0;rr=R>0&&g.t1!=null?(g.t1-E)*(dir==='buy'?1:-1)/R:null}
 c.rr={ok:rr!=null&&rr>=2,note:rr!=null?`TP1 gacha 1:${rr.toFixed(2)}`:'Hisoblanmadi'};
 /* v2 ishonch bali: faqat real maʼlumotda 3 ta alohida davrda natijani yaxshilagan omillar ball beradi.
    ICT/SMC bandlari (yuqoridagi c) setapni tuzadi va koʻrsatiladi, lekin ball bermaydi — ularning natijaga taʼsiri isbotlanmadi. */
 const x=A.x||{},up=dir==='buy',wd=o.kz&&o.kz.wd;
 c.h1t=x.e20==null||x.e50==null?{ok:false,na:true,note:'H1 maʼlumoti yetarli emas'}:{ok:up?x.e20>x.e50:x.e20<x.e50,note:`H1: EMA20 ${x.e20.toFixed(2)} ${x.e20>x.e50?'>':'<'} EMA50 ${x.e50.toFixed(2)}`};
 c.bos={ok:!/CHoCH/.test(A.model||''),note:/CHoCH/.test(A.model||'')?'CHoCH — trenddan qaytish (tarixda zaifroq)':'BOS — trend davom etmoqda'};
 c.mom=x.rsi==null?{ok:false,na:true,note:'RSI hisoblanmadi'}:{ok:up?x.rsi>=70:x.rsi<=30,note:`M15 RSI ${x.rsi.toFixed(1)}`};
 c.nfri={ok:wd?wd!=='Fri':true,na:!wd,note:wd==='Fri'?'Juma — tarixda natija yomonroq':wd?'Juma emas':'Kun nomaʼlum'};
 let sc=30+WI.reduce((a,[k,,w])=>a+(c[k].ok&&!c[k].na?w:0),0);
 const gate=o.gate||null;if(gate)sc=Math.min(sc,50);
 return{sc,c,gate,v:2};
}

/* ---------- lot ---------- */
function lotCore(E,SL,T1,T2,o){
 o=o||{};const bal=o.bal,rp=o.rp,cs0=o.cs,add=Math.max(0,o.add||0),q=o.q;
 const r={E,SL,T1,T2,ok:false};
 if(!(E>0&&SL>0)||E===SL){r.msg='Kirish va stop-loss narxini kiriting.';return r}
 r.dir=SL<E?'buy':'sell';r.dist=Math.abs(E-SL);
 if(!(q>0)){r.msg=o.qmsg||'Valyuta kursi nomaʼlum.';return r}
 if(!(cs0>0)){r.msg='1 lot hajmini kiriting.';return r}
 if(!(bal>0&&rp>0)){r.msg='Balans va risk foizini kiriting.';return r}
 const vpl=cs0*q,risk=bal*rp/100,raw=risk/((r.dist+add)*vpl);
 let lot=Math.floor(raw/0.01+1e-9)*0.01;r.min=lot<0.01;if(r.min)lot=0.01;
 Object.assign(r,{lot,raw,risk,vpl,bal,real:lot*(r.dist+add)*vpl,ok:true});
 const s=r.dir==='buy'?1:-1;
 if(T1!=null){r.rr1=(T1-r.E)*s/r.dist;r.p1=(T1-r.E)*s*lot*vpl}
 if(T2!=null){r.rr2=(T2-r.E)*s/r.dist;r.p2=(T2-r.E)*s*lot*vpl}
 return r;
}
/* ---------- aniq xarajat hisobi (v48) ----------
   Daraja narxlari (kirish, SL, TP) — grafikdagi oʻrta narx. Spred — aylanma xarajat: savdo natijasidan bir marta ayiriladi (tarixiy sinovlar ham shunday).
   Komissiya — har tomonga (ochish va yopish) lot boshiga; swap — rollover (NY 17:00) uchun lot boshiga, MT5 belgisi bilan: minus = toʻlov, plyus = tushum.
   Hafta oxiri (shanba, yakshanba) rollover yoʻq; uch baravar kun (odatda chorshanba) 3 marta yechiladi. */
const SWD={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6};
function swapUnits(d,nights,triple){
 nights=Math.max(0,Math.floor(+nights)||0);if(!nights)return 0;
 const p=nyAt(d);if(!p||SWD[p.wd]==null)return nights;
 const tr=triple==='fri'?5:triple==='none'?-1:3,off=p.t>=1020?1:0;let u=0,left=nights;
 for(let k=off;left>0&&k<off+40;k++){const w=(SWD[p.wd]+k)%7;if(w===0||w===6)continue;u+=w===tr?3:1;left--}
 return u;
}
/* c — lotCore natijasi (ok, dir, E, SL, T1, T2, dist, lot, vpl). Qaytaradi: pul xarajatlari (hisob valyutasida), zararsizlik narxi, sof foyda va R:R, kerakli urish foizi. */
function costCalc(c,o){
 if(!c||!c.ok||!(c.lot>0)||!(c.vpl>0))return{ok:false};
 o=o||{};const spr=Math.max(0,+o.spr||0),comm=Math.max(0,+o.comm||0),units=swapUnits(o.now||new Date(),o.nights,o.triple);
 const s=c.dir==='buy'?1:-1,sw=+(s>0?o.swl:o.sws)||0,vlot=c.lot*c.vpl;
 const spread=spr*vlot,commission=2*comm*c.lot,swap=sw*units*c.lot,cost=spread+commission-swap;     // swap<0 — toʻlov (xarajat), swap>0 — tushum
 const gross=c.dist*vlot,loss=gross+cost,be=c.E+s*(spr+(commission-swap)/vlot);
 const side=T=>T==null||!Number.isFinite(+T)?null:(T-c.E)*s*vlot;
 const g1=side(c.T1),g2=side(c.T2),n1=g1==null?null:g1-cost,n2=g2==null?null:g2-cost;
 return{ok:true,vlot,spread,commission,swap,units,cost,costR:gross>0?cost/gross:null,loss,gross,be,
  g1,g2,n1,n2,rr1:n1!=null?n1/loss:null,rr2:n2!=null?n2/loss:null,
  pbe1:n1!=null&&n1>0?loss/(loss+n1):null,pbe2:n2!=null&&n2>0?loss/(loss+n2):null,share1:g1>0?cost/g1:null};
}
/* 1 lotning 1 narx birligidagi qiymati (USD) — kurs kerak boʻlmagan juftliklar uchun */
function vplOf(key,price){const I=INS[key];if(!I)return null;if(I.q==='USD')return I.cs;if(I.base&&price>0)return I.cs/price;return null}

/* ---------- robot statistikasi: har setap virtual savdo sifatida ---------- */
const EXPM={scalp:[30,240,60],swing:[480,4320,0]};   // [kutilayotgan buyruq muddati, ochiq savdo muddati, TP1 ga yetish muddati] — daqiqa. Uchinchisi (v50): TP1 ga yetmasa shuncha daqiqadan keyin bozor narxida yopiladi (0 — yoʻq).
function mkRec(o){
 const mode=o.src==='scalp'?'scalp':'swing',mk=!!o.market,p1=(EXPM[mode]||EXPM.swing)[2];
 const rec={sv:2,id:Math.floor(o.t).toString(36)+Math.random().toString(36).slice(2,6),key:o.key,src:o.src,sym:o.sym,tds:o.tds||null,dir:o.dir,
  e:o.e,sl0:o.sl,sl:o.sl,t1:o.t1,t2:o.t2==null?null:o.t2,t3:o.t3==null?null:o.t3,sc:o.sc==null?null:o.sc,scm:o.sc==null?null:o.sc,
  model:o.model||'',dp:o.dp==null?2:o.dp,t:o.t,created:o.t,opened:mk?o.t:null,ses:sesKey(o.t),kz:!!o.kz,mode,st:mk?'open':'pending',
  sp:o.sp>0?+o.sp:null,fl:{},part:0,real:0,R:null,res:null,lt:0};
 if(p1>0)rec.p1=p1;   /* v50: «TP1 ga yetish muddati» faqat yangi yozuvga muhrlanadi — eski yozuvlar oʻz qoidasi bilan tugaydi */
 return rec;
}
/* Spred xarajati (R da): savdo yopilganda bir marta ayirib qoʻyiladi. Eski backtest va jurnal spredni hisobga olmagan edi —
   skalpda u stopning 5–25% ini tashkil qiladi va «+0.10R» ni deyarli 0 ga aylantiradi. */
function chargeCost(rec){
 if(!rec||rec.st!=='closed'||rec.R==null||rec.cs!=null)return;
 const R0=Math.abs(rec.e-rec.sl0),sp=rec.sp>0?+rec.sp:((INS[rec.sym]||{}).sp||0);
 if(R0>0&&sp>0){const c=sp/R0;rec.cs=Math.round(c*1000)/1000;rec.R=Math.round((rec.R-c)*100)/100}else rec.cs=0;
}
function advance(rec,bars,o){
 if(!rec||rec.st==='closed'||!bars||bars.length<2)return false;
 const X=G.SCALP;if(!X)return false;
 let r=null;try{r=X.manage(rec,{bars,tf:o.tf,sb:o.sb||bars,stf:o.stf||'',now:o.now,fmt:v=>String(v)})}catch(e){r=null}
 if(!r)return false;
 const T=r.T;
 for(const k of['st','sl','slAt','opened','lt','fl','part','real','best','worst','R','res','exit','xt'])if(T[k]!==undefined)rec[k]=T[k];
 const[pm0,om0]=EXPM[rec.mode]||EXPM.swing,pm=rec.pm||pm0,om=rec.om||om0,p1=rec.p1!=null?+rec.p1:0;
 if(rec.st==='pending'&&o.now-rec.created>pm*6e4){rec.st='closed';rec.res='exp';rec.R=null;rec.xt=o.now}
 else if(rec.st==='open'&&rec.opened&&(o.now-rec.opened>om*6e4||(p1>0&&!(rec.fl&&rec.fl.tp1)&&o.now-rec.opened>p1*6e4))){
  const s=rec.dir==='buy'?1:-1,R0=Math.abs(rec.e-rec.sl0),R=rec.real+(1-rec.part)*(r.price-rec.e)*s/R0;
  rec.st='closed';rec.R=Math.round(R*100)/100;rec.res='time';rec.exit=r.price;rec.xt=o.now}
 if(rec.res==='skip')rec.R=null;
 chargeCost(rec);
 return true;
}
const bucket=r=>r.sv!==2?'eski':r.scm==null?'—':r.scm>=90?'90+':r.scm>=75?'75–89':r.scm>=60?'60–74':'60 dan past';
/* Tasodifiy kirishda TP1 ga yetish ehtimoli: narx tasodifiy yursa, −1R ga tegmasdan oldin +a R ga yetish ehtimoli 1/(1+a);
   +b R da stop kirishga surilsa (b<a) — b/((1+b)·a). Haqiqiy TP1 shu chegaradan qanchalik yuqori boʻlsa, afzallik shunchalik katta. */
const rand1=r=>{const R0=Math.abs(r.e-r.sl0),a=r.t1!=null&&R0>0?Math.abs(r.t1-r.e)/R0:0;if(!(a>0))return null;const b=r.be!=null?+r.be:(r.mode==='scalp'?1.5:1);return b>0&&b<a?b/((1+b)*a):1/(1+a)};
const erfc=x=>{const z=Math.abs(x),t=1/(1+.5*z),y=t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277)))))))));return x>=0?y:2-y};
const pOne=t=>.5*erfc(t/Math.SQRT2);   /* bir tomonlama p: natija tasodifan shunchalik yaxshi chiqish ehtimoli */
function aggr(a){
 const d=a.filter(r=>r.st==='closed'&&r.R!=null),w=d.filter(r=>(r.fl&&r.fl.tp1)||r.res==='tp2').length,sum=d.reduce((s,r)=>s+r.R,0);
 const m=d.length?sum/d.length:0,sd=d.length>1?Math.sqrt(d.reduce((s,r)=>s+(r.R-m)**2,0)/(d.length-1)):0,t=sd>0?m/(sd/Math.sqrt(d.length)):null;
 const bs=d.map(rand1).filter(x=>x!=null),base=bs.length?bs.reduce((s,x)=>s+x,0)/bs.length:null;
 return{n:a.length,done:d.length,miss:a.filter(r=>r.res==='skip'||r.res==='exp').length,open:a.filter(r=>r.st!=='closed').length,
  win:d.length?w/d.length:null,base,t,p:t==null?null:pOne(t),avg:d.length?sum/d.length:null,sum,plus:d.filter(r=>r.R>.05).length,minus:d.filter(r=>r.R<-.05).length,
  ent:a.filter(r=>r.opened).length,pend:a.filter(r=>r.st==='pending').length,live:a.filter(r=>r.st==='open').length,skip:a.filter(r=>r.res==='skip').length,exp:a.filter(r=>r.res==='exp').length,nod:a.filter(r=>r.res==='nodata').length};
}
/* ---------- Takroriy va mantiqsiz signallar (v44) ----------
   Takror: shu instrument, manba (kun ichi / skalp) va yoʻnalishda oldingi MUSTAQIL signal hali faol (kutilmoqda yoki ochiq) boʻlgan
   paytda yozilgan signal. Bu yangi gʻoya emas — xuddi shu xavfni ikkinchi marta olish: bir harakatda hammasi birga SL boʻladi va bitta
   voqea statistikada bir necha marta sanaladi (jonli jurnal, 3.5 kun: ochilgan 34 savdoning 17 tasi shunday edi; 21 ta natijadan 10 tasi takror — mustaqil natija 11 ta).
   Takrorlar yoʻqolmaydi, kuzatiladi; lekin hisobga, aniqlikka, qoʻngʻiroqqa va Telegramga kirmaydi. `r.dup` — yozilgan paytdagi belgi (barqaror).
   Natija — Set (yozuv obyektlari boʻyicha), kirish tartibiga bogʻliq emas. */
/* Yangi signal xabari — har bir signal uchun BIR marta. Oldin «koʻrildi» belgisi faqat Signallar tabiga kirganda yangilanardi, shu sababli boshqa tabda
   (masalan Skalping) bir xil signal har 2 daqiqada qayta chiqardi. Endi «xabar berilgan oxirgi id» (al) alohida yuradi.
   Takroriy (dup) va mantiqsiz (bad) signallar xabar bermaydi — Telegramdagi qoida bilan bir xil.
   list: serverdan kelgan roʻyxat; o: {seen (Signallar tabida koʻrilgan oxirgi id), al (xabar berilgan oxirgi id), thr, sthr (ball chegarasi: day / skalp), rep (Set: shu qurilma oʻzi yozgan kalitlar)}.
   Qaytaradi {n: xabar beriladiganlar (yangisi birinchi, ≤3), al: yangi chegara}. */
function newAlerts(list,o){
 const L=list||[],top=L.reduce((m,x)=>Math.max(m,+x.id||0),0),seen=+o.seen||0,al=+o.al||0,base=Math.max(seen,al);
 if(!(top>base))return{n:[],al};
 const n=L.filter(x=>x.id>base&&!x.dup&&!x.bad&&!(o.rep&&o.rep.has(x.src+'|'+x.sym+'|'+x.key))&&(x.sc||0)>=(+(x.src==='scalp'?o.sthr:o.thr)||0));
 return{n:n.slice(0,3),al:top};
}
function dupMark(recs){
 const out=new Set(),act=new Map(),L=(recs||[]).filter(r=>r&&r.sym&&r.dir).slice().sort((a,b)=>(a.created||a.t||0)-(b.created||b.t||0));
 for(const r of L){
  const k=r.sym+'|'+(r.src||'')+'|'+r.dir,t=r.created||r.t||0;
  if(r.dup||(act.get(k)||0)>t){out.add(r);continue}
  act.set(k,r.st==='closed'?(r.xt||t):Infinity);
 }
 return out;
}
/* Mantiqsiz darajalar: stop narxdan juda uzoq yoki maqsad masofasi nomaʼqul. Sabab — buzuq sham maʼlumoti yoki oltinga moslangan qoida boshqa
   instrumentga tushishi (jonli jurnal: EUR/USD skalp, kirish 1.0725, SL 1.2729, TP1 0.7718). Bunday setap yozilmaydi; eskilari hisobdan chiqariladi. */
function badRec(r){
 if(!r||!(+r.e>0))return false;
 const sl=r.sl0!=null?+r.sl0:+r.sl;if(!(sl>0))return false;
 const R0=Math.abs(r.e-sl),c=!!(INS[r.sym]||{}).c,sc=r.src==='scalp'||r.mode==='scalp';
 if(!(R0>0))return true;
 if(R0/r.e>(sc?(c?.03:.012):(c?.12:.06)))return true;
 if(r.t1!=null){const a=Math.abs(r.t1-r.e)/R0;if(!(a>=.15&&a<=8))return true}
 return false;
}
/* Hisobga olinadigan yozuvlar: takror ham, mantiqsiz ham emas. dp — oldindan hisoblangan dupMark (ixtiyoriy). */
const counted=(recs,dp)=>{const D=dp||dupMark(recs);return(recs||[]).filter(r=>r&&!D.has(r)&&!badRec(r))};
function summary(recs){
 const all=(recs||[]).filter(Boolean),grp=fn=>{const m={};for(const r of all){const k=fn(r);(m[k]=m[k]||[]).push(r)}const o={};for(const k in m)o[k]=aggr(m[k]);return o};
 const seq=all.filter(r=>r.st==='closed'&&r.R!=null).sort((a,b)=>(a.xt||0)-(b.xt||0));
 let eq=0,pk=0,dd=0,run=0,streak=0,cs=0;const curve=[];for(const r of seq){eq+=r.R;pk=Math.max(pk,eq);dd=Math.max(dd,pk-eq);curve.push([r.xt,+eq.toFixed(2)]);if(r.R<-.05){run++;streak=Math.max(streak,run)}else run=0;cs+=r.cs||0}
 return{all:aggr(all),dd:+dd.toFixed(2),streak,cs:+cs.toFixed(2),curve,byB:grp(bucket),byS:grp(r=>r.ses||'x'),bySrc:grp(r=>r.src),byModel:grp(r=>(r.model||'—').replace(/\s*\+\s*/g,' + '))};
}

/* ---------- Aniqlik: shu turdagi setaplar tarixda TP1 ga qanchalik yetgan ----------
   Ball — strategiyalar chek-roʻyxati, foiz emas. Aniqlik — haqiqiy natijadan: setap stopga tegmasdan TP1 ga yetish ehtimoli.
   Manba: sayt robotining oʻz kodi bilan yurgizilgan tarixiy sinov (spreddan keyin). Har guruh alohida, chunki robotning qoidalari
   oltinda tanlangan va boshqa instrumentlarda ustunlik koʻrinmadi (v40):
     swing:gold — XAUUSD M15, 2020-yanvar … 2026-dekabr, 6.9 yil (3 569 savdo; v43: 304 savdoli 2026 namunasi oʻrniga — u qoidalar tanlangan davr edi);
     swing:crypto — BTCUSD + ETHUSD M15, 26-may … 20-dekabr (829 savdo);  swing:fx — EURUSD M15, 15-iyul … 19-dekabr (242 savdo);
     scalp — XAUUSD M1, qoidalar tanlanmagan 8 ta alohida ~2 haftalik oyna (2023-mart … 2026-iyun, 75 savdo; limit kirishda buy uchun narx
     kirishdan spred qadar pastga tushishi sharti bilan, ya'ni ask tegishi); weak — XAUUSD M1 (v34).
     Kirish turi: mkt — bozor narxida (bal ≥75), lim — zonaga limit (bal <75): kripto va fx da limit bilan kirishlar zarar berdi, oltinda ikkalasi ≈0.
   n — kirilgan savdolar, h — TP1 ga yetgani, s — stopga tekkani, R — jami sof R, Q — R² yigʻindisi,
   B — tasodifiy kirishda TP1 ga yetish ehtimollari yigʻindisi (har setapning oʻz geometriyasi boʻyicha),
   Rw / Rl — TP1 ga yetgan / yetmagan savdolarning R yigʻindisi (zararsizlik chegarasi shulardan hisoblanadi). */
const PRIOR={
 scalp:{n:75,h:42,s:31,R:10.37,Q:94.49,B:35.81,Rw:43.24,Rl:-32.87},
 weak:{n:175,h:69,s:106,R:-15.93,Q:288.61,B:74.58,Rw:103.27,Rl:-119.2},
 'swing:gold:mkt':{n:2899,h:689,s:1374,R:24.5,Q:4594.06,B:726.54,Rw:1402.74,Rl:-1378.24},
 'swing:gold:lim':{n:670,h:230,s:339,R:-13.09,Q:1060.32,B:221.93,Rw:356.44,Rl:-369.53},
 'swing:crypto:mkt':{n:640,h:159,s:313,R:7.3,Q:1082.62,B:160.16,Rw:330.06,Rl:-322.76},
 'swing:crypto:lim':{n:189,h:54,s:117,R:-49.83,Q:287.98,B:63.26,Rw:81.18,Rl:-131.01},
 'swing:fx:mkt':{n:192,h:43,s:95,R:-14.01,Q:304.83,B:48.67,Rw:86.22,Rl:-100.23},
 'swing:fx:lim':{n:50,h:14,s:23,R:-9.2,Q:66.89,B:15.88,Rw:19.8,Rl:-29}
};
const accWin=r=>!!((r.fl&&r.fl.tp1)||r.res==='tp2');
/* sinf: oltin, kripto (BTC/ETH), fx (faqat EUR/USD) — shularda tarixiy sinov bor. Qolgan instrumentlar har biri alohida sinf:
   ularda tarixiy sinov yoʻq, aniqlik faqat tasodifiy bazadan va robotning jonli savdolaridan hisoblanadi. */
const accCls=sym=>sym==null||sym==='XAUUSD'?'gold':sym==='EURUSD'?'fx':INS[sym]&&INS[sym].c?'crypto':String(sym);
const accKey=(mode,cls,mkt)=>mode==='scalp'?(cls==='gold'?'scalp':'scalp:'+cls):'swing:'+cls+':'+(mkt===false?'lim':'mkt');
/* live — robot yozuvlari (faqat spreddan keyingi, ya'ni cs bor yopilganlari): tarixiy sinovga qoʻshilib, belgi oʻzi yangilanib boradi.
   Qaytaradi: sig → natija. sig = {e, sl, t1, mode:'scalp'|'swing', sym?, mkt?, weak?}. Natija: p — aniqlik (0..1), lo/hi — taxminiy oraliq (tarixiy sinov boʻlmasa null),
   rand — tasodifiy kirishda shu geometriyada ehtimol, edge — tarixiy ustunlik, avg — oʻrtacha sof R, pv — natija tasodif boʻlish ehtimoli,
   be — zararsizlik chegarasi (shu guruhda TP1 ga yetish ulushi qanchadan oshsa oʻrtacha natija musbat), W / L — oʻrtacha gʻalaba / zarar (R),
   g — daraja (A isbotlangan, B umidli, C noaniq, D zarar), k — guruh kaliti, cls — instrument sinfi. */
function accMk(live){
 const P={};for(const k in PRIOR)P[k]=Object.assign({},PRIOR[k],{ln:0});
 const ZERO=()=>({n:0,h:0,s:0,R:0,Q:0,B:0,Rw:0,Rl:0,ln:0});
 for(const r of live||[]){
  if(!r||r.st!=='closed'||r.R==null||!r.opened||r.cs==null||r.res==='nodata')continue;
  const k=accKey(r.mode==='scalp'?'scalp':'swing',accCls(r.sym),r.opened===r.created),b=rand1(r);if(b==null)continue;
  const x=P[k]||(P[k]=ZERO()),w=accWin(r);
  x.n++;x.h+=w?1:0;x.s+=r.res==='sl'&&!w?1:0;x.R+=r.R;x.Q+=r.R*r.R;x.B+=b;if(w)x.Rw+=r.R;else x.Rl+=r.R;x.ln++;
 }
 /* daraja: A — 150+ savdoda tasodifdan ishonchli ustun (p<0.5%: qoidalar shu maʼlumotda tanlangani uchun qattiq chegara) va foyda bor;
    B — foyda bor, lekin hali isbotlanmagan; C — foyda ≈0 yoki savdo kam (<30); D — zarar */
 const stat=k=>{const x=P[k]||ZERO(),n=x.n,avg=n?x.R/n:0,sd=n>1?Math.sqrt(Math.max(0,(x.Q-n*avg*avg)/(n-1))):0,t=sd>0?avg/(sd/Math.sqrt(n)):0,pv=n?pOne(t):1;
  return{n,avg,t,pv,g:k==='weak'?'D':n<30?'C':avg<-.05?'D':avg>.05?(n>=150&&pv<.005?'A':'B'):'C'}};
 const bev=x=>{if(!(x.h>0&&x.n>x.h))return{be:null,W:null,L:null};const W=x.Rw/x.h,L=-x.Rl/(x.n-x.h);return W>0&&L>0?{be:L/(W+L),W,L}:{be:null,W:null,L:null}};
 const f=sig=>{
  if(!sig||!(sig.e>0)||!(sig.t1>0)||!(sig.sl>0)||sig.e===sig.sl)return null;
  const cls=accCls(sig.sym),mode=sig.mode==='scalp'?'scalp':'swing',k=sig.weak?'weak':accKey(mode,cls,sig.mkt),x=P[k]||ZERO(),n=x.n,hn=(PRIOR[k]||{n:0}).n;
  const b0=rand1({e:sig.e,sl0:sig.sl,t1:sig.t1,be:sig.be,mode:mode==='swing'?'swing':'scalp'}),a=Math.abs(sig.t1-sig.e)/Math.abs(sig.e-sig.sl),st=stat(k);
  if(!n){const p=Math.min(.95,Math.max(.03,b0!=null?b0:.3));return{p,lo:null,hi:null,n:0,hn:0,ln:0,a,rand:p,edge:0,avg:0,t:0,pv:1,g:'C',grp:k,k,cls,w:0,ph:0,ps:0,be:null,W:null,L:null}}
  const bp=x.B/n,ph=x.h/n,edge=ph-bp,w=n/(n+Math.max(hn,100));
  /* tasodifiy baza (bu setapning TP1 masofasi) + tarixiy ustunlikning bir qismi: qoidalar shu maʼlumotda tanlangani uchun boshida yarmi,
     jonli savdolar qoʻshilgani sari ulush oshadi */
  const p=Math.min(.95,Math.max(.03,(b0!=null?b0:bp)+w*edge)),se=Math.sqrt(ph*(1-ph)/n),bv=bev(x);
  return{p,lo:Math.max(0,p-1.96*se),hi:Math.min(1,p+1.96*se),n,hn,ln:x.ln,a,rand:b0!=null?b0:bp,edge,avg:st.avg,t:st.t,pv:st.pv,g:st.g,grp:k,k,cls,w,ph,ps:x.s/n,be:bv.be,W:bv.W,L:bv.L};
 };
 /* jadval uchun: har guruhning umumiy koʻrsatkichlari (tarixiy sinovi borlar + jonli savdo toʻplagan guruhlar) */
 f.pool=()=>Object.keys(P).filter(k=>P[k].n>0).map(k=>{const x=P[k],bv=bev(x);return Object.assign({k,ln:x.ln,ph:x.h/x.n,ps:x.s/x.n,base:x.B/x.n,be:bv.be,W:bv.W,L:bv.L},stat(k))});
 return f;
}

/* ---------- backtest: oʻtgan shamlarda qadam-baqadam yurish ---------- */
function tail(a,k){return a.length>k?a.slice(a.length-k):a}
function walkIntra(o){
 const S=G.SMC,X=G.SCALP,M=clean(o.M15,900,o.sym,o.crypto),H1=clean(o.H1,3600,o.sym,o.crypto),H4=clean(o.H4,14400,o.sym,o.crypto),fmt=o.fmt||(v=>String(v)),recs=[],byKey=new Map();
 const n=M.length,from=Math.max(120,o.from||0);let j1=-1,j4=-1,lastP=0;
 for(let i=from;i<n;i++){
  const Tc=M[i].t+900,now=Tc*1000;
  while(j1+1<H1.length&&H1[j1+1].t+3600<=Tc)j1++;
  while(j4+1<H4.length&&H4[j4+1].t+14400<=Tc)j4++;
  const m=M.slice(Math.max(0,i+1-300),i+1);
  const e1=j1>=0?H1[j1].t+3600:0,e4=j4>=0?H4[j4].t+14400:0;
  const h1=H1.slice(Math.max(0,j1+1-300),j1+1).concat(X.agg(m.filter(b=>b.t>=e1),60));
  const h4=H4.slice(Math.max(0,j4+1-200),j4+1).concat(X.agg(m.filter(b=>b.t>=e4),240));
  let A=null;try{A=guard(S.build(m,h1,h4,fmt),m,o.lv==='s')}catch(e){A=null}
  if(A&&A.dir!=='none'&&A.st!=null&&(A.state==='wait'||A.state==='in')){
   const kz=sessAt(new Date(now-1),o.crypto),key=A.dir+'|'+A.st;let rec=byKey.get(key);
   const R=scoreCore(A,{kz});
   if(!rec){const en=entry(A,R?R.sc:null,m[m.length-1].c);rec=mkRec({src:'intra',key,sym:o.sym,dir:A.dir,e:en.e,market:en.market,sl:en.sl,t1:en.t1,t2:en.t2,sc:R?R.sc:null,t:now-1,model:A.model,dp:o.dp,kz:kz.kz});
    if((rec.e-rec.sl0)*(A.dir==='buy'?1:-1)>0){recs.push(rec);byKey.set(key,rec)}}
   else if(rec.st==='pending'&&R&&R.sc>(rec.scm==null?-1:rec.scm))rec.scm=R.sc;
  }
  const live=recs.filter(r=>r.st!=='closed');
  if(live.length){const b=M.slice(Math.max(0,i-400),i+1);for(const r of live)advance(r,b,{tf:900,sb:b,stf:'M15',now})}
  if(o.onProg&&i-lastP>=50){lastP=i;o.onProg((i-from)/(n-from))}
 }
 return recs;
}
/* Juma kechqurun (NY 15:00 dan) yangi skalp ochilmaydi: hafta yopilishidan oldin likvidlik kam, dam olish kuni gap xavfi. Kripto — istisno. */
function scalpOff(d,crypto){if(crypto)return'';const p=nyAt(d);return p&&p.wd==='Fri'&&p.t>=900?'Juma kechqurun — hafta yopilishidan oldin yangi skalp ochilmaydi.':''}
function walkScalp(o){
 const X=G.SCALP,M1=clean(o.M1,60,o.sym,o.crypto),M15=clean(o.M15,900,o.sym,o.crypto),fmt=o.fmt||(v=>String(v)),recs=[],byKey=new Map(),spr=+o.spread>0?+o.spread:((INS[o.sym]||{}).sp||0);
 const n=M1.length,from=Math.max(200,o.from||0);let j=-1,lastP=0;
 for(let i=from;i<=n;i++){
  const m1=M1.slice(Math.max(0,i-600),i),T=m1[m1.length-1].t,Tc=T+60,now=Tc*1000;
  while(j+1<M15.length&&M15[j+1].t+900<=Tc)j++;
  const e15=j>=0?M15[j].t+900:0;
  const m15=M15.slice(Math.max(0,j+1-300),j+1).concat(X.agg(m1.filter(b=>b.t>=e15),15));
  const kz=sessAt(new Date(now-1),o.crypto);
  let r=null;try{r=X.build(m1,m15,{fmt,rn:o.rn,spread:spr,kz:kz.kz,kzLabel:kz.label})}catch(e){r=null}
  if(r&&r.dir!=='none'&&r.e!=null&&(r.state==='go'||r.state==='pending')&&r.choch&&r.fib&&!scalpOff(new Date(now-1),o.crypto)){
   const key=r.dir+'|'+r.fib.t0+'|'+r.choch.t2;
   if(!byKey.has(key)){const mk=r.state==='go',e=mk?r.price:r.e;
    if((e-r.sl)*(r.dir==='buy'?1:-1)>0){const rec=mkRec({src:'scalp',key,sym:o.sym,dir:r.dir,e,market:mk,sl:r.sl,t1:r.t1,t2:r.t2,t3:r.t3,sc:r.score,t:now-1,model:r.model,dp:o.dp,kz:kz.kz,sp:spr});recs.push(rec);byKey.set(key,rec)}}
  }
  const live=recs.filter(x=>x.st!=='closed');
  if(live.length){const b=tail(m1,400),sb=X.agg(m1,5);for(const x of live)advance(x,b,{tf:60,sb,stf:'M5',now})}
  if(o.onProg&&i-lastP>=100){lastP=i;o.onProg((i-from)/(n+1-from))}
 }
 return recs;
}

G.LAB={INS,TD,EXPM,W,WI,entry,SES,fmtN,nyAt,sesKey,sessAt,shut,clean,guard,nyToday,scoreCore,lotCore,swapUnits,costCalc,vplOf,mkRec,advance,summary,bucket,accMk,accCls,PRIOR,walkIntra,walkScalp,scalpOff,dupMark,newAlerts,badRec,counted};
})(typeof window!=='undefined'?window:typeof self!=='undefined'?self:globalThis);
