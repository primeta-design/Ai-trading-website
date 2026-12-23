/* Narx prognozi (v52). Sayt va server bir xil kodni ishlatadi.
   Nima prognoz qilinadi:
   · zona — narx tanlangan muddatda qaysi oraliqdan chiqmaydi (50 / 80 / 90% ishonch);
   · yetish — narx berilgan darajaga shu muddatda yetib borish ehtimoli;
   · sham — hozirgi H1 / H4 / D1 / W1 shami yashil yoki qizil yopilish ehtimoli;
   · yoʻnalish — keyingi soatlarda yuqori / past ehtimoli (oltin; tarixda ≈51–52% toʻgʻri, shuning uchun signal emas).
   Usul: M15 shamlarning haqiqiy diapazoni = kun vaqti naqshi (NY soati, 96 ta 15 daqiqalik katak) × hozirgi faollik darajasi
   (yarim-umri 1 soat, 6 soat, 1 kun, 1 hafta, 1 oy boʻlgan oʻrtachalar, regressiya bilan). Ishonch kengliklari oxirgi ~20 000 shamdagi
   haqiqiy ogʻishlardan olinadi. Kuchli AQSh yangiliklari (NFP/CPI, FOMC) oldidan zona kengayadi. Sinovlar: research/forecast/. */
(function(G){
'use strict';
const HL=[4,23,92,460,2000],AN=[1,4,16,92],LA=AN.map(Math.log),NF=HL.length+1;
const PQ=[0];for(let p=5;p<=95;p+=5)PQ.push(p/100);PQ.push(.975,.99,.995,.999);
const Q=900,DAY=86400,FLOOR=2e-5,MINB=2500;

/* ---------- vaqt: New York soati va bozor jadvali ---------- */
const DST={};
function dst(y){if(DST[y])return DST[y];const wd=(m)=>new Date(Date.UTC(y,m,1)).getUTCDay(),a=1+((7-wd(2))%7)+7,b=1+((7-wd(10))%7);return DST[y]=[Date.UTC(y,2,a,7)/1e3,Date.UTC(y,10,b,6)/1e3]}
const nyOff=t=>{const[a,b]=dst(new Date(t*1e3).getUTCFullYear());return t>=a&&t<b?-14400:-18000};
const slotOf=t=>Math.floor(((t+nyOff(t))%DAY)/Q);
const kindOf=s=>/^(BTC|ETH)/.test(s||'')?'c':/^XA[UG]/.test(s||'')?'m':'f';
/* Bozor ochiqmi (t — UTC soniya): dam olish kunlari, metallarning 17:00–18:00 tanaffusi va bayramlar LAB.holi dan */
function isOpen(t,k){
 if(k==='c')return true;const u=t+nyOff(t),w=(Math.floor(u/DAY)+4)%7,m=(u%DAY)/60;   // 1970-01-01 — payshanba (4), yakshanba 0
 if(w===6||(w===5&&m>=1020)||(w===0&&m<(k==='m'?1080:1020)))return false;
 if(k==='m'&&m>=1020&&m<1080)return false;
 return !(G.LAB&&G.LAB.holi&&G.LAB.holi(t*1e3,k==='m'));
}

/* katak boshi → kun vaqti raqami (0…95) yoki −1 (yopiq). Kesh: prognoz va qayta sinovda bir xil kataklar koʻp takrorlanadi */
const SCH={c:new Map(),m:new Map(),f:new Map()};
function cell(s,k){const M=SCH[k]||SCH.f;let v=M.get(s);if(v===undefined){v=isOpen(s,k)?slotOf(s):-1;if(M.size>4000)M.clear();M.set(s,v)}return v}

/* ---------- yordamchi hisob ---------- */
const alpha=h=>1-Math.pow(.5,1/h);
function quant(sorted,p){const n=sorted.length,x=(n-1)*p,i=Math.floor(x),f=x-i;return i+1<n?sorted[i]*(1-f)+sorted[i+1]*f:sorted[n-1]}
function solve(A,b){const n=b.length,M=A.map((r,i)=>r.concat(b[i]));
 for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(M[r][i])>Math.abs(M[p][i]))p=r;const t=M[i];M[i]=M[p];M[p]=t;if(Math.abs(M[i][i])<1e-12)return null;
  for(let r=0;r<n;r++){if(r===i)continue;const f=M[r][i]/M[i][i];if(f)for(let c=i;c<=n;c++)M[r][c]-=f*M[i][c]}}
 return M.map((r,i)=>r[n]/r[i])}
const rnd=(x,d=5)=>Number.isFinite(x)?+x.toPrecision(d):0;
const trOf=(b,pc)=>Math.max(FLOOR,Math.log(Math.max(b.h,pc)/Math.min(b.l,pc)));
const prevC=(b,p)=>p&&b.t-p.t<=3600?p.c:b.o;

/* ---------- moslash: yopilgan M15 shamlar (eski → yangi) ---------- */
function fit(B,sym){
 const n=B.length;if(n<MINB)return null;
 const tr=new Float64Array(n),sl=new Uint8Array(n),lc=new Float64Array(n),lh=new Float64Array(n),ll=new Float64Array(n);
 for(let i=0;i<n;i++){const b=B[i];tr[i]=trOf(b,prevC(b,i?B[i-1]:null));sl[i]=slotOf(b.t);lc[i]=Math.log(b.c);lh[i]=Math.log(b.h);ll[i]=Math.log(b.l)}
 // kun vaqti naqshi: diapazon / (10 kunlik oʻrtacha)
 const S=new Array(96).fill(0),cn=new Array(96).fill(0),a0=alpha(920);let lv=tr[0];
 for(let i=0;i<n;i++){const r=tr[i]/lv;S[sl[i]]+=r*r;cn[sl[i]]++;if(i)lv+=a0*(tr[i]-lv)}
 let mn=Infinity;for(let k=0;k<96;k++){S[k]=cn[k]>=20?Math.sqrt(S[k]/cn[k]):0;if(S[k]>0&&S[k]<mn)mn=S[k]}
 const s0=S.map(x=>x>0?x:mn);
 // faollik darajalari
 const F=HL.map(()=>new Float64Array(n)),al=HL.map(alpha),e=new Array(HL.length).fill(0),cs=new Float64Array(n+1),cv=new Float64Array(n+1);
 for(let i=0;i<n;i++){const s=s0[sl[i]],d=(tr[i]/s)*(tr[i]/s);for(let j=0;j<HL.length;j++){e[j]=i?e[j]+al[j]*(d-e[j]):d;F[j][i]=.5*Math.log(e[j])}cs[i+1]=cs[i]+s*s;cv[i+1]=cv[i]+tr[i]*tr[i]}
 const co=[],qc=[],qe=[],qm=[],i0=Math.min(1500,Math.floor(n/4));
 for(const k of AN){
  const I=[];for(let i=i0;i+k<n;i++)if(B[i+k].t-B[i].t<=k*Q+5400)I.push(i);
  if(I.length<500)return null;
  const A=Array.from({length:NF},()=>new Array(NF).fill(0)),y=new Array(NF).fill(0),x=new Array(NF);x[0]=1;
  for(const i of I){const j=i+k+1,v=.5*Math.log(cv[j]-cv[i+1])-.5*Math.log(cs[j]-cs[i+1]);for(let q=0;q<HL.length;q++)x[q+1]=F[q][i];for(let r=0;r<NF;r++){y[r]+=x[r]*v;for(let c=0;c<NF;c++)A[r][c]+=x[r]*x[c]}}
  for(let r=0;r<NF;r++)A[r][r]+=I.length*1e-4;const w=solve(A,y);if(!w)return null;
  const zc=new Float64Array(I.length),ze=new Float64Array(I.length*2),zm=new Float64Array(I.length);
  I.forEach((i,q)=>{let l=w[0];for(let r=0;r<HL.length;r++)l+=w[r+1]*F[r][i];const sg=Math.exp(l)*Math.sqrt(cs[i+k+1]-cs[i+1]);let hi=-Infinity,lo=Infinity;for(let r=i+1;r<=i+k;r++){if(lh[r]>hi)hi=lh[r];if(ll[r]<lo)lo=ll[r]}
   const up=Math.max(hi-lc[i],0)/sg,dn=Math.max(lc[i]-lo,0)/sg;zc[q]=Math.abs(lc[i+k]-lc[i])/sg;ze[2*q]=up;ze[2*q+1]=dn;zm[q]=Math.max(up,dn)});
  zc.sort();ze.sort();zm.sort();co.push(w.map(v=>rnd(v,6)));qc.push(PQ.map(p=>rnd(quant(zc,p))));qe.push(PQ.map(p=>rnd(quant(ze,p))));qm.push(PQ.map(p=>rnd(quant(zm,p))));
 }
 const z=B[n-1];return{v:1,sym:sym||'',k:kindOf(sym),n,t0:B[0].t,t1:z.t,c1:z.c,S:S.map(v=>rnd(v)),mn:rnd(mn),e:e.map(v=>rnd(v,8)),co,qc,qe,qm};
}
/* moslashdan keyingi yangi yopilgan shamlar bilan faollikni davom ettirish. gap: oradagi shamlar yetishmasa — qayta moslash kerak */
function state(m,B){
 const e=m.e.slice(),al=HL.map(alpha);let p={t:m.t1,c:m.c1},gap=false,n=0;
 for(const b of B||[]){if(b.t<=p.t)continue;if(!n&&b.t-p.t>4*DAY)gap=true;const s=m.S[slotOf(b.t)]||m.mn,d=Math.pow(trOf(b,prevC(b,p))/s,2);for(let j=0;j<HL.length;j++)e[j]+=al[j]*(d-e[j]);p=b;n++}
 return{e,t:p.t,c:p.c,n,gap};
}

/* ---------- yangiliklar: shu katakchalarda odatdagidan necha barobar kengroq (2022–23 da oʻlchangan, 2024–26 da tekshirilgan) ---------- */
const PN=[2.76,1.75,1.6,1.6,1.4,1.2,1.2,1.1,1.1,1.1],PF=[5,2.3,5.6,4.2,2.9,3.4,2.7,2.3,1.8,1.5,1.5,1.7],PO=[1.35,1.1,1.1,1.05,1.05];
const profOf=t=>/federal funds|fomc statement|fomc economic|monetary policy (statement|summary)|main refinancing|official bank rate|cash rate|overnight rate|policy rate/i.test(t||'')?PF:/non-?farm|\bcpi\b|unemployment rate|average hourly/i.test(t||'')?PN:PO;
/* events: [{t (ms), cur, title, imp}] → [{a: katak boshi (s), p: profil}]; faqat shu instrument valyutalari va kuchli yangiliklar */
function evs(list,curs){const out=[];for(const e of list||[]){if(!e||e.imp&&e.imp!=='high'||curs&&!curs.includes(e.cur))continue;if(e.all)continue;out.push({a:Math.floor(e.t/1e3/Q)*Q,p:profOf(e.title)})}return out}
function mult(s,now,ev){let v=1;for(const x of ev||[]){const q=Math.round((s-x.a)/Q);if(q>=0&&q<x.p.length){const w=x.a<=now-1?Math.pow(x.p[q],.6):x.p[q];if(w>v)v=w}}return v}

/* ---------- prognoz ---------- */
function pick(k){const x=Math.log(Math.min(92,Math.max(1,k)));let u=0;while(u<2&&x>=LA[u+1])u++;return[u,(x-LA[u])/(LA[u+1]-LA[u])]}
const tabAt=(t,k)=>{const[u,w]=pick(k);return t[u].map((v,i)=>v*(1-w)+t[u+1][i]*w)};
function cdf(q,z){if(!(z>0))return 0;if(z<=q[0])return 0;for(let i=1;i<q.length;i++)if(z<=q[i])return PQ[i-1]+(PQ[i]-PQ[i-1])*(z-q[i-1])/(q[i]-q[i-1]||1);return 1-.001*Math.exp(-(z-q[q.length-1]))}
function inv(q,p){for(let i=1;i<PQ.length;i++)if(p<=PQ[i])return q[i-1]+(q[i]-q[i-1])*(p-PQ[i-1])/(PQ[i]-PQ[i-1]);return q[q.length-1]}
/* m — model, st — state(), now — soniya, px — hozirgi narx, ev — evs() */
function make(m,st,now,px,ev){
 ev=(ev||[]).filter(x=>x.a>now-5*3600&&x.a<now+8*DAY);
 const X=[1].concat(st.e.map(v=>.5*Math.log(v))),dot=c=>c.reduce((a,v,i)=>a+v*X[i],0),L=m.co.map(dot),memo=new Map();
 const level=k=>{const[u,w]=pick(k);return Math.exp(L[u]*(1-w)+L[u+1]*w)};
 function win(a,T){let q=0,k=0;for(let s=Math.floor(a/Q)*Q;s<T;s+=Q){const c=cell(s,m.k),w=c<0?0:m.S[c];if(!w)continue;const f=(Math.min(s+Q,T)-Math.max(s,a))/Q;if(!(f>0))continue;const mu=mult(s,now,ev);q+=w*w*mu*mu*f;k+=f}return{q,k}}
 function sig(T){let r=memo.get(T);if(!r){const w=win(now,T);r={k:w.k,s:w.k>0?level(w.k)*Math.sqrt(w.q):0,t:{}};memo.set(T,r)}return r}
 const tab=(r,n)=>r.t[n]||(r.t[n]=tabAt(m[n],r.k));
 return{m,now,px,sig,
  half(T,p){const r=sig(T);return r.s?inv(tab(r,'qm'),p)*r.s:0},
  zone(T,p){const h=this.half(T,p);return h?[px*Math.exp(-h),px*Math.exp(h)]:null},
  reach(price,T){const r=sig(T);if(!r.s)return 0;return price===px?1:1-cdf(tab(r,'qe'),Math.abs(Math.log(price/px))/r.s)},
  up(open,T){const x=Math.log(px/open),r=sig(T);if(!r.s)return x>=0?1:0;const c=cdf(tab(r,'qc'),Math.abs(x)/r.s)/2;return x>=0?.5+c:.5-c},
  /* soatlar boʻyicha kutilgan harakat: shu soat ichida bir tomonga odatdagi (mediana) eng katta yurish */
  hour(a,T){const w=win(Math.max(a,now),T),r=win(now,T);if(!w.k)return 0;return px*(Math.exp(inv(tabAt(m.qm,Math.max(1,w.k)),.5)*level(Math.max(w.k,r.k))*Math.sqrt(w.q))-1)}
 };
}

/* ---------- hozirgi sham chegaralari (UTC; hafta — dushanbadan) ---------- */
const CSEC={H1:3600,H4:14400,D1:DAY,W1:7*DAY};
const cStart=(tf,t)=>tf==='W1'?Math.floor((t-4*DAY)/(7*DAY))*7*DAY+4*DAY:Math.floor(t/CSEC[tf])*CSEC[tf];
/* B — M15 shamlar (oxirgisi shakllanayotgan boʻlishi mumkin). Hafta boshi: yakshanba kechki ochilish keyingi haftaga kiradi, shuning uchun ochilish — chegaradan keyingi birinchi sham */
function candle(tf,B,now){const a=cStart(tf,now);let i=B.length-1;while(i>0&&B[i-1].t>=a)i--;return B[i]&&B[i].t>=a?{tf,o:B[i].o,a,T:a+CSEC[tf]}:null}
/* kun va kechagi kun High/Low: savdo kuni NY 17:00 dan */
const sday=t=>Math.floor((t+nyOff(t)+7*3600)/DAY);
function dayHL(B,now){
 const d=sday(now),o={};let p=null;
 for(let i=B.length-1;i>=0;i--){const b=B[i],k=sday(b.t);if(k>=d){o.h=Math.max(o.h==null?-Infinity:o.h,b.h);o.l=Math.min(o.l==null?Infinity:o.l,b.l);o.n=(o.n||0)+1}else{if(p==null||(p.k===k)){p=p||{k,h:-Infinity,l:Infinity,n:0};p.h=Math.max(p.h,b.h);p.l=Math.min(p.l,b.l);p.n++}else if(p.n<=20)p={k,h:b.h,l:b.l,n:1};else break}}
 return{h:o.n?o.h:null,l:o.n?o.l:null,ph:p&&p.n>20?p.h:null,pl:p&&p.n>20?p.l:null};
}

/* ---------- keyingi soatlar yoʻnalishi (faqat oltin): 7 ta barqaror belgi, logistik model ----------
   clv — oxirgi M15 sham qayerda yopildi (tepada yopilsa — keyingi harakat biroz pastga), pos92 / pos460 — 1 kunlik / 5 kunlik oraliqdagi oʻrin, r92 — bir kunlik yurish, td — D1/H4/H1 EMA20/50 */
function dirX(B,m,st,td){
 const n=B.length;if(n<461||!td)return null;const b=B[n-1],rg=b.h-b.l,lo=k=>{let h=-Infinity,l=Infinity;for(let i=n-k;i<n;i++){if(B[i].h>h)h=B[i].h;if(B[i].l<l)l=B[i].l}return h>l?(b.c-l)/(h-l):.5};
 let a=0,c=0;for(const v of m.S)if(v>0){a+=v;c++}
 return[rg>0?(2*b.c-b.h-b.l)/rg:0,lo(92),lo(460),Math.log(b.c/B[n-93].c)/(Math.sqrt(st.e[3])*(a/c)*.62*Math.sqrt(92)),td.h1||0,td.h4||0,td.d1||0];
}
/* koeffitsientlar: 2020–2026 oltin M15; koʻrilmagan choraklarda (2022–26) toʻgʻri topish: 1 soat 51.6%, 4 soat 51.8% — 24 soatda 50.8% (foydasiz, shuning uchun yoʻq) */
const DW={XAUUSD:{1:[.04157,-.07036,-.21681,.11941,.02743,-.01285,.00442,.04316],4:[-.00816,-.01968,-.31108,.30036,.04455,-.05896,-.00472,.06511]}};
function dirP(sym,h,x){const w=(DW[sym]||{})[h];if(!w||!x)return null;let z=w[0];for(let i=0;i<x.length;i++)z+=w[i+1]*Math.max(-4,Math.min(4,x[i]));return 1/(1+Math.exp(-z))}

/* D1 / H4 / H1 EMA20/50 holati M15 dan (yopilgan shamlar, UTC): t → {h1,h4,d1}; vaqt faqat oldinga yuradi (qayta sinov uchun) */
function tdMaker(B){
 const mk=sec=>{const T=[],S=[];let a=0,b=0,n=0,c=null,g=-1;const push=()=>{a=n?c*2/21+a*19/21:c;b=n?c*2/51+b*49/51:c;n++;T.push((g+1)*sec);S.push(n>60?(a>b?1:-1):0)};
  for(const x of B){const k=Math.floor(x.t/sec);if(k!==g){if(g>=0)push();g=k}c=x.c}let i=0;return t=>{while(i<T.length&&T[i]<=t)i++;return i?S[i-1]:0}};
 const h1=mk(3600),h4=mk(14400),d1=mk(DAY);return t=>({h1:h1(t),h4:h4(t),d1:d1(t)});
}

/* ---------- prognoz yozuvi, tekshirish va hisob: server jurnali, 30 kunlik qayta sinov va tadqiqot — bitta kod ---------- */
const HZ=[1,4,24],NEED={1:4,4:14,24:80},CT=['H4','D1','W1'];
/* kuzatiladigan darajalar: bugungi va kechagi High/Low, eng yaqin yaxlit narxlar. rn — yaxlit qadam (oltin 5 → 10 va 50) */
function levels(B,now,px,rn){
 const d=dayHL(B,now),o=[],add=(p,s,n)=>{if(p!=null&&Number.isFinite(p)&&(p-px)*s>0)o.push([+(+p).toFixed(6),s,n])};
 add(d.h,1,'dh');add(d.l,-1,'dl');add(d.ph,1,'ph');add(d.pl,-1,'pl');
 if(rn>0)for(const k of[2,10]){const g=rn*k;add(Math.ceil(px/g+1e-9)*g,1,'r'+k);add(Math.floor(px/g-1e-9)*g,-1,'r'+k)}
 return o;
}
/* B — yopilgan M15 shamlar (oxirgisi now da yopilgan), px — oxirgi yopilish */
function snap(m,st,B,now,px,ev,td,rn){
 const f=make(m,st,now,px,ev),R={v:1,t:now,px,z:{},c:{},d:{},lv:[]},ok={};
 for(const h of HZ){const T=now+h*3600;ok[h]=f.sig(T).k>=NEED[h];R.z[h]=ok[h]?[.5,.8,.9].map(p=>rnd(f.half(T,p))):null}
 for(const tf of CT){const c=candle(tf,B,now-1);if(c&&c.T-now>=1800&&f.sig(c.T).k>=1)R.c[tf]=[c.o,c.T,rnd(f.up(c.o,c.T),3)]}
 const x=td?dirX(B,m,st,td):null;for(const h of[1,4]){const p=ok[h]?dirP(m.sym,h,x):null;if(p!=null)R.d[h]=rnd(p,3)}
 for(const l of levels(B,now,px,rn))R.lv.push([l[0],l[1],...HZ.map(h=>ok[h]?rnd(f.reach(l[0],now+h*3600),3):null),l[2]]);
 return R;
}
/* haqiqiy natija: r[h]=[High, Low, yopilish] yoki 0 (oyna toʻliq savdo qilinmadi); r[H4]=yopilish narxi. Oʻzgarish boʻlsa true */
function judge(f,r,B,now){
 let ch=false;const lb=(t)=>{let a=0,b=B.length;while(a<b){const k=(a+b)>>1;B[k].t<t?a=k+1:b=k}return a},i0=lb(f.t),okB=B.length&&B[0].t<=f.t;
 for(const h of HZ){if(!f.z[h]||r[h]!=null)continue;const T=f.t+h*3600;if(now<T)continue;const j=lb(T);if(!okB||j-i0<NEED[h]){if(now>T+7200){r[h]=0;ch=true}continue}
  let hi=-Infinity,lo=Infinity;for(let i=i0;i<j;i++){if(B[i].h>hi)hi=B[i].h;if(B[i].l<lo)lo=B[i].l}r[h]=[hi,lo,B[j-1].c];ch=true}
 for(const tf in f.c){if(r[tf]!=null)continue;const T=f.c[tf][1];if(now<T)continue;const j=lb(T);if(j>i0&&B[j-1].t>=f.t){r[tf]=B[j-1].c;ch=true}else if(now>T+7200){r[tf]=0;ch=true}}
 return ch;
}
const full=(f,r)=>HZ.every(h=>!f.z[h]||r[h]!=null)&&Object.keys(f.c).every(k=>r[k]!=null);
/* zona natijasi: 0 — tekshirilmagan, 1 — ushladi, −1 — chiqib ketdi */
const zHit=(f,r,h,i)=>!f.z[h]||!r[h]?0:Math.max(Math.log(r[h][0]/f.px),Math.log(f.px/r[h][1]))<=f.z[h][i]+1e-12?1:-1;
function tally(list){
 const o={n:0,z:{},lv:{},c:{},d:{}};for(const h of HZ){o.z[h]=[0,0,0,0];o.lv[h]=[0,0,0,0]}for(const t of CT)o.c[t]=[0,0,0,0];for(const h of[1,4])o.d[h]=[0,0];
 for(const{f,r}of list){o.n++;
  for(const h of HZ){if(!f.z[h]||!r[h])continue;const z=o.z[h];z[0]++;for(let i=0;i<3;i++)if(zHit(f,r,h,i)>0)z[i+1]++;
   const hi=HZ.indexOf(h);for(const l of f.lv){const p=l[2+hi];if(p==null)continue;const hit=l[1]>0?r[h][0]>=l[0]:r[h][1]<=l[0],good=(p>.5)===hit,q=o.lv[h];q[0]++;if(good)q[1]++;if(p>=.8||p<=.2){q[2]++;if(good)q[3]++}}
   if(f.d[h]!=null&&r[h][2]!==f.px){o.d[h][0]++;if((f.d[h]>.5)===(r[h][2]>f.px))o.d[h][1]++}}
  for(const t in f.c){if(!r[t]||r[t]===f.c[t][0]||!o.c[t])continue;const p=f.c[t][2],good=(p>.5)===(r[t]>f.c[t][0]),q=o.c[t];q[0]++;if(good)q[1]++;if(p>=.8||p<=.2){q[2]++;if(good)q[3]++}}}
 return o;
}
/* Qayta sinov: B — yopilgan shamlar, m — «from» gacha boʻlgan shamlarda moslangan model. Har soat boshida prognoz, keyin haqiqiy narx bilan tekshirish */
async function replay(B,m,from,o){
 o=o||{};const td=m.k==='m'&&DW[m.sym]?tdMaker(B):null,L=[];let s={e:m.e.slice(),t:m.t1,c:m.c1},k=0;const end=B[B.length-1].t+Q;
 for(let i=0;i<B.length;i++){const b=B[i];if(b.t<=s.t)continue;s=state({e:s.e,t1:s.t,c1:s.c,S:m.S,mn:m.mn},[b]);const now=b.t+Q;if(b.t<from||now%3600||!isOpen(now,m.k))continue;
  const f=snap(m,s,B.slice(Math.max(0,i-700),i+1),now,b.c,o.ev,td?td(now):null,o.rn),r={};judge(f,r,B.slice(i,i+700),end);L.push({f,r});if(o.pause&&++k%60===0)await o.pause()}
 return L;
}

G.FC={HL,AN,PQ,Q,fit,state,make,evs,profOf,mult,isOpen,slotOf,nyOff,kindOf,cdf,inv,tabAt,candle,cStart,CSEC,dayHL,sday,MINB,dirX,dirP,DW,tdMaker,HZ,NEED,CT,levels,snap,judge,full,zHit,tally,replay};
})(typeof window!=='undefined'?window:globalThis);
