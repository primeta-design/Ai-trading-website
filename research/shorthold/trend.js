// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// "Trend day" dvigateli: 3/3 hamfikr + (pullback | breakout+RSI70). Barqarorlik: SL/TP/vaqt setkasi, placebo (3/3 tomonga tasodifiy vaqtda), yarim yillar, sessiya
const T=require('./trig.js');const {mean,q}=require('./sim.js');const {LAB}=require('./tfb.js');const L=T.L;
const pb=T.gen('pb','3').map(s=>Object.assign(s,{k:'pb'})),mo=T.gen('mom','3').map(s=>Object.assign(s,{k:'mom'}));
const ALL=pb.concat(mo).sort((a,b)=>a.i-b.i);
const adj=(O,k)=>O.map(o=>({...o,R:o.R+.3/o.dd-.035*(o.dd/ (o.dd))/k}));
const S=(nm,O,k)=>{const X=O.map(o=>({t:o.t,R:o.R+.3/o.dd-.035/k})),s=T.cl(X),r=T.cl(O);console.log(nm.padEnd(30),'n',String(O.length).padEnd(5),'SL',q(O.map(o=>o.dd/.1),.5).toFixed(0),'TP1%',(100*O.filter(o=>o.hit).length/O.length).toFixed(1),'vaqt%',(100*O.filter(o=>o.why==='time'||o.why==='gap').length/O.length).toFixed(0),'daq',mean(O.map(o=>o.m)).toFixed(0),'| R nisbiy',s.m.toFixed(3),'t',s.t.toFixed(2),'| R $.30',r.m.toFixed(3),'t',r.t.toFixed(2))};
module.exports={ALL,pb,mo,S,T};
if(require.main===module){
 console.log('birlashgan signal',ALL.length);
 S('birlashgan 1.5/2R/4s',T.run(ALL,1.5,[2],{one:true}),1.5);
 console.log('-- SL × TP (4 soat)');for(const k of [.75,1,1.25,1.5,2,2.5])console.log('SL',k,[1,1.5,2,2.5,3].map(a=>{const O=T.run(ALL,k,[a],{one:true}).map(o=>({t:o.t,R:o.R+.3/o.dd-.035/k}));const s=T.cl(O);return a+'R '+s.m.toFixed(3)+'('+s.t.toFixed(1)+')'}).join('  '));
 console.log('-- vaqt chegarasi');for(const c of [60,120,180,240,360,480])S('cap '+c+' daq',T.run(ALL,1.5,[2],{one:true,cap:c}),1.5);
 console.log('-- chiqish rejasi');for(const [n,tp,fr,o] of [['2R toʻliq',[2],[1],{}],['1R½ + 2R½, BE',[1,2],[.5,.5],{be:'e'}],['1R½ + 2R½, BEsiz',[1,2],[.5,.5],{}],['1R½ 2R.3 3R.2 BE+trail',[1,2,3],[.5,.3,.2],{be:'e',trail2:1}],['1.5R½ 2.5R½ BE',[1.5,2.5],[.5,.5],{be:'e'}],['0.75R½ 2R½ BE',[.75,2],[.5,.5],{be:'e'}]])S(n,T.run(ALL,1.5,tp,Object.assign({one:true,fr},o)),1.5);
 // placebo: oʻsha 3/3 yoʻnalishda tasodifiy vaqt
 let sd=7;const rnd=()=>{sd=(sd*1103515245+12345)&0x7fffffff;return sd/0x7fffffff};const RP=[];let last=-99;for(let i=300;i<L.length-50;i++){if(L[i].t-L[i-12].t>3900)continue;if(rnd()>.02)continue;const R=T.td(L[i].t+300);const d=R[0]===1&&R[1]===1&&R[2]===1?1:R[0]===-1&&R[1]===-1&&R[2]===-1?-1:0;if(!d)continue;RP.push({i:i+1,dir:d,e:L[i].c,t:L[i].t+300,a:T.a15(i),al:3})}
 console.log('-- placebo');S('3/3 tomonga tasodifiy vaqtda',T.run(RP,1.5,[2],{one:true}),1.5);
 const O=T.run(ALL,1.5,[2],{one:true}).map(o=>({...o,Rn:o.R+.3/o.dd-.035/1.5}));
 console.log('-- choraklar',(()=>{const m={};O.forEach(o=>{const d=new Date(o.t*1000),k=String(d.getUTCFullYear()).slice(2)+'Q'+(1+Math.floor(d.getUTCMonth()/3));(m[k]=m[k]||[]).push(o.Rn)});return Object.entries(m).map(([k,v])=>k+':'+mean(v).toFixed(2)+'('+v.length+')').join(' ')})());
 const ses=[['Osiyo 18-02',1080,120],['London 02-05',120,300],['05-07',300,420],['NY 07-10',420,600],['10-12',600,720],['12-17',720,1020]];
 console.log('-- sessiya',ses.map(([n,a,b])=>{const z=O.filter(o=>{const m=LAB.nyAt(new Date(o.t*1000)).t;return a<b?m>=a&&m<b:m>=a||m<b}),s=T.cl(z.map(o=>({t:o.t,R:o.Rn})));return n+': '+s.m.toFixed(3)+'(t'+s.t.toFixed(1)+', '+z.length+')'}).join(' | '));
 console.log('-- yoʻnalish',[1,-1].map(d=>{const z=O.filter(o=>o.dir===d),s=T.cl(z.map(o=>({t:o.t,R:o.Rn})));return(d>0?'BUY':'SELL')+' '+s.m.toFixed(3)+'(t'+s.t.toFixed(1)+', '+z.length+')'}).join(' | '),'kuniga',(O.length/((O[O.length-1].t-O[0].t)/86400*5/7)).toFixed(2));
}
