'use strict';
// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// Haqiqiy dvigatel (LAB.walkTrend + LAB.advance) bilan 34 oy: node walk_trend.js [trail 0|1] [spr]
const fs=require('fs'),vm=require('vm');const D=require('./data.js');const {SC}=require('./tfb.js');const {mean,q}=require('./sim.js');const {aggNY}=require('./prod1.js');
const ctx={Intl,Math,Date,JSON,console,Float64Array};ctx.window=ctx;vm.createContext(ctx);for(const f of ['engine.js','levels.js','scalp.js','trend.js','lab.js'])vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','..','assets')+'/'+f,'utf8'),ctx);
const {LAB}=ctx;const m1=D.m1segs(),last=m1[m1.length-1],a=D.m5(),b=SC.agg(last,5),cut=b[0].t+300;const L=a.filter(x=>x.t<cut).concat(b.filter(x=>x.t>=cut)),M=D.M15();
const cl=X=>{const m={};X.forEach(x=>{const d=Math.floor((x.t/1000-18000)/86400);(m[d]=m[d]||[]).push(x.R)});const N=X.length,mu=mean(X.map(x=>x.R));let v=0;for(const d in m){const s=m[d].reduce((a,b)=>a+b-mu,0);v+=s*s}return{m:mu,t:N>1?mu/(Math.sqrt(v)/N):0}};
const run=o=>LAB.walkTrend(Object.assign({M5:L,M15:M,H1:SC.agg(M,60),H4:aggNY(M,14400),D1:aggNY(M,86400),sym:'XAUUSD',dp:2,spread:.3},o));
const show=(n,R)=>{const C=R.filter(r=>r.st==='closed'&&r.R!=null),s=cl(C),yr=y=>{const z=C.filter(r=>new Date(r.t).getUTCFullYear()===y);return mean(z.map(r=>r.R)).toFixed(3)+'('+z.length+')'};const w=C.filter(r=>r.fl.tp1),h2=C.filter(r=>r.t>=Date.UTC(2026,6,1));
 console.log(n.padEnd(26),'n',C.length,'R',s.m.toFixed(3),'t',s.t.toFixed(2),'TP1',(100*w.length/C.length).toFixed(1)+'%','| natija',JSON.stringify(C.reduce((m,r)=>(m[r.res]=(m[r.res]||0)+1,m),{})),'| daq',mean(C.map(r=>(r.xt-r.opened)/6e4)).toFixed(0),'| 24',yr(2024),'25',yr(2025),'26',yr(2026),'| iyul-dek 26',mean(h2.map(r=>r.R)).toFixed(3)+'('+h2.length+')','SL med',q(h2.map(r=>Math.abs(r.e-r.sl0)*10),.5).toFixed(0))};
module.exports={run,show,LAB,TREND:ctx.TREND,cl};
if(require.main===module){let R=run({});show('trailing bilan (M15)',R);fs.writeFileSync('ws/trend_trail.json',JSON.stringify(R));R=run({trail:false});show('trailingsiz',R);fs.writeFileSync('ws/trend_notrail.json',JSON.stringify(R));}
