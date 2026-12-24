(G=>{const Q=G.Q,E={};
 /* yaxlit darajalar: step, off; age — soat (min, max) */
 E.rounds=(X,step,off,a0,a1)=>{const S=[],T=new Map();for(let i=1;i<X.n;i++){const g=X.t[i]-X.t[i-1];const p=X.c[i-1],u=Math.floor((p-off)/step)*step+step+off,d=Math.ceil((p-off)/step)*step-step+off;let L=0,s=0;if(g<=1800){if(X.h[i]>=u){L=u;s=1}else if(X.l[i]<=d){L=d;s=-1}}
   if(s){const z=T.get(L),age=(X.t[i]-(z==null?X.t[0]:z))/3600;if(X.t[i]-X.t[0]>86400&&age>=a0&&age<a1&&i+1<X.n&&X.t[i+1]-X.t[i]<=600&&Q.ok(X,i))S.push({i:i+1,s,L,age,i0:i})}
   for(let z=Math.ceil((X.l[i]-off)/step)*step+off;z<=X.h[i];z+=step)T.set(z,X.t[i]+60)}return S};
 /* savdo kunlari */
 E.days=X=>{const o=[];let c=null;for(let i=0;i<X.n;i++){if(!c||c.d!==X.td[i]){c={d:X.td[i],i0:i,i1:i,o:X.o[i],h:X.h[i],l:X.l[i],c:X.c[i],ih:i,il:i};o.push(c)}else{c.i1=i;c.c=X.c[i];if(X.h[i]>c.h){c.h=X.h[i];c.ih=i}if(X.l[i]<c.l){c.l=X.l[i];c.il=i}}}return o.filter(d=>d.i1-d.i0>300)};
 /* N kunlik cho'qqi/past — kun ichida birinchi kesilish */
 E.nday=(X,Dy,N)=>{const S=[];for(let k=N;k<Dy.length;k++){let H=-1,L=1e9;for(let j=k-N;j<k;j++){H=Math.max(H,Dy[j].h);L=Math.min(L,Dy[j].l)}const d=Dy[k];let a=0,b=0;for(let i=d.i0+1;i<d.i1&&!(a&&b);i++){if(!a&&X.h[i]>=H&&X.c[i-1]<H){a=1;if(X.t[i]-X.t[i-1]<=1800&&Q.ok(X,i))S.push({i:i+1,s:1,L:H,i0:i})}else if(!a&&X.c[i]>H)a=1;if(!b&&X.l[i]<=L&&X.c[i-1]>L){b=1;if(X.t[i]-X.t[i-1]<=1800&&Q.ok(X,i))S.push({i:i+1,s:-1,L,i0:i})}else if(!b&&X.c[i]<L)b=1}}return S.sort((p,q)=>p.i-q.i)};
 E.week=(X,Dy)=>{const W=[];for(const d of Dy){const w=Math.floor((d.d+3)/7);const c=W[W.length-1];if(!c||c.w!==w)W.push({w,i0:d.i0,i1:d.i1,h:d.h,l:d.l});else{c.i1=d.i1;c.h=Math.max(c.h,d.h);c.l=Math.min(c.l,d.l)}}return E.nday(X,W,1)};
 /* seans diapazoni: [a,b) NY daqiqa ichidagi H/L, keyin c gacha birinchi kesilish; dir: 0 ikkala, 1 — oldingi kun yopilishiga nisbatan */
 E.orb=(X,Dy,a,b,c,dir)=>{const S=[];for(let k=1;k<Dy.length;k++){const d=Dy[k];let H=-1,L=1e9,p0=null,i=d.i0;for(;i<=d.i1;i++){const m=X.nm[i];if(m>=1080)continue;if(m>=a&&m<b){if(p0==null)p0=X.o[i];H=Math.max(H,X.h[i]);L=Math.min(L,X.l[i])}else if(m>=b)break}if(p0==null||H<0)continue;const w=dir?Math.sign(p0-Dy[k-1].c):0;for(;i<d.i1&&X.nm[i]<c;i++){const up=X.h[i]>=H,dn=X.l[i]<=L;if(!up&&!dn)continue;const s=up&&dn?0:up?1:-1;if(s&&(!w||s===w))S.push({i:i+1,s,L:s>0?H:L,sl:(H-L)*10,i0:i,rng:H-L});break}}return S};
 E.slot=(X,Dy,m0,f)=>{const S=[];for(let k=1;k<Dy.length;k++){const d=Dy[k];for(let i=d.i0;i<=d.i1;i++)if(X.nm[i]===m0){const s=f(k,i);if(s)S.push({i,s});break}}return S};
 /* anomal kun: ochilishdan k·σ20 ga birinchi yetish */
 E.abn=(X,Dy,k0,m1)=>{const S=[];for(let k=21;k<Dy.length;k++){let v=0;for(let j=k-20;j<k;j++){const r=Dy[j].c/Dy[j].o-1;v+=r*r}const sg=Math.sqrt(v/20),d=Dy[k];for(let i=d.i0+1;i<d.i1;i++){const m=X.nm[i];if(m<1080&&m>=m1)break;const r=X.c[i]/d.o-1;if(Math.abs(r)>=k0*sg){if(Q.ok(X,i))S.push({i:i+1,s:Math.sign(r),i0:i,end:d.i1});break}}}return S};
 /* M5 impuls */
 E.imp=(X,A,k0,f)=>{const M=Q.agg(X,300),S=[];let last=-1;for(let j=2;j<M.n-1;j++){const i=M.i1[j+1],a=A[i];if(!a)continue;const r=M.c[j]-M.o[j];if(Math.abs(r)>=k0*a&&M.t[j+1]-M.t[j]===300&&X.t[i]-last>=1800&&Q.ok(X,i)){S.push({i,s:Math.sign(r)*f});last=X.t[i]}}return S};
 /* yangilik daqiqasi: NY m0 da birinchi M1 diapazoni mediandan k0 marta katta */
 E.news=(X,Dy,ms,k0,wait,f)=>{const S=[];for(const d of Dy)for(let i=d.i0+70;i<d.i1-5;i++){if(!ms.includes(X.nm[i]))continue;const z=[];for(let j=i-60;j<i;j++)z.push(X.h[j]-X.l[j]);z.sort((a,b)=>a-b);if(X.h[i]-X.l[i]>=k0*z[30]){const s=Math.sign(X.c[i+wait-1]-X.o[i]);if(s)S.push({i:i+wait,s:s*f})}}return S.sort((a,b)=>a.i-b.i)};
 /* Bollinger(20,k) M5 qaytish, soat oynasi [a,b) NY */
 E.boll=(X,k0,a,b)=>{const M=Q.agg(X,300),S=[];let last=0;for(let j=20;j<M.n-1;j++){let m=0,v=0;for(let q=j-19;q<=j;q++)m+=M.c[q];m/=20;for(let q=j-19;q<=j;q++)v+=(M.c[q]-m)**2;const sd=Math.sqrt(v/20),i=M.i1[j+1],nm=X.nm[i],inw=a<b?nm>=a&&nm<b:nm>=a||nm<b;if(!inw||!Q.ok(X,i)||X.t[i]-last<1800||M.t[j+1]-M.t[j]!==300)continue;const z=(M.c[j]-m)/sd;if(Math.abs(z)>=k0){const D=Math.abs(M.c[j]-m)*10;S.push({i,s:-Math.sign(z),tp:D,sl:D*1.5});last=X.t[i]}}return S};
 G.E=E})(typeof window!=='undefined'?window:globalThis);
