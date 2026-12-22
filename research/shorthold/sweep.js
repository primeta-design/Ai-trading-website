// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
const {run,cl}=require('./walk_trend.js');const {mean}=require('./sim.js');const fs=require('fs');const out=[];
for(const sp of [.15,.2,.25,.3,.4,.5]){const C=run({spread:sp}).filter(r=>r.st==='closed'&&r.R!=null),s=cl(C);const o={sp,n:C.length,R:+s.m.toFixed(4),t:+s.t.toFixed(2),tp1:+(C.filter(r=>r.fl.tp1).length/C.length).toFixed(4)};out.push(o);console.log(JSON.stringify(o))}
fs.writeFileSync('ws/trend_sweep.json',JSON.stringify(out));
