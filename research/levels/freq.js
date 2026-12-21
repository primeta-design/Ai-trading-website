// Takrorsiz setap soni (haftasiga) va natija, bal boʻyicha. WALK=walk.json node research/levels/freq.js
const fs=require('fs'),vm=require('vm');
const A=__dirname+'/../../assets/';
const ctx={Intl,Math,Date,JSON,console,Number,String,Array,Object,Set,Map};ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
for(const f of['engine.js','scalp.js','lab.js'])vm.runInContext(fs.readFileSync(A+f,'utf8'),ctx,{filename:f});
const {LAB}=ctx;
const all=JSON.parse(fs.readFileSync(process.env.WALK||'/tmp/walk_full.json'));
const dp=LAB.dupMark(all);const cnt=LAB.counted(all,dp);
console.log('raw',all.length,'dup',all.filter(r=>dp.has(r)).length,'bad',all.filter(r=>LAB.badRec(r)).length,'counted',cnt.length);
const t0=Math.min(...all.map(r=>r.created)),t1=Math.max(...all.map(r=>r.created)),wk=(t1-t0)/6048e5;console.log('hafta',wk.toFixed(1));
const bk=s=>s>=90?'90+':s>=75?'75-89':s>=60?'60-74':'<60';
for(const [nm,set] of [['raw',all],['counted',cnt],['counted+filled',cnt.filter(r=>r.res!=='skip')]]){
 const g={};for(const r of set){const b=bk(r.sc==null?0:r.sc);(g[b]=g[b]||{n:0,tp:0,R:0,f:0})
  g[b].n++;if(r.res!=='skip'){g[b].f++;if(r.res==='tp1'||r.res==='tp2')g[b].tp++;g[b].R+=r.R||0}}
 console.log('--',nm,set.length,(set.length/wk).toFixed(1)+'/hafta');
 for(const b of['90+','75-89','60-74','<60']){const x=g[b]||{n:0,tp:0,R:0,f:0};console.log(' ',b.padEnd(6),'n',String(x.n).padStart(5),(x.n/wk).toFixed(2)+'/h','toʻldi',x.f,'TP1',x.f?(100*x.tp/x.f).toFixed(1)+'%':'-','avgR',x.f?(x.R/x.f).toFixed(3):'-')}
}
const ge=(set,th)=>set.filter(r=>(r.sc||0)>=th);
for(const th of[90,75,60,0]){const s=ge(cnt,th),f=s.filter(r=>r.res!=='skip');console.log('>=',th,'counted',(s.length/wk).toFixed(2)+'/h','filled',(f.length/wk).toFixed(2)+'/h','TP1',(100*f.filter(r=>r.res==='tp1'||r.res==='tp2').length/f.length).toFixed(1)+'%','avgR',(f.reduce((a,r)=>a+(r.R||0),0)/f.length).toFixed(3))}
