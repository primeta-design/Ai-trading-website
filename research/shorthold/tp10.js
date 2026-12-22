// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// fin yozuvlari: xuddi shu kirish va SL, faqat bitta TP (pips), 60 daqiqa. M1, spred 0.25
const fs=require('fs');const D=require('./data.js');const {sim,mean}=require('./sim.js');const S=D.m1segs();const IX=S.map(s=>new Map(s.map((b,i)=>[b.t,i])));
const R=JSON.parse(fs.readFileSync('ws/fin_ask.json')).filter(r=>r.st==='closed'&&r.R!=null&&r.opened);
const cl=X=>{const m={};X.forEach(x=>{const d=Math.floor((x.t-18000)/86400);(m[d]=m[d]||[]).push(x.R)});const N=X.length,mu=mean(X.map(x=>x.R));let v=0;for(const d in m){const s=m[d].reduce((a,b)=>a+b-mu,0);v+=s*s}return{m:mu,t:mu/(Math.sqrt(v)/N)}};const out=[];
for(const p of [10,20,30,50,80]){const O=[];for(const r of R){const sg=r.dir==='buy'?1:-1,B=S[r.seg];let i=IX[r.seg].get(Math.floor(r.opened/60000)*60+(r.opened===r.created?60:0));if(i==null)i=IX[r.seg].get(Math.floor(r.opened/60000)*60+60);if(i==null)continue;const R0=Math.abs(r.e-r.sl0),lim=r.opened!==r.created;let q=null;
  if(lim){const b=B[i];if((sg>0?b.l<=r.sl0:b.h>=r.sl0))q={R:-1,hit:0,m:1};else i++}
  if(!q)q=sim({dir:sg,e:r.e,sl:r.sl0,tp:[r.e+sg*p*.1],fr:[1]},B,i,{cap:60,tf:60,maxGap:3600});O.push({t:r.opened/1000,R:q.R-.25/R0,hit:q.hit})}
 const s=cl(O),h=O.filter(o=>o.hit).length/O.length;out.push({p,n:O.length,hit:+h.toFixed(3),R:+s.m.toFixed(3),t:+s.t.toFixed(2)});console.log(JSON.stringify(out[out.length-1]))}
fs.writeFileSync('ws/scalp_tp.json',JSON.stringify(out));
