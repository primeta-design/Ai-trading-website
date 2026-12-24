/* v63 tadqiqot kutubxonasi — brauzer (OANDA M1 bid/ask) va node da bir xil. Narx $ da (oʻrta), pips = $0.1 */
(G=>{const Q={};
 Q.prep=D=>{const n=D.n,X={n,t:D.t,o:new Float64Array(n),h:new Float64Array(n),l:new Float64Array(n),c:new Float64Array(n),so:new Float32Array(n),sc:new Float32Array(n),nm:new Int16Array(n),nd:new Int32Array(n),td:new Int32Array(n),wd:new Int8Array(n)};
  const sun=(y,m,k)=>{const d=new Date(Date.UTC(y,m,1)).getUTCDay();return Date.UTC(y,m,1+((7-d)%7)+7*(k-1))/1e3},DS={};const off=t=>{const y=new Date(t*1e3).getUTCFullYear(),z=DS[y]||(DS[y]=[sun(y,2,2)+7*3600,sun(y,10,1)+6*3600]);return t>=z[0]&&t<z[1]?-14400:-18000};Q.off=off;
  for(let i=0;i<n;i++){X.o[i]=(D.bo[i]+D.so[i]/2)/1e3;X.h[i]=(D.bh[i]+D.sh[i]/2)/1e3;X.l[i]=(D.bl[i]+D.sl[i]/2)/1e3;X.c[i]=(D.bc[i]+D.sc[i]/2)/1e3;X.so[i]=D.so[i]/100;X.sc[i]=D.sc[i]/100;const u=D.t[i]+off(D.t[i]),d=Math.floor(u/86400);X.nm[i]=Math.floor((u-d*86400)/60);X.nd[i]=d;X.td[i]=Math.floor((u+21600)/86400);X.wd[i]=(d+4)%7}   // td — savdo kuni (18:00 NY dan), wd 0=yak
  return X};
 Q.at=(X,t)=>{let lo=0,hi=X.n;while(lo<hi){const m=(lo+hi)>>1;if(X.t[m]<t)lo=m+1;else hi=m}return lo};
 Q.agg=(X,sec)=>{const o={t:[],o:[],h:[],l:[],c:[],i1:[]};let k=-1;for(let i=0;i<X.n;i++){const q=Math.floor(X.t[i]/sec);if(q!==k){k=q;o.t.push(q*sec);o.o.push(X.o[i]);o.h.push(X.h[i]);o.l.push(X.l[i]);o.c.push(X.c[i]);o.i1.push(i)}else{const j=o.t.length-1;if(X.h[i]>o.h[j])o.h[j]=X.h[i];if(X.l[i]<o.l[j])o.l[j]=X.l[i];o.c[j]=X.c[i];o.i1[j]=i}}o.n=o.t.length;return o};
 /* tugagan M15 shamlardagi ATR(14), har M1 uchun ($) */
 Q.atr=(X,sec=900,p=14)=>{const A=Q.agg(X,sec),a=new Float64Array(A.n);let u=0;for(let j=0;j<A.n;j++){const tr=j?Math.max(A.h[j],A.c[j-1])-Math.min(A.l[j],A.c[j-1]):A.h[j]-A.l[j];u=j<p?(u*j+tr)/(j+1):u+(tr-u)/p;a[j]=u}const out=new Float32Array(X.n);let j=-1;for(let i=0;i<X.n;i++){while(j+1<A.n&&A.i1[j+1]<i)j++;out[i]=j>=0?a[j]:0}return out};
 /* chiqish: sl,tp,at,lk pips; cap daq; f ulush. Kirish i-shamning ochilishida (oʻrta narx), SL birinchi, qulf keyingi shamdan */
 Q.sim=(X,i,s,P)=>{if(i>=X.n)return null;const e=X.o[i],t0=X.t[i],TP=e+s*P.tp/10,K=P.at?e+s*P.at/10:null;let S=e-s*P.sl/10,lk=0,x=null,j=i;for(;j<X.n;j++){if(j>i&&X.t[j]-X.t[j-1]>1800){j--;x=X.c[j];break}const ad=s>0?X.l[j]:X.h[j],fv=s>0?X.h[j]:X.l[j];if((ad-S)*s<=0){x=(X.o[j]-S)*s<0&&j>i?X.o[j]:S;break}if((fv-TP)*s>=0){x=TP;break}if(K!=null&&!lk&&(fv-K)*s>=0){lk=1;S=e+s*P.lk/10}if(X.t[j]+60-t0>=P.cap*60){x=X.c[j];break}}if(x==null)return null;j=Math.min(j,X.n-1);const v=(x-e)*s*10;return{p:v-2.5,r:v-(X.so[i]+X.sc[j])/2,end:X.t[j]+60,lk}};
 /* oʻrtacha imzolangan harakat (pips, spredsiz) h daqiqadan keyin */
 Q.fwd=(X,i,s,h)=>{const j=Q.at(X,X.t[i]+h*60);if(j>=X.n)return null;return(X.o[j]-X.o[i])*s*10};
 Q.B={sl:100,tp:300,at:20,lk:7.5,cap:120};Q.C={sl:100,tp:300,at:30,lk:12.5,cap:120};Q.N={sl:100,tp:300,cap:240};
 Q.st=R=>{const n=R.length;if(!n)return{n:0};let m=0,w=0,r=0;const C={};for(const x of R){m+=x.p;r+=x.r;if(x.p>0)w++}m/=n;r/=n;for(const x of R){const d=Math.floor((x.t-79200)/86400);C[d]=(C[d]||0)+x.p-m}let v=0;for(const d in C)v+=C[d]*C[d];return{n,w:100*w/n,m,r,t:m/(Math.sqrt(v)/n||1)}};
 Q.f=o=>o.n?`${o.n} ${o.w.toFixed(0)}% ${o.m>=0?'+':''}${o.m.toFixed(1)} t${o.t.toFixed(1)} r${o.r.toFixed(1)}`:'0';
 Q.yr=R=>{const Y={};for(const x of R){const y=new Date(x.t*1e3).getUTCFullYear();(Y[y]=Y[y]||[]).push(x)}return Object.keys(Y).map(y=>y.slice(2)+':'+Q.f(Q.st(Y[y]))).join(' | ')};
 /* sig: [{i,s,...}] — i kirish shami. one=1 — bir vaqtda bitta */
 Q.run=(X,sig,P,o={})=>{const R=[];let busy=0;for(const g of sig){if(o.one&&X.t[g.i]<busy)continue;if(X.so[g.i]>(o.spr||1e9))continue;const p=typeof P==='function'?P(g):P,r=Q.sim(X,g.i,g.s,p);if(!r)continue;R.push({t:X.t[g.i],p:r.p,r:r.r,g});busy=r.end}return R};
 Q.rep=(X,nm,sig,o={})=>{const a=[nm+' n='+sig.length];for(const[k,P]of Object.entries(o.P||{b:Q.B,n:Q.N}))a.push(k+' '+Q.f(Q.st(Q.run(X,sig,P,o))));const F=(o.h||[15,60,240]).map(h=>{const v=[];for(const g of sig){const z=Q.fwd(X,g.i,g.s,h);if(z!=null)v.push({t:X.t[g.i],p:z,r:0})}const q=Q.st(v);return h+'m '+(q.n?q.m.toFixed(1)+'(t'+q.t.toFixed(1)+')':'-')});a.push('fwd '+F.join(' '));return a.join(' || ')};
 /* juma 13:00 NY dan keyin va kunlik tanaffus atrofida (16:00–18:05) signal yoʻq */
 Q.ok=(X,i)=>{const w=X.wd[i],m=X.nm[i];return !(w===5&&m>=780)&&!(m>=960&&m<1085)&&w!==6};
 G.Q=Q})(typeof window!=='undefined'?window:globalThis);
