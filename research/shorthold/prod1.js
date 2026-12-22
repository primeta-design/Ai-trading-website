'use strict';
// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// Ishlab chiqarish qoidasi (assets/trend.js) bilan toʻliq yurish: M5, 2024-02-26 → 2026-12-18. HTF: UTC yoki OANDA (17:00 NY) tekislash
const fs=require('fs'),vm=require('vm');const D=require('./data.js');const {SC,LAB}=require('./tfb.js');const {sim,mean,q}=require('./sim.js');
const cx={window:{},Math,Float64Array,Infinity};cx.window=cx;vm.createContext(cx);vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','..','assets','trend.js'),'utf8'),cx);const TR=cx.TREND;
const m1=D.m1segs(),last=m1[m1.length-1],a=D.m5(),b=SC.agg(last,5),cut=b[0].t+300;const L=a.filter(x=>x.t<cut).concat(b.filter(x=>x.t>=cut));const M15=D.M15();
const nyo=t=>{const p=LAB.nyAt(new Date(t*1000));return 0};
function aggNY(B,sec){ // 17:00 NY ga tekislangan H4/D1 (OANDA)
 const off=new Map(),o=[];const ofs=t=>{const d=Math.floor(t/3600);let v=off.get(d);if(v==null){const u=new Date(d*3600e3),p=LAB.nyAt(u);const utcMin=(d%24)*60;v=((utcMin-p.t+1440)%1440)*60;off.set(d,v)}return v};
 for(const x of B){const z=ofs(x.t),loc=x.t-z-17*3600,t=Math.floor(loc/sec)*sec+z+17*3600,L=o[o.length-1];if(L&&L.t===t){L.h=Math.max(L.h,x.h);L.l=Math.min(L.l,x.l);L.c=x.c}else o.push({t,o:x.o,h:x.h,l:x.l,c:x.c})}return o}
function dirs(B,sec){const c=B.map(x=>x.c),e2=TR.emaArr(c,20),e5=TR.emaArr(c,50),T=B.map(x=>x.t+sec);return t=>{let lo=0,hi=T.length;while(lo<hi){const m=(lo+hi)>>1;if(T[m]<=t)lo=m+1;else hi=m}return lo>=61?Math.sign(e2[lo-1]-e5[lo-1]):0}}
const H1=SC.agg(M15,60);const HT={utc:[dirs(SC.agg(M15,1440),86400),dirs(SC.agg(M15,240),14400),dirs(H1,3600)],ny:[dirs(aggNY(M15,86400),86400),dirs(aggNY(M15,14400),14400),dirs(H1,3600)]};
const T15=M15.map(x=>x.t+900),TRG=M15.map((x,i)=>i?Math.max(x.h-x.l,Math.abs(x.h-M15[i-1].c),Math.abs(x.l-M15[i-1].c)):x.h-x.l),CS=new Float64Array(M15.length+1);for(let i=0;i<M15.length;i++)CS[i+1]=CS[i]+TRG[i];
const atrAt=t=>{let lo=0,hi=T15.length;while(lo<hi){const m=(lo+hi)>>1;if(T15[m]<=t)lo=m+1;else hi=m}return lo>=16?(CS[lo]-CS[lo-14])/14:0};
const P=TR.prep(L);
const cl=X=>{const m={};X.forEach(x=>{const d=Math.floor((x.t-18000)/86400);(m[d]=m[d]||[]).push(x.R)});const N=X.length,mu=mean(X.map(x=>x.R));let v=0;for(const d in m){const s=m[d].reduce((a,b)=>a+b-mu,0);v+=s*s}return{m:mu,t:N>1?mu/(Math.sqrt(v)/N):0}};
/* o: htf, cool (oxirgi signaldan keyin daqiqa), sym, kinds */
function walk(o){const O=[];let busy=0,lastS=0;const H=HT[o.htf||'ny'];for(let i=300;i<L.length-3;i++){const x=L[i],t=x.t+300;if(t<busy||(o.cool&&t-lastS<o.cool*60))continue;if(L[i].t-L[i-12].t>3900)continue;const g=TR.trig(P,i);if(!g)continue;if(o.kind&&g.k!==o.kind)continue;
  if(H[0](t)!==g.d||H[1](t)!==g.d||H[2](t)!==g.d)continue;const A=atrAt(t);if(!A)continue;const v=TR.levels(g.d,x.c,A,o.sym||null,0);if(!v)continue;const R=v.R;
  const tps=o.tp?o.tp.map(z=>x.c+g.d*z*R):[v.t1,v.t2,v.t3].filter(z=>z!=null),fr=o.tp?o.fr:(tps.length===3?[.3,.4,.3]:[.3,.7]);
  const r=sim({dir:g.d,e:x.c,sl:v.sl,tp:tps,fr},L,i+1,{cap:o.cap||240,tf:300,maxGap:3*3600,be:o.be==null?'e':o.be,trail2:o.trail2==null?1:o.trail2});
  busy=t+r.m*60+300;lastS=t;O.push({t,i,d:g.d,k:g.k,R0:R,atr:A,g:r.R,R:r.R-(o.spr!=null?o.spr/R:.035*A/R),hit:r.hit,why:r.why,m:r.m,e:x.c})}return O}
const show=(n,O)=>{const s=cl(O),r=cl(O.map(o=>({t:o.t,R:o.g-.3/o.R0})));console.log(n.padEnd(44),'n',String(O.length).padEnd(5),'SL',q(O.map(o=>o.R0*10),.5).toFixed(0),'TP1',(100*O.filter(o=>o.hit).length/O.length).toFixed(0)+'%','foydada',(100*O.filter(o=>o.R>.02).length/O.length).toFixed(0)+'%','daq',mean(O.map(o=>o.m)).toFixed(0),'R',s.m.toFixed(3),'t',s.t.toFixed(2),'| $.30',r.m.toFixed(3),'t',r.t.toFixed(2),'| yil',[2024,2025,2026].map(y=>mean(O.filter(o=>new Date(o.t*1000).getUTCFullYear()===y).map(o=>o.R)).toFixed(3)).join('/'))};
module.exports={walk,show,cl,L,P,TR,HT,atrAt,M15,m1,aggNY,dirs};
if(require.main===module){
 for(const htf of ['utc','ny'])for(const cool of [0,30,60])show(`HTF ${htf} cool ${cool} · 1R.3/2R.4/3R.3 BE`,walk({htf,cool}));
 for(const htf of ['utc','ny'])show(`HTF ${htf} · 2R toʻliq`,walk({htf,tp:[2],fr:[1]}));
 show('ny · pips chegarasi bilan (SL 30–150)',walk({htf:'ny',sym:'XAUUSD'}));show('ny · faqat pb',walk({htf:'ny',kind:'pb'}));show('ny · faqat mom',walk({htf:'ny',kind:'mom'}));
 for(const cap of [180,240])show('ny · pips · cap '+cap,walk({htf:'ny',sym:'XAUUSD',cap}));
}
