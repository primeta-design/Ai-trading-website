// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// Oltin hozir qancha yuradi: ATR (M1/M5/M15/H1) va 15/30/60/120/240 daqiqalik harakat (pips), oxirgi 60 kun
const fs=require('fs');const m=JSON.parse(fs.readFileSync((process.env.DATA||'/home/claude')+'/research/m1_xau.json')).map(x=>({t:x[0]-39600,o:x[1],h:x[2],l:x[3],c:x[4]}));
const ctx={};const nyo=300*60;const wd=t=>new Date((t-nyo)*1000).getUTCDay(),mn=t=>Math.floor(((t-nyo)%86400)/60);
const op=m.filter(b=>{const w=wd(b.t),k=mn(b.t);if(w===6)return false;if(w===5)return k<1015;if(w===0)return k>=1080;return !(k>=1015&&k<1080)});
console.log('ochiq M1',op.length,'oxirgi narx',op[op.length-1].c,new Date(op[op.length-1].t*1000).toISOString());
const agg=(b,s)=>{const o=[];for(const x of b){const t=Math.floor(x.t/s)*s,L=o[o.length-1];if(L&&L.t===t){L.h=Math.max(L.h,x.h);L.l=Math.min(L.l,x.l);L.c=x.c}else o.push({t,o:x.o,h:x.h,l:x.l,c:x.c})}return o};
const q=(a,p)=>{a=a.slice().sort((x,y)=>x-y);return a[Math.floor(p*(a.length-1))]};
for(const [n,s] of [['M1',60],['M5',300],['M15',900],['H1',3600],['H4',14400]]){const B=agg(op,s);const r=B.map((b,i)=>i?Math.max(b.h-b.l,Math.abs(b.h-B[i-1].c),Math.abs(b.l-B[i-1].c)):b.h-b.l).map(x=>x*10);const last=r.slice(-Math.round(14*86400/s*.68));console.log(n,'TR pips: med',q(r,.5).toFixed(0),'oʻrt',(r.reduce((a,b)=>a+b,0)/r.length).toFixed(0),'| oxirgi 2 hafta med',q(last,.5).toFixed(0),'oʻrt',(last.reduce((a,b)=>a+b,0)/last.length).toFixed(0))}
for(const N of [15,30,60,120,180,240]){const up=[],mx=[];for(let i=0;i+N<op.length;i+=7){if(op[i+N].t-op[i].t>N*60+600)continue;let h=-1e9,l=1e9;for(let k=i+1;k<=i+N;k++){if(op[k].h>h)h=op[k].h;if(op[k].l<l)l=op[k].l}const c=op[i].c;up.push((h-c)*10);mx.push(Math.max(h-c,c-l)*10)}
 console.log(N+' daq: bir tomonga maks. yurish (pips) p25',q(up,.25).toFixed(0),'med',q(up,.5).toFixed(0),'p75',q(up,.75).toFixed(0),'p90',q(up,.9).toFixed(0),'| katta tomoni med',q(mx,.5).toFixed(0))}
