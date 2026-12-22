'use strict';
// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// Tasdiqlangan (impuls → OTE → CHoCH) nomzodlarni yigʻish: node gen.js scalp|day out.json [ote]
const fs=require('fs');const {raw,SC,LAB,PROF}=require('./tfb.js');const D=require('./data.js');
const prof=process.argv[2],out=process.argv[3],ote=+(process.argv[4]||.618),pr=PROF[prof];
const M15=D.M15(),H1=D.H1(),td=D.tdMaker(M15);
let segs;
if(prof==='scalp')segs=D.m1segs();
else{const m1=D.m1segs(),last=m1[m1.length-1],a=D.m5(),b=SC.agg(last,5),cut=b[0].t+300;const L=a.filter(x=>x.t<cut).concat(b.filter(x=>x.t>=cut));segs=[];let s=0;for(let i=1;i<=L.length;i++)if(i===L.length||L[i].t-L[i-1].t>86400*3.6){if(i-s>800)segs.push(L.slice(s,i));s=i}}
const TR=prof==='scalp'?M15:H1,ts=prof==='scalp'?900:3600,bs=pr.bm*60,maxAge=pr.fresh*1.5;
const keys=new Map();let T0=Date.now(),bars=0;
for(const [si,B] of segs.entries()){
 let j=-1;while(j+1<TR.length&&TR[j+1].t+ts<=B[0].t)j++;
 for(let i=200;i<=B.length;i++){
  const m1=B.slice(Math.max(0,i-(prof==='scalp'?600:500)),i),Tc=m1[m1.length-1].t+bs;bars++;
  while(j+1<TR.length&&TR[j+1].t+ts<=Tc)j++;
  const e15=j>=0?TR[j].t+ts:0,part=[];for(let q=m1.length-1;q>=0&&m1[q].t>=e15;q--)part.push(m1[q]);part.reverse();
  const m15=TR.slice(Math.max(0,j+1-300),j+1).concat(SC.agg(part,ts/60));
  let r=null;try{r=raw(m1,m15,{prof,maxAge,ote})}catch(e){if(!gen_err)console.log(gen_err=e.stack.slice(0,300))}
  if(!r)continue;
  let k=keys.get(r.key);if(!k){k={key:r.key,seg:si,dir:r.dir,x0:r.x0,ev:r.ev,ct:r.ct,cl:r.cl,td:td(r.t),p:[]};keys.set(r.key,k)}
  k.p.push([r.t,r.price,r.deep,r.depth,r.x1,+r.A1.toFixed(3),+r.A5.toFixed(3),r.age,r.ema,+r.rz[0].toFixed(3),+r.rz[1].toFixed(3),r.swp,r.tr15,r.tg.slice(0,9).map(x=>+x.toFixed(2))]);
 }
 console.log('seg',si,B.length,new Date(B[0].t*1000).toISOString().slice(0,10),'→',new Date(B[B.length-1].t*1000).toISOString().slice(0,10),'nomzod',keys.size,((Date.now()-T0)/1000).toFixed(0)+'s');
}
fs.writeFileSync(out,JSON.stringify([...keys.values()]));console.log('jami',keys.size,'bars',bars);
var gen_err=null;
