// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// OOS: 2024-02-26 → 2024-11-06 (triggerlar 2024-11+ da tanlangan). Xarajat: $0.30 va hozirgi nisbat (3.5% ATR15)
const T=require('./trig.js');const {mean,q}=require('./sim.js');
const cut=Date.UTC(2024,10,6)/1000;
for(const [kn,kind] of [['EMA20 pullback','pb'],['breakout+RSI70','mom'],['20 sham breakout','brk']])for(const al of ['','h1','3'])for(const [k,tp] of [[1.5,[1.5]],[1.5,[2]]]){
 const O=T.run(T.gen(kind,al),k,tp,{one:true});
 const f=(Z,adj)=>{const X=Z.map(o=>({t:o.t,R:adj?o.R+.3/o.dd-.035/k:o.R}));const s=T.cl(X);return s.m.toFixed(3)+' (t '+s.t.toFixed(2)+')'};
 const A=O.filter(o=>o.t<cut),B=O.filter(o=>o.t>=cut);
 console.log(`${kn} ${al==='3'?'3/3':al||'—'} TP${tp}R`.padEnd(32),'OOS n',String(A.length).padEnd(5),'SL',q(A.map(o=>o.dd/.1),.5).toFixed(0),'TP%',(100*A.filter(o=>o.hit).length/A.length).toFixed(1),'$.30:',f(A),' nisbiy:',f(A,1),'| 24-11+ n',B.length,f(B),' nisbiy:',f(B,1),'| jami nisbiy',f(O,1))}
