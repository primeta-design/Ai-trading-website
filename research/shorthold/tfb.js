'use strict';
// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// Parametrli skalp/day dvigateli (assets/scalp.js build() nusxasi): asosiy TF (M1 | M5), impuls TF (M5 | M15), trend TF (M15 | H1).
// Darajalar oʻrniga «xom» tarkib qaytaradi (deep, x0, x1, ATR lar, nishonlar) — geometriya keyin alohida sinaladi.
const fs=require('fs'),vm=require('vm'),path=require('path');
const A=require('path').join(__dirname,'..','..','assets')+'/';
const ctx={Intl,Math,Date,JSON,console};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['engine.js','levels.js','scalp.js','lab.js'])vm.runInContext(fs.readFileSync(A+f,'utf8'),ctx);
const X=ctx.SMC,SC=ctx.SCALP,LAB=ctx.LAB;
const PROF={scalp:{bm:1,im:5,k:5,fresh:30},day:{bm:5,im:15,k:3,fresh:90}};
const first=(b,t)=>{let lo=0,hi=b.length;while(lo<hi){const m=(lo+hi)>>1;if(b[m].t<t)lo=m+1;else hi=m}return lo};
const ema=SC.ema;
function pools(M5,P5,a5,M15){
 const L=X.eqLiq(M5,P5,a5).map(q=>({kind:q.kind,price:q.price,swept:q.swept}));
 const n=M15.length,today=X.dayKey(M15[n-1].t),tb=M15.filter(x=>X.dayKey(x.t)===today);
 const pd=X.prevDay(M15);if(pd)L.push({kind:'PDH',price:pd.pdh,swept:tb.some(x=>x.h>pd.pdh)},{kind:'PDL',price:pd.pdl,swept:tb.some(x=>x.l<pd.pdl)});
 const as=X.asia(M15);if(as){const af=M15.slice(as.ia+1);L.push({kind:'AsH',price:as.hi,swept:af.some(x=>x.h>as.hi)},{kind:'AsL',price:as.lo,swept:af.some(x=>x.l<as.lo)})}
 return L;
}
function raw(M1,M15,o){
 const pr=PROF[o.prof||'scalp'];
 if(M1.length<150||M15.length<60)return null;
 const M5=SC.agg(M1,pr.im),n1=M1.length,n5=M5.length;if(n5<40)return null;
 const price=M1[n1-1].c,a1=X.atrA(M1),A1=a1[n1-1],a5=X.atrA(M5),A5=a5[n5-1];
 const P5=X.pivots(M5,2),S5=X.structure(M5,P5,2);
 let S15=null;const tr15=()=>{if(!S15){S15=X.structure(M15,X.pivots(M15,3),3)}return S15.tr};
 const dir=S5.tr||tr15();if(!dir)return null;const up=dir>0;
 let ev=null;for(let q=S5.ev.length-1;q>=0;q--){const e=S5.ev[q];if(n5-1-e.i>48)break;if(e.dir===dir){ev=e;break}}if(!ev)return null;
 let io=ev.from;for(let k=ev.from;k<=ev.i;k++)if(up?M5[k].l<M5[io].l:M5[k].h>M5[io].h)io=k;
 let ih=ev.i;for(let k=ev.i;k<n5;k++)if(up?M5[k].h>=M5[ih].h:M5[k].l<=M5[ih].l)ih=k;
 const x0=up?M5[io].l:M5[io].h,x1=up?M5[ih].h:M5[ih].l,Rg=Math.abs(x1-x0);if(!(Rg>=1.5*A5))return null;
 const age=Math.round((M1[n1-1].t+pr.bm*60-M5[ih].t)/60);if(age>(o.maxAge||pr.fresh))return null;
 const lv=p=>x1+(x0-x1)*p;
 const j0=Math.min(first(M1,M5[ih].t),n1-1);let jx=j0;for(let k=j0;k<Math.min(n1,j0+pr.k);k++)if(up?M1[k].h>=M1[jx].h:M1[k].l<=M1[jx].l)jx=k;
 let jd=-1;for(let k=jx+1;k<n1;k++)if(jd<0||(up?M1[k].l<M1[jd].l:M1[k].h>M1[jd].h))jd=k;if(jd<0)return null;
 const deep=up?M1[jd].l:M1[jd].h,depth=Math.max(0,(x1-deep)/(x1-x0));
 for(let k=jx+1;k<n1;k++)if(up?M1[k].c<x0:M1[k].c>x0)return null;
 const need=o.ote||.618;let tap=-1;for(let k=jx+1;k<n1;k++)if(up?M1[k].l<=lv(need):M1[k].h>=lv(need)){tap=k;break}if(tap<0)return null;
 const P1=X.pivots(M1,2),S1=X.structure(M1,P1,2);
 let ce=null;for(let q=S1.ev.length-1;q>=0;q--){const e=S1.ev[q];if(n1-1-e.i>90||e.i<=jd)break;if(e.dir===dir&&e.i>=tap){ce=e;break}}if(!ce)return null;
 const e9=ema(M1,9),e21=ema(M1,21),e50=ema(M5,50);
 const emaOk=up?e9[n1-1]>e21[n1-1]&&price>e50[n5-1]:e9[n1-1]<e21[n1-1]&&price<e50[n5-1];
 const Fm=X.fvgs(M1.slice(-160),a1.slice(-160)).map(z=>Object.assign({},z,{i:z.i+Math.max(0,n1-160)})).filter(z=>z.dir===dir&&z.i>=ce.from&&z.i<=ce.i+1&&z.filled<0),zq=Fm[Fm.length-1];
 const rz=zq?{lo:zq.bottom,hi:zq.top,k:'FVG'}:(()=>{const q=X.obFor(M1,ce);return{lo:q.bottom,hi:q.top,k:'OB'}})();
 const liq=pools(M5,P5,a5,M15),side=up?['EQL','PDL','AsL']:['EQH','PDH','AsH'],mid=lv(.5);
 const pq=liq.find(q=>side.includes(q.kind)&&(up?deep<q.price&&q.price<mid&&price>q.price:deep>q.price&&q.price>mid&&price<q.price));
 let sw=X.findSweep(M1,P1,dir,n1-1,Math.max(3,n1-1-jx));if(sw&&sw.k<=jx)sw=null;
 const unswept=q=>{for(let k=q.i+1;k<n5;k++)if(up?M5[k].h>q.p:M5[k].l<q.p)return false;return true};
 const tg=[x1,lv(-.27),lv(-.618),...liq.filter(q=>!q.swept&&!side.includes(q.kind)).map(q=>q.price),...P5.filter(q=>q.k===(up?'H':'L')&&(up?q.p>x1:q.p<x1)&&unswept(q)).map(q=>q.p)].sort((a,b)=>up?a-b:b-a);
 return{dir,key:(up?'buy':'sell')+'|'+M5[io].t+'|'+M1[ce.i].t,t:M1[n1-1].t+pr.bm*60,price,deep,depth:+depth.toFixed(4),x0,x1,A1,A5,age,ema:emaOk?1:0,rz:[rz.lo,rz.hi],swp:pq||sw?1:0,tr15:tr15(),ev:ev.type,ct:ce.type,cl:ce.lvl,tg,ci:n1-1-ce.i};
}
const rd=f=>JSON.parse(fs.readFileSync(f)).map(x=>({t:x[0],o:x[1],h:x[2],l:x[3],c:x[4]}));
module.exports={X,SC,LAB,raw,PROF,rd,first,ctx};
