// Sayt kodi (assets/forecast.js) bilan 5 yillik sinov: har oy oldingi W shamda moslash, har soat boshida prognoz
const {FC,LAB,bars}=require('./fc.js'),fs=require('fs');const EV=require('./events.js');const W=+process.argv[2]||20000,NEWS=process.argv[3]!=='0',TAG=process.argv[4]||'';
const B=bars('m15'),n=B.length;const mon=t=>{const d=new Date(t*1e3);return d.getUTCFullYear()*12+d.getUTCMonth()};
const H={1:3600,4:14400,24:86400},out={z:{},c:{},lv:{}};const add=(o,k,y,v)=>{const q=o[k]=o[k]||{};for(const g of [y,'all']){const r=q[g]=q[g]||{n:0,s:[]};r.n++;v.forEach((x,i)=>r.s[i]=(r.s[i]||0)+x)}};
const rows=[];let t0=Date.now();
for(let m0=2022*12;m0<=2026*12+11;m0++){
 let a=0,b=n;{let lo=0,hi=n;while(lo<hi){const k=(lo+hi)>>1;mon(B[k].t)<m0?lo=k+1:hi=k}a=lo}
 {let lo=a,hi=n;while(lo<hi){const k=(lo+hi)>>1;mon(B[k].t)<=m0?lo=k+1:hi=k}b=lo}
 if(b<=a)continue;const m=FC.fit(B.slice(Math.max(0,a-W),a),'XAUUSD');if(!m){console.log('fit null',m0);continue}
 let e={e:m.e.slice(),t:m.t1,c:m.c1};const ev=NEWS?FC.evs(EV.filter(x=>x.t/1e3>B[a].t-86400&&x.t/1e3<B[b-1].t+2*86400),['USD']):[];
 for(let i=a;i<b;i++){
  const s=FC.state(Object.assign({},m,{e:e.e,t1:e.t,c1:e.c}),[B[i]]);e=s;const now=B[i].t+900;if(now%3600)continue;if(!FC.isOpen(now,'m'))continue;
  const px=B[i].c,f=FC.make(m,s,now,px,ev),y=new Date(now*1e3).getUTCFullYear(),dh=FC.dayHL(B.slice(Math.max(0,i-280),i+1),now);
  const lev=[[dh.h,1],[dh.l,-1],[dh.ph,1],[dh.pl,-1],[Math.ceil(px/10+1e-9)*10,1],[Math.floor(px/10-1e-9)*10,-1],[Math.ceil(px/50+1e-9)*50,1],[Math.floor(px/50-1e-9)*50,-1]].filter(x=>x[0]!=null&&(x[0]-px)*x[1]>0);
  for(const h of [1,4,24]){const T=now+H[h];let j=i+1,hi=-1e9,lo=1e9,c=px;while(j<n&&B[j].t<T){hi=Math.max(hi,B[j].h);lo=Math.min(lo,B[j].l);c=B[j].c;j++}if(j>=n||j-i-1<{1:4,4:14,24:80}[h])continue;
   const mx=Math.max(Math.log(hi/px),Math.log(px/lo),0),hv=[.5,.8,.9].map(p=>f.half(T,p));add(out.z,h,y,[...hv.map(x=>mx<=x?1:0),...hv.map(x=>px*(Math.exp(x)-1)*10)]);
   for(const [L,d] of lev){const p=f.reach(L,T),hit=d>0?hi>=L:lo<=L;add(out.lv,h,y,[(p>.5)===hit?1:0,p>=.8||p<=.2?1:0,(p>=.8||p<=.2)&&((p>.5)===hit)?1:0,p>=.9||p<=.1?1:0,(p>=.9||p<=.1)&&((p>.5)===hit)?1:0,(p-(hit?1:0))**2,p])}}
  for(const tf of ['H1','H4','D1','W1']){if(tf==='H1')continue;const C=FC.candle(tf,B.slice(Math.max(0,i-700),i+1),now-1);if(!C||C.T<=now)continue;let j=i+1,c=px;while(j<n&&B[j].t<C.T){c=B[j].c;j++}if(j>=n||j===i+1)continue;const p=f.up(C.o,C.T),up=c>C.o;add(out.c,tf,y,[(p>.5)===up?1:0,p>=.8||p<=.2?1:0,(p>=.8||p<=.2)&&((p>.5)===up)?1:0,(p-(up?1:0))**2])}
 }}
console.log('vaqt',((Date.now()-t0)/1e3).toFixed(0)+'s','W',W,'yangilik',NEWS);
const pc=x=>(100*x).toFixed(1);
for(const h of [1,4,24]){const r=out.z[h].all;console.log(`zona ${h}s n${r.n} 50/80/90%: ${pc(r.s[0]/r.n)} ${pc(r.s[1]/r.n)} ${pc(r.s[2]/r.n)} | oʻrtacha ± pips ${(r.s[3]/r.n).toFixed(0)} ${(r.s[4]/r.n).toFixed(0)} ${(r.s[5]/r.n).toFixed(0)} | 80% yillar`,Object.keys(out.z[h]).filter(k=>k!=='all').map(k=>k.slice(2)+':'+pc(out.z[h][k].s[1]/out.z[h][k].n)).join(' '))}
for(const h of [1,4,24]){const r=out.lv[h].all,s=r.s;console.log(`daraja ${h}s n${r.n} hammasi ${pc(s[0]/r.n)}% | ≥80/≤20: ulushi ${pc(s[1]/r.n)}% toʻgʻri ${pc(s[2]/s[1])}% | ≥90/≤10: ulushi ${pc(s[3]/r.n)} toʻgʻri ${pc(s[4]/s[3])}% | yillar`,Object.keys(out.lv[h]).filter(k=>k!=='all').map(k=>k.slice(2)+':'+pc(out.lv[h][k].s[2]/out.lv[h][k].s[1])).join(' '))}
for(const tf of ['H4','D1','W1']){const r=out.c[tf].all,s=r.s;console.log(`sham ${tf} n${r.n} toʻgʻri ${pc(s[0]/r.n)}% | ishonchli (≥80%): ulushi ${pc(s[1]/r.n)} toʻgʻri ${pc(s[2]/s[1])}% | yillar`,Object.keys(out.c[tf]).filter(k=>k!=='all').map(k=>k.slice(2)+':'+pc(out.c[tf][k].s[0]/out.c[tf][k].n)).join(' '))}
fs.writeFileSync('out/eval5y'+TAG+'.json',JSON.stringify(out));
