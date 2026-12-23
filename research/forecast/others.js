// Boshqa instrumentlar: model umumiymi? (mavjud M15 tarix, oxirgi 3 oy — koʻrilmagan)
const {FC,LAB,SC}=require('./fc.js'),fs=require('fs');
const rd=f=>{const j=JSON.parse(fs.readFileSync(f));let a=Array.isArray(j)?j:(j.bars||j.M15||Object.values(j)[0]);a=a.map(x=>Array.isArray(x)?{t:x[0],o:x[1],h:x[2],l:x[3],c:x[4]}:{t:x.t,o:x.o,h:x.h,l:x.l,c:x.c});if(a[1].t-a[0].t===60)a=SC.agg(a,15);return a.sort((x,y)=>x.t-y.t)};
const p=(a,b)=>(100*a/b).toFixed(1);
(async()=>{for(const [s,f] of [['BTCUSD','/home/claude/research51/gen/btc.json'],['ETHUSD','/home/claude/research51/gen/eth.json'],['EURUSD','/home/claude/research51/gen/eur.json'],['EURUSD','/home/claude/test/big/td_EUR.json'],['BTCUSD','/home/claude/test/big/td_BTC.json']]){
 let B;try{B=rd(f)}catch(e){console.log(f,e.message);continue}const st=B[1].t-B[0].t;console.log(s,f.split('/').pop(),B.length,'qadam',st,new Date(B[0].t*1e3).toISOString().slice(0,10),new Date(B[B.length-1].t*1e3).toISOString().slice(0,10));if(st!==900||B.length<6000)continue;
 B=LAB.clean(B,900,s,/BTC|ETH/.test(s));const all=[],n=B.length;const S0=Math.max(5000,n-Math.floor(n*.6));
 for(let a=S0;a<n-50;a+=2000){const m=FC.fit(B.slice(Math.max(0,a-20000),a),s);if(!m)continue;const L=await FC.replay(B.slice(Math.max(0,a-2000),Math.min(n,a+2700)),m,B[a].t,{rn:LAB.INS[s].rn});const T=B[Math.min(n-1,a+2000)].t;for(const x of L)if(x.f.t<=T)all.push(x)}
 const q=FC.tally(all);console.log('   sinov n',q.n,FC.HZ.map(h=>`${h}s 50/80/90: ${p(q.z[h][1],q.z[h][0])}/${p(q.z[h][2],q.z[h][0])}/${p(q.z[h][3],q.z[h][0])} daraja ishonchli ${p(q.lv[h][3],q.lv[h][2])}`).join(' | '),FC.CT.map(t=>t+' '+p(q.c[t][1],q.c[t][0])).join(' '))}})();
