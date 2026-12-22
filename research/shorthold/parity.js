'use strict';
// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// TREND.build (jonli, 500 shamlik oyna) va LAB.walkTrend (tarix) bir xil signal beradimi — M5 har bar
const fs=require('fs'),vm=require('vm');const D=require('./data.js');const {SC}=require('./tfb.js');const {aggNY}=require('./prod1.js');
const ctx={Intl,Math,Date,JSON,console,Float64Array};ctx.window=ctx;vm.createContext(ctx);for(const f of ['engine.js','levels.js','scalp.js','trend.js','lab.js'])vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','..','assets')+'/'+f,'utf8'),ctx);
const {LAB,TREND:TR}=ctx;const m1=D.m1segs(),L=LAB.clean(SC.agg(m1[m1.length-1],5),300,'XAUUSD'),M=D.M15();const H1=SC.agg(M,60),H4=aggNY(M,14400),D1=aggNY(M,86400);
const P=TR.prep(L),dD=TR.dirSeries(D1,86400),d4=TR.dirSeries(H4,14400),d1=TR.dirSeries(H1,3600),at=TR.atrSeries(M);
const win=(B,sec,t,n)=>{let lo=0,hi=B.length;while(lo<hi){const m=(lo+hi)>>1;if(B[m].t<t)lo=m+1;else hi=m}return B.slice(Math.max(0,lo-n),lo)};   // shakllanayotgan sham ham kiradi (haqiqiy hayotdagi kabi)
let same=0,miss=0,extra=0,diff=0,st={};const N=+process.argv[2]||6000;const T0=Date.now();
for(let i=L.length-N;i<L.length;i++){const t=L[i].t+300,now=t+6;if(L[i].t-L[i-12].t>3900)continue;const g=TR.trig(P,i),al=g&&dD(t)===g.d&&d4(t)===g.d&&d1(t)===g.d;const v=al?TR.levels(g.d,L[i].c,at(t),'XAUUSD',.25):null,raw=al&&v&&v.cost<=TR.K.cost;
 const b=TR.build({M5:L.slice(i-499,i+1),M15:win(M,900,t,500),H1:win(H1,3600,t,400),H4:win(H4,14400,t,260),D1:win(D1,86400,t,320)},{now,sym:'XAUUSD',spread:.25,fmt:x=>x.toFixed(2)});
 st[b.state]=(st[b.state]||0)+1;const go=b.state==='go'&&b.sig===t;
 if(raw&&go){if(b.dir===(g.d>0?'buy':'sell')&&Math.abs(b.sl-v.sl)<.02&&Math.abs(b.t1-v.t1)<.02&&b.k===g.k)same++;else{diff++;if(diff<4)console.log('farq',new Date(t*1000).toISOString(),b.sl,v.sl,b.k,g.k)}}else if(raw&&!go){miss++;if(miss<5)console.log('yoʻq',new Date(t*1000).toISOString(),b.state,JSON.stringify(b.td),g.k)}else if(!raw&&go){extra++;if(extra<5)console.log('ortiqcha',new Date(t*1000).toISOString(),b.k,JSON.stringify(b.td))}}
console.log('bir xil',same,'farq',diff,'jonlida yoʻq',miss,'ortiqcha',extra,'holatlar',JSON.stringify(st),((Date.now()-T0)/N).toFixed(2)+' ms/bar');
