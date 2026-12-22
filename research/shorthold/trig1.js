// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// Skalp: M1 triggerlar (EMA20 pullback / breakout+RSI70) + katta TF hamfikr; SL k×ATR(M5), TP a×R, 60 daqiqa. Spred $0.25
const D=require('./data.js');const {SC,LAB}=require('./tfb.js');const {sim,mean,q}=require('./sim.js');
const S=D.m1segs(),M15=D.M15(),tdH=D.tdMaker(M15);const spr=.25,pip=.1;
// M5/M15/H1 EMA20/50 yoʻnalishi: M15.json dan M15, H1; M5 — segmentning oʻzidan
const mk=(B,sec)=>{let a=null,b=null;const T=[],Z=[];B.forEach((x,i)=>{a=a==null?x.c:x.c*2/21+a*19/21;b=b==null?x.c:x.c*2/51+b*49/51;T.push(x.t+sec);Z.push(i>=60?(a>b?1:-1):0)});return t=>{let lo=0,hi=T.length;while(lo<hi){const m=(lo+hi)>>1;if(T[m]<=t)lo=m+1;else hi=m}return lo?Z[lo-1]:0}};
const g15=mk(M15,900);
const cl=X=>{const m={};X.forEach(x=>{const d=Math.floor((x.t-18000)/86400);(m[d]=m[d]||[]).push(x.R)});const N=X.length,mu=mean(X.map(x=>x.R));let v=0;for(const d in m){const s=m[d].reduce((a,b)=>a+b-mu,0);v+=s*s}return{m:mu,t:N>1?mu/(Math.sqrt(v)/N):0}};
const PRE=S.map(L=>{const n=L.length,ema=p=>{const k=2/(p+1),o=new Float64Array(n);let v=L[0].c;for(let i=0;i<n;i++){v=L[i].c*k+v*(1-k);o[i]=v}return o};const rsi=new Float64Array(n).fill(50);let g=0,l=0;for(let i=1;i<n;i++){const d=L[i].c-L[i-1].c;g+=(Math.max(d,0)-g)/14;l+=(Math.max(-d,0)-l)/14;rsi[i]=l>0?100-100/(1+g/l):100}
 const M5=SC.agg(L,5),a5=new Map();for(let i=14;i<M5.length;i++){let s=0;for(let k=i-13;k<=i;k++)s+=Math.max(M5[k].h-M5[k].l,Math.abs(M5[k].h-M5[k-1].c),Math.abs(M5[k].l-M5[k-1].c));a5.set(M5[i].t+300,s/14)}
 return{L,e9:ema(9),e20:ema(20),e50:ema(50),rsi,a5,g5:mk(M5,300)}});
function gen(kind,al){const O=[];PRE.forEach((P,si)=>{const L=P.L,n=L.length;let lu=-99,ld=-99;for(let i=300;i<n-10;i++){if(L[i].t-L[i-12].t>1200)continue;const x=L[i],p=L[i-1];let d=0;
  if(kind==='pb'){if(P.e9[i]>P.e20[i]&&P.e20[i]>P.e50[i]&&p.l<=P.e20[i-1]&&x.c>P.e9[i]&&x.c>x.o)d=1;else if(P.e9[i]<P.e20[i]&&P.e20[i]<P.e50[i]&&p.h>=P.e20[i-1]&&x.c<P.e9[i]&&x.c<x.o)d=-1}
  else{let h=-1e9,l=1e9;for(let j=i-20;j<i;j++){if(L[j].h>h)h=L[j].h;if(L[j].l<l)l=L[j].l}if(x.c>h&&P.rsi[i]>=70)d=1;else if(x.c<l&&P.rsi[i]<=30)d=-1}
  if(!d||(d>0?i-lu<10:i-ld<10))continue;const t=x.t+60,a=P.a5.get(Math.floor(t/300)*300);if(!a)continue;
  if(al!=='—'){const H=tdH(t),m15=g15(t),m5=P.g5(t);const ok={'M5+M15+H1':m5===d&&m15===d&&H[2]===d,'M15+H1+H4':m15===d&&H[2]===d&&H[1]===d,'D1+H4+H1':H[0]===d&&H[1]===d&&H[2]===d,'5 TF':m5===d&&m15===d&&H[0]===d&&H[1]===d&&H[2]===d}[al];if(!ok)continue}
  if(d>0)lu=i;else ld=i;O.push({si,i:i+1,dir:d,e:x.c,t,a})}});return O}
const run=(G,k,tp,cap,o={})=>{const O=[];let busy=0;for(const s of G){if(s.t<busy)continue;const dd=Math.max(k*s.a,1.5),L=PRE[s.si].L;const r=sim({dir:s.dir,e:s.e,sl:s.e-s.dir*dd,tp:tp.map(a=>s.e+s.dir*Math.min(a*dd,20)),fr:o.fr||[1]},L,s.i,{cap,tf:60,maxGap:3600,be:o.be});busy=s.t+r.m*60+60;O.push({t:s.t,R:r.R-spr/dd,g:r.R,hit:r.hit,why:r.why,m:r.m,dd,dir:s.dir})}return O};
const A=Date.UTC(2026,6,1)/1000,B=Date.UTC(2026,9,1)/1000;
module.exports={gen,run,cl,PRE};
if(require.main===module)for(const [kn,kind] of [['M1 EMA20 pullback','pb'],['M1 breakout+RSI70','mom']])for(const al of ['—','M5+M15+H1','M15+H1+H4','D1+H4+H1','5 TF']){const G=gen(kind,al);for(const [k,tp] of [[1,[1.5]],[1.5,[1.5]]]){const O=run(G,k,tp,60),s=cl(O),z=(a,b)=>{const x=O.filter(o=>o.t>=a&&o.t<b);return mean(x.map(o=>o.R)).toFixed(3)+'('+x.length+')'};
 console.log(`${kn} ${al} SL${k}×ATR5 TP${tp}`.padEnd(48),'n',String(O.length).padEnd(5),'SL',q(O.map(o=>o.dd/pip),.5).toFixed(0),'TP%',(100*O.filter(o=>o.hit).length/O.length).toFixed(1),'daq',mean(O.map(o=>o.m)).toFixed(0),'R',s.m.toFixed(3),'t',s.t.toFixed(2),'spredsiz',mean(O.map(o=>o.g)).toFixed(3),'|',z(0,A),z(A,B),z(B,9e9))}}
