'use strict';
// research/shorthold — v51 tadqiqoti. Maʼlumot (M1/M5/M15 shamlar) repoda yoʻq: DATA papkasini koʻrsating (README.md).
// Qatʼiyroq toʻlish: limit BUY uchun oʻrta narx kirishdan spred qadar pastga tushishi shart (ask tegishi). Kutilayotgan buy yozuvlari shu shart bilan qayta yurgiziladi, qolganlari oʻzgarmaydi.
const fs=require('fs'),vm=require('vm');const D=require('./data.js');const {mean}=require('./sim.js');
const ctx={Intl,Math,Date,JSON,console,Float64Array};ctx.window=ctx;vm.createContext(ctx);for(const f of ['engine.js','levels.js','scalp.js','trend.js','lab.js'])vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','..','assets')+'/'+f,'utf8'),ctx);
const {LAB,SCALP}=ctx,SPR=.25,S=D.m1segs(),IX=S.map(s=>new Map(s.map((b,i)=>[b.t,i])));
const R=['a','b'].flatMap(x=>JSON.parse(fs.readFileSync('ws/fin_'+x+'.json')));let ch=0;
const out=R.map(r=>{if(r.dir!=='buy'||r.opened===r.created&&r.st==='closed'&&r.R!=null&&Math.abs((r.created+1)%60000)<2&&r.opened===r.created)return r;
 if(r.opened===r.created)return r;
 const B=S[r.seg],i0=IX[r.seg].get(Math.floor((r.created+1)/60000)*60);if(i0==null)return r;
 const q={sv:2,id:r.id,key:r.key,src:r.src,sym:r.sym,dir:r.dir,e:r.e,sl0:r.sl0,sl:r.sl0,t1:r.t1,t2:r.t2,t3:r.t3,sc:r.sc,created:r.created,opened:null,t:r.t,mode:'scalp',st:'pending',sp:r.sp,fl:{},part:0,real:0,R:null,res:null,lt:0,pm:r.pm,om:r.om,seg:r.seg};
 for(let i=i0;i<B.length&&q.st!=='closed';i++){let w=B.slice(Math.max(0,i-399),i+1);if(q.st==='pending')w=w.map(b=>({t:b.t,o:b.o,h:b.h,l:b.l+SPR,c:b.c+(b.c<=q.e?SPR:0)}));LAB.advance(q,w,{tf:60,sb:SCALP.agg(w,5),stf:'M5',now:(B[i].t+60)*1000})}
 if((q.R??null)!==(r.R??null))ch++;return q});
const w=r=>!!((r.fl&&r.fl.tp1)||r.res==='tp2');const cl=X=>{const m={};X.forEach(x=>{const d=Math.floor((x.t/1000-18000)/86400);(m[d]=m[d]||[]).push(x.R)});const N=X.length,mu=mean(X.map(x=>x.R));let v=0;for(const d in m){const s=m[d].reduce((a,b)=>a+b-mu,0);v+=s*s}return{m:mu,t:mu/(Math.sqrt(v)/N)}};
console.log('oʻzgargan',ch);
for(const [n,f] of [['hammasi',()=>1],['8 oyna',r=>r.t<Date.UTC(2026,6,1)],['iyul-sen',r=>r.t>=Date.UTC(2026,6,1)&&r.t<Date.UTC(2026,9,1)],['okt-dek',r=>r.t>=Date.UTC(2026,9,1)]]){const C=out.filter(r=>r.st==='closed'&&r.R!=null&&f(r)),s=cl(C),o={n:C.length,h:C.filter(w).length,s:C.filter(r=>r.res==='sl'&&!w(r)).length,R:0,Q:0,B:0,Rw:0,Rl:0};for(const r of C){o.R+=r.R;o.Q+=r.R*r.R;if(w(r))o.Rw+=r.R;else o.Rl+=r.R;const R0=Math.abs(r.e-r.sl0),a=Math.abs(r.t1-r.e)/R0;o.B+=1.5<a?1.5/(2.5*a):1/(1+a)}for(const k of ['R','Q','B','Rw','Rl'])o[k]=+o[k].toFixed(2);
 console.log(n.padEnd(10),'n',C.length,'R',s.m.toFixed(3),'t',s.t.toFixed(2),'TP1',(100*o.h/C.length).toFixed(1)+'%','daq',mean(C.map(r=>(r.xt-r.opened)/6e4)).toFixed(0),JSON.stringify(o).replace(/"/g,''))}
fs.writeFileSync('ws/fin_ask.json',JSON.stringify(out));
