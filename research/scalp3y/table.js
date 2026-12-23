const Z=JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'result.json')));
const S=f=>{const o=[0,0,0,0,0,0];for(const k in Z){if(f(k.split('|'),k))Z[k].forEach((v,i)=>o[i]+=v)}return o};
const P=(n,o)=>{const m=o[2]/o[0],sd=Math.sqrt(o[3]/o[0]-m*m),mr=o[5]/o[0];console.log(n.padEnd(34),String(o[0]).padStart(5),(100*o[1]/o[0]).toFixed(1).padStart(6)+'%',m.toFixed(1).padStart(7),'t',(m/sd*Math.sqrt(o[0])).toFixed(1).padStart(5),' jami',o[2].toFixed(0).padStart(7),' | haqiqiy spred',mr.toFixed(1).padStart(6),'t',(mr/sd*Math.sqrt(o[0])).toFixed(1))};
console.log('— hamma signal, ketma-ket, kirish keyingi M1 ochilishi (m)');
for(const [n,a] of [['<1 soat',['0']],['1–4',['1']],['4–12',['4']],['12–24',['12']],['24–72',['24']],['>72',['72']],['HAMMASI',['0','1','4','12','24','72']]])P(n,S(k=>k[0]==='m'&&a.includes(k[1])));
for(const y of ['24','25','26'])P('yil '+y,S(k=>k[0]==='m'&&k[2]===y));
for(const pl of ['b','b30','b60','a','c','d','e','n']){console.log('— reja',pl);for(const [n,a] of [['4–24',['4','12']],['≥24',['24','72']]])for(const t of ['100','50'])P(n+' $'+t,S(k=>k[0]===pl&&a.includes(k[1])&&k[2]===t));
 if(pl==='b'||pl==='c'||pl==='d'||pl==='n'||pl==='e')for(const y of ['24','25','26'])P('   ⭐ yil '+y,S(k=>k[0]===pl&&['24','72'].includes(k[1])&&k[2]==='100'&&k[3]===y))}
const A=['b','b30','b60'].map(pl=>S(k=>k[0]===pl&&['24','72'].includes(k[1])&&k[2]==='100'));console.log('⭐ oʻrtacha (8/30/60 s)',A.map(o=>[o[0],(100*o[1]/o[0]).toFixed(1),(o[2]/o[0]).toFixed(1),(o[5]/o[0]).toFixed(1)].join(' ')).join(' | '));
