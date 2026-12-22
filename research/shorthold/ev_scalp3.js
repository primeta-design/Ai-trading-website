// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
const {run,show}=require('./ev_scalp2.js');
const P3={tp:r=>[r,2*r,3*r],fr:[.5,.3,.2],be:'e',trail2:1};
console.log('== SL chegarasi (v3 filtr, SL≥2×ATR, 60 daq, 1R/2R/3R)');
for(const maxP of [30,40,50,60,80,0])for(const skipBig of [false,true]){if(!maxP&&skipBig)continue;show(`SL ${maxP?'≤'+maxP+' pips':'chegarasiz'}${skipBig?' (kattasi oʻtkaziladi)':''}`,run(Object.assign({mr:2,cap:60,maxP,skipBig},P3)))}
console.log('== vaqt chegarasi (SL≤60)');
for(const cap of [15,20,30,45,60,90,120,240])show(cap+' daq',run(Object.assign({mr:2,cap,maxP:60},P3)));
console.log('== TP1 (SL≤60, 60 daq; qolgani 2R/3R)');
for(const a of [.5,.75,1,1.25,1.5])show('TP1 '+a+'R, 2.0/3.0R',run({mr:2,cap:60,maxP:60,tp:r=>[a*r,2*r,3*r],fr:[.5,.3,.2],be:'e',trail2:1}));
for(const a of [.5,.75,1,1.25,1.5])show('TP1 '+a+'R 100%',run({mr:2,cap:60,maxP:60,tp:r=>[a*r],fr:[1]}));
console.log('== BE siz / boshqa ulush (SL≤60, 60 daq)');
show('1R½, SL joyida, 2R/3R',run({mr:2,cap:60,maxP:60,tp:r=>[r,2*r,3*r],fr:[.5,.3,.2]}));
show('1R 70%+BE, 2R 30%',run({mr:2,cap:60,maxP:60,tp:r=>[r,2*r],fr:[.7,.3],be:'e'}));
show('1R½+BE, 2R½',run({mr:2,cap:60,maxP:60,tp:r=>[r,2*r],fr:[.5,.5],be:'e'}));
