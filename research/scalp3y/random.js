/* v70: tasodifiy kirish skalping rejasi bilan (SL 100, +20 → SL +7.5, nishon 300, 2 soat): oltin M1, robotning oʻz funksiyasi (lib/sc.js).
   Natija (2023-fevral … 2026-dekabr, 2 710 ta): 71.3% foydada, qulfga 76.3% yetgan, oʻrtacha −3.75 pips (yutuq +20.4, zarar −63.6).
   Ishga tushirish: M1=/yoʻl/m1.bin node random.js — fayl: Float64 [t(s), o, h, l, c, v] ketma-ket; shamlar repoga kiritilmagan */
const fs=require('fs'),vm=require('vm');global.window=global;const A=__dirname+'/../../assets/';for(const f of['lab.js','trend.js'])vm.runInThisContext(fs.readFileSync(A+f,'utf8'),{filename:f});
const SC=require('../../lib/sc.js');
const buf=fs.readFileSync(process.env.M1),B=new Float64Array(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length)),n=B.length/6;
console.log('M1',n,new Date(B[0]*1e3).toISOString(),new Date(B[(n-1)*6]*1e3).toISOString());
let sd=12345;const rnd=()=>{sd=(sd*1103515245+12345)&0x7fffffff;return sd/0x7fffffff};
let N=0,W=0,P=0,wp=0,lp=0,lk=0;const Y={};
for(let i=500;i<n-200;i+=Math.floor(60+rnd()*60)){
 const t=B[i*6];if(TREND.quiet(t)||LAB.dayOff(new Date(t*1e3),'XAUUSD'))continue;
 const s=rnd()<.5?1:-1,r=SC.open({s,L:0},B[i*6+4],(t+60)*1e3,{cap:TREND.capOf(t+60,120)});
 for(let j=i+1;j<n&&r.st==='open';j++){const k=j*6;SC.step(r,B[k+2],B[k+3],B[k+4],(B[k]+60)*1e3,B[k+1])}
 if(r.st!=='closed')continue;N++;P+=r.p;if(r.p>0){W++;wp+=r.p}else lp+=r.p;if(r.lkd)lk++;const y=new Date(t*1e3).getUTCFullYear();(Y[y]=Y[y]||[0,0,0]);Y[y][0]++;Y[y][1]+=r.p>0;Y[y][2]+=r.p;
}
console.log({N,win:(W/N*100).toFixed(1),lock:(lk/N*100).toFixed(1),avg:(P/N).toFixed(2),w:(wp/W).toFixed(1),l:(lp/(N-W)).toFixed(1)});for(const y in Y)console.log(y,Y[y][0],(Y[y][1]/Y[y][0]*100).toFixed(1),(Y[y][2]/Y[y][0]).toFixed(2));
