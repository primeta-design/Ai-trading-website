// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// M5 triggerlar: 15/30/60/120/240 daqiqalik yoʻnalishli harakat (ATR15 birligida), 3 davr; kun-klaster t
const D=require('./data.js');const {SC,LAB}=require('./tfb.js');const {mean}=require('./sim.js');
const m1=D.m1segs(),last=m1[m1.length-1],a=D.m5(),b=SC.agg(last,5),cut=b[0].t+300;const L=a.filter(x=>x.t<cut).concat(b.filter(x=>x.t>=cut));const n=L.length;
const td=D.tdMaker(D.M15());
const ema=(p)=>{const k=2/(p+1),o=new Float64Array(n);let v=L[0].c;for(let i=0;i<n;i++){v=L[i].c*k+v*(1-k);o[i]=v}return o};
const atr=p=>{const o=new Float64Array(n);let v=0;for(let i=0;i<n;i++){const x=L[i],tr=i?Math.max(x.h-x.l,Math.abs(x.h-L[i-1].c),Math.abs(x.l-L[i-1].c)):x.h-x.l;v=i?v+(Math.min(tr,8*(v||tr))-v)/p:tr;o[i]=v}return o};
const e9=ema(9),e20=ema(20),e50=ema(50),e200=ema(200),A=atr(42),A5=atr(14);
const rsi=(()=>{const o=new Float64Array(n).fill(50);let g=0,l=0;for(let i=1;i<n;i++){const d=L[i].c-L[i-1].c;g+=(Math.max(d,0)-g)/14;l+=(Math.max(-d,0)-l)/14;o[i]=l>0?100-100/(1+g/l):100}return o})();
const hh=(i,k)=>{let h=-1e9,l=1e9;for(let j=i-k;j<i;j++){if(L[j].h>h)h=L[j].h;if(L[j].l<l)l=L[j].l}return[h,l]};
const ny=new Int16Array(n),T=[];const memo=new Map();for(let i=0;i<n;i++){const hr=Math.floor(L[i].t/3600);let v=memo.get(hr);if(v==null){v=LAB.nyAt(new Date(hr*3600e3)).t;memo.set(hr,v)}ny[i]=v+(L[i].t%3600)/60;}
const okI=i=>i>300&&i<n-50&&L[i].t-L[i-12].t<=3900;
const sig={};const add=(k,i,d)=>{(sig[k]=sig[k]||[]).push([i,d])};const lastAt={};const cool=(k,i,m)=>{if(lastAt[k]!=null&&i-lastAt[k]<m)return false;lastAt[k]=i;return true};
let dayK=null,asH=0,asL=0,orH=0,orL=0,brk={};
for(let i=300;i<n-50;i++){if(!okI(i))continue;const x=L[i],p=L[i-1],t=x.t+300,A15=A[i]*1.73,m=(ny[i]+5)%1440;const R=td(t),s3=R[0]+R[1]+R[2],h1=R[2];
 const[h20,l20]=hh(i,20);
 if(x.c>h20&&cool('brkU',i,6)){add('20 sham breakout',i,1);if(h1>0)add('breakout + H1 trend',i,1);if(s3===3)add('breakout + D1/H4/H1',i,1);if(h1>0&&rsi[i]>=70)add('breakout+H1+RSI70',i,1);if(h1<0)add('breakout H1 ga qarshi',i,1)}
 if(x.c<l20&&cool('brkD',i,6)){add('20 sham breakout',i,-1);if(h1<0)add('breakout + H1 trend',i,-1);if(s3===-3)add('breakout + D1/H4/H1',i,-1);if(h1<0&&rsi[i]<=30)add('breakout+H1+RSI70',i,-1);if(h1>0)add('breakout H1 ga qarshi',i,-1)}
 if(rsi[i]>=80&&cool('r80',i,6))add('RSI≥80/≤20 davom',i,1);if(rsi[i]<=20&&cool('r20',i,6))add('RSI≥80/≤20 davom',i,-1);
 const rg=x.h-x.l;if(rg>2.5*A5[i-1]){const cp=(x.c-x.l)/rg;if(cp>.75&&cool('bigU',i,3)){add('katta sham davom',i,1);if(h1>0)add('katta sham + H1',i,1)}if(cp<.25&&cool('bigD',i,3)){add('katta sham davom',i,-1);if(h1<0)add('katta sham + H1',i,-1)}}
 if(h1>0&&e9[i]>e20[i]&&e20[i]>e50[i]&&p.l<=e20[i-1]&&x.c>e9[i]&&x.c>x.o&&cool('pbU',i,6)){add('EMA20 pullback + H1',i,1);if(s3===3)add('EMA20 pullback + 3/3',i,1)}
 if(h1<0&&e9[i]<e20[i]&&e20[i]<e50[i]&&p.h>=e20[i-1]&&x.c<e9[i]&&x.c<x.o&&cool('pbD',i,6)){add('EMA20 pullback + H1',i,-1);if(s3===-3)add('EMA20 pullback + 3/3',i,-1)}
 const dv=(x.c-e50[i])/A15;if(dv<-2&&cool('dvU',i,12))add('EMA50 dan 2 ATR uzoq — qaytish',i,1);if(dv>2&&cool('dvD',i,12))add('EMA50 dan 2 ATR uzoq — qaytish',i,-1);
 // likvidlik supurilishi: 40 sham pastligi olinib, sham ichkarida yopildi
 const[h40,l40]=hh(i,40);if(x.l<l40&&x.c>l40&&x.c>x.o&&cool('swU',i,6)){add('sweep qaytish',i,1);if(h1>0)add('sweep qaytish + H1',i,1)}if(x.h>h40&&x.c<h40&&x.c<x.o&&cool('swD',i,6)){add('sweep qaytish',i,-1);if(h1<0)add('sweep qaytish + H1',i,-1)}
 // vaqt: London/NY ochilishi 30 daqiqasi yoʻnalishi
 if(m===210){let o=L[i-5].o;const d=Math.sign(x.c-o);if(d)add('London 03:00–03:30 davom',i,d)}
 if(m===600){const o=L[i-5].o,d=Math.sign(x.c-o);if(d)add('NY 09:30–10:00 davom',i,d)}
 if(m===540){const o=L[i-5].o,d=Math.sign(x.c-o);if(d)add('NY 08:30–09:00 davom',i,d)}
 if(i%7===0)add('tasodifiy BUY',i,1);
}
const H=[3,6,12,24,48],per=[['24-11..25-12',0,Date.UTC(2026,0,1)/1000],['26 yan-iyun',Date.UTC(2026,0,1)/1000,Date.UTC(2026,6,1)/1000],['26 iyul-dek',Date.UTC(2026,6,1)/1000,9e9]];
const cl=X=>{const m={};for(const x of X){const d=Math.floor((x[0]-18000)/86400);(m[d]=m[d]||[]).push(x[1])}const N=X.length,mu=mean(X.map(x=>x[1]));let v=0;for(const d in m){const s=m[d].reduce((a,b)=>a+b-mu,0);v+=s*s}return[mu,mu/(Math.sqrt(v)/N)]};
console.log('M5',n,'| natija: oʻrtacha yoʻnalishli harakat / ATR15 (t). Spred ≈0.036');
for(const k in sig){const S=sig[k];const row=H.map(h=>{const X=S.filter(([i])=>L[i+h].t-L[i].t<=h*300+3600).map(([i,d])=>[L[i].t,(L[i+h].c-L[i].c)*d/(A[i]*1.73)]);const[c,t]=cl(X);return{X,c,t}});
 const best=row[2];console.log(k.padEnd(34),String(S.length).padStart(6),'|',row.map((r,j)=>(H[j]*5)+'m '+(r.c>=0?'+':'')+r.c.toFixed(3)+'('+r.t.toFixed(1)+')').join(' '),'| 60m:',per.map(([p,x,y])=>{const z=best.X.filter(q=>q[0]>=x&&q[0]<y);return z.length?mean(z.map(q=>q[1])).toFixed(3):'—'}).join(' / '))}
