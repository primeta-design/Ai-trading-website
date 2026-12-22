// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// Oʻsha gʻoyalar M15 TF da, 6.9 yil: M15 EMA20 pullback / breakout + H1/H4/D1 hamfikr; SL k×ATR15, 4 soat. Xarajat: 3.5% ATR15 (hozirgi nisbat) va spredsiz
const D=require('./data.js');const {sim,mean,q}=require('./sim.js');const L=D.M15(),n=L.length,td=D.tdMaker(L);
const ema=p=>{const k=2/(p+1),o=new Float64Array(n);let v=L[0].c;for(let i=0;i<n;i++){v=L[i].c*k+v*(1-k);o[i]=v}return o};const e9=ema(9),e20=ema(20),e50=ema(50);
const atr=i=>{let s=0;for(let k=i-13;k<=i;k++)s+=Math.max(L[k].h-L[k].l,Math.abs(L[k].h-L[k-1].c),Math.abs(L[k].l-L[k-1].c));return s/14};
const rsi=(()=>{const o=new Float64Array(n).fill(50);let g=0,l=0;for(let i=1;i<n;i++){const d=L[i].c-L[i-1].c;g+=(Math.max(d,0)-g)/14;l+=(Math.max(-d,0)-l)/14;o[i]=l>0?100-100/(1+g/l):100}return o})();
const hh=(i,k)=>{let h=-1e9,l=1e9;for(let j=i-k;j<i;j++){if(L[j].h>h)h=L[j].h;if(L[j].l<l)l=L[j].l}return[h,l]};
const cl=X=>{const m={};X.forEach(x=>{const d=Math.floor((x.t-18000)/86400);(m[d]=m[d]||[]).push(x.R)});const N=X.length,mu=mean(X.map(x=>x.R));let v=0;for(const d in m){const s=m[d].reduce((a,b)=>a+b-mu,0);v+=s*s}return{m:mu,t:mu/(Math.sqrt(v)/N)}};
function gen(kind,al){const S=[];let lu=-99,ld=-99;for(let i=300;i<n-20;i++){if(L[i].t-L[i-4].t>3900)continue;const x=L[i],p=L[i-1];let d=0;
 if(kind==='pb'){if(e9[i]>e20[i]&&e20[i]>e50[i]&&p.l<=e20[i-1]&&x.c>e9[i]&&x.c>x.o)d=1;else if(e9[i]<e20[i]&&e20[i]<e50[i]&&p.h>=e20[i-1]&&x.c<e9[i]&&x.c<x.o)d=-1}
 else if(kind==='mom'){const[h,l]=hh(i,20);if(x.c>h&&rsi[i]>=70)d=1;else if(x.c<l&&rsi[i]<=30)d=-1}else{const[h,l]=hh(i,20);if(x.c>h)d=1;else if(x.c<l)d=-1}
 if(!d||(d>0?i-lu<4:i-ld<4))continue;const t=x.t+900,R=td(t),s=(R[0]===d)+(R[1]===d)+(R[2]===d);if(al==='3'&&s<3||al==='h1'&&R[2]!==d)continue;if(d>0)lu=i;else ld=i;S.push({i:i+1,dir:d,e:x.c,t,a:atr(i)})}return S}
const run=(S,k,a)=>{const O=[];let busy=0;for(const s of S){if(s.t<busy)continue;const dd=k*s.a,r=sim({dir:s.dir,e:s.e,sl:s.e-s.dir*dd,tp:[s.e+s.dir*a*dd],fr:[1]},L,s.i,{cap:240,tf:900,maxGap:3*3600});busy=s.t+r.m*60+900;O.push({t:s.t,R:r.R-.035/k,g:r.R,hit:r.hit,dir:s.dir})}return O};
const yr=t=>new Date(t*1000).getUTCFullYear();
for(const [kn,kind] of [['M15 EMA20 pullback','pb'],['M15 breakout+RSI70','mom'],['M15 20 sham breakout','brk']])for(const al of ['','h1','3'])for(const [k,a] of [[1.5,2]]){const O=run(gen(kind,al),k,a),s=cl(O),g=cl(O.map(o=>({t:o.t,R:o.g})));
 console.log(`${kn} ${al==='3'?'3/3':al||'—'}`.padEnd(30),'n',String(O.length).padEnd(5),'TP%',(100*O.filter(o=>o.hit).length/O.length).toFixed(1),'R',s.m.toFixed(3),'t',s.t.toFixed(2),'spredsiz',g.m.toFixed(3),'t',g.t.toFixed(2),'|',[2020,2021,2022,2023,2024,2025,2026].map(y=>{const z=O.filter(o=>yr(o.t)===y);return (y%100)+':'+mean(z.map(o=>o.R)).toFixed(2)}).join(' '),'| B',mean(O.filter(o=>o.dir>0).map(o=>o.R)).toFixed(3),'S',mean(O.filter(o=>o.dir<0).map(o=>o.R)).toFixed(3))}
