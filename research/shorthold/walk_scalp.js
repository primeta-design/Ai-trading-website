'use strict';
// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// Haqiqiy dvigatel (LAB.walkScalp) bilan M1 segmentlarda yurish: node walk_scalp.js <variant> <out.json> [seg from] [seg to]
const fs=require('fs'),vm=require('vm');const D=require('./data.js');
const ctx={Intl,Math,Date,JSON,console,Float64Array};ctx.window=ctx;vm.createContext(ctx);for(const f of ['engine.js','levels.js','scalp.js','lab.js'])vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','..','assets')+'/'+f,'utf8'),ctx);
const {LAB}=ctx;const [v,out,a,b]=process.argv.slice(2);const M15=D.M15(),S=D.m1segs();let R=[];
if(v==='old'){LAB.HOLD.scalp=[30,240]}           // v50 geometriyasi (chegarasiz), 4 soat
const lim=v==='old'||v==='nolim'?null:undefined;
for(let i=+(a||0);i<Math.min(S.length,+(b||S.length));i++){const seg=S[i],t0=Date.now();const m15=M15.filter(x=>x.t>=seg[0].t-86400*8&&x.t<=seg[seg.length-1].t+900);
 const r=LAB.walkScalp({M1:seg,M15:m15,fmt:x=>(+x).toFixed(2),dp:2,rn:5,spread:.25,sym:'XAUUSD',lim});R=R.concat(r.map(x=>Object.assign(x,{seg:i})));console.log('seg',i,seg.length,'recs',r.length,((Date.now()-t0)/1000).toFixed(0)+'s');fs.writeFileSync(out,JSON.stringify(R))}
console.log('DONE',R.length);
