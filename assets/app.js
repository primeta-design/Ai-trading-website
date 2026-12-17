/* AI treyding tahlilchisi — asosiy ilova kodi */
(()=>{
'use strict';
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{if(v==null||v==='')return null;const n=typeof v==='number'?v:Number(String(v).replace(/[\s,]/g,''));return Number.isFinite(n)?n:null};
const str=(v,n=300)=>v==null?'':String(v).slice(0,n);
const SMC=window.SMC;

/* ---------- maʼlumotnomalar ---------- */
const INS={
 XAUUSD:{n:'oltin',tv:'OANDA:XAUUSD',cs:100,pip:.1,q:'USD',cur:'USD',dp:2,rn:5},
 XAGUSD:{n:'kumush',tv:'OANDA:XAGUSD',cs:5000,pip:.01,q:'USD',cur:'USD',dp:3,rn:.25},
 EURUSD:{tv:'OANDA:EURUSD',cs:1e5,pip:1e-4,q:'USD',cur:'EUR, USD',dp:5,rn:.005},
 GBPUSD:{tv:'OANDA:GBPUSD',cs:1e5,pip:1e-4,q:'USD',cur:'GBP, USD',dp:5,rn:.005},
 AUDUSD:{tv:'OANDA:AUDUSD',cs:1e5,pip:1e-4,q:'USD',cur:'AUD, USD',dp:5,rn:.005},
 USDJPY:{tv:'OANDA:USDJPY',cs:1e5,pip:.01,q:'JPY',base:1,cur:'USD, JPY',dp:3,rn:.5},
 USDCAD:{tv:'OANDA:USDCAD',cs:1e5,pip:1e-4,q:'CAD',base:1,cur:'USD, CAD',dp:5,rn:.005},
 USDCHF:{tv:'OANDA:USDCHF',cs:1e5,pip:1e-4,q:'CHF',base:1,cur:'USD, CHF',dp:5,rn:.005},
 GBPJPY:{tv:'OANDA:GBPJPY',cs:1e5,pip:.01,q:'JPY',cur:'GBP, JPY',dp:3,rn:.5},
 EURJPY:{tv:'OANDA:EURJPY',cs:1e5,pip:.01,q:'JPY',cur:'EUR, JPY',dp:3,rn:.5},
 BTCUSD:{n:'Bitcoin',tv:'BITSTAMP:BTCUSD',cs:1,pip:1,q:'USD',cur:'USD',dp:2,c:1,pt:1,rn:500},
 ETHUSD:{n:'Ethereum',tv:'BITSTAMP:ETHUSD',cs:1,pip:1,q:'USD',cur:'USD',dp:2,c:1,pt:1,rn:25},
 US30:{n:'Dow Jones index',tv:'OANDA:US30USD',cs:1,pip:1,q:'USD',cur:'USD',dp:1,pt:1,rn:100},
 NAS100:{n:'Nasdaq 100 index',tv:'OANDA:NAS100USD',cs:1,pip:1,q:'USD',cur:'USD',dp:1,pt:1,rn:50},
 CUSTOM:{tv:'',cs:1,pip:1e-4,q:'USD',cur:'',dp:5}
};
const TD={XAUUSD:'XAU/USD',XAGUSD:'XAG/USD',EURUSD:'EUR/USD',GBPUSD:'GBP/USD',AUDUSD:'AUD/USD',USDJPY:'USD/JPY',USDCAD:'USD/CAD',USDCHF:'USD/CHF',GBPJPY:'GBP/JPY',EURJPY:'EUR/JPY',BTCUSD:'BTC/USD',ETHUSD:'ETH/USD'};
const IV={M1:'1min',M15:'15min',H1:'1h',H4:'4h',D1:'1day'},OUT={M1:600,M15:300,H1:300,H4:200,D1:150},RFX={M15:12e4,H1:6e5,H4:18e5,D1:36e5};
const W=[['htf','Katta taymfreym trendi mos',14],['shift','Kichik TF da CHoCH / BOS',12],['sweep','Likvidlik olingan (sweep)',12],['ob','Order block zonasi',10],['fvg','FVG (imbalans)',9],['pd','Premium / discount, OTE',9],['snr','Kuchli S/R darajasi',8],['crt','CRT modeli',4],['kz','Kill zone vaqti',6],['fund','Fundamental yoʻnalish mos',10],['rr','R:R kamida 1:2',6]];
const BIAS={bullish:'Bullish — oʻsish',bearish:'Bearish — tushish',neutral:'Neytral'};
const RES=[['open','Kutilmoqda'],['tp1','TP1 ✓'],['tp2','TP2 ✓'],['sl','SL ✗'],['be','Breakeven'],['skip','Kirilmadi']];
const SRC={shot:'Claude · skrinshot',data:'Claude · jonli maʼlumot',auto:'Avto-tahlil · jonli'};
const STATE={wait:'Narx zonadan uzoqda — zonaga qaytishini kuting (limit order).',in:'Narx kirish zonasida — kichik TF da tasdiq kuting.',deep:'Narx zonadan oʻtib ketdi, SL hali buzilmagan — ehtiyot boʻling.'};
const FIELDS=['sym','csym','note','wfund','bal','acct','risk','cs','kurs','e','sl','t1','t2','thr','rf','model','snd','srisk','sspr','slev','sthr','sdl','srf'];
const TABS=['asosiy','grafik','skalping','ai','jurnal','sozlama'];
const AV='2026-10-21';

const LS={get:k=>{try{return JSON.parse(localStorage.getItem('aitt.'+k))}catch{return null}},set:(k,v)=>{try{localStorage.setItem('aitt.'+k,JSON.stringify(v))}catch{}}};
const KEY={get:k=>{try{return localStorage.getItem('aitt.key.'+k)||''}catch{return''}},set:(k,v)=>{try{v?localStorage.setItem('aitt.key.'+k,v):localStorage.removeItem('aitt.key.'+k)}catch{}}};
const S={view:{g:'robot',s:'robot'},trades:[],tconf:null,dopen:{},A:null,F:null,auto:null,files:[],urls:[],busy:false,fbusy:false,manual:false,last:null,lastAuto:null,lastState:null,kzWas:null,fired:{},jdirty:false,tab:'signal',ctf:'M15',journal:[],liveOn:false,connMode:'settings',tvKey:''};
const POLL={t:null,busy:false,stamps:[],until:0,err:{},stop:false};
const SC={on:false,res:null,tf:'M1',fired:{},kzPrev:null,c1:null},CACHE={},MAIN=['M15','H1','H4','D1'];
let ac=null,ctl=null,fctl=null,BARS={},LV={sym:''},ch=null,cs=null,pls=[],drawn=null,dip=null,sch=null,scs=null,se9=null,se21=null,sdrawn=null,spls=[];

/* ---------- yordamchilar ---------- */
const ins=()=>INS[$('sym').value]||INS.CUSTOM;
const sym=()=>$('sym').value==='CUSTOM'?((($('csym').value||'').trim().toUpperCase().replace(/[^A-Z0-9.:_\/-]/g,'').slice(0,20))||'CUSTOM'):$('sym').value;
const tdSym=()=>{const v=$('sym').value;if(v!=='CUSTOM')return TD[v]||null;const s=sym();if(s==='CUSTOM')return null;return /^[A-Z]{6}$/.test(s)?s.slice(0,3)+'/'+s.slice(3):s};
const tvSym=()=>{const v=$('sym').value;return v==='CUSTOM'?sym():(INS[v].tv||sym())};
const dec=x=>(String(x).split('.')[1]||'').length;
const dpOf=()=>{if($('sym').value!=='CUSTOM')return ins().dp;const A=S.A,v=A?[A.el,A.sl,A.t1,A.price].filter(x=>x!=null):[];return v.length?Math.min(5,Math.max(...v.map(dec))):2};
const f=(n,dp=dpOf())=>n==null||!Number.isFinite(+n)?'—':(+n).toLocaleString('en-US',{minimumFractionDigits:dp,maximumFractionDigits:dp});
const usc=()=>$('acct').value==='USC';
const money=n=>(n<0?'−':'')+(usc()?'':'$')+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+(usc()?' USC':'');
const hm=d=>new Date(d).toLocaleTimeString('uz',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const MON=['yan','fev','mar','apr','may','iyn','iyl','avg','sen','okt','noy','dek'];
const dt=d=>{const x=new Date(d);return `${x.getDate()}-${MON[x.getMonth()]} ${hm(x)}`};
const D=d=>d==='buy'?'BUY':d==='sell'?'SELL':'—';
const st=m=>{$('st').textContent=m};
const fst=m=>{$('fst').textContent=m};
const lst=m=>{$('lst').textContent=m};
const grade=(sc,thr)=>sc>=thr?'A+ signal':sc>=75?'Yaxshi setap':sc>=60?'Oʻrtacha — ehtiyot boʻling':'Kirmang — shartlar kam';
const theme=()=>matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
function pj(t){t=String(t||'').trim();try{return JSON.parse(t)}catch{}const m=t.match(/```(?:json)?\s*([\s\S]*?)```/);if(m)try{return JSON.parse(m[1])}catch{}for(const[o,c]of[['{','}'],['[',']']]){const a=t.indexOf(o),b=t.lastIndexOf(c);if(a>=0&&b>a)try{return JSON.parse(t.slice(a,b+1))}catch{}}return null}

/* ---------- sessiyalar va kill zone ---------- */
function sess(d=new Date()){
 let p;try{p=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(d)}catch{return{kz:false,label:'—',closed:false,next:null,ny:''}}
 const g=k=>(p.find(x=>x.type===k)||{}).value,t=(+g('hour')%24)*60+(+g('minute')),wd=g('weekday'),cr=!!ins().c;
 const closed=!cr&&(wd==='Sat'||(wd==='Sun'&&t<1020)||(wd==='Fri'&&t>=1020));
 const z=[['London kill zone',120,300,1],['New York kill zone',420,600,1],['London close',600,720,0],['Osiyo sessiyasi',1200,1440,0]].find(x=>t>=x[1]&&t<x[2]);
 const sb=[[180,240],[600,660],[840,900]].some(x=>t>=x[0]&&t<x[1]);
 const kz=!closed&&(!!(z&&z[3])||sb);
 const label=closed?'Bozor yopiq (dam olish)':z?z[0]+(sb?' · Silver Bullet':''):sb?'Silver Bullet oynasi':'Sessiyalar oraligʻi';
 const nx=[[120,'London kill zone'],[420,'New York kill zone']].map(([a,n])=>({n,m:(((a-t)%1440)+1440)%1440||1440})).sort((a,b)=>a.m-b.m)[0];
 return{kz,label,closed,next:{n:nx.n,at:d.getTime()+nx.m*6e4},ny:String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
}

/* ---------- lot va risk ---------- */
function calcL(E,SL,T1,T2,opt){
 const I=ins(),bal=num($('bal').value),rp=opt&&opt.rp!=null?opt.rp:num($('risk').value),cs0=num($('cs').value),add=Math.max(0,(opt&&opt.add)||0);
 const o={E,SL,T1,T2,ok:false};
 if(!(E>0&&SL>0)||E===SL){o.msg='Kirish va stop-loss narxini kiriting.';return o}
 o.dir=SL<E?'buy':'sell';o.dist=Math.abs(E-SL);
 let q=1;
 if(I.q!=='USD'){if(I.base)q=1/E;else{const k=num($('kurs').value);if(!(k>0)){o.msg=`Kontrakt sozlamalarida USD/${I.q} kursini kiriting.`;return o}q=1/k}}
 if(!(cs0>0)){o.msg='1 lot hajmini kiriting.';return o}
 if(!(bal>0&&rp>0)){o.msg='Balans va risk foizini kiriting.';return o}
 const vpl=cs0*q,risk=bal*rp/100,raw=risk/((o.dist+add)*vpl);
 let lot=Math.floor(raw/0.01+1e-9)*0.01;o.min=lot<0.01;if(o.min)lot=0.01;
 Object.assign(o,{lot,raw,risk,vpl,bal,real:lot*(o.dist+add)*vpl,ok:true});
 const s=o.dir==='buy'?1:-1;
 if(T1!=null){o.rr1=(T1-E)*s/o.dist;o.p1=(T1-E)*s*lot*vpl}
 if(T2!=null){o.rr2=(T2-E)*s/o.dist;o.p2=(T2-E)*s*lot*vpl}
 return o;
}
const calc=()=>calcL(num($('e').value),num($('sl').value),num($('t1').value),num($('t2').value));
const calcA=A=>A&&A.dir!=='none'&&A.el!=null?calcL((A.el+A.eh)/2,A.sl,A.t1,A.t2):{ok:false};

/* ---------- konfluens bali ---------- */
function nextEv(win){const F=S.F;if(!F||F.sym!==sym())return null;const now=Date.now(),e=F.events.find(e=>e.imp==='high'&&e.t>=now-15*6e4&&e.t<=now+win*6e4);return e?{...e,m:Math.round((e.t-now)/6e4)}:null}
function score(c0=calc(),A=S.A){
 if(!A||A.dir==='none'||A.sym!==sym())return null;
 const dir=A.dir,c={};
 for(const k of['htf','shift','sweep','ob','fvg','pd','snr','crt']){const x=(A.checks||{})[k]||{};c[k]={ok:!!x.ok,note:x.note||''}}
 const E=c0.E!=null?c0.E:(A.el+A.eh)/2,r=A.range;
 if(r&&r.high>r.low&&E){const pos=(E-r.low)/(r.high-r.low),ote=dir==='buy'?pos>=.21&&pos<=.38:pos>=.62&&pos<=.79;c.pd=pos<0||pos>1?{ok:false,note:'Kirish narxi diapazondan tashqarida'}:{ok:dir==='buy'?pos<.5:pos>.5,note:`Kirish diapazonning ${Math.round(pos*100)}% qismida — ${pos<.5?'discount':'premium'}${ote?', OTE ichida':''}`}}
 const s=sess();c.kz={ok:s.kz,note:s.label};
 const F=S.F;
 if(F&&F.sym===A.sym&&Date.now()-F.t<6*36e5){const ok=(F.bias==='bullish'&&dir==='buy')||(F.bias==='bearish'&&dir==='sell');c.fund={ok,note:'Fundamental: '+BIAS[F.bias]}}
 else c.fund={ok:false,na:true,note:!KEY.get('an')?'Claude kaliti yoʻq — fundamental hisobga olinmadi, bal texnik shartlardan hisoblandi.':F&&F.sym===A.sym?'Fundamental tahlil eskirgan — «Yangilash» ni bosing. Hozircha bal texnik shartlardan.':'Fundamental tahlil qilinmagan — bal texnik shartlardan hisoblandi.'};
 const rr=c0.ok&&c0.dir===dir&&c0.rr1!=null?c0.rr1:null;c.rr={ok:rr!=null&&rr>=2,note:rr!=null?`TP1 gacha 1:${rr.toFixed(2)}`:'Hisoblanmadi'};
 const tot=W.reduce((a,[k,,w])=>a+(c[k].na?0:w),0);
 let sc=Math.round(W.reduce((a,[k,,w])=>a+(c[k].ok?w:0),0)/tot*100);
 const gate=nextEv(60);if(gate)sc=Math.min(sc,50);
 return{sc,c,gate,old:!A.sample&&A.src!=='auto'&&Date.now()-A.t>4*36e5};
}
const ckHTML=(R,WL=W)=>WL.map(([k,l,w])=>{const x=R&&R.c[k],s=x&&!x.na?(x.ok?'ok':'no'):'na';return `<li class="${s}"><span class="mk" aria-label="${s==='ok'?'bajarilgan':s==='no'?'yoʻq':'hisobga olinmadi'}">${s==='ok'?'✓':s==='no'?'✗':'·'}</span><span><b>${esc(l)}</b>${x&&x.note?`<br><span class="mute">${esc(x.note)}</span>`:''}</span><span class="wt">${x&&x.na?'—':(x&&x.ok?'+':'')+w}</span></li>`}).join('');
function ring(id,sc,thr){$('sc'+id).textContent=sc==null?'–':sc;$('arc'+id).setAttribute('stroke-dasharray',`${((sc||0)*2.639).toFixed(1)} 264`);$('arc'+id).setAttribute('stroke',sc==null?'var(--line)':sc>=thr?'var(--buy)':sc>=60?'var(--cob)':'var(--sell)')}

/* ---------- daraja xaritasi (Signal kartasi) ---------- */
function draw(c0=calc()){
 const svg=$('map'),w=Math.max(280,svg.clientWidth||320),h=Math.round(Math.min(340,Math.max(240,w*.62))),A=S.A,same=A&&A.sym===sym();
 svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.setAttribute('height',h);
 const core=[c0.E,c0.SL,c0.T1,c0.T2].filter(v=>v!=null&&Number.isFinite(v));
 if(same&&A.dir!=='none'&&A.el!=null)core.push(A.el,A.eh);
 if(same&&A.price!=null)core.push(A.price);
 if(core.length<2){svg.innerHTML=`<text x="${w/2}" y="${h/2}" text-anchor="middle" fill="var(--mute)" font-size="14">Darajalar tahlildan keyin shu yerda chiziladi</text>`;return}
 let lo=Math.min(...core),hi=Math.max(...core);const sp=hi-lo||Math.abs(hi)*.002||1;
 const inR=p=>p!=null&&p>=lo-sp*.5&&p<=hi+sp*.5,L=[],B=[];
 if(same){
  if(A.dir!=='none'&&A.el!=null)B.push({a:A.el,b:A.eh,c:'var(--cob)',o:.25,l:'Kirish zonasi'});
  for(const z of (A.zones||[]).slice(0,4))if(inR(z.bottom)&&inR(z.top))B.push({a:z.bottom,b:z.top,c:z.side==='bullish'?'var(--buy)':'var(--sell)',o:z.kind==='FVG'?.1:.16,l:`${z.kind} ${z.tf}`.trim(),d:z.kind==='FVG'});
  if(A.price!=null)L.push({p:A.price,c:'var(--ink)',w:1.5,d:'6 4',l:'Narx'});
  for(const q of (A.liq||[]).slice(0,4))if(inR(q.price))L.push({p:q.price,c:'var(--mute)',w:1,d:'2 4',l:q.kind+(q.swept?' ✓':'')});
  for(const q of (A.levels||[]).slice(0,3))if(inR(q.price))L.push({p:q.price,c:'var(--mute)',w:1,d:'',l:q.kind==='support'?'S':'R'});
 }
 if(c0.ok){L.push({p:c0.SL,c:'var(--sell)',w:2,l:'SL'},{p:c0.E,c:'var(--cob)',w:2,l:'Kirish'});if(c0.T1!=null)L.push({p:c0.T1,c:'var(--buy)',w:2,l:'TP1'});if(c0.T2!=null)L.push({p:c0.T2,c:'var(--buy)',w:2,l:'TP2'})}
 for(const v of[...L.map(l=>l.p),...B.flatMap(b=>[b.a,b.b])]){lo=Math.min(lo,v);hi=Math.max(hi,v)}
 const pd=(hi-lo)*.07||1;lo-=pd;hi+=pd;
 const y=p=>8+(hi-p)/(hi-lo)*(h-16),xr=w-136;
 let s='';
 if(c0.ok){const x0=Math.round(xr*.42),tg=c0.T2!=null?c0.T2:c0.T1;
  s+=`<rect x="${x0}" width="${xr-x0}" y="${Math.min(y(c0.E),y(c0.SL))}" height="${Math.abs(y(c0.E)-y(c0.SL))}" fill="var(--sell)" fill-opacity=".14"/>`;
  if(tg!=null)s+=`<rect x="${x0}" width="${xr-x0}" y="${Math.min(y(c0.E),y(tg))}" height="${Math.abs(y(c0.E)-y(tg))}" fill="var(--buy)" fill-opacity=".14"/>`}
 s+=B.map(b=>`<rect x="0" width="${xr}" y="${Math.min(y(b.a),y(b.b))}" height="${Math.max(2,Math.abs(y(b.a)-y(b.b)))}" fill="${b.c}" fill-opacity="${b.o}"${b.d?` stroke="${b.c}" stroke-dasharray="4 3"`:''}/>`).join('');
 s+=L.map(l=>`<line x1="0" x2="${xr}" y1="${y(l.p)}" y2="${y(l.p)}" stroke="${l.c}" stroke-width="${l.w}"${l.d?` stroke-dasharray="${l.d}"`:''}/>`).join('');
 let lb=[...L.map(l=>({y:y(l.p),t:`${l.l} ${f(l.p)}`,c:l.c,m:l.c==='var(--mute)'})),...B.map(b=>({y:y((b.a+b.b)/2),t:b.l,c:b.c,m:true}))];
 const mx=Math.floor((h-12)/16);while(lb.length>mx){let i=-1;for(let j=lb.length-1;j>=0;j--)if(lb[j].m){i=j;break}lb.splice(i<0?lb.length-1:i,1)}
 lb.sort((a,b)=>a.y-b.y);
 for(let i=1;i<lb.length;i++)if(lb[i].y<lb[i-1].y+16)lb[i].y=lb[i-1].y+16;
 const ov=lb.length?lb[lb.length-1].y-(h-8):0;if(ov>0)for(const l of lb)l.y-=ov;
 s+=`<line x1="${xr}" x2="${xr}" y1="0" y2="${h}" stroke="var(--line)"/>`;
 s+=lb.map(l=>`<text x="${xr+8}" y="${(l.y+4.5).toFixed(1)}" font-size="13" font-weight="600" fill="${l.c}">${esc(l.t)}</text>`).join('');
 svg.innerHTML=s;
}

/* ---------- Signal tabi ---------- */
function renderSig(){
 const A=S.A,c0=calc(),R=score(c0),thr=+$('thr').value,sc=R?R.sc:null,I=ins();
 $('samp').hidden=!(A&&A.sample);
 ring('',sc,thr);
 $('gr').textContent=!A?'Tahlil yoʻq':A.sym!==sym()?'Bu instrument tahlil qilinmagan':A.dir==='none'?'Savdo yoʻq — kuting':grade(sc,thr);
 $('sm').textContent=A?[A.sym,A.sample?'namuna':SRC[A.src]||SRC.shot,'tahlil '+hm(A.t)+(R&&R.old?' · eskirgan':'')].filter(Boolean).join(' · '):'Jonli grafikdan foydalaning yoki skrinshot yuklang.';
 const g=[];
 if(R&&R.gate){const m=R.gate.m;g.push(`${R.gate.cur} ${R.gate.title} — ${m>=0?m+' daqiqadan keyin':(-m)+' daqiqa oldin chiqdi'}. Yangilik atrofida kirmang: bal 50 bilan cheklandi.`)}
 if(R&&R.old)g.push('Tahlil 4 soatdan eski. Qayta tahlil qiling.');
 if(A&&A.sym!==sym())g.push(`Oxirgi tahlil ${A.sym} uchun. ${sym()} uchun yangi tahlil qiling.`);
 $('gate').hidden=!g.length;$('gate').textContent=g.join(' ');
 $('ld').textContent=c0.ok?D(c0.dir):'Kirish va SL ni kiriting';$('ld').className=c0.ok?c0.dir:'';$('ld').parentElement.classList.toggle('empty',!c0.ok);
 $('lot').textContent=c0.ok?c0.lot.toFixed(2):'–';
 const kv=[['Risk',c0.ok?`${money(c0.real)} · ${(c0.real/c0.bal*100).toFixed(2)}%`:'—'],
  ['Kirish narxi',c0.ok?f(c0.E):'—'],
  ['TP1 foyda',c0.ok&&c0.p1!=null?`${c0.p1>=0?'+':''}${money(c0.p1)} · 1:${c0.rr1.toFixed(2)}`:'—'],
  ['TP2 foyda',c0.ok&&c0.p2!=null?`${c0.p2>=0?'+':''}${money(c0.p2)} · 1:${c0.rr2.toFixed(2)}`:'—'],
  ['SL masofasi',c0.ok?f(c0.dist)+(I.pt?' punkt':` · ${(c0.dist/I.pip).toFixed(1)} pips`):'—'],
  [I.pt?'1 punkt, 1 lot':'1 pip, 1 lot',c0.ok?money(c0.vpl*(I.pt?1:I.pip)):'—']];
 $('kv').innerHTML=kv.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');
 const m=[];
 if(!c0.ok)m.push(c0.msg);else{
  if(c0.min)m.push(`Hisoblangan lot ${c0.raw.toFixed(3)} — minimal 0.01 dan kichik. 0.01 bilan risk ${money(c0.real)} boʻladi.`);
  if(c0.real/c0.bal*100>2.0001)m.push('Risk balansning 2% idan yuqori.');
  if(c0.rr1!=null&&c0.rr1<=0)m.push('TP1 notoʻgʻri tomonda.');
  if(c0.lot>50)m.push('Lot juda katta — balans va SL ni tekshiring.');
  if(A&&A.dir!=='none'&&A.sym===sym()&&!S.manual)m.push('Kirish — zona oʻrtasi (50%), limit order. Darajalarni oʻzgartirsangiz, lot qayta hisoblanadi.');
 }
 $('cm').textContent=m.join(' ');
 $('ck').innerHTML=ckHTML(R);
 const P=[];
 if(A){if(A.summary)P.push(['',A.summary]);if(A.dir==='none'&&A.wait)P.push(['Nimani kutish kerak: ',A.wait]);if(A.model)P.push(['Model: ',A.model]);if(A.trigger&&A.dir!=='none')P.push(['Kirish sharti: ',A.trigger]);if(A.inval)P.push(['Bekor boʻladi: ',A.inval]);if(A.dir!=='none')P.push(['Chiqish: ','TP1 da pozitsiyaning yarmini yoping va SL ni kirish narxiga (breakeven) suring, qolganini TP2 gacha olib boring.']);for(const x of A.warnings||[])P.push(['Diqqat: ',x])}
 $('sum').innerHTML=P.map(([a,b])=>`<p>${a?`<b>${esc(a)}</b>`:''}${esc(b)}</p>`).join('');
 const dp=dpOf();
 $('det').innerHTML=A?[
  ['Trend',`katta TF: ${A.htf||'—'} · kichik TF: ${A.ltf||'—'}`],
  ['Tuzilma',(A.structure||[]).map(s=>`${s.tf} ${s.type} ${s.dir} ${f(s.price,dp)}`).join('; ')||'—'],
  ['Zonalar',(A.zones||[]).map(z=>`${z.tf} ${z.kind} ${z.side} ${f(z.bottom,dp)}–${f(z.top,dp)}`).join('; ')||'—'],
  ['Likvidlik',(A.liq||[]).map(q=>`${q.kind} ${f(q.price,dp)}${q.swept?' (olingan)':''}`).join('; ')||'—'],
  ['S/R',(A.levels||[]).map(q=>`${q.kind} ${f(q.price,dp)} ${q.strength}`).join('; ')||'—'],
  ['Diapazon',A.range?`${f(A.range.low,dp)} – ${f(A.range.high,dp)} · oʻrtasi ${f((A.range.low+A.range.high)/2,dp)}`:'—']
 ].map(([a,b])=>`<p><b>${esc(a)}:</b> ${esc(b)}</p>`).join(''):'';
 draw(c0);
}

function renderFund(){
 const F=S.F,tb=$('ev').tBodies[0];
 if(!F){$('fb').textContent='—';$('fb').className='n';$('fp').textContent='';$('fd').innerHTML='';$('fs').textContent='Hali yangilanmagan. «Yangilash» ni bosing: Claude internetdan iqtisodiy taqvim va yangiliklarni qidiradi (Claude API kaliti kerak). Kalitsiz ham Asosiy tabida jonli taqvim va yangiliklar bor.';$('fr').textContent='';tb.innerHTML='';$('evn').textContent='';$('hl').innerHTML='';$('src').innerHTML='';return}
 $('fb').textContent=BIAS[F.bias];$('fb').className='n '+(F.bias==='bullish'?'buy':F.bias==='bearish'?'sell':'');
 $('fp').textContent=[F.sym,F.price!=null?'narx '+f(F.price,F.dp)+(F.pn?` (${F.pn})`:''):'',`kuchi ${F.str}/3`,'yangilangan '+dt(F.t)].filter(Boolean).join(' · ');
 $('fd').innerHTML=F.drivers.map(d=>`<li>${esc(d)}</li>`).join('');
 $('fs').textContent=F.summary;$('fr').textContent=F.risk?'Yoʻnalishni nima oʻzgartirishi mumkin: '+F.risk:'';
 const now=Date.now(),nx=F.events.find(e=>e.imp==='high'&&e.t>now);
 tb.innerHTML=F.events.map(e=>{const m=Math.round((e.t-now)/6e4),past=m<-5;return `<tr class="${past?'past':''}${e===nx?' nx':''}"><td>${esc(dt(e.t))}${!past&&m<=1440?`<br><span class="mute">${m<=0?'hozir':m<60?m+' daqiqadan keyin':Math.round(m/60)+' soatdan keyin'}</span>`:''}</td><td>${esc(e.cur)}</td><td>${esc(e.title)}</td><td><span class="imp ${e.imp}">${e.imp==='high'?'Yuqori':'Oʻrta'}</span></td><td>${esc([e.fc||'–',e.pv||'–',e.ac||'–'].join(' / '))}</td></tr>`}).join('');
 $('evn').textContent=F.events.length?'Vaqtlar sizning soatingizda. Yuqori taʼsirli yangilikdan 30 daqiqa oldin va keyin yangi savdo ochmang.':'Muhim voqealar topilmadi.';
 $('hl').innerHTML=F.heads.map(x=>`<li>${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>`:esc(x.title)}${x.src?` <span class="mute">· ${esc(x.src)}</span>`:''}</li>`).join('')||'<li class="mute">Yangilik topilmadi.</li>';
 $('src').innerHTML=F.src.map(x=>`<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title||x.url)}</a></li>`).join('')||'<li class="mute">—</li>';
 if(F.sym!==sym()&&!S.fbusy)fst(`Bu maʼlumot ${F.sym} uchun. ${sym()} uchun «Yangilash» ni bosing.`);
}

function renderMon(){
 $('thv').textContent=$('thr').value;
 const A=S.A,c0=calc(),L=[],dp=dpOf();
 if(A&&A.dir!=='none'&&A.sym===sym()&&!A.sample)L.push(['Kirish zonasi yuqorisi',A.eh],['Kirish zonasi pasti',A.el]);
 if(c0.ok){L.push(['Stop-loss',c0.SL]);if(c0.T1!=null)L.push(['TP1',c0.T1]);if(c0.T2!=null)L.push(['TP2',c0.T2])}
 $('tva').innerHTML=L.length?L.map(([a,v])=>`<li><span>${esc(a)}</span><b>${esc(f(v))}</b><button data-c="${esc((+v).toFixed(dp))}">Nusxa</button></li>`).join(''):'<li class="mute">Avval tahlil qiling yoki darajalarni kiriting.</li>';
}

/* ---------- jurnal (shu qurilmada) ---------- */
function jLoad(){const a=LS.get('journal');S.journal=Array.isArray(a)?a.filter(x=>x&&x.id):[]}
function jSave(){LS.set('journal',S.journal.slice(0,1000))}
function renderJ(){
 if($('jt').contains(document.activeElement)&&document.activeElement.tagName==='SELECT')S.jdirty=true;
 const rows=S.journal,thr=+$('thr').value,cl=rows.filter(r=>['tp1','tp2','sl','be'].includes(r.res)),wr=a=>a.length?a.filter(r=>r.res==='tp1'||r.res==='tp2').length/a.length:null;
 const w=wr(cl),Rs=cl.map(r=>r.R).filter(Number.isFinite),avg=Rs.length?Rs.reduce((a,b)=>a+b,0)/Rs.length:0;
 $('jw').textContent=w==null?'—':Math.round(w*100)+'%';
 $('jn').textContent=cl.length?`${cl.length} ta yopilgan savdo · oʻrtacha ${avg>=0?'+':''}${avg.toFixed(2)}R${cl.length<20?' · 20 tadan keyin ishonchliroq boʻladi':''}`:'Hali yopilgan savdo yoʻq.';
 const hi=cl.filter(r=>r.sc!=null&&r.sc>=thr),lo=cl.filter(r=>r.sc!=null&&r.sc<thr);
 $('jb').innerHTML=[[`Bal ${thr}+`,hi],[`Bal ${thr} dan past`,lo],['Hammasi',cl]].map(([l,a])=>{const v=wr(a);return `<div class="bar"><span>${esc(l)}</span><s><i style="width:${v==null?0:Math.round(v*100)}%"></i></s><b>${v==null?'—':Math.round(v*100)+'%'} <span class="mute">(${a.length})</span></b></div>`}).join('');
 if(S.jdirty&&$('jt').contains(document.activeElement))return;S.jdirty=false;
 $('jt').tBodies[0].innerHTML=rows.map(r=>{const dp=Number.isInteger(r.dp)?r.dp:2;return `<tr><td>${esc(dt(r.t))}</td><td><b class="${r.dir==='buy'?'buy':'sell'}">${esc(r.sym)} ${D(r.dir)}</b> ${esc((+r.lot||0).toFixed(2))} lot${r.mode==='scalp'?' · skalp':''}${Number.isFinite(r.R)&&r.res!=='open'?` · ${r.R>=0?'+':''}${(+r.R).toFixed(2)}R`:''}</td><td>${r.sc==null?'—':esc(r.sc)}</td><td>${esc(f(r.e,dp))} · SL ${esc(f(r.sl,dp))} · TP ${esc(f(r.t1,dp))}</td><td><select data-id="${esc(r.id)}" aria-label="Natija">${RES.map(([v,l])=>`<option value="${v}"${r.res===v?' selected':''}>${l}</option>`).join('')}</select></td><td><button data-del="${esc(r.id)}">Oʻchirish</button></td></tr>`}).join('');
}

/* ---------- jonli panel ---------- */
const live3=()=>{const s=tdSym();return['M15','H1','H4'].every(k=>BARS[k]&&BARS[k].bars&&BARS[k].s===s)};
function renderLive(){
 const A=S.auto,thr=+$('thr').value,c1=calcA(A),R=A&&A.dir!=='none'?score(c1,A):null,sc=R?R.sc:null;
 ring('2',sc,thr);
 $('gr2').textContent=!A?(BARS.M15?'Maʼlumot yetarli emas':'Maʼlumot kutilmoqda'):A.dir==='none'?'Savdo yoʻq — kuting':grade(sc,thr);
 $('st2').textContent=A?(A.dir==='none'?A.wait:STATE[A.state]||''):'';
 $('ld2').textContent=c1.ok?D(c1.dir):'Setap kutilmoqda';$('ld2').className=c1.ok?c1.dir:'';$('ld2').parentElement.classList.toggle('empty',!c1.ok);$('lot2').textContent=c1.ok?c1.lot.toFixed(2):'–';
 $('lv2').innerHTML=(A&&A.dir!=='none'?[['Kirish zonasi',`${f(A.el)}–${f(A.eh)}`],['Stop-loss',f(A.sl)],['TP1',f(A.t1)+(c1.rr1!=null?' · 1:'+c1.rr1.toFixed(1):'')],['TP2',f(A.t2)+(c1.rr2!=null?' · 1:'+c1.rr2.toFixed(1):'')]]:[]).map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');
 $('ck2').innerHTML=ckHTML(R);
 const P=[];if(A){if(A.dir!=='none'&&A.summary)P.push(['',A.summary]);if(R&&R.gate)P.push(['Diqqat: ',`${R.gate.cur} ${R.gate.title} — ${R.gate.m>=0?R.gate.m+' daqiqadan keyin':(-R.gate.m)+' daqiqa oldin chiqdi'}. Bal 50 bilan cheklandi.`]);for(const x of A.warnings||[])P.push(['Diqqat: ',x])
  if(A.dir==='none'&&A.done&&BARS.M15&&BARS.M15.bars&&BARS.M15.s===tdSym()){const B=BARS.M15.bars;let nx=null;try{nx=SCALP.next(A.done.dir,B,B[B.length-1].c,{stf:'M15',liq:A.liq,fmt:v=>f(v)})}catch{}if(nx){P.push([`Oxirgi ${D(A.done.dir)} setap TP1 ga yetdi. Keyin nima boʻladi: `,nx.verdict]);for(const x of nx.lines)P.push(['',x])}}}
 $('sum2').innerHTML=P.map(([a,b])=>`<p>${a?`<b>${esc(a)}</b>`:''}${esc(b)}</p>`).join('');
 $('use2').disabled=!(A&&A.dir!=='none');$('take2').disabled=!(A&&A.dir!=='none');
 $('open2').hidden=!(S.A&&S.A.src==='data'&&S.A.sym===sym());
 ui();renderHome();
}
function renderAll(){renderSig();renderFund();renderMon();renderJ();renderLive();renderScalp();renderTrades();renderSetup();renderHome()}

/* ---------- ogohlantirishlar ---------- */
function beep(){if(!$('snd').checked)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.resume)ac.resume();const t=ac.currentTime;for(let i=0;i<3;i++){const o=ac.createOscillator(),g=ac.createGain(),s=t+i*.28;o.frequency.value=i===2?1175:880;g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.25,s+.02);g.gain.exponentialRampToValueAtTime(.0001,s+.2);o.connect(g);g.connect(ac.destination);o.start(s);o.stop(s+.22)}}catch{}}
function sysNotify(m){try{if(!('Notification' in window)||Notification.permission!=='granted'||!LS.get('notify'))return;const o={body:m,icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:'aitt-'+Date.now(),vibrate:[200,100,200]};if('serviceWorker' in navigator)navigator.serviceWorker.ready.then(r=>r.showNotification('AI treyding',o)).catch(()=>{});else new Notification('AI treyding',o)}catch{}}
function alertMe(m){$('tt').textContent=m;$('toast').hidden=false;clearTimeout(S.tt);S.tt=setTimeout(()=>{$('toast').hidden=true},20000);const li=document.createElement('li');li.textContent=hm(Date.now())+' — '+m;const ph=$('log').querySelector('.mute');if(ph)ph.remove();$('log').prepend(li);while($('log').children.length>6)$('log').lastChild.remove();beep();sysNotify(m);try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch{}}
function checkAlerts(){
 const A=S.A,R=score(),thr=+$('thr').value,sc=R?R.sc:null;
 if(A&&!A.sample&&A.src!=='auto'&&sc!=null&&sc>=thr&&!R.old&&(S.last==null||S.last<thr))alertMe(`${A.sym} ${D(A.dir)}: bal ${sc}/100 — chegaradan (${thr}) oshdi. Darajalarni tekshiring.`);
 S.last=sc;
 const s=sess();if(S.kzWas===false&&s.kz)alertMe(`${s.label} boshlandi.`);S.kzWas=s.kz;
 const e=nextEv(15);if(e&&e.m>=0){const k=e.t+e.title;if(!S.fired[k]){S.fired[k]=1;alertMe(`${e.m} daqiqadan keyin: ${e.cur} ${e.title} (yuqori taʼsir).`)}}
}
function checkLive(){
 if(!S.liveOn){S.lastAuto=null;S.lastState=null;return}
 const A=S.auto,thr=+$('thr').value,R=A&&A.dir!=='none'?score(calcA(A),A):null,sc=R?R.sc:null;
 if(sc!=null&&sc>=thr&&(S.lastAuto==null||S.lastAuto<thr))alertMe(`Jonli: ${A.sym} ${D(A.dir)} — bal ${sc}/100. Kirish zonasi ${f(A.el)}–${f(A.eh)}.`);
 S.lastAuto=sc;
 const s1=A&&A.dir!=='none'?A.state:null;if(s1==='in'&&S.lastState!=='in')alertMe(`${A.sym}: narx ${D(A.dir)} kirish zonasiga keldi (${f(A.el)}–${f(A.eh)}).`);S.lastState=s1;
}
const RIB={k:'',segs:[]},RIBL={as:'Osiyo',lo:'London KZ',ny:'New York KZ'},RIBS={as:'Osiyo',lo:'London',ny:'NY'};
function nyMin(d){try{const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(d),g=k=>+(p.find(x=>x.type===k)||{}).value;return(g('hour')%24)*60+g('minute')}catch{return-1}}
function ribbon(d){
 const el=$('rib');if(!el)return;const d0=new Date(d);d0.setHours(0,0,0,0);const wide=el.clientWidth>=640,key=d0.toDateString()+wide;
 if(RIB.k!==key){RIB.k=key;RIB.segs=[];let cur=null;
  for(let i=0;i<96;i++){const m=nyMin(new Date(d0.getTime()+i*9e5)),k=m>=120&&m<300?'lo':m>=420&&m<600?'ny':m>=1200?'as':'';
   if(cur&&cur.k===k)cur.b=i+1;else{if(cur)RIB.segs.push(cur);cur=k?{k,a:i,b:i+1}:null}}
  if(cur)RIB.segs.push(cur);
  el.innerHTML=RIB.segs.map(g=>`<i class="${g.k}" style="left:${g.a/.96}%;width:${(g.b-g.a)/.96}%">${(wide?RIBL:RIBS)[g.k]}</i>`).join('')+'<s></s>'}
 const fr=(d-d0)/864e5;el.lastElementChild.style.left=(fr*100).toFixed(2)+'%';
 el.setAttribute('aria-label','Bugungi savdo sessiyalari (mahalliy vaqt): '+RIB.segs.map(g=>`${RIBL[g.k]} ${hm(d0.getTime()+g.a*9e5)}–${hm(d0.getTime()+g.b*9e5)}`).join(', '));
}
function tick(){const d=new Date(),s=sess(d);ribbon(d);$('now').textContent=hm(d);$('kz').textContent=s.label;$('kz').className='kz'+(s.kz?' on':'');$('kzn').textContent=s.closed||!s.next?'':`Keyingi: ${s.next.n} — ${hm(s.next.at)} · New York ${s.ny}`;renderSig();renderFund();renderMon();renderLive();checkAlerts();checkLive();runTrades();SC.kzPrev=s.kz;renderScalp();renderTrades();renderHome()}

/* ---------- Claude uchun promptlar ---------- */
const INTRO='You are a strict institutional price-action analyst. Methods: Smart Money Concepts (market structure, BOS, CHoCH, order blocks, breaker blocks, fair value gaps, liquidity: equal highs/lows, BSL/SSL, inducement, sweeps), ICT (premium/discount, OTE 62-79%, displacement, market structure shift, kill zones, silver bullet), classic support/resistance (SNR, S/R flips) and CRT (candle range theory: a higher-timeframe candle\'s range, a sweep of its high or low that closes back inside, targeting the opposite end).';
function timeTxt(){const s=sess();return `Trader's local time now: ${new Date().toString()}. New York time: ${s.ny}. Session: ${s.label}.`}
function rulesTxt(img){return `Rules:
- ${img?'Read prices only from the price scale, price labels and visible candles. If a value cannot be read reliably, use null. Never invent levels.':'Use the candle data as the source of truth for every price. Never invent levels.'}
${img?`- Identify each screenshot's timeframe from the chart header if visible. Analyse only ${sym()}; if an image is not a price chart, ignore it and say so in warnings.\n`:''}- Work top-down: higher-timeframe bias, then lower-timeframe structure, then the entry model.
- Propose a trade only if a clear SMC/ICT entry model is present. Otherwise set direction "none" and say in wait_for what must happen first.
- Entry zone = the PD array to enter from (order block, FVG or breaker). Stop-loss beyond the swing or block that invalidates the idea, with a small buffer. TP1 = nearest opposing liquidity or level; TP2 = the next draw on liquidity.
- A check is ok only when it is clearly present. Be strict: most setups do not meet every condition. Do not state any win probability.
- range = the current dealing range (swing high and swing low) used for premium/discount.
- Write all text in Uzbek (Latin script), short and concrete. Keep terms such as BOS, CHoCH, FVG, OB, BSL, SSL in English.

Check meanings: htf = higher-timeframe trend agrees with the trade; shift = lower-timeframe CHoCH or BOS in the trade direction; sweep = liquidity taken against the trade just before the shift; ob = entry at a valid order block; fvg = FVG in or next to the entry zone; pd = buy in discount or sell in premium; snr = entry or stop protected by a strong support/resistance level; crt = a CRT pattern supports the trade.

Reply with only this JSON object (numbers as plain numbers without thousands separators, null when unknown):
{"symbol":"${sym()}","timeframes":["H4","M15"],"price":null,"htf_bias":"bullish|bearish|range","ltf_bias":"bullish|bearish|range",
"setup":{"direction":"buy|sell|none","entry_low":null,"entry_high":null,"sl":null,"tp1":null,"tp2":null,"model":"","trigger":"","invalidation":""},
"checks":{"htf":{"ok":false,"note":""},"shift":{"ok":false,"note":""},"sweep":{"ok":false,"note":""},"ob":{"ok":false,"note":""},"fvg":{"ok":false,"note":""},"pd":{"ok":false,"note":""},"snr":{"ok":false,"note":""},"crt":{"ok":false,"note":""}},
"range":{"high":null,"low":null},
"structure":[{"tf":"","type":"BOS|CHoCH","dir":"bullish|bearish","price":null}],
"zones":[{"kind":"OB|FVG|breaker","side":"bullish|bearish","top":null,"bottom":null,"tf":""}],
"liquidity":[{"kind":"BSL|SSL","price":null,"swept":false}],
"levels":[{"kind":"support|resistance","price":null,"strength":"strong|medium|weak"}],
"wait_for":"","summary":"","warnings":[]}`}
function pChart(){const note=($('note').value||'').trim().slice(0,300);return `${INTRO}

The attached image(s) are chart screenshots (TradingView or MetaTrader) of ${sym()} that the trader uploaded for decision support; the trader makes the final decision and manages risk. Trader's note: "${note||'none'}".
${timeTxt()}

${rulesTxt(true)}`}
function pData(M,H1,H4,img){
 const dp=dpOf(),fx=v=>(+v).toFixed(dp),row=b=>`${new Date(b.t*1000).toISOString().slice(0,16).replace('T',' ')},${fx(b.o)},${fx(b.h)},${fx(b.l)},${fx(b.c)}`,au=S.auto;
 const hint=au?JSON.stringify({htf_bias:au.htf,ltf_bias:au.ltf,structure:au.structure,zones:au.zones,liquidity:au.liq.map(q=>({kind:q.kind,price:+fx(q.price),swept:q.swept})),levels:au.levels.map(q=>({kind:q.kind,price:+fx(q.price),tf:q.strength})),range:au.range&&{high:+fx(au.range.high),low:+fx(au.range.low)},auto_setup:au.dir==='none'?{direction:'none',wait:au.wait}:{direction:au.dir,entry_low:+fx(au.el),entry_high:+fx(au.eh),sl:+fx(au.sl),tp1:+fx(au.t1),tp2:+fx(au.t2)}}):'none';
 return `${INTRO}

Live OHLC candles for ${sym()} from the Twelve Data feed, for the trader's decision support; the trader makes the final decision and manages risk. Times are UTC; the last candle of each timeframe may still be forming. Current price: ${fx(M[M.length-1].c)}.
H4 (time,open,high,low,close):
${H4.slice(-60).map(row).join('\n')}
H1:
${H1.slice(-100).map(row).join('\n')}
M15:
${M.slice(-120).map(row).join('\n')}

The page's rule-based detector found (it can be wrong; verify against the candles): ${hint}
${img?'An image of the current chart with these marks is attached.\n':''}${timeTxt()}

${rulesTxt(false)}`}
function pFund(){
 const I=ins(),o=-new Date().getTimezoneOffset(),tz=(o>=0?'+':'-')+String(Math.floor(Math.abs(o)/60)).padStart(2,'0')+':'+String(Math.abs(o)%60).padStart(2,'0');
 return `Now: ${new Date().toUTCString()}. The trader's time zone is UTC${tz}.
Instrument: ${sym()}${I.n?` (${I.n})`:''}. Relevant currencies: ${I.cur||'determine them from the symbol'}.
Search the web for:
1. The latest ${sym()} price and today's move.
2. High- and medium-impact economic calendar events for these currencies from 12 hours ago to 7 days ahead, with exact release times (for example from ForexFactory, Investing.com or central bank sites).
3. The most important news of the last 48 hours driving ${sym()}: central bank stance, inflation, jobs, yields, the dollar index, geopolitics, risk sentiment.
Then judge the fundamental bias for ${sym()} over the next 1 to 5 days.
Only include events, figures and headlines you actually found; never invent times or numbers. Give every event time in UTC with a Z suffix.
Write text in Uzbek (Latin script); keep event names in English as on the calendar.
Reply with only this JSON object:
{"price":null,"price_note":"source and time of the price","bias":"bullish|bearish|neutral","strength":1,"drivers":["up to 5 short points"],"events":[{"time_utc":"2026-12-18T13:30:00Z","currency":"USD","title":"","impact":"high|medium","forecast":null,"previous":null,"actual":null}],"headlines":[{"title":"","source":"","url":"https://","time_utc":null}],"summary":"3-4 sentences","risk_note":"what could flip the bias"}`;
}

function normA(j,src){
 const s=j.setup||{},arr=(a,n)=>(Array.isArray(a)?a:[]).slice(0,n);
 let dir=String(s.direction||'').toLowerCase();if(dir!=='buy'&&dir!=='sell')dir='none';
 let el=num(s.entry_low),eh=num(s.entry_high);if(el==null)el=eh;if(eh==null)eh=el;if(el!=null&&el>eh)[el,eh]=[eh,el];
 const sl=num(s.sl),t1=num(s.tp1);let t2=num(s.tp2);
 const warn=arr(j.warnings,5).map(x=>str(x,200)).filter(Boolean);
 if(dir!=='none'){let bad='';if([el,sl,t1].some(v=>v==null))bad='kirish, SL yoki TP aniqlanmadi';else if(dir==='buy'?!(sl<el&&eh<t1):!(sl>eh&&el>t1))bad='SL yoki TP kirish zonasiga nisbatan notoʻgʻri tomonda';
  if(bad){warn.unshift(`AI darajalari ishonchsiz (${bad}) — savdo bekor qilindi, qayta tahlil qiling.`);dir='none'}else if(t2!=null&&(dir==='buy'?t2<=t1:t2>=t1))t2=null}
 const ck={};for(const k of['htf','shift','sweep','ob','fvg','pd','snr','crt']){const x=(j.checks||{})[k]||{};ck[k]={ok:x.ok===true||x.ok==='true',note:str(x.note,160)}}
 const rh=num(j.range&&j.range.high),rl=num(j.range&&j.range.low);
 return{src,t:Date.now(),sym:sym(),tfs:arr(j.timeframes,4).map(x=>str(x,8)).filter(Boolean),price:num(j.price),htf:str(j.htf_bias,10),ltf:str(j.ltf_bias,10),dir,el,eh,sl,t1,t2,
  model:str(s.model,200),trigger:str(s.trigger,240),inval:str(s.invalidation,240),checks:ck,range:rh!=null&&rl!=null&&rh>rl?{high:rh,low:rl}:null,
  structure:arr(j.structure,8).map(x=>({tf:str(x&&x.tf,8),type:str(x&&x.type,8),dir:str(x&&x.dir,10),price:num(x&&x.price)})).filter(x=>x.type),
  zones:arr(j.zones,6).map(x=>{let a=num(x&&x.bottom),b=num(x&&x.top);if(a!=null&&b!=null&&a>b)[a,b]=[b,a];return{kind:str(x&&x.kind,10),side:str(x&&x.side,10),bottom:a,top:b,tf:str(x&&x.tf,8)}}).filter(z=>z.top!=null&&z.bottom!=null),
  liq:arr(j.liquidity,6).map(x=>({kind:str(x&&x.kind,6),price:num(x&&x.price),swept:!!(x&&x.swept===true)})).filter(x=>x.price!=null),
  levels:arr(j.levels,6).map(x=>({kind:str(x&&x.kind,12),price:num(x&&x.price),strength:str(x&&x.strength,8)})).filter(x=>x.price!=null),
  wait:str(j.wait_for,300),summary:str(j.summary,900),warnings:warn};
}
function normF(j,src,s){
 const tp=v=>{const x=String(v||'');return Date.parse(/[zZ]$|[+-]\d\d:?\d\d$/.test(x)?x:x+'Z')};
 return{t:Date.now(),sym:s,dp:dpOf(),bias:['bullish','bearish','neutral'].includes(j.bias)?j.bias:'neutral',str:Math.max(1,Math.min(3,Math.round(num(j.strength)||1))),price:num(j.price),pn:str(j.price_note,120),
  drivers:(Array.isArray(j.drivers)?j.drivers:[]).slice(0,6).map(x=>str(x,220)).filter(Boolean),
  events:(Array.isArray(j.events)?j.events:[]).map(e=>({t:tp(e&&e.time_utc),cur:str(e&&e.currency,8),title:str(e&&e.title,120),imp:e&&e.impact==='high'?'high':'medium',fc:str(e&&e.forecast,24),pv:str(e&&e.previous,24),ac:str(e&&e.actual,24)})).filter(e=>e.title&&Number.isFinite(e.t)).sort((a,b)=>a.t-b.t).slice(0,30),
  heads:(Array.isArray(j.headlines)?j.headlines:[]).slice(0,8).map(x=>({title:str(x&&x.title,200),src:str(x&&x.source,60),url:/^https:\/\//i.test((x&&x.url)||'')?str(x.url,500):''})).filter(x=>x.title),
  src:(Array.isArray(src)?src:[]).filter(x=>/^https:\/\//i.test((x&&x.url)||'')).slice(0,8).map(x=>({url:str(x.url,500),title:str(x.title,160)})),
  summary:str(j.summary,900),risk:str(j.risk_note,300)};
}
function applyA(){const A=S.A;if(!A)return;const r=v=>v==null?'':(+v).toFixed(dpOf());if(A.dir==='none'){for(const i of['e','sl','t1','t2'])$(i).value=''}else{$('e').value=r((A.el+A.eh)/2);$('sl').value=r(A.sl);$('t1').value=r(A.t1);$('t2').value=r(A.t2)}S.manual=false}

/* ---------- Claude API (foydalanuvchi kaliti bilan, brauzerdan) ---------- */
async function toB64(blob){
 let out=blob;
 try{const bm=await createImageBitmap(blob),k=Math.min(1,1568/Math.max(bm.width,bm.height));if(k<1||blob.type!=='image/jpeg'){const c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);out=await new Promise(r=>c.toBlob(r,'image/jpeg',.9))||blob}}catch{}
 const data=await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(',')[1]);fr.onerror=rej;fr.readAsDataURL(out)});
 return{data,type:out.type||'image/png'};
}
async function claude(prompt,{images=[],web=false,signal}={}){
 const key=KEY.get('an');if(!key)throw{code:'nokey'};
 const content=[];for(const b of images){const x=await toB64(b);content.push({type:'image',source:{type:'base64',media_type:x.type,data:x.data}})}
 content.push({type:'text',text:prompt});
 const body={model:$('model').value||'claude-sonnet-5-5',max_tokens:16000,messages:[{role:'user',content}]};
 if(web)body.tools=[{type:'web_search_20250305',name:'web_search',max_uses:5}];
 let msgs=body.messages,last=null;const srcs=[];
 for(let round=0;round<4;round++){
  const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal,headers:{'x-api-key':key,'anthropic-version':AV,'content-type':'application/json','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify(Object.assign({},body,{messages:msgs}))});
  let j=null;try{j=await r.json()}catch{}
  if(!r.ok)throw{code:'api',status:r.status,message:(j&&j.error&&j.error.message)||('HTTP '+r.status)};
  last=j;
  for(const b of j.content||[]){if(b.type==='text')for(const c of b.citations||[])if(c&&c.url)srcs.push({url:c.url,title:c.title});if(b.type==='web_search_tool_result'&&Array.isArray(b.content))for(const x of b.content)if(x&&x.url)srcs.push({url:x.url,title:x.title})}
  if(j.stop_reason==='pause_turn'){msgs=[...msgs,{role:'assistant',content:j.content}];continue}
  break;
 }
 const blocks=(last&&last.content)||[];let i0=0;blocks.forEach((b,i)=>{if(b.type!=='text'&&b.type!=='thinking'&&b.type!=='redacted_thinking')i0=i+1});
 const text=blocks.slice(i0).filter(b=>b.type==='text').map(b=>b.text).join('')||blocks.filter(b=>b.type==='text').map(b=>b.text).join('');
 if(!text.trim())throw{code:'api',message:'Javob boʻsh keldi'};
 const seen=new Set();
 return{text,sources:srcs.filter(s=>/^https:\/\//i.test(s.url)&&!seen.has(s.url)&&seen.add(s.url))};
}
function aiErr(e){
 if(!e)return'Xato.';if(e.name==='AbortError')return'Toʻxtatildi.';if(e.code==='nokey')return'AI uchun Sozlama tabida Claude API kalitini kiriting.';if(e.code==='json')return'Javobni oʻqib boʻlmadi. Qayta urinib koʻring.';
 const s=e.status,m=String(e.message||'');
 if(s===401)return'Claude API kaliti notoʻgʻri.';if(s===403)return'Bu kalitga ruxsat yoʻq.';if(s===429)return'Claude limiti: biroz kuting.';if(s===400&&/credit|balance/i.test(m))return'Claude hisobida mablagʻ yetarli emas.';if(s===529||s>=500)return'Claude hozir band — keyinroq urinib koʻring.';
 if(e instanceof TypeError)return'Claude bilan aloqa yoʻq — internetni tekshiring.';return'Claude: '+str(m,160);
}

function ui(){$('go').disabled=S.busy;$('go').textContent=S.busy?'Tahlil qilinmoqda…':'Tahlil qilish';$('stop').hidden=!S.busy;$('stop2').hidden=!S.busy;$('ai2').disabled=S.busy||!live3();$('ai2').textContent=S.busy?'Claude tahlil qilmoqda…':'Claude tahlili'}
async function fund(sig){const s=sym(),r=await claude(pFund(),{web:true,signal:sig});const j=pj(r.text);if(!j||typeof j!=='object'||Array.isArray(j))throw{code:'json'};S.F=normF(j,r.sources,s);LS.set('F',S.F);renderFund()}
async function runAI(kind){
 if(S.busy)return;
 const say=m=>{(kind==='data'?$('ais'):$('st')).textContent=m};
 if(!KEY.get('an')){say('AI tahlil uchun Sozlama tabida Claude API kalitini kiriting. Kalitsiz avto-tahlil «Grafik» tabida ishlaydi.');return}
 let images=[];
 if(kind==='shot'){
  if($('sym').value==='CUSTOM'&&!$('csym').value.trim()){say('Instrument belgisini kiriting.');return}
  if(!S.files.length){say('Avval grafik skrinshotini yuklang.');return}
  images=S.files.slice(0,4);
 }else if(!live3()){say('Avval jonli maʼlumot yuklansin.');return}
 S.busy=true;ctl=new AbortController();ui();
 let input;
 if(kind==='data'){if(ch){try{const cv=ch.takeScreenshot();const b=await new Promise(r=>cv.toBlob(r,'image/png'));if(b)images=[b]}catch{}}input=pData(BARS.M15.bars,BARS.H1.bars,BARS.H4.bars,images.length>0)}else input=pChart();
 const t0=Date.now(),lbl=kind==='data'?'Claude shamlarni tahlil qilmoqda':'Claude grafikni koʻrmoqda',tm=setInterval(()=>say(`${lbl}… ${Math.round((Date.now()-t0)/1000)} s`),1000);
 const doF=$('wfund').checked,msgs=[];let ok=false;
 const jc=claude(input,{images,signal:ctl.signal}).then(r=>{const j=pj(r.text);if(!j||typeof j!=='object'||Array.isArray(j))throw{code:'json'};S.A=normA(j,kind);if(kind==='data'){const b=BARS.M15.bars;S.A.st=b[Math.max(0,b.length-24)].t;if(S.A.price==null)S.A.price=b[b.length-1].c}S.last=null;applyA();LS.set('A',S.A);save();ok=true}).catch(e=>{msgs.push((kind==='data'?'Claude: ':'Grafik: ')+aiErr(e))});
 const jf=doF?fund(ctl.signal).catch(e=>{msgs.push('Fundamental: '+aiErr(e))}):null;
 await Promise.all([jc,jf]);
 clearInterval(tm);S.busy=false;ctl=null;ui();
 say(msgs.length?msgs.join(' '):kind==='data'?`Claude tahlili tayyor (${hm(Date.now())}): ${S.A.dir==='none'?'hozir savdo yoʻq':D(S.A.dir)} — grafikda va «AI tahlil» tabida.`:'Tahlil tayyor · '+hm(Date.now()));
 renderAll();marks();checkAlerts();
 if(ok&&kind==='shot'&&innerWidth<900)$('sig').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}

/* ---------- skrinshotlar ---------- */
function addFiles(list){
 const types=['image/png','image/jpeg','image/webp','image/gif'],all=[...list].filter(x=>types.includes(x.type)),ok=all.filter(x=>x.size<=2e7);
 S.files=[...S.files,...ok].slice(-4);thumbs();
 st(all.length<[...list].length?'Faqat PNG, JPG yoki WebP rasm qabul qilinadi.':ok.length<all.length?'Juda katta rasm tashlab yuborildi.':`${S.files.length} ta skrinshot tayyor (eng koʻpi 4).`);
}
function thumbs(){S.urls.forEach(u=>URL.revokeObjectURL(u));S.urls=S.files.map(x=>URL.createObjectURL(x));$('th').innerHTML=S.urls.map((u,i)=>`<figure><img src="${u}" alt="Skrinshot ${i+1}"><button type="button" data-x="${i}" aria-label="Skrinshot ${i+1} ni olib tashlash">×</button></figure>`).join('')}

function onSym(user){
 const I=ins(),cu=$('sym').value==='CUSTOM';$('csw').hidden=!cu;
 const nk=I.q!=='USD'&&!I.base;$('kw').hidden=!nk;$('kl').textContent=`USD/${I.q} kursi`;if(nk)$('kw').closest('details').open=true;
 $('gsym').value=$('sym').value;$('ssym').value=$('sym').value;$('asym').value=$('sym').value;
 if(user){$('cs').value=I.cs;if(S.A&&S.A.sym===sym())applyA();else{for(const i of['e','sl','t1','t2'])$(i).value='';S.manual=false}}
}
function vals(){const o={};for(const i of FIELDS){const e=$(i);if(e)o[i]=e.type==='checkbox'?e.checked:e.value}return o}
function setVals(o){if(!o)return;for(const i of FIELDS){if(!(i in o))continue;const e=$(i);if(!e)continue;if(e.type==='checkbox')e.checked=!!o[i];else e.value=o[i]}}
function save(){LS.set('v',vals())}
async function copy(t,el,back){try{await navigator.clipboard.writeText(t);el.textContent='Nusxalandi'}catch{el.textContent=back?t:'Nusxalab boʻlmadi'}setTimeout(()=>{el.textContent=back||''},3000)}
function sigText(){const A=S.A,c0=calc(),R=score(c0);if(!c0.ok)return'';return[`${sym()} ${D(c0.dir)}`,A&&A.dir!=='none'&&A.sym===sym()?`zona ${f(A.el)}–${f(A.eh)}`:'',`kirish ${f(c0.E)}`,`SL ${f(c0.SL)}`,c0.T1!=null?`TP1 ${f(c0.T1)}`:'',c0.T2!=null?`TP2 ${f(c0.T2)}`:'',`lot ${c0.lot.toFixed(2)}`,`risk ${money(c0.real)}`,R?`bal ${R.sc}/100`:''].filter(Boolean).join(' | ')}

/* ---------- jonli grafik (Lightweight Charts + Twelve Data) ---------- */
const probe=document.createElement('i');probe.hidden=true;document.body.append(probe);
const col=v=>{probe.style.color=`var(${v})`;return getComputedStyle(probe).color};
const rgba=(c,a)=>{const m=String(c).match(/[\d.]+/g);return m&&m.length>=3?`rgba(${m[0]},${m[1]},${m[2]},${a})`:c};
function cc(){return{bg:col('--bg'),ink:col('--ink'),line:col('--line'),grid:rgba(col('--line'),.55),buy:col('--buy'),sell:col('--sell'),cob:col('--cob'),mute:col('--mute')}}
function cmsg(t,d,btn,mode){$('cmt').textContent=t;$('cmd').textContent=d||'';$('conn').hidden=!btn;if(mode)S.connMode=mode;$('conn').textContent=S.connMode==='retry'?'Qayta urinish':'Sozlamani ochish';$('cmsg').hidden=false}
function mkPrim(get){return{_p:null,d:{z:[],l:[]},attached(p){this._p=p},detached(){this._p=null},updateAllViews(){},_v:null,paneViews(){const me=this;return this._v||(this._v=[{zOrder:()=>'bottom',renderer:()=>({draw:t=>drawPrim(t,get(),me.d)})}])},set(d){this.d=d;if(this._p)this._p.requestUpdate()}}}
const prim=mkPrim(()=>[ch,cs]),prim2=mkPrim(()=>[sch,scs]);
function drawPrim(target,[chart,series],d){
 if(!chart||!series)return;const ts=chart.timeScale();
 target.useMediaCoordinateSpace(({context:x,mediaSize:m})=>{
  const X=t=>t==null?null:ts.timeToCoordinate(t),Y=p=>series.priceToCoordinate(p);
  x.font='600 12px Inter, system-ui, sans-serif';x.textBaseline='middle';
  const put=[],free=(a,b,w,h)=>{if(b<4||b>m.height-4||a<0||a+w>m.width)return false;for(const r of put)if(a<r[0]+r[2]&&a+w>r[0]&&b-h/2<r[1]+r[3]/2&&b+h/2>r[1]-r[3]/2)return false;put.push([a,b,w,h]);return true};
  const txt=[];
  for(const z of d.z){const y1=Y(z.top),y2=Y(z.bottom);if(y1==null||y2==null)continue;let xa=X(z.t);xa=xa==null?0:Math.max(0,xa);const xb=m.width;if(xb-xa<2)continue;const top=Math.min(y1,y2),hh=Math.max(1.5,Math.abs(y2-y1));x.fillStyle=z.fill;x.fillRect(xa,top,xb-xa,hh);if(z.lab&&xa<xb-30)txt.push([z.lab,xa+4,top+Math.min(9,hh/2+1),z.ink])}
  for(const l of d.l){const y=Y(l.p);if(y==null)continue;let xa=l.t1==null?0:X(l.t1),xb=l.t2==null?m.width:X(l.t2);if(xa==null)xa=0;if(xb==null)xb=m.width;if(xb-xa<2)continue;x.strokeStyle=l.c;x.lineWidth=l.w||1;x.setLineDash(l.dash||[]);x.beginPath();x.moveTo(xa,y);x.lineTo(xb,y);x.stroke();x.setLineDash([]);if(l.lab){const tw=x.measureText(l.lab).width,tx=l.la?xa+4:l.t2==null?Math.max(xa+4,xb-tw-8):Math.max(xa,(xa+xb)/2-tw/2);txt.push([l.lab,tx,y-8,l.c])}}
  const bg=col('--bg');for(const[t,a,b,c]of txt){const w=x.measureText(t).width+6;if(!free(a-3,b,w,15))continue;x.fillStyle=rgba(bg,.78);x.fillRect(a-3,b-7.5,w,15);x.fillStyle=c;x.fillText(t,a,b)}
 });
}
function tick2(t,type){const d=new Date(t*1000);return type===0?String(d.getFullYear()):type===1?MON[d.getMonth()]:type===2?`${d.getDate()}-${MON[d.getMonth()]}`:hm(d)}
function initChart(){
 if(ch)return true;
 if(!window.LightweightCharts){cmsg('Grafik kutubxonasi yuklanmadi','Sahifani yangilang.',false);return false}
 const C=cc();
 ch=LightweightCharts.createChart($('chart'),{autoSize:true,layout:{background:{type:'solid',color:C.bg},textColor:C.ink,fontFamily:'Inter, system-ui, sans-serif'},grid:{vertLines:{color:C.grid},horzLines:{color:C.grid}},rightPriceScale:{borderColor:C.line},timeScale:{borderColor:C.line,timeVisible:true,secondsVisible:false,rightOffset:6,tickMarkFormatter:tick2},localization:{timeFormatter:t=>dt(t*1000),priceFormatter:p=>f(p)},crosshair:{mode:0}});
 cs=ch.addCandlestickSeries({upColor:C.buy,downColor:C.sell,borderVisible:false,wickUpColor:C.buy,wickDownColor:C.sell});
 if(cs.attachPrimitive)cs.attachPrimitive(prim);
 return true;
}
function themeChart(){renderTV();themeS();if(!ch)return;const C=cc();ch.applyOptions({layout:{background:{type:'solid',color:C.bg},textColor:C.ink},grid:{vertLines:{color:C.grid},horzLines:{color:C.grid}},rightPriceScale:{borderColor:C.line},timeScale:{borderColor:C.line}});cs.applyOptions({upColor:C.buy,downColor:C.sell,wickUpColor:C.buy,wickDownColor:C.sell});marks()}

function toSec(v){if(v==null)return null;if(typeof v==='number')return v>1e12?Math.floor(v/1000):v;const s=String(v).trim();const m=s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);if(!m)return null;return Date.UTC(+m[1],+m[2]-1,+m[3],+(m[4]||0),+(m[5]||0),+(m[6]||0))/1000}
function objBars(arr){const out=[];for(const v of arr){if(!v||typeof v!=='object')continue;const t=toSec(v.datetime),o=num(v.open),h=num(v.high),l=num(v.low),c=num(v.close);if([t,o,h,l,c].some(x=>x==null||!Number.isFinite(x)))continue;out.push({t,o,h:Math.max(h,o,c),l:Math.min(l,o,c),c})}out.sort((a,b)=>a.t-b.t);const r=[];for(const b of out){if(r.length&&r[r.length-1].t===b.t)r[r.length-1]=b;else r.push(b)}return r}
async function td(path,params){
 const key=KEY.get('td');if(!key)throw{code:'nokey'};
 const u=new URL('https://api.twelvedata.com/'+path);for(const k in params)u.searchParams.set(k,params[k]);u.searchParams.set('apikey',key);
 const r=await fetch(u.toString(),{cache:'no-store'});
 let j=null;try{j=await r.json()}catch{}
 if(!r.ok||!j||j.status==='error'||(j.code&&+j.code>=400))throw{code:'td',status:(j&&+j.code)||r.status,message:(j&&j.message)||('HTTP '+r.status)};
 return j;
}
function tdErr(e,j){
 const tf=j.tf,k=j.s+'|'+tf,msg=str(e&&e.message,200),stt=e&&e.status,mj=j.s===tdSym()&&MAIN.includes(tf),sj=j.s===tdSym()&&tf==='M1';
 if(e&&e.code==='nokey'){cmsg('Twelve Data kaliti kerak','Grafik uchun Sozlama tabida bepul Twelve Data API kalitini kiriting.',true,'settings');scMsg('Twelve Data kaliti kerak','Skalping uchun Sozlama tabida bepul Twelve Data API kalitini kiriting.',true);return}
 if(stt===401||stt===403||/api ?key|apikey/i.test(msg)){POLL.stop=true;cmsg('Twelve Data kaliti ishlamadi',msg||'Kalitni tekshiring.',true,'settings');scMsg('Twelve Data kaliti ishlamadi',msg||'Kalitni tekshiring.',true);return}
 if(stt===429||/credits|limit/i.test(msg)){const day=/day|daily/i.test(msg);POLL.until=Date.now()+(day?9e5:6e4);const t=day?'Twelve Data kunlik limiti (800 soʻrov) tugadi — limit yangilanganda davom etadi.':'Twelve Data daqiqalik limiti tugadi — 1 daqiqadan keyin davom etadi.';if(BARS[S.ctf])lst(t);else if(mj)cmsg('Biroz kuting',t,false);if(CACHE[tdSym()+'|M1'])slst(t);else if(sj)scMsg('Biroz kuting',t,false);return}
 POLL.err[k]=Date.now()+(stt===404||stt===400?6e5:3e4);
 const t=e instanceof TypeError?'Twelve Data bilan aloqa yoʻq — internetni tekshiring.':'Twelve Data: '+(msg||'xato');
 if(mj){if(BARS[S.ctf]&&BARS[S.ctf].bars)lst(t+' Oxirgi maʼlumot koʻrsatilmoqda.');else if(tf===S.ctf)cmsg('Maʼlumot kelmadi',t,true,'retry')}
 if(sj){if(CACHE[k])slst(t+' Oxirgi maʼlumot koʻrsatilmoqda.');else scMsg('Maʼlumot kelmadi',t,false)}
}
const ivOf=tf=>{const R=+$('rf').value||12e4;return tf==='M15'?R:tf===S.ctf?Math.min(R,RFX[tf]):RFX[tf]};
function tdCount(){const d=new Date().toLocaleDateString('sv'),o=LS.get('tdn'),v=o&&o.d===d?o:{d,n:0};v.n++;LS.set('tdn',v)}
const tdToday=()=>{const o=LS.get('tdn');return o&&o.d===new Date().toLocaleDateString('sv')?o.n:0};
function jobs(){
 const J=new Map(),add=(s,tf,ms,pri)=>{if(!s)return;const k=s+'|'+tf,o=J.get(k);if(!o)J.set(k,{s,tf,ms,pri});else{o.ms=Math.min(o.ms,ms);o.pri=Math.min(o.pri,pri)}};
 const s=tdSym();
 if(S.liveOn&&s)for(const tf of new Set([S.ctf,'M15','H1','H4']))add(s,tf,ivOf(tf),tf===S.ctf?0:2);
 if(SC.on&&s){add(s,'M1',+$('srf').value||6e4,0);add(s,'M15',3e5,1)}
 for(const t of openTrades())if(t.tds)add(t.tds,t.mode==='scalp'?'M1':'M15',t.mode==='scalp'?6e4:12e4,1);
 return[...J.values()];
}
function ensurePoll(){if(!POLL.t)POLL.t=setInterval(pump,4000)}
async function pump(){
 if(POLL.busy||POLL.stop||!KEY.get('td'))return;
 if(document.hidden&&!(SC.on||openTrades().length))return;
 const now=Date.now();if(now<POLL.until)return;
 POLL.stamps=POLL.stamps.filter(t=>now-t<6e4);if(POLL.stamps.length>=7)return;
 const age=j=>{const c=CACHE[j.s+'|'+j.tf];return c?now-c.at:Infinity};
 const j=jobs().filter(j=>(POLL.err[j.s+'|'+j.tf]||0)<=now&&age(j)>=j.ms).sort((a,b)=>a.pri-b.pri||age(b)-age(a))[0];
 if(!j)return;
 POLL.busy=true;POLL.stamps.push(now);tdCount();
 try{
  const r=await td('time_series',{symbol:j.s,interval:IV[j.tf],outputsize:OUT[j.tf],timezone:'UTC'});
  const bars=objBars(Array.isArray(r.values)?r.values:[]);if(!bars.length)throw{code:'td',message:'Maʼlumot boʻsh keldi'};
  const k=j.s+'|'+j.tf;CACHE[k]={bars,at:Date.now(),s:j.s};delete POLL.err[k];
  if(j.s===tdSym()){
   if(MAIN.includes(j.tf)){BARS[j.tf]=CACHE[k];if(S.liveOn)LS.set('live',1);if(j.tf===S.ctf&&S.tab==='grafik')plot();recompute()}
   if(j.tf==='M1'||j.tf==='M15')scalpRecompute();
  }
  runTrades();
 }catch(e){tdErr(e,j)}
 finally{POLL.busy=false}
}
function clearChart(){if(cs){cs.setData([]);for(const p of pls)cs.removePriceLine(p);pls=[];prim.set({z:[],l:[]})}drawn=null}
function startLive(){
 S.liveOn=true;POLL.stop=false;
 if(!KEY.get('td')){cmsg('Twelve Data kaliti kerak','Grafik uchun Sozlama tabida bepul Twelve Data API kalitini kiriting.',true,'settings');renderLive();return}
 const s=tdSym();
 if(!s){BARS={};S.auto=null;clearChart();renderLive();cmsg('Bu instrument jonli grafikda yoʻq',$('sym').value==='CUSTOM'?'Asosiy tabida instrument belgisini kiriting (masalan GBPAUD).':'Twelve Data indekslarni bermaydi. Yuqoridagi «TradingView» koʻrinishida koʻring.',false);return}
 if(LV.sym!==s){BARS={};S.auto=null;S.lastAuto=null;S.lastState=null;POLL.err={};clearChart();renderLive();LV.sym=s}
 if(!BARS[S.ctf])cmsg('Grafik yuklanmoqda…',s+' · Twelve Data',false);
 ensurePoll();
 pump();
}
function plot(){
 const B=BARS[S.ctf];if(!B||!B.bars||!initChart())return;
 const key=B.s+'|'+S.ctf,data=B.bars.map(b=>({time:b.t,open:b.o,high:b.h,low:b.l,close:b.c})),n=data.length;
 if(!drawn||drawn.key!==key){const dp=dpOf();cs.applyOptions({priceFormat:{type:'price',precision:dp,minMove:1/10**dp}});cs.setData(data);ch.timeScale().setVisibleLogicalRange({from:Math.max(0,n-90),to:n+5});drawn={key,last:data[n-1].time}}
 else{for(const d of data)if(d.time>=drawn.last)cs.update(d);drawn.last=Math.max(drawn.last,data[n-1].time)}
 $('cmsg').hidden=true;
 lst(`${B.s} · ${S.ctf} · narx ${f(data[n-1].close)} · yangilandi ${hm(B.at)} · Twelve Data`);
 marks();
}
const act=()=>{const A=S.A;return A&&A.src==='data'&&A.sym===sym()&&Date.now()-A.t<4*36e5&&A.dir!=='none'?A:S.auto};
function marks(){
 if(!cs)return;const B=BARS[S.ctf];if(!B||!B.bars||!drawn){prim.set({z:[],l:[]});return}
 const b=B.bars,n=b.length;if(n<20)return;
 const C=cc(),a=SMC.atrA(b),L=S.ctf==='H4'||S.ctf==='D1'?2:3,P=SMC.pivots(b,L),St=SMC.structure(b,P,L),F=SMC.fvgs(b,a),z=[],l=[];
 let nb=0,ns=0;for(const e of St.ev.slice(-12).reverse()){const o=SMC.obFor(b,e),q=SMC.zoneState(b,o,e.i+1);if(q.broken>=0)continue;if(e.dir>0){if(nb>=2)continue;nb++}else{if(ns>=2)continue;ns++}z.push({t:b[o.i].t,top:o.top,bottom:o.bottom,fill:rgba(e.dir>0?C.buy:C.sell,.16),ink:e.dir>0?C.buy:C.sell,lab:'OB'})}
 for(const q of F.filter(q=>q.filled<0).slice(-4))z.push({t:b[q.i].t,top:q.top,bottom:q.bottom,fill:rgba(q.dir>0?C.buy:C.sell,.09),ink:q.dir>0?C.buy:C.sell,lab:'FVG'});
 for(const e of St.ev.slice(-6))l.push({t1:b[e.from].t,t2:b[e.i].t,p:e.lvl,c:e.dir>0?C.buy:C.sell,w:1.2,dash:[5,4],lab:e.type});
 const au=S.auto;if(au&&au.sym===sym()){const px=b[n-1].c,t0=b[Math.max(0,n-36)].t;for(const q of [...au.liq].sort((x,y)=>Math.abs(x.price-px)-Math.abs(y.price-px)).slice(0,4))l.push({t1:t0,t2:null,p:q.price,c:C.mute,w:1,dash:[2,3],lab:q.kind+(q.swept?' ✓':''),la:1})}
 const A=act();
 for(const p of pls)cs.removePriceLine(p);pls=[];
 if(A&&A.dir!=='none'&&A.el!=null&&A.sym===sym()){
  const t0=A.st&&b.find(x=>x.t>=A.st);z.push({t:t0?t0.t:b[Math.max(0,n-24)].t,top:A.eh,bottom:A.el,fill:rgba(C.cob,.22),ink:C.cob,lab:A.src==='data'?'Kirish (Claude)':'Kirish'});
  const pl=(price,color,title,ls)=>pls.push(cs.createPriceLine({price,color,lineWidth:2,lineStyle:ls||0,axisLabelVisible:true,title}));
  pl((A.el+A.eh)/2,C.cob,'Kirish');pl(A.sl,C.sell,'SL');if(A.t1!=null)pl(A.t1,C.buy,'TP1');if(A.t2!=null)pl(A.t2,C.buy,'TP2',2);
 }
 for(const t of openTrades().filter(t=>t.tds===tdSym())){pls.push(cs.createPriceLine({price:t.e,color:C.ink,lineWidth:1,lineStyle:1,axisLabelVisible:true,title:'Savdo'}));pls.push(cs.createPriceLine({price:t.sl,color:C.sell,lineWidth:1,lineStyle:1,axisLabelVisible:true,title:'Savdo SL'}))}
 prim.set({z,l});
}
function recompute(){
 const s=tdSym(),M=BARS.M15,H1=BARS.H1,H4=BARS.H4;
 if(!M||!H1||!H4||!M.bars||!H1.bars||!H4.bars||M.s!==s||H1.s!==s||H4.s!==s){renderLive();return}
 let r=null;try{r=SMC.build(M.bars,H1.bars,H4.bars,v=>f(v))}catch(e){r=null;lst('Avto-tahlil xatosi: '+str(e&&e.message,120))}
 if(r){r.sym=sym();r.t=Date.now()}S.auto=r;
 renderLive();marks();checkLive();
}
function tfBtns(){for(const b of $('tfs').children)b.setAttribute('aria-pressed',String(b.dataset.tf===S.ctf))}

/* ---------- skalping: M1/M5, Fibonacci OTE, likvidlik, M1 CHoCH ---------- */
function rnOf(p){const I=ins();if(I.rn)return I.rn;return p<5?.005:p<500?.5:p<5000?5:p<50000?50:500}
function slst(m){$('slst').textContent=m}
function scMsg(t,d,btn){$('smt').textContent=t;$('smd').textContent=d||'';$('sconn').hidden=!btn;$('smsg').hidden=false}
function scalpDay(){const d0=new Date();d0.setHours(0,0,0,0);const a=S.journal.filter(r=>r.mode==='scalp'&&(r.ct||r.t)>=d0.getTime()&&Number.isFinite(r.R)&&['tp1','tp2','sl','be'].includes(r.res));const net=a.reduce((s,r)=>s+r.R,0);let st=0;for(const r of a){if(r.R<0)st++;else break}const lim=num($('sdl').value)||3;return{n:a.length,net,st,lim,stop:net<=-lim||st>=3}}
function scalpRecompute(){
 const s=tdSym(),m1=s&&CACHE[s+'|M1'],m15=s&&CACHE[s+'|M15'];
 if(!m1||!m15){SC.res=null;renderScalp();return}
 const se=sess(),b=m1.bars;let r=null;
 try{r=SCALP.build(b,m15.bars,{fmt:v=>f(v),rn:rnOf(b[b.length-1].c),spread:num($('sspr').value)||0,kz:se.kz,kzLabel:se.label,news:nextEv(15)})}catch(e){r=null;slst('Skalp tahlili xatosi: '+str(e&&e.message,120))}
 if(r){r.sym=sym();r.t=Date.now()}
 SC.res=r;if(S.tab==='skalping')plotScalp();renderScalp();checkScalp();
}
const SST={wait:'Kutish — narx OTE ga qaytsin',zone:'Narx zonada — tasdiq kutilmoqda',go:'KIRISH — tasdiq bor',pending:'Tasdiq bor — limit qoʻying',late:'Kech qoldi — quvmang'};
function renderScalp(){
 const r=SC.res&&SC.res.sym===sym()?SC.res:null,thr=+$('sthr').value,I=ins(),s=tdSym(),m1=s?CACHE[s+'|M1']:null;
 $('sthv').textContent=thr;
 ring('3',r&&r.score!=null?r.score:null,thr);
 $('gr3').textContent=!r?(m1?'Maʼlumot yetarli emas':SC.on?'Maʼlumot kutilmoqda':'Kuzatuv oʻchiq'):r.dir==='none'?(r.state==='invalid'?'Setap bekor boʻldi':'Setap yoʻq — kuting'):SST[r.state];
 $('gr3').className='gr'+(r&&(r.state==='go'||r.state==='pending')?' '+r.dir:'');
 $('st3').textContent=r?(r.dir==='none'?r.wait:r.trigger):!s?'Bu instrument skalpingda yoʻq: Twelve Data indekslarni bermaydi.':'';
 const spr=num($('sspr').value)||0,c1=r&&r.dir!=='none'&&r.e!=null?calcL(r.e,r.sl,r.t1,r.t2,{rp:num($('srisk').value),add:spr}):{ok:false};SC.c1=c1;
 $('ld3').textContent=c1.ok?D(c1.dir):'Setap kutilmoqda';$('ld3').className=c1.ok?c1.dir:'';$('ld3').parentElement.classList.toggle('empty',!c1.ok);$('lot3').textContent=c1.ok?c1.lot.toFixed(2):'–';
 const rr=p=>c1.ok&&p!=null?' · 1:'+(Math.abs(p-c1.E)/c1.dist).toFixed(1):'';
 $('lv3').innerHTML=(r&&r.dir!=='none'&&r.e!=null?[['Kirish',f(r.e),r.plan==='limit'?'limit · Fib 0.705':'M1 tasdiq'],['Stop-loss',f(r.sl),''],['TP1'+rr(r.t1),f(r.t1),r.tl[0]],['TP2'+rr(r.t2),f(r.t2),r.tl[1]],['TP3'+rr(r.t3),f(r.t3),r.tl[2]]]:[]).map(([a,b,c])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd>${c?`<dd class="sub">${esc(c)}</dd>`:''}</div>`).join('');
 const m=[];
 if(c1.ok){const pp=I.pt?`${f(c1.dist)} punkt`:`${(c1.dist/I.pip).toFixed(1)} pips`;
  m.push(`Stop ${pp}${spr?' + spred':''} — shuning uchun lot ${c1.lot.toFixed(2)}. Xavf: ${money(c1.real)} (${(c1.real/c1.bal*100).toFixed(2)}%)${c1.p1!=null?`, TP1 da yarmini yopsangiz +${money(c1.p1/2)}`:''}.`);
  const lev=+$('slev').value;if(lev>0){const mg=c1.lot*c1.vpl*c1.E/lev;m.push(`Marja ≈ ${money(mg)} (1:${lev})${mg>.5*c1.bal?' — balansning yarmidan koʻp, lotni kamaytiring.':'.'}`)}
  if(c1.min)m.push('Hisoblangan lot 0.01 dan kichik — 0.01 bilan xavf belgilangandan katta boʻladi.')}
 else if(r&&r.dir!=='none'&&c1.msg)m.push(c1.msg);
 $('cm3').textContent=m.join(' ');
 $('sck').innerHTML=ckHTML(r&&r.dir!=='none'?{c:r.checks}:null,SCALP.W);
 const P=[];
 if(r&&r.dir!=='none'){if(r.model)P.push(['Model: ',r.model]);if(r.inval)P.push(['Bekor boʻladi: ',r.inval]);P.push(['Chiqish rejasi: ','TP1 da yarmini yoping va SL ni kirishga suring, TP2 da yana 30%, qolgani TP3 gacha. «Savdoga kirdim» ni bossangiz, buni robot kuzatib boradi.'])}
 for(const x of(r&&r.warn)||[])P.push(['Diqqat: ',x]);
 const dd=scalpDay();P.push(['Bugun: ',dd.n?`${dd.n} ta skalp · ${dd.net>=0?'+':''}${dd.net.toFixed(2)}R${dd.st?` · ketma-ket ${dd.st} ta zarar`:''}`:'hali skalp yopilmagan.']);
 if(dd.stop)P.push(['Toʻxtang: ',`kunlik limitga yetdingiz (−${dd.lim}R yoki 3 ta ketma-ket stop). Bugun yangi skalp ochmang.`]);
 $('ssum').innerHTML=P.map(([a,b])=>`<p>${a?`<b>${esc(a)}</b>`:''}${esc(b)}</p>`).join('');
 $('stake').disabled=!(r&&r.dir!=='none'&&r.e!=null&&c1.ok);
 $('stog').textContent=SC.on?'Kuzatuvni toʻxtatish':'Kuzatuvni yoqish';
 $('sstat').textContent=`${SC.on?'Kuzatuv yoqilgan':'Kuzatuv oʻchiq'} · har ${Math.round((+$('srf').value||6e4)/1000)} s · bugun ~${tdToday()} ta Twelve Data soʻrovi (shu qurilmadan)`;
 renderHome();
}
function checkScalp(){
 const r=SC.res;if(!r||r.dir==='none'||!r.fib||r.sym!==sym())return;
 const thr=+$('sthr').value,k=r.fib.t0+'|'+r.fib.t1,w=r.dir==='buy'?'yuqoriga':'pastga';
 if(r.state==='zone'&&r.score>=thr-20&&!SC.fired['z'+k]){SC.fired['z'+k]=1;alertMe(`⚡ ${r.sym} skalp ${D(r.dir)}: narx OTE zonasida (${f(r.zone.lo)}–${f(r.zone.hi)}). M1 da ${w} CHoCH kuting.`)}
 const busy=openTrades().some(t=>t.tds===tdSym()&&t.mode==='scalp'&&t.dir===r.dir);
 if(!busy&&(r.state==='go'||r.state==='pending')&&r.score>=thr&&r.choch){const g=r.state[0]+k+'|'+r.choch.t2;if(!SC.fired[g]){SC.fired[g]=1;const c1=SC.c1||{},dd=scalpDay();alertMe(`⚡ ${r.state==='go'?'KIRISH':'LIMIT'} ${r.sym} ${D(r.dir)}: ${f(r.e)}${r.state==='go'?'':' (limit order)'} · SL ${f(r.sl)} · TP1 ${f(r.t1)}${c1.ok?` · ${c1.lot.toFixed(2)} lot`:''} · bal ${r.score}${dd.stop?' · bugungi limitga yetgansiz!':''}`)}}
}
function initSChart(){
 if(sch)return true;if(!window.LightweightCharts)return false;
 const C=cc();
 sch=LightweightCharts.createChart($('schart'),{autoSize:true,layout:{background:{type:'solid',color:C.bg},textColor:C.ink,fontFamily:'Inter, system-ui, sans-serif'},grid:{vertLines:{color:C.grid},horzLines:{color:C.grid}},rightPriceScale:{borderColor:C.line},timeScale:{borderColor:C.line,timeVisible:true,secondsVisible:false,rightOffset:6,tickMarkFormatter:tick2},localization:{timeFormatter:t=>dt(t*1000),priceFormatter:p=>f(p)},crosshair:{mode:0}});
 scs=sch.addCandlestickSeries({upColor:C.buy,downColor:C.sell,borderVisible:false,wickUpColor:C.buy,wickDownColor:C.sell});
 const lo={lineWidth:1,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false};
 se9=sch.addLineSeries(Object.assign({color:C.cob},lo));se21=sch.addLineSeries(Object.assign({color:C.mute},lo));
 if(scs.attachPrimitive)scs.attachPrimitive(prim2);
 return true;
}
function themeS(){if(!sch)return;const C=cc();sch.applyOptions({layout:{background:{type:'solid',color:C.bg},textColor:C.ink},grid:{vertLines:{color:C.grid},horzLines:{color:C.grid}},rightPriceScale:{borderColor:C.line},timeScale:{borderColor:C.line}});scs.applyOptions({upColor:C.buy,downColor:C.sell,wickUpColor:C.buy,wickDownColor:C.sell});se9.applyOptions({color:C.cob});se21.applyOptions({color:C.mute});smarks()}
function plotScalp(){
 const s=tdSym(),m=s&&CACHE[s+'|M1'];if(!m||!initSChart())return;
 const bars=SC.tf==='M5'?SCALP.agg(m.bars,5):m.bars,n=bars.length;if(!n)return;
 const key=s+'|'+SC.tf,data=bars.map(b=>({time:b.t,open:b.o,high:b.h,low:b.l,close:b.c}));
 if(!sdrawn||sdrawn.key!==key){const dp=dpOf();scs.applyOptions({priceFormat:{type:'price',precision:dp,minMove:1/10**dp}});scs.setData(data);sch.timeScale().setVisibleLogicalRange({from:Math.max(0,n-(SC.tf==='M1'?150:100)),to:n+6});sdrawn={key,last:data[n-1].time}}
 else{for(const d of data)if(d.time>=sdrawn.last)scs.update(d);sdrawn.last=Math.max(sdrawn.last,data[n-1].time)}
 const e9=SCALP.ema(bars,9),e21=SCALP.ema(bars,21);se9.setData(bars.map((b,i)=>({time:b.t,value:e9[i]})));se21.setData(bars.map((b,i)=>({time:b.t,value:e21[i]})));
 $('smsg').hidden=true;
 slst(`${s} · ${SC.tf} · narx ${f(data[n-1].close)} · yangilandi ${hm(m.at)} · koʻk chiziq EMA 9, kulrang EMA 21`);
 smarks();
}
function smarks(){
 if(!scs)return;const C=cc(),r=SC.res,z=[],l=[];
 for(const p of spls)scs.removePriceLine(p);spls=[];
 if(r&&r.sym===sym()&&r.fib&&r.dir!=='none'){
  const F=r.fib,g=r.dir==='buy'?C.buy:C.sell;
  z.push({t:F.t1,top:r.zone.hi,bottom:r.zone.lo,fill:rgba(C.cob,.13),ink:C.cob,lab:'OTE'});
  l.push({t1:F.t0,t2:null,p:F.x0,c:C.sell,w:1,dash:[4,4],lab:'Fib 1.0',la:1});
  if(Math.abs(F.x1-r.t1)>1e-9)l.push({t1:F.t0,t2:null,p:F.x1,c:C.mute,w:1,dash:[4,4],lab:'Fib 0',la:1});
  if(r.rz)z.push({t:r.rz.t,top:r.rz.hi,bottom:r.rz.lo,fill:rgba(g,.2),ink:g,lab:r.rz.k});
  if(r.choch)l.push({t1:r.choch.t1,t2:r.choch.t2,p:r.choch.p,c:g,w:1.3,dash:[5,4],lab:r.choch.type,la:1});
  if(r.sweep)l.push({t1:r.sweep.t||F.t1,t2:null,p:r.sweep.p,c:C.mute,w:1,dash:[2,3],lab:'sweep ✓',la:1});
  if(r.e!=null){const pl=(price,color,title,ls)=>spls.push(scs.createPriceLine({price,color,lineWidth:2,lineStyle:ls||0,axisLabelVisible:true,title}));pl(r.e,C.cob,'Kirish');pl(r.sl,C.sell,'SL');pl(r.t1,C.buy,'TP1');pl(r.t2,C.buy,'TP2',2);pl(r.t3,C.buy,'TP3',2)}
 }
 for(const t of openTrades().filter(t=>t.tds===tdSym())){spls.push(scs.createPriceLine({price:t.e,color:C.ink,lineWidth:1,lineStyle:1,axisLabelVisible:true,title:'Savdo'}));spls.push(scs.createPriceLine({price:t.sl,color:C.sell,lineWidth:1,lineStyle:1,axisLabelVisible:true,title:'Savdo SL'}))}
 prim2.set({z,l});
}
function stfBtns(){for(const b of $('stfs').children)b.setAttribute('aria-pressed',String(b.dataset.tf===SC.tf))}
function startScalp(){
 SC.on=true;LS.set('scon',1);POLL.stop=false;
 if(!KEY.get('td')){scMsg('Twelve Data kaliti kerak','Skalping uchun Sozlama tabida bepul Twelve Data API kalitini kiriting.',true);renderScalp();return}
 const s=tdSym();if(!s){scMsg('Bu instrument skalpingda yoʻq','Twelve Data indekslarni bermaydi. Oltin, forex yoki kriptoni tanlang.',false);renderScalp();return}
 if(!CACHE[s+'|M1'])scMsg('Grafik yuklanmoqda…',s+' · M1 · Twelve Data',false);
 ensurePoll();pump();renderScalp();
}
function stopScalp(){SC.on=false;LS.set('scon',0);renderScalp()}
function scSym(){SC.res=null;sdrawn=null;if(scs){scs.setData([]);for(const p of spls)scs.removePriceLine(p);spls=[];prim2.set({z:[],l:[]});se9.setData([]);se21.setData([])}if(SC.on&&(S.tab==='skalping'||KEY.get('td')))startScalp();scalpRecompute()}

/* ---------- ochiq savdolar: kuzatish, boshqarish, «keyin nima boʻladi» ---------- */
const openTrades=()=>S.trades.filter(t=>t.st==='open'||t.st==='pending');
function tSave(){S.trades=S.trades.filter(t=>t.st==='open'||t.st==='pending'||Date.now()-(t.xt||0)<6*36e5).slice(0,30);LS.set('trades',S.trades)}
function vplNow(E){const I=ins(),cs0=num($('cs').value);if(!(cs0>0))return null;if(I.q==='USD')return cs0;if(I.base)return E>0?cs0/E:null;const k=num($('kurs').value);return k>0?cs0/k:null}
function friLate(){try{const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(new Date()),g=k=>(p.find(x=>x.type===k)||{}).value;return g('weekday')==='Fri'&&(+g('hour')%24)*60+(+g('minute'))>=930}catch{return false}}
const tData=t=>t.tds?CACHE[t.tds+'|'+(t.mode==='scalp'?'M1':'M15')]:null;
function runTrades(){
 const now=Date.now(),se=sess(),kzEnd=SC.kzPrev===true&&!se.kz,news=nextEv(15),fri=friLate();let chg=false;
 for(const t of S.trades){
  if(t.st!=='open'&&t.st!=='pending')continue;const m=tData(t);if(!m||!m.bars||m.bars.length<5)continue;
  const sc=t.mode==='scalp',sb=sc?SCALP.agg(m.bars,5):m.bars;let r=null;
  try{r=SCALP.manage(t,{bars:m.bars,tf:sc?60:900,sb,stf:sc?'M5':'M15',now,kzEnd,news:t.sym===sym()?news:null,fri:fri&&!t.c,fmt:v=>f(v,t.dp)})}catch(e){r=null}
  if(!r)continue;
  const log=t.log||[];Object.assign(t,r.T);t.log=log;t.price=r.price;
  for(const e of r.ev){t.log.unshift({t:now,m:e.m});alertMe(`${t.sym} ${D(t.dir)}: ${e.m}`)}
  t.log=t.log.slice(0,10);
  if(t.st==='closed'&&!t.jid){if(t.res==='skip')t.jid='skip';else toJournal(t)}
  chg=true;
 }
 if(chg){tSave();renderTrades();marks();smarks()}
}
function toJournal(t){
 const s=t.dir==='buy'?1:-1,R0=Math.abs(t.e-t.sl0),rr=v=>v!=null&&R0>0?+((v-t.e)*s/R0).toFixed(2):null,id=Date.now().toString(36)+Math.random().toString(36).slice(2,7);
 S.journal.unshift({id,t:t.opened,ct:t.xt||Date.now(),sym:t.sym,dir:t.dir,sc:t.sc??null,src:t.mode==='scalp'?'scalp':'track',mode:t.mode,e:t.e,sl:t.sl0,t1:t.t1,t2:t.t2,lot:+(+t.lot||0).toFixed(2),rr1:rr(t.t1),rr2:rr(t.t2),res:t.res,R:t.R,dp:t.dp});
 t.jid=id;jSave();renderJ();renderScalp();
}
function closeNow(t){
 const p=t.price!=null?t.price:t.e,s=t.dir==='buy'?1:-1,R0=Math.abs(t.e-t.sl0)||1,r=(t.real||0)+(1-(t.part||0))*(p-t.e)*s/R0;
 Object.assign(t,{st:'closed',exit:p,xt:Date.now(),R:Math.round(r*100)/100});t.res=t.R>.05?'tp1':t.R<-.05?'sl':'be';
 (t.log=t.log||[]).unshift({t:Date.now(),m:`Qoʻlda yopildi: ${f(p,t.dp)} · ${t.R>=0?'+':''}${t.R.toFixed(2)}R.`});
 toJournal(t);tSave();renderTrades();marks();smarks();
}
function reopen(t){
 if(t.jid){S.journal=S.journal.filter(x=>x.id!==t.jid);jSave();renderJ()}
 const m=tData(t);Object.assign(t,{st:'open',jid:null,exit:null,xt:null,R:null,res:null,slAt:Date.now(),lt:m&&m.bars.length?m.bars[m.bars.length-1].t:t.lt});
 (t.log=t.log||[]).unshift({t:Date.now(),m:'Savdo qayta ochildi, kuzatuv davom etadi. Kerak boʻlsa SL ni tahrirlang.'});
 tSave();ensurePoll();renderTrades();marks();smarks();renderScalp();
}
function nextFor(t){const m=tData(t);if(!m||!m.bars||m.bars.length<30)return null;const sc=t.mode==='scalp',sb=sc?SCALP.agg(m.bars,5):m.bars,liq=sc?(SC.res&&SC.res.sym===t.sym?SC.res.liq:[]):(S.auto&&S.auto.sym===t.sym?S.auto.liq:[]);try{return SCALP.next(t.dir,sb,sb[sb.length-1].c,{stf:sc?'M5':'M15',liq,fmt:v=>f(v,t.dp)},t.st!=='open')}catch{return null}}
const MODE={scalp:'skalp · M1',swing:'intraday · M15'},RESL={tp2:'oxirgi maqsad',tp1:'foyda bilan',be:'zararsiz (BE)',sl:'stop-loss'};
function tradeHTML(t){
 const F=v=>v==null?'—':f(v,t.dp),s=t.dir==='buy'?1:-1,R0=Math.abs(t.e-t.sl0)||0,pd=t.st==='pending',op=t.st==='open'||pd,fl=t.fl||{};
 const pr=pd?null:op?t.price:t.exit,R=pr==null||!R0?null:op?(t.real||0)+(1-(t.part||0))*(pr-t.e)*s/R0:t.R,usd=R!=null&&t.vpl?R*R0*t.lot*t.vpl:null;
 const lv=[['Kirish',F(t.e)],[`SL${fl.be||fl.tp1?' (surilgan)':''}`,F(t.sl)],[`TP1${fl.tp1?' ✓':''}`,F(t.t1)],[`TP2${fl.tp2?' ✓':''}`,F(t.t2)]];if(t.t3!=null)lv.push(['TP3',F(t.t3)]);
 const st=!KEY.get('td')?'Kuzatish uchun Twelve Data kaliti kerak (Sozlama tabi).':!t.tds?'Bu instrument narxi Twelve Data da yoʻq — avtomatik kuzatib boʻlmaydi.':op&&t.price==null?'Narx kutilmoqda…':'';
 const nx=t.tds&&t.price!=null&&!pd&&t.res!=='skip'?nextFor(t):null,dk=k=>{const v=S.dopen[k+t.id];return v==null?k==='nx'&&op:v};
 const conf=S.tconf&&S.tconf.id===t.id&&S.tconf.until>Date.now();
 return `<article class="card trade t-${t.dir}" aria-label="${esc(t.sym+' '+D(t.dir))} savdosi">
<div class="thd"><div><b class="${t.dir}">${esc(t.sym)} ${D(t.dir)}</b> <span class="mute">${esc(MODE[t.mode]||'')} · ${(+t.lot||0).toFixed(2)} lot · ${esc(hm(t.opened))} dan</span></div><b class="pl${R==null?'':R>=0?' buy':' sell'}">${R==null?'—':(R>=0?'+':'')+R.toFixed(2)+'R'}${usd!=null?' · '+(usd>=0?'+':'')+esc(money(usd)):''}</b></div>
<dl class="lvls c5">${lv.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
${pd?`<p class="tag">Limit order kutilmoqda: narx ${esc(F(t.e))} ga qaytsa savdo ochiladi.</p>`:op?'':t.res==='skip'?'<p class="tag">Savdo ochilmadi (limit ishlamadi yoki bekor qilindi).</p>':`<p class="tag">Yopildi: ${esc(RESL[t.res]||'')} · ${esc(F(t.exit))} · ${(+t.R||0)>=0?'+':''}${(+t.R||0).toFixed(2)}R. Jurnalga yozildi.</p>`}
${st?`<p class="mute">${esc(st)}</p>`:''}
${t.log&&t.log[0]?`<p><b>Oxirgi xabar (${esc(hm(t.log[0].t))}):</b> ${esc(t.log[0].m)}</p>`:''}
${op&&t.next?`<p><b>Keyingi qadam:</b> ${esc(t.next)}</p>`:''}
${nx?`<details data-k="nx${esc(t.id)}"${dk('nx')?' open':''}><summary>Keyin nima boʻladi</summary><p><b>${esc(nx.verdict)}</b></p><ul class="ls">${nx.lines.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`:''}
${t.log&&t.log.length>1?`<details data-k="lg${esc(t.id)}"${dk('lg')?' open':''}><summary>Xabarlar tarixi</summary><ul class="tlog">${t.log.slice(1).map(x=>`<li>${esc(hm(x.t))} — ${esc(x.m)}</li>`).join('')}</ul></details>`:''}
<div class="acts">${op?`<button data-tedit="${esc(t.id)}">Tahrirlash</button><button data-tclose="${esc(t.id)}"${conf?' class="p"':''}>${conf?(pd?'Tasdiqlash: bekor qilish':'Tasdiqlash: yopish'):pd?'Orderni bekor qildim':'Yopdim'}</button>`:`${Date.now()-(t.xt||0)<30*6e4&&t.res!=='skip'?`<button data-treopen="${esc(t.id)}">Qayta ochish</button>`:''}<button data-thide="${esc(t.id)}">Roʻyxatdan olish</button>`}</div>
</article>`;
}
function renderTrades(){
 const L=S.trades,n=openTrades().length,body=L.map(tradeHTML).join('');
 const head=`<div class="fh"><h2 class="h3">${n?`Ochiq savdolar (${n})`:'Soʻnggi savdolar'}</h2><button class="sm" data-tadd="1">+ Savdo qoʻshish</button></div>`,h=L.length?head+body:'';
 for(const el of document.querySelectorAll('.trades'))if(el.innerHTML!==h)el.innerHTML=h;
}
const DLG={id:null,lotTouched:false,sc:null,model:'',sym:''};
function dlgClose(){const d=$('tdlg');if(d.close)d.close();else d.removeAttribute('open')}
function dlgOpen(pre){
 pre=pre||{};Object.assign(DLG,{id:pre.id||null,lotTouched:!!pre.id||pre.lot!=null,sc:pre.sc??null,model:pre.model||'',sym:pre.sym||sym()});
 const dp=pre.dp??dpOf(),r=v=>v==null||v===''||!Number.isFinite(+v)?'':(+v).toFixed(dp);
 $('tdh').textContent=pre.id?'Savdoni tahrirlash':'Savdoni kuzatishga olish';
 $('tdsym').textContent=`Instrument: ${DLG.sym}${pre.id?'':' · narxlarni brokeringizdagi haqiqiy kirishga moslang'}`;
 $('tde').value=r(pre.e);$('tdsl').value=r(pre.sl);$('tdt1').value=r(pre.t1);$('tdt2').value=r(pre.t2);$('tdt3').value=r(pre.t3);$('tdl').value=pre.lot!=null?(+pre.lot).toFixed(2):'';
 $('tdm').checked=pre.mode==='scalp';
 const px=(()=>{const m=CACHE[tdSym()+'|M1']||CACHE[tdSym()+'|M15'];return m&&m.bars.length?m.bars[m.bars.length-1].c:null})();
 $('tdlim').checked=pre.id?pre.st==='pending':px!=null&&pre.e!=null&&pre.sl!=null&&(px-pre.e)*(pre.e>pre.sl?1:-1)>.1*Math.abs(pre.e-pre.sl);$('tddel').hidden=!pre.id;$('tddel').textContent='Savdoni oʻchirish';$('tddel').dataset.ok='';$('tdmsg').textContent='';
 dlgCalc();const d=$('tdlg');if(d.showModal)d.showModal();else d.setAttribute('open','');
}
function dlgCalc(){
 const E=num($('tde').value),SL=num($('tdsl').value),sc=$('tdm').checked,spr=sc?num($('sspr').value)||0:0,msg=[];
 $('tddir').textContent=E>0&&SL>0&&E!==SL?`Yoʻnalish: ${SL<E?'BUY — SL kirishdan past':'SELL — SL kirishdan yuqori'}`:'Yoʻnalish SL qayerdaligiga qarab aniqlanadi.';
 if(E>0&&SL>0&&E!==SL&&DLG.sym===sym()){const c=calcL(E,SL,num($('tdt1').value),num($('tdt2').value),{rp:num($(sc?'srisk':'risk').value),add:spr});
  if(c.ok){if(!DLG.lotTouched)$('tdl').value=c.lot.toFixed(2);const lot=num($('tdl').value)||c.lot,risk=lot*(c.dist+spr)*c.vpl;msg.push(`Xavf: ${money(risk)} (${(risk/c.bal*100).toFixed(2)}%)`);if(c.rr1!=null)msg.push(`TP1 gacha 1:${c.rr1.toFixed(2)}`)}}
 $('tdmsg').textContent=msg.join(' · ');
}
function dlgSave(){
 const E=num($('tde').value),SL=num($('tdsl').value),T=[num($('tdt1').value),num($('tdt2').value),num($('tdt3').value)],lot=num($('tdl').value),sc=$('tdm').checked,err=m=>{$('tdmsg').textContent=m};
 if(!(E>0&&SL>0))return err('Kirish narxi va stop-loss ni kiriting.');
 if(E===SL)return err('Stop-loss kirish narxiga teng boʻlmasligi kerak.');
 const dir=SL<E?'buy':'sell',s=dir==='buy'?1:-1;
 if(T[0]==null)return err('Kamida TP1 ni kiriting.');
 for(const[i,v]of T.entries())if(v!=null&&(v-E)*s<=0)return err(`TP${i+1} foyda tomonida boʻlishi kerak.`);
 if(!(lot>0))return err('Lotni kiriting.');
 const tg=T.filter(v=>v!=null).sort((a,b)=>(a-b)*s);
 const lim=$('tdlim').checked;
 if(DLG.id){const t=S.trades.find(x=>x.id===DLG.id);if(t){const moved=t.fl&&(t.fl.be||t.fl.tp1);if(t.st==='pending'&&!lim)Object.assign(t,{st:'open',opened:Date.now()});else if(t.st==='open'&&lim&&!moved)Object.assign(t,{st:'pending',created:Date.now(),opened:Date.now()});Object.assign(t,{dir,e:E,sl:SL,t1:tg[0],t2:tg[1]??null,t3:tg[2]??null,lot,mode:sc?'scalp':'swing',slAt:Date.now()});if(!moved)t.sl0=SL;(t.log=t.log||[]).unshift({t:Date.now(),m:`Tahrirlandi: kirish ${f(E,t.dp)}, SL ${f(SL,t.dp)}.`})}}
 else{const I=ins();S.trades.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),sym:sym(),tds:tdSym(),c:!!I.c,mode:sc?'scalp':'swing',dir,e:E,sl0:SL,sl:SL,t1:tg[0],t2:tg[1]??null,t3:tg[2]??null,lot,vpl:vplNow(E),dp:dpOf(),created:Date.now(),opened:Date.now(),st:lim?'pending':'open',fl:{},part:0,real:0,sc:DLG.sc,model:DLG.model,log:[{t:Date.now(),m:lim?`Limit order kuzatilmoqda: narx ${f(E)} ga qaytsa savdo ochildi deb hisoblayman. SL va TP ni MT5 ning oʻzida ham qoʻying.`:'Kuzatuv boshlandi. Har bir muhim oʻzgarishda xabar beraman. SL va TP ni MT5 ning oʻzida ham qoʻying.'}]})}
 tSave();ensurePoll();dlgClose();renderTrades();marks();smarks();pump();
}

/* ---------- TradingView vidjetlari (boshqa domenda ochiladi — kalitlarga kira olmaydi) ---------- */
function ccode(){const m={USD:'us',EUR:'eu',GBP:'gb',JPY:'jp',AUD:'au',CAD:'ca',CHF:'ch',NZD:'nz',CNY:'cn'},set=new Set(['us']);for(const c of String(ins().cur||'').split(/[ ,]+/))if(m[c])set.add(m[c]);return[...set].join(',')}
const tzName=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'Etc/UTC'}catch{return'Etc/UTC'}};
function tvChartURL(iv){return 'https://s.tradingview.com/widgetembed/?'+new URLSearchParams({symbol:tvSym(),interval:iv||'15',theme:theme(),style:'1',locale:'en',timezone:tzName(),withdateranges:'1',hidesidetoolbar:'0',symboledit:'1',saveimage:'1',studies:'[]',hideideas:'1'}).toString()}
const TVW='https://www.tradingview-widget.com';
function tvWidgetURL(name,cfg,qs){const u=new URL(`${TVW}/embed-widget/${name}/`);for(const[k,v]of Object.entries(qs))u.searchParams.set(k,v);u.hash=encodeURIComponent(JSON.stringify(Object.assign({width:'100%',height:'100%',colorTheme:theme(),isTransparent:false,utm_source:location.hostname,utm_medium:'widget',utm_campaign:name},cfg)));return u.toString()}
function setSrc(el,u){if(el&&el.dataset.u!==u){el.dataset.u=u;el.src=u}}
function renderTV(){
 if(S.tab==='grafik'&&S.view.g==='tv')setSrc($('tvc'),tvChartURL({M15:'15',H1:'60',H4:'240',D1:'D'}[S.ctf]||'15'));
 if(S.tab==='skalping'&&S.view.s==='tv')setSrc($('stv'),tvChartURL(SC.tf==='M5'?'5':'1'));
 if(S.tab==='asosiy'&&$('newsd').open){
  const ts=tvSym(),cc=ccode(),bare=ts.split(':').pop();
  setSrc($('tvcal'),tvWidgetURL('events',{importanceFilter:'0,1',countryFilter:cc},{locale:'en',v:theme()+'|'+cc}));
  setSrc($('tvnews'),ts?tvWidgetURL('timeline',{symbol:ts,displayMode:'regular'},{symbol:ts,v:theme()}):tvWidgetURL('timeline',{feedMode:'all_symbols',displayMode:'regular'},{v:theme()}));
  const na=$('tvnewsa');na.href=bare?`https://www.tradingview.com/symbols/${encodeURIComponent(bare)}/news/`:'https://www.tradingview.com/news/';na.textContent=(bare?bare+' boʻyicha barcha':'Barcha')+' yangiliklar TradingViewʼda ↗';
 }
}
function viewBtns(){for(const[seg,k]of[['gview','g'],['sview','s']])for(const b of $(seg).children)b.setAttribute('aria-pressed',String(b.dataset.v===S.view[k]))}
function applyView(){const g=S.view.g==='tv',v=S.view.s==='tv';$('chart').hidden=g;$('tvc').hidden=!g;$('schart').hidden=v;$('stv').hidden=!v;viewBtns();renderTV()}

/* ---------- tablar ---------- */
function showTab(t){
 if(t==='tradingview'){S.view.g='tv';LS.set('vg','tv')}
 t={signal:'ai',tahlil:'ai',tradingview:'grafik'}[t]||t;if(!TABS.includes(t))t='asosiy';S.tab=t;
 for(const x of TABS){$('v-'+x).hidden=x!==t;const tb=$('t-'+x);if(tb)tb.setAttribute('aria-selected',String(x===t))}
 $('gear').classList.toggle('on',t==='sozlama');if(t==='sozlama')$('gear').setAttribute('aria-current','page');else $('gear').removeAttribute('aria-current');
 scrollTo(0,0);
 if(t==='asosiy'){renderSetup();renderHome()}
 if(t==='grafik'){applyView();if(initChart()){drawn=null;plot()}startLive();renderLive()}
 if(t==='skalping'){applyView();startScalp();if(initSChart()){sdrawn=null;plotScalp()}renderScalp()}
 if(t==='jurnal')renderJ();
 if(t==='sozlama')renderKeys();
 renderTV();
}

/* ---------- sozlamalar ---------- */
function renderStart(){renderSetup();renderHome()}
function renderSetup(){
 const el=$('setup');if(!el)return;
 const nt='Notification' in window,k=!!KEY.get('td'),b=!!LS.get('sbal'),n=!nt||(Notification.permission==='granted'&&!!LS.get('notify'))||!!LS.get('nskip'),st=[k,b,n],cur=st.indexOf(false);
 el.hidden=cur<0;$('sup').textContent=st.filter(Boolean).length+'/3';
 ['su1','su2','su3'].forEach((id,i)=>{const li=$(id);li.classList.toggle('done',st[i]);li.classList.toggle('cur',i===cur)});
 $('su1d').textContent=k?'Ulangan.':'Jonli narxlar uchun. Bepul.';
 $('su2d').textContent=b?`Balans ${money(num($('bal').value)||0)}, risk ${$('risk').value}%.`:'Lot shu boʻyicha hisoblanadi.';
 $('su3d').textContent=n&&nt&&Notification.permission==='granted'?'Yoqilgan.':n?'Keyinroq — Sozlamada yoqish mumkin.':'Setap chiqqanda telefonga xabar keladi.';
 if(document.activeElement!==$('hbal'))$('hbal').value=$('bal').value;$('hacct').value=$('acct').value;
}
function miniRing(sc,dash,stroke){return`<svg class="rring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--line)" stroke-width="10"/><circle cx="50" cy="50" r="42" fill="none" stroke="${esc(stroke||'var(--line)')}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${esc(dash||'0 264')}" transform="rotate(-90 50 50)"/><text x="50" y="61" text-anchor="middle" font-size="32" font-family="Space Grotesk, Inter, sans-serif" font-weight="700" fill="var(--ink)">${esc(sc)}</text></svg>`}
function robotHTML(k){
 const id=k===1?'2':'3',on=k===1?S.liveOn:SC.on,key=!!KEY.get('td'),tab=k===1?'grafik':'skalping',s=tdSym();
 const head=`<div class="rh"><div><h3>${k===1?'Intraday robot':'Skalp robot'}${key&&s?`<span class="pill${on?' on':''}">${on?'Yoniq':'Oʻchiq'}</span>`:''}</h3><p class="mute">${k===1?'M15 · SMC va ICT setaplari':'M1/M5 · Fibonacci OTE, sweep, CHoCH'}</p></div>${key&&s?`<button class="sm${on?'':' p'}" data-rob="${k}">${on?'Oʻchirish':'Yoqish'}</button>`:''}</div>`;
 let body;
 if(!key)body='<p class="mute">Ishlashi uchun Twelve Data kaliti kerak — yuqoridagi sozlashni tugating.</p>';
 else if(!s)body='<p class="mute">Bu instrumentni Twelve Data bermaydi. Oltin, forex yoki kriptoni tanlang.</p>';
 else if(!on)body=`<p class="mute">Oʻchiq. Yoqsangiz, robot ${k===1?'M15':'M1'} grafikni kuzatadi va setap chiqqanda xabar beradi.</p>`;
 else{const big=$('ld'+id).parentElement,has=!big.classList.contains('empty'),g=$('gr'+id);
  body=`<div class="sh rsh">${miniRing($('sc'+id).textContent,$('arc'+id).getAttribute('stroke-dasharray'),$('arc'+id).getAttribute('stroke'))}<div><p class="${esc(g.className)}">${esc(g.textContent)}</p><p class="mute">${esc($('st'+id).textContent)}</p></div></div>`
   +(has?`<p class="big rbig"><span class="${esc($('ld'+id).className)}">${esc($('ld'+id).textContent)}</span><span>${esc($('lot'+id).textContent)}</span><small>lot</small></p><dl class="lvls${k===2?' c5':''}">${$('lv'+id).innerHTML}</dl>`:'')}
 return head+body+`<a class="btn" href="#${tab}">${k===1?'Grafikni ochish':'Skalpingni ochish'}</a>`;
}
const HOME={};
function renderHome(){for(const k of[1,2]){const el=$('r'+k);if(!el)continue;const h=robotHTML(k);if(HOME[k]!==h){HOME[k]=h;el.innerHTML=h}}}
function stopLive(){S.liveOn=false;LS.set('live',0);renderLive();renderHome()}
function renderKeys(){
 $('ktd').value=KEY.get('td');$('kan').value=KEY.get('an');
 if(!$('ktds').textContent)$('ktds').textContent=KEY.get('td')?'Kalit saqlangan.':'Kalit kiritilmagan.';
 if(!$('kans').textContent)$('kans').textContent=KEY.get('an')?'Kalit saqlangan.':'Kalit kiritilmagan — AI tahlil oʻchiq.';
 $('ntfs').textContent='Notification' in window?(Notification.permission==='granted'&&LS.get('notify')?'Yoqilgan.':Notification.permission==='denied'?'Brauzer sozlamasida bloklangan.':''):'Bu brauzer qoʻllamaydi.';
}
async function checkTD(inp,out){
 inp=inp||$('ktd');out=out||$('ktds');const v=inp.value.trim();if(!v){out.textContent='Kalitni kiriting.';return}
 KEY.set('td',v);$('ktd').value=v;out.textContent='Tekshirilmoqda…';
 try{const j=await td('api_usage',{});out.innerHTML=`<span class="ok2">Kalit ishlayapti.</span> Tarif: ${esc(j.plan_category||'—')}, bugun ${esc(j.daily_usage??'—')}/${esc(j.plan_daily_limit??'—')} soʻrov.`;POLL.stop=false;POLL.err={};POLL.until=0;startLive();renderStart()}
 catch(e){out.innerHTML=`<span class="bad2">Ishlamadi:</span> ${esc(e instanceof TypeError?'Twelve Data bilan aloqa yoʻq.':(e&&e.message)||'xato')}`}
}
async function checkAN(){
 const v=$('kan').value.trim();if(!v){$('kans').textContent='Kalitni kiriting.';return}
 KEY.set('an',v);$('kans').textContent='Tekshirilmoqda…';save();
 try{const r=await fetch('https://api.anthropic.com/v1/models?limit=1',{headers:{'x-api-key':v,'anthropic-version':AV,'anthropic-dangerous-direct-browser-access':'true'}});if(!r.ok){let j=null;try{j=await r.json()}catch{}throw{status:r.status,message:j&&j.error&&j.error.message}}$('kans').innerHTML='<span class="ok2">Kalit ishlayapti.</span> AI tahlil yoqildi.'}
 catch(e){$('kans').innerHTML=`<span class="bad2">Ishlamadi:</span> ${esc(aiErr(e))}`}
}

/* ---------- hodisalar ---------- */
document.addEventListener('input',e=>{const id=e.target.id;if(!FIELDS.includes(id))return;if(['e','sl','t1','t2'].includes(id))S.manual=true;if(id==='csym')onSym(false);save();renderSig();renderMon();renderLive();if(id==='risk')riskChips();if(id==='bal'||id==='risk')renderSetup();if(id==='thr')renderJ();if(id==='sspr')scalpRecompute();else if(['srisk','sthr','sdl','bal','risk','cs','kurs'].includes(id))renderScalp()});
document.addEventListener('change',e=>{const id=e.target.id;
 if(id==='sym'||id==='gsym'||id==='ssym'||id==='asym'){if(id!=='sym')$('sym').value=$(id).value;onSym(true);save();renderAll();renderTV();if(S.liveOn)startLive();scSym()}
 if(id==='srf'||id==='slev'){save();renderScalp();if(id==='srf')pump()}
 if(id==='acct'){save();renderSig();renderLive();renderScalp();renderSetup()}
 if(id==='rf'){save();if(S.liveOn)pump()}
 if(id==='csym'&&S.liveOn)startLive();
 if(id==='model'||id==='snd')save();
});
function riskChips(){const v=num($('risk').value);document.querySelectorAll('[data-r]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.r===v)))}
document.querySelectorAll('[data-r]').forEach(b=>b.addEventListener('click',()=>{$('risk').value=b.dataset.r;riskChips();save();renderSig();renderMon();renderLive();renderScalp();renderSetup()}));
$('tfs').addEventListener('click',e=>{const b=e.target.closest('[data-tf]');if(!b||b.dataset.tf===S.ctf)return;S.ctf=b.dataset.tf;LS.set('ctf',S.ctf);tfBtns();drawn=null;if(BARS[S.ctf]&&BARS[S.ctf].s===tdSym())plot();else{if(cs){cs.setData([]);prim.set({z:[],l:[]})}cmsg('Grafik yuklanmoqda…',`${tdSym()||''} · ${S.ctf}`,false)}renderTV();pump()});
$('conn').addEventListener('click',()=>{if(S.connMode==='retry'){POLL.err={};POLL.stop=false;cmsg('Grafik yuklanmoqda…',tdSym()||'',false);pump()}else location.hash='sozlama'});
$('ai2').addEventListener('click',()=>runAI('data'));
$('stop2').addEventListener('click',()=>{if(ctl)ctl.abort()});
$('use2').addEventListener('click',()=>{const A=S.auto;if(!A||A.dir==='none')return;S.A=JSON.parse(JSON.stringify(Object.assign({},A,{t:Date.now(),src:'auto'})));S.last=null;applyA();LS.set('A',S.A);save();renderAll();location.hash='ai';setTimeout(()=>$('sig').scrollIntoView(),60)});
$('open2').addEventListener('click',()=>{location.hash='ai';setTimeout(()=>$('sig').scrollIntoView(),60)});
$('files').addEventListener('change',e=>{addFiles(e.target.files);e.target.value=''});
$('th').addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(b){S.files.splice(+b.dataset.x,1);thumbs()}});
document.addEventListener('paste',e=>{const fs=[...((e.clipboardData&&e.clipboardData.files)||[])];if(fs.length)addFiles(fs)});
$('go').addEventListener('click',()=>runAI('shot'));
$('stop').addEventListener('click',()=>{if(ctl)ctl.abort()});
$('fgo').addEventListener('click',async()=>{
 if(S.fbusy){if(fctl)fctl.abort();return}
 if(!KEY.get('an')){fst('Fundamental tahlil uchun Sozlama tabida Claude API kalitini kiriting. Jonli taqvim va yangiliklar Asosiy tabida bor.');return}
 S.fbusy=true;fctl=new AbortController();$('fgo').textContent='Toʻxtatish';const t0=Date.now(),tm=setInterval(()=>fst(`Internetdan qidirilmoqda… ${Math.round((Date.now()-t0)/1000)} s`),1000);
 try{await fund(fctl.signal);fst('Yangilandi · '+hm(Date.now()))}catch(e){fst(aiErr(e))}
 clearInterval(tm);S.fbusy=false;fctl=null;$('fgo').textContent='Yangilash';renderAll();checkAlerts();checkLive();
});
$('snd').addEventListener('change',()=>{if($('snd').checked)beep()});
$('tx').addEventListener('click',()=>{$('toast').hidden=true});
$('tva').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b)copy(b.dataset.c,b,'Nusxa')});
$('cpy').addEventListener('click',()=>{const t=sigText();if(!t){$('cpm').textContent='Avval darajalarni kiriting.';return}copy(t,$('cpm'),'')});
$('jsave').addEventListener('click',()=>{
 const c0=calc(),R=score(c0),A=S.A;
 if(!c0.ok){$('jst').textContent='Avval kirish va SL ni kiriting.';return}
 if(A&&A.sample&&!S.manual){$('jst').textContent='Namuna tahlil saqlanmaydi — oʻz tahlilingizni qiling yoki darajalarni kiriting.';return}
 S.journal.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),t:Date.now(),sym:sym(),dir:c0.dir,sc:R?R.sc:null,src:A&&!A.sample?A.src||'shot':'manual',e:c0.E,sl:c0.SL,t1:c0.T1,t2:c0.T2,lot:+c0.lot.toFixed(2),rr1:c0.rr1!=null?+c0.rr1.toFixed(2):null,rr2:c0.rr2!=null?+c0.rr2.toFixed(2):null,res:'open',R:null,dp:dpOf()});
 jSave();renderJ();$('jst').textContent='Jurnalga saqlandi.';
});
$('jt').addEventListener('change',e=>{const s=e.target.closest('select[data-id]');if(!s)return;const r=S.journal.find(x=>x.id===s.dataset.id);if(!r)return;const v=s.value;r.res=v;r.R=v==='tp1'?r.rr1:v==='tp2'?(r.rr2!=null?r.rr2:r.rr1):v==='sl'?-1:v==='be'?0:null;jSave();s.blur();S.jdirty=false;renderJ()});
$('jt').addEventListener('focusout',()=>{if(S.jdirty)setTimeout(renderJ,0)});
$('jt').addEventListener('click',e=>{const b=e.target.closest('button[data-del]');if(!b)return;if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Tasdiqlash';setTimeout(()=>{b.dataset.ok='';b.textContent='Oʻchirish'},4000);return}S.journal=S.journal.filter(x=>x.id!==b.dataset.del);jSave();renderJ()});
$('jexp').addEventListener('click',()=>{const b=new Blob([JSON.stringify(S.journal,null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='savdo-jurnali-'+new Date().toLocaleDateString('sv')+'.json';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)});
$('jimp').addEventListener('change',async e=>{const fl=e.target.files[0];e.target.value='';if(!fl)return;try{const arr=JSON.parse(await fl.text());if(!Array.isArray(arr))throw 0;const ids=new Set(S.journal.map(x=>x.id));let n=0;for(const x of arr)if(x&&typeof x.id==='string'&&!ids.has(x.id)&&Number.isFinite(x.t)){S.journal.push(x);n++}S.journal.sort((a,b)=>b.t-a.t);jSave();renderJ();$('jst').textContent=n+' ta yozuv tiklandi.'}catch{$('jst').textContent='Fayl notoʻgʻri.'}});
$('ktdc').addEventListener('click',()=>checkTD());
$('kanc').addEventListener('click',checkAN);
$('ktdx').addEventListener('click',()=>{KEY.set('td','');$('ktd').value='';$('ktds').textContent='Kalit oʻchirildi.';POLL.stop=true;renderStart()});
$('kanx').addEventListener('click',()=>{KEY.set('an','');$('kan').value='';$('kans').textContent='Kalit oʻchirildi.'});
for(const[b,i]of[['ktdv','ktd'],['kanv','kan']])$(b).addEventListener('click',()=>{const el=$(i);el.type=el.type==='password'?'text':'password';$(b).textContent=el.type==='password'?'Koʻrsatish':'Yashirish'});
async function enableNotify(out){
 if(!('Notification' in window)){out.textContent='Bu brauzer bildirishnomani qoʻllamaydi. iPhoneʼda avval saytni bosh ekranga qoʻshing.';return}
 let p='default';try{p=await Notification.requestPermission()}catch{}
 LS.set('notify',p==='granted');out.textContent=p==='granted'?'Yoqildi.':'Ruxsat berilmadi — brauzer sozlamasidan ruxsat bering.';if(p==='granted')sysNotify('Bildirishnomalar ishlayapti.');renderSetup();
}
$('ntf').addEventListener('click',()=>enableNotify($('ntfs')));
addEventListener('beforeinstallprompt',e=>{e.preventDefault();dip=e;$('inst').hidden=false});
$('inst').addEventListener('click',async()=>{if(!dip)return;dip.prompt();try{await dip.userChoice}catch{}dip=null;$('inst').hidden=true});
document.addEventListener('pointerdown',()=>{if($('snd').checked&&!ac)try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{}},{once:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)pump()});
addEventListener('hashchange',()=>showTab(location.hash.slice(1)));
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',themeChart)}catch{}
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=(c.closest('table').rows[0].cells[i]||{}).textContent||''}}).observe(document.body,{childList:true,subtree:true});

$('take2').addEventListener('click',()=>{const A=S.auto;if(!A||A.dir==='none')return;const B=BARS.M15,px=B&&B.bars?B.bars[B.bars.length-1].c:null,R=score(calcA(A),A);dlgOpen({mode:'swing',e:A.state==='in'&&px!=null?px:(A.el+A.eh)/2,sl:A.sl,t1:A.t1,t2:A.t2,sc:R?R.sc:null,model:A.model})});
$('jtrack').addEventListener('click',()=>{const c0=calc(),R=score(c0);if(!c0.ok){$('cm').textContent='Avval kirish va SL ni kiriting.';return}dlgOpen({mode:'swing',e:c0.E,sl:c0.SL,t1:c0.T1,t2:c0.T2,lot:+c0.lot.toFixed(2),sc:R?R.sc:null,model:S.A&&S.A.model||''})});
$('stake').addEventListener('click',()=>{const r=SC.res;if(!r||r.dir==='none'||r.e==null)return;const m=CACHE[tdSym()+'|M1'],px=m?m.bars[m.bars.length-1].c:r.e;dlgOpen({mode:'scalp',e:r.state==='go'?px:r.e,sl:r.sl,t1:r.t1,t2:r.t2,t3:r.t3,sc:r.score,model:r.model})});
$('stfs').addEventListener('click',e=>{const b=e.target.closest('[data-tf]');if(!b||b.dataset.tf===SC.tf)return;SC.tf=b.dataset.tf;LS.set('stf',SC.tf);stfBtns();sdrawn=null;plotScalp();renderTV()});
$('stog').addEventListener('click',()=>{if(SC.on)stopScalp();else startScalp()});
$('sconn').addEventListener('click',()=>{location.hash='sozlama'});
for(const i of['tde','tdsl','tdt1','tdt2','tdt3'])$(i).addEventListener('input',dlgCalc);
$('tdm').addEventListener('change',dlgCalc);
$('tdl').addEventListener('input',()=>{DLG.lotTouched=true;dlgCalc()});
$('tdf').addEventListener('submit',e=>{e.preventDefault();dlgSave()});
$('tdno').addEventListener('click',dlgClose);
$('tddel').addEventListener('click',()=>{const b=$('tddel');if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Tasdiqlash: oʻchirish';return}S.trades=S.trades.filter(x=>x.id!==DLG.id);tSave();dlgClose();renderTrades();marks();smarks()});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tadd){dlgOpen({mode:S.tab==='skalping'?'scalp':'swing'});return}
 const id=b.dataset.tedit||b.dataset.tclose||b.dataset.treopen||b.dataset.thide;if(!id)return;
 const t=S.trades.find(x=>x.id===id);if(!t)return;
 if(b.dataset.tedit)dlgOpen({id:t.id,st:t.st,sym:t.sym,mode:t.mode,e:t.e,sl:t.sl,t1:t.t1,t2:t.t2,t3:t.t3,lot:t.lot,dp:t.dp});
 else if(b.dataset.tclose){if(!(S.tconf&&S.tconf.id===id&&S.tconf.until>Date.now())){S.tconf={id,until:Date.now()+5e3};renderTrades();setTimeout(()=>{if(S.tconf&&S.tconf.id===id){S.tconf=null;renderTrades()}},5200);return}S.tconf=null;if(t.st==='pending'){Object.assign(t,{st:'closed',res:'skip',jid:'skip',xt:Date.now()});tSave();renderTrades();marks();smarks()}else closeNow(t)}
 else if(b.dataset.treopen)reopen(t);
 else if(b.dataset.thide){S.trades=S.trades.filter(x=>x!==t);tSave();renderTrades()}
});
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.k)S.dopen[d.dataset.k]=d.open},true);
$('newsd').addEventListener('toggle',renderTV);
for(const[seg,k,lk]of[['gview','g','vg'],['sview','s','vs']])$(seg).addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b||b.dataset.v===S.view[k])return;S.view[k]=b.dataset.v;LS.set(lk,S.view[k]);applyView();if(b.dataset.v==='robot'){if(k==='g'){drawn=null;plot()}else{sdrawn=null;plotScalp()}}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-rob]');if(!b)return;if(b.dataset.rob==='1'){if(S.liveOn)stopLive();else startLive()}else{if(SC.on)stopScalp();else startScalp()}renderHome()});
$('hkc').addEventListener('click',()=>checkTD($('hk'),$('hks')));
$('hk').addEventListener('keydown',e=>{if(e.key==='Enter')checkTD($('hk'),$('hks'))});
$('hkp').addEventListener('click',async()=>{try{const t=(await navigator.clipboard.readText()).trim();if(t){$('hk').value=t;$('hks').textContent='Joylandi. Endi «Saqlash va tekshirish» ni bosing.'}else $('hks').textContent='Buferda matn yoʻq — kalitni nusxalab keling.'}catch{$('hks').textContent='Maydonni bosib turing va «Joylash» ni tanlang.'}});
$('hbal').addEventListener('input',()=>{$('bal').value=$('hbal').value;$('bal').dispatchEvent(new Event('input',{bubbles:true}))});
$('hacct').addEventListener('change',()=>{$('acct').value=$('hacct').value;$('acct').dispatchEvent(new Event('change',{bubbles:true}))});
$('hbok').addEventListener('click',()=>{if(!(num($('hbal').value)>0)){$('hbal').focus();return}LS.set('sbal',1);renderSetup();renderHome()});
$('hntf').addEventListener('click',()=>enableNotify($('hns')));
$('hnsk').addEventListener('click',()=>{LS.set('nskip',1);renderSetup()});

/* ---------- ishga tushirish ---------- */
const SAMPLE={sample:1,sym:'XAUUSD',tfs:['H4','H1','M15'],price:3684.4,htf:'bearish',ltf:'bearish',dir:'sell',el:3688,eh:3693.5,sl:3700,t1:3667.5,t2:3654.5,model:'BSL sweep + M15 CHoCH + bearish OB/FVG',trigger:'M5 da pastga CHoCH boʻlsa',inval:'M15 shami 3,700 dan yuqorida yopilsa',
 checks:{htf:{ok:true,note:'H4: pastga BOS, pastlashayotgan choʻqqilar'},shift:{ok:true,note:'M15: 3,681 da pastga CHoCH'},sweep:{ok:true,note:'Osiyo sessiyasi teng choʻqqilari (BSL) olingan'},ob:{ok:true,note:'M15 bearish OB 3,688–3,693.5'},fvg:{ok:true,note:'OB ichida FVG'},pd:{ok:true,note:''},snr:{ok:false,note:'Zona ustida kuchli qarshilik yoʻq'},crt:{ok:false,note:'CRT koʻrinmadi'}},
 range:{high:3697,low:3662},structure:[{tf:'H4',type:'BOS',dir:'bearish',price:3662},{tf:'M15',type:'CHoCH',dir:'bearish',price:3681.2}],
 zones:[{kind:'OB',side:'bearish',bottom:3688,top:3693.5,tf:'M15'},{kind:'FVG',side:'bearish',bottom:3685.6,top:3691.8,tf:'M15'}],
 liq:[{kind:'BSL',price:3697,swept:true},{kind:'SSL',price:3666.6,swept:false},{kind:'SSL',price:3653.9,swept:false}],
 levels:[{kind:'support',price:3662,strength:'strong'}],wait:'',summary:'H4 da trend pastga. Narx Osiyo sessiyasidagi teng choʻqqilar ustidagi likvidlikni olib, M15 da pastga CHoCH berdi. Kirish — M15 bearish OB va uning ichidagi FVG. Maqsad — pastdagi SSL likvidligi.',warnings:[]};

function start(){
 $('gsym').innerHTML=$('sym').innerHTML;$('ssym').innerHTML=$('sym').innerHTML;$('asym').innerHTML=$('sym').innerHTML;
 S.view={g:LS.get('vg')==='tv'?'tv':'robot',s:LS.get('vs')==='tv'?'tv':'robot'};
 setVals(LS.get('v'));jLoad();riskChips();
 const tr=LS.get('trades');S.trades=Array.isArray(tr)?tr.filter(t=>t&&t.id&&t.e>0&&t.sl0>0):[];
 SC.tf=LS.get('stf')==='M5'?'M5':'M1';stfBtns();SC.on=!!LS.get('scon');
 S.F=LS.get('F')||null;S.A=LS.get('A')||null;
 if(!S.A&&sym()==='XAUUSD'){S.A=Object.assign({},SAMPLE,{t:Date.now()-12*6e4});if(num($('e').value)==null)applyA()}
 const c=LS.get('ctf');S.ctf=['M15','H1','H4','D1'].includes(c)?c:'M15';tfBtns();
 onSym(false);
 S.last=(score()||{}).sc;if(S.last===undefined)S.last=null;
 renderStart();renderAll();tick();setInterval(tick,3e4);
 const ro=new ResizeObserver(()=>draw());ro.observe($('map'));
 showTab(location.hash.slice(1));
 if(S.tab!=='grafik'&&KEY.get('td')&&(LS.get('live')||LS.get('live')===null))startLive();
 if(SC.on&&S.tab!=='skalping'&&KEY.get('td'))startScalp();
 if(openTrades().length&&KEY.get('td')){ensurePoll();pump()}
 if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
start();
})();
