// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// Skalp: SL/TP/vaqt geometriyasi. M1 shamlar, limit toʻlishi pessimistik. Spred $0.25 (R dan ayriladi)
const {sim,fill,mean,q}=require('./sim.js');const {S,K,entry,spr,pip}=require('./ev_scalp1.js');
const IX=S.map(s=>new Map(s.map((b,i)=>[b.t,i])));
const cl=X=>{const m={};X.forEach(x=>{const d=Math.floor((x.t-18000)/86400);(m[d]=m[d]||[]).push(x.R)});const n=X.length,mu=mean(X.map(x=>x.R));let v=0;for(const d in m){const s=m[d].reduce((a,b)=>a+b-mu,0);v+=s*s}return{n,m:mu,t:n>1?mu/(Math.sqrt(v)/n):0}};
/* o: mr (min SL ×ATR M1), maxP (SL cap pips), tp: fn(R0)->[masofalar $], fr, be, cap */
function run(o){const O=[];for(const k of K){const e=entry(k,o.mr,{weak:o.weak});if(!e)continue;const B=S[k.seg],sg=k.dir,i=IX[k.seg].get(e.t);if(i==null||i>=B.length-2)continue;
  let E=e.mk?e.price:e.E,R0=Math.abs(E-e.SL);if(o.maxP&&R0>o.maxP*pip){if(o.skipBig)continue;R0=o.maxP*pip}const SL=E-sg*R0;
  const tp=o.tp(R0,e).map(d=>E+sg*Math.min(d,20));let i0=i,pre=null;
  if(!e.mk){const f=fill(sg,E,tp[0],B,i,30);if(f<0){O.push({t:e.t,miss:1});continue}const b=B[f],lo=sg>0?b.l:b.h;if((lo-SL)*sg<=0)pre={R:-1,why:'sl',m:.5,hit:0};i0=f+1}
  const r=pre||sim({dir:sg,e:E,sl:SL,tp,fr:o.fr||[1]},B,i0,{cap:o.cap||60,tf:60,maxGap:3600,be:o.be,trail2:o.trail2,beR:o.beR,t1cap:o.t1cap});
  O.push({t:e.t,R:r.R-spr/R0,hit:r.hit,why:r.why,m:r.m,R0,mk:e.mk,tp1:Math.abs(tp[0]-E),best:r.best})}return O}
const per=[['8 oyna 23-26',0,Date.UTC(2026,6,1)/1000],['iyul-sen',Date.UTC(2026,6,1)/1000,Date.UTC(2026,9,1)/1000],['okt-dek',Date.UTC(2026,9,1)/1000,9e9]];
const show=(n,A)=>{const O=A.filter(x=>!x.miss);if(!O.length)return;const s=cl(O);console.log(n.padEnd(38),'n',O.length,'SL',q(O.map(o=>o.R0/pip),.5).toFixed(0),'TP1',q(O.map(o=>o.tp1/pip),.5).toFixed(0),'| TP1%',(100*O.filter(o=>o.hit).length/O.length).toFixed(1),'vaqt%',(100*O.filter(o=>o.why==='time'||o.why==='gap').length/O.length).toFixed(0),'R',s.m.toFixed(3),'t',s.t.toFixed(2),'pips',(mean(O.map(o=>o.R*o.R0/pip))).toFixed(1),'daq',mean(O.map(o=>o.m)).toFixed(0),'|',per.map(([m,a,b])=>{const z=O.filter(o=>o.t>=a&&o.t<b);return mean(z.map(o=>o.R)).toFixed(2)+'('+z.length+')'}).join(' '))};
module.exports={run,show,cl,per};
if(require.main===module){
 for(const weak of [false,true]){console.log(weak?'== filtrsiz (hamma tasdiqlar)':'== v3 filtr (jonli qoida)');
  for(const mr of [1,1.5,2])for(const cap of [60])for(const [n,tp,fr,o] of [['10 pips',r=>[1],[1],{}],['20 pips',r=>[2],[1],{}],['30 pips',r=>[3],[1],{}],['50 pips',r=>[5],[1],{}],['1R',r=>[r],[1],{}],['1.5R',r=>[1.5*r],[1],{}],['2R',r=>[2*r],[1],{}],['3R',r=>[3*r],[1],{}],['1R½+BE+2R.3+3R.2',r=>[r,2*r,3*r],[.5,.3,.2],{be:'e',trail2:1}]])show(`SL≥${mr}×ATR ${cap}daq · ${n}`,run(Object.assign({weak,mr,cap,tp,fr},o)))}
}
