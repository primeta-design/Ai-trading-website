/* Skalping dvigateli: M15/M5 trend → M5 impuls → Fibonacci OTE (0.618–0.79) → M1 CHoCH tasdiq.
   Ochiq savdoni boshqarish (BE, qisman yopish, trailing, teskari CHoCH, vaqt stopi) va «keyin nima boʻladi» tahlili.
   Hammasi brauzerda ishlaydi, hech qanday kalit talab qilmaydi. */
(function(){
'use strict';
const X=window.SMC;
const FIB=[0,.5,.618,.705,.79,1,-.27,-.618];
/* Ball omillari (v3). Skalp 4 ta tarixiy sinovda (XAUUSD Iyul–Sen, Sen, Okt–Dek; EURUSD Noy–Dek; jami 358 savdo) xarajatlardan (spred) keyin ≈0R berdi:
   hech bir koʻrsatkich (bias, kill zone, sweep, OB/FVG, yumaloq daraja, R:R) uchta davrda barqaror foyda bermadi — koʻpi bilan oʻzgarib turdi.
   Faqat 3 ta shart tarixiy sinovda barqaror boʻldi va endi hal qiluvchi: EMA mos kelishi, qaytish 0.886 dan chuqur emasligi, spred xarajati ≤12% R.
   Shu uchtadan biri yoʻq boʻlsa setap «weak» boʻladi (yozilmaydi, xabar yuborilmaydi). Ball — shartlar toʻlaligi, EHTIMOL EMAS: hammasi bajarilsa ham 80 dan oshmaydi,
   chunki «katta namunada isbotlangan afzallik» (20 ball) hozircha yoʻq. Qolgan belgilar (bias, kill zone, sweep, OB/FVG, daraja, R:R) maʼlumot uchun, ball bermaydi. */
const DEEP=.886,COST=.12;
const W=[['ote','Fibonacci OTE (0.618–0.79) ga qaytdi',16],['choch','M1 da CHoCH tasdigʻi',16],['ema','EMA 9/21 (M1) va EMA 50 (M5) mos',16],['dp','Qaytish 0.886 dan chuqur emas',16],['cost','Spred xarajati stopning 12% idan kam',16],['proof','Katta tarixiy namunada isbotlangan afzallik',20],['bias','M15 trendi bilan bir tomonda',0],['sweep','Likvidlik olindi (sweep)',0],['zone','OTE ichida M5 FVG yoki OB',0],['kz','Kill zone vaqti',0],['round','Zonada yumaloq daraja',0],['rr','TP1 gacha R:R kamida 1:1.5',0]];

function ema(b,n){const k=2/(n+1),o=new Array(b.length);let v=null;for(let i=0;i<b.length;i++){v=v==null?b[i].c:v+k*(b[i].c-v);o[i]=v}return o}
function agg(b,m){const s=m*60,o=[];for(const x of b){const t=Math.floor(x.t/s)*s,L=o[o.length-1];if(L&&L.t===t){if(x.h>L.h)L.h=x.h;if(x.l<L.l)L.l=x.l;L.c=x.c}else o.push({t,o:x.o,h:x.h,l:x.l,c:x.c})}return o}
function first(b,t){let lo=0,hi=b.length;while(lo<hi){const m=(lo+hi)>>1;if(b[m].t<t)lo=m+1;else hi=m}return lo}

/* likvidlik havzalari: teng choʻqqi/pastliklar (M5), kechagi kun choʻqqi/pastligi va Osiyo sessiyasi (M15) */
function pools(M5,P5,a5,M15){
 const L=X.eqLiq(M5,P5,a5).map(q=>({kind:q.kind,price:q.price,swept:q.swept}));
 const n=M15.length,today=X.dayKey(M15[n-1].t),tb=M15.filter(x=>X.dayKey(x.t)===today);
 const pd=X.prevDay(M15);if(pd)L.push({kind:'PDH',price:pd.pdh,swept:tb.some(x=>x.h>pd.pdh)},{kind:'PDL',price:pd.pdl,swept:tb.some(x=>x.l<pd.pdl)});
 const as=X.asia(M15);if(as){const af=M15.slice(as.ia+1);L.push({kind:'Asia H',price:as.hi,swept:af.some(x=>x.h>as.hi)},{kind:'Asia L',price:as.lo,swept:af.some(x=>x.l<as.lo)})}
 return L;
}

function fin(out,o){
 if(out.dir==='none'){out.score=null;return out}
 let tot=0,sc=0;for(const[k,,w]of W){tot+=w;if(out.checks[k]&&out.checks[k].ok)sc+=w}
 sc=Math.round(sc/tot*100);
 const spr=Math.max(0,+o.spread||0);
 if(spr&&out.R&&spr/out.R>COST){sc=Math.min(sc,60);out.warn.push(`Spred stopning ${Math.round(spr/out.R*100)}% ini tashkil qiladi — bu skalp uchun qimmat (tarixda xarajat butun foydani yeb qoʻygan).`)}
 const nw=o.news;if(nw&&nw.m!=null&&nw.m>=-5&&nw.m<=15){sc=Math.min(sc,50);out.warn.push(`${nw.cur||''} ${nw.title||'Muhim yangilik'} — ${nw.m>=0?nw.m+' daqiqadan keyin':'hozirgina chiqdi'}. Yangilik atrofida kirmang.`.trim())}
 if(out.state==='late')sc=Math.min(sc,60);
 out.score=sc;return out;
}

/* M1 (≥150 sham) va M15 (≥60 sham) dan skalp setapi. o: {fmt, rn (yumaloq daraja qadami), spread, kz, kzLabel, news, minR, t1max, fresh}
   v2 qoidalari (XAUUSD M1 Sen–Dek va EURUSD M1 Noy–Dek tarixida sinalgan, research/NOTES):
   • stop kamida 2×ATR(M1)+spred (avval 0.8×ATR — M1 shovqini stopni urib ketardi);
   • TP1 koʻpi bilan 1.5R (uzoq TP1 kamdan-kam yetardi);
   • faqat «yangi» impuls: tasdiq M5 impulsi choʻqqisidan keyin 30 daqiqa ichida — keyin impuls kuchsizlanadi. */
function build(M1,M15,o){
 o=o||{};const f=o.fmt||(v=>String(+(+v).toFixed(5))),spr=Math.max(0,+o.spread||0);
 if(!M1||!M15||M1.length<150||M15.length<60)return null;
 const M5=agg(M1,5),n1=M1.length,n5=M5.length;if(n5<40)return null;
 const price=M1[n1-1].c,a1=X.atrA(M1),A1=a1[n1-1],a5=X.atrA(M5),A5=a5[n5-1];
 const P15=X.pivots(M15,3),S15=X.structure(M15,P15,3),P5=X.pivots(M5,2),S5=X.structure(M5,P5,2),P1=X.pivots(M1,2),S1=X.structure(M1,P1,2);
 const e9=ema(M1,9),e21=ema(M1,21),e50=ema(M5,50),liq=pools(M5,P5,a5,M15);
 const out={src:'scalp',price,dir:'none',state:'none',m15:X.bname(S15.tr),m5:X.bname(S5.tr),checks:{},fib:null,zone:null,rz:null,sweep:null,choch:null,e:null,sl:null,t1:null,t2:null,t3:null,tl:[],R:null,plan:'',model:'',trigger:'',inval:'',wait:'',warn:[],liq,A1,A5,ema50:e50[n5-1]};
 const ck=(ok,note)=>({ok:!!ok,note:note||''});
 out.checks.kz=ck(o.kz,o.kzLabel);
 out.checks.proof=ck(false,'Hozircha yoʻq: tarixda +0.13R, lekin namuna kichik (195 savdo). Shu sababli ball 80 dan oshmaydi.');
 const dir=S5.tr||S15.tr;
 if(!dir){out.wait='M15 va M5 da aniq yoʻnalish yoʻq — BOS yoki CHoCH kutilmoqda.';return fin(out,o)}
 const up=dir>0,sg=dir,w=up?'yuqoriga':'pastga';
 out.checks.bias=ck(S15.tr===dir,`M15: ${X.bname(S15.tr)} · M5: ${X.bname(S5.tr)}`);

 /* 1. M5 impulsi: oxirgi BOS/CHoCH oyogʻi */
 const ev=[...S5.ev].reverse().find(e=>e.dir===dir&&n5-1-e.i<=48);
 if(!ev){out.wait=`M5 da ${w} impuls (BOS/CHoCH) kutilmoqda.`;return fin(out,o)}
 let io=ev.from;for(let k=ev.from;k<=ev.i;k++)if(up?M5[k].l<M5[io].l:M5[k].h>M5[io].h)io=k;
 let ih=ev.i;for(let k=ev.i;k<n5;k++)if(up?M5[k].h>=M5[ih].h:M5[k].l<=M5[ih].l)ih=k;
 const x0=up?M5[io].l:M5[io].h,x1=up?M5[ih].h:M5[ih].l,Rg=Math.abs(x1-x0);
 if(!(Rg>=1.5*A5)){out.wait='M5 impulsi juda kichik — kuchliroq harakat kutilmoqda.';return fin(out,o)}
 const lv=p=>x1+(x0-x1)*p,zl=Math.min(lv(.618),lv(.79)),zh=Math.max(lv(.618),lv(.79));

 /* 2. impulsdan keyingi qaytish (M1) */
 const j0=Math.min(first(M1,M5[ih].t),n1-1);let jx=j0;for(let k=j0;k<Math.min(n1,j0+5);k++)if(up?M1[k].h>=M1[jx].h:M1[k].l<=M1[jx].l)jx=k;
 let jd=-1;for(let k=jx+1;k<n1;k++)if(jd<0||(up?M1[k].l<M1[jd].l:M1[k].h>M1[jd].h))jd=k;
 const deep=jd<0?x1:(up?M1[jd].l:M1[jd].h),depth=Math.max(0,(x1-deep)/(x1-x0));
 out.fib={x0,x1,t0:M5[io].t,t1:M5[ih].t,lv:FIB.map(p=>({p,price:lv(p)}))};out.zone={lo:zl,hi:zh};
 if(M1.slice(jx+1).some(x=>up?x.c<x0:x.c>x0)){out.state='invalid';out.wait=`M5 impulsi bekor boʻldi: narx ${f(x0)} (Fib 1.0) dan ${up?'past':'yuqori'}da yopildi. Yangi impuls kutilmoqda.`;return fin(out,o)}
 out.dir=up?'buy':'sell';
 let tap=-1;for(let k=jx+1;k<n1;k++)if(up?M1[k].l<=lv(.618):M1[k].h>=lv(.618)){tap=k;break}
 const pc=Math.round(depth*1000)/10;
 out.checks.ote=ck(tap>=0,tap>=0?`Qaytish ${pc}% · OTE ${f(zl)}–${f(zh)}`:`Hozircha ${pc}% qaytdi · OTE ${f(zl)}–${f(zh)}`);

 /* 3. konfluenslar */
 const F5=X.fvgs(M5,a5).filter(z=>z.dir===dir&&z.i>=io&&z.i<=ih&&z.filled<0&&z.top>=zl&&z.bottom<=zh);
 const ob=X.obFor(M5,ev),obOk=ob.top>=zl&&ob.bottom<=zh&&X.zoneState(M5,ob,ev.i+1).broken<0;
 out.checks.zone=ck(F5.length||obOk,F5.length?`M5 FVG ${f(F5[F5.length-1].bottom)}–${f(F5[F5.length-1].top)}`:obOk?`M5 OB ${f(ob.bottom)}–${f(ob.top)}`:'OTE ichida M5 FVG/OB yoʻq');
 const rn=+o.rn>0?+o.rn:0;let rp=null;if(rn){const a=Math.ceil((zl-.25*A5)/rn),b=Math.floor((zh+.25*A5)/rn);if(b>=a)rp=a*rn}
 out.checks.round=ck(rp!=null,rp!=null?`${f(rp)} — psixologik daraja`:'Zonada yumaloq daraja yoʻq');
 const side=up?['EQL','PDL','Asia L']:['EQH','PDH','Asia H'],mid=lv(.5);
 const pq=jd>=0?liq.find(q=>side.includes(q.kind)&&(up?deep<q.price&&q.price<mid&&price>q.price:deep>q.price&&q.price>mid&&price<q.price)):null;
 let sw=jd>=0?X.findSweep(M1,P1,dir,n1-1,Math.max(3,n1-1-jx)):null;if(sw&&sw.k<=jx)sw=null;
 out.sweep=pq?{p:pq.price,lab:pq.kind}:sw?{p:sw.lvl,lab:'M1',t:M1[sw.k].t}:null;
 out.checks.sweep=ck(out.sweep,pq?`${pq.kind} ${f(pq.price)} olinib, narx qaytdi`:sw?`M1 ${up?'pastligi':'choʻqqisi'} ${f(sw.lvl)} olindi`:'Qaytishda likvidlik olinmagan');
 const ce=jd>=0&&tap>=0?[...S1.ev].reverse().find(e=>e.dir===dir&&e.i>jd&&e.i>=tap&&n1-1-e.i<=90):null;
 out.checks.choch=ck(ce,ce?`M1 ${ce.type} ${f(ce.lvl)} — ${w} burilish`:tap>=0?`M1 da ${w} CHoCH kutilmoqda`:'Avval narx OTE ga kelishi kerak');
 const emaOk=up?e9[n1-1]>e21[n1-1]&&price>e50[n5-1]:e9[n1-1]<e21[n1-1]&&price<e50[n5-1];
 out.checks.ema=ck(emaOk,`EMA9 ${e9[n1-1]>e21[n1-1]?'>':'<'} EMA21 · narx EMA50 (${f(e50[n5-1])}) dan ${price>e50[n5-1]?'yuqorida':'pastda'}`);

 /* 4. kirish rejasi */
 let E,SL;
 if(ce){
  const Fm=X.fvgs(M1,a1).filter(z=>z.dir===dir&&z.i>=ce.from&&z.i<=ce.i+1&&z.filled<0),zq=Fm[Fm.length-1];
  out.rz=zq?{lo:zq.bottom,hi:zq.top,k:'FVG',t:M1[zq.i].t}:(()=>{const q=X.obFor(M1,ce);return{lo:q.bottom,hi:q.top,k:'OB',t:M1[q.i].t}})();
  E=(out.rz.lo+out.rz.hi)/2;SL=deep-sg*(.2*A1+spr);
  if((up?price<E:price>E)&&(up?price>SL:price<SL))E=price;
  out.plan='confirm';out.choch={t1:M1[ce.from].t,t2:M1[ce.i].t,p:ce.lvl,type:ce.type};
 }else{E=lv(.705);SL=x0-sg*(.25*A1+spr);out.plan='limit'}
 const mr=o.minR!=null?+o.minR:2;if(Math.abs(E-SL)<mr*A1+spr)SL=E-sg*(mr*A1+spr);   // stop kamida 2×ATR(M1)+spred — shovqindan uzoqroq
 const LM=o.lim||null;if(LM&&LM.slMax>0&&Math.abs(E-SL)>LM.slMax){SL=E-sg*LM.slMax;out.slc=1}   // v51: SL chegarasi (oltinda 60 pips) — katta stop oʻrniga tor stop
 const Rr=Math.abs(E-SL);out.R=Rr;

 /* 5. maqsadlar: Fibonacci kengaytmalari va olinmagan likvidlik */
 const unswept=q=>!M5.slice(q.i+1).some(x=>up?x.h>q.p:x.l<q.p);
 const tg=[{p:x1,lab:'Fib 0'},{p:lv(-.27),lab:'Fib −0.27'},{p:lv(-.618),lab:'Fib −0.618'},
  ...liq.filter(q=>!q.swept&&!side.includes(q.kind)).map(q=>({p:q.price,lab:q.kind})),
  ...P5.filter(q=>q.k===(up?'H':'L')&&(up?q.p>x1:q.p<x1)&&unswept(q)).map(q=>({p:q.p,lab:up?'M5 choʻqqi':'M5 pastlik'}))]
  .filter(c=>up?c.p>E+.3*Rr:c.p<E-.3*Rr).sort((a,b)=>up?a.p-b.p:b.p-a.p);
 const rr=p=>Math.abs(p-E)/Rr,beyond=(p,ref)=>up?p>ref:p<ref;
 let T1=tg.find(c=>rr(c.p)>=1)||{p:E+sg*1.5*Rr,lab:'1.5R'};
 const tm=o.t1max!=null?+o.t1max:1.5;if(tm>0&&rr(T1.p)>tm)T1={p:E+sg*tm*Rr,lab:tm+'R'};   // TP1 uzoq boʻlsa — realistik nishon
 const T2=tg.find(c=>beyond(c.p,T1.p)&&rr(c.p)>=Math.max(2,rr(T1.p)+.5))||{p:E+sg*Math.max(2.5*Rr,Math.abs(T1.p-E)+Rr),lab:'2.5R'};
 const T3=tg.find(c=>beyond(c.p,T2.p)&&rr(c.p)>=Math.max(3,rr(T2.p)+.5))||{p:E+sg*Math.max(4*Rr,Math.abs(T2.p-E)+1.5*Rr),lab:'4R'};
 if(LM&&LM.tpMax>0){const far=T=>T&&Math.abs(T.p-E)>LM.tpMax;for(const T of[T2,T3])if(far(T)){T.p=E+sg*LM.tpMax;T.lab='chegara'}if(beyond(T2.p,T1.p)&&!beyond(T3.p,T2.p))T3.p=null}   // v51: nishon chegarasi (oltinda 200 pips)
 Object.assign(out,{e:E,sl:SL,t1:T1.p,t2:T2.p,t3:T3.p,tl:[T1.lab,T2.lab,T3.lab]});
 out.checks.rr=ck(rr(T1.p)>=1.5,`TP1 gacha 1:${rr(T1.p).toFixed(1)}`);

 /* 6. holat */
 const d=(price-E)*sg/Rr;
 out.state=ce?(d>1?'late':d>.3?'pending':'go'):tap>=0?'zone':'wait';
 if(LM&&LM.slMax>0&&out.state==='go'&&Math.abs(price-SL)>LM.slMax){SL=price-sg*LM.slMax;out.sl=SL;out.slc=1}   // bozor narxida kirilganda ham SL chegaradan oshmasin
 const age=Math.round((M1[n1-1].t+60-M5[ih].t)/60),fr=o.fresh!=null?+o.fresh:30;out.age=age;
 if(fr>0&&age>fr&&out.state!=='late'){out.state='stale'}
 /* v3 sifat shartlari: tasdiq bor, lekin shu uchtadan biri bajarilmasa — «weak» (tarixda bunday skalplar foyda bermagan) */
 out.checks.dp=ck(depth<DEEP,`Qaytish ${pc}% (0.886 dan chuqur boʻlsa impuls zaiflashgan)`);
 const cs=spr>0?spr/Rr:0;out.checks.cost=ck(cs<=COST,spr>0?`Spred ${f(spr)} = stopning ${Math.round(cs*100)}% i`:'Spred berilmagan');
 if(out.state==='go'||out.state==='pending'){const why=[];if(!emaOk)why.push('EMA mos emas');if(depth>=DEEP)why.push('qaytish juda chuqur');if(cs>COST)why.push('spred qimmat');if(why.length){out.state='weak';out.weak=why}}
 out.model=[out.sweep?(out.sweep.lab==='M1'?'M1 sweep':out.sweep.lab+' sweep'):'',`M5 ${ev.type} impulsi`,'Fib OTE',ce?'M1 '+ce.type:''].filter(Boolean).join(' + ');
 out.trigger=out.state==='wait'?`Narx ${f(zl)}–${f(zh)} (OTE) ga qaytishini kuting. Limit order: ${f(E)} (0.705).`
  :out.state==='zone'?`Narx OTE da. M1 da ${w} CHoCH chiqsa — kiring (yoki limit ${f(E)}).`
  :out.state==='go'?`Tasdiq bor: hozir ${f(E)} atrofida kiring${out.rz&&E!==price?` (M1 ${out.rz.k} ${f(out.rz.lo)}–${f(out.rz.hi)})`:' (bozor narxida)'}.`
  :out.state==='pending'?`Tasdiq bor, lekin narx kirishdan ${d.toFixed(1)}R uzoqlashdi: ${f(E)} ga ${up?'buy':'sell'} limit qoʻying${out.rz?` (M1 ${out.rz.k})`:''}. Quvmang.`
  :out.state==='stale'?`Impuls eskirdi: ${age} daqiqa oʻtdi (30 dan koʻp). Kech kirishlar tarixda yomon ishlagan — yangi M5 impulsini kuting.`
  :out.state==='weak'?`Sifat past: ${(out.weak||[]).join(', ')}. Bunday skalplar tarixda foyda bermagan — oʻtkazib yuboring, yangi setapni kuting.`
  :`Kech: narx kirishdan ${d.toFixed(1)}R uzoqlashdi — quvmang, keyingi qaytishni kuting.`;
 out.inval=`${f(x0)} (Fib 1.0) dan ${up?'past':'yuqori'}da yopilsa — setap bekor.`;
 if(depth>.886&&!ce)out.warn.push('Qaytish juda chuqur (0.886 dan oshdi) — impuls zaiflashgan boʻlishi mumkin.');
 return fin(out,o);
}

/* Ochiq savdoni bitta yangilanish boʻyicha boshqarish.
   tr: {dir,e,sl0,sl,t1,t2,t3,opened(ms),mode,part,real,fl,best,worst,lt,slAt}
   c: {bars (boshqaruv TF), tf (sek), sb (tuzilma TF shamlari), stf ('M5'|'M15'), now, kzEnd, news, fri, fmt} */
function manage(tr,c){
 const b=c.bars;if(!b||b.length<2)return null;
 const up=tr.dir==='buy',sg=up?1:-1,R0=Math.abs(tr.e-tr.sl0);if(!(R0>0))return null;
 const f=c.fmt||(v=>String(+(+v).toFixed(5))),tf=c.tf||60,now=c.now||Date.now(),n=b.length,price=b[n-1].c;
 const T=JSON.parse(JSON.stringify(tr));T.fl=T.fl||{};if(T.sl==null)T.sl=T.sl0;T.part=T.part||0;T.real=T.real||0;
 const LK=T.lk!=null?+T.lk:null,plain=LK!=null||T.pl==='p';   // v56: qulf rejasi — TP1 da hech narsa yopilmaydi, SL kirishdan foydali tomonga (lk) suriladi; struktura boʻyicha surish yoʻq (tarixiy sinov bilan bir xil)
 const F1=plain?0:T.f1>0?+T.f1:.5,F2=T.f2>0?+T.f2:.3,pct=v=>Math.round(v*100)+'%';   // v51: qisman yopish ulushlari yozuvda boʻlishi mumkin (trend: 30% / 40%)
 const ev=[],Rof=p=>(p-T.e)*sg/R0,last=[T.t3,T.t2,T.t1].find(v=>v!=null),beR=T.be!=null?+T.be:(T.mode==='scalp'?1.5:1);
 if(T.st==='pending'){
  const cT=Math.floor((T.created||T.opened)/1000/tf)*tf+tf;let fill=null;
  for(let i=0;i<n;i++){const x=b[i];if(x.t<cT)continue;
   if(up?x.l<=T.e:x.h>=T.e){fill=x;break}
   if(T.t1!=null&&(up?x.h>=T.t1:x.l<=T.t1)){T.st='closed';T.res='skip';T.R=null;T.xt=now;ev.push({k:'xskip',m:`Narx kirishga qaytmasdan TP1 (${f(T.t1)}) ga yetdi — limit orderni bekor qiling.`});return{T,ev,price,cur:0,bR:0}}}
  if(!fill&&(up?price<=T.e:price>=T.e))fill={t:Math.floor(now/1000/tf)*tf};
  if(!fill){if(!T.fl.pexp&&(now-(T.created||T.opened))/6e4>=(T.mode==='scalp'?30:240)){T.fl.pexp=1;ev.push({k:'pexp',m:`Limit order ${T.mode==='scalp'?'30 daqiqada':'4 soatda'} ishlamadi — setap eskirgan boʻlishi mumkin, bekor qilishni oʻylang.`})}
   T.next=`Limit order: narx ${f(T.e)} ga qaytsa savdo ochiladi. Ochilmasdan TP1 ga yetsa — orderni bekor qiling.`;return{T,ev,price,cur:0,bR:0}}
  T.st='open';T.opened=Math.max(T.created||0,fill.t*1000);T.lt=0;T.best=T.worst=null;ev.push({k:'fill',m:`Limit order ishladi: ${f(T.e)} — savdo ochildi. SL ${f(T.sl)}.`});
 }
 const startT=Math.floor(T.opened/1000/tf)*tf+tf;
 const exit=(p,why)=>{
  T.st='closed';T.exit=p;T.xt=now;const r=T.real+(1-T.part)*Rof(p);T.R=Math.round(r*100)/100;
  const k=why==='tp'?'tp':Math.abs(Rof(p))<.05?'be':Rof(p)>0?'trail':'sl';
  T.res=k==='tp'?'tp2':T.R>.05?'tp1':T.R<-.05?'sl':'be';
  const rs=`${T.R>=0?'+':''}${T.R.toFixed(2)}R`;
  ev.push({k:'x'+k,m:k==='tp'?`Oxirgi maqsad ✓ ${f(p)}: savdoni toʻliq yoping. Natija ${rs}.`
   :k==='be'?`Narx kirishga (${f(p)}) qaytdi — savdo zararsiz yopildi${T.part?`, qisman foyda bilan: ${rs}`:''}.`
   :k==='trail'?`Himoya SL ${f(p)} da ishladi — foyda saqlandi: ${rs}.`
   :`SL ${f(p)} ga tegdi: ${rs}. Zarar rejadagi chegarada qoldi.`});
 };
 const step=x=>{
  if(T.st==='closed')return;
  if(x.t*1000>(T.slAt||0)&&(up?x.l<=T.sl:x.h>=T.sl)){exit(T.sl,'stop');return}
  const fx=up?x.h:x.l,ax=up?x.l:x.h;
  if(T.best==null||(up?fx>T.best:fx<T.best))T.best=fx;if(T.worst==null||(up?ax<T.worst:ax>T.worst))T.worst=ax;
  const reach=L=>L!=null&&(up?x.h>=L:x.l<=L);
  if(reach(last)){exit(last,'tp');return}
  if(LK!=null){if(!T.fl.tp1&&T.t1!=null&&reach(T.t1)){T.fl.tp1=1;if((LK-T.sl)*sg>0){T.sl=LK;T.slAt=x.t*1000}
   ev.push({k:'lock',m:`Foyda qulflandi ✓ narx ${f(T.t1)} ga yetdi: SL ni ${f(LK)} ga suring.`})}return}
  if(!T.fl.tp1&&T.t1!=null&&reach(T.t1)){T.fl.tp1=1;T.real+=F1*Rof(T.t1);T.part=F1;if(Rof(T.sl)<0){T.sl=T.e;T.slAt=x.t*1000}
   ev.push({k:'tp1',m:F1===.5?`TP1 ✓ ${f(T.t1)}: pozitsiyaning yarmini yoping va SL ni kirish narxiga (${f(T.e)}) suring.`:`TP1 ✓ ${f(T.t1)}: pozitsiyaning ${pct(F1)} ini yoping va SL ni kirish narxiga (${f(T.e)}) suring.`})}
  if(!T.fl.tp2&&T.t2!=null&&T.t2!==last&&reach(T.t2)){T.fl.tp2=1;T.real+=F2*Rof(T.t2);T.part=Math.min(F1+F2,T.part+F2);if(T.t1!=null&&(up?T.t1>T.sl:T.t1<T.sl)){T.sl=T.t1;T.slAt=x.t*1000}
   ev.push({k:'tp2',m:`TP2 ✓ ${f(T.t2)}: yana ${pct(F2)} yoping va SL ni TP1 (${f(T.t1)}) ga suring. Qolgani ${f(last)} gacha.`})}
  if(!T.fl.be&&!T.fl.tp1&&beR>0&&Rof(fx)>=beR&&Rof(T.sl)<0){T.fl.be=1;T.sl=T.e;T.slAt=x.t*1000;
   ev.push({k:'be',m:`+${beR}R foydada: SL ni kirish narxiga (${f(T.e)}) suring — endi zarar yoʻq.`})}
 };
 for(let i=0;i<n-1&&T.st!=='closed';i++){const x=b[i];if(x.t<startT||x.t<=(T.lt||0))continue;step(x);if(T.st!=='closed')T.lt=x.t}
 if(T.st!=='closed'&&b[n-1].t>=startT)step(b[n-1]);
 if(T.st!=='closed'&&(up?price<=T.sl:price>=T.sl))exit(T.sl,'stop');
 if(T.best==null||(up?price>T.best:price<T.best))T.best=price;

 /* tuzilma: trailing va teskari CHoCH */
 const sb=c.sb||b,stf=c.stf||'';
 if(T.st!=='closed'&&!plain&&sb.length>=20){
  const a=X.atrA(sb),A=a[sb.length-1],P=X.pivots(sb,2),St=X.structure(sb,P,2),ix=first(sb,Math.floor(T.opened/1000));
  if(T.fl.tp1){const q=P.filter(q=>q.k===(up?'L':'H')&&q.i>=ix&&q.i+2<=sb.length-1).pop();
   if(q&&!T.fl['tr'+sb[q.i].t]){const ns=q.p-sg*.15*A;if((ns-T.sl)*sg>=.2*R0&&(price-ns)*sg>=.3*A){T.fl['tr'+sb[q.i].t]=1;T.sl=ns;T.slAt=now;
    ev.push({k:'trail',m:`SL ni ${f(ns)} ga suring — oxirgi ${stf} ${up?'pastligi':'choʻqqisi'} ${f(q.p)} ${up?'ostiga':'ustiga'}. Himoyadagi foyda: ${(T.real+(1-T.part)*Rof(ns)).toFixed(2)}R.`})}}}
  const oe=St.ev.filter(e=>e.dir===-sg&&e.i>=ix).pop();
  if(oe&&!T.fl['o'+sb[oe.i].t]){T.fl['o'+sb[oe.i].t]=1;const cr=Rof(price);
   ev.push({k:'opp',m:cr>.3?`${stf} da teskari ${oe.type} (${f(oe.lvl)}): foyda bor — qolganini yoping yoki SL ni yaqinroq suring.`
    :cr>-.3?`${stf} da teskari ${oe.type} (${f(oe.lvl)}): setap kuchsizlandi — kirish narxi atrofida chiqishni oʻylang.`
    :`${stf} da teskari ${oe.type} (${f(oe.lvl)}): narx sizga qarshi. SL ni kutmasdan kichikroq zarar bilan chiqishni oʻylang.`})}
 }
 /* vaqt, sessiya va yangilik */
 const mins=(now-T.opened)/6e4,bR=Rof(T.best);
 if(T.st!=='closed'){
  if(!plain&&!T.fl.time&&bR<.5&&mins>=(T.mode==='scalp'?20:120)){T.fl.time=1;ev.push({k:'time',m:T.mode==='scalp'?`${Math.round(mins)} daqiqa oʻtdi, savdo 0.5R ham bermadi — skalp ishlamayapti. Yopishni yoki SL ni qisqartirishni oʻylang.`:`${Math.round(mins/60)} soatdan beri harakat yoʻq — setap kuchini yoʻqotgan boʻlishi mumkin.`})}
  const hold=T.om>0?+T.om:T.mode==='scalp'?60:240;
  if(!T.fl.tmax&&mins>=hold){T.fl.tmax=1;ev.push({k:'tmax',m:T.mode==='scalp'?`Vaqt chegarasi: ${hold} daqiqa oʻtdi — skalp uzoq ushlanmaydi. Bozor narxida yoping (hozir ${Rof(price)>=0?'+':''}${Rof(price).toFixed(2)}R).`:`Vaqt chegarasi: ${Math.round(hold/60)} soat oʻtdi — kun ichi savdosi kunlab ushlanmaydi. Bozor narxida yoping (hozir ${Rof(price)>=0?'+':''}${Rof(price).toFixed(2)}R).`})}
  if(T.mode==='scalp'&&c.kzEnd&&!T.fl.kz){T.fl.kz=1;ev.push({k:'kz',m:'Kill zone tugadi — likvidlik kamayadi. Skalpni yoping yoki SL ni kirishga suring.'})}
  if(c.news&&c.news.m>=0&&c.news.m<=15&&!T.fl['n'+c.news.t]){T.fl['n'+c.news.t]=1;ev.push({k:'news',m:`${c.news.m} daqiqadan keyin — ${(c.news.cur||'')+' '+(c.news.title||'muhim yangilik')}: SL ni kirishga suring yoki foydani oling.`.replace(/\s+/g,' ')})}
  if(c.fri&&!T.fl.wk){T.fl.wk=1;ev.push({k:'wk',m:'Juma kechasi: savdoni dam olish kunlariga qoldirmang — dushanba narx sakrashi (gap) mumkin.'})}
 }
 T.next=T.st==='closed'?'':plain?(T.fl.tp1&&LK!=null?`Foyda qulflangan: SL ${f(T.sl)}. Nishon ${f(last)}.`:LK!=null?`SL ${f(T.sl)}. Narx ${f(T.t1)} ga yetsa, SL ni ${f(LK)} ga suring. Nishon ${f(last)}.`:`SL ${f(T.sl)}. Nishon ${f(last)}.`):T.fl.tp2?`Qolgan ${pct(1-F1-F2)} ${f(last)} gacha. SL ${f(T.sl)} da.`
  :T.fl.tp1?`${F1===.5?'Qolgan yarmi':'Qolgan '+pct(1-F1)} ${f(T.t2!=null?T.t2:last)} gacha. SL ${f(T.sl)} da; yangi ${stf} ${up?'pastligi':'choʻqqisi'} hosil boʻlsa, SL ni uning ${up?'ostiga':'ustiga'} surish kerak.`
  :T.fl.be?`SL kirishda — zarar yoʻq. TP1 ${f(T.t1)} da ${F1===.5?'yarmini':pct(F1)+' ini'} yoping.`
  :`SL ${f(T.sl)} da. Narx ${f(T.e+sg*beR*R0)} (${beR}R) ga yetsa, SL ni kirishga suring. TP1 ${f(T.t1)} da ${F1===.5?'yarmini':pct(F1)+' ini'} yoping.`;
 return{T,ev,price,cur:Rof(price),bR};
}

/* «Keyin nima boʻladi»: impuls kuchi, oldindagi qarshi zona, olinmagan likvidlik, qayta kirish zonasi, ssenariy chegarasi. */
function next(dir,sb,price,o,closed){
 o=o||{};const f=o.fmt||(v=>String(+(+v).toFixed(5))),up=dir==='buy',sg=up?1:-1,n=sb?sb.length:0,stf=o.stf||'';
 if(n<20)return null;
 const a=X.atrA(sb),A=a[n-1],P=X.pivots(sb,2),St=X.structure(sb,P,2),F=X.fvgs(sb,a),L=[];
 const k=Math.min(6,n),lb=sb.slice(-k),wd=lb.filter(x=>(x.c-x.o)*sg>0).length,body=lb.reduce((s,x)=>s+Math.abs(x.c-x.o),0)/k;
 const mom=wd>=4&&body>=.4*A?'strong':wd<=2?'against':'weak';
 L.push(mom==='strong'?`Impuls kuchli: oxirgi ${k} ta ${stf} shamdan ${wd} tasi ${up?'yuqoriga':'pastga'} yopildi.`:mom==='against'?`Bosim teskari: oxirgi ${k} ta ${stf} shamdan ${k-wd} tasi qarshi tomonga yopildi.`:'Harakat sekinlashdi: shamlar kichik va ikki tomonga.');
 const opp=F.filter(z=>z.dir===-sg&&z.filled<0&&(up?z.bottom>price&&z.bottom-price<4*A:z.top<price&&price-z.top<4*A)).sort((x,y)=>up?x.bottom-y.bottom:y.top-x.top)[0];
 if(opp)L.push(`Oldinda qarshi zona: ${up?'bearish':'bullish'} FVG ${f(opp.bottom)}–${f(opp.top)} — u yerda sekinlashishi mumkin.`);
 const liq=(o.liq||[]).filter(q=>!q.swept&&(up?q.price>price:q.price<price)).map(q=>({p:q.price,lab:q.kind}));
 const pv=P.filter(q=>q.k===(up?'H':'L')&&(up?q.p>price:q.p<price)&&!sb.slice(q.i+1).some(x=>up?x.h>q.p:x.l<q.p)).map(q=>({p:q.p,lab:`${stf} ${up?'choʻqqisi':'pastligi'}`}));
 const tg=[...liq,...pv].sort((x,y)=>up?x.p-y.p:y.p-x.p).filter((t,i,arr)=>i===0||Math.abs(t.p-arr[i-1].p)>.3*A).slice(0,3);
 if(tg.length)L.push(`Keyingi maqsadlar (olinmagan likvidlik): ${tg.map(t=>`${f(t.p)} (${t.lab})`).join(', ')}.`);
 const rt=F.filter(z=>z.dir===sg&&z.filled<0&&(up?z.top<price:z.bottom>price)&&Math.abs(price-(z.top+z.bottom)/2)<5*A).pop();
 if(rt)L.push(`Narx qaytsa, qayta kirish zonasi: ${up?'bullish':'bearish'} FVG ${f(rt.bottom)}–${f(rt.top)}.`);
 const rg=X.dealing(sb,P);if(rg&&rg.high>rg.low){const pos=(price-rg.low)/(rg.high-rg.low);if(up&&pos>.8)L.push('Narx diapazonning yuqori qismida (premium): davom etishdan oldin pullback boʻlishi mumkin.');if(!up&&pos<.2)L.push('Narx diapazonning pastki qismida (discount): davom etishdan oldin pullback boʻlishi mumkin.')}
 const iv=P.filter(q=>q.k===(up?'L':'H')&&(up?q.p<price:q.p>price)).pop();
 if(iv)L.push(`Ssenariy buziladi: ${stf} shami ${f(iv.p)} dan ${up?'past':'yuqori'}da yopilsa.`);
 const le=St.ev[St.ev.length-1],turned=le&&le.dir===-sg&&n-1-le.i<=6;
 const rz=rt?`${f(rt.bottom)}–${f(rt.top)}`:'';
 const verdict=closed?(turned?'Struktura teskari buzildi — shu yoʻnalishda qayta kirmang, yangi setapni kuting.'
   :mom==='strong'&&!opp?`Trend davom etyapti${tg[0]?` (keyingi maqsad ${f(tg[0].p)})`:''}. Quvmang: qayta kirish uchun ${rz?`narx ${rz} zonaga`:'pullbackka'} qaytishi va tasdiqni kuting.`
   :mom==='against'?`Pullback ketyapti. ${rz?`${rz} zonada`:'Keyingi zonada'} yangi tasdiq chiqsa, qayta kirish mumkin.`
   :'Bozor muvozanatda — keyingi aniq setapni kuting.')
  :turned?'Ehtiyot: struktura teskari buzildi — trend almashishi mumkin, yangi savdoga shoshilmang.'
  :mom==='strong'&&!opp?`Davom ssenariysi ustun${tg[0]?`: keyingi maqsad ${f(tg[0].p)}`:''}.`
  :mom==='against'?'Pullback boshlangan: foydani himoya qiling.'
  :'Muvozanat: foydaning bir qismini olib, qolganini zararsiz (BE) ushlash maʼqul.';
 return{mom,lines:L,targets:tg,opp:opp?{lo:opp.bottom,hi:opp.top}:null,retest:rt?{lo:rt.bottom,hi:rt.top}:null,inval:iv?iv.p:null,verdict};
}

window.SCALP={build,manage,next,agg,ema,W,FIB};
})();
