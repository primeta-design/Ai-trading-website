// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// 6.9 yil, M15 shamlarda: hozirgi Day bozor kirishlari, yangi geometriya (SL k×ATR15, TP a×R, 4 soat). Pessimistik (bir shamda ikkalasi → SL)
const {sim,mean,q}=require('./sim.js');const D=require('./data.js');const fs=require('fs');const spr=+(process.env.SPR||.3),pip=.1;
const M=D.M15(),IX=new Map(M.map((x,i)=>[x.t,i]));
const recs=JSON.parse(fs.readFileSync((process.env.DATA||'/home/claude')+'/test/gold6/recs6.json')).filter(r=>r.opened&&r.st==='closed'&&r.opened===r.created);
const E=[];for(const r of recs){const T=Math.round(r.opened/1000),i=IX.get(T);if(i==null||i<20)continue;let s=0;for(let k=i-14;k<i;k++){const x=M[k],p=M[k-1];s+=Math.max(x.h-x.l,Math.abs(x.h-p.c),Math.abs(x.l-p.c))}
 E.push({t:T,i,e:r.e,dir:r.dir==='buy'?1:-1,a:s/14,sc:r.sc,ses:r.ses,R0:Math.abs(r.e-r.sl0),oldR:r.R,A:r.A,ck:r.ck,kz:r.kz})}
const cl=X=>{const m={};X.forEach(x=>{const d=Math.floor((x.t-18000)/86400);(m[d]=m[d]||[]).push(x.R)});const n=X.length,mu=mean(X.map(x=>x.R));let v=0;for(const d in m){const s=m[d].reduce((a,b)=>a+b-mu,0);v+=s*s}return{n,m:mu,t:n>1?mu/(Math.sqrt(v)/n):0}};
const run=(X,k,a,cap,o={})=>{const O=X.map(x=>{const dd=k*x.a,tp=Array.isArray(a)?a:[a],T={dir:x.dir,e:x.e,sl:x.e-x.dir*dd,tp:tp.map(q=>x.e+x.dir*q*dd),fr:o.fr||[1]};const r=sim(T,M,x.i,{cap,tf:900,maxGap:3*3600,be:o.be,trail2:o.trail2});return{t:x.t,R:r.R-(o.spr!=null?o.spr:spr)/dd,hit:r.hit,why:r.why,x,dd}});return O};
module.exports={E,run,cl,M,spr,pip,q,mean};
if(require.main===module){
 const yr=x=>new Date(x.t*1000).getUTCFullYear();
 console.log('bozor kirish',E.length,'yillar',JSON.stringify(E.reduce((m,x)=>(m[yr(x)]=(m[yr(x)]||0)+1,m),{})));
 const b=cl(E.map(x=>({t:x.t,R:x.oldR})));console.log('HOZIRGI (struktura SL, 2R/3R, 3 kun): R',b.m.toFixed(3),'t',b.t.toFixed(2),'SL med pips',q(E.map(x=>x.R0/pip),.5).toFixed(0));
 for(const cap of [240])for(const k of [1,1.25,1.5,2])for(const a of [1,1.5,2,3]){const O=run(E,k,a,cap),s=cl(O),g=[[2020,2023],[2024,2024],[2025,2025],[2026,2026]].map(([p,q])=>{const z=O.filter(o=>yr(o)>=p&&yr(o)<=q);return p+(q>p?'-'+(q%100):'')+':'+mean(z.map(o=>o.R)).toFixed(3)});
  console.log(`cap ${cap/60}s SL ${k}×ATR TP ${a}R`.padEnd(26),'SL med',q(O.map(o=>o.dd/pip),.5).toFixed(0),'TP%',(100*O.filter(o=>o.hit).length/O.length).toFixed(1),'vaqt%',(100*O.filter(o=>o.why==='time'||o.why==='gap').length/O.length).toFixed(0),'R',s.m.toFixed(3),'t',s.t.toFixed(2),'|',g.join(' '),'| spredsiz',mean(O.map(o=>o.R+spr/o.dd)).toFixed(3))}
}
