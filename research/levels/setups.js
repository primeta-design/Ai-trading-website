'use strict';
// Day-setaplar (6.9 yillik yurish) uchun kirish paytidagi darajalar xususiyatlari.
// DATA=… WALK=walk.json node research/levels/setups.js 0 2 ; … 1 2   (ikki yadroda), keyin: node research/levels/setups_ana.js
const fs=require('fs'),vm=require('vm');
const A=__dirname+'/../../assets/';
const ctx={Intl,Math,Date,JSON,console,Number,String,Array,Object,Set,Map};ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
for(const f of['engine.js','scalp.js','lab.js','levels.js'])vm.runInContext(fs.readFileSync(A+f,'utf8'),ctx,{filename:f});
const {LV,LAB}=ctx;
const D=(process.env.DATA||'.')+'/';
const OD=(process.env.OUT||D+'out')+'/';require('fs').mkdirSync(OD,{recursive:true});
const WALK=process.env.WALK||'/tmp/walk_full.json';   // research/walk_gold.js chiqishi (Day setaplar yurishi)
const toB=a=>a.map(r=>({t:r[0],o:r[1],h:r[2],l:r[3],c:r[4]}));
const M=toB(JSON.parse(fs.readFileSync(D+'M15.json'))),H1=toB(JSON.parse(fs.readFileSync(D+'H1.json'))),H4=toB(JSON.parse(fs.readFileSync(D+'H4.json')));
const part=+process.argv[2]||0,parts=+process.argv[3]||1;
let recs=JSON.parse(fs.readFileSync(WALK));
recs=LAB.counted(recs).filter(r=>r.res!=='skip');
const cut=(B,sec,t,n)=>{let lo=0,hi=B.length;while(lo<hi){const m=(lo+hi)>>1;if(B[m].t+sec<=t)lo=m+1;else hi=m}return B.slice(Math.max(0,lo-n),lo)};
const out=[];let k=0;const t0=Date.now();
for(let i=part;i<recs.length;i+=parts){
 const r=recs[i],t=Math.floor(r.created/1000);
 const m=LV.build(cut(M,900,t,500),cut(H1,3600,t,400),cut(H4,14400,t,260));
 if(!m){continue}
 const e=r.e,sg=r.dir==='buy'?1:-1,Aa=m.atr,sl=r.sl0!=null?r.sl0:r.sl,t1=r.t1;
 const set=a=>new Set(a.map(x=>x.src)).size;
 const near=m.levels.filter(x=>Math.abs(x.p-e)<=.5*Aa),
  sup=m.levels.filter(x=>(e-x.p)*sg>=-0.05*Aa&&(e-x.p)*sg<=.5*Aa),      // kirishdan "orqada" (qoʻllab-quvvat tomonda), ≤0.5 ATR
  obs=m.levels.filter(x=>(x.p-e)*sg>.5*Aa&&(t1-x.p)*sg>0),             // TP1 yoʻlida
  mid=m.levels.filter(x=>(x.p-e)*sg>0&&(x.p-e)*sg<=.5*Aa),             // kirishdan oldinda ≤0.5 ATR (toʻsiq)
  bet=m.levels.filter(x=>(e-x.p)*sg>0&&(x.p-sl)*sg>0),                  // kirish va stop orasida
  gold=m.levels.filter(x=>x.k==='fibret'&&x.r>=.5&&x.r<=.705&&Math.abs(x.p-e)<=.5*Aa),
  f618=m.levels.filter(x=>x.k==='fibret'&&x.r===.618&&Math.abs(x.p-e)<=.5*Aa),
  ref=near.filter(x=>x.k==='ref'),rnd=near.filter(x=>x.k==='round'),swg=near.filter(x=>x.k==='swing'),fib=near.filter(x=>x.k==='fibret'||x.k==='fibext');
 out.push({i:r.id,t:r.created,sc:r.sc,dir:r.dir,res:r.res,R:r.R,cs:r.cs,
  nNear:set(near),nSup:set(sup),nObs:set(obs),nMid:set(mid),nBet:set(bet),gold:gold.length>0?1:0,f618:f618.length>0?1:0,ref:ref.length>0?1:0,rnd:rnd.length>0?1:0,swg:swg.length>0?1:0,fib:fib.length>0?1:0,
  nNearU:set(near.filter(x=>x.u)),nSupU:set(sup.filter(x=>x.u)),rr:(t1-e)*sg/Math.abs(e-sl),slA:Math.abs(e-sl)/Aa,t1A:Math.abs(t1-e)/Aa});
 if(++k%500===0)console.error(part,k,((Date.now()-t0)/1000).toFixed(0)+'s');
}
fs.writeFileSync(OD+'rec_levels_'+part+'.json',JSON.stringify(out));
console.log('part',part,'n',out.length,((Date.now()-t0)/1000).toFixed(0)+'s');
