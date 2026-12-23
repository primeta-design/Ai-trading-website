// Yoʻnalish belgilarini sayt kodi bilan chiqarish (har M15 sham yopilganda)
const {FC,TREND,SC,bars}=require('./fc.js'),fs=require('fs');const B=bars('m15'),n=B.length,W=20000;
const mon=t=>{const d=new Date(t*1e3);return d.getUTCFullYear()*12+d.getUTCMonth()};
// EMA20/50 holatlari: yopilgan H1/H4/D1 (UTC), har katta sham yopilganda
const mk=(min,sec)=>{const A=SC.agg(B,min);let a=0,b=0;const T=[],S=[];A.forEach((x,i)=>{a=i?x.c*2/21+a*19/21:x.c;b=i?x.c*2/51+b*49/51:x.c;T.push(x.t+sec);S.push(i>=60?(a>b?1:-1):0)});return{T,S,i:0,at(t){while(this.i<T.length&&T[this.i]<=t)this.i++;return this.i?S[this.i-1]:0}}};
const g={h1:mk(60,3600),h4:mk(240,14400),d1:mk(1440,86400)};
const out=[];let m=null,mm=-1,s=null;
for(let i=W/2|0;i<n;i++){const q=mon(B[i].t);if(q!==mm){mm=q;m=FC.fit(B.slice(Math.max(0,i-W),i),'XAUUSD');s={e:m.e.slice(),t:m.t1,c:m.c1}}
 s=FC.state(Object.assign({},m,{e:s.e,t1:s.t,c1:s.c}),[B[i]]);const now=B[i].t+900,td={h1:g.h1.at(now),h4:g.h4.at(now),d1:g.d1.at(now)};const x=FC.dirX(B.slice(i-470,i+1),m,s,td);out.push(i,...x)}
fs.writeFileSync('out/dirx.bin',Buffer.from(new Float64Array(out).buffer));console.log('qator',out.length/8);
