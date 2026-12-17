/* Backtest: fon oqimida (Web Worker) robotni oʻtgan shamlarda yurgizadi — sahifa qotmaydi. */
self.window=self;
importScripts('engine.js?v=11','scalp.js?v=11','lab.js?v=11');
self.onmessage=e=>{
 const m=e.data||{},o=m.o||{},d=m.data||{};
 try{
  const dp=Number.isInteger(o.dp)?o.dp:2,fmt=v=>(+v).toFixed(dp),onProg=p=>self.postMessage({p:Math.max(0,Math.min(1,p))});
  const recs=m.kind==='scalp'
   ?self.LAB.walkScalp({M1:d.M1,M15:d.M15,fmt,dp,rn:o.rn,spread:o.spread||0,sym:o.sym,crypto:!!o.crypto,onProg})
   :self.LAB.walkIntra({M15:d.M15,H1:d.H1,H4:d.H4,fmt,dp,sym:o.sym,crypto:!!o.crypto,onProg});
  self.postMessage({done:true,recs});
 }catch(err){self.postMessage({err:String(err&&err.message||err)})}
};
