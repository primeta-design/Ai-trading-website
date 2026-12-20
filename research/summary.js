const fs=require('fs'),vm=require('vm'),path=require('path'),DATA=process.env.DATA||path.join(__dirname,'data');
// Robot yurishi natijasi (walk.js): ball, yoʻnalish, kirish turi va oylar boʻyicha: node research/summary.js BTCUSD,ETHUSD
const ctx={Intl,Math,Date,JSON,console};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['engine.js','scalp.js','lab.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..','assets',f),'utf8'),ctx);
const {LAB}=ctx;
for(const sym of (process.argv[2]||'BTCUSD,ETHUSD').split(',')){
  const recs=JSON.parse(fs.readFileSync(path.join(DATA,'walk_'+sym+'.json')));const S=LAB.summary(recs);
  console.log('\n==',sym,'jami',S.all.sum.toFixed(1)+'R','n',S.all.done,'DD',S.dd,'spred xarajati',S.cs+'R');
  const f=a=>`n=${String(a.done).padStart(3)} avg ${(a.avg>=0?'+':'')+(a.avg==null?0:a.avg).toFixed(3)}R TP1 ${a.win==null?'-':Math.round(a.win*100)}% (tasodifiy ${a.base==null?'-':Math.round(a.base*100)}%) jami ${(a.sum>=0?'+':'')+a.sum.toFixed(1)}`;
  for(const k of Object.keys(S.byB))console.log('  ball',k.padEnd(10),f(S.byB[k]));
  const dirs={};for(const r of recs){(dirs[r.dir]=dirs[r.dir]||[]).push(r)}
  for(const d in dirs)console.log('  yoʻnalish',d.padEnd(5),f(LAB.summary(dirs[d]).all));
  const mk={};for(const r of recs){const k=r.opened&&r.created===r.opened?'bozor':'limit';(mk[k]=mk[k]||[]).push(r)}
  for(const d in mk)console.log('  kirish',d.padEnd(6),f(LAB.summary(mk[d]).all));
  // oylar boʻyicha
  const mo={};for(const r of recs.filter(r=>r.st==='closed'&&r.R!=null)){const k=new Date(r.t).toISOString().slice(0,7);(mo[k]=mo[k]||[]).push(r.R)}
  console.log('  oylar:',Object.keys(mo).sort().map(k=>`${k.slice(5)}: ${mo[k].length}t ${(mo[k].reduce((s,x)=>s+x,0)>=0?'+':'')+mo[k].reduce((s,x)=>s+x,0).toFixed(1)}R`).join(' | '));
}
