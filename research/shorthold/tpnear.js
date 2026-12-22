// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
const {run,cl,LAB}=require('./walk_trend.js');const {mean,q}=require('./sim.js');const fs=require('fs');const vm=require('vm');
// LAB moduli ichidagi TREND ga kirish
const W=require('./walk_trend.js');const TR=W.TREND;const out=[];
for(const x of [.1,.3,.5,1,1.5,2,3]){TR.K.tp=[x,x,x];const C=run({spread:.25}).filter(r=>r.st==='closed'&&r.R!=null),s=cl(C),h=C.filter(r=>r.res==='tp2'||(r.fl&&r.fl.tp1)).length/C.length,h2=C.filter(r=>r.t>=Date.UTC(2026,6,1)),pp=q(h2.map(r=>Math.abs(r.t1-r.e)*10),.5);
 const W1=mean(C.filter(r=>r.R>0).map(r=>r.R)),Ls=-mean(C.filter(r=>r.R<=0).map(r=>r.R));const o={x,pips:+pp.toFixed(0),n:C.length,hit:+h.toFixed(4),R:+s.m.toFixed(4),t:+s.t.toFixed(2)};out.push(o);console.log(JSON.stringify(o))}
TR.K.tp=[1,2,3];{const C=run({spread:.25}).filter(r=>r.st==='closed'&&r.R!=null),s=cl(C);const o={x:'plan',n:C.length,hit:+(C.filter(r=>r.fl.tp1).length/C.length).toFixed(4),R:+s.m.toFixed(4),t:+s.t.toFixed(2),win:+(C.filter(r=>r.R>.02).length/C.length).toFixed(4)};out.push(o);console.log(JSON.stringify(o))}
fs.writeFileSync('ws/trend_tp.json',JSON.stringify(out));
