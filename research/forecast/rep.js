// snap/judge/tally/replay — 5 yillik natija bilan solishtirish: 2025–26, har oy
const {FC,LAB,bars}=require('./fc.js');const EV=require('./events.js');const B=bars('m15'),n=B.length;const idx=t=>{let a=0,b=n;while(a<b){const k=(a+b)>>1;B[k].t<t?a=k+1:b=k}return a};
(async()=>{const all=[];const Y0=+process.argv[2]||2022,Y1=+process.argv[3]||2026;const t0=Date.now();
for(let q=Y0*12;q<=Y1*12+11;q++){const a=idx(Date.UTC(Math.floor(q/12),q%12,1)/1e3),b=idx(Date.UTC(Math.floor((q+1)/12),(q+1)%12,1)/1e3);if(b-a<50)continue;const m=FC.fit(B.slice(a-20000,a),'XAUUSD');const L=await FC.replay(B.slice(a-7000,Math.min(n,b+700)),m,B[a].t,{rn:5,ev:FC.evs(EV,['USD'])});for(const x of L)if(x.f.t<B[b-1].t+900)all.push(x)}
const s=FC.tally(all),p=(a,b)=>(100*a/b).toFixed(1);console.log('n',s.n,((Date.now()-t0)/1e3).toFixed(0)+'s');
for(const h of FC.HZ)console.log(h+'s zona n'+s.z[h][0],'50/80/90:',p(s.z[h][1],s.z[h][0]),p(s.z[h][2],s.z[h][0]),p(s.z[h][3],s.z[h][0]),'| daraja n'+s.lv[h][0],p(s.lv[h][1],s.lv[h][0]),'ishonchli',p(s.lv[h][3],s.lv[h][2]),'(ulushi '+p(s.lv[h][2],s.lv[h][0])+')',s.d[h]?'| yoʻnalish n'+s.d[h][0]+' '+p(s.d[h][1],s.d[h][0]):'');
for(const t of FC.CT)console.log(t,'n'+s.c[t][0],p(s.c[t][1],s.c[t][0]),'ishonchli',p(s.c[t][3],s.c[t][2]),'(ulushi '+p(s.c[t][2],s.c[t][0])+')');
require('fs').writeFileSync('/home/claude/research52/out/hist_'+Y0+'_'+Y1+'.json',JSON.stringify(s));
const w=new Map();for(const x of all){const f=x.f;if(!f.z[1]||!x.r[1])continue;const y=new Date(f.t*1e3).getUTCFullYear();const g=w.get(y)||[0,0];g[0]++;if(FC.zHit(f,x.r,1,1)>0)g[1]++;w.set(y,g)}console.log('1s 80% yillar',[...w].map(([y,g])=>y+':'+p(g[1],g[0])).join(' '))})();
