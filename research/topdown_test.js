// v50: TOPD (assets/topdown.js) birlik testlari
const fs=require('fs'),vm=require('vm');
const ctx={Math,Date,JSON,console,Number,String,Array,Object};ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','assets','topdown.js'),'utf8'),ctx);
const T=ctx.TOPD;let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('XATO:',m)}else console.log('ok  ',m)};
// 1) EMA: tadqiqot (lib.js emaArr) bilan bir xil
{const c=[];for(let i=0;i<200;i++)c.push(100+Math.sin(i/7)*5+i*0.1);
 const a=T.ema(c,20);const k=2/21;let v=c[0],w=[];for(let i=0;i<c.length;i++){v=i?c[i]*k+v*(1-k):c[0];w.push(v)}
 ok(a.every((x,i)=>Math.abs(x-w[i])<1e-12),'EMA lib.js emaArr bilan bir xil')}
// 2) trend: usish / tushish / kam maʼlumot / shakllanayotgan sham tashlanadi
const mk=(n,sec,f,t0=1e9)=>Array.from({length:n},(_,i)=>({t:t0+i*sec,c:f(i)}));
{const up=mk(120,3600,i=>1000+i),dn=mk(120,3600,i=>1000-i),now=1e9+120*3600+10;
 ok(T.trend(up,3600,now)===1,'oʻsuvchi qator → +1');ok(T.trend(dn,3600,now)===-1,'tushuvchi qator → −1');
 ok(T.trend(up.slice(0,60),3600,now)===0,'60 sham → 0 (maʼlumot kam)');ok(T.trend(up.slice(0,61),3600,now)===1,'61 sham → hisoblanadi');
 ok(T.trend([],3600,now)===0&&T.trend(null,3600,now)===0,'boʻsh/null → 0');
 // shakllanayotgan sham: oxirgi sham tugamagan boʻlsa tashlanadi (trend uni hisobga olmaydi)
 const spike=up.concat([{t:1e9+120*3600,c:-5000}]);
 ok(T.trend(spike,3600,1e9+120*3600+60)===1,'shakllanayotgan sham tashlanadi');
 ok(T.trend(spike,3600,1e9+121*3600+60)===-1,'tugagan sham hisobga olinadi')}
// 3) build va align
{const now=1e9+400*86400,B={D1:{bars:mk(300,86400,i=>1000+i)},H4:{bars:mk(300,14400,i=>1000-i,now-300*14400)},H1:{bars:mk(300,3600,i=>1000+i,now-300*3600)}};
 const td=T.build(B,now);ok(td.d1===1&&td.h4===-1&&td.h1===1,'build: D1 ▲ H4 ▼ H1 ▲ '+JSON.stringify(td));
 ok(T.align(td,'buy')===2&&T.align(td,'sell')===1&&T.align(td,'none')===0&&T.align(null,'buy')===0,'align: buy 2, sell 1, none 0');
 ok(T.align({d1:1,h4:1,h1:1},'buy')===3&&T.align({d1:1,h4:1,h1:1},'sell')===0,'align 3/3 va 0/3');
 const e=T.build({},now);ok(e.d1===0&&e.h4===0&&e.h1===0,'boʻsh B → hammasi 0')}
// 4) kill zone chegaralari (NY daqiqalari)
{const z=[[119,false],[120,true],[299,true],[300,false],[419,false],[420,true],[599,true],[600,false],[0,false],[1439,false],[210,true],[1260,false]];
 ok(z.every(([m,e])=>T.kz(m)===e),'kill zone 02:00–05:00 va 07:00–10:00 (NY)')}
// 5) sabablar sanogʻi
{const td={d1:1,h4:1,h1:1};let r=T.reasons({dir:'buy',td,nyMin:130,lvl:true,ote:false,swp:null});
 ok(r.n===3&&r.known===4&&r.a===3,'sabablar: top-down + kz + daraja = 3 (swp nomaʼlum) '+JSON.stringify([r.n,r.known,r.a]));
 r=T.reasons({dir:'sell',td,nyMin:700,lvl:false,ote:false,swp:false});ok(r.n===0&&r.known===5,'qarshi tomon: 0 sabab');
 r=T.reasons({dir:'buy',td:{d1:0,h4:0,h1:0},nyMin:130,lvl:true,ote:true,swp:true});ok(r.items[0].ok===null&&r.n===4&&r.known===4,'top-down maʼlumot yoʻq → nomaʼlum (null), sanoqqa kirmaydi')
 r=T.reasons({dir:'buy',td:{d1:1,h4:0,h1:1},nyMin:130,lvl:true,ote:true,swp:true});ok(r.items[0].ok===null&&r.known===4&&r.n===4,'bitta taymfreym nomaʼlum (H4=0) → top-down null, sanoqqa kirmaydi')}
// 6) HTML: tuzilma, matn, XSS himoyasi, tarixiy qator faqat oltin uchun
{const P={cost:0.4,k:{ge3:{hr:0.389,m:-0.119},lt3:{hr:0.362,m:-0.196},slope:{b:0.029}}};
 const o={dir:'buy',td:{d1:1,h4:1,h1:-1},nyMin:130,lvl:true,ote:true,swp:false,gold:true};
 const h=T.html(o,P);
 ok(/Top-down/.test(h)&&/D1/.test(h)&&/H4/.test(h)&&/H1/.test(h)&&/hamfikr 2\/3/.test(h),'HTML: strelkalar va «hamfikr 2/3»');
 ok(/3\/5 sabab/.test(h)&&/qoida «3 sabab» bajarilgan/.test(h),'HTML: «3/5 sabab» (kz+daraja+OTE; top-down 2/3 sanalmaydi), qoida bajarilgan');
 ok(/38\.9%/.test(h)&&/−0\.12R/.test(h)&&/\+0\.03R/.test(h),'HTML: tarixiy raqamlar (38.9%, −0.12R, +0.03R)');
 ok(!/Tarixda/.test(T.html(Object.assign({},o,{gold:false}),P)),'oltin boʻlmasa tarixiy qator yoʻq');
 ok(T.html({dir:'none',td:{d1:1,h4:1,h1:1}},P).indexOf('tds')<0&&T.html({dir:'none',td:{d1:1,h4:1,h1:1}},P).indexOf('tdh')>0,'setap yoʻq: faqat strelkalar, sabablar roʻyxati yoʻq');
 ok(T.html({dir:'buy',td:{d1:0,h4:0,h1:0}},P)==='','td umuman yoʻq → boʻsh');
 ok(!/<script/.test(T.html(Object.assign({},o),P)),'XSS: <script> yoʻq')}
console.log(bad?('XATOLAR: '+bad):'HAMMASI OK');process.exit(bad?1:0);
