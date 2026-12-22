// Skalp: «eskirgan setap» (impulsdan 30+ daqiqa) va «qayta kirish» (oʻsha setapda narx OB/FVG ga qaytganda 2-kirish) tarixiy sinovi.
// Dvigatel va boshqaruv saytdagi bilan bir xil (engine/scalp/lab.js, LAB.advance). Har daqiqada reja `fresh:0` bilan (eskirish oʻchiq) quriladi,
// robotning real holati esa undan aniq hisoblanadi: age>30 va holat «late» emas → «stale».
// usage: node reentry_test.js <m1.json> <OFF=39600> <SYM=XAUUSD> <SPREAD=0.25> <out.json>
const fs=require('fs'),vm=require('vm'),A=__dirname+'/../../assets/';
const ctx={Intl,Math,Date,JSON,console,Number,String,Array,Object,Set,Map};ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
for(const f of ['engine.js','scalp.js','lab.js'])vm.runInContext(fs.readFileSync(A+f,'utf8'),ctx,{filename:f});
const {SCALP,LAB}=ctx;
const SRC=process.argv[2],OFF=+(process.argv[3]||39600),SYM=process.argv[4]||'XAUUSD',SPR=+(process.argv[5]||0.25),OUT=process.argv[6];
const raw=JSON.parse(fs.readFileSync(SRC)).map(([t,o,h,l,c])=>({t:t-OFF,o,h,l,c}));
const M1=LAB.clean(raw,60,SYM,false),M15=SCALP.agg(M1,15),INS=LAB.INS[SYM]||{dp:2,rn:1},dp=INS.dp,fmt=v=>(+v).toFixed(dp);
const n=M1.length,from=Math.max(700,200);let j=-1;const t0=Date.now();
const C=[],byKey=new Map(),bases=new Map(),lateKeys=new Set(),reKeys=new Set();let live=[];
function mk(kind,r,key,st0,age,now,extra){
 const sg=r.dir==='buy'?1:-1,market=st0==='go',e=market?r.price:r.e;
 if((e-r.sl)*sg<=0)return null;
 const rec=LAB.mkRec({src:'scalp',key:kind+'|'+key,sym:SYM,dir:r.dir,e,market,sl:r.sl,t1:r.t1,t2:r.t2,t3:r.t3,sc:r.score,t:now-1,model:r.model,dp,sp:SPR});if(process.env.OM)rec.om=+process.env.OM;if(process.env.PM)rec.pm=+process.env.PM;rec.p1=+(process.env.P1||0);if(!rec.p1)delete rec.p1;
 const c=Object.assign({kind,key,t:now,dir:r.dir,st0,age,mkt:market,e,sl:r.sl,t1:r.t1,R0:Math.abs(e-r.sl),rec},extra||{});
 C.push(c);live.push(c);return c;
}
for(let i=from;i<=n;i++){
 const m1=M1.slice(Math.max(0,i-600),i),T=m1[m1.length-1].t,Tc=T+60,now=Tc*1000;
 while(j+1<M15.length&&M15[j+1].t+900<=Tc)j++;
 const e15=j>=0?M15[j].t+900:0,m15=M15.slice(Math.max(0,j+1-300),j+1).concat(SCALP.agg(m1.filter(b=>b.t>=e15),15));
 const kz=LAB.sessAt(new Date(now-1),false);
 let r=null;try{r=SCALP.build(m1,m15,{fmt,rn:INS.rn,spread:SPR,kz:kz.kz,kzLabel:kz.label,fresh:0})}catch(e){r=null}
 if(r&&r.dir!=='none'&&r.e!=null&&r.choch&&r.fib&&!LAB.scalpOff(new Date(now-1),false)){
  const st0=r.state,age=r.age,st30=(age>30&&st0!=='late')?'stale':st0,key=r.dir+'|'+r.fib.t0+'|'+r.choch.t2,sg=r.dir==='buy'?1:-1;
  // 1) hozirgi robot (v48): faqat go/pending, impulsdan ≤30 daqiqa, har kalitga bitta yozuv
  if((st30==='go'||st30==='pending')&&!byKey.has(key)){const c=mk('base',r,key,st30,age,now);if(c){byKey.set(key,c);bases.set(key,c)}}
  // 2) «kech birinchi kirish»: oldin yozuv yoʻq, birinchi go/pending impulsdan 30+ daqiqada
  else if(!process.env.BASEONLY&&(st0==='go'||st0==='pending')&&age>30&&!byKey.has(key)&&!lateKeys.has(key)){lateKeys.add(key);mk('late1',r,key,st0,age,now)}
  // 3) qayta kirish: shu kalitda birinchi yozuv bor, reja kirishi birinchi kirishdan ≥0.5R pastda (buy) / yuqorida (sell), holat go/pending
  const b=bases.get(key);
  if(!process.env.BASEONLY&&b&&!reKeys.has(key)&&(st0==='go'||st0==='pending')&&(b.e-r.e)*sg>=0.5*b.R0){
   reKeys.add(key);const rc=b.rec;
   mk('reent',r,key,st0,age,now,{baseSt:rc.st,baseRes:rc.res,baseE:b.e,dE:(b.e-r.e)*sg/b.R0})}
 }
 if(live.length){const bb=m1.slice(-400),sb=SCALP.agg(m1,5);for(const c of live)LAB.advance(c.rec,bb,{tf:60,sb,stf:'M5',now});live=live.filter(c=>c.rec.st!=='closed')}
 if(i%10000===0)console.log(i,'/',n,'cand',C.length,Math.round((Date.now()-t0)/1000)+'s');
}
const out=C.map(c=>{const r=c.rec;delete c.rec;return Object.assign(c,{st:r.st,res:r.res,R:r.R,opened:r.opened||null,xt:r.xt||null})});
fs.writeFileSync(OUT,JSON.stringify(out));
const by={};for(const c of out)(by[c.kind]=by[c.kind]||[]).push(c);
for(const k of Object.keys(by)){const L=by[k],cl=L.filter(x=>x.st==='closed'&&x.R!=null);console.log(SRC.split('/').pop(),k,'n',L.length,'yopiq-natijali',cl.length,'sum',cl.reduce((s,x)=>s+x.R,0).toFixed(2))}
console.log('done',out.length,Math.round((Date.now()-t0)/1000)+'s');
