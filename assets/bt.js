/* Backtest: fon oqimida (Web Worker) robotni oʻtgan shamlarda yurgizadi — sahifa qotmaydi. */
self.window=self;
importScripts('engine.js?v=71','levels.js?v=71','zone.js?v=71','scalp.js?v=71','trend.js?v=71','lab.js?v=71');
self.onmessage=e=>{
 const m=e.data||{},o=m.o||{},d=m.data||{};
 try{
  const dp=Number.isInteger(o.dp)?o.dp:2,fmt=v=>(+v).toFixed(dp),onProg=p=>self.postMessage({p:Math.max(0,Math.min(1,p))});
  const recs=m.kind==='scalp'
   ?self.LAB.walkScalp({M1:d.M1,M15:d.M15,fmt,dp,rn:o.rn,spread:o.spread||0,sym:o.sym,crypto:!!o.crypto,onProg})
   :m.kind==='trend'?self.LAB.walkTrend({M5:d.M5,M15:d.M15,H1:d.H1,H4:d.H4,D1:d.D1,dp,sym:o.sym,crypto:!!o.crypto,spread:o.spread||0,pl:o.pl,onProg})   // v51: oltin Day — jonli robot bilan bir xil qoida
   :self.LAB.walkIntra({M15:d.M15,H1:d.H1,H4:d.H4,fmt,dp,sym:o.sym,crypto:!!o.crypto,onProg:p=>onProg(p*.7)});
  let cmp=null;
  if(m.kind==='intra'){const old=self.LAB.walkIntra({M15:d.M15,H1:d.H1,H4:d.H4,fmt,dp,sym:o.sym,crypto:!!o.crypto,lv:'s',onProg:p=>onProg(.7+p*.3)}),S=self.LAB.summary(old);cmp={all:S.all,dd:S.dd}}
  self.postMessage({done:true,recs,cmp,bars:(self.LAB.clean(m.kind==='scalp'?d.M1:m.kind==='trend'?d.M5:d.M15,m.kind==='scalp'?60:m.kind==='trend'?300:900,o.sym,!!o.crypto)||[]).length});
 }catch(err){self.postMessage({err:String(err&&err.message||err)})}
};
