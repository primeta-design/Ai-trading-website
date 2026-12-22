'use strict';
// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// Umumiy maʼlumot: M1 segmentlar (UTC, tozalangan), M5 (UTC), M15/H1/H4/D1 (UTC)
const fs=require('fs');const {rd,LAB,SC}=require('./tfb.js');
const F=new Intl.DateTimeFormat('en-US',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const offAt=ms=>{const p=F.formatToParts(new Date(ms)),g=k=>+p.find(x=>x.type===k).value;return(Date.UTC(g('year'),g('month')-1,g('day'),g('hour'),g('minute'))-Math.floor(ms/6e4)*6e4)/1000};
const cache=new Map();const syd=lab=>{const h=Math.floor(lab/3600);let v=cache.get(h);if(v==null){v=offAt((lab-36000)*1000);if(offAt((lab-v)*1000)!==v)v=offAt((lab-39600)*1000);cache.set(h,v)}return lab-v};
// eski fayllar yorligʻi "UTC epoch" sifatida saqlangan (yorliq = Sidney vaqti)
const G6=(process.env.DATA||'/home/claude')+'/test/gold6/';
function m1segs(){
 const A=[];const add=(f,sy)=>{for(const b of rd(f))A.push(sy?{...b,t:syd(b.t)}:b)};
 add(G6+'m1_new.json',false);add((process.env.DATA||'/home/claude')+'/research/m1_xau_jul.json',true);add((process.env.DATA||'/home/claude')+'/research/m1_xau_sep.json',false);add((process.env.DATA||'/home/claude')+'/research/m1_xau.json',true);
 const M=new Map();for(const b of A)M.set(b.t,b);let B=[...M.values()].sort((x,y)=>x.t-y.t);
 B=LAB.clean(B,60,'XAUUSD',false);
 const S=[];let s=0;for(let i=1;i<=B.length;i++)if(i===B.length||B[i].t-B[i-1].t>86400*3.5){S.push(B.slice(s,i));s=i}
 return S.filter(x=>x.length>1500);
}
const m5=()=>LAB.clean(rd((process.env.DATA||'/home/claude')+'/research51/m5.json'),300,'XAUUSD',false);
const obj=f=>{const j=JSON.parse(fs.readFileSync(f));return Array.isArray(j[0])?j.map(x=>({t:x[0],o:x[1],h:x[2],l:x[3],c:x[4]})):j.map(x=>({t:x.t,o:x.o,h:x.h,l:x.l,c:x.c}))};
const M15=()=>LAB.clean(obj(G6+'M15.json'),900,'XAUUSD',false);
const H1=()=>LAB.clean(obj(G6+'H1.json'),3600,'XAUUSD',false);
const H4=()=>LAB.clean(obj(G6+'H4.json'),14400,'XAUUSD',false);
/* D1/H4/H1 EMA20/50 hamfikrligi (topdown.js bilan bir xil): har TF uchun yopilgan sham vaqti → +1/−1 */
function tdMaker(m15){
 const day=t=>{const o=LAB.nyAt(new Date(t*1000));return o};
 const h1=SC.agg(m15,60),h4=SC.agg(m15,240),d1=SC.agg(m15,1440);
 const mk=(B,sec)=>{let a=null,b=null;const T=[],S=[];B.forEach((x,i)=>{a=a==null?x.c:x.c*2/21+a*19/21;b=b==null?x.c:x.c*2/51+b*49/51;T.push(x.t+sec);S.push(i>=60?(a>b?1:-1):0)});return t=>{let lo=0,hi=T.length;while(lo<hi){const m=(lo+hi)>>1;if(T[m]<=t)lo=m+1;else hi=m}return lo?S[lo-1]:0}};
 const g1=mk(h1,3600),g4=mk(h4,14400),gd=mk(d1,86400);return t=>[gd(t),g4(t),g1(t)];
}
module.exports={m1segs,m5,M15,H1,H4,tdMaker,syd};
if(require.main===module){const S=m1segs();const m15=new Map(M15().map(b=>[b.t,b]));for(const s of S){const a=SC.agg(s,15);let n=0,d=0;for(const x of a){const y=m15.get(x.t);if(y){n++;d+=Math.abs(x.c-y.c)}}console.log(new Date(s[0].t*1000).toISOString().slice(0,16),new Date(s[s.length-1].t*1000).toISOString().slice(0,16),s.length,'M15 mos',n,'farq',(d/Math.max(1,n)).toFixed(3))}}
