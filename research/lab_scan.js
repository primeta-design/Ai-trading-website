// Koʻp aktivli tekshiruv: XAUUSD, BTCUSD, ETHUSD, EURUSD (M15, 2026 may/iyul–dek). Hamma strategiya × TP masofasi. Spred: lab qoidasi.
const fs=require('fs'),vm=require('vm');
const path=require('path'),REPO=path.join(__dirname,'..'),DATA=process.env.DATA||path.join(__dirname,'data');
const ctx={Intl,Math,Date,JSON,console};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['engine.js','scalp.js','lab.js'])vm.runInContext(fs.readFileSync(REPO+'/assets/'+f,'utf8'),ctx);
const {LAB}=ctx;
const C=require(REPO+'/lib/strat/core.js'),{D}=require(REPO+'/lib/strat/det.js'),S0=require(REPO+'/lib/strat/index.js');
const rd=n=>JSON.parse(fs.readFileSync(path.join(DATA,n+'.json'))).map(x=>({t:x[0],o:x[1],h:x[2],l:x[3],c:x[4]}));
const dd=a=>{const s=new Set();return a.filter(b=>s.has(b.t)?false:(s.add(b.t),true)).sort((x,y)=>x.t-y.t)};
const DS=[
 {k:'XAUUSD',B:dd(rd('m15H').concat(rd('m15L'))),cr:false,cost:S0.COST.XAUUSD},
 {k:'BTCUSD',B:dd(rd('td_BTC')),cr:true,cost:e=>e*0.0006},
 {k:'ETHUSD',B:dd(rd('td_ETH')),cr:true,cost:e=>e*0.0006},
 {k:'EURUSD',B:dd(rd('td_EUR')),cr:false,cost:S0.COST.EURUSD}
].filter(d=>process.argv[2]?process.argv[2].split(',').includes(d.k):true);
const RRS=[0.3,0.5,0.75,1,1.5,2];
const ids=S0.IDS.filter(id=>!(S0.CAT[id].v)&&!(S0.CAT[id].p));
const res={};   // res[rr][id][ds] = T
for(const d of DS){
  d.B=LAB.clean(d.B,900,d.k,d.cr);
  const X=C.prep(d.B,{sym:d.k,mode:'d'});
  const t0=Date.now();const sig={};for(const id of ids){const S=[];try{D[id](X,S);sig[id]=S}catch(e){}}
  const dt=d.B.length?((d.B[d.B.length-1].t-d.B[0].t)/86400).toFixed(0):0;
  const px0=d.B[0].c,px1=d.B[d.B.length-1].c;
  console.log(d.k,'bars',d.B.length,'~',dt,'kun, narx',px0.toFixed(d.k==='EURUSD'?4:0),'→',px1.toFixed(d.k==='EURUSD'?4:0),`(${((px1/px0-1)*100).toFixed(0)}%)`,'detektor',Object.keys(sig).length,Date.now()-t0,'ms');
  for(const rr of RRS){res[rr]=res[rr]||{};for(const id in sig){const T=C.sim(X,sig[id],{H:48,cost:d.cost,rr});(res[rr][id]=res[rr][id]||{})[d.k]=T}}
}
const bh=(rows,q=0.10)=>{const el=rows.filter(r=>r.n>=30).sort((a,b)=>a.p-b.p),m=el.length;let k=0;el.forEach((r,j)=>{if(r.p<=(j+1)/m*q)k=j+1});el.forEach((r,j)=>{r.bh=j<k});return k};
const summary={};
for(const rr of RRS){
  console.log(`\n##### TP = ${rr}R (tasodifiy kirishda urish ${(100/(1+rr)).toFixed(0)}%)`);
  // aktiv boʻyicha
  for(const d of DS){
    const R=Object.keys(res[rr]).map(id=>{const T=res[rr][id][d.k]||[];return Object.assign({id},C.stats(T))}).filter(r=>r.n>=30);
    const ma=R.reduce((s,r)=>s+r.avg,0)/R.length,mw=R.reduce((s,r)=>s+r.w,0)/R.length,k=bh(R);
    console.log(`  ${d.k.padEnd(7)} ${String(R.length).padStart(3)} strat: oʻrtacha urish ${(mw*100).toFixed(0)}%, sof ${(ma>=0?'+':'')+ma.toFixed(3)}R, musbat ${R.filter(r=>r.avg>0).length}, p<.05&musbat ${R.filter(r=>r.avg>0&&r.p<.05).length}, BH oʻtgan ${k}`);
  }
  // jamlangan
  const P=Object.keys(res[rr]).map(id=>{const all=[],bu=[],se=[];for(const d of DS){const T=res[rr][id][d.k]||[];for(const x of T){all.push(x);(x.d>0?bu:se).push(x)}}const s=C.stats(all);return Object.assign({id},s,{avgB:C.stats(bu).avg,nB:bu.length,avgS:C.stats(se).avg,nS:se.length,per:DS.map(d=>{const T=res[rr][id][d.k]||[];return [d.k,T.length,C.stats(T).avg]})})}).filter(r=>r.n>=60);
  const k=bh(P);summary[rr]={k,m:P.length};
  const pos=P.filter(r=>r.avg>0&&DS.every((d,i)=>r=>true));
  const cons=P.filter(r=>r.per.filter(x=>x[1]>=10).every(x=>x[2]>0)&&r.avg>0);
  console.log(`  JAMLANGAN ${P.length} strat: BH(10%) oʻtgan ${k}, hamma aktivda musbat ${cons.length}`);
  for(const r of P.sort((a,b)=>a.p-b.p).slice(0,4))console.log(`    ${r.id.padEnd(11)} n=${String(r.n).padStart(5)} urish ${(r.w*100).toFixed(0)}% avg ${(r.avg>=0?'+':'')+r.avg.toFixed(3)}R t=${r.t.toFixed(2)} p=${r.p.toFixed(4)}${r.bh?' BH✓':''} | buy ${r.avgB.toFixed(2)}(${r.nB}) sell ${r.avgS.toFixed(2)}(${r.nS}) | ${r.per.map(x=>x[0].slice(0,3)+' '+x[2].toFixed(2)).join(', ')}`);
}
fs.writeFileSync(path.join(DATA,'lab_scan_summary.json'),JSON.stringify(summary));
