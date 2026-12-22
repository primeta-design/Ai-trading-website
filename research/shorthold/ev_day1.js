// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
const {sim,fill,mean,st,q}=require('./sim.js');const D=require('./data.js');const {SC}=require('./tfb.js');const fs=require('fs');
const m1=D.m1segs(),last=m1[m1.length-1],a=D.m5(),b=SC.agg(last,5),cut=b[0].t+300;const L=a.filter(x=>x.t<cut).concat(b.filter(x=>x.t>=cut));
const IX=new Map(L.map((x,i)=>[x.t,i]));
const K=JSON.parse(fs.readFileSync(process.env.K||'gen/day.json'));const spr=+(process.env.SPR||.3),pip=.1;
function entry(k,mr,opt={}){for(const p of k.p){const[t,price,deep,depth,x1,A1,A5,age,ema,rlo,rhi]=p,sg=k.dir;
  if(age>(opt.fresh||90))return null;let E=(rlo+rhi)/2,SL=deep-sg*(.2*A1+spr);if((price-E)*sg<0&&(price-SL)*sg>0)E=price;
  if(Math.abs(E-SL)<mr*A1+spr)SL=E-sg*(mr*A1+spr);const R=Math.abs(E-SL),d=(price-E)*sg/R;if(d>1)continue;
  if(!opt.weak&&(!ema||depth>=.886||spr/R>.12))continue;
  return{t,price,E,SL,R,d,mk:d<=.3,A1,A5,x1,depth,ema,age,p}}return null}
const idx=t=>{const i=IX.get(t);if(i!=null)return i;let lo=0,hi=L.length;while(lo<hi){const m=(lo+hi)>>1;if(L[m].t<t)lo=m+1;else hi=m}return lo};
if(require.main===module){
 console.log('nomzod',K.length,'M5',L.length,new Date(L[0].t*1000).toISOString().slice(0,10),'→',new Date(L[L.length-1].t*1000).toISOString().slice(0,10));
 for(const weak of [false,true])for(const mr of [1,1.5,2]){const X=K.map(k=>[k,entry(k,mr,{weak})]).filter(x=>x[1]);
  const sl=X.map(([k,e])=>Math.abs((e.mk?e.price:e.E)-e.SL)/pip),l26=X.filter(x=>x[1].t>Date.UTC(2026,6,1)/1000).map(([k,e])=>Math.abs((e.mk?e.price:e.E)-e.SL)/pip);
  console.log(weak?'hammasi':'v3 filtr','mr',mr,'n',X.length,'bozor',X.filter(x=>x[1].mk).length,'| SL pips med',q(sl,.5).toFixed(0),'p90',q(sl,.9).toFixed(0),'| 2026 iyul-dek med',q(l26,.5).toFixed(0),'p90',q(l26,.9).toFixed(0),'n',l26.length)}
}
module.exports={L,K,entry,idx,spr,pip};
