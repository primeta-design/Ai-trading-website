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
