// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// Twelve Data M5 sahifalarini (Sidney vaqti) UTC ga oʻtkazib birlashtirish + M15 bilan tekshirish
const fs=require('fs'),path=require('path');
const DIR=process.argv[2];const files=fs.readdirSync(DIR).filter(f=>f.endsWith('.txt')).map(f=>path.join(DIR,f));
const F=new Intl.DateTimeFormat('en-US',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const offAt=ms=>{const p=F.formatToParts(new Date(ms)),g=k=>+p.find(x=>x.type===k).value;return(Date.UTC(g('year'),g('month')-1,g('day'),g('hour'),g('minute'))-Math.floor(ms/6e4)*6e4)/1000};
const cache=new Map();const off=lab=>{const h=Math.floor(lab/3600);let v=cache.get(h);if(v==null){v=offAt((lab-36000)*1000);if(offAt((lab-v)*1000)!==v)v=offAt((lab-39600)*1000);cache.set(h,v)}return v};
const M=new Map();let used=0;
for(const f of files){const s=fs.readFileSync(f,'utf8');if(!s.startsWith('datetime;open;high;low;close'))continue;const L=s.split('\n');if(L.length<3)continue;
 const a=Date.parse(L[1].split(';')[0].replace(' ','T')+'Z')/1000,b=Date.parse(L[2].split(';')[0].replace(' ','T')+'Z')/1000;let mn=1e9;for(let q=1;q<Math.min(12,L.length-1);q++){const u=Date.parse(L[q].split(';')[0].replace(' ','T')+'Z')/1000,v=Date.parse((L[q+1].split(';')[0]||'').replace(' ','T')+'Z')/1000;if(u-v>0)mn=Math.min(mn,u-v)}if(mn!==300)continue;used++;
 for(let i=1;i<L.length;i++){const p=L[i].split(';');if(p.length<5)continue;const lab=Date.parse(p[0].replace(' ','T')+'Z')/1000;if(!Number.isFinite(lab))continue;const t=lab-off(lab);M.set(t,[t,+p[1],+p[2],+p[3],+p[4]])}}
const B=[...M.values()].sort((x,y)=>x[0]-y[0]);
const m15=new Map(JSON.parse(fs.readFileSync((process.env.DATA||'/home/claude')+'/test/gold6/M15.json')).map(x=>[x[0]??x.t,x[4]??x.c]));
let n=0,d=0,mx=0;const by={};for(const x of B){if((x[0]+300)%900)continue;const c=m15.get(x[0]+300-900);if(c==null)continue;const e=Math.abs(x[4]-c);n++;d+=e;mx=Math.max(mx,e);const k=new Date(x[0]*1000).toISOString().slice(0,7);(by[k]=by[k]||[0,0]);by[k][0]++;by[k][1]+=e}
console.log('sahifa',used,'sham',B.length,new Date(B[0][0]*1000).toISOString().slice(0,16),'→',new Date(B[B.length-1][0]*1000).toISOString().slice(0,16),'| M15 bilan mos',n,'oʻrt farq',(d/n).toFixed(4),'max',mx.toFixed(2));
console.log(Object.entries(by).map(([k,v])=>k+':'+(v[1]/v[0]).toFixed(3)).join(' '));
let gaps=0;for(let i=1;i<B.length;i++)if(B[i][0]-B[i-1][0]>86400*3.2)gaps++,console.log('uzilish',new Date(B[i-1][0]*1000).toISOString().slice(0,16),'→',new Date(B[i][0]*1000).toISOString().slice(0,16));
fs.writeFileSync((process.env.DATA||'/home/claude')+'/research51/m5.json',JSON.stringify(B));
