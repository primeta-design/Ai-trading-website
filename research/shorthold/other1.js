// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
const fs=require('fs');const {LAB,SC}=require('./tfb.js');const [f,sym,out]=process.argv.slice(2);
let j=JSON.parse(fs.readFileSync(f));let a=Array.isArray(j)?j:(j.bars||j.M15||Object.values(j)[0]);a=a.map(x=>Array.isArray(x)?{t:x[0],o:x[1],h:x[2],l:x[3],c:x[4]}:{t:x.t,o:x.o,h:x.h,l:x.l,c:x.c});
if(a[1].t-a[0].t===60)a=SC.agg(a,15);const cr=!!LAB.INS[sym].c;console.log(sym,a.length,'qadam',a[1].t-a[0].t,new Date(a[0].t*1000).toISOString().slice(0,10),new Date(a[a.length-1].t*1000).toISOString().slice(0,10));
const H1=SC.agg(a,60),H4=SC.agg(a,240);const t0=Date.now();const R=LAB.walkIntra({M15:a,H1,H4,sym,crypto:cr,dp:LAB.INS[sym].dp,fmt:v=>(+v).toFixed(LAB.INS[sym].dp),from:400});console.log('recs',R.length,((Date.now()-t0)/1000).toFixed(0)+'s');fs.writeFileSync(out,JSON.stringify({a,R}));
