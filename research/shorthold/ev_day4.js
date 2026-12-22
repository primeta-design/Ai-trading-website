// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// B: M15 impuls → OTE → M5 CHoCH (skalp dvigatelining day nusxasi), M5 shamlarda; 4 soat cap
const {sim,fill,mean,q}=require('./sim.js');const {L,K,entry,idx,spr,pip}=require('./ev_day1.js');const {cl}=require('./ev_day3.js');
const run=(o)=>{const O=[];for(const k of K){const e=entry(k,o.mr,{weak:o.weak});if(!e)continue;const sg=k.dir,i=idx(e.t);if(i>=L.length-2||Math.abs(L[i].t-e.t)>1200)continue;
  let E=e.mk?e.price:e.E,SL=e.SL;let R0=Math.abs(E-SL);if(o.maxP&&R0>o.maxP*pip){if(o.skipBig)continue;SL=E-sg*o.maxP*pip;R0=o.maxP*pip}
  let i0=i,pre=null;const tp=o.tp.map(a=>E+sg*Math.min(a*R0,50));
  if(!e.mk){const f=fill(sg,E,tp[0],L,i,o.exp||120);if(f<0){O.push({t:e.t,miss:1,k,e});continue}const b=L[f],lo=sg>0?b.l:b.h;if((lo-SL)*sg<=0)pre={R:-1,why:'sl',m:3,hit:0};i0=f+1}
  const r=pre||sim({dir:sg,e:E,sl:SL,tp,fr:o.fr||[1]},L,i0,{cap:o.cap||240,tf:300,maxGap:10800,be:o.be,trail2:o.trail2});
  O.push({t:e.t,R:r.R-spr/R0,hit:r.hit,why:r.why,m:r.m,R0,k,e,mk:e.mk})}return O};
module.exports={run};
if(require.main===module){
 const yr=x=>new Date(x.t*1000).toISOString().slice(0,7);
 for(const weak of [false,true])for(const mr of [1,1.5,2])for(const [n,tp,fr,be] of [['1R',[1],[1]],['1.5R',[1.5],[1]],['2R',[2],[1]],['1R½+BE+2.5R',[1,2.5],[.5,.5],'e']]){
  const A=run({weak,mr,tp,fr,be}),O=A.filter(x=>!x.miss),s=cl(O),h=(a,b)=>{const z=O.filter(o=>yr(o)>=a&&yr(o)<b);return mean(z.map(o=>o.R)).toFixed(2)+'('+z.length+')'};
  console.log((weak?'hammasi':'v3').padEnd(8),'mr',mr,n.padEnd(12),'n',O.length,'kirilmadi',A.length-O.length,'SL med',q(O.map(o=>o.R0/pip),.5).toFixed(0),'TP1%',(100*O.filter(o=>o.hit).length/O.length).toFixed(1),'vaqt%',(100*O.filter(o=>o.why==='time'||o.why==='gap').length/O.length).toFixed(0),'R',s.m.toFixed(3),'t',s.t.toFixed(2),'| 24-25H1',h('2024-01','2025-07'),'25H2',h('2025-07','2026-01'),'26H1',h('2026-01','2026-07'),'26H2',h('2026-07','2027-01'))}
}
