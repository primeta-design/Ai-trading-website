// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// Hozirgi (v50) setaplar geometriyasi: SL/TP necha pips, savdo necha soat ushlanadi
const fs=require('fs');
const q=(a,p)=>{a=a.filter(Number.isFinite).sort((x,y)=>x-y);return a.length?a[Math.min(a.length-1,Math.floor(p*a.length))]:null};
const S=(n,a,d=0)=>console.log(('  '+n).padEnd(26),'n='+a.filter(Number.isFinite).length,'p10',(q(a,.1)||0).toFixed(d),'med',(q(a,.5)||0).toFixed(d),'p90',(q(a,.9)||0).toFixed(d),'max',(q(a,1)||0).toFixed(d));
const pip=.1;
const day=JSON.parse(fs.readFileSync((process.env.DATA||'/home/claude')+'/test/gold6/recs6.json'));
console.log('day kalitlar',Object.keys(day[0]).join(','));
for(const [nm,f] of [['DAY 2020-23',r=>r.t<Date.UTC(2024,0,1)],['DAY 2026',r=>r.t>=Date.UTC(2026,0,1)],['DAY 2026 iyul-dek',r=>r.t>=Date.UTC(2026,6,1)]]){
 const D=day.filter(r=>f(r)&&r.opened&&r.e&&r.sl0);console.log(nm);
 S('SL pips',D.map(r=>Math.abs(r.e-r.sl0)/pip));S('TP1 pips',D.map(r=>Math.abs(r.t1-r.e)/pip));S('TP2 pips',D.map(r=>r.t2!=null?Math.abs(r.t2-r.e)/pip:NaN));
 S('ushlash, soat',D.filter(r=>r.st==='closed'&&r.xt).map(r=>(r.xt-r.opened)/36e5),1);
 const c=D.filter(r=>r.st==='closed'&&r.xt);console.log('   4 soatdan uzoq ushlangan:',(100*c.filter(r=>(r.xt-r.opened)/36e5>4).length/c.length).toFixed(0)+'%','1 kundan uzoq:',(100*c.filter(r=>(r.xt-r.opened)/36e5>24).length/c.length).toFixed(0)+'%');
}
let sc=[];for(const n of ['jul','sep','oct'])sc=sc.concat(JSON.parse(fs.readFileSync((process.env.DATA||'/home/claude')+'/research46/re/'+n+'_025.json')).filter(x=>x.kind==='base'));
console.log('skalp kalitlar',Object.keys(sc[0]).join(','));
const O=sc.filter(r=>r.opened);console.log('SKALP iyul-dek 2026');
S('SL pips',O.map(r=>Math.abs(r.e-r.sl0)/pip));S('TP1 pips',O.map(r=>Math.abs(r.t1-r.e)/pip));S('TP2 pips',O.map(r=>Math.abs(r.t2-r.e)/pip));S('TP3 pips',O.map(r=>Math.abs(r.t3-r.e)/pip));
S('ushlash, daqiqa',O.filter(r=>r.st==='closed'&&r.xt).map(r=>(r.xt-r.opened)/6e4));
