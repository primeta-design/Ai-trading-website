// Robotning oʻz kodi (LAB.walkIntra) bilan oʻtgan shamlarda yurish: node research/walk.js XAUUSD|BTCUSD|ETHUSD|EURUSD
// XAUUSD: m15H.json + m15L.json, h1L.json, h4L.json; boshqalar: td_BTC.json / td_ETH.json / td_EUR.json (M15; H1 va H4 shulardan yigʻiladi). Natija: DATA/walk_SYM.json
const fs=require('fs'),vm=require('vm');
const path=require('path'),REPO=path.join(__dirname,'..'),DATA=process.env.DATA||path.join(__dirname,'data');
const ctx={Intl,Math,Date,JSON,console};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['engine.js','scalp.js','lab.js'])vm.runInContext(fs.readFileSync(REPO+'/assets/'+f,'utf8'),ctx);
const {LAB}=ctx;
const sym=process.argv[2],cr=/^(BTC|ETH)/.test(sym);
const rd=n=>JSON.parse(fs.readFileSync(path.join(DATA,n+'.json'),'utf8')).map(x=>({t:x[0],o:x[1],h:x[2],l:x[3],c:x[4]}));
const dd=a=>{const s=new Set();return a.filter(b=>s.has(b.t)?false:(s.add(b.t),true)).sort((x,y)=>x.t-y.t)};
const gold=sym==='XAUUSD',A=gold?dd(rd('m15H').concat(rd('m15L'))):rd('td_'+sym.slice(0,3));
const agg=(b,s)=>{const o=[];for(const x of b){const t=Math.floor(x.t/s)*s,L=o[o.length-1];if(L&&L.t===t){if(x.h>L.h)L.h=x.h;if(x.l<L.l)L.l=x.l;L.c=x.c}else o.push({t,o:x.o,h:x.h,l:x.l,c:x.c})}
  // oxirgi (toʻliq boʻlmagan) guruhni olib tashlash emas — faqat toʻliq guruhlar
  return o};
const full=(b,s,base)=>{const cnt=new Map();for(const x of b){const t=Math.floor(x.t/s)*s;cnt.set(t,(cnt.get(t)||0)+1)}const need=s/base;return agg(b,s).filter(g=>cnt.get(g.t)>=need*0.99)};
const M15=A,H1=gold?dd(rd('h1L')):full(A,3600,900),H4=gold?dd(rd('h4L')):full(A,14400,900);
console.log(sym,'M15',M15.length,'H1',H1.length,'H4',H4.length);
const t0=Date.now();let lastLog=0;
const recs=LAB.walkIntra({M15,H1,H4,sym,crypto:cr,fmt:v=>String(v),dp:LAB.INS[sym].dp,lv:'a',onProg:p=>{if(Date.now()-lastLog>30000){lastLog=Date.now();console.log(sym,(p*100).toFixed(0)+'%',Math.round((Date.now()-t0)/1000)+'s',recs0?recs0.length:0)}}});
var recs0=recs;
fs.writeFileSync(path.join(DATA,'walk_'+sym+'.json'),JSON.stringify(recs));
const S=LAB.summary(recs);
console.log(sym,'TAYYOR',Math.round((Date.now()-t0)/1000)+'s','setap',recs.length,'yopilgan',S.all.done,'jami',S.all.sum.toFixed(2)+'R','oʻrtacha',S.all.avg==null?'-':S.all.avg.toFixed(3)+'R','TP1',S.all.win==null?'-':(S.all.win*100).toFixed(0)+'%','tasodifiy',S.all.base==null?'-':(S.all.base*100).toFixed(0)+'%','DD',S.dd);
