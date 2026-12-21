/* Daraja xaritasi (v45): Fibonachchi (H1/H4 swing oyoqlari), swing S/R, yaxlit narx (50 va 100), kecha/hafta High-Low, Osiyo/London High-Low.
   Har daraja uchun — shu turdagi darajaga BIRINCHI marta tegishda tarixda nima boʻlgani: narx darajadan 1 ATR qaytdimi yoki 1 ATR oʻtib ketdimi
   (6.9 yillik oltin, M15, tasodifiy darajalar bilan solishtirilgan; research/level_react.js, jadval — STAT).
   Xulosa: hech bir daraja turi tasodifiy narxdan sezilarli yaxshi qaytarmaydi, sabablarning koʻpayishi ham qaytishni oshirmaydi.
   Shuning uchun xarita — maʼlumot va sabablar roʻyxati; u signal bali yoki aniqligini oshirmaydi. Hisob faqat berilgan shamlargacha (kelajakka qaramaydi). */
(function(G){
'use strict';
const SM=G.SMC;
const RET=[.236,.382,.5,.618,.705,.786],EXT=[1,1.272,1.618,2,2.618];
const LP={H1:3,H4:2},MINK={H1:3,H4:2.5},TTL={H1:240,H4:120},SEC={H1:3600,H4:14400};
/* STAT[kalit] = [hodisalar soni, qaytish ulushi, 95% CI past, CI yuqori, oʻrtacha reaksiya (ATR), median (ATR)].
   Qaytish — narx darajadan 1 ATR teskari ketmasdan oldin 1 ATR qaytgan (qaror topilgan hodisalar ichida). null — tasodifiy daraja. */
const STAT=/*STAT*/{"cf|H1|0":[2265,0.473,0.453,0.494,1.83,0.91],"cf|H1|1":[5686,0.466,0.45,0.48,1.81,0.87],"cf|H1|2":[6006,0.48,0.464,0.497,1.84,0.92],"cf|H1|3":[18171,0.457,0.444,0.471,1.68,0.79],"cf|H4|1":[311,0.508,0.457,0.562,1.8,1.03],"cf|H4|2":[674,0.504,0.463,0.542,1.9,1.01],"cf|H4|3":[6982,0.468,0.45,0.487,1.66,0.86],"fibext|H1|1":[2179,0.444,0.422,0.465,1.6,0.73],"fibext|H1|1.272":[1587,0.45,0.425,0.474,1.74,0.76],"fibext|H1|1.618":[1218,0.435,0.401,0.467,1.7,0.77],"fibext|H1|2":[934,0.433,0.394,0.47,1.56,0.71],"fibext|H1|2.618":[659,0.434,0.396,0.48,1.72,0.75],"fibext|H4|1":[812,0.454,0.415,0.488,1.61,0.8],"fibext|H4|1.272":[592,0.421,0.375,0.465,1.49,0.71],"fibext|H4|1.618":[446,0.426,0.378,0.473,1.53,0.72],"fibext|H4|2":[343,0.5,0.438,0.56,1.66,0.96],"fibext|H4|2.618":[248,0.488,0.421,0.557,1.68,0.94],"fibret|H1|0.236":[349,0.499,0.45,0.545,1.9,0.98],"fibret|H1|0.382":[1026,0.488,0.457,0.518,1.82,0.96],"fibret|H1|0.5":[1495,0.497,0.472,0.521,1.86,0.99],"fibret|H1|0.618":[1789,0.504,0.483,0.525,1.88,1.01],"fibret|H1|0.705":[1887,0.496,0.474,0.521,1.86,0.98],"fibret|H1|0.786":[1965,0.481,0.458,0.504,1.77,0.91],"fibret|H4|0.236":[140,0.507,0.429,0.593,1.93,1.13],"fibret|H4|0.382":[428,0.521,0.473,0.57,1.94,1.11],"fibret|H4|0.5":[583,0.511,0.47,0.552,1.9,1.09],"fibret|H4|0.618":[662,0.486,0.452,0.526,1.75,0.94],"fibret|H4|0.705":[699,0.485,0.448,0.525,1.67,0.91],"fibret|H4|0.786":[724,0.47,0.436,0.505,1.7,0.88],"null|H1":[49148,0.478,0.467,0.489,1.85,0.9],"null|H4":[16235,0.469,0.451,0.488,1.7,0.87],"ref|AsH":[1020,0.451,0.417,0.481,1.69,0.82],"ref|AsL":[1030,0.491,0.461,0.523,1.93,0.95],"ref|LoH":[1106,0.462,0.432,0.495,1.86,0.81],"ref|LoL":[1166,0.481,0.452,0.514,1.89,0.91],"ref|PDH":[1097,0.429,0.397,0.463,1.64,0.64],"ref|PDL":[1046,0.471,0.439,0.506,1.7,0.87],"ref|PWH":[224,0.411,0.349,0.477,1.52,0.61],"ref|PWL":[213,0.465,0.39,0.543,1.67,0.91],"round|r100":[1510,0.426,0.402,0.45,1.54,0.74],"round|r50":[1529,0.445,0.419,0.469,1.69,0.8],"swing|H1|H":[3531,0.445,0.427,0.465,1.67,0.74],"swing|H1|L":[3472,0.485,0.47,0.507,1.83,0.91],"swing|H4|H":[1238,0.433,0.401,0.469,1.56,0.73],"swing|H4|L":[1143,0.504,0.474,0.538,1.79,1.02]}/*END*/;
const rnd=(v,d)=>{const k=Math.pow(10,d==null?5:d);return Math.round(v*k)/k};
function atrA(B,n){n=n||14;const a=new Array(B.length);let v=0;for(let i=0;i<B.length;i++){const x=B[i],tr=i?Math.max(x.h-x.l,Math.abs(x.h-B[i-1].c),Math.abs(x.l-B[i-1].c)):x.h-x.l;v=i<n?(v*i+tr)/(i+1):(v*(n-1)+tr)/n;a[i]=v}return a}
/* Zigzag oyoqlari va pivotlar: tadqiqot (level_react.js) bilan bir xil qoida — fraktal pivot (H1: 3, H4: 2 sham), oyoq kamida 3×ATR (H4: 2.5×ATR),
   bir xil turdagi ketma-ket pivotdan ekstremali olinadi (oyoq choʻziladi, eskisi oʻrnini yangisiga beradi). */
function legsOf(B,tf){
 const L=LP[tf],n=B.length,a=atrA(B),Z=[],legs=[],piv=[];
 for(let m=2*L;m<n;m++){
  const i=m-L;let H=true,W=true;
  for(let k=1;k<=L;k++){if(!(B[i].h>B[i-k].h&&B[i].h>=B[i+k].h))H=false;if(!(B[i].l<B[i-k].l&&B[i].l<=B[i+k].l))W=false}
  if(H===W)continue;
  const q={i,p:H?B[i].h:B[i].l,k:H?'H':'L',m};piv.push(q);
  let ext=false;
  if(!Z.length)Z.push(q);else{const last=Z[Z.length-1];if(last.k===q.k){if(q.k==='H'?q.p>last.p:q.p<last.p){Z[Z.length-1]=q;ext=true}else continue}else Z.push(q)}
  if(Z.length<2)continue;
  const p1=Z[Z.length-1],p0=Z[Z.length-2],size=Math.abs(p1.p-p0.p);if(size<MINK[tf]*a[m])continue;
  const dir=p1.p>p0.p?1:-1;
  if(ext)for(const g of legs)if(!g.sup&&g.p0.i===p0.i&&g.dir===dir)g.sup=1;
  legs.push({p0,p1,dir,m,size,atr:a[m],sup:0});
 }
 return{legs,piv,a};
}
const f1=(v)=>String(+(+v).toFixed(3));
const NAMES={PDH:'Kechagi High',PDL:'Kechagi Low',PWH:'Oʻtgan hafta High',PWL:'Oʻtgan hafta Low',AsH:'Osiyo High',AsL:'Osiyo Low',LoH:'London High',LoL:'London Low'};
function label(x){
 if(x.k==='fibret')return`Fib ${f1(x.r)} · ${x.tf} oyoq`;
 if(x.k==='fibext')return`Fib uzaytma ${f1(x.r)} · ${x.tf} oyoq`;
 if(x.k==='swing')return`Swing ${x.s==='H'?'High':'Low'} · ${x.tf}`;
 if(x.k==='round')return`Yaxlit narx ${x.v}`;
 return NAMES[x.r]||x.r;
}
function statKey(x){
 if(x.k==='fibret')return`fibret|${x.tf}|${f1(x.r)}`;
 if(x.k==='fibext')return`fibext|${x.tf}|${f1(x.r)}`;
 if(x.k==='swing')return`swing|${x.tf}|${x.s}`;
 if(x.k==='round')return`round|${x.cls}`;
 return`ref|${x.r}`;
}
/* Daraja turining tarixiy natijasi: qaytish ulushi va tasodifiy daraja bilan farqi.
   v: 'up' — tasodifiydan koʻproq qaytgan (CI quyi chegarasi tasodifiydan ≥1 punkt yuqori va farq ≥5 punkt), 'dn' — koʻproq oʻtib ketgan (CI yuqori chegarasi tasodifiydan ≥1 punkt past va farq ≤−4 punkt),
   'eq' — farq yoʻq, 'few' — maʼlumot kam. Chegaralar ataylab qattiq: bir necha oʻnlab turni solishtirganda tasodifan «farq» chiqishi mumkin. */
function stat(x){return statOf(statKey(x))}
function statOf(key){
 const s=STAT[key],nb=STAT['null|'+(/\|H4\|/.test(key)?'H4':'H1')];if(!s||!nb)return null;
 const d=s[1]-nb[1];let v='eq';
 if(s[2]==null||s[3]==null)v='few';else if(s[2]>nb[1]+.01&&d>=.05)v='up';else if(s[3]<nb[1]-.01&&d<=-.04)v='dn';
 return{n:s[0],p:s[1],lo:s[2],hi:s[3],rx:s[4],med:s[5],base:nb[1],v,d};
}
function dayNum(t){const q=SM.ny(t+7*3600);return Math.floor(Date.UTC(q.y,q.mo-1,q.d)/864e5)}
function nyMin(t){const q=SM.ny(t);return q.h*60+q.mi}
const tmOf=t=>(nyMin(t)-1020+1440)%1440;   // savdo kuni NY 17:00 da boshlanadi
/* Daraja xaritasi. M — M15, H1, H4: yopilgan shamlar (oxirgisi shakllanayotgan boʻlishi mumkin) [{t,o,h,l,c}], t — soniya.
   Qaytaradi: {price, atr (H1), atr4, levels:[{k,tf,p,r,s,cls,v,src,lab,da,u,stat}], zones:[{lo,hi,mid,items,n,kind,da,fam}]} yoki null.
   Zonalar faqat tegilmagan darajalardan tuziladi (eni ≤ 0.5 ATR); n — zonadagi mustaqil manbalar (alohida oyoq / swing / yaxlit narx / kecha-hafta) soni.
   u — daraja hali tegilmagan (birinchi tegish kutilmoqda). Tarixiy statistika (stat) faqat shunday darajalar uchun: u «birinchi tegish» uchun hisoblangan. */
function build(M,H1,H4,o){
 o=o||{};
 if(!SM||!M||M.length<30||!H1||H1.length<40||!H4||H4.length<25)return null;
 const px=M[M.length-1].c,a1=atrA(H1),A1=a1[a1.length-1],A4=atrA(H4)[H4.length-1];
 if(!(A1>0)||!(px>0))return null;
 const tEnd=M[M.length-1].t+900,lv=[];
 const add=x=>{x.p=rnd(x.p,5);x.lab=label(x);x.d=x.p-px;x.da=Math.abs(x.d)/A1;x.stat=x.u?stat(x):null;lv.push(x)};
 // bir daraja uchun: boshlangʻich vaqtdan keyin narx unga tegdimi? (H1/H4 shamlari + M15)
 const touchedFrom=(t0,p)=>{for(const b of H1)if(b.t+3600>t0&&b.l<=p&&p<=b.h)return true;for(const b of M)if(b.t>=t0&&b.l<=p&&p<=b.h)return true;return false};
 for(const tf of['H1','H4']){
  const B=tf==='H1'?H1:H4,sec=SEC[tf],A=tf==='H1'?A1:A4,nB=B.length;
  const forming=B[nB-1].t+sec>tEnd,Bc=forming?B.slice(0,-1):B;
  if(Bc.length<2*LP[tf]+5)continue;
  const {legs,piv,a}=legsOf(Bc,tf);
  // oyoqdan keyingi harakat: B ning oxirigacha shamlar + undan keyingi M15
  const after=(i1)=>{let mn=Infinity,mx=-Infinity,cmn=Infinity,cmx=-Infinity;
   for(let j=i1+1;j<nB;j++){const b=B[j];if(b.l<mn)mn=b.l;if(b.h>mx)mx=b.h;if(b.c<cmn)cmn=b.c;if(b.c>cmx)cmx=b.c}
   const tl=B[nB-1].t+sec;for(const b of M)if(b.t>=tl){if(b.l<mn)mn=b.l;if(b.h>mx)mx=b.h;if(b.c<cmn)cmn=b.c;if(b.c>cmx)cmx=b.c}   // B qoplamagan soʻnggi M15 shamlari
   return{mn,mx,cmn,cmx}};
  for(const g of legs){
   if(g.sup||nB-1-g.m>TTL[tf])continue;
   const st=after(g.p1.i);
   if(g.dir>0?st.cmn<g.p0.p:st.cmx>g.p0.p)continue;   // oyoq bekor: yopilish boshlanish (0) dan nariga oʻtdi
   const d=g.p1.p-g.p0.p,src='leg|'+tf+'|'+g.p1.i,leg={p0:g.p0.p,p1:g.p1.p,dir:g.dir,size:g.size/A};
   for(const r of RET){const p=g.p0.p+(1-r)*d;add({k:'fibret',tf,r,p,src,leg,u:!(g.dir>0?st.mn<=p:st.mx>=p)})}
   for(const e of EXT){const p=g.p0.p+e*d;add({k:'fibext',tf,r:e,p,src,leg,u:!(g.dir>0?st.mx>=p:st.mn<=p)})}
  }
  // swing S/R: pivot hali tegilmagan boʻlsa
  for(const q of piv){
   if(nB-1-q.m>(tf==='H1'?600:300))continue;
   const st=after(q.i),u=!(q.k==='H'?st.mx>=q.p:st.mn<=q.p);
   let cnt=0;for(let u=piv.length-1,c=0;u>=0&&c<400;u--,c++){const w=piv[u];if(w!==q&&q.i-w.i>=6&&Math.abs(w.p-q.p)<=.3*a[q.m])cnt++}
   add({k:'swing',tf,s:q.k,p:q.p,cnt:Math.min(cnt,3),src:'sw|'+tf+'|'+q.i,u});
  }
 }
 // yaxlit narx: 50 ning karralilari, narxdan ±6 ATR ichida
 for(let v=Math.ceil((px-6*A1)/50)*50;v<=px+6*A1;v+=50)add({k:'round',v,p:v,cls:v%100===0?'r100':'r50',src:'rn|'+v,u:Math.abs(px-v)>=.5*A1});
 // kecha / oʻtgan hafta / sessiya darajalari
 try{
  const cur=SM.dayKey(M[M.length-1].t),curW=Math.floor((dayNum(M[M.length-1].t)+3)/7),D=new Map(),W=new Map();
  for(const b of H1){const k=SM.dayKey(b.t),w=Math.floor((dayNum(b.t)+3)/7);let d=D.get(k);if(!d)D.set(k,d={h:-Infinity,l:Infinity,t:b.t});if(b.h>d.h)d.h=b.h;if(b.l<d.l)d.l=b.l;let q=W.get(w);if(!q)W.set(w,q={h:-Infinity,l:Infinity,t:b.t});if(b.h>q.h)q.h=b.h;if(b.l<q.l)q.l=b.l}
  const dk=[...D.keys()].filter(k=>k<cur).sort((x,y)=>x-y),wk=[...W.keys()].filter(k=>k<curW).sort((x,y)=>x-y);
  const dayStart=(()=>{for(const b of M)if(SM.dayKey(b.t)===cur)return b.t;return M[M.length-1].t})();
  if(dk.length){const d=D.get(dk[dk.length-1]);add({k:'ref',tf:'H1',r:'PDH',p:d.h,src:'ref|PDH',u:!touchedFrom(dayStart,d.h)});add({k:'ref',tf:'H1',r:'PDL',p:d.l,src:'ref|PDL',u:!touchedFrom(dayStart,d.l)})}
  if(wk.length){const w=W.get(wk[wk.length-1]);let ws=M[M.length-1].t;for(const b of H1)if(Math.floor((dayNum(b.t)+3)/7)===curW){ws=b.t;break}
   add({k:'ref',tf:'H1',r:'PWH',p:w.h,src:'ref|PWH',u:!touchedFrom(ws,w.h)});add({k:'ref',tf:'H1',r:'PWL',p:w.l,src:'ref|PWL',u:!touchedFrom(ws,w.l)})}
  const tm=tmOf(M[M.length-1].t),ses=(a,b)=>{let h=-Infinity,l=Infinity,t0=0;for(const x of M){if(SM.dayKey(x.t)!==cur)continue;const m=tmOf(x.t);if(m>=a&&m<b){if(!t0)t0=x.t;if(x.h>h)h=x.h;if(x.l<l)l=x.l}}return h>-Infinity?{h,l,end:t0}:null};
  const sessLvl=(a,b,nh,nl)=>{if(tm<b)return;const s=ses(a,b);if(!s)return;const t0=s.end+(b-a)*60;add({k:'ref',tf:'H1',r:nh,p:s.h,src:'ref|'+nh,u:!touchedFrom(t0,s.h)});add({k:'ref',tf:'H1',r:nl,p:s.l,src:'ref|'+nl,u:!touchedFrom(t0,s.l)})};
  sessLvl(180,420,'AsH','AsL');sessLvl(540,840,'LoH','LoL');
 }catch(e){}
 for(const x of lv){x.kind=x.p<px?'support':'resistance'}
 lv.sort((x,y)=>x.p-y.p);
 // zonalar: faqat tegilmagan darajalar; zona eni — boshlangʻich darajadan 0.5 ATR (H1) gacha (zanjir boʻlib choʻzilib ketmasin)
 const tol=.5*A1,zones=[];
 for(const x of lv){if(!x.u)continue;const z=zones[zones.length-1];if(z&&x.p-z.lo<=tol){z.items.push(x);z.hi=x.p}else zones.push({lo:x.p,hi:x.p,items:[x]})}
 for(const z of zones){
  z.mid=rnd((z.lo+z.hi)/2,5);z.srcs=[...new Set(z.items.map(x=>x.src))];z.n=z.srcs.length;z.nu=z.n;
  z.fam=[...new Set(z.items.map(x=>x.k==='fibret'||x.k==='fibext'?'fib':x.k))];
  z.kind=z.mid<px?'support':'resistance';z.da=Math.abs(z.mid-px)/A1;z.d=z.mid-px;
  z.items.sort((x,y)=>Math.abs(x.p-z.mid)-Math.abs(y.p-z.mid));
 }
 return{price:px,atr:A1,atr4:A4,levels:lv,zones,t:M[M.length-1].t};
}
/* Hozirgi narxga eng yaqin zonalar: yuqorida va pastda nbr tadan, ±maxAtr ATR ichida. */
function around(map,nbr,maxAtr){
 if(!map)return{up:[],dn:[]};nbr=nbr||4;maxAtr=maxAtr||6;
 const z=map.zones.filter(x=>x.da<=maxAtr);
 return{up:z.filter(x=>x.mid>map.price).sort((a,b)=>a.mid-b.mid).slice(0,nbr),dn:z.filter(x=>x.mid<=map.price).sort((a,b)=>b.mid-a.mid).slice(0,nbr)};
}
/* Signal uchun sabablar. e — kirish, t1 — TP1, w — oyna (ATR, standart 0.5).
   near — kirishdan ±w ATR dagi darajalar, path — kirishdan w ATR dan nariga TP1 gacha boʻlgan darajalar. Yaqin darajalar (≤0.12 ATR) bitta nuqtaga birlashtiriladi.
   Nuqta: {p, n (mustaqil manbalar soni), l (nomlari, 3 tagacha), u (tegilmagan manbalar soni), pr/b/vd (birinchi tegilmagan darajaning tarixiy qaytishi / tasodifiy / hukm)}.
   near dan kirishga eng yaqin 4 tasi (tegilmaganlar afzal), path dan yoʻl boʻylab 3 tasi; fam/pfam — oilalar (fib, swing, round, ref) boʻyicha manbalar soni;
   nn/np — jami manbalar, zn/zp — jami nuqtalar. */
const famOf=x=>x.k==='fibret'||x.k==='fibext'?'fib':x.k;
function reasons(map,dir,e,t1,w){
 const out={near:[],path:[],nn:0,np:0,zn:0,zp:0,fam:{},pfam:{}};
 if(!map||!(e>0))return out;
 w=w>0?w:.5;
 const sg=dir==='buy'?1:-1,A=map.atr,r3=v=>v==null?null:Math.round(v*1000)/1000;
 const pack=(arr,fam)=>{
  const seen=new Set();
  for(const x of arr){if(seen.has(x.src))continue;seen.add(x.src);const f=famOf(x);fam[f]=(fam[f]||0)+1}
  const cl=[];
  for(const x of arr.slice().sort((a,b)=>a.p-b.p)){const c=cl[cl.length-1];if(c&&x.p-c.hi<=.12*A){c.it.push(x);c.hi=x.p}else cl.push({lo:x.p,hi:x.p,it:[x]})}
  const pts=cl.map(c=>{
   const mid=(c.lo+c.hi)/2,un=c.it.filter(x=>x.u),st=un.filter(x=>x.stat).sort((a,b)=>Math.abs(a.p-mid)-Math.abs(b.p-mid))[0];
   return{p:rnd(mid,5),n:new Set(c.it.map(x=>x.src)).size,l:[...new Set(c.it.map(x=>x.lab))].slice(0,3),u:new Set(un.map(x=>x.src)).size,pr:st?r3(st.stat.p):null,b:st?r3(st.stat.base):null,vd:st?st.stat.v:null};
  });
  return{pts,n:seen.size};
 };
 const key=q=>Math.abs(q.p-e)-(q.u>0?.15*A:0);   // tegilmagan (tarixiy hisobi bor) nuqtalar afzal
 const pn=pack(map.levels.filter(x=>Math.abs(x.p-e)<=w*A),out.fam);
 out.near=pn.pts.sort((a,b)=>key(a)-key(b)).slice(0,4).sort((a,b)=>Math.abs(a.p-e)-Math.abs(b.p-e));out.nn=pn.n;out.zn=pn.pts.length;
 if(t1!=null){
  const pp=pack(map.levels.filter(x=>(x.p-e)*sg>w*A&&(t1-x.p)*sg>0),out.pfam);
  out.path=pp.pts.sort((a,b)=>(a.p-b.p)*sg).slice(0,3);out.np=pp.n;out.zp=pp.pts.length;
 }
 return out;
}
G.LV={build,around,reasons,stat,statOf,label,legsOf,STAT,RET,EXT};
})(typeof window!=='undefined'?window:typeof self!=='undefined'?self:globalThis);
