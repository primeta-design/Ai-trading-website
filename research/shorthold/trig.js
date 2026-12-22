// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// Day trend triggerlari M5 da: SL k×ATR15, TP a×R, 4 soat; 25 oy, davrlar boʻyicha
const D=require('./data.js');const {SC,LAB}=require('./tfb.js');const {sim,mean,q}=require('./sim.js');
const m1=D.m1segs(),last=m1[m1.length-1],a=D.m5(),b=SC.agg(last,5),cut=b[0].t+300;const L=a.filter(x=>x.t<cut).concat(b.filter(x=>x.t>=cut));const n=L.length;
const td=D.tdMaker(D.M15());const pip=.1,spr=+(process.env.SPR||.3);
const ema=p=>{const k=2/(p+1),o=new Float64Array(n);let v=L[0].c;for(let i=0;i<n;i++){v=L[i].c*k+v*(1-k);o[i]=v}return o};
const e9=ema(9),e20=ema(20),e50=ema(50);
const rsi=(()=>{const o=new Float64Array(n).fill(50);let g=0,l=0;for(let i=1;i<n;i++){const d=L[i].c-L[i-1].c;g+=(Math.max(d,0)-g)/14;l+=(Math.max(-d,0)-l)/14;o[i]=l>0?100-100/(1+g/l):100}return o})();
const a15=i=>{let s=0;for(let k=i-41;k<=i;k+=3){s+=Math.max(L[k].h,L[k+1].h,L[k+2].h)-Math.min(L[k].l,L[k+1].l,L[k+2].l)}return s/14*1.08};
const hh=(i,k)=>{let h=-1e9,l=1e9;for(let j=i-k;j<i;j++){if(L[j].h>h)h=L[j].h;if(L[j].l<l)l=L[j].l}return[h,l]};
const cl=X=>{const m={};X.forEach(x=>{const d=Math.floor((x.t-18000)/86400);(m[d]=m[d]||[]).push(x.R)});const N=X.length,mu=mean(X.map(x=>x.R));let v=0;for(const d in m){const s=m[d].reduce((a,b)=>a+b-mu,0);v+=s*s}return{n:N,m:mu,t:N>1?mu/(Math.sqrt(v)/N):0}};
const okI=i=>i>300&&i<n-50&&L[i].t-L[i-12].t<=3900;
function gen(kind,al){const S=[];let lu=-99,ld=-99;for(let i=300;i<n-50;i++){if(!okI(i))continue;const x=L[i],p=L[i-1],t=x.t+300;let d=0;
  if(kind==='brk'){const[h,l]=hh(i,20);if(x.c>h&&p.c<=h+1e9)d=1;else if(x.c<l)d=-1}
  else if(kind==='brk48'){const[h,l]=hh(i,48);if(x.c>h)d=1;else if(x.c<l)d=-1}
  else if(kind==='pb'){if(e9[i]>e20[i]&&e20[i]>e50[i]&&p.l<=e20[i-1]&&x.c>e9[i]&&x.c>x.o)d=1;else if(e9[i]<e20[i]&&e20[i]<e50[i]&&p.h>=e20[i-1]&&x.c<e9[i]&&x.c<x.o)d=-1}
  else if(kind==='mom'){const[h,l]=hh(i,20);if(x.c>h&&rsi[i]>=70)d=1;else if(x.c<l&&rsi[i]<=30)d=-1}
  if(!d)continue;if(d>0?i-lu<12:i-ld<12)continue;const R=td(t);const s=(R[0]===d)+(R[1]===d)+(R[2]===d);if(al==='3'&&s<3)continue;if(al==='h1'&&R[2]!==d)continue;if(al==='h4h1'&&(R[2]!==d||R[1]!==d))continue;if(d>0)lu=i;else ld=i;S.push({i:i+1,dir:d,e:x.c,t,a:a15(i),al:s})}
 return S}
/* bir vaqtda bitta savdo (shu yoʻnalishda takror yoʻq): oldingi yopilmaguncha yangisi olinmaydi */
function run(S,k,tp,o={}){const O=[];let busy=0;for(const s of S){if(o.one&&s.t<busy)continue;const dd=Math.min(Math.max(k*s.a,3),o.maxP?o.maxP*pip:1e9),T={dir:s.dir,e:s.e,sl:s.e-s.dir*dd,tp:tp.map(q=>s.e+s.dir*Math.min(q*dd,50)),fr:o.fr||[1]};
  const r=sim(T,L,s.i,{cap:o.cap||240,tf:300,maxGap:3*3600,be:o.be,trail2:o.trail2});busy=s.t+r.m*60+300;O.push({t:s.t,R:r.R-spr/dd,hit:r.hit,why:r.why,m:r.m,dd,dir:s.dir})}return O}
const per=[['24-11..25-06',0,Date.UTC(2025,6,1)/1000],['25-07..12',Date.UTC(2025,6,1)/1000,Date.UTC(2026,0,1)/1000],['26-01..06',Date.UTC(2026,0,1)/1000,Date.UTC(2026,6,1)/1000],['26-07..12',Date.UTC(2026,6,1)/1000,9e9]];
const show=(nm,O)=>{const s=cl(O);console.log(nm.padEnd(34),'n',String(O.length).padEnd(5),'SL',q(O.map(o=>o.dd/pip),.5).toFixed(0),'TP1%',(100*O.filter(o=>o.hit).length/O.length).toFixed(1),'vaqt%',(100*O.filter(o=>o.why==='time'||o.why==='gap').length/O.length).toFixed(0),'R',s.m.toFixed(3),'t',s.t.toFixed(2),'|',per.map(([m,a,b])=>{const z=O.filter(o=>o.t>=a&&o.t<b);return mean(z.map(o=>o.R)).toFixed(3)+'('+z.length+')'}).join(' '),'| B',mean(O.filter(o=>o.dir>0).map(o=>o.R)).toFixed(2),'S',mean(O.filter(o=>o.dir<0).map(o=>o.R)).toFixed(2))};
module.exports={L,gen,run,show,cl,per,a15,td};
if(require.main===module){
 for(const [kn,kind] of [['20 sham breakout','brk'],['48 sham breakout','brk48'],['breakout+RSI70','mom'],['EMA20 pullback','pb']])for(const al of ['','h1','3']){const S=gen(kind,al);
  for(const [k,tp] of [[1,[1.5]],[1.5,[1.5]],[1.5,[2]]])show(`${kn} ${al==='3'?'3/3':al||'—'} SL${k} TP${tp}`,run(S,k,tp,{one:true}))}
}
