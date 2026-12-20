/* AI treyding tahlilchisi — Telegram bot (Google Apps Script)
   Bu faylni oʻzgartirmang: sayt repozitoriyasidagi bot/build.js yigʻadi.
   Oʻrnatish: script.google.com → Yangi loyiha → hammasini oʻchirib, shu matnni joylang → Saqlash.
   Soʻng: ⚙ Loyiha sozlamalari → Script properties → AITT_BOT (saytdan nusxalangan matn).
   Keyin yuqorida «ornatish» funksiyasini tanlab, «Run» (Ishga tushirish) ni bosing.
   Saytga kod bilan kirish va sinxron uchun: Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone). */
var window=globalThis;

/* ===== assets/engine.js ===== */
/* SMC / ICT avto-tahlil dvigateli: tuzilma (BOS/CHoCH), OB, FVG, likvidlik, CRT, diapazon. */
(function(){
'use strict';
let NYF=null;try{NYF=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}catch{}
function ny(ts){if(!NYF)return{y:0,mo:0,d:0,h:0,mi:0};const p=NYF.formatToParts(new Date(ts*1000)),g=k=>+((p.find(x=>x.type===k)||{}).value||0);return{y:g('year'),mo:g('month'),d:g('day'),h:g('hour')%24,mi:g('minute')}}
function bname(t){return t>0?'bullish':t<0?'bearish':'range'}
function atrA(b,n=14){const a=new Array(b.length);let v=null;for(let i=0;i<b.length;i++){const x=b[i],tr=i?Math.max(x.h-x.l,Math.abs(x.h-b[i-1].c),Math.abs(x.l-b[i-1].c)):x.h-x.l;v=v==null?tr:(v*(n-1)+tr)/n;a[i]=v}return a}
function pivots(b,L){const P=[];for(let i=L;i<b.length-L;i++){let H=1,Lw=1;for(let k=1;k<=L;k++){if(!(b[i].h>b[i-k].h&&b[i].h>=b[i+k].h))H=0;if(!(b[i].l<b[i-k].l&&b[i].l<=b[i+k].l))Lw=0}if(H)P.push({i,p:b[i].h,k:'H'});if(Lw)P.push({i,p:b[i].l,k:'L'})}return P}
function structure(b,P,L){const ev=[];let tr=0,sh=null,sl=null,pi=0;for(let i=0;i<b.length;i++){while(pi<P.length&&P[pi].i+L<=i){const q=P[pi++];if(q.k==='H')sh={i:q.i,p:q.p,u:0};else sl={i:q.i,p:q.p,u:0}}
 if(sh&&!sh.u&&b[i].c>sh.p){ev.push({i,type:tr===-1?'CHoCH':'BOS',dir:1,lvl:sh.p,from:sh.i});tr=1;sh.u=1}
 if(sl&&!sl.u&&b[i].c<sl.p){ev.push({i,type:tr===1?'CHoCH':'BOS',dir:-1,lvl:sl.p,from:sl.i});tr=-1;sl.u=1}}
 return{ev,tr}}
function obFor(b,e){const up=e.dir>0;let j=e.from;for(let k=e.from;k<=e.i;k++)if(up?b[k].l<b[j].l:b[k].h>b[j].h)j=k;let o=j;for(let k=j;k>=Math.max(0,j-3);k--)if(up?b[k].c<b[k].o:b[k].c>b[k].o){o=k;break}
 return up?{i:o,top:b[o].h,bottom:Math.min(b[o].l,b[j].l),dir:1}:{i:o,top:Math.max(b[o].h,b[j].h),bottom:b[o].l,dir:-1}}
function zoneState(b,z,from){let touched=-1,broken=-1;for(let k=from;k<b.length;k++){if(z.dir>0){if(touched<0&&b[k].l<=z.top)touched=k;if(b[k].c<z.bottom){broken=k;break}}else{if(touched<0&&b[k].h>=z.bottom)touched=k;if(b[k].c>z.top){broken=k;break}}}return{touched,broken}}
function fvgs(b,a){const F=[];for(let i=2;i<b.length;i++){const m=.2*a[i];if(b[i].l-b[i-2].h>m)F.push({i:i-1,top:b[i].l,bottom:b[i-2].h,dir:1});else if(b[i-2].l-b[i].h>m)F.push({i:i-1,top:b[i-2].l,bottom:b[i].h,dir:-1})}
 for(const z of F){let fill=-1,touch=-1;for(let k=z.i+2;k<b.length;k++){if(z.dir>0){if(touch<0&&b[k].l<=z.top)touch=k;if(b[k].l<=z.bottom){fill=k;break}}else{if(touch<0&&b[k].h>=z.bottom)touch=k;if(b[k].h>=z.top){fill=k;break}}}z.touched=touch;z.filled=fill}
 return F}
function eqLiq(b,P,a){const n=b.length,A=a[n-1],out=[];
 const pair=(arr,isH)=>{for(let x=arr.length-1;x>0;x--)for(let y=x-1;y>=0;y--){const p=arr[x],q=arr[y];if(p.i-q.i>=3&&Math.abs(p.p-q.p)<=.12*A){const lvl=isH?Math.max(p.p,q.p):Math.min(p.p,q.p);let sw=false;for(let j=p.i+1;j<n;j++)if(isH?b[j].h>lvl:b[j].l<lvl){sw=true;break}out.push({kind:isH?'EQH':'EQL',price:lvl,i:q.i,swept:sw});return}}};
 pair(P.filter(q=>q.k==='H').slice(-12),true);pair(P.filter(q=>q.k==='L').slice(-12),false);return out}
function findSweep(b,P,dir,end,look){const up=dir>0,st=Math.max(1,end-look),qs=P.filter(q=>q.k===(up?'L':'H')&&q.i<end);
 for(let k=end;k>=st;k--)for(const q of qs){if(q.i>=k-1)continue;const x=b[k],nx=b[k+1];
  if(!(up?x.l<q.p:x.h>q.p))continue;
  if(!(up?(x.c>q.p||(nx&&nx.c>q.p)):(x.c<q.p||(nx&&nx.c<q.p))))continue;
  let clean=true;for(let j=q.i+1;j<k;j++)if(up?b[j].c<q.p:b[j].c>q.p){clean=false;break}
  if(clean)return{k,lvl:q.p}}
 return null}
function crt(H,tf){const n=H.length;if(n<3)return null;const c1=H[n-3],c2=H[n-2];if(c2.l<c1.l&&c2.c>c1.l&&c2.c<c1.h)return{dir:1,tf,target:c1.h};if(c2.h>c1.h&&c2.c<c1.h&&c2.c>c1.l)return{dir:-1,tf,target:c1.l};return null}
function dealing(b,P){let H=null,L=null;for(let k=P.length-1;k>=0&&(!H||!L);k--){if(!H&&P[k].k==='H')H=P[k];if(!L&&P[k].k==='L')L=P[k]}if(!H||!L)return null;let hi=H.p,lo=L.p;for(let k=Math.min(H.i,L.i);k<b.length;k++){if(b[k].h>hi)hi=b[k].h;if(b[k].l<lo)lo=b[k].l}return hi>lo?{high:hi,low:lo}:null}
function dayKey(t){const q=ny(t+7*3600);return q.y*1e4+q.mo*100+q.d}
function prevDay(b){const g=new Map();for(const x of b){const k=dayKey(x.t),v=g.get(k);if(v){if(x.h>v.h)v.h=x.h;if(x.l<v.l)v.l=x.l}else g.set(k,{h:x.h,l:x.l})}const ks=[...g.keys()].sort((a,c)=>a-c);if(ks.length<2)return null;const v=g.get(ks[ks.length-2]);return{pdh:v.h,pdl:v.l}}
function asia(b){let hi=-Infinity,lo=Infinity,key=null,ia=-1;for(let i=b.length-1;i>=0&&i>=b.length-160;i--){const q=ny(b[i].t),k=q.y*1e4+q.mo*100+q.d;if(q.h>=20&&(key==null||k===key)){if(key==null){key=k;ia=i}if(b[i].h>hi)hi=b[i].h;if(b[i].l<lo)lo=b[i].l}else if(key!=null)break}return key==null?null:{hi,lo,ia}}
/* Ishonch omillari uchun: H1 da EMA20/EMA50, M15 da RSI(14). Real maʼlumotda (3 ta alohida davr) natijaga taʼsiri tekshirilgan. */
function xOf(M,H1){
 const ema=(a,n)=>{const k=2/(n+1);let v=null;for(const x of a)v=v==null?x:x*k+v*(1-k);return v};
 const c=(M||[]).map(b=>b.c),h=(H1||[]).map(b=>b.c);let g=0,l=0,r=null;
 for(let i=1;i<c.length;i++){const d=c[i]-c[i-1],u=Math.max(d,0),w=Math.max(-d,0);if(i<=14){g+=u/14;l+=w/14}else{g=(g*13+u)/14;l=(l*13+w)/14}if(i>=14)r=l===0?100:100-100/(1+g/l)}
 return{e20:h.length>=60?ema(h,20):null,e50:h.length>=60?ema(h,50):null,rsi:r};
}
function build(M,H1,H4,fmt){
 const f=fmt||(n=>String(n));
 const n=M.length;if(n<60||H1.length<30||H4.length<20)return null;
 const a=atrA(M),A=a[n-1],A1=atrA(H1)[H1.length-1],price=M[n-1].c;
 const P=pivots(M,3),S0=structure(M,P,3),P1=pivots(H1,3),S1=structure(H1,P1,3),P4=pivots(H4,2),S4=structure(H4,P4,2);
 const htf=S4.tr||S1.tr,F=fvgs(M,a),rng=dealing(H1,P1),pd=prevDay(H1),as=asia(M),cr=crt(H4,'H4')||crt(H1,'H1');
 const today=dayKey(M[n-1].t),tb=M.filter(x=>dayKey(x.t)===today),swp=(p,up)=>tb.some(x=>up?x.h>p:x.l<p);
 const liq=eqLiq(M,P,a);
 if(pd)liq.push({kind:'PDH',price:pd.pdh,swept:swp(pd.pdh,1)},{kind:'PDL',price:pd.pdl,swept:swp(pd.pdl,0)});
 if(as){const af=M.slice(as.ia+1);liq.push({kind:'Asia H',price:as.hi,swept:af.some(x=>x.h>as.hi)},{kind:'Asia L',price:as.lo,swept:af.some(x=>x.l<as.lo)})}
 const levels=[...P4.slice(-4).map(q=>({kind:q.k==='H'?'resistance':'support',price:q.p,strength:'H4'})),...P1.slice(-6).map(q=>({kind:q.k==='H'?'resistance':'support',price:q.p,strength:'H1'}))];
 const evs=(St,tf,k)=>St.ev.slice(-k).map(e=>({tf,type:e.type,dir:bname(e.dir),price:e.lvl}));
 const out={x:xOf(M,H1),src:'auto',t:Date.now(),sym:'',tfs:['H4','H1','M15'],price,htf:bname(htf),ltf:bname(S0.tr),dir:'none',el:null,eh:null,sl:null,t1:null,t2:null,model:'',trigger:'',inval:'',checks:{},range:rng,structure:[...evs(S4,'H4',2),...evs(S1,'H1',2),...evs(S0,'M15',3)],zones:[],liq,levels,wait:'',summary:'',warnings:[],state:''};
 const ck=(ok,note)=>({ok:!!ok,note});
 const dir=htf||(S0.ev.length?S0.ev[S0.ev.length-1].dir:0);
 out.checks.htf=ck(!!htf&&htf===dir,`H4: ${bname(S4.tr)}, H1: ${bname(S1.tr)}`);
 if(!dir){out.wait='Katta taymfreymda aniq trend yoʻq — H1/H4 da BOS kutilmoqda.';return out}
 const up=dir>0,w=up?'yuqoriga':'pastga';
 const sh=[...S0.ev].reverse().find(e=>e.dir===dir&&n-1-e.i<=64);
 if(!sh){out.checks.shift=ck(false,`M15 da ${w} CHoCH/BOS yoʻq`);out.wait=`M15 da ${w} CHoCH yoki BOS kutilmoqda (oldin qarama-qarshi likvidlik olinsa yaxshi).`;return out}
 out.checks.shift=ck(true,`M15: ${sh.type} ${f(sh.lvl)}`);
 const ob=obFor(M,sh),os=zoneState(M,ob,sh.i+1);
 const fv=F.filter(z=>z.dir===dir&&z.i>=sh.from&&z.i<=sh.i+2&&z.filled<0);
 const sw=findSweep(M,P,dir,sh.i,48);
 let el=ob.bottom,eh=ob.top;
 if(eh-el>2*A&&fv.length){el=fv[fv.length-1].bottom;eh=fv[fv.length-1].top}
 const leg=M.slice(sh.from,sh.i+1),ext=up?Math.min(...leg.map(x=>x.l)):Math.max(...leg.map(x=>x.h));
 const E=(el+eh)/2;let sl=up?Math.min(ext,el)-.3*A:Math.max(ext,eh)+.3*A;if(Math.abs(E-sl)<.6*A)sl=up?E-.6*A:E+.6*A;const R=Math.abs(E-sl);
 const xs=up?Math.max(...M.slice(sh.i).map(x=>x.h)):Math.min(...M.slice(sh.i).map(x=>x.l));
 const pool=[xs,...P1.filter(q=>q.k===(up?'H':'L')).map(q=>q.p),...liq.filter(q=>!q.swept).map(q=>q.price),...(rng?[up?rng.high:rng.low]:[])].filter(p=>up?p>=xs&&p>eh+.2*A:p<=xs&&p<el-.2*A).sort((x,y)=>up?x-y:y-x);
 let t1=pool.find(p=>Math.abs(p-E)/R>=1.5);if(t1==null)t1=E+dir*2*R;
 let t2=pool.find(p=>up?p>t1+.5*A:p<t1-.5*A);if(t2==null)t2=E+dir*Math.max(3*R,Math.abs(t1-E)+R);
 let state='wait';
 if(os.broken>=0||(up?price<sl:price>sl))state='invalid';
 else if(os.touched>=0&&M.slice(os.touched).some(x=>up?x.h>=t1:x.l<=t1))state='done';
 else if(price>=el&&price<=eh)state='in';
 else if(up?price<el:price>eh)state='deep';
 if(state==='invalid'){out.checks.ob=ck(false,'OB buzildi');out.wait='Oxirgi setap bekor boʻldi (OB yoki SL buzildi) — yangi CHoCH kutilmoqda.';return out}
 if(state==='done'){out.wait='Oxirgi setap TP1 ga yetdi — yangi setap kutilmoqda.';out.done={dir:up?'buy':'sell',el,eh,sl,t1,t2};return out}
 Object.assign(out,{dir:up?'buy':'sell',el,eh,sl,t1,t2,state,st:M[ob.i].t});
 out.checks.sweep=ck(!!sw,sw?`${up?'SSL':'BSL'} ${f(sw.lvl)} olindi`:'Shiftdan oldin likvidlik olinmagan');
 out.checks.ob=ck(true,`M15 ${up?'bullish':'bearish'} OB ${f(ob.bottom)}–${f(ob.top)}${os.touched>=0?' · tegilgan':' · yangi'}`);
 out.checks.fvg=ck(fv.length>0,fv.length?`M15 FVG ${f(fv[fv.length-1].bottom)}–${f(fv[fv.length-1].top)}`:'Impuls ichida ochiq FVG yoʻq');
 out.checks.pd=ck(false,'');
 const near=levels.find(q=>q.kind===(up?'support':'resistance')&&q.price>=el-.6*A1&&q.price<=eh+.6*A1);
 out.checks.snr=ck(!!near,near?`${near.strength} ${near.kind} ${f(near.price)}`:'Zona yonida H1/H4 S/R yoʻq');
 out.checks.crt=ck(!!cr&&cr.dir===dir,cr?`${cr.tf} CRT ${cr.dir>0?'yuqoriga':'pastga'} (maqsad ${f(cr.target)})`:'CRT yoʻq');
 out.zones=[{kind:'OB',side:up?'bullish':'bearish',bottom:ob.bottom,top:ob.top,tf:'M15'},...fv.slice(-2).map(z=>({kind:'FVG',side:up?'bullish':'bearish',bottom:z.bottom,top:z.top,tf:'M15'}))];
 out.model=`${sw?(up?'SSL':'BSL')+' sweep + ':''}M15 ${sh.type} + OB${fv.length?'/FVG':''}`;
 out.trigger=state==='in'?'Narx zonada — M5 da tasdiq (CHoCH) boʻlsa kiring':'Narx zonaga qaytishini kuting (limit order)';
 out.inval=`${f(sl)} dan ${up?'past':'yuqori'}da yopilsa`;
 out.summary=`H4 trend: ${bname(S4.tr)}, H1: ${bname(S1.tr)}. M15 da ${sh.type} (${f(sh.lvl)}). Kirish: ${up?'bullish':'bearish'} OB ${f(el)}–${f(eh)}, SL ${f(sl)}, TP1 ${f(t1)}, TP2 ${f(t2)}.`;
 if(Math.abs(price-E)>4*R)out.warnings.push('Narx zonadan ancha uzoqda — qaytishi uzoq kutilishi mumkin.');
 return out;
}
window.SMC={xOf,build,atrA,pivots,structure,obFor,zoneState,fvgs,eqLiq,findSweep,crt,dealing,prevDay,asia,dayKey,ny,bname};
})();


/* ===== assets/scalp.js ===== */
/* Skalping dvigateli: M15/M5 trend → M5 impuls → Fibonacci OTE (0.618–0.79) → M1 CHoCH tasdiq.
   Ochiq savdoni boshqarish (BE, qisman yopish, trailing, teskari CHoCH, vaqt stopi) va «keyin nima boʻladi» tahlili.
   Hammasi brauzerda ishlaydi, hech qanday kalit talab qilmaydi. */
(function(){
'use strict';
const X=window.SMC;
const FIB=[0,.5,.618,.705,.79,1,-.27,-.618];
/* Ball omillari (v3). Skalp 4 ta tarixiy sinovda (XAUUSD Iyul–Sen, Sen, Okt–Dek; EURUSD Noy–Dek; jami 358 savdo) xarajatlardan (spred) keyin ≈0R berdi:
   hech bir koʻrsatkich (bias, kill zone, sweep, OB/FVG, yumaloq daraja, R:R) uchta davrda barqaror foyda bermadi — koʻpi bilan oʻzgarib turdi.
   Faqat 3 ta shart tarixiy sinovda barqaror boʻldi va endi hal qiluvchi: EMA mos kelishi, qaytish 0.886 dan chuqur emasligi, spred xarajati ≤12% R.
   Shu uchtadan biri yoʻq boʻlsa setap «weak» boʻladi (yozilmaydi, xabar yuborilmaydi). Ball — shartlar toʻlaligi, EHTIMOL EMAS: hammasi bajarilsa ham 80 dan oshmaydi,
   chunki «katta namunada isbotlangan afzallik» (20 ball) hozircha yoʻq. Qolgan belgilar (bias, kill zone, sweep, OB/FVG, daraja, R:R) maʼlumot uchun, ball bermaydi. */
const DEEP=.886,COST=.12;
const W=[['ote','Fibonacci OTE (0.618–0.79) ga qaytdi',16],['choch','M1 da CHoCH tasdigʻi',16],['ema','EMA 9/21 (M1) va EMA 50 (M5) mos',16],['dp','Qaytish 0.886 dan chuqur emas',16],['cost','Spred xarajati stopning 12% idan kam',16],['proof','Katta tarixiy namunada isbotlangan afzallik',20],['bias','M15 trendi bilan bir tomonda',0],['sweep','Likvidlik olindi (sweep)',0],['zone','OTE ichida M5 FVG yoki OB',0],['kz','Kill zone vaqti',0],['round','Zonada yumaloq daraja',0],['rr','TP1 gacha R:R kamida 1:1.5',0]];

function ema(b,n){const k=2/(n+1),o=new Array(b.length);let v=null;for(let i=0;i<b.length;i++){v=v==null?b[i].c:v+k*(b[i].c-v);o[i]=v}return o}
function agg(b,m){const s=m*60,o=[];for(const x of b){const t=Math.floor(x.t/s)*s,L=o[o.length-1];if(L&&L.t===t){if(x.h>L.h)L.h=x.h;if(x.l<L.l)L.l=x.l;L.c=x.c}else o.push({t,o:x.o,h:x.h,l:x.l,c:x.c})}return o}
function first(b,t){let lo=0,hi=b.length;while(lo<hi){const m=(lo+hi)>>1;if(b[m].t<t)lo=m+1;else hi=m}return lo}

/* likvidlik havzalari: teng choʻqqi/pastliklar (M5), kechagi kun choʻqqi/pastligi va Osiyo sessiyasi (M15) */
function pools(M5,P5,a5,M15){
 const L=X.eqLiq(M5,P5,a5).map(q=>({kind:q.kind,price:q.price,swept:q.swept}));
 const n=M15.length,today=X.dayKey(M15[n-1].t),tb=M15.filter(x=>X.dayKey(x.t)===today);
 const pd=X.prevDay(M15);if(pd)L.push({kind:'PDH',price:pd.pdh,swept:tb.some(x=>x.h>pd.pdh)},{kind:'PDL',price:pd.pdl,swept:tb.some(x=>x.l<pd.pdl)});
 const as=X.asia(M15);if(as){const af=M15.slice(as.ia+1);L.push({kind:'Asia H',price:as.hi,swept:af.some(x=>x.h>as.hi)},{kind:'Asia L',price:as.lo,swept:af.some(x=>x.l<as.lo)})}
 return L;
}

function fin(out,o){
 if(out.dir==='none'){out.score=null;return out}
 let tot=0,sc=0;for(const[k,,w]of W){tot+=w;if(out.checks[k]&&out.checks[k].ok)sc+=w}
 sc=Math.round(sc/tot*100);
 const spr=Math.max(0,+o.spread||0);
 if(spr&&out.R&&spr/out.R>COST){sc=Math.min(sc,60);out.warn.push(`Spred stopning ${Math.round(spr/out.R*100)}% ini tashkil qiladi — bu skalp uchun qimmat (tarixda xarajat butun foydani yeb qoʻygan).`)}
 const nw=o.news;if(nw&&nw.m!=null&&nw.m>=-5&&nw.m<=15){sc=Math.min(sc,50);out.warn.push(`${nw.cur||''} ${nw.title||'Muhim yangilik'} — ${nw.m>=0?nw.m+' daqiqadan keyin':'hozirgina chiqdi'}. Yangilik atrofida kirmang.`.trim())}
 if(out.state==='late')sc=Math.min(sc,60);
 out.score=sc;return out;
}

/* M1 (≥150 sham) va M15 (≥60 sham) dan skalp setapi. o: {fmt, rn (yumaloq daraja qadami), spread, kz, kzLabel, news, minR, t1max, fresh}
   v2 qoidalari (XAUUSD M1 Sen–Dek va EURUSD M1 Noy–Dek tarixida sinalgan, research/NOTES):
   • stop kamida 2×ATR(M1)+spred (avval 0.8×ATR — M1 shovqini stopni urib ketardi);
   • TP1 koʻpi bilan 1.5R (uzoq TP1 kamdan-kam yetardi);
   • faqat «yangi» impuls: tasdiq M5 impulsi choʻqqisidan keyin 30 daqiqa ichida — keyin impuls kuchsizlanadi. */
function build(M1,M15,o){
 o=o||{};const f=o.fmt||(v=>String(+(+v).toFixed(5))),spr=Math.max(0,+o.spread||0);
 if(!M1||!M15||M1.length<150||M15.length<60)return null;
 const M5=agg(M1,5),n1=M1.length,n5=M5.length;if(n5<40)return null;
 const price=M1[n1-1].c,a1=X.atrA(M1),A1=a1[n1-1],a5=X.atrA(M5),A5=a5[n5-1];
 const P15=X.pivots(M15,3),S15=X.structure(M15,P15,3),P5=X.pivots(M5,2),S5=X.structure(M5,P5,2),P1=X.pivots(M1,2),S1=X.structure(M1,P1,2);
 const e9=ema(M1,9),e21=ema(M1,21),e50=ema(M5,50),liq=pools(M5,P5,a5,M15);
 const out={src:'scalp',price,dir:'none',state:'none',m15:X.bname(S15.tr),m5:X.bname(S5.tr),checks:{},fib:null,zone:null,rz:null,sweep:null,choch:null,e:null,sl:null,t1:null,t2:null,t3:null,tl:[],R:null,plan:'',model:'',trigger:'',inval:'',wait:'',warn:[],liq,A1,A5,ema50:e50[n5-1]};
 const ck=(ok,note)=>({ok:!!ok,note:note||''});
 out.checks.kz=ck(o.kz,o.kzLabel);
 out.checks.proof=ck(false,'Hozircha yoʻq: skalp tarixiy sinovlarda spreddan keyin ≈0R berdi. Shu sababli ball 80 dan oshmaydi.');
 const dir=S5.tr||S15.tr;
 if(!dir){out.wait='M15 va M5 da aniq yoʻnalish yoʻq — BOS yoki CHoCH kutilmoqda.';return fin(out,o)}
 const up=dir>0,sg=dir,w=up?'yuqoriga':'pastga';
 out.checks.bias=ck(S15.tr===dir,`M15: ${X.bname(S15.tr)} · M5: ${X.bname(S5.tr)}`);

 /* 1. M5 impulsi: oxirgi BOS/CHoCH oyogʻi */
 const ev=[...S5.ev].reverse().find(e=>e.dir===dir&&n5-1-e.i<=48);
 if(!ev){out.wait=`M5 da ${w} impuls (BOS/CHoCH) kutilmoqda.`;return fin(out,o)}
 let io=ev.from;for(let k=ev.from;k<=ev.i;k++)if(up?M5[k].l<M5[io].l:M5[k].h>M5[io].h)io=k;
 let ih=ev.i;for(let k=ev.i;k<n5;k++)if(up?M5[k].h>=M5[ih].h:M5[k].l<=M5[ih].l)ih=k;
 const x0=up?M5[io].l:M5[io].h,x1=up?M5[ih].h:M5[ih].l,Rg=Math.abs(x1-x0);
 if(!(Rg>=1.5*A5)){out.wait='M5 impulsi juda kichik — kuchliroq harakat kutilmoqda.';return fin(out,o)}
 const lv=p=>x1+(x0-x1)*p,zl=Math.min(lv(.618),lv(.79)),zh=Math.max(lv(.618),lv(.79));

 /* 2. impulsdan keyingi qaytish (M1) */
 const j0=Math.min(first(M1,M5[ih].t),n1-1);let jx=j0;for(let k=j0;k<Math.min(n1,j0+5);k++)if(up?M1[k].h>=M1[jx].h:M1[k].l<=M1[jx].l)jx=k;
 let jd=-1;for(let k=jx+1;k<n1;k++)if(jd<0||(up?M1[k].l<M1[jd].l:M1[k].h>M1[jd].h))jd=k;
 const deep=jd<0?x1:(up?M1[jd].l:M1[jd].h),depth=Math.max(0,(x1-deep)/(x1-x0));
 out.fib={x0,x1,t0:M5[io].t,t1:M5[ih].t,lv:FIB.map(p=>({p,price:lv(p)}))};out.zone={lo:zl,hi:zh};
 if(M1.slice(jx+1).some(x=>up?x.c<x0:x.c>x0)){out.state='invalid';out.wait=`M5 impulsi bekor boʻldi: narx ${f(x0)} (Fib 1.0) dan ${up?'past':'yuqori'}da yopildi. Yangi impuls kutilmoqda.`;return fin(out,o)}
 out.dir=up?'buy':'sell';
 let tap=-1;for(let k=jx+1;k<n1;k++)if(up?M1[k].l<=lv(.618):M1[k].h>=lv(.618)){tap=k;break}
 const pc=Math.round(depth*1000)/10;
 out.checks.ote=ck(tap>=0,tap>=0?`Qaytish ${pc}% · OTE ${f(zl)}–${f(zh)}`:`Hozircha ${pc}% qaytdi · OTE ${f(zl)}–${f(zh)}`);

 /* 3. konfluenslar */
 const F5=X.fvgs(M5,a5).filter(z=>z.dir===dir&&z.i>=io&&z.i<=ih&&z.filled<0&&z.top>=zl&&z.bottom<=zh);
 const ob=X.obFor(M5,ev),obOk=ob.top>=zl&&ob.bottom<=zh&&X.zoneState(M5,ob,ev.i+1).broken<0;
 out.checks.zone=ck(F5.length||obOk,F5.length?`M5 FVG ${f(F5[F5.length-1].bottom)}–${f(F5[F5.length-1].top)}`:obOk?`M5 OB ${f(ob.bottom)}–${f(ob.top)}`:'OTE ichida M5 FVG/OB yoʻq');
 const rn=+o.rn>0?+o.rn:0;let rp=null;if(rn){const a=Math.ceil((zl-.25*A5)/rn),b=Math.floor((zh+.25*A5)/rn);if(b>=a)rp=a*rn}
 out.checks.round=ck(rp!=null,rp!=null?`${f(rp)} — psixologik daraja`:'Zonada yumaloq daraja yoʻq');
 const side=up?['EQL','PDL','Asia L']:['EQH','PDH','Asia H'],mid=lv(.5);
 const pq=jd>=0?liq.find(q=>side.includes(q.kind)&&(up?deep<q.price&&q.price<mid&&price>q.price:deep>q.price&&q.price>mid&&price<q.price)):null;
 let sw=jd>=0?X.findSweep(M1,P1,dir,n1-1,Math.max(3,n1-1-jx)):null;if(sw&&sw.k<=jx)sw=null;
 out.sweep=pq?{p:pq.price,lab:pq.kind}:sw?{p:sw.lvl,lab:'M1',t:M1[sw.k].t}:null;
 out.checks.sweep=ck(out.sweep,pq?`${pq.kind} ${f(pq.price)} olinib, narx qaytdi`:sw?`M1 ${up?'pastligi':'choʻqqisi'} ${f(sw.lvl)} olindi`:'Qaytishda likvidlik olinmagan');
 const ce=jd>=0&&tap>=0?[...S1.ev].reverse().find(e=>e.dir===dir&&e.i>jd&&e.i>=tap&&n1-1-e.i<=90):null;
 out.checks.choch=ck(ce,ce?`M1 ${ce.type} ${f(ce.lvl)} — ${w} burilish`:tap>=0?`M1 da ${w} CHoCH kutilmoqda`:'Avval narx OTE ga kelishi kerak');
 const emaOk=up?e9[n1-1]>e21[n1-1]&&price>e50[n5-1]:e9[n1-1]<e21[n1-1]&&price<e50[n5-1];
 out.checks.ema=ck(emaOk,`EMA9 ${e9[n1-1]>e21[n1-1]?'>':'<'} EMA21 · narx EMA50 (${f(e50[n5-1])}) dan ${price>e50[n5-1]?'yuqorida':'pastda'}`);

 /* 4. kirish rejasi */
 let E,SL;
 if(ce){
  const Fm=X.fvgs(M1,a1).filter(z=>z.dir===dir&&z.i>=ce.from&&z.i<=ce.i+1&&z.filled<0),zq=Fm[Fm.length-1];
  out.rz=zq?{lo:zq.bottom,hi:zq.top,k:'FVG',t:M1[zq.i].t}:(()=>{const q=X.obFor(M1,ce);return{lo:q.bottom,hi:q.top,k:'OB',t:M1[q.i].t}})();
  E=(out.rz.lo+out.rz.hi)/2;SL=deep-sg*(.2*A1+spr);
  if((up?price<E:price>E)&&(up?price>SL:price<SL))E=price;
  out.plan='confirm';out.choch={t1:M1[ce.from].t,t2:M1[ce.i].t,p:ce.lvl,type:ce.type};
 }else{E=lv(.705);SL=x0-sg*(.25*A1+spr);out.plan='limit'}
 const mr=o.minR!=null?+o.minR:2;if(Math.abs(E-SL)<mr*A1+spr)SL=E-sg*(mr*A1+spr);   // stop kamida 2×ATR(M1)+spred — shovqindan uzoqroq
 const Rr=Math.abs(E-SL);out.R=Rr;

 /* 5. maqsadlar: Fibonacci kengaytmalari va olinmagan likvidlik */
 const unswept=q=>!M5.slice(q.i+1).some(x=>up?x.h>q.p:x.l<q.p);
 const tg=[{p:x1,lab:'Fib 0'},{p:lv(-.27),lab:'Fib −0.27'},{p:lv(-.618),lab:'Fib −0.618'},
  ...liq.filter(q=>!q.swept&&!side.includes(q.kind)).map(q=>({p:q.price,lab:q.kind})),
  ...P5.filter(q=>q.k===(up?'H':'L')&&(up?q.p>x1:q.p<x1)&&unswept(q)).map(q=>({p:q.p,lab:up?'M5 choʻqqi':'M5 pastlik'}))]
  .filter(c=>up?c.p>E+.3*Rr:c.p<E-.3*Rr).sort((a,b)=>up?a.p-b.p:b.p-a.p);
 const rr=p=>Math.abs(p-E)/Rr,beyond=(p,ref)=>up?p>ref:p<ref;
 let T1=tg.find(c=>rr(c.p)>=1)||{p:E+sg*1.5*Rr,lab:'1.5R'};
 const tm=o.t1max!=null?+o.t1max:1.5;if(tm>0&&rr(T1.p)>tm)T1={p:E+sg*tm*Rr,lab:tm+'R'};   // TP1 uzoq boʻlsa — realistik nishon
 const T2=tg.find(c=>beyond(c.p,T1.p)&&rr(c.p)>=Math.max(2,rr(T1.p)+.5))||{p:E+sg*Math.max(2.5*Rr,Math.abs(T1.p-E)+Rr),lab:'2.5R'};
 const T3=tg.find(c=>beyond(c.p,T2.p)&&rr(c.p)>=Math.max(3,rr(T2.p)+.5))||{p:E+sg*Math.max(4*Rr,Math.abs(T2.p-E)+1.5*Rr),lab:'4R'};
 Object.assign(out,{e:E,sl:SL,t1:T1.p,t2:T2.p,t3:T3.p,tl:[T1.lab,T2.lab,T3.lab]});
 out.checks.rr=ck(rr(T1.p)>=1.5,`TP1 gacha 1:${rr(T1.p).toFixed(1)}`);

 /* 6. holat */
 const d=(price-E)*sg/Rr;
 out.state=ce?(d>1?'late':d>.3?'pending':'go'):tap>=0?'zone':'wait';
 const age=Math.round((M1[n1-1].t+60-M5[ih].t)/60),fr=o.fresh!=null?+o.fresh:30;out.age=age;
 if(fr>0&&age>fr&&out.state!=='late'){out.state='stale'}
 /* v3 sifat shartlari: tasdiq bor, lekin shu uchtadan biri bajarilmasa — «weak» (tarixda bunday skalplar foyda bermagan) */
 out.checks.dp=ck(depth<DEEP,`Qaytish ${pc}% (0.886 dan chuqur boʻlsa impuls zaiflashgan)`);
 const cs=spr>0?spr/Rr:0;out.checks.cost=ck(cs<=COST,spr>0?`Spred ${f(spr)} = stopning ${Math.round(cs*100)}% i`:'Spred berilmagan');
 if(out.state==='go'||out.state==='pending'){const why=[];if(!emaOk)why.push('EMA mos emas');if(depth>=DEEP)why.push('qaytish juda chuqur');if(cs>COST)why.push('spred qimmat');if(why.length){out.state='weak';out.weak=why}}
 out.model=[out.sweep?(out.sweep.lab==='M1'?'M1 sweep':out.sweep.lab+' sweep'):'',`M5 ${ev.type} impulsi`,'Fib OTE',ce?'M1 '+ce.type:''].filter(Boolean).join(' + ');
 out.trigger=out.state==='wait'?`Narx ${f(zl)}–${f(zh)} (OTE) ga qaytishini kuting. Limit order: ${f(E)} (0.705).`
  :out.state==='zone'?`Narx OTE da. M1 da ${w} CHoCH chiqsa — kiring (yoki limit ${f(E)}).`
  :out.state==='go'?`Tasdiq bor: hozir ${f(E)} atrofida kiring${out.rz&&E!==price?` (M1 ${out.rz.k} ${f(out.rz.lo)}–${f(out.rz.hi)})`:' (bozor narxida)'}.`
  :out.state==='pending'?`Tasdiq bor, lekin narx kirishdan ${d.toFixed(1)}R uzoqlashdi: ${f(E)} ga ${up?'buy':'sell'} limit qoʻying${out.rz?` (M1 ${out.rz.k})`:''}. Quvmang.`
  :out.state==='stale'?`Impuls eskirdi: ${age} daqiqa oʻtdi (30 dan koʻp). Kech kirishlar tarixda yomon ishlagan — yangi M5 impulsini kuting.`
  :out.state==='weak'?`Sifat past: ${(out.weak||[]).join(', ')}. Bunday skalplar tarixda foyda bermagan — oʻtkazib yuboring, yangi setapni kuting.`
  :`Kech: narx kirishdan ${d.toFixed(1)}R uzoqlashdi — quvmang, keyingi qaytishni kuting.`;
 out.inval=`${f(x0)} (Fib 1.0) dan ${up?'past':'yuqori'}da yopilsa — setap bekor.`;
 if(depth>.886&&!ce)out.warn.push('Qaytish juda chuqur (0.886 dan oshdi) — impuls zaiflashgan boʻlishi mumkin.');
 return fin(out,o);
}

/* Ochiq savdoni bitta yangilanish boʻyicha boshqarish.
   tr: {dir,e,sl0,sl,t1,t2,t3,opened(ms),mode,part,real,fl,best,worst,lt,slAt}
   c: {bars (boshqaruv TF), tf (sek), sb (tuzilma TF shamlari), stf ('M5'|'M15'), now, kzEnd, news, fri, fmt} */
function manage(tr,c){
 const b=c.bars;if(!b||b.length<2)return null;
 const up=tr.dir==='buy',sg=up?1:-1,R0=Math.abs(tr.e-tr.sl0);if(!(R0>0))return null;
 const f=c.fmt||(v=>String(+(+v).toFixed(5))),tf=c.tf||60,now=c.now||Date.now(),n=b.length,price=b[n-1].c;
 const T=JSON.parse(JSON.stringify(tr));T.fl=T.fl||{};if(T.sl==null)T.sl=T.sl0;T.part=T.part||0;T.real=T.real||0;
 const ev=[],Rof=p=>(p-T.e)*sg/R0,last=[T.t3,T.t2,T.t1].find(v=>v!=null),beR=T.be!=null?+T.be:(T.mode==='scalp'?1.5:1);
 if(T.st==='pending'){
  const cT=Math.floor((T.created||T.opened)/1000/tf)*tf+tf;let fill=null;
  for(let i=0;i<n;i++){const x=b[i];if(x.t<cT)continue;
   if(up?x.l<=T.e:x.h>=T.e){fill=x;break}
   if(T.t1!=null&&(up?x.h>=T.t1:x.l<=T.t1)){T.st='closed';T.res='skip';T.R=null;T.xt=now;ev.push({k:'xskip',m:`Narx kirishga qaytmasdan TP1 (${f(T.t1)}) ga yetdi — limit orderni bekor qiling.`});return{T,ev,price,cur:0,bR:0}}}
  if(!fill&&(up?price<=T.e:price>=T.e))fill={t:Math.floor(now/1000/tf)*tf};
  if(!fill){if(!T.fl.pexp&&(now-(T.created||T.opened))/6e4>=(T.mode==='scalp'?30:240)){T.fl.pexp=1;ev.push({k:'pexp',m:`Limit order ${T.mode==='scalp'?'30 daqiqada':'4 soatda'} ishlamadi — setap eskirgan boʻlishi mumkin, bekor qilishni oʻylang.`})}
   T.next=`Limit order: narx ${f(T.e)} ga qaytsa savdo ochiladi. Ochilmasdan TP1 ga yetsa — orderni bekor qiling.`;return{T,ev,price,cur:0,bR:0}}
  T.st='open';T.opened=Math.max(T.created||0,fill.t*1000);T.lt=0;T.best=T.worst=null;ev.push({k:'fill',m:`Limit order ishladi: ${f(T.e)} — savdo ochildi. SL ${f(T.sl)}.`});
 }
 const startT=Math.floor(T.opened/1000/tf)*tf+tf;
 const exit=(p,why)=>{
  T.st='closed';T.exit=p;T.xt=now;const r=T.real+(1-T.part)*Rof(p);T.R=Math.round(r*100)/100;
  const k=why==='tp'?'tp':Math.abs(Rof(p))<.05?'be':Rof(p)>0?'trail':'sl';
  T.res=k==='tp'?'tp2':T.R>.05?'tp1':T.R<-.05?'sl':'be';
  const rs=`${T.R>=0?'+':''}${T.R.toFixed(2)}R`;
  ev.push({k:'x'+k,m:k==='tp'?`Oxirgi maqsad ✓ ${f(p)}: savdoni toʻliq yoping. Natija ${rs}.`
   :k==='be'?`Narx kirishga (${f(p)}) qaytdi — savdo zararsiz yopildi${T.part?`, qisman foyda bilan: ${rs}`:''}.`
   :k==='trail'?`Himoya SL ${f(p)} da ishladi — foyda saqlandi: ${rs}.`
   :`SL ${f(p)} ga tegdi: ${rs}. Zarar rejadagi chegarada qoldi.`});
 };
 const step=x=>{
  if(T.st==='closed')return;
  if(x.t*1000>(T.slAt||0)&&(up?x.l<=T.sl:x.h>=T.sl)){exit(T.sl,'stop');return}
  const fx=up?x.h:x.l,ax=up?x.l:x.h;
  if(T.best==null||(up?fx>T.best:fx<T.best))T.best=fx;if(T.worst==null||(up?ax<T.worst:ax>T.worst))T.worst=ax;
  const reach=L=>L!=null&&(up?x.h>=L:x.l<=L);
  if(reach(last)){exit(last,'tp');return}
  if(!T.fl.tp1&&T.t1!=null&&reach(T.t1)){T.fl.tp1=1;T.real+=.5*Rof(T.t1);T.part=.5;if(Rof(T.sl)<0){T.sl=T.e;T.slAt=x.t*1000}
   ev.push({k:'tp1',m:`TP1 ✓ ${f(T.t1)}: pozitsiyaning yarmini yoping va SL ni kirish narxiga (${f(T.e)}) suring.`})}
  if(!T.fl.tp2&&T.t2!=null&&T.t2!==last&&reach(T.t2)){T.fl.tp2=1;T.real+=.3*Rof(T.t2);T.part=Math.min(.8,T.part+.3);if(T.t1!=null&&(up?T.t1>T.sl:T.t1<T.sl)){T.sl=T.t1;T.slAt=x.t*1000}
   ev.push({k:'tp2',m:`TP2 ✓ ${f(T.t2)}: yana 30% yoping va SL ni TP1 (${f(T.t1)}) ga suring. Qolgani ${f(last)} gacha.`})}
  if(!T.fl.be&&!T.fl.tp1&&beR>0&&Rof(fx)>=beR&&Rof(T.sl)<0){T.fl.be=1;T.sl=T.e;T.slAt=x.t*1000;
   ev.push({k:'be',m:`+${beR}R foydada: SL ni kirish narxiga (${f(T.e)}) suring — endi zarar yoʻq.`})}
 };
 for(let i=0;i<n-1&&T.st!=='closed';i++){const x=b[i];if(x.t<startT||x.t<=(T.lt||0))continue;step(x);if(T.st!=='closed')T.lt=x.t}
 if(T.st!=='closed'&&b[n-1].t>=startT)step(b[n-1]);
 if(T.st!=='closed'&&(up?price<=T.sl:price>=T.sl))exit(T.sl,'stop');
 if(T.best==null||(up?price>T.best:price<T.best))T.best=price;

 /* tuzilma: trailing va teskari CHoCH */
 const sb=c.sb||b,stf=c.stf||'';
 if(T.st!=='closed'&&sb.length>=20){
  const a=X.atrA(sb),A=a[sb.length-1],P=X.pivots(sb,2),St=X.structure(sb,P,2),ix=first(sb,Math.floor(T.opened/1000));
  if(T.fl.tp1){const q=P.filter(q=>q.k===(up?'L':'H')&&q.i>=ix&&q.i+2<=sb.length-1).pop();
   if(q&&!T.fl['tr'+sb[q.i].t]){const ns=q.p-sg*.15*A;if((ns-T.sl)*sg>=.2*R0&&(price-ns)*sg>=.3*A){T.fl['tr'+sb[q.i].t]=1;T.sl=ns;T.slAt=now;
    ev.push({k:'trail',m:`SL ni ${f(ns)} ga suring — oxirgi ${stf} ${up?'pastligi':'choʻqqisi'} ${f(q.p)} ${up?'ostiga':'ustiga'}. Himoyadagi foyda: ${(T.real+(1-T.part)*Rof(ns)).toFixed(2)}R.`})}}}
  const oe=St.ev.filter(e=>e.dir===-sg&&e.i>=ix).pop();
  if(oe&&!T.fl['o'+sb[oe.i].t]){T.fl['o'+sb[oe.i].t]=1;const cr=Rof(price);
   ev.push({k:'opp',m:cr>.3?`${stf} da teskari ${oe.type} (${f(oe.lvl)}): foyda bor — qolganini yoping yoki SL ni yaqinroq suring.`
    :cr>-.3?`${stf} da teskari ${oe.type} (${f(oe.lvl)}): setap kuchsizlandi — kirish narxi atrofida chiqishni oʻylang.`
    :`${stf} da teskari ${oe.type} (${f(oe.lvl)}): narx sizga qarshi. SL ni kutmasdan kichikroq zarar bilan chiqishni oʻylang.`})}
 }
 /* vaqt, sessiya va yangilik */
 const mins=(now-T.opened)/6e4,bR=Rof(T.best);
 if(T.st!=='closed'){
  if(!T.fl.time&&bR<.5&&mins>=(T.mode==='scalp'?20:240)){T.fl.time=1;ev.push({k:'time',m:T.mode==='scalp'?`${Math.round(mins)} daqiqa oʻtdi, savdo 0.5R ham bermadi — skalp ishlamayapti. Yopishni yoki SL ni qisqartirishni oʻylang.`:`${Math.round(mins/60)} soatdan beri harakat yoʻq — setap kuchini yoʻqotgan boʻlishi mumkin.`})}
  if(T.mode==='scalp'&&c.kzEnd&&!T.fl.kz){T.fl.kz=1;ev.push({k:'kz',m:'Kill zone tugadi — likvidlik kamayadi. Skalpni yoping yoki SL ni kirishga suring.'})}
  if(c.news&&c.news.m>=0&&c.news.m<=15&&!T.fl['n'+c.news.t]){T.fl['n'+c.news.t]=1;ev.push({k:'news',m:`${c.news.m} daqiqadan keyin ${(c.news.cur||'')+' '+(c.news.title||'muhim yangilik')}: SL ni kirishga suring yoki foydani oling.`.replace(/\s+/g,' ')})}
  if(c.fri&&!T.fl.wk){T.fl.wk=1;ev.push({k:'wk',m:'Juma kechasi: savdoni dam olish kunlariga qoldirmang — dushanba narx sakrashi (gap) mumkin.'})}
 }
 T.next=T.st==='closed'?'':T.fl.tp2?`Qolgan 20% ${f(last)} gacha. SL ${f(T.sl)} da.`
  :T.fl.tp1?`Qolgan yarmi ${f(T.t2!=null?T.t2:last)} gacha. SL ${f(T.sl)} da; yangi ${stf} ${up?'pastligi':'choʻqqisi'} hosil boʻlsa, SL ni uning ${up?'ostiga':'ustiga'} surish kerak.`
  :T.fl.be?`SL kirishda — zarar yoʻq. TP1 ${f(T.t1)} da yarmini yoping.`
  :`SL ${f(T.sl)} da. Narx ${f(T.e+sg*beR*R0)} (${beR}R) ga yetsa, SL ni kirishga suring. TP1 ${f(T.t1)} da yarmini yoping.`;
 return{T,ev,price,cur:Rof(price),bR};
}

/* «Keyin nima boʻladi»: impuls kuchi, oldindagi qarshi zona, olinmagan likvidlik, qayta kirish zonasi, ssenariy chegarasi. */
function next(dir,sb,price,o,closed){
 o=o||{};const f=o.fmt||(v=>String(+(+v).toFixed(5))),up=dir==='buy',sg=up?1:-1,n=sb?sb.length:0,stf=o.stf||'';
 if(n<20)return null;
 const a=X.atrA(sb),A=a[n-1],P=X.pivots(sb,2),St=X.structure(sb,P,2),F=X.fvgs(sb,a),L=[];
 const k=Math.min(6,n),lb=sb.slice(-k),wd=lb.filter(x=>(x.c-x.o)*sg>0).length,body=lb.reduce((s,x)=>s+Math.abs(x.c-x.o),0)/k;
 const mom=wd>=4&&body>=.4*A?'strong':wd<=2?'against':'weak';
 L.push(mom==='strong'?`Impuls kuchli: oxirgi ${k} ta ${stf} shamdan ${wd} tasi ${up?'yuqoriga':'pastga'} yopildi.`:mom==='against'?`Bosim teskari: oxirgi ${k} ta ${stf} shamdan ${k-wd} tasi qarshi tomonga yopildi.`:'Harakat sekinlashdi: shamlar kichik va ikki tomonga.');
 const opp=F.filter(z=>z.dir===-sg&&z.filled<0&&(up?z.bottom>price&&z.bottom-price<4*A:z.top<price&&price-z.top<4*A)).sort((x,y)=>up?x.bottom-y.bottom:y.top-x.top)[0];
 if(opp)L.push(`Oldinda qarshi zona: ${up?'bearish':'bullish'} FVG ${f(opp.bottom)}–${f(opp.top)} — u yerda sekinlashishi mumkin.`);
 const liq=(o.liq||[]).filter(q=>!q.swept&&(up?q.price>price:q.price<price)).map(q=>({p:q.price,lab:q.kind}));
 const pv=P.filter(q=>q.k===(up?'H':'L')&&(up?q.p>price:q.p<price)&&!sb.slice(q.i+1).some(x=>up?x.h>q.p:x.l<q.p)).map(q=>({p:q.p,lab:`${stf} ${up?'choʻqqisi':'pastligi'}`}));
 const tg=[...liq,...pv].sort((x,y)=>up?x.p-y.p:y.p-x.p).filter((t,i,arr)=>i===0||Math.abs(t.p-arr[i-1].p)>.3*A).slice(0,3);
 if(tg.length)L.push(`Keyingi maqsadlar (olinmagan likvidlik): ${tg.map(t=>`${f(t.p)} (${t.lab})`).join(', ')}.`);
 const rt=F.filter(z=>z.dir===sg&&z.filled<0&&(up?z.top<price:z.bottom>price)&&Math.abs(price-(z.top+z.bottom)/2)<5*A).pop();
 if(rt)L.push(`Narx qaytsa, qayta kirish zonasi: ${up?'bullish':'bearish'} FVG ${f(rt.bottom)}–${f(rt.top)}.`);
 const rg=X.dealing(sb,P);if(rg&&rg.high>rg.low){const pos=(price-rg.low)/(rg.high-rg.low);if(up&&pos>.8)L.push('Narx diapazonning yuqori qismida (premium): davom etishdan oldin pullback boʻlishi mumkin.');if(!up&&pos<.2)L.push('Narx diapazonning pastki qismida (discount): davom etishdan oldin pullback boʻlishi mumkin.')}
 const iv=P.filter(q=>q.k===(up?'L':'H')&&(up?q.p<price:q.p>price)).pop();
 if(iv)L.push(`Ssenariy buziladi: ${stf} shami ${f(iv.p)} dan ${up?'past':'yuqori'}da yopilsa.`);
 const le=St.ev[St.ev.length-1],turned=le&&le.dir===-sg&&n-1-le.i<=6;
 const rz=rt?`${f(rt.bottom)}–${f(rt.top)}`:'';
 const verdict=closed?(turned?'Struktura teskari buzildi — shu yoʻnalishda qayta kirmang, yangi setapni kuting.'
   :mom==='strong'&&!opp?`Trend davom etyapti${tg[0]?` (keyingi maqsad ${f(tg[0].p)})`:''}. Quvmang: qayta kirish uchun ${rz?`narx ${rz} zonaga`:'pullbackka'} qaytishi va tasdiqni kuting.`
   :mom==='against'?`Pullback ketyapti. ${rz?`${rz} zonada`:'Keyingi zonada'} yangi tasdiq chiqsa, qayta kirish mumkin.`
   :'Bozor muvozanatda — keyingi aniq setapni kuting.')
  :turned?'Ehtiyot: struktura teskari buzildi — trend almashishi mumkin, yangi savdoga shoshilmang.'
  :mom==='strong'&&!opp?`Davom ssenariysi ustun${tg[0]?`: keyingi maqsad ${f(tg[0].p)}`:''}.`
  :mom==='against'?'Pullback boshlangan: foydani himoya qiling.'
  :'Muvozanat: foydaning bir qismini olib, qolganini zararsiz (BE) ushlash maʼqul.';
 return{mom,lines:L,targets:tg,opp:opp?{lo:opp.bottom,hi:opp.top}:null,retest:rt?{lo:rt.bottom,hi:rt.top}:null,inval:iv?iv.p:null,verdict};
}

window.SCALP={build,manage,next,agg,ema,W,FIB};
})();


/* ===== assets/lab.js ===== */
/* AI treyding tahlilchisi — umumiy hisob moduli.
   Sayt, backtest (Web Worker) va Telegram bot (Node) bir xil kodni ishlatadi:
   instrumentlar, sessiyalar, konfluens bali, lot, robot statistikasi va backtest. */
(function(G){
'use strict';

const INS={
 XAUUSD:{n:'oltin',tv:'OANDA:XAUUSD',cs:100,pip:.1,q:'USD',cur:'USD',dp:2,rn:5,sp:0.25},
 XAGUSD:{n:'kumush',tv:'OANDA:XAGUSD',cs:5000,pip:.01,q:'USD',cur:'USD',dp:3,rn:.25,sp:0.025},
 EURUSD:{tv:'OANDA:EURUSD',cs:1e5,pip:1e-4,q:'USD',cur:'EUR, USD',dp:5,rn:.005,sp:0.0001},
 GBPUSD:{tv:'OANDA:GBPUSD',cs:1e5,pip:1e-4,q:'USD',cur:'GBP, USD',dp:5,rn:.005,sp:0.00015},
 AUDUSD:{tv:'OANDA:AUDUSD',cs:1e5,pip:1e-4,q:'USD',cur:'AUD, USD',dp:5,rn:.005,sp:0.00012},
 USDJPY:{tv:'OANDA:USDJPY',cs:1e5,pip:.01,q:'JPY',base:1,cur:'USD, JPY',dp:3,rn:.5,sp:0.012},
 USDCAD:{tv:'OANDA:USDCAD',cs:1e5,pip:1e-4,q:'CAD',base:1,cur:'USD, CAD',dp:5,rn:.005,sp:0.00016},
 USDCHF:{tv:'OANDA:USDCHF',cs:1e5,pip:1e-4,q:'CHF',base:1,cur:'USD, CHF',dp:5,rn:.005,sp:0.00016},
 GBPJPY:{tv:'OANDA:GBPJPY',cs:1e5,pip:.01,q:'JPY',cur:'GBP, JPY',dp:3,rn:.5,sp:0.03},
 EURJPY:{tv:'OANDA:EURJPY',cs:1e5,pip:.01,q:'JPY',cur:'EUR, JPY',dp:3,rn:.5,sp:0.02},
 BTCUSD:{n:'Bitcoin',tv:'BITSTAMP:BTCUSD',cs:1,pip:1,q:'USD',cur:'USD',dp:2,c:1,pt:1,rn:500,sp:15},
 ETHUSD:{n:'Ethereum',tv:'BITSTAMP:ETHUSD',cs:1,pip:1,q:'USD',cur:'USD',dp:2,c:1,pt:1,rn:25,sp:1},
 US30:{n:'Dow Jones index',tv:'OANDA:US30USD',cs:1,pip:1,q:'USD',cur:'USD',dp:1,pt:1,rn:100,sp:2},
 NAS100:{n:'Nasdaq 100 index',tv:'OANDA:NAS100USD',cs:1,pip:1,q:'USD',cur:'USD',dp:1,pt:1,rn:50,sp:1.5},
 CUSTOM:{tv:'',cs:1,pip:1e-4,q:'USD',cur:'',dp:5}
};
const TD={XAUUSD:'XAU/USD',XAGUSD:'XAG/USD',EURUSD:'EUR/USD',GBPUSD:'GBP/USD',AUDUSD:'AUD/USD',USDJPY:'USD/JPY',USDCAD:'USD/CAD',USDCHF:'USD/CHF',GBPJPY:'GBP/JPY',EURJPY:'EUR/JPY',BTCUSD:'BTC/USD',ETHUSD:'ETH/USD'};
/* WI — ishonch bali omillari (ball beradi); W — setap tuzilishi (ICT/SMC), faqat maʼlumot uchun koʻrsatiladi */
const WI=[['h1t','H1 trendi bilan bir yoʻnalishda',20],['bos','Trend davomi (BOS), qaytish emas',15],['mom','RSI momentum: BUY da ≥70, SELL da ≤30',15],['nfri','Juma emas',10]];
const W=[['htf','Katta taymfreym trendi mos',14],['shift','Kichik TF da CHoCH / BOS',12],['sweep','Likvidlik olingan (sweep)',12],['ob','Order block zonasi',10],['fvg','FVG (imbalans)',9],['pd','Premium / discount, OTE',9],['snr','Kuchli S/R darajasi',8],['crt','CRT modeli',4],['kz','Kill zone vaqti',6],['fund','Fundamental yoʻnalish mos',10],['rr','R:R kamida 1:2',6]];
const fmtN=(v,dp)=>{if(v==null||!Number.isFinite(+v))return'—';const p=(+v).toFixed(dp).split('.'),ng=p[0][0]==='-',i=(ng?p[0].slice(1):p[0]).replace(/\B(?=(\d{3})+(?!\d))/g,',');return(ng?'-':'')+i+(p[1]?'.'+p[1]:'')};

/* ---------- sessiyalar (New York vaqti boʻyicha) ---------- */
let NYF=null;try{NYF=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',hour:'numeric',minute:'numeric',hourCycle:'h23'})}catch(e){}
/* AQSh sharqiy vaqti: martning 2-yakshanbasi 02:00 dan noyabrning 1-yakshanbasi 02:00 gacha UTC−4, qolgan vaqtda UTC−5 */
function nyOff(ms){const y=new Date(ms).getUTCFullYear(),sun=(m,k)=>{const dw=new Date(Date.UTC(y,m,1)).getUTCDay();return 1+((7-dw)%7)+7*(k-1)};return ms>=Date.UTC(y,2,sun(2,2),7)&&ms<Date.UTC(y,10,sun(10,1),6)?-240:-300}
function nyAt(d){
 if(NYF){try{const p=NYF.formatToParts(d),g=k=>(p.find(x=>x.type===k)||{}).value,h=+g('hour'),m=+g('minute');if(Number.isFinite(h)&&Number.isFinite(m)&&g('weekday'))return{wd:g('weekday'),t:(h%24)*60+m}}catch(e){}}
 const x=new Date(d.getTime()+nyOff(d.getTime())*6e4);return{wd:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][x.getUTCDay()],t:x.getUTCHours()*60+x.getUTCMinutes()};
}
const sesKeyT=t=>t>=1200||t<120?'as':t<420?'lo':t<720?'ny':'x';
const SES={as:'Osiyo',lo:'London',ny:'New York',x:'Boshqa vaqt'};
function sesKey(ms){const p=nyAt(new Date(ms));return p?sesKeyT(p.t):'x'}
function sessAt(d,crypto){
 d=d||new Date();const p=nyAt(d);if(!p)return{kz:false,label:'—',closed:false,next:null,ny:'',key:'x',t:0,wd:''};
 const t=p.t,wd=p.wd;
 const closed=!crypto&&(wd==='Sat'||(wd==='Sun'&&t<1020)||(wd==='Fri'&&t>=1020));
 const z=[['London kill zone',120,300,1],['New York kill zone',420,600,1],['London close',600,720,0],['Osiyo sessiyasi',1200,1440,0]].find(x=>t>=x[1]&&t<x[2]);
 const sb=[[180,240],[600,660],[840,900]].some(x=>t>=x[0]&&t<x[1]);
 const kz=!closed&&(!!(z&&z[3])||sb);
 const label=closed?'Bozor yopiq (dam olish)':z?z[0]+(sb?' · Silver Bullet':''):sb?'Silver Bullet oynasi':'Sessiyalar oraligʻi';
 const nx=[[120,'London kill zone'],[420,'New York kill zone']].map(([a,n])=>({n,m:(((a-t)%1440)+1440)%1440||1440})).sort((a,b)=>a.m-b.m)[0];
 return{kz,label,closed,next:{n:nx.n,at:d.getTime()+nx.m*6e4},ny:String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'),key:sesKeyT(t),t,wd};
}
/* Kirish usuli (v2). Real maʼlumot: ishonch bali ≥75 boʻlgan setaplarda narx zonaga deyarli qaytmaydi, lekin kutmasdan
   bozor narxida kirish 3 ta alohida davrda ham musbat chiqdi (+0.40 / +0.14 / +0.11 R har savdoga). Shuning uchun:
   bal ≥75 → hozirgi narxda kirish, SL setapniki, TP1 = 2R, TP2 = 3R; bal <75 → zona oʻrtasiga limit (oldingidek). */
function entry(A,sc,price){
 const sg=A.dir==='buy'?1:-1;
 if(sc!=null&&sc>=75&&price!=null&&(price-A.sl)*sg>0){const R0=Math.abs(price-A.sl);return{e:price,market:true,sl:A.sl,t1:price+sg*2*R0,t2:price+sg*3*R0,mode:'market'}}
 const mk=A.state==='in'&&price!=null;return{e:mk?price:(A.el+A.eh)/2,market:mk,sl:A.sl,t1:A.t1,t2:A.t2,mode:mk?'in':'limit'};
}
/* Bozor yopiq payti (NY vaqti): dam olish kunlari, metallarda esa har kungi 17:15–18:00 tanaffusi ham.
   Twelve Data bu paytda ham deyarli harakatsiz "tekis" shamlar beradi — ular tuzilma va zonalarni buzadi, shuning uchun olib tashlanadi. */
function shut(sec,sym){const p=nyAt(new Date(sec*1000));if(!p)return false;const t=p.t,w=p.wd,met=/^XA[UG]/i.test(sym||'');
 if(w==='Sat')return true;if(w==='Fri')return t>=1035;if(w==='Sun')return t<(met?1080:1020);return met&&t>=1035&&t<1080}
function clean(bars,tf,sym,crypto){if(crypto||!Array.isArray(bars)||!bars.length)return bars;const out=bars.filter(b=>!(shut(b.t,sym)&&shut(b.t+tf-60,sym)));return out.length?out:bars}
/* Himoyalangan darajalar (intraday M15). 23 haftalik real XAU/USD sinovi koʻrsatdi: SL zonaga juda yaqin boʻlsa
   (1.5×ATR dan kam) koʻpincha shovqindan uriladi, struktura TP1 esa oʻrtacha 2.4R uzoqda edi va kam yetardi.
   Shuning uchun: SL kamida 1.5×ATR(14, M15), TP1 koʻpi bilan 2R; struktura nishoni TP2 boʻlib qoladi.
   Asl (struktura) darajalar A.g da saqlanadi — bal (RR sharti) aynan shular boʻyicha hisoblanadi. */
function guard(A,M,off){
 if(off||!A||A.dir==='none'||A.g||A.sl==null||A.t1==null||A.el==null||A.eh==null||!Array.isArray(M)||M.length<16)return A;
 const sg=A.dir==='buy'?1:-1,e=(A.el+A.eh)/2,n=M.length;let atr=0;
 for(let j=n-14;j<n;j++){const b=M[j],p=M[j-1];atr+=Math.max(b.h-b.l,Math.abs(b.h-p.c),Math.abs(b.l-p.c))}atr/=14;
 A.g={sl:A.sl,t1:A.t1,t2:A.t2};
 if(atr>0&&(e-A.sl)*sg<1.5*atr)A.sl=e-sg*1.5*atr;
 const R=Math.abs(e-A.sl),cap=e+sg*2*R;
 if((A.t1-cap)*sg>0){A.t2=A.t1;A.t1=cap}
 if(A.t2!=null&&(A.t2-A.t1)*sg<=0)A.t2=null;
 return A;
}
/* NY vaqtidagi daqiqani (0–1439) shu kunning haqiqiy vaqtiga aylantirish */
function nyToday(min,ref){
 ref=ref||new Date();const p=nyAt(ref);if(!p)return null;
 const base=ref.getTime()-p.t*6e4;let x=base+min*6e4;
 for(let k=0;k<2;k++){const q=nyAt(new Date(x));if(!q)break;const diff=(q.t-min+1440)%1440;if(!diff)break;x-=(diff>720?diff-1440:diff)*6e4}
 return x;
}

/* ---------- konfluens bali ---------- */
function scoreCore(A,o){
 o=o||{};if(!A||A.dir==='none')return null;
 const dir=A.dir,c={};
 for(const k of['htf','shift','sweep','ob','fvg','pd','snr','crt']){const x=(A.checks||{})[k]||{};c[k]={ok:!!x.ok,note:x.note||''}}
 const E=o.E!=null?o.E:(A.el+A.eh)/2,r=A.range;
 if(r&&r.high>r.low&&E){const pos=(E-r.low)/(r.high-r.low),ote=dir==='buy'?pos>=.21&&pos<=.38:pos>=.62&&pos<=.79;c.pd=pos<0||pos>1?{ok:false,note:'Kirish narxi diapazondan tashqarida'}:{ok:dir==='buy'?pos<.5:pos>.5,note:`Kirish diapazonning ${Math.round(pos*100)}% qismida — ${pos<.5?'discount':'premium'}${ote?', OTE ichida':''}`}}
 c.kz={ok:!!(o.kz&&o.kz.kz),note:o.kz?o.kz.label:''};
 c.fund=o.fund||{ok:false,na:true,note:'Fundamental hisobga olinmadi — bal texnik shartlardan hisoblandi.'};
 let rr=o.rr1;
 if(rr===undefined){const g=A.g||A,R=g.sl!=null?Math.abs(E-g.sl):0;rr=R>0&&g.t1!=null?(g.t1-E)*(dir==='buy'?1:-1)/R:null}
 c.rr={ok:rr!=null&&rr>=2,note:rr!=null?`TP1 gacha 1:${rr.toFixed(2)}`:'Hisoblanmadi'};
 /* v2 ishonch bali: faqat real maʼlumotda 3 ta alohida davrda natijani yaxshilagan omillar ball beradi.
    ICT/SMC bandlari (yuqoridagi c) setapni tuzadi va koʻrsatiladi, lekin ball bermaydi — ularning natijaga taʼsiri isbotlanmadi. */
 const x=A.x||{},up=dir==='buy',wd=o.kz&&o.kz.wd;
 c.h1t=x.e20==null||x.e50==null?{ok:false,na:true,note:'H1 maʼlumoti yetarli emas'}:{ok:up?x.e20>x.e50:x.e20<x.e50,note:`H1: EMA20 ${x.e20.toFixed(2)} ${x.e20>x.e50?'>':'<'} EMA50 ${x.e50.toFixed(2)}`};
 c.bos={ok:!/CHoCH/.test(A.model||''),note:/CHoCH/.test(A.model||'')?'CHoCH — trenddan qaytish (tarixda zaifroq)':'BOS — trend davom etmoqda'};
 c.mom=x.rsi==null?{ok:false,na:true,note:'RSI hisoblanmadi'}:{ok:up?x.rsi>=70:x.rsi<=30,note:`M15 RSI ${x.rsi.toFixed(1)}`};
 c.nfri={ok:wd?wd!=='Fri':true,na:!wd,note:wd==='Fri'?'Juma — tarixda natija yomonroq':wd?'Juma emas':'Kun nomaʼlum'};
 let sc=30+WI.reduce((a,[k,,w])=>a+(c[k].ok&&!c[k].na?w:0),0);
 const gate=o.gate||null;if(gate)sc=Math.min(sc,50);
 return{sc,c,gate,v:2};
}

/* ---------- lot ---------- */
function lotCore(E,SL,T1,T2,o){
 o=o||{};const bal=o.bal,rp=o.rp,cs0=o.cs,add=Math.max(0,o.add||0),q=o.q;
 const r={E,SL,T1,T2,ok:false};
 if(!(E>0&&SL>0)||E===SL){r.msg='Kirish va stop-loss narxini kiriting.';return r}
 r.dir=SL<E?'buy':'sell';r.dist=Math.abs(E-SL);
 if(!(q>0)){r.msg=o.qmsg||'Valyuta kursi nomaʼlum.';return r}
 if(!(cs0>0)){r.msg='1 lot hajmini kiriting.';return r}
 if(!(bal>0&&rp>0)){r.msg='Balans va risk foizini kiriting.';return r}
 const vpl=cs0*q,risk=bal*rp/100,raw=risk/((r.dist+add)*vpl);
 let lot=Math.floor(raw/0.01+1e-9)*0.01;r.min=lot<0.01;if(r.min)lot=0.01;
 Object.assign(r,{lot,raw,risk,vpl,bal,real:lot*(r.dist+add)*vpl,ok:true});
 const s=r.dir==='buy'?1:-1;
 if(T1!=null){r.rr1=(T1-r.E)*s/r.dist;r.p1=(T1-r.E)*s*lot*vpl}
 if(T2!=null){r.rr2=(T2-r.E)*s/r.dist;r.p2=(T2-r.E)*s*lot*vpl}
 return r;
}
/* 1 lotning 1 narx birligidagi qiymati (USD) — kurs kerak boʻlmagan juftliklar uchun */
function vplOf(key,price){const I=INS[key];if(!I)return null;if(I.q==='USD')return I.cs;if(I.base&&price>0)return I.cs/price;return null}

/* ---------- robot statistikasi: har setap virtual savdo sifatida ---------- */
const EXPM={scalp:[30,240],swing:[480,4320]};
function mkRec(o){
 const mode=o.src==='scalp'?'scalp':'swing',mk=!!o.market;
 return{sv:2,id:Math.floor(o.t).toString(36)+Math.random().toString(36).slice(2,6),key:o.key,src:o.src,sym:o.sym,tds:o.tds||null,dir:o.dir,
  e:o.e,sl0:o.sl,sl:o.sl,t1:o.t1,t2:o.t2==null?null:o.t2,t3:o.t3==null?null:o.t3,sc:o.sc==null?null:o.sc,scm:o.sc==null?null:o.sc,
  model:o.model||'',dp:o.dp==null?2:o.dp,t:o.t,created:o.t,opened:mk?o.t:null,ses:sesKey(o.t),kz:!!o.kz,mode,st:mk?'open':'pending',
  sp:o.sp>0?+o.sp:null,fl:{},part:0,real:0,R:null,res:null,lt:0};
}
/* Spred xarajati (R da): savdo yopilganda bir marta ayirib qoʻyiladi. Eski backtest va jurnal spredni hisobga olmagan edi —
   skalpda u stopning 5–25% ini tashkil qiladi va «+0.10R» ni deyarli 0 ga aylantiradi. */
function chargeCost(rec){
 if(!rec||rec.st!=='closed'||rec.R==null||rec.cs!=null)return;
 const R0=Math.abs(rec.e-rec.sl0),sp=rec.sp>0?+rec.sp:((INS[rec.sym]||{}).sp||0);
 if(R0>0&&sp>0){const c=sp/R0;rec.cs=Math.round(c*1000)/1000;rec.R=Math.round((rec.R-c)*100)/100}else rec.cs=0;
}
function advance(rec,bars,o){
 if(!rec||rec.st==='closed'||!bars||bars.length<2)return false;
 const X=G.SCALP;if(!X)return false;
 let r=null;try{r=X.manage(rec,{bars,tf:o.tf,sb:o.sb||bars,stf:o.stf||'',now:o.now,fmt:v=>String(v)})}catch(e){r=null}
 if(!r)return false;
 const T=r.T;
 for(const k of['st','sl','slAt','opened','lt','fl','part','real','best','worst','R','res','exit','xt'])if(T[k]!==undefined)rec[k]=T[k];
 const[pm0,om0]=EXPM[rec.mode]||EXPM.swing,pm=rec.pm||pm0,om=rec.om||om0;
 if(rec.st==='pending'&&o.now-rec.created>pm*6e4){rec.st='closed';rec.res='exp';rec.R=null;rec.xt=o.now}
 else if(rec.st==='open'&&rec.opened&&o.now-rec.opened>om*6e4){
  const s=rec.dir==='buy'?1:-1,R0=Math.abs(rec.e-rec.sl0),R=rec.real+(1-rec.part)*(r.price-rec.e)*s/R0;
  rec.st='closed';rec.R=Math.round(R*100)/100;rec.res='time';rec.exit=r.price;rec.xt=o.now}
 if(rec.res==='skip')rec.R=null;
 chargeCost(rec);
 return true;
}
const bucket=r=>r.sv!==2?'eski':r.scm==null?'—':r.scm>=90?'90+':r.scm>=75?'75–89':r.scm>=60?'60–74':'60 dan past';
/* Tasodifiy kirishda TP1 ga yetish ehtimoli: narx tasodifiy yursa, −1R ga tegmasdan oldin +a R ga yetish ehtimoli 1/(1+a);
   +b R da stop kirishga surilsa (b<a) — b/((1+b)·a). Haqiqiy TP1 shu chegaradan qanchalik yuqori boʻlsa, afzallik shunchalik katta. */
const rand1=r=>{const R0=Math.abs(r.e-r.sl0),a=r.t1!=null&&R0>0?Math.abs(r.t1-r.e)/R0:0;if(!(a>0))return null;const b=r.be!=null?+r.be:(r.mode==='scalp'?1.5:1);return b>0&&b<a?b/((1+b)*a):1/(1+a)};
const erfc=x=>{const z=Math.abs(x),t=1/(1+.5*z),y=t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277)))))))));return x>=0?y:2-y};
const pOne=t=>.5*erfc(t/Math.SQRT2);   /* bir tomonlama p: natija tasodifan shunchalik yaxshi chiqish ehtimoli */
function aggr(a){
 const d=a.filter(r=>r.st==='closed'&&r.R!=null),w=d.filter(r=>(r.fl&&r.fl.tp1)||r.res==='tp2').length,sum=d.reduce((s,r)=>s+r.R,0);
 const m=d.length?sum/d.length:0,sd=d.length>1?Math.sqrt(d.reduce((s,r)=>s+(r.R-m)**2,0)/(d.length-1)):0,t=sd>0?m/(sd/Math.sqrt(d.length)):null;
 const bs=d.map(rand1).filter(x=>x!=null),base=bs.length?bs.reduce((s,x)=>s+x,0)/bs.length:null;
 return{n:a.length,done:d.length,miss:a.filter(r=>r.res==='skip'||r.res==='exp').length,open:a.filter(r=>r.st!=='closed').length,
  win:d.length?w/d.length:null,base,t,p:t==null?null:pOne(t),avg:d.length?sum/d.length:null,sum,plus:d.filter(r=>r.R>.05).length,minus:d.filter(r=>r.R<-.05).length,
  ent:a.filter(r=>r.opened).length,pend:a.filter(r=>r.st==='pending').length,live:a.filter(r=>r.st==='open').length,skip:a.filter(r=>r.res==='skip').length,exp:a.filter(r=>r.res==='exp').length,nod:a.filter(r=>r.res==='nodata').length};
}
function summary(recs){
 const all=(recs||[]).filter(Boolean),grp=fn=>{const m={};for(const r of all){const k=fn(r);(m[k]=m[k]||[]).push(r)}const o={};for(const k in m)o[k]=aggr(m[k]);return o};
 const seq=all.filter(r=>r.st==='closed'&&r.R!=null).sort((a,b)=>(a.xt||0)-(b.xt||0));
 let eq=0,pk=0,dd=0,run=0,streak=0,cs=0;const curve=[];for(const r of seq){eq+=r.R;pk=Math.max(pk,eq);dd=Math.max(dd,pk-eq);curve.push([r.xt,+eq.toFixed(2)]);if(r.R<-.05){run++;streak=Math.max(streak,run)}else run=0;cs+=r.cs||0}
 return{all:aggr(all),dd:+dd.toFixed(2),streak,cs:+cs.toFixed(2),curve,byB:grp(bucket),byS:grp(r=>r.ses||'x'),bySrc:grp(r=>r.src),byModel:grp(r=>(r.model||'—').replace(/\s*\+\s*/g,' + '))};
}

/* ---------- Aniqlik: shu turdagi setaplar tarixda TP1 ga qanchalik yetgan ----------
   Ball — strategiyalar chek-roʻyxati, foiz emas. Aniqlik — haqiqiy natijadan: setap stopga tegmasdan TP1 ga yetish ehtimoli.
   Manba: sayt robotining oʻz kodi bilan yurgizilgan tarixiy sinov (spreddan keyin). Har guruh alohida, chunki robotning qoidalari
   oltinda tanlangan va boshqa instrumentlarda ustunlik koʻrinmadi (v40):
     swing:gold — XAUUSD M15, 2026-yil 18-may … 18-dekabr (304 savdo);  swing:crypto — BTCUSD + ETHUSD M15, 26-may … 20-dekabr (829 savdo);
     swing:fx — EURUSD M15, 15-iyul … 19-dekabr (242 savdo);  scalp / weak — XAUUSD M1 (v35 / v34).
     Kirish turi: mkt — bozor narxida (bal ≥75), lim — zonaga limit (bal <75): limit bilan kirishlar hamma instrumentda zarar berdi.
   n — kirilgan savdolar, h — TP1 ga yetgani, s — stopga tekkani, R — jami sof R, Q — R² yigʻindisi,
   B — tasodifiy kirishda TP1 ga yetish ehtimollari yigʻindisi (har setapning oʻz geometriyasi boʻyicha),
   Rw / Rl — TP1 ga yetgan / yetmagan savdolarning R yigʻindisi (zararsizlik chegarasi shulardan hisoblanadi). */
const PRIOR={
 scalp:{n:128,h:63,s:64,R:16.58,Q:202.87,B:57.66,Rw:88.05,Rl:-71.47},
 weak:{n:175,h:69,s:106,R:-15.93,Q:288.61,B:74.58,Rw:103.27,Rl:-119.2},
 'swing:gold:mkt':{n:244,h:70,s:108,R:40.18,Q:437.99,B:61.26,Rw:147.23,Rl:-107.05},
 'swing:gold:lim':{n:60,h:20,s:33,R:-3.28,Q:94.37,B:19.79,Rw:30.68,Rl:-33.96},
 'swing:crypto:mkt':{n:640,h:159,s:313,R:7.3,Q:1082.62,B:160.16,Rw:330.06,Rl:-322.76},
 'swing:crypto:lim':{n:189,h:54,s:117,R:-49.83,Q:287.98,B:63.26,Rw:81.18,Rl:-131.01},
 'swing:fx:mkt':{n:192,h:43,s:95,R:-14.01,Q:304.83,B:48.67,Rw:86.22,Rl:-100.23},
 'swing:fx:lim':{n:50,h:14,s:23,R:-9.2,Q:66.89,B:15.88,Rw:19.8,Rl:-29}
};
const accWin=r=>!!((r.fl&&r.fl.tp1)||r.res==='tp2');
/* sinf: oltin, kripto (BTC/ETH), fx (faqat EUR/USD) — shularda tarixiy sinov bor. Qolgan instrumentlar har biri alohida sinf:
   ularda tarixiy sinov yoʻq, aniqlik faqat tasodifiy bazadan va robotning jonli savdolaridan hisoblanadi. */
const accCls=sym=>sym==null||sym==='XAUUSD'?'gold':sym==='EURUSD'?'fx':INS[sym]&&INS[sym].c?'crypto':String(sym);
const accKey=(mode,cls,mkt)=>mode==='scalp'?(cls==='gold'?'scalp':'scalp:'+cls):'swing:'+cls+':'+(mkt===false?'lim':'mkt');
/* live — robot yozuvlari (faqat spreddan keyingi, ya'ni cs bor yopilganlari): tarixiy sinovga qoʻshilib, belgi oʻzi yangilanib boradi.
   Qaytaradi: sig → natija. sig = {e, sl, t1, mode:'scalp'|'swing', sym?, mkt?, weak?}. Natija: p — aniqlik (0..1), lo/hi — taxminiy oraliq (tarixiy sinov boʻlmasa null),
   rand — tasodifiy kirishda shu geometriyada ehtimol, edge — tarixiy ustunlik, avg — oʻrtacha sof R, pv — natija tasodif boʻlish ehtimoli,
   be — zararsizlik chegarasi (shu guruhda TP1 ga yetish ulushi qanchadan oshsa oʻrtacha natija musbat), W / L — oʻrtacha gʻalaba / zarar (R),
   g — daraja (A isbotlangan, B umidli, C noaniq, D zarar), k — guruh kaliti, cls — instrument sinfi. */
function accMk(live){
 const P={};for(const k in PRIOR)P[k]=Object.assign({},PRIOR[k],{ln:0});
 const ZERO=()=>({n:0,h:0,s:0,R:0,Q:0,B:0,Rw:0,Rl:0,ln:0});
 for(const r of live||[]){
  if(!r||r.st!=='closed'||r.R==null||!r.opened||r.cs==null||r.res==='nodata')continue;
  const k=accKey(r.mode==='scalp'?'scalp':'swing',accCls(r.sym),r.opened===r.created),b=rand1(r);if(b==null)continue;
  const x=P[k]||(P[k]=ZERO()),w=accWin(r);
  x.n++;x.h+=w?1:0;x.s+=r.res==='sl'&&!w?1:0;x.R+=r.R;x.Q+=r.R*r.R;x.B+=b;if(w)x.Rw+=r.R;else x.Rl+=r.R;x.ln++;
 }
 /* daraja: A — 150+ savdoda tasodifdan ishonchli ustun (p<0.5%: qoidalar shu maʼlumotda tanlangani uchun qattiq chegara) va foyda bor;
    B — foyda bor, lekin hali isbotlanmagan; C — foyda ≈0 yoki savdo kam (<30); D — zarar */
 const stat=k=>{const x=P[k]||ZERO(),n=x.n,avg=n?x.R/n:0,sd=n>1?Math.sqrt(Math.max(0,(x.Q-n*avg*avg)/(n-1))):0,t=sd>0?avg/(sd/Math.sqrt(n)):0,pv=n?pOne(t):1;
  return{n,avg,t,pv,g:k==='weak'?'D':n<30?'C':avg<-.05?'D':avg>.05?(n>=150&&pv<.005?'A':'B'):'C'}};
 const bev=x=>{if(!(x.h>0&&x.n>x.h))return{be:null,W:null,L:null};const W=x.Rw/x.h,L=-x.Rl/(x.n-x.h);return W>0&&L>0?{be:L/(W+L),W,L}:{be:null,W:null,L:null}};
 const f=sig=>{
  if(!sig||!(sig.e>0)||!(sig.t1>0)||!(sig.sl>0)||sig.e===sig.sl)return null;
  const cls=accCls(sig.sym),mode=sig.mode==='scalp'?'scalp':'swing',k=sig.weak?'weak':accKey(mode,cls,sig.mkt),x=P[k]||ZERO(),n=x.n,hn=(PRIOR[k]||{n:0}).n;
  const b0=rand1({e:sig.e,sl0:sig.sl,t1:sig.t1,be:sig.be,mode:mode==='swing'?'swing':'scalp'}),a=Math.abs(sig.t1-sig.e)/Math.abs(sig.e-sig.sl),st=stat(k);
  if(!n){const p=Math.min(.95,Math.max(.03,b0!=null?b0:.3));return{p,lo:null,hi:null,n:0,hn:0,ln:0,a,rand:p,edge:0,avg:0,t:0,pv:1,g:'C',grp:k,k,cls,w:0,ph:0,ps:0,be:null,W:null,L:null}}
  const bp=x.B/n,ph=x.h/n,edge=ph-bp,w=n/(n+Math.max(hn,100));
  /* tasodifiy baza (bu setapning TP1 masofasi) + tarixiy ustunlikning bir qismi: qoidalar shu maʼlumotda tanlangani uchun boshida yarmi,
     jonli savdolar qoʻshilgani sari ulush oshadi */
  const p=Math.min(.95,Math.max(.03,(b0!=null?b0:bp)+w*edge)),se=Math.sqrt(ph*(1-ph)/n),bv=bev(x);
  return{p,lo:Math.max(0,p-1.96*se),hi:Math.min(1,p+1.96*se),n,hn,ln:x.ln,a,rand:b0!=null?b0:bp,edge,avg:st.avg,t:st.t,pv:st.pv,g:st.g,grp:k,k,cls,w,ph,ps:x.s/n,be:bv.be,W:bv.W,L:bv.L};
 };
 /* jadval uchun: har guruhning umumiy koʻrsatkichlari (tarixiy sinovi borlar + jonli savdo toʻplagan guruhlar) */
 f.pool=()=>Object.keys(P).filter(k=>P[k].n>0).map(k=>{const x=P[k],bv=bev(x);return Object.assign({k,ln:x.ln,ph:x.h/x.n,ps:x.s/x.n,base:x.B/x.n,be:bv.be,W:bv.W,L:bv.L},stat(k))});
 return f;
}

/* ---------- backtest: oʻtgan shamlarda qadam-baqadam yurish ---------- */
function tail(a,k){return a.length>k?a.slice(a.length-k):a}
function walkIntra(o){
 const S=G.SMC,X=G.SCALP,M=clean(o.M15,900,o.sym,o.crypto),H1=clean(o.H1,3600,o.sym,o.crypto),H4=clean(o.H4,14400,o.sym,o.crypto),fmt=o.fmt||(v=>String(v)),recs=[],byKey=new Map();
 const n=M.length,from=Math.max(120,o.from||0);let j1=-1,j4=-1,lastP=0;
 for(let i=from;i<n;i++){
  const Tc=M[i].t+900,now=Tc*1000;
  while(j1+1<H1.length&&H1[j1+1].t+3600<=Tc)j1++;
  while(j4+1<H4.length&&H4[j4+1].t+14400<=Tc)j4++;
  const m=M.slice(Math.max(0,i+1-300),i+1);
  const e1=j1>=0?H1[j1].t+3600:0,e4=j4>=0?H4[j4].t+14400:0;
  const h1=H1.slice(Math.max(0,j1+1-300),j1+1).concat(X.agg(m.filter(b=>b.t>=e1),60));
  const h4=H4.slice(Math.max(0,j4+1-200),j4+1).concat(X.agg(m.filter(b=>b.t>=e4),240));
  let A=null;try{A=guard(S.build(m,h1,h4,fmt),m,o.lv==='s')}catch(e){A=null}
  if(A&&A.dir!=='none'&&A.st!=null&&(A.state==='wait'||A.state==='in')){
   const kz=sessAt(new Date(now-1),o.crypto),key=A.dir+'|'+A.st;let rec=byKey.get(key);
   const R=scoreCore(A,{kz});
   if(!rec){const en=entry(A,R?R.sc:null,m[m.length-1].c);rec=mkRec({src:'intra',key,sym:o.sym,dir:A.dir,e:en.e,market:en.market,sl:en.sl,t1:en.t1,t2:en.t2,sc:R?R.sc:null,t:now-1,model:A.model,dp:o.dp,kz:kz.kz});
    if((rec.e-rec.sl0)*(A.dir==='buy'?1:-1)>0){recs.push(rec);byKey.set(key,rec)}}
   else if(rec.st==='pending'&&R&&R.sc>(rec.scm==null?-1:rec.scm))rec.scm=R.sc;
  }
  const live=recs.filter(r=>r.st!=='closed');
  if(live.length){const b=M.slice(Math.max(0,i-400),i+1);for(const r of live)advance(r,b,{tf:900,sb:b,stf:'M15',now})}
  if(o.onProg&&i-lastP>=50){lastP=i;o.onProg((i-from)/(n-from))}
 }
 return recs;
}
/* Juma kechqurun (NY 15:00 dan) yangi skalp ochilmaydi: hafta yopilishidan oldin likvidlik kam, dam olish kuni gap xavfi. Kripto — istisno. */
function scalpOff(d,crypto){if(crypto)return'';const p=nyAt(d);return p&&p.wd==='Fri'&&p.t>=900?'Juma kechqurun — hafta yopilishidan oldin yangi skalp ochilmaydi.':''}
function walkScalp(o){
 const X=G.SCALP,M1=clean(o.M1,60,o.sym,o.crypto),M15=clean(o.M15,900,o.sym,o.crypto),fmt=o.fmt||(v=>String(v)),recs=[],byKey=new Map(),spr=+o.spread>0?+o.spread:((INS[o.sym]||{}).sp||0);
 const n=M1.length,from=Math.max(200,o.from||0);let j=-1,lastP=0;
 for(let i=from;i<=n;i++){
  const m1=M1.slice(Math.max(0,i-600),i),T=m1[m1.length-1].t,Tc=T+60,now=Tc*1000;
  while(j+1<M15.length&&M15[j+1].t+900<=Tc)j++;
  const e15=j>=0?M15[j].t+900:0;
  const m15=M15.slice(Math.max(0,j+1-300),j+1).concat(X.agg(m1.filter(b=>b.t>=e15),15));
  const kz=sessAt(new Date(now-1),o.crypto);
  let r=null;try{r=X.build(m1,m15,{fmt,rn:o.rn,spread:spr,kz:kz.kz,kzLabel:kz.label})}catch(e){r=null}
  if(r&&r.dir!=='none'&&r.e!=null&&(r.state==='go'||r.state==='pending')&&r.choch&&r.fib&&!scalpOff(new Date(now-1),o.crypto)){
   const key=r.dir+'|'+r.fib.t0+'|'+r.choch.t2;
   if(!byKey.has(key)){const mk=r.state==='go',e=mk?r.price:r.e;
    if((e-r.sl)*(r.dir==='buy'?1:-1)>0){const rec=mkRec({src:'scalp',key,sym:o.sym,dir:r.dir,e,market:mk,sl:r.sl,t1:r.t1,t2:r.t2,t3:r.t3,sc:r.score,t:now-1,model:r.model,dp:o.dp,kz:kz.kz,sp:spr});recs.push(rec);byKey.set(key,rec)}}
  }
  const live=recs.filter(x=>x.st!=='closed');
  if(live.length){const b=tail(m1,400),sb=X.agg(m1,5);for(const x of live)advance(x,b,{tf:60,sb,stf:'M5',now})}
  if(o.onProg&&i-lastP>=100){lastP=i;o.onProg((i-from)/(n+1-from))}
 }
 return recs;
}

G.LAB={INS,TD,W,WI,entry,SES,fmtN,nyAt,sesKey,sessAt,shut,clean,guard,nyToday,scoreCore,lotCore,vplOf,mkRec,advance,summary,bucket,accMk,accCls,PRIOR,walkIntra,walkScalp,scalpOff};
})(typeof window!=='undefined'?window:typeof self!=='undefined'?self:globalThis);


/* ===== bot/core.js ===== */
/* AI treyding tahlilchisi — Telegram bot yadrosi.
   Google Apps Scriptʼda har daqiqada ishlaydi (bot/gas.js orqali), sinov uchun Nodeʼda ham.
   Sayt bilan bir xil robotlar: engine.js (SMC/ICT), scalp.js (Fibonacci OTE skalp), lab.js (bal, lot, sessiya).
   E (muhit): get(url), post(url,obj) -> {code,text}; now(); load(); save(s); sig(k[,v]); cget(k); cput(k,v,sek); b64(s); log(m). */
var AITT=(function(){
'use strict';
const W=typeof window!=='undefined'?window:globalThis;
const IV={M1:'1min',M15:'15min',H1:'1h',H4:'4h'},OUT={M1:600,M15:500,H1:400,H4:260},PER={M1:60,M15:900,H1:3600,H4:14400};
const MON=['yan','fev','mar','apr','may','iyn','iyl','avg','sen','okt','noy','dek'],WDN={Mon:'Dushanba',Tue:'Seshanba',Wed:'Chorshanba',Thu:'Payshanba',Fri:'Juma',Sat:'Shanba',Sun:'Yakshanba'};
const D=d=>d==='buy'?'BUY':d==='sell'?'SELL':'—';
const SST={wait:'OTE ga qaytishi kutilmoqda',zone:'narx OTE zonasida',go:'kirish',pending:'limit order',late:'kech qoldi',invalid:'bekor boʻldi'};

function cfgOf(E,raw){
 raw=String(raw||'').trim();if(!raw)return null;
 try{const j=JSON.parse(E.b64(raw.replace(/^AITT1:/,'')));return j&&j.v===1&&j.td&&j.tg&&j.code?j:null}catch(e){return null}
}

function run(E,raw){
 const L=W.LAB,SMC=W.SMC,SC=W.SCALP,C=cfgOf(E,raw);
 if(!L||!SMC||!SC){E.log('Robot kodi yuklanmadi.');return{ok:false,why:'code'}}
 if(!C){E.log('AITT_BOT sozlamasi yoʻq yoki notoʻgʻri — saytdagi «Kalit matnini nusxalash» bilan qayta oling.');return{ok:false,why:'cfg'}}
 const now=E.now(),S=E.load()||{};
 S.sent=S.sent||{};S.tr=S.tr||[];S.ov=S.ov||{};S.st=S.st||{};S.day=S.day||{};S.cnt=S.cnt||{};
 const TG='https://api.telegram.org/bot'+C.tg,out=[];
 const send=t=>{if(!S.chat)return false;let r=null;try{r=E.post(TG+'/sendMessage',{chat_id:S.chat,text:t,disable_web_page_preview:true})}catch(e){r=null}out.push(t);return!!(r&&r.code===200)};
 const AC=L.accMk?L.accMk([]):null;
 /* Aniqlik: shu turdagi setaplarning tarixiy TP1 ulushi (ball bilan bogʻliq emas, kafolat emas) */
 const GT={A:'isbotlangan',B:'umidli, isbotlanmagan',C:'noaniq — ustunlik isbotlanmagan',D:'zaif — tarixda zarar bergan, oʻtkazib yuboring'};
 const acA=(e,sl,t1,mode,sy,mkt)=>AC?AC({e,sl,t1,mode,sym:sy,mkt}):null;
 /* tarixda ustunligi koʻrinmagan (C, D) setaplar Telegramga yuborilmaydi — faqat «hammasi» yoqilgan boʻlsa (saytdagi sozlama, kalit matniga qoʻshiladi) */
 const held=a=>!C.all&&!!a&&(a.g==='C'||a.g==='D');
 const acL=a=>a?(a.n?`🎯 Aniqlik ≈${Math.round(a.p*100)}% · daraja ${a.g} (${GT[a.g]}) — shu turdagi setaplar tarixda TP1 ga shuncha yetgan: ${a.n} savdo, spreddan keyin. Tasodifiy kirishda ≈${Math.round(a.rand*100)}%${a.be!=null?`, zararsiz boʻlish uchun ≈${Math.round(a.be*100)}%`:''}. Kafolat emas.`:`🎯 Aniqlik ≈${Math.round(a.p*100)}% · daraja ${a.g} (${GT[a.g]}) — bu instrument uchun tarixiy sinov yoʻq, foiz faqat tasodifiy kirishdan hisoblangan. Kafolat emas.`):'';
 const sym=()=>L.TD[S.ov.sym]?S.ov.sym:L.TD[C.sym]?C.sym:'XAUUSD';
 const syms=()=>{const a=[sym()];for(const k of(C.syms||[]))if(L.TD[k]&&a.indexOf(k)<0)a.push(k);return a.slice(0,3)};
 const bal=()=>+S.ov.bal>0?+S.ov.bal:+C.bal||0,rk=()=>+S.ov.risk>0?+S.ov.risk:+C.risk||1,srk=()=>+S.ov.srisk>0?+S.ov.srisk:+C.srisk||rk();
 const thr=()=>+C.thr||90,sthr=()=>Math.min(80,+C.sthr||75),usc=C.acct==='USC';
 const fm=(v,k)=>L.fmtN(v,(L.INS[k]||{dp:2}).dp);
 const money=v=>(v<0?'−':'')+(usc?'':'$')+Math.abs(v).toFixed(2)+(usc?' USC':'');
 let tzf=null;try{tzf=new Intl.DateTimeFormat('en-GB',{timeZone:C.tz||'UTC',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}catch(e){tzf=null}
 const hm=ms=>{if(tzf){try{return tzf.format(new Date(ms))}catch(e){}}const d=new Date(ms);return String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0')+' UTC'};
 const dayKey=ms=>new Date(ms).toISOString().slice(0,10),today=dayKey(now);
 if(S.day.d!==today)S.day={d:today,n:0};
 const cap=+C.cap>0?+C.cap:400;

 /* ---------- Twelve Data (kesh bilan: har sham yopilganda bir marta) ---------- */
 const stale=(tf,at,gap)=>Math.floor((now/1000-20)/PER[tf])>Math.floor((at/1000-20)/PER[tf])&&now-at>=(gap||0);
 function bars(k,tf,gap){const b=bars0(k,tf,gap);return b&&L.clean?L.clean(b,PER[tf],k):b}
 function bars0(k,tf,gap){
  const s=L.TD[k];if(!s)return null;const ck='b|'+s+'|'+tf,c=E.cget(ck);
  const have=c&&Array.isArray(c.b)?c.b.map(x=>({t:x[0],o:x[1],h:x[2],l:x[3],c:x[4]})):null;
  if(have&&!stale(tf,c.at,gap))return have;
  if((S.tdStop||0)>now||S.day.n>=cap)return have;
  let r=null;try{r=E.get('https://api.twelvedata.com/time_series?symbol='+encodeURIComponent(s)+'&interval='+IV[tf]+'&outputsize='+OUT[tf]+'&timezone=UTC&apikey='+encodeURIComponent(C.td))}catch(e){r=null}
  S.day.n++;
  let j=null;try{j=r&&JSON.parse(r.text)}catch(e){j=null}
  if(!r||r.code!==200||!j||j.status==='error'||!Array.isArray(j.values)){
   const m=String(j&&j.message||'');
   if(/credits|limit/i.test(m)||(r&&r.code===429)||(j&&+j.code===429))S.tdStop=/day|daily|kun/i.test(m)?Date.UTC(+today.slice(0,4),+today.slice(5,7)-1,+today.slice(8,10)+1):now+65e3;
   E.log('Twelve Data: '+(j&&j.code?j.code+' ':'')+(m?m.slice(0,120):'javob yoʻq'));return have;
  }
  const b=j.values.map(v=>{const t=Date.parse(String(v.datetime).replace(' ','T')+'Z')/1000;return[t,+v.open,+v.high,+v.low,+v.close]}).filter(x=>x.every(Number.isFinite)).sort((a,b2)=>a[0]-b2[0]);
  if(b.length<20)return have;
  E.cput(ck,{at:now,b},21600);
  return b.map(x=>({t:x[0],o:x[1],h:x[2],l:x[3],c:x[4]}));
 }

 /* ---------- yordamchi matnlar ---------- */
 function lotOf(k,E0,SL,T1,T2,rp,add){
  const I=L.INS[k];if(!I)return null;const q=I.q==='USD'?1:I.base?1/E0:0;if(!q)return null;
  const r=L.lotCore(E0,SL,T1,T2,{bal:bal(),rp,cs:I.cs,q,add});return r.ok?r:null;
 }
 function help(){return['Buyruqlar:','/holat — robotlar va kuzatilayotgan savdolar','/reja — bugungi reja','/kirdim — oxirgi signalni savdo sifatida kuzatish','/yopdim — kuzatishni toʻxtatish','/savdolar — kuzatilayotgan savdolar','/balans 1500 · /risk 1 · /instrument EURUSD','/pauza · /davom — signallarni toʻxtatish va yoqish','','Signallar texnik tahlil asosida, moliyaviy maslahat emas. Kirishdan oldin narxni brokerda tekshiring.'].join('\n')}
 function trendOf(A,tf){let e=null;for(const x of(A.structure||[]))if(x.tf===tf)e=x;return e?e.dir:'range'}
 const arr=d=>d==='bullish'?'↑':d==='bearish'?'↓':'↔';

 /* ---------- intraday (M15) ---------- */
 function intra(k,alerts){
  const M=bars(k,'M15'),H1=bars(k,'H1'),H4=bars(k,'H4');if(!M||!H1||!H4)return null;
  const I=L.INS[k],f=v=>fm(v,k);let A=null;try{A=L.guard?L.guard(SMC.build(M,H1,H4,f),M):SMC.build(M,H1,H4,f)}catch(e){A=null}
  if(!A)return null;A.sym=k;
  const se=L.sessAt(new Date(now),!!I.c),R=A.dir!=='none'?L.scoreCore(A,{kz:se}):null;
  const pc=M[M.length-2];
  S.st[k]={at:now,dir:A.dir,sc:R?R.sc:null,state:A.state,el:A.el,eh:A.eh,sl:A.sl,t1:A.t1,t2:A.t2,px:A.price,pc:pc.c,pt:pc.t,wait:A.wait||'',model:A.model||''};
  if(alerts&&R&&!S.paused&&(A.state==='wait'||A.state==='in')&&A.st!=null){
   const key='i|'+k+'|'+A.dir+'|'+A.st,E0=(A.el+A.eh)/2;
   if(R.sc>=thr()&&!S.sent[key]){
    S.sent[key]=now;const a0=acA(E0,A.sl,A.t1,'swing',k,A.state==='in');
    if(held(a0)){S.sent['h'+key]=now;E.log(`${k}: signal yuborilmadi — ustunligi isbotlanmagan (daraja ${a0.g}).`)}else{const lo=lotOf(k,E0,A.sl,A.t1,A.t2,rk(),0),rr=Math.abs(A.t1-E0)/Math.abs(E0-A.sl);
    send([`🔔 ${k} ${D(A.dir)} — bal ${R.sc}/100 (Intraday M15)`,acL(a0),`Kirish zonasi: ${f(A.el)}–${f(A.eh)} (limit ${f(E0)})`,`SL: ${f(A.sl)} · TP1: ${f(A.t1)} (1:${rr.toFixed(1)}) · TP2: ${f(A.t2)}`,lo?`Lot: ${lo.lot.toFixed(2)} (balans ${money(bal())}, risk ${rk()}%)`:'',A.model?`Model: ${A.model}`:'',`Narx hozir: ${f(A.price)} · ${hm(now)}`,'Kirsangiz: /kirdim — bot savdoni kuzatadi.'].filter(Boolean).join('\n'));
    S.last={src:'intra',sym:k,dir:A.dir,e:E0,sl:A.sl,t1:A.t1,t2:A.t2,t3:null,mode:'swing',lim:A.state!=='in',at:now,sc:R.sc,lot:lo?lo.lot:null}}
   }else if(A.state==='in'&&S.sent[key]&&!S.sent['h'+key]&&!S.sent['z'+key]){S.sent['z'+key]=now;send(`📍 ${k}: narx kirish zonasida (${f(A.el)}–${f(A.eh)}). M5 da tasdiq (CHoCH) kuting.`)}
  }
  return A;
 }

 /* ---------- skalp (M1/M5) ---------- */
 function scalp(k){
  const m1=bars(k,'M1',105e3),m15=bars(k,'M15');if(!m1||!m15)return null;
  const I=L.INS[k],f=v=>fm(v,k),se=L.sessAt(new Date(now),!!I.c);let r=null;
  try{r=SC.build(m1,m15,{fmt:f,rn:I.rn,spread:+C.spr||0,kz:se.kz,kzLabel:se.label})}catch(e){r=null}
  if(!r)return null;
  S.sc={at:now,sym:k,dir:r.dir,state:r.state,score:r.score,e:r.e,sl:r.sl,t1:r.t1,t2:r.t2,t3:r.t3,px:r.price,pt:m1[m1.length-1].t};
  if(!S.paused&&r.dir!=='none'&&(r.state==='go'||r.state==='pending')&&r.score>=sthr()&&r.choch&&r.fib){
   const key='s|'+k+'|'+r.dir+'|'+r.fib.t0+'|'+r.choch.t2,busy=S.tr.some(t=>t.st!=='closed'&&t.sym===k&&t.mode==='scalp'&&t.dir===r.dir);
   if(!busy&&!S.sent[key]){
    S.sent[key]=now;const go=r.state==='go',a1=acA(go?r.price:r.e,r.sl,r.t1,'scalp',k,go);
    if(held(a1)){E.log(`${k}: skalp signal yuborilmadi — ustunligi isbotlanmagan (daraja ${a1.g}).`)}else{const lo=lotOf(k,r.e,r.sl,r.t1,r.t2,srk(),+C.spr||0);
    send([`⚡ ${go?'KIRISH':'LIMIT'} ${k} ${D(r.dir)} — skalp, bal ${r.score}/100`,acL(a1),`${go?'Kirish':'Limit order'}: ${f(r.e)}${go?'':' (narx qaytsa ochiladi)'}`,`SL: ${f(r.sl)} · TP1: ${f(r.t1)} · TP2: ${f(r.t2)} · TP3: ${f(r.t3)}`,lo?`Lot: ${lo.lot.toFixed(2)} (risk ${srk()}%)`:'',r.model?`Model: ${r.model}`:'',`Narx hozir: ${f(r.price)} · ${hm(now)} — kirishdan oldin brokerdagi narxni tekshiring.`,'Kirsangiz: /kirdim'].filter(Boolean).join('\n'));
    S.last={src:'scalp',sym:k,dir:r.dir,e:go?r.price:r.e,sl:r.sl,t1:r.t1,t2:r.t2,t3:r.t3,mode:'scalp',lim:!go,at:now,sc:r.score,lot:lo?lo.lot:null}}
   }
  }
  return r;
 }

 /* ---------- kuzatilayotgan savdolar ---------- */
 function trades(){
  for(const T of S.tr){
   if(T.st==='closed')continue;const sc=T.mode==='scalp',b=bars(T.sym,sc?'M1':'M15',sc?50e3:0);if(!b||b.length<5)continue;
   const f=v=>fm(v,T.sym);let r=null;
   try{r=SC.manage(T,{bars:b,tf:sc?60:900,sb:sc?SC.agg(b,5):b,stf:sc?'M5':'M15',now,fmt:f})}catch(e){r=null}
   if(!r)continue;
   for(const k of['st','sl','slAt','opened','lt','fl','part','real','best','worst','R','res','exit','xt','next'])if(r.T[k]!==undefined)T[k]=r.T[k];
   for(const ev of r.ev)send(`${T.sym} ${D(T.dir)}: ${ev.m}`);
   if(T.st==='closed'&&!T.said){T.said=1;if(T.res!=='skip')send(`✅ ${T.sym} ${D(T.dir)} yopildi: ${T.R>=0?'+':''}${(+T.R||0).toFixed(2)}R. Saytdagi jurnalga ham yozib qoʻying.`)}
  }
  S.tr=S.tr.filter(t=>t.st!=='closed'||now-(t.xt||now)<36e5).slice(-6);
 }

 /* ---------- bugungi reja ---------- */
 function plan(k){
  const A=intra(k,false);if(!A)return`${k}: maʼlumot hali yoʻq (Twelve Data). Birozdan keyin /reja deb yozing.`;
  const f=v=>fm(v,k),h4=trendOf(A,'H4'),h1=trendOf(A,'H1'),m15=trendOf(A,'M15'),p=L.nyAt(new Date(now));
  const bias=h4===h1&&h4!=='range'?`${h4==='bullish'?'BUY':'SELL'} ustun`:'aniq emas — faqat eng kuchli setapni oling';
  const NM={'PDH':'Kechagi high','PDL':'Kechagi low','Asia H':'Osiyo high','Asia L':'Osiyo low'};
  const lv=(A.liq||[]).filter(q=>NM[q.kind]).map(q=>`• ${NM[q.kind]} ${f(q.price)}${q.swept?' (olingan ✓)':''}`);
  const r=A.range,pos=r&&r.high>r.low?(A.price-r.low)/(r.high-r.low):null;
  const lo=L.nyToday(120,new Date(now)),lz=L.nyToday(300,new Date(now)),no=L.nyToday(420,new Date(now)),nz=L.nyToday(600,new Date(now));
  const d=new Date(now);
  return[`☀️ Bugungi reja — ${k} (${d.getUTCDate()}-${MON[d.getUTCMonth()]}, ${WDN[p&&p.wd]||''})`,`Yoʻnalish: ${bias} (H4 ${arr(h4)}, H1 ${arr(h1)}, M15 ${arr(m15)})`,lv.length?'Muhim darajalar:\n'+lv.join('\n'):'',
   `Narx: ${f(A.price)}${pos!=null?` — kunlik diapazonning ${Math.round(pos*100)}% (${pos>.5?'premium':'discount'})`:''}`,
   lo&&no?`Sessiyalar: London KZ ${hm(lo)}–${hm(lz)} · New York KZ ${hm(no)}–${hm(nz)}`:'',
   A.dir!=='none'?`Robot: ${D(A.dir)} setap — zona ${f(A.el)}–${f(A.eh)}, SL ${f(A.sl)}, TP1 ${f(A.t1)}`:`Robot: ${A.wait||'hozir setap yoʻq'}`,
   `Qoida: har savdoda ${rk()}% risk, ketma-ket 2 ta stopdan keyin bugun toʻxtang.`].filter(Boolean).join('\n');
 }
 function status(){
  const k=sym(),a=S.st[k],s=S.sc,f=v=>fm(v,k),L1=[`📊 Holat — ${k}${S.paused?' (signallar toʻxtatilgan)':''}`];
  L1.push(a?(a.dir!=='none'?`Intraday: ${D(a.dir)}, bal ${a.sc}, ${a.state==='in'?'narx zonada':'zonaga qaytishi kutilmoqda'} (${f(a.el)}–${f(a.eh)}, SL ${f(a.sl)})`:`Intraday: ${a.wait||'setap yoʻq'}`)+` · ${hm(a.at)}`:'Intraday: hali tahlil qilinmadi.');
  L1.push(s&&s.sym===k?(s.dir!=='none'?`Skalp: ${D(s.dir)} — ${SST[s.state]||s.state}, bal ${s.score}`:'Skalp: setap yoʻq')+` · ${hm(s.at)}`:C.scalp?'Skalp: kill zone vaqtida ishlaydi.':'Skalp: oʻchiq.');
  for(const x of syms().slice(1)){const b=S.st[x];if(b)L1.push(`${x}: ${b.dir!=='none'?D(b.dir)+', bal '+b.sc:'setap yoʻq'}`)}
  const op=S.tr.filter(t=>t.st!=='closed');L1.push(op.length?`Kuzatilmoqda: ${op.map(t=>`${t.sym} ${D(t.dir)} (${t.st==='pending'?'limit':'ochiq'})`).join(', ')}`:'Kuzatilayotgan savdo yoʻq.');
  L1.push(`Balans ${money(bal())}, risk ${rk()}% · bugun ${S.day.n} ta Twelve Data soʻrovi (chegara ${cap}).`);
  return L1.join('\n');
 }

 /* ---------- Telegram buyruqlari ---------- */
 function commands(){
  let r=null;try{r=E.get(TG+'/getUpdates?timeout=0&allowed_updates=%5B%22message%22%5D&offset='+((S.off||0)+1))}catch(e){r=null}
  let j=null;try{j=r&&JSON.parse(r.text)}catch(e){j=null}
  if(!j||!j.ok||!Array.isArray(j.result)){if(r&&r.code===401)E.log('Telegram tokeni notoʻgʻri.');return}
  for(const u of j.result){
   S.off=Math.max(S.off||0,u.update_id||0);const m=u.message;if(!m||!m.chat||typeof m.text!=='string')continue;
   const t=m.text.trim(),id=m.chat.id;
   if(!S.chat){if(t.toUpperCase().replace(/\s+/g,'').indexOf(String(C.code).toUpperCase())>=0&&m.chat.type==='private'){S.chat=id;send(`Ulandi ✅\nRobot ${sym()} ni kuzatadi: intraday setap bal ${thr()}+ boʻlsa, skalp bal ${sthr()}+ boʻlsa xabar keladi${C.win==='all'?' (ish kuni davomida)':' (kill zone atrofida)'}. ${C.brief==='off'?'':C.brief==='ny'?'Har kuni New York sessiyasi oldidan ertalabki reja keladi.':'Har kuni London sessiyasi oldidan ertalabki reja keladi.'}\n\n`+help())}continue}
   if(id!==S.chat)continue;
   const a=t.split(/\s+/),c=a[0].toLowerCase().replace(/@.*$/,''),v=a[1];
   if(c==='/start'||c==='/yordam'||c==='/help')send(help());
   else if(c==='/holat'||c==='/status')send(status());
   else if(c==='/reja')send(plan(sym()));
   else if(c==='/pauza'){S.paused=true;send('Signallar toʻxtatildi. Kuzatilayotgan savdolar boʻyicha xabarlar davom etadi. Qayta yoqish: /davom')}
   else if(c==='/davom'){S.paused=false;send('Signallar yoqildi.')}
   else if(c==='/balans'){const x=parseFloat(String(v||'').replace(',','.'));if(x>0){S.ov.bal=x;send(`Balans: ${money(x)}. Lot shunga qarab hisoblanadi.`)}else send('Masalan: /balans 1500')}
   else if(c==='/risk'){const x=parseFloat(String(v||'').replace(',','.'));if(x>0&&x<=10){S.ov.risk=x;S.ov.srisk=x;send(`Risk: har savdoda ${x}%.`)}else send('Masalan: /risk 1 (0.1 dan 10 gacha)')}
   else if(c==='/instrument'){const k=String(v||'').toUpperCase();if(L.TD[k]){S.ov.sym=k;send(`Endi ${k} kuzatiladi.`)}else send('Masalan: /instrument XAUUSD. Mavjud: '+Object.keys(L.TD).join(', '))}
   else if(c==='/kirdim'){const x=S.last;
    if(!x||now-x.at>3*36e5)send('Oxirgi 3 soatda signal yoʻq. Kuzatish uchun signal kelgach /kirdim deb yozing.');
    else if(S.tr.some(q=>q.st!=='closed'&&q.sym===x.sym&&q.dir===x.dir&&Math.abs(q.e-x.e)<1e-9))send('Bu savdo allaqachon kuzatilmoqda.');
    else{S.tr.push({id:now.toString(36),sym:x.sym,dir:x.dir,e:x.e,sl0:x.sl,sl:x.sl,t1:x.t1,t2:x.t2,t3:x.t3,mode:x.mode,created:now,opened:x.lim?null:now,st:x.lim?'pending':'open',fl:{},part:0,real:0,lt:0});
     send(`👀 Kuzatilmoqda: ${x.sym} ${D(x.dir)} ${fm(x.e,x.sym)}${x.lim?' (limit order)':''}, SL ${fm(x.sl,x.sym)}. TP1, breakeven, SL va teskari signal boʻlsa yozaman. Toʻxtatish: /yopdim`)}}
   else if(c==='/yopdim'){const n=S.tr.filter(q=>q.st!=='closed').length;S.tr=[];send(n?`Kuzatish toʻxtatildi (${n} ta savdo).`:'Kuzatilayotgan savdo yoʻq edi.')}
   else if(c==='/savdolar'){const op=S.tr.filter(q=>q.st!=='closed');send(op.length?op.map(q=>`${q.sym} ${D(q.dir)} ${fm(q.e,q.sym)} · SL ${fm(q.sl,q.sym)} · ${q.st==='pending'?'limit kutilmoqda':'ochiq'}${q.next?'\n'+q.next:''}`).join('\n\n'):'Kuzatilayotgan savdo yoʻq.')}
   else send('Tushunmadim. /yordam — buyruqlar roʻyxati.');
  }
 }

 /* ---------- MT5 uchun signal matni ---------- */
 function signal(k){
  const a=S.st[k],s=S.sc&&S.sc.sym===k?S.sc:null,f=v=>v==null||!Number.isFinite(+v)?'':String(+(+v).toFixed((L.INS[k]||{dp:2}).dp));
  const lines=['v=1','sym='+k,'t='+Math.floor(now/1000)];
  if(a){lines.push('px='+f(a.px),'pc='+f(a.pc),'pt='+a.pt,'idir='+(a.dir||'none'),'isc='+(a.sc==null?'':a.sc),'ist='+(a.state||''),'iel='+f(a.el),'ieh='+f(a.eh),'isl='+f(a.sl),'it1='+f(a.t1),'it2='+f(a.t2),'iat='+Math.floor(a.at/1000))}
  if(s){lines.push('sdir='+(s.dir||'none'),'ssc='+(s.score==null?'':s.score),'sst='+(s.state||''),'se='+f(s.e),'ssl='+f(s.sl),'st1='+f(s.t1),'st2='+f(s.t2),'st3='+f(s.t3),'spx='+f(s.px),'spt='+s.pt,'sat='+Math.floor(s.at/1000))}
  return lines.join('\n');
 }

 /* ---------- asosiy qadam ---------- */
 commands();
 if(S.chat){
  const k=sym(),I=L.INS[k],se=L.sessAt(new Date(now),!!I.c),kzw=se.t>=90&&se.t<330||se.t>=390&&se.t<630;
  const act=!se.closed&&(C.win==='all'||kzw);
  trades();
  if(act){for(const x of syms())intra(x,true)}
  if(act&&C.scalp!==false&&kzw&&!se.closed)scalp(k);
  const bw=C.brief==='ny'?[360,420]:C.brief==='off'||C.brief===false?null:[60,120];
  if(bw&&!se.closed&&se.t>=bw[0]&&se.t<bw[1]&&S.brief!==today){S.brief=today;send(plan(k))}
  if(act||S.tr.some(t=>t.st!=='closed'))for(const x of syms())if(S.st[x])E.sig(x,signal(x));
 }
 const ks=Object.keys(S.sent).sort((a,b)=>S.sent[b]-S.sent[a]);ks.forEach((key,i)=>{if(i>=120||now-S.sent[key]>2*864e5)delete S.sent[key]});
 for(const t of S.tr)if(t.next&&t.next.length>300)t.next=t.next.slice(0,300);
 E.save(S);
 return{ok:true,sent:out,chat:!!S.chat,req:S.day.n};
}
return{run,cfgOf};
})();


/* ===== bot/gas.js ===== */
/* ---------- Google Apps Script ulanishi ----------
   1) ornatish() — bir marta ishga tushiring: har daqiqalik jadval yaratiladi.
   2) tick() — jadval chaqiradi: Telegram buyruqlari, setaplar, savdo kuzatuvi.
   3) doGet() — MT5 koʻrsatkichi uchun signal (Web app sifatida joylansa).
   4) sinov() — botga sinov xabari. toxtatish() — jadvalni oʻchirish. */
function aittRaw_(){var e=typeof AITT_BOT_CFG!=='undefined'?String(AITT_BOT_CFG):'',p=PropertiesService.getScriptProperties().getProperty('AITT_BOT')||'',ok=function(x){try{var j=JSON.parse(Utilities.newBlob(Utilities.base64Decode(x.trim().replace(/^AITT1:/,''))).getDataAsString('UTF-8'));return!!(j&&j.v===1&&j.td&&j.tg&&j.code)}catch(z){return false}};if(e&&ok(e))return e;if(p&&ok(p))return p;return e||p}
function aittEnv_(){
  var P=PropertiesService.getScriptProperties(),CA=CacheService.getScriptCache();
  function fetch_(u,o){var r=UrlFetchApp.fetch(u,Object.assign({muteHttpExceptions:true,followRedirects:true},o||{}));return{code:r.getResponseCode(),text:r.getContentText()}}
  return{
    get:function(u){return fetch_(u)},
    post:function(u,o){return fetch_(u,{method:'post',contentType:'application/json',payload:JSON.stringify(o)})},
    now:function(){return Date.now()},
    load:function(){var n=+(P.getProperty('S_n')||0),j='';for(var i=0;i<n;i++)j+=P.getProperty('S_'+i)||'';try{return j?JSON.parse(j):{}}catch(e){return{}}},
    save:function(s){var j=JSON.stringify(s),o={},n=Math.ceil(j.length/8000)||1;for(var i=0;i<n;i++)o['S_'+i]=j.slice(i*8000,(i+1)*8000);o.S_n=String(n);P.setProperties(o)},
    sig:function(k,v){if(v===undefined)return P.getProperty('G_'+k);P.setProperty('G_'+k,v)},
    cget:function(k){var v=CA.get(k);if(!v)return null;try{return JSON.parse(v)}catch(e){return null}},
    cput:function(k,v,t){try{CA.put(k,JSON.stringify(v),t||21600)}catch(e){}},
    b64:function(s){return Utilities.newBlob(Utilities.base64Decode(s)).getDataAsString('UTF-8')},
    log:function(m){console.log(m)}
  };
}
function tick(){
  var lock=LockService.getScriptLock();if(!lock.tryLock(2000))return;
  try{var r=AITT.run(aittEnv_(),aittRaw_());if(r&&r.sent&&r.sent.length)console.log('Yuborildi: '+r.sent.length+' ta xabar')}
  finally{lock.releaseLock()}
}
function ornatish(){
  var raw=aittRaw_();
  if(!raw)throw new Error('Kodda bot sozlamasi yoʻq. Saytda bot tokenini kiritib, «Bot kodini nusxalash» bilan kodni qayta oling.');
  if(!AITT.cfgOf(aittEnv_(),raw))throw new Error('AITT_BOT matni notoʻgʻri. Saytdan qayta nusxalang va toʻliq joylang.');
  ScriptApp.getProjectTriggers().forEach(function(t){if(t.getHandlerFunction()==='tick')ScriptApp.deleteTrigger(t)});
  ScriptApp.newTrigger('tick').timeBased().everyMinutes(1).create();
  tick();
  console.log('Tayyor ✅ Bot har daqiqada ishlaydi. Endi Telegramʼda botingizga saytdagi kodni yuboring.');
}
function toxtatish(){
  ScriptApp.getProjectTriggers().forEach(function(t){if(t.getHandlerFunction()==='tick')ScriptApp.deleteTrigger(t)});
  console.log('Bot toʻxtatildi. Qayta yoqish: ornatish');
}
function sinov(){
  var E=aittEnv_(),S=E.load(),C=AITT.cfgOf(E,aittRaw_());
  if(!C)throw new Error('AITT_BOT topilmadi yoki notoʻgʻri.');
  if(!S.chat){console.log('Bot hali ulanmagan: Telegramʼda botingizga kodni yuboring ('+C.code+'), bir daqiqadan keyin qayta urinib koʻring.');return}
  var r=E.post('https://api.telegram.org/bot'+C.tg+'/sendMessage',{chat_id:S.chat,text:'Sinov xabari ✅ Bot ishlayapti.'});
  console.log(r.code===200?'Yuborildi.':'Telegram javobi: '+r.code);
}
function doGet(e){
  var p=(e&&e.parameter)||{},E=aittEnv_(),C=AITT.cfgOf(E,aittRaw_());
  var ok=C&&String(p.k||'').toUpperCase()===String(C.code).toUpperCase();
  var txt=ok?(E.sig(String(p.s||'XAUUSD').toUpperCase().replace(/[^A-Z0-9]/g,''))||'v=1\nerr=nodata'):'v=1\nerr=key';
  return ContentService.createTextOutput(txt).setMimeType(ContentService.MimeType.TEXT);
}


/* ===== bot/auth.js ===== */
/* ---------- Kirish va qurilmalararo sinxronlash (Google Apps Script Web app) ----------
   • Faqat taklif qilingan emailga 6 xonali kod yuboriladi (egasining Gmailʼidan); boshqa email kira olmaydi.
   • Ixtiyoriy 2-bosqich: Authenticator ilovasi (TOTP, RFC 6238).
   • Har foydalanuvchining maʼlumoti egasining Google Driveʼida alohida faylda; sessiya 30 kun.
   • Egasi — skript egasi (yoki OWNER_EMAIL xususiyati). Faqat egasi taklif qiladi va olib tashlaydi. */
var AUTH=(function(){
'use strict';
const P=()=>PropertiesService.getScriptProperties(),CA=()=>CacheService.getScriptCache(),now=()=>Date.now();
const hx=b=>b.map(x=>((x+256)%256).toString(16).padStart(2,'0')).join('');
const sha=s=>hx(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(s),Utilities.Charset.UTF_8));
const rnd=()=>sha(Utilities.getUuid()+'|'+Utilities.getUuid()+'|'+now());
const em=s=>{s=String(s||'').trim().toLowerCase();return /^[^\s@<>()",;]{1,64}@[a-z0-9.-]{1,253}\.[a-z]{2,}$/.test(s)?s:''};
const J=v=>{try{return v?JSON.parse(v):null}catch(e){return null}};
const SITE='https://primeta-design.github.io/Ai-trading-website/';

/* ---------- foydalanuvchilar ---------- */
function owner(){return em(P().getProperty('OWNER_EMAIL'))||em(Session.getEffectiveUser().getEmail())}
function user(e){
 if(!e)return null;const u=J(P().getProperty('AU_'+e));if(u)return u;
 if(e===owner()){const o={email:e,role:'owner',inv:now()};P().setProperty('AU_'+e,JSON.stringify(o));return o}
 return null;
}
const save=u=>P().setProperty('AU_'+u.email,JSON.stringify(u));
function all(){const ps=P().getProperties(),o=[];for(const k in ps)if(k.indexOf('AU_')===0){const u=J(ps[k]);if(u)o.push(u)}const w=owner();if(w&&!o.some(u=>u.email===w))o.push(user(w));return o}
function sessOf(e){const ps=P().getProperties(),o=[];for(const k in ps)if(k.indexOf('AS_')===0){const s=J(ps[k]);if(s&&s.email===e)o.push({k,s})}return o}

/* ---------- sessiya ---------- */
function sess(tok){
 if(typeof tok!=='string'||tok.length<40)return null;
 const k='AS_'+sha(tok),s=J(P().getProperty(k));if(!s)return null;
 if(s.exp<now()){P().deleteProperty(k);return null}
 const u=user(s.email);if(!u){P().deleteProperty(k);return null}
 if(s.exp-now()<20*864e5){s.exp=now()+30*864e5;P().setProperty(k,JSON.stringify(s))}
 return{k,s,u};
}
function open(u,dev){
 const tok=rnd()+rnd().slice(0,24),s={email:u.email,exp:now()+30*864e5,dev:String(dev||'').slice(0,80),at:now()};
 P().setProperty('AS_'+sha(tok),JSON.stringify(s));u.seen=now();save(u);
 return{ok:true,tok,email:u.email,role:u.role,totp:!!u.totp,exp:s.exp};
}

/* ---------- email kodi ---------- */
function mail(to,subject,text,html){MailApp.sendEmail({to,subject,body:text,htmlBody:html,name:'AI treyding tahlilchisi'})}
const box=(title,inner)=>`<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #dbe1ee;border-radius:14px"><h2 style="margin:0 0 12px;color:#1240e0">${title}</h2>${inner}<p style="color:#525d75;font-size:13px;margin-top:20px">AI treyding tahlilchisi · moliyaviy maslahat emas</p></div>`;
function sendCode(e){
 const u=user(e);if(!u)return{ok:false,err:'not_invited'};
 const c=CA(),n=+(c.get('AR_'+e)||0),g=+(c.get('AR_all')||0);
 if(n>=8||g>=60)return{ok:false,err:'rate'};
 const code=String(parseInt(sha(Utilities.getUuid()+now()).slice(0,10),16)%1000000).padStart(6,'0');
 c.put('AC_'+e,JSON.stringify({h:sha(code+'|'+e),exp:now()+6e5,n:0}),600);
 mail(e,`Kirish kodi: ${code} — AI treyding tahlilchisi`,
  `Kirish kodingiz: ${code}\n\nKod 10 daqiqa amal qiladi. Uni hech kimga aytmang.\nAgar siz soʻramagan boʻlsangiz, bu xatni eʼtiborsiz qoldiring.`,
  box('Kirish kodi',`<p style="font-size:34px;letter-spacing:8px;font-weight:bold;margin:8px 0">${code}</p><p>Kod 10 daqiqa amal qiladi. Uni hech kimga aytmang.</p><p style="color:#525d75">Agar siz soʻramagan boʻlsangiz, bu xatni eʼtiborsiz qoldiring.</p>`));
 c.put('AR_'+e,String(n+1),3600);c.put('AR_all',String(g+1),3600);
 return{ok:true};
}
function verify(e,code,dev){
 const c=CA(),o=J(c.get('AC_'+e));if(!o||o.exp<now())return{ok:false,err:'expired'};
 if(o.n>=5){c.remove('AC_'+e);return{ok:false,err:'tries'}}
 if(sha(String(code||'').replace(/\D/g,'')+'|'+e)!==o.h){o.n++;c.put('AC_'+e,JSON.stringify(o),600);return{ok:false,err:'wrong',left:5-o.n}}
 c.remove('AC_'+e);const u=user(e);if(!u)return{ok:false,err:'not_invited'};
 if(u.totp){const t=rnd();c.put('AT_'+t,JSON.stringify({e,dev,n:0}),600);return{ok:true,need:'totp',ticket:t}}
 return open(u,dev);
}
function verify2(t,code){
 const c=CA(),k='AT_'+String(t||'').slice(0,80),o=J(c.get(k));if(!o)return{ok:false,err:'expired'};
 const u=user(o.e);if(!u||!u.totp){c.remove(k);return{ok:false,err:'expired'}}
 if(!totpOk(u.totp,code)){o.n++;if(o.n>=5)c.remove(k);else c.put(k,JSON.stringify(o),600);return{ok:false,err:'wrong',left:5-o.n}}
 c.remove(k);return open(u,o.dev);
}

/* ---------- Authenticator (TOTP) ---------- */
const B32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32(bytes){let bits=0,v=0,o='';for(const x of bytes){v=((v<<8)|((x+256)%256))&0xffff;bits+=8;while(bits>=5){o+=B32[(v>>>(bits-5))&31];bits-=5}}if(bits>0)o+=B32[(v<<(5-bits))&31];return o}
function unb32(s){s=String(s||'').toUpperCase().replace(/[^A-Z2-7]/g,'');let bits=0,v=0;const o=[];for(const ch of s){v=((v<<5)|B32.indexOf(ch))&0xffff;bits+=5;if(bits>=8){o.push((v>>>(bits-8))&255);bits-=8}}return o}
const sb=x=>x>127?x-256:x;
function hotp(key,ctr){
 const m=[];for(let i=7;i>=0;i--){m[i]=ctr%256;ctr=Math.floor(ctr/256)}
 const h=Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_1,m.map(sb),key.map(sb)).map(x=>(x+256)%256),o=h[19]&15;
 return String((((h[o]&127)*16777216)+(h[o+1]<<16)+(h[o+2]<<8)+h[o+3])%1000000).padStart(6,'0');
}
function totpOk(sec,code,t){code=String(code||'').replace(/\D/g,'');if(code.length!==6)return false;const k=unb32(sec),s=Math.floor((t||now())/30000);for(const d of[0,-1,1])if(hotp(k,s+d)===code)return true;return false}
function totpInit(u){
 const raw=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,Utilities.getUuid()+Utilities.getUuid(),Utilities.Charset.UTF_8).slice(0,20),sec=b32(raw);
 u.tpend=sec;save(u);
 return{ok:true,secret:sec,uri:`otpauth://totp/${encodeURIComponent('AI treyding:'+u.email)}?secret=${sec}&issuer=${encodeURIComponent('AI treyding')}&digits=6&period=30`};
}
function totpOn(u,code){if(!u.tpend)return{ok:false,err:'expired'};if(!totpOk(u.tpend,code))return{ok:false,err:'wrong'};u.totp=u.tpend;delete u.tpend;save(u);return{ok:true,totp:true}}
function totpOff(u,code){if(!u.totp)return{ok:true,totp:false};if(!totpOk(u.totp,code))return{ok:false,err:'wrong'};delete u.totp;save(u);return{ok:true,totp:false}}

/* ---------- maʼlumot (Google Drive, har foydalanuvchiga bitta fayl) ---------- */
function folder(){
 const id=P().getProperty('AD_folder');if(id){try{return DriveApp.getFolderById(id)}catch(e){}}
 const f=DriveApp.createFolder('AI treyding — sinxron maʼlumot');P().setProperty('AD_folder',f.getId());return f;
}
function file(u,make){
 if(u.fid){try{return DriveApp.getFileById(u.fid)}catch(e){}}
 if(!make)return null;
 const f=folder().createFile(sha(u.email).slice(0,24)+'.json',JSON.stringify({ver:0,data:null}),'application/json');u.fid=f.getId();save(u);return f;
}
function pull(u){const f=file(u,false);if(!f)return{ok:true,ver:0,data:null};const j=J(f.getBlob().getDataAsString());return{ok:true,ver:j&&j.ver||0,data:j&&j.data||null}}
function push(u,base,data){
 const cur=pull(u);if((+base||0)!==cur.ver)return{ok:false,err:'conflict',ver:cur.ver,data:cur.data};
 const s=JSON.stringify({ver:cur.ver+1,ts:now(),data});if(s.length>8e6)return{ok:false,err:'big'};
 file(u,true).setContent(s);return{ok:true,ver:cur.ver+1};
}

/* ---------- egasi: taklif, roʻyxat, olib tashlash ---------- */
function list(o){
 if(o.role!=='owner')return{ok:false,err:'forbidden'};
 const ps=P().getProperties(),cnt={};for(const k in ps)if(k.indexOf('AS_')===0){const s=J(ps[k]);if(s&&s.exp>now())cnt[s.email]=(cnt[s.email]||0)+1}
 return{ok:true,users:all().map(u=>({email:u.email,role:u.role,inv:u.inv||null,seen:u.seen||null,totp:!!u.totp,dev:cnt[u.email]||0})).sort((a,b)=>a.role===b.role?a.email.localeCompare(b.email):a.role==='owner'?-1:1)};
}
function invite(o,e,site){
 if(o.role!=='owner')return{ok:false,err:'forbidden'};e=em(e);if(!e)return{ok:false,err:'email'};
 let u=user(e);const fresh=!u;if(!u){u={email:e,role:'user',inv:now(),by:o.email};save(u)}
 const base=/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[\w\-./]*)?$/i.test(String(site||''))?String(site):SITE;
 let api='';try{api=ScriptApp.getService().getUrl()||''}catch(x){}
 const link=base+(base.indexOf('?')>=0?'&':'?')+(api?'api='+encodeURIComponent(api)+'&':'')+'e='+encodeURIComponent(e);
 mail(e,'Sizni AI treyding tahlilchisiga taklif qilishdi',
  `${o.email} sizni AI treyding tahlilchisiga taklif qildi.\n\nKirish: ${link}\nShu emailni (${e}) kiriting — pochtangizga 6 xonali kod keladi. Boshqa email bilan kirib boʻlmaydi.`,
  box('Taklif',`<p><b>${o.email}</b> sizni AI treyding tahlilchisiga taklif qildi.</p><p><a href="${link}" style="display:inline-block;padding:12px 18px;background:#1240e0;color:#fff;border-radius:10px;text-decoration:none;font-weight:bold">Saytni ochish</a></p><p>Shu emailni (<b>${e}</b>) kiriting — pochtangizga 6 xonali kod keladi. Boshqa email bilan kirib boʻlmaydi.</p>`));
 return{ok:true,fresh};
}
function remove(o,e){
 if(o.role!=='owner')return{ok:false,err:'forbidden'};e=em(e);if(!e)return{ok:false,err:'email'};
 if(e===owner())return{ok:false,err:'owner'};
 P().deleteProperty('AU_'+e);for(const x of sessOf(e))P().deleteProperty(x.k);
 return{ok:true};
}

/* ---------- yoʻnaltirish ---------- */
function lock(f){const l=LockService.getScriptLock();l.waitLock(20000);try{return f()}finally{l.releaseLock()}}
function route(q){
 q=q||{};const a=String(q.a||'');
 if(a==='hello')return{ok:true,v:1};
 if(a==='code'){const e=em(q.email);return e?lock(()=>sendCode(e)):{ok:false,err:'email'}}
 if(a==='verify'){const e=em(q.email);return e?lock(()=>verify(e,q.code,q.dev)):{ok:false,err:'email'}}
 if(a==='verify2')return lock(()=>verify2(q.ticket,q.code));
 const S=sess(q.tok);if(!S)return{ok:false,err:'auth'};const u=S.u;
 switch(a){
  case'me':return{ok:true,email:u.email,role:u.role,totp:!!u.totp,exp:S.s.exp};
  case'pull':return pull(u);
  case'push':return lock(()=>push(user(u.email),q.base,q.data));
  case'logout':P().deleteProperty(S.k);return{ok:true};
  case'users':return list(u);
  case'invite':return lock(()=>invite(u,q.email,q.site));
  case'remove':return lock(()=>remove(u,q.email));
  case'totp_init':return lock(()=>totpInit(user(u.email)));
  case'totp_on':return lock(()=>totpOn(user(u.email),q.code));
  case'totp_off':return lock(()=>totpOff(user(u.email),q.code));
 }
 return{ok:false,err:'unknown'};
}
return{route,owner,totpOk,hotp,b32,unb32};
})();

function doPost(e){
 let q={};try{q=JSON.parse((e&&e.postData&&e.postData.contents)||'{}')}catch(x){q={}}
 let r;try{r=AUTH.route(q)}catch(x){r={ok:false,err:'server',msg:String(x&&x.message||x).slice(0,200)}}
 return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function kirishniSinash(){
 const o=AUTH.owner();
 if(!o)throw new Error('Egasi emaili aniqlanmadi. Script properties ga OWNER_EMAIL qoʻshing.');
 console.log('Egasi: '+o+'. Saytda shu email bilan kirasiz. Web app manzili: '+(ScriptApp.getService().getUrl()||'hali joylanmagan (Deploy → New deployment → Web app)'));
}

function limitniTozalash(){
 const c=CacheService.getScriptCache(),o=AUTH.owner();c.removeAll(['AR_all','AR_'+o,'AC_'+o]);
 console.log('Kod yuborish limiti tozalandi. Saytda «Kod yuborish» ni qayta bosing.');
}
