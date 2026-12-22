'use strict';
// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// Oddiy, pessimistik (bir shamda SL ham TP ham boʻlsa — SL) simulyator. Narxlar oʻrta narx; xarajat (spred) R dan bir marta ayriladi.
// T: {dir(±1), e, sl, tp:[...], fr:[...]} o: {cap (daq), be: 'e'|null (TP1 dan keyin SL→kirish), beR (shuncha R da SL→kirish), trail2: TP2 dan keyin SL→TP1, tf (sham soniyasi), t1cap}
function sim(T,B,i0,o){
 const sg=T.dir,R0=Math.abs(T.e-T.sl),n=B.length;let sl=T.sl,left=1,real=0,k=0,t0=B[i0]?B[i0].t:0,hit=0,best=0;
 const rf=p=>(p-T.e)*sg/R0;
 for(let i=i0;i<n;i++){const x=B[i];
  if(o.maxGap&&i>i0&&x.t-B[i-1].t>o.maxGap){const p=B[i-1].c;real+=left*rf(p);return{R:real,why:'gap',m:(B[i-1].t-t0)/60,hit,best}}
  const lo=sg>0?x.l:x.h,hi=sg>0?x.h:x.l;
  if((lo-sl)*sg<=0){const p=(x.o-sl)*sg<0?x.o:sl;real+=left*rf(p);return{R:real,why:hit?(Math.abs(rf(sl))<1e-9?'be':'trail'):(rf(sl)>-0.01?'be':'sl'),m:(x.t-t0)/60,hit,best}}
  if(rf(hi)>best)best=rf(hi);
  while(k<T.tp.length&&(hi-T.tp[k])*sg>=0){real+=T.fr[k]*rf(T.tp[k]);left-=T.fr[k];hit=Math.max(hit,k+1);if(left<1e-9)return{R:real,why:'tp'+(k+1),m:(x.t-t0)/60,hit,best};
   if(k===0&&o.be)sl=T.e;if(k===1&&o.trail2)sl=T.tp[0];k++}
  if(!hit&&o.beR&&rf(hi)>=o.beR&&rf(sl)<0)sl=T.e;
  const m=(x.t+(o.tf||60)-t0)/60;
  if(m>=o.cap||(o.t1cap&&!hit&&m>=o.t1cap)){real+=left*rf(x.c);return{R:real,why:'time',m,hit,best}}
 }
 return{R:real+left*rf(B[n-1].c),why:'end',m:(B[n-1].t-t0)/60,hit,best};
}
/* limit kirish: expiry daqiqa ichida e ga tegsa — toʻladi; undan oldin TP1 ga yetsa — bekor */
function fill(dir,e,t1,B,i0,exp){const t0=B[i0]?B[i0].t:0;for(let i=i0;i<B.length;i++){const x=B[i];if((x.t-t0)/60>=exp)return-1;if((e-(dir>0?x.l:x.h))*dir>=0)return i;if(t1!=null&&((dir>0?x.h:x.l)-t1)*dir>=0)return-1}return-1}
const mean=a=>a.reduce((s,x)=>s+x,0)/(a.length||1),sd=a=>{const m=mean(a);return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/Math.max(1,a.length-1))};
function st(R){const n=R.length,m=mean(R),s=sd(R);return{n,m,t:n>2&&s>0?m/(s/Math.sqrt(n)):0}}
const q=(a,p)=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[Math.min(a.length-1,Math.floor(p*a.length))]:NaN};
module.exports={sim,fill,mean,sd,st,q};
