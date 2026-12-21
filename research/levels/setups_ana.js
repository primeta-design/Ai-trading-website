// Yaqin daraja (Fib / yaxlit narx / kecha-hafta / swing / konfluens) kirishda natijani oldindan aytadimi? TP1 foizi va oʻrtacha R, 3 davr boʻyicha.
const fs=require('fs');
const OD=(process.env.OUT||(process.env.DATA||'.')+'/out')+'/';
const rows=[...JSON.parse(fs.readFileSync(OD+'rec_levels_0.json')),...JSON.parse(fs.readFileSync(OD+'rec_levels_1.json'))].sort((a,b)=>a.t-b.t);
const tp=r=>r.res==='tp1'||r.res==='tp2'?1:0;
const wil=(k,n)=>{if(!n)return[0,0];const z=1.96,p=k/n,d=1+z*z/n,c=p+z*z/(2*n),a=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return[(c-a)/d,(c+a)/d]};
const st=(a)=>{const n=a.length;if(!n)return{n:0};const k=a.reduce((s,r)=>s+tp(r),0),R=a.reduce((s,r)=>s+(r.R||0),0),m=R/n,v=a.reduce((s,r)=>s+(r.R-m)**2,0)/Math.max(1,n-1);return{n,p:k/n,ci:wil(k,n),R:m,se:Math.sqrt(v/n)}};
const f=(x)=>x.n?`n=${String(x.n).padStart(4)} TP1 ${(100*x.p).toFixed(1).padStart(5)}% [${(100*x.ci[0]).toFixed(0)}-${(100*x.ci[1]).toFixed(0)}] R ${x.R>=0?'+':''}${x.R.toFixed(3)}±${x.se.toFixed(3)}`:'n=0';
console.log('hammasi',f(st(rows)));
const T1=Date.UTC(2024,0,1)/1e0,T2=Date.UTC(2026,4,18);
const per=r=>r.t<T1?'train':r.t<T2?'val':'final';
const test=(name,pred)=>{const a=rows.filter(pred),b=rows.filter(r=>!pred(r));const sa=st(a),sb=st(b);
 const d=sa.p-sb.p,se=Math.sqrt(sa.p*(1-sa.p)/sa.n+sb.p*(1-sb.p)/sb.n),dR=sa.R-sb.R,seR=Math.hypot(sa.se,sb.se);
 const pp=['train','val','final'].map(q=>{const x=st(a.filter(r=>per(r)===q)),y=st(b.filter(r=>per(r)===q));return x.n&&y.n?`${q}:${(100*(x.p-y.p)).toFixed(0)}pp/${(x.R-y.R).toFixed(2)}R(n${x.n}/${y.n})`:q+':-'}).join(' ');
 console.log(name.padEnd(26),'\n   BOR ',f(sa),'\n   YOʻQ',f(sb),`\n   farq TP1 ${(100*d).toFixed(1)}pp (z=${(d/se).toFixed(1)}), R ${dR>=0?'+':''}${dR.toFixed(3)} (z=${(dR/seR).toFixed(1)}) | ${pp}`)};
test('yaqin daraja (≥1)',r=>r.nNear>=1);
test('yaqin daraja ≥2',r=>r.nNear>=2);
test('yaqin daraja ≥3',r=>r.nNear>=3);
test('qoʻllab tomonda ≥1',r=>r.nSup>=1);
test('qoʻllab tomonda ≥2',r=>r.nSup>=2);
test('Fib 0.5–0.705 yaqin',r=>r.gold===1);
test('Fib 0.618 yaqin',r=>r.f618===1);
test('Fib (har qanday) yaqin',r=>r.fib===1);
test('Swing yaqin',r=>r.swg===1);
test('Yaxlit narx yaqin',r=>r.rnd===1);
test('Kecha/hafta/sessiya yaqin',r=>r.ref===1);
test('toʻsiq oldinda (≤0.5ATR) bor',r=>r.nMid>=1);
test('TP1 yoʻlida ≥3 daraja',r=>r.nObs>=3);
test('TP1 yoʻlida ≥6 daraja',r=>r.nObs>=6);
test('kirish-stop orasida ≥2 daraja',r=>r.nBet>=2);
test('tegilmagan yaqin ≥1',r=>r.nNearU>=1);
test('ball ≥90',r=>r.sc>=90);
test('ball ≥75',r=>r.sc>=75);
// yaqin darajalar soni boʻyicha taqsimot
for(const k of[0,1,2,3,4,5]){const a=rows.filter(r=>k<5?r.nNear===k:r.nNear>=k);console.log('nNear',k<5?k:'5+',f(st(a)))}
for(const k of[0,1,2,3,4]){const a=rows.filter(r=>k<4?r.nSup===k:r.nSup>=k);console.log('nSup ',k<4?k:'4+',f(st(a)))}
