// TP masofasi ↔ urish ↔ sof natija: rr ga sezgir strategiyalarning barcha savdolari (aktiv boʻyicha jamlangan)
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
 {k:'EURUSD',B:dd(rd('td_EUR')),cr:false,cost:S0.COST.EURUSD}];
const RRS=[0.3,0.5,0.75,1,1.5,2,3];
const ids=S0.IDS.filter(id=>!(S0.CAT[id].v)&&!(S0.CAT[id].p));
const out={};
for(const d of DS){
  const B=LAB.clean(d.B,900,d.k,d.cr),X=C.prep(B,{sym:d.k,mode:'d'}),sig={};
  for(const id of ids){const S=[];try{D[id](X,S);sig[id]=S}catch(e){}}
  // rr ga sezgir strategiyalar: oʻz TP si boʻlmaganlar (rr=0.3 va rr=3 natijalari farq qiladi)
  const sens=[];for(const id in sig){const a=C.sim(X,sig[id],{H:48,cost:d.cost,rr:0.3}),b=C.sim(X,sig[id],{H:48,cost:d.cost,rr:3});if(a.length<30)continue;const same=a.length===b.length&&a.every((x,i)=>Math.abs(x.R-b[i].R)<1e-9);if(!same)sens.push(id)}
  out[d.k]={strategies:sens.length,days:Math.round((B[B.length-1].t-B[0].t)/86400),rows:[]};
  for(const rr of RRS){
    let n=0,tp=0,sl=0,tm=0,sum=0,wsum=0,wn=0,lsum=0,ln=0,costR=0;
    for(const id of sens){for(const x of C.sim(X,sig[id],{H:48,cost:d.cost,rr})){n++;if(x.res==='tp'){tp++;wsum+=x.R;wn++}else{if(x.res==='sl')sl++;else tm++;lsum+=x.R;ln++}sum+=x.R}}
    const W=wn?wsum/wn:0,Lm=ln?-lsum/ln:1;
    out[d.k].rows.push({rr,n,tp:+(tp/n).toFixed(4),sl:+(sl/n).toFixed(4),tm:+(tm/n).toFixed(4),avg:+(sum/n).toFixed(4),W:+W.toFixed(3),L:+Lm.toFixed(3),be:+(Lm/(W+Lm)).toFixed(4),rand:+(1/(1+rr)).toFixed(4)});
  }
  console.log(d.k,out[d.k].strategies,'strategiya,',out[d.k].days,'kun');
  for(const r of out[d.k].rows)console.log(`  TP ${String(r.rr).padEnd(4)}R savdo ${String(r.n).padStart(6)} TP-ga-tegdi ${(r.tp*100).toFixed(1)}% (tasodifiy ${(r.rand*100).toFixed(0)}%) SL ${(r.sl*100).toFixed(1)}% vaqt ${(r.tm*100).toFixed(1)}% | oʻrtacha gʻalaba +${r.W.toFixed(2)}R zarar −${r.L.toFixed(2)}R → zararsizlik ${(r.be*100).toFixed(1)}% | sof ${r.avg>=0?'+':''}${r.avg.toFixed(3)}R`);
}
fs.writeFileSync(path.join(__dirname,'tpstudy.json'),JSON.stringify(out));
