// Barcha (oila, TF, nisbat, SL/TP) guruhlari: trenirovka (<2024) da tanlab, validatsiya (2024..2026-05-18) va final (>=2026-05-18) da tekshirish
const {E,n,FAM,SUB}=require('./evload.js').load();
const COST=0.4,P1=Date.UTC(2024,0,1)/1000,P2=Date.UTC(2026,4,18)/1000;
const PAIRS=[[0.5,0.5],[1,1],[2,2],[0.5,1],[0.5,1.5],[0.75,1.5],[1,1.5],[1,2]];
const G=new Map();
for(let e=0;e<n;e++){const f=FAM[E.fam[e]];if(f==='null')continue;if(f==='fibret'||f==='fibext'||f==='swing'||f==='round'||f==='ref'){
  const per=E.T[e]<P1?0:E.T[e]<P2?1:2;const sd=E.side[e]>0?'S':'R';
  for(const key of [f+'|'+SUB[E.sub[e]]+'|'+E.tfn[e]+'|all',f+'|'+SUB[E.sub[e]]+'|'+E.tfn[e]+'|'+sd]){
   let g=G.get(key);if(!g)G.set(key,g=[0,1,2].map(()=>({n:0,r:new Float64Array(8)})));const q=g[per];q.n++;
   for(let k=0;k<8;k++)q.r[k]+=E['p'+k][e]-COST/(PAIRS[k][0]*E.A[e]);}}}
const out=[];
for(const [key,g] of G){for(let k=0;k<8;k++){const a=g.map(q=>q.n?q.r[k]/q.n:NaN);if(g[0].n>=150&&g[1].n>=100&&g[2].n>=30)out.push({key,pair:PAIRS[k].join('/'),n:g.map(q=>q.n),r:a})}}
const cand=out.filter(o=>o.r[0]>0.03).sort((a,b)=>b.r[0]-a.r[0]);
console.log('guruh×juft soni:',out.length,'| trenirovkada net>+0.03R:',cand.length);
let both=0;for(const c of cand){const ok=c.r[1]>0&&c.r[2]>0;if(ok)both++;}
console.log('shulardan validatsiya VA finalda ham musbat:',both);
for(const c of cand.filter(c=>c.r[1]>0&&c.r[2]>0).slice(0,15))console.log(c.key.padEnd(26),c.pair.padEnd(8),'n='+c.n.join('/'),'net R train/val/final =',c.r.map(x=>(x>=0?'+':'')+x.toFixed(3)).join(' / '));
// kutilgan tasodif: trenirovkada >+0.03 va validatsiyada musbat boʻlish ulushi (nol-model)
const nullc=cand.filter(c=>c.r[1]>0).length;console.log('trenirovka>0.03 va validatsiya>0:',nullc,'/',cand.length);
