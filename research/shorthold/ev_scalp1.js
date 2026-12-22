// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
const {sim,fill,mean,st,q}=require('./sim.js');const D=require('./data.js');const {first}=require('./tfb.js');const fs=require('fs');
const S=D.m1segs(),K=JSON.parse(fs.readFileSync('gen/scalp.json'));const spr=.25,pip=.1;
// v3 qoidasi bilan kirish (hozirgi jonli dvigatel kabi)
function entry(k,mr,opt={}){for(const p of k.p){const[t,price,deep,depth,x1,A1,A5,age,ema,rlo,rhi]=p,sg=k.dir;
  if(age>30)return null;let E=(rlo+rhi)/2,SL=deep-sg*(.2*A1+spr);if((price-E)*sg<0&&(price-SL)*sg>0)E=price;
  if(Math.abs(E-SL)<mr*A1+spr)SL=E-sg*(mr*A1+spr);const R=Math.abs(E-SL),d=(price-E)*sg/R;if(d>1)continue;
  if(!opt.weak&&(!ema||depth>=.886||spr/R>.12))continue;
  return{t,price,E,SL,R,d,mk:d<=.3,A1,A5,x1,depth,ema,age,p}}return null}
if(require.main===module){
 const st0=K.filter(k=>k.p.length);console.log('nomzodlar',K.length);
 for(const weak of [false,true]){const X=K.map(k=>[k,entry(k,2,{weak})]).filter(x=>x[1]);
  const sl=X.map(([k,e])=>Math.abs((e.mk?e.price:e.E)-e.SL)/pip),str=X.map(([k,e])=>Math.abs(e.price-(e.p[2]-k.dir*(.2*e.A1+spr)))/pip),at=X.map(([k,e])=>e.A1/pip);
  console.log(weak?'hammasi (filtrsiz)':'v3 filtr',X.length,'bozor',X.filter(x=>x[1].mk).length,'| SL pips med',q(sl,.5).toFixed(0),'p90',q(sl,.9).toFixed(0),'| faqat struktura SL med',q(str,.5).toFixed(0),'p10',q(str,.1).toFixed(0),'p90',q(str,.9).toFixed(0),'| ATR(M1) med',q(at,.5).toFixed(0))}
 const by={};K.forEach(k=>{const y=new Date(k.p[0][0]*1000).toISOString().slice(0,7);by[y]=(by[y]||0)+(entry(k,2)?1:0)});console.log('v3 oyma-oy',JSON.stringify(by));
}
module.exports={S,K,entry,spr,pip};
