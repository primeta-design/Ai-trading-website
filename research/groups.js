const fs=require('fs'),path=require('path'),DATA=process.env.DATA||path.join(__dirname,'data');
// Dalil guruhlari (lab.js PRIOR): walk.js natijasidan: node research/groups.js. scalp va weak guruhlari v35/v34 tadqiqotidan (bu yerda qayta hisoblanmaydi).
const rand1=r=>{const R0=Math.abs(r.e-r.sl0),a=r.t1!=null&&R0>0?Math.abs(r.t1-r.e)/R0:0;if(!(a>0))return null;const b=r.be!=null?+r.be:(r.mode==='scalp'?1.5:1);return b>0&&b<a?b/((1+b)*a):1/(1+a)};
const accWin=r=>!!((r.fl&&r.fl.tp1)||r.res==='tp2');
const cls={XAUUSD:'gold',BTCUSD:'crypto',ETHUSD:'crypto',EURUSD:'fx'};
const G={};
for(const sym of Object.keys(cls)){
  for(const r of JSON.parse(fs.readFileSync(path.join(DATA,'walk_'+sym+'.json')))){
    if(r.st!=='closed'||r.R==null||!r.opened||r.cs==null||r.res==='nodata')continue;
    const b=rand1(r);if(b==null)continue;
    const k='swing:'+cls[sym]+':'+(r.opened===r.created?'mkt':'lim');
    const x=G[k]=G[k]||{n:0,h:0,s:0,R:0,Q:0,B:0,Rw:0,Rl:0};
    const w=accWin(r);x.n++;x.h+=w?1:0;x.s+=r.res==='sl'&&!w?1:0;x.R+=r.R;x.Q+=r.R*r.R;x.B+=b;if(w)x.Rw+=r.R;else x.Rl+=r.R;
  }
}
// eski guruhlar: (R,Q,h,s) dan gʻalaba/zarar oʻrtachasini yechamiz
const solve=(n,h,s,R,Q)=>{let lo=.5,hi=2;for(let i=0;i<60;i++){const L=(lo+hi)/2,W=(R+s*L)/h,q=h*W*W+s*L*L;if(q>Q)hi=L;else lo=L}const L=(lo+hi)/2,W=(R+s*L)/h;return{W,L,Rw:h*W,Rl:R-h*W}};
const sc=solve(128,63,64,16.58,202.87),wk=solve(175,69,106,-15.93,288.61);
console.log('scalp W,L',sc.W.toFixed(3),sc.L.toFixed(3),'→ Rw',sc.Rw.toFixed(2),'Rl',sc.Rl.toFixed(2),'| weak W,L',wk.W.toFixed(3),wk.L.toFixed(3),'→ Rw',wk.Rw.toFixed(2),'Rl',wk.Rl.toFixed(2));
const out={scalp:{n:128,h:63,s:64,R:16.58,Q:202.87,B:57.66,Rw:+sc.Rw.toFixed(2),Rl:+sc.Rl.toFixed(2)},weak:{n:175,h:69,s:106,R:-15.93,Q:288.61,B:74.58,Rw:+wk.Rw.toFixed(2),Rl:+wk.Rl.toFixed(2)}};
for(const k of Object.keys(G).sort()){const x=G[k];out[k]={n:x.n,h:x.h,s:x.s,R:+x.R.toFixed(2),Q:+x.Q.toFixed(2),B:+x.B.toFixed(2),Rw:+x.Rw.toFixed(2),Rl:+x.Rl.toFixed(2)}}
for(const k in out){const x=out[k],W=x.Rw/x.h,L=-x.Rl/(x.n-x.h),be=L/(W+L);console.log(k.padEnd(18),`n=${x.n} TP1 ${(x.h/x.n*100).toFixed(1)}% | gʻalaba +${W.toFixed(2)}R zarar −${L.toFixed(2)}R → zararsizlik ${(be*100).toFixed(1)}% | avg ${(x.R/x.n>=0?'+':'')+(x.R/x.n).toFixed(3)}R`)}
console.log('\n'+Object.keys(out).map(k=>` '${k}':${JSON.stringify(out[k]).replace(/"/g,'')}`).join(',\n'));
fs.writeFileSync(path.join(__dirname,'groups.json'),JSON.stringify(out,null,1)+'\n');
