/* AI treyding tahlilchisi — asosiy ilova kodi */
(()=>{
'use strict';
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* bir nechta xabar: har biri oʻz matn tugunida — tarjima har bir xabarni butun holda topadi */
const msgHTML=m=>m.map(x=>`<span>${esc(x)}</span>`).join(' ');
const num=v=>{if(v==null||v==='')return null;const n=typeof v==='number'?v:Number(String(v).replace(/[\s,]/g,''));return Number.isFinite(n)?n:null};
const str=(v,n=300)=>v==null?'':String(v).slice(0,n);
const SMC=window.SMC;

/* ---------- maʼlumotnomalar ---------- */
const {INS,TD,W,WI}=LAB;
const IV={M1:'1min',M5:'5min',M15:'15min',H1:'1h',H4:'4h',D1:'1day'},OUT={M1:600,M5:500,M15:500,H1:400,H4:300,D1:320},TFS={M1:60,M5:300,M15:900,H1:3600,H4:14400,D1:86400},IVS={'1min':60,'5min':300,'15min':900,'1h':3600,'4h':14400,'1day':86400},RFX={M1:6e4,M5:12e4,M15:12e4,H1:6e5,H4:18e5,D1:36e5};
const BIAS={bullish:'Bullish — oʻsish',bearish:'Bearish — tushish',neutral:'Neytral'};
const RES=[['open','Kutilmoqda'],['tp1','TP1 ✓'],['tp2','TP2 ✓'],['sl','SL ✗'],['be','Breakeven'],['skip','Kirilmadi']];
const SRC={shot:'Claude · skrinshot',data:'Claude · jonli maʼlumot',auto:'Avto-tahlil · jonli'};
const STATE={mkttr:'M5 shami tasdiqladi — hozirgi narxda kirish. SL va TP quyida.',mkt:'Bal 75+ — zonani kutmasdan, hozirgi narxda kirish. SL va TP quyida.',mktin:'Narx zonada — hozirgi narxda kirish. SL va TP quyida.',wait:'Narx zonadan uzoqda — zonaga qaytishini kuting (limit order).',in:'Narx kirish zonasida — kichik TF da tasdiq kuting.',deep:'Narx zonadan oʻtib ketdi, SL hali buzilmagan — ehtiyot boʻling.'};
const FIELDS=['sym','csym','note','wfund','bal','acct','risk','cs','kurs','e','sl','t1','t2','thr','rf','model','snd','tgall','srisk','sspr','slev','sthr','srf','dlim','dmax','dstk','cmm','swl','sws','swn','swd'];
const TABS=['bugun','asosiy','skalp','prognoz','signallar','strategiya','grafik','ai','jurnal','sozlama'];
const SCALP_ON=false;   /* v56: skalp signallari oʻchirildi — haqiqiy OANDA narxlarida (497 savdo) ustunlik yoʻq: −0.06R. Kod tadqiqot uchun qoladi, sahifa menyuda yoʻq */
const AV='2026-10-21';

const LS={get:k=>{try{return JSON.parse(localStorage.getItem('aitt.'+k))}catch{return null}},set:(k,v)=>{try{localStorage.setItem('aitt.'+k,JSON.stringify(v))}catch{}}};
const KEY={get:k=>{try{return localStorage.getItem('aitt.key.'+k)||''}catch{return''}},set:(k,v)=>{try{v?localStorage.setItem('aitt.key.'+k,v):localStorage.removeItem('aitt.key.'+k)}catch{}}};
const SRV=!!window.AITT_SERVER;   /* Railway serveridan ochilgan: kalitlar serverda, kirish parol bilan */
if(SRV){const g0=KEY.get;KEY.get=k=>k==='td'?'server':g0(k)}
const S={view:{g:'robot',s:'robot'},trades:[],tconf:null,dopen:{},A:null,F:null,auto:null,files:[],urls:[],busy:false,fbusy:false,manual:false,last:null,lastAuto:null,lastState:null,kzWas:null,fired:{},jdirty:false,tab:'signal',ctf:'M15',journal:[],liveOn:false,connMode:'settings',tvKey:''};
const POLL={lp:{},t:null,busy:false,stamps:[],until:0,err:{},stop:false};
const SC={on:false,res:null,tf:'M1',fired:{},kzPrev:null,c1:null},CACHE={},MAIN=['M1','M5','M15','H1','H4','D1'];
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
const dt=d=>{const x=new Date(d);return tr(`${x.getDate()}-${MON[x.getMonth()]}`)+' '+hm(x)};
const dtY=d=>{const x=new Date(d);return tr(`${x.getDate()}-${MON[x.getMonth()]}`)+' '+x.getFullYear()+' '+hm(x)};
const dtU=d=>{const x=new Date(d);return `${x.getDate()}-${MON[x.getMonth()]} `+hm(x)};   /* tarjimasiz (oʻzbekcha) sana-vaqt: gap ichida boʻlsa, lugʻat ({0} {1}) tarjima qiladi */
const tr=s=>window.I18N?I18N.t(s):s;   /* kanvasdagi (grafik) matnlar uchun tarjima */
const D=d=>d==='buy'?'BUY':d==='sell'?'SELL':'—';
const st=m=>{$('st').textContent=m};
const fst=m=>{$('fst').textContent=m};
const lst=m=>{$('lst').textContent=m};
const grade=(sc,thr)=>sc>=thr?'A+ signal':sc>=75?'Yaxshi setap':sc>=60?'Oʻrtacha — ehtiyot boʻling':'Kirmang — shartlar kam';
const theme=()=>matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
function pj(t){t=String(t||'').trim();try{return JSON.parse(t)}catch{}const m=t.match(/```(?:json)?\s*([\s\S]*?)```/);if(m)try{return JSON.parse(m[1])}catch{}for(const[o,c]of[['{','}'],['[',']']]){const a=t.indexOf(o),b=t.lastIndexOf(c);if(a>=0&&b>a)try{return JSON.parse(t.slice(a,b+1))}catch{}}return null}

/* ---------- sessiyalar va kill zone ---------- */
function sess(d=new Date()){return LAB.sessAt(d,!!ins().c,sym())}

/* ---------- lot va risk ---------- */
function calcL(E,SL,T1,T2,opt){
 const I=ins();let q=1,qmsg='';
 if(I.q!=='USD'){if(I.base)q=E>0?1/E:0;else{const k=num($('kurs').value);q=k>0?1/k:0;qmsg=`Kontrakt sozlamalarida USD/${I.q} kursini kiriting.`}}
 return LAB.lotCore(E,SL,T1,T2,{bal:num($('bal').value),rp:opt&&opt.rp!=null?opt.rp:num($('risk').value),cs:num($('cs').value),q,qmsg,add:opt&&opt.add})
}
const calc=()=>calcL(num($('e').value),num($('sl').value),num($('t1').value),num($('t2').value));
const calcA=A=>A&&A.dir!=='none'&&A.el!=null?calcL(A.me!=null?A.me:(A.el+A.eh)/2,A.sl,A.pl&&A.t3!=null?A.t3:A.t1,A.t2):{ok:false};

/* ---------- konfluens bali ---------- */
/* Bepul taqvim (server, ForexFactory): Claude tahlili boʻlmasa ham kuchli yangiliklar shu yerdan olinadi */
const NCUR={XAUUSD:['USD'],XAGUSD:['USD'],BTCUSD:['USD'],EURUSD:['EUR','USD'],GBPUSD:['GBP','USD'],AUDUSD:['AUD','USD']};
function freeF(){if(!S.FN)return null;const cs=NCUR[sym()]||['USD'];return{t:S.FN.t,sym:sym(),dp:dpOf(),bias:'neutral',str:1,price:null,pn:'',drivers:[],summary:'Bepul iqtisodiy taqvim (ForexFactory). Kuchli yangilikdan 60 daqiqa oldin va 30 daqiqa keyin robot yangi signal bermaydi.',risk:'',events:S.FN.events.filter(e=>cs.includes(e.cur)),heads:[],src:[{title:'ForexFactory taqvimi',url:'https://www.forexfactory.com/calendar'}],free:true}}
const curF=()=>S.F&&S.F.sym===sym()&&Date.now()-S.F.t<864e5?S.F:freeF()||S.F;
async function newsLoad(){if(!SRV||!AU.tok)return;try{const r=await auCall('news');if(r&&r.ok){S.FN={t:Date.now(),events:r.events.map(e=>({t:e.t,cur:e.cur,title:e.title,imp:'high',fc:e.fc,pv:e.pv}))};renderFund()}}catch(e){}}
function nextEv(win){const F=curF();if(!F||F.sym!==sym())return null;const now=Date.now(),e=F.events.find(e=>e.imp==='high'&&e.t>=now-15*6e4&&e.t<=now+win*6e4);return e?{...e,m:Math.round((e.t-now)/6e4)}:null}
function fundOf(A){
 const F=S.F,dir=A.dir;
 if(F&&F.sym===A.sym&&Date.now()-F.t<6*36e5){const ok=(F.bias==='bullish'&&dir==='buy')||(F.bias==='bearish'&&dir==='sell');return{ok,note:'Fundamental: '+BIAS[F.bias]}}
 return{ok:false,na:true,note:!KEY.get('an')?'Claude kaliti yoʻq — fundamental hisobga olinmadi, bal texnik shartlardan hisoblandi.':F&&F.sym===A.sym?'Fundamental tahlil eskirgan — «Yangilash» ni bosing. Hozircha bal texnik shartlardan.':'Fundamental tahlil qilinmagan — bal texnik shartlardan hisoblandi.'};
}
/* Strategiyalar laboratoriyasi (server): shu setap yoʻnalishida hozir signal berayotgan, tarixda ISBOTLANGAN strategiyalar.
   Robot bilan bir xil: har bogʻliq guruhdan bittasi, ±5, jami ±10 gacha. Istiqbolli (isbotlanmagan) — faqat koʻrsatiladi, ball bermaydi. */
const SBX=new Map();
function sbOf(k,mode,dir){
 if(!SRV||!k||(dir!=='buy'&&dir!=='sell'))return null;const key=k+'|'+mode+'|'+dir,c=SBX.get(key);
 if(c&&(c.p||Date.now()-c.at<12e4))return c.v;
 SBX.set(key,{at:c?c.at:0,v:c?c.v:null,p:1});
 auCall('strat_bonus',{sym:k,mode,dir}).then(r=>{SBX.set(key,{at:Date.now(),v:r&&r.ok?r.sb:null});if(S.tab==='asosiy'){renderSig();renderLive()}else if(S.tab==='skalping')renderScalp()}).catch(()=>SBX.set(key,{at:Date.now(),v:c?c.v:null}));
 return c?c.v:null;
}
const sbApply=(sc,sb,gate)=>sc==null||!sb?sc:Math.max(0,Math.min(gate?50:100,sc+sb.b));
const SNM=(sb,id)=>sb&&sb.names&&sb.names[id]||id;
const stHTML=sb=>!sb||!((sb.a||[]).length||(sb.o||[]).length||(sb.m||[]).length)?'':`<li class="cks">Strategiyalar laboratoriyasi · tarixda isbotlanganlari ±5 (jami ±10)</li>`
 +(sb.a||[]).map(id=>`<li class="ok"><span class="mk" aria-label="bajarilgan">✓</span><span><b translate="no">${esc(SNM(sb,id))}</b><br><span class="mute">Isbotlangan · shu yoʻnalishda signal berdi</span></span><span class="wt">+5</span></li>`).join('')
 +(sb.o||[]).map(id=>`<li class="no"><span class="mk" aria-label="yoʻq">✗</span><span><b translate="no">${esc(SNM(sb,id))}</b><br><span class="mute">Isbotlangan · qarama-qarshi signal</span></span><span class="wt">−5</span></li>`).join('')
 +(sb.m||[]).map(id=>`<li class="na inf"><span class="mk" aria-label="hisobga olinmadi">·</span><span><b translate="no">${esc(SNM(sb,id))}</b><br><span class="mute">Istiqbolli · hali isbotlanmagan, ball bermaydi</span></span><span class="wt"></span></li>`).join('');
function score(c0=calc(),A=S.A){
 if(!A||A.dir==='none'||A.sym!==sym())return null;
 if(isLv(A)){const r=TREND.lvScore({L:A.L,s:A.dir==='buy'?1:-1,age:A.age||0,fresh:true,brk:true,cost:A.cost},{kz:sess(),fmt:v=>f(v)});r.gate=nextEv(60);return r}   /* v59: KUCHLI signal — $100 daraja */
 if(A.eng==='trend')return TREND.score(A,{kz:sess(),gate:nextEv(60)});   /* v51: oltin Day — oʻz shartlari (D1/H4/H1, M5 tasdiq, spred) */
 if(!A.x&&BARS.M15&&BARS.H1&&BARS.M15.s===tdSym()&&BARS.H1.s===tdSym()&&BARS.M15.bars&&BARS.H1.bars)A=Object.assign({},A,{x:SMC.xOf(BARS.M15.bars,BARS.H1.bars)});   /* AI/qoʻlda kiritilgan setap uchun ham ishonch omillari */
 const R=LAB.scoreCore(A,{E:c0.E!=null?c0.E:undefined,rr1:c0.ok&&c0.dir===A.dir&&c0.rr1!=null?c0.rr1:undefined,kz:sess(),fund:fundOf(A),gate:nextEv(60)});
 if(R)R.old=!A.sample&&A.src!=='auto'&&Date.now()-A.t>4*36e5;
 if(R&&!A.sample){const sb=sbOf(A.sym,'d',A.dir);if(sb){R.sc0=R.sc;R.sc=sbApply(R.sc,sb,R.gate);R.st=sb}}
 return R;
}
const ckRow=(R,k,l,w,info)=>{const x=R&&R.c[k],s=x&&!x.na?(x.ok?'ok':'no'):'na';return `<li class="${s}${info?' inf':''}"><span class="mk" aria-label="${s==='ok'?'bajarilgan':s==='no'?'yoʻq':'hisobga olinmadi'}">${s==='ok'?'✓':s==='no'?'✗':'·'}</span><span><b>${esc(l)}</b>${x&&x.note&&x.note!==l?`<br><span class="mute">${esc(x.note)}</span>`:''}</span><span class="wt">${info||w===''?'':x&&x.na?'—':(x&&x.ok?'+':'')+w}</span></li>`};
/* intraday: avval ball beradigan (maʼlumotda isbotlangan) omillar, keyin ICT/SMC tuzilishi — faqat maʼlumot uchun */
const ckHTML=(R,WL,nw)=>(WL?WL.filter(x=>x[2]>0).map(([k,l,w])=>ckRow(R,k,l,nw?'':w)).join('')+(WL.some(x=>!x[2])?`<li class="cks">${nw?'Qoʻshimcha · maʼlumot uchun':'Qoʻshimcha belgilar · maʼlumot uchun, ball bermaydi'}</li>`+WL.filter(x=>!x[2]).map(([k,l])=>ckRow(R,k,l,0,true)).join(''):''):`<li class="cks">Ishonch omillari · asosiy 30 ball + quyidagilar</li>`+WI.map(([k,l,w])=>ckRow(R,k,l,w)).join('')+`<li class="cks">Setap tuzilishi (ICT/SMC) · maʼlumot uchun, ball bermaydi</li>`+W.map(([k,l])=>ckRow(R,k,l,0,true)).join(''))+stHTML(R&&R.st);
/* ---------- Aniqlik: ball yonida alohida belgi — shu turdagi setaplar tarixda TP1 ga qanchalik yetgan (lab.js accMk) ---------- */
const ACG={A:'tarixda tasdiqlangan',B:'umidli',C:'noaniq',D:'zaif'};
const ACC_CLS={gold:'oltin'};
const liveRecs=()=>{try{return SRV?(SGL.recs||[]):RS.recs}catch(e){return[]}};
let ACM={f:null,t:0,n:-1};
const accFn=()=>{const L=liveRecs(),now=Date.now();if(!ACM.f||now-ACM.t>5e3||ACM.n!==L.length)ACM={f:LAB.accMk(LAB.counted(L)),t:now,n:L.length};return ACM.f};   /* takror va mantiqsiz yozuvlar aniqlikka kirmaydi (v44) */
const accP=a=>Math.round(a.p*100);
const accTxt=a=>a?` · aniqlik ≈${accP(a)}%`:'';
const accChip=a=>a?`<span class="acp g${a.g}" title="Ehtimol: tarixda bunday signallarning shuncha qismi foydaga chiqqan">≈${accP(a)}%</span>`:'';
const pOf=x=>x<.01?'1% dan kam':Math.round(x*100)+'%';
/* guruh kaliti (lab.js accMk) → odam tushunadigan nom */
function accGName(k){
 if(k==='scalp')return'Eski skalping';
 if(k==='weak')return'Skalp · oltin · filtr rad etgan';
 const p=k.split(':'),c=ACC_CLS[p[1]]||p[1];if(p[1]==='gold'&&/^(lv)?[qbp]$/.test(p[2]))return`${p[2].length>1?'⭐ Kuchli signal':'Oddiy signal'} · ${PLT[p[2].slice(-1)][0]}`;
 return p[0]==='scalp'?`Skalp · ${c}`:p[2]==='trend'?'Oldingi qoida · 22–23-dekabr':`Day trade · ${c} · ${p[2]==='lim'?'zonaga limit':'bozor narxida'}`;
}
/* bir jumlalik hukm: shu turdagi setaplarda ustunlik bormi */
const accVerdict=a=>a.grp==='weak'?'Sifat filtri rad etgan: tarixda bunday setaplar zarar bergan.':!a.n?'Bu instrument uchun tarixiy sinov yoʻq — ustunlik isbotlanmagan.':a.n<30?'Savdo juda kam — xulosa qilib boʻlmaydi.':a.g==='D'?'Tarixda bunday setaplar zarar bergan — oʻtkazib yuborish tavsiya etiladi.':a.g==='C'?'Tarixda foyda deyarli yoʻq — ustunlik isbotlanmagan.':a.g==='B'?'Tarixda kichik foyda bor, lekin hali isbotlanmagan.':'Tarixda tasodifdan ishonchli ustun.';
/* v56: oltin signali rejalari — foyda qulflanish (q, b) yoki foyda bilan yopilish (p) ehtimoli va pipsdagi oʻrtacha natija */
function accPl(a){
 const pc=v=>Math.round(v*100),kk=a.k.split(':')[2],lv=kk.length>1,pl=kk.slice(-1),T=(lv?LAB.PLSL:LAB.PLST)[pl],be=a.be!=null?pc(a.be):null,L=[];
 L.push(pl==='p'?'Aniqlik — shu signal foyda bilan yopilish ehtimoli.':`Aniqlik — narx SL ga tegmasdan +${plAt(pl)} pips ga yetish ehtimoli. Shundan keyin savdo kamida +${plLk(pl)} pips foyda bilan yopiladi.`);
 L.push(`Tarixda ${T.n} savdo: oʻrtacha yutuq +${T.w} pips, oʻrtacha zarar −${T.l} pips, har savdoga oʻrtacha +${T.avg} pips (spreddan keyin).`);
 if(lv)L.push('Kirish daraja kesilgandan keyingi 30 soniya ichida deb hisoblangan. 1 daqiqa va undan kech kirilsa, oʻrtacha ≈8 pips qoladi — tez kiring.');
 L.push(pl==='p'?'Bu rejada koʻp savdo zarar bilan yopiladi, lekin yutuqlari ancha katta.':lv?'Qulf yaqin, SL uzoq: shuning uchun tasodifiy kirishda ham koʻp savdo qulfga yetadi. Farqi — oʻrtacha natijada: tasodifiy narxda u zarar, kuchli darajada foyda.':'Qulf yaqin, SL uzoq: shuning uchun tasodifiy kirishda ham koʻp savdo qulfga yetadi. Signalning ustunligi kichik.');
 if(lv)L.push('Shu qoida 2010–2023-yillarda ham ishlagan: 459 savdo, 14 yilning har birida oʻrtacha natija foydali.');
 if(a.ln>0)L.push(`Jonli natijalar ham qoʻshilgan: robot ${a.ln} ta savdo yopdi.`);
 L.push('Qoida shu tarixda tanlangan, shuning uchun kelajakda natija boshqacha boʻlishi mumkin. Kafolat emas, moliyaviy maslahat emas.');
 const sub=[`Tasodifiy kirishda ≈${pc(a.rand)}%`];if(be!=null)sub.push(`zararsiz boʻlish uchun ≈${be}%`);sub.push(`har savdoga oʻrtacha +${T.avg} pips`);
 return `<div class="acr"><span class="acl">${pl==='p'?'Foyda bilan yopilish ehtimoli':'Foyda qulflanish ehtimoli'}</span><b class="acv">≈${accP(a)}%</b></div><p class="acs mute">${sub.join(' · ')}</p><details class="acd"><summary>Nega aynan shu foiz?</summary><ul class="acu">${L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`;
}
function accBlock(a){
 if(!a)return'';
 if(/^swing:gold:(lv)?[qbp]$/.test(a.k||''))return accPl(a);
 const pc=v=>Math.round(v*100),ed=pc(a.edge),rest=1-a.ph-a.ps,L=[],lim=/:lim$/.test(a.grp),sw=a.grp.startsWith('swing');
 if(a.grp==='weak')L.push('Sifat filtridan oʻtmagan setap: bunday setaplar tarixda tasodifiy kirishdan ham yomon chiqqan. Oʻtkazib yuborish tavsiya etiladi.');
 L.push('Ball — strategiyalar chek-roʻyxati, foiz emas. Aniqlik — shu setap TP1 ga stopdan oldin yetish ehtimoli, tarixiy natijadan hisoblangan.');
 L.push('Guruh: '+accGName(a.grp));
 L.push(`Bu setapning TP1 si stopdan ${a.a.toFixed(1)}R uzoqda: narx tasodifiy yursa ham ≈${pc(a.rand)}% yetardi.`);
 if(a.n)L.push(`Tarixda bunday setaplar tasodifiy kirishdan ${Math.abs(ed)} punkt ${ed>=0?'ustun':'past'} chiqqan (${a.n} savdo, spreddan keyin). Qoidalar shu maʼlumotda tanlangani uchun ustunlikning faqat ${pc(a.w)}% qismi hisobga olindi.`);
 else L.push('Bu instrument uchun tarixiy sinov yoʻq: foiz faqat tasodifiy bazadan hisoblangan. Robotning jonli savdolari yigʻilgani sari aniqlashadi.');
 if(sw&&lim)L.push('Zonaga limit bilan kirishlar tarixda bozor narxidagi kirishdan yomonroq chiqqan.');
 if(a.n){
  L.push(`Tarixda: TP1 ga ${pc(a.ph)}% yetgan, stopga ${pc(a.ps)}% tekkan${rest>=.03?`, ${pc(rest)}% breakeven yoki vaqt tugashi bilan yopilgan`:''}. Oʻrtacha natija ${rfm(a.avg)} har savdoga.`);
  if(a.be!=null)L.push(`Zararsizlik chegarasi: oʻrtacha gʻalaba +${a.W.toFixed(2)}R, oʻrtacha zarar −${a.L.toFixed(2)}R, shuning uchun TP1 ga kamida ${pc(a.be)}% yetish kerak. Tarixda ${pc(a.ph)}% yetgan — ${Math.abs(a.ph-a.be)<.02?'chegaraga deyarli teng':a.ph>a.be?'chegaradan yuqori':'chegaradan past'}.`);
  if(a.lo!=null)L.push(`Taxminiy oraliq ${pc(a.lo)}–${pc(a.hi)}%.`);
  L.push(a.avg<=0?'Hozircha afzallik yoʻq: oʻrtacha natija nol yoki manfiy.':a.grp==='swing:gold:trend'?'Natija tasodifdan farq qiladi, lekin qoida shu tarixda tanlangan va foyda notekis: 2024-yil +0.07R, 2025-yil +0.13R, 2026-yil +0.05R, oxirgi yarim yil +0.03R. Shuning uchun «isbotlangan» emas, «umidli».':a.pv<.005&&a.n>=150?`Natija tasodif boʻlishi ehtimoli ${pOf(a.pv)} — statistik jihatdan ishonchli. Bu kelajakni kafolatlamaydi.`:`Natija tasodif boʻlishi ehtimoli ${pOf(a.pv)} — hali ishonchli emas (ishonch uchun 150+ savdo va 0.5% dan past kerak).`);
  if(a.g==='A'||a.g==='B')L.push('Namuna cheklangan (savdolar va davrlar kam): bozor rejimi oʻzgarsa natija boshqacha boʻlishi mumkin.');
 }
 if(a.ln>0)L.push(`Jonli natijalar ham qoʻshilgan: robot ${a.ln} ta savdo yopdi.`);
 L.push('Daraja: tarixda tasdiqlangan — oʻtmishdagi 150+ savdoda tasodifdan ishonchli ustun, jonli savdoda hali tekshirilmoqda; umidli — foyda bor, lekin hali isbotlanmagan; noaniq — foyda deyarli yoʻq yoki savdo kam; zaif — tarixda zarar bergan.');
 L.push('Bu kafolat emas: kelajakda natija boshqacha boʻlishi mumkin. Moliyaviy maslahat emas.');
 const sub=[`Tasodifiy kirishda ≈${pc(a.rand)}%`];if(a.be!=null)sub.push(`zararsiz boʻlish uchun ≈${pc(a.be)}%`);sub.push(a.n?`tarixda ${rfm(a.avg)} savdoga`:'tarixiy sinov yoʻq');if(a.n)sub.push(`${a.n} savdo`);
 return `<div class="acr"><span class="acl">Aniqlik</span><b class="acv">≈${accP(a)}%</b><span class="acg g${a.g}"><b translate="no">${a.g}</b><span>${ACG[a.g]}</span></span></div>`
  +`<p class="acs mute">${sub.join(' · ')}</p>`
  +`<p class="acs acw g${a.g}">${accVerdict(a)}</p>`
  +`<details class="acd"><summary>Nega aynan shu foiz?</summary><ul class="acu">${L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`;
}
/* v56: «hammasini +N pips da yopish» va qulf rejalari — bir xil signallar, OANDA narxlari 2024-mart … 2026-dekabr, 2.5 pips xarajat (research/quick): [nom, foydada %, har savdoga oʻrtacha pips] */
const TPX=[['+10 pips da yopish',85,-2.8],['+20 pips da yopish',77,-2.3],['+30 pips da yopish',71,-1.8],['+50 pips da yopish',62,-.4],['+100 pips da yopish',50,2.8]];
const plRow=(n,g,v,on)=>`<tr${on?' class="on"':''}><th scope="row">${n}</th><td>${Math.round(g)}%</td><td class="${v>0?'buy':'sell'}">${v>0?'+':'−'}${Math.abs(v).toFixed(1)} pips</td></tr>`;
const plRows=()=>Object.keys(LAB.PLST).map(k=>plRow(PLT[k][0],LAB.PLST[k].g,LAB.PLST[k].avg,k===planNow())).join('');
/* v59: «Signal qanday ishlaydi» — kuchli va oddiy signal yonma-yon */
const plHow=()=>Object.keys(LAB.PLSL).map(k=>{const c=T=>`<td>${Math.round(T[k].g)}% · <b class="buy">+${T[k].avg.toFixed(1)}</b></td>`;return`<tr${k===planNow()?' class="on"':''}><th scope="row">${PLT[k][0]}</th>${c(LAB.PLSL)}${c(LAB.PLST)}</tr>`}).join('');
/* v59: 76% qoidasi tekshiruvi (OANDA, 2024-yanvar … 2026-dekabr, 2.5 pips xarajat): [nom, foydada %, oʻrtacha pips] */
const D76=[['Tasodifiy narx chizigʻi',76,-2.2],['Har qanday $50 daraja, 1 daqiqa kech',75,.8],['$100 daraja, 24 soat tegilmagan',78,20.2]],D76T=[['0–5 soniya kech (yoki order)',77,18.9],['10–20 soniya kech',78,22.6],['25–35 soniya kech',77,17.6],['45–60 soniya kech',75,7.6],['2–3 daqiqa kech',73,7.5]];   // yaqin kechikishlar oʻrtachasi: bitta soniyaga qarab xulosa qilinmasin
function renderTp(){
 const E=document.querySelectorAll('.tpbox');if(!E.length)return;
 const h=`<p>Har safar +10 pips olib yopsangiz, 100 ta savdodan 85 tasi yutadi. Lekin qolgan 15 tasi oʻrtacha 73 pips yoʻqotadi: 850 − 1095 = −245 pips. Yutuq koʻp, hisob esa kamayadi.</p>`
  +`<table class="st tpt"><caption>Bir xil signallar, har xil chiqish (spreddan keyin)</caption><thead><tr><th scope="col">Chiqish</th><th scope="col">Foydada</th><th scope="col">Oʻrtacha</th></tr></thead><tbody>${TPX.map(r=>plRow(...r)).join('')}${plRows()}</tbody></table>`
  +'<p>Shuning uchun robot boshqacha qiladi: narx +30 pips ga yetsa, SL +10 pips ga suriladi. 10 pips qulflanadi, qolgani oʻsishda davom etadi.</p>'
  +'<p class="mute">Tarix: OANDA narxlari, 2024-mart — 2026-dekabr, 1 200–2 300 ta savdo. Kelajakda natija boshqacha boʻlishi mumkin. Moliyaviy maslahat emas.</p>';
 E.forEach(e=>{e.innerHTML=h});
}
function render76(){
 const el=$('d76');if(!el)return;
 el.innerHTML='<p>Birinchi sinovda har $50 darajani kesish 76% yutgan edi. Tekshiruv koʻrsatdi: bu foiz kirishdan emas, chiqishdan — nishon yaqin, SL uzoq. Tasodifiy narx chizigʻida ham 76% chiqadi, lekin har savdo oʻrtacha zarar beradi.</p>'
  +`<table class="st tpt"><caption>Qayerda kirilsa</caption><thead><tr><th scope="col">Kirish</th><th scope="col">Foydada</th><th scope="col">Oʻrtacha</th></tr></thead><tbody>${D76.map((r,i)=>plRow(...r,i===2)).join('')}</tbody></table>`
  +'<p>Haqiqiy ustunlik faqat $100 darajalarda va faqat 24 soatdan beri tegilmagan boʻlsa topildi. U yerda stop orderlar toʻplanadi: narx kesib oʻtganda ular birdan ishlaydi va narxni shu tomonga suradi. ⭐ Kuchli signal shu qoida.</p>'
  +`<table class="st tpt"><caption>Kuchli signal: qancha kech kirilsa</caption><thead><tr><th scope="col">Kirish</th><th scope="col">Foydada</th><th scope="col">Oʻrtacha</th></tr></thead><tbody>${D76T.map(r=>plRow(...r)).join('')}</tbody></table>`
  +'<p class="mute">Kuchli signal: OANDA 5 soniyalik narxlari, 2024–2026, 248 savdo, tez foyda rejasi, haqiqiy spred ayirilgan (kesilganda oʻrtacha ≈7 pips). 33 oydan 19 tasi foydali; eng yomon oy −284 pips (2026-yil fevral). Foydaning deyarli hammasi 2025-yil iyulidan beri: undan oldin natija nolga yaqin edi. 2010–2023-yillarda (459 savdo) shu qoida har yili oʻrtacha foydali boʻlgan. Oʻtmish kelajakni kafolatlamaydi. Moliyaviy maslahat emas.</p>';
}
function renderAc(){
 const el=$('actab');if(!el)return;
 const pl=accFn().pool().filter(g=>/^swing:gold:(lv)?[qbp]$/.test(g.k)||g.k==='scalp'),ord=k=>k==='scalp'?9:['lvq','lvb','lvp','q','b','p'].indexOf(k.split(':')[2]);   // eski qoidalar koʻrsatilmaydi
 pl.sort((x,y)=>ord(x.k)-ord(y.k));
 el.innerHTML=`<div class="acx">${pl.map(g=>`<div class="acxr"><div class="acxh"><b>${esc(accGName(g.k))}</b><span class="acg g${g.g}"><b translate="no">${g.g}</b><span>${ACG[g.g]}</span></span></div><dl class="acxd"><div><dt>Savdo</dt><dd>${g.n}</dd></div><div><dt>Yutuq</dt><dd>${pct(g.ph)}</dd></div><div><dt>Zararsiz</dt><dd>${g.be!=null?pct(g.be):'—'}</dd></div><div><dt>Oʻrtacha</dt><dd class="${g.avg>.004?'buy':g.avg<-.004?'sell':''}">${rfm(g.avg)}</dd></div></dl>${g.ln?`<small>jonli: ${g.ln} ta</small>`:''}</div>`).join('')}</div><p class="mute">Manba: robotning oʻz kodi bilan oʻtgan shamlarda yurgizilgan sinov, spreddan keyin. «Yutuq» — foyda qulflangan (sabrli rejada — foyda bilan yopilgan) savdolar ulushi, «Zararsiz» — oʻrtacha natija nolga teng boʻlishi uchun kerak boʻlgan ulush, «Oʻrtacha» — savdoga sof natija (R — bitta SL).</p>`;
}
const ringP=(id,p)=>{const v=p==null?null:Math.round(p*100),t=$('sc'+id);t.textContent=v==null?'–':v+'%';t.setAttribute('font-size','25');$('arc'+id).setAttribute('stroke-dasharray',`${((v||0)*2.639).toFixed(1)} 264`);$('arc'+id).setAttribute('stroke',v==null?'var(--line)':'var(--cob)');t.closest('svg').style.display=v==null?'none':''};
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
 /* aniqlik: faqat robot darajalari bilan (qoʻlda oʻzgartirilmagan, namuna emas) — robot yozuvi bilan bir xil kirish usuli */
 let acD=null;if(A&&A.dir!=='none'&&A.sym===sym()&&!A.sample&&!S.manual&&R&&(A.state==null||['mkt','wait','in'].includes(A.state))){const B=BARS.M15,px=B&&B.bars&&B.bars.length?B.bars[B.bars.length-1].c:null,en=LAB.entry(A.state==='mkt'?Object.assign({},A,{state:'wait'}):A,(R.sc0!=null?R.sc0:R.sc),px);acD=accFn()({e:en.e,sl:en.sl,t1:en.t1,mode:'swing',sym:A.sym,mkt:!!en.market})}
 $('ac0').innerHTML=accBlock(acD);$('ac0').hidden=!acD;
 const g=[];
 if(R&&R.gate){const m=R.gate.m;g.push(`${R.gate.cur} ${R.gate.title} — ${m>=0?m+' daqiqadan keyin':(-m)+' daqiqa oldin chiqdi'}. Yangilik atrofida kirmang: bal 50 bilan cheklandi.`)}
 if(R&&R.old)g.push('Tahlil 4 soatdan eski. Qayta tahlil qiling.');
 if(A&&A.sym!==sym())g.push(`Oxirgi tahlil ${A.sym} uchun. ${sym()} uchun yangi tahlil qiling.`);
 $('gate').hidden=!g.length;$('gate').innerHTML=msgHTML(g);
 $('ld').textContent=c0.ok?D(c0.dir):'Kirish va SL ni kiriting';$('ld').className=c0.ok?c0.dir:'';$('ld').parentElement.classList.toggle('empty',!c0.ok);
 $('lot').textContent=c0.ok?c0.lot.toFixed(2):'–';
 const kv=[['Risk',c0.ok?`${money(c0.real)} · ${(c0.real/c0.bal*100).toFixed(2)}%`:'—'],
  ['Kirish narxi',c0.ok?f(c0.E):'—'],
  ['TP1 foyda',c0.ok&&c0.p1!=null?`${c0.p1>=0?'+':''}${money(c0.p1)} · 1:${c0.rr1.toFixed(2)}`:'—'],
  ['TP2 foyda',c0.ok&&c0.p2!=null?`${c0.p2>=0?'+':''}${money(c0.p2)} · 1:${c0.rr2.toFixed(2)}`:'—'],
  ['SL masofasi',c0.ok?f(c0.dist)+(I.pt?' punkt':` · ${(c0.dist/I.pip).toFixed(1)} pips`):'—'],
  [I.pt?'1 punkt, 1 lot':'1 pip, 1 lot',c0.ok?money(c0.vpl*(I.pt?1:I.pip)):'—'],...costKV(c0)];
 $('kv').innerHTML=kv.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');
 const m=[];
 if(!c0.ok)m.push(c0.msg);else{
  if(c0.min)m.push(`Hisoblangan lot ${c0.raw.toFixed(3)} — minimal 0.01 dan kichik. 0.01 bilan risk ${money(c0.real)} boʻladi.`);
  if(c0.real/c0.bal*100>2.0001)m.push('Risk balansning 2% idan yuqori.');
  if(c0.rr1!=null&&c0.rr1<=0)m.push('TP1 notoʻgʻri tomonda.');
  if(c0.lot>50)m.push('Lot juda katta — balans va SL ni tekshiring.');
  m.push(...costMsg(c0));
  if(A&&A.dir!=='none'&&A.sym===sym()&&!S.manual)m.push('Kirish — zona oʻrtasi (50%), limit order. Darajalarni oʻzgartirsangiz, lot qayta hisoblanadi.');
 }
 $('cm').innerHTML=msgHTML(m);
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
 const F=curF(),tb=$('ev').tBodies[0];
 if(!F){$('fb').textContent='—';$('fb').className='n';$('fp').textContent='';$('fd').innerHTML='';$('fs').textContent='Hali yangilanmagan. «Yangilash» ni bosing: Claude internetdan iqtisodiy taqvim va yangiliklarni qidiradi (Claude API kaliti kerak). Kalitsiz ham Asosiy tabida jonli taqvim va yangiliklar bor.';$('fr').textContent='';tb.innerHTML='';$('evn').textContent='';$('hl').innerHTML='';$('src').innerHTML='';return}
 $('fb').textContent=BIAS[F.bias];$('fb').className='n '+(F.bias==='bullish'?'buy':F.bias==='bearish'?'sell':'');
 $('fp').textContent=[F.sym,F.price!=null?'narx '+f(F.price,F.dp)+(F.pn?` (${F.pn})`:''):'',`kuchi ${F.str}/3`,'yangilangan '+dtU(F.t)].filter(Boolean).join(' · ');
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
 renderJA();renderDay();
 if(S.jdirty&&$('jt').contains(document.activeElement))return;S.jdirty=false;
 $('jt').tBodies[0].innerHTML=rows.map(r=>{const dp=Number.isInteger(r.dp)?r.dp:2;return `<tr><td>${esc(dt(r.t))}</td><td><b class="${r.dir==='buy'?'buy':'sell'}">${esc(r.sym)} ${D(r.dir)}</b> ${esc((+r.lot||0).toFixed(2))} lot${r.mode==='scalp'?' · skalp':''}${Number.isFinite(r.R)&&r.res!=='open'?` · ${r.R>=0?'+':''}${(+r.R).toFixed(2)}R`:''}</td><td>${r.sc==null?'—':esc(r.sc)}</td><td>${esc(f(r.e,dp))} · SL ${esc(f(r.sl,dp))} · TP ${esc(f(r.t1,dp))}</td><td><select data-id="${esc(r.id)}" aria-label="Natija">${RES.map(([v,l])=>`<option value="${v}"${r.res===v?' selected':''}>${l}</option>`).join('')}</select></td><td><button data-del="${esc(r.id)}">Oʻchirish</button></td></tr>`}).join('');
}

/* ---------- jonli panel ---------- */
const live3=()=>{const s=tdSym();return['M15','H1','H4'].every(k=>BARS[k]&&BARS[k].bars&&BARS[k].s===s)};
/* Saytdagi karta kuzatuvdagi yozuv bilan bir xil boʻlsin: darajalar yozilgan paytdagidek, yopilgan setap esa «yopildi».
   (Masalan narx TP1 ga zonaga qaytmasdan yetsa — setap «kirilmadi», karta endi «kuting» demaydi.) */
function recFor(src,s0,key){if(!key)return null;const ok=x=>x.src===src&&x.sym===s0&&x.key===key;if(!SRV)return RS.recs?RS.recs.find(ok)||null:null;return SGL.act.find(ok)||(SGL.pool||[]).find(ok)||SGL.list.find(ok)||null}
const recShut=A=>!!(A&&A.rec&&A.rec.st==='closed'),recTxt=x=>SRV?sgRes(x):resTxt(x),recMsg=x=>`Bu setap yopildi: ${recTxt(x)}. Yangi setapni kuting.`;
/* v50: Top-down (D1/H4/H1 EMA 20/50) va «sabablar» paneli — assets/topdown.js, tadqiqot: research/playbook. Faqat maʼlumot: ballga qoʻshilmaydi, robot qaroriga taʼsir qilmaydi.
   c — {lvl, ote, swp}: setapning oʻz tekshiruvlaridan (daraja: SNR/OB/FVG yoki zona; OTE; likvidlik olindi). */
function tdPanel(id,dir,c){
 const e=$(id);if(!e)return;
 if(!window.TOPD){e.hidden=true;e.innerHTML='';return}
 const s=tdSym(),g=k=>{const x=s?CACHE[s+'|'+k]:null;return x&&x.bars&&x.bars.length?x:null};
 const td=TOPD.build({D1:g('D1'),H4:g('H4'),H1:g('H1')},Math.floor(Date.now()/1e3)),ny=LAB.sessAt(new Date(),!!ins().c,sym());
 const h=TOPD.html(Object.assign({dir:dir||'none',td,nyMin:ny.closed?null:ny.t,gold:sym()==='XAUUSD'},dir&&dir!=='none'?c||{}:{}),window.PLAYBOOK);
 e.innerHTML=h;e.hidden=!h;
}
const tdOk=x=>!!(x&&x.ok);
/* v51: masofani pipsda (indeks va kriptoda — punktda) koʻrsatish */
const ppOf=(d,k)=>{const I=INS[k||sym()]||ins();if(d==null||!Number.isFinite(+d))return'';d=Math.abs(+d);return I.pt?`${f(d,I.dp)} punkt`:I.pip>0?`${d/I.pip>=10?Math.round(d/I.pip):(d/I.pip).toFixed(1)} pips`:''};
const holdTxt=m=>m>=60&&m%60===0?`${m/60} soat`:`${m} daqiqa`;
const leftTxt=ms=>{const m=Math.max(0,Math.round(ms/6e4));return m>=60?`${Math.floor(m/60)} soat ${m%60} daqiqa`:`${m} daqiqa`};
/* v51 — Day trade (oltin): signal va darajalar assets/trend.js dan (server roboti bilan bir xil kod): D1/H4/H1 bir tomonda + M5 tasdiq, SL 30–150 pips, eng koʻpi 4 soat.
   M15 tahlili (zonalar, likvidlik, diapazon) faqat grafik va reja uchun qoladi. */
const isTr=(k=sym())=>!!(window.TREND&&TREND.LIM[k]);
/* v56: chiqish rejasi — serverda egasi tanlaydi (gold_plan), serversiz nusxada shu qurilmada */
const planNow=()=>TREND.planOf(SRV?SGL.eng&&SGL.eng.plan:LS.get('gplan'));
const PLT={q:['Tez foyda','Narx +30 pips ga yetsa, SL kirishdan +10 pips ga suriladi'],b:['Muvozanatli','Narx +60 pips ga yetsa, SL kirishdan +10 pips ga suriladi'],p:['Sabrli','SL surilmaydi: nishon 4R yoki 4 soat']};
const plAt=pl=>(TREND.PLAN[pl]||{}).at||0,plLk=pl=>(TREND.PLAN[pl]||{}).lk||0;
/* v59: KUCHLI signal — yaxlit $100 daraja yorilishi (rec.kd 'lv'); qolgani — oddiy (zonaga qaytish) */
const isLv=x=>!!(x&&x.kd==='lv');
const trRec=k=>(SRV?SGL.act:RS.recs).filter(x=>x&&x.src==='intra'&&x.sym===k&&x.eng==='trend'&&x.pl&&x.st!=='closed'&&!x.dup&&(isLv(x)||normOn())).sort((a,b)=>isLv(b)-isLv(a)||(b.t||0)-(a.t||0))[0]||null;   /* ikkalasi ochiq boʻlsa — kuchlisi */
const normOn=()=>!SRV||$('tgns').checked;   /* oddiy signallar ham koʻrsatilsinmi — karta, xabar, Telegram (sukut: yoʻq, foydasi isbotlanmagan). Signallar sahifasida ular doim bor */
/* Darajalar holati: shu qurilmadagi M5 shamlar + jonli kuzatuv (server va shu sahifa, LVT) */
const LVT={},fL=v=>(+v).toLocaleString('en-US');
const m5Now=()=>{const c=CACHE[tdSym()+'|M5'];return c&&c.bars&&c.bars.length?c.bars:null};
function lvTouch(){const sv=SRV&&SGL.eng&&SGL.eng.last&&SGL.eng.last[sym()],q=sv&&sv.lvl,t=Object.assign({},LVT);if(q)for(const x of[...q.up,...q.dn])if(x.at>(t[x.L]||0))t[x.L]=x.at;return t}
function lvlPick(p){
 const M=m5Now();if(!M||!(p>0))return null;const now=SNOW()/1e3,R=TREND.rounds(M,p,now,{touch:lvTouch(),n:4}),u=R.up.find(q=>q.fresh)||null,d=R.dn.find(q=>q.fresh)||null;
 return{u,d,n:u&&d?(u.dist<=d.dist?u:d):u||d,wait:[R.up[0],R.dn[0]].filter(q=>q&&!q.fresh&&q.ready>now)};
}
function sgSoon(){if(LP.soon)return;LP.soon=1;setTimeout(()=>{LP.soon=0;sgLoad(true)},4e3)}
function trendA(b,s){
 const k=sym(),g=t=>{const c=CACHE[s+'|'+t];return c&&c.bars?LAB.fin(c.bars,TFS[t],c.at,SNOW()):null},se=sess();   /* v52: yarim sham yopilgan deb olinmaydi */
 const T=TREND.build({M5:g('M5'),M15:g('M15'),H1:g('H1'),H4:g('H4'),D1:g('D1')},{now:Math.floor(SNOW()/1e3),sym:k,fmt:v=>f(v),hm:t=>hm(t*1e3),spread:sprOf(),off:se.closed?(se.hol?'Bozor yopiq (bayram) — yangi signal bozor ochilganda.':'Bozor yopiq (dam olish) — yangi signal bozor ochilganda.'):LAB.dayOff(new Date(),k),pl:planNow()});
 const A=Object.assign({},b||{},T,{src:'auto',sym:k,t:Date.now(),dir:'none',el:null,eh:null,sl:null,t1:null,t2:null,t3:null,me:null,st:null,rec:null,mkw:null,summary:'',warnings:[],done:null,g:null,bdir:b?b.dir:'none',bck:b&&b.checks||{}}),rc=trRec(k);
 const put=(dir,e,sl,t1,t2,t3,st,lk,pl)=>{const R0=Math.abs(e-sl);Object.assign(A,{dir,me:e,el:e-.15*R0,eh:e+.15*R0,sl,t1,t2,t3,st,lk:lk==null?null:lk,pl:pl||null,R:R0,state:'mkt',mkw:'tr',kd:null,L:null})};
 if(rc){const sl0=rc.sl0!=null?rc.sl0:rc.sl;put(rc.dir,rc.e,sl0,rc.t1,rc.t2,rc.t3,+String(rc.key).split('|').pop(),rc.lk,rc.pl);A.rec=rc;if(isLv(rc)){A.kd='lv';A.L=rc.L;A.age=rc.age||0}A.model=rc.model||A.model;A.wait='';A.trigger='';A.inval=''}
 else if(!normOn()){if(T.state!=='off'&&T.state!=='nodata')Object.assign(A,{state:'wait',wait:'',zone:null})}   /* faqat kuchli darajalar */
 else if(T.state==='go'){
  /* Serverda signalni faqat robot yozadi (bitta savdo, 30 daqiqa tanaffus, spred): yozuv kelguncha «tekshirilmoqda», 45 soniyada kelmasa — robot bu tasdiqni olmagan, kutishda davom etiladi */
  const z=recFor('intra',k,T.dir+'|'+T.st),cool=!SRV&&RS.recs.some(r=>r.eng==='trend'&&r.pl&&r.sym===k&&r.key!=='intra|'+k+'|'+T.dir+'|'+T.st&&Date.now()-r.t<TREND.K.cool*6e4);
  if((z&&z.st==='closed')||(!SRV&&!cool)){put(T.dir,T.e,T.sl,T.t1,T.t2,T.t3,T.st,T.lk,T.pl);if(z&&z.st==='closed')A.rec=z}
  else if(SRV&&SNOW()/1e3-T.st<45){A.state='chk';A.wait='Tasdiq keldi — robot signalni yozmoqda (bir necha soniya).';sgSoon()}
  else{A.state='wait';A.wait='Bu tasdiqda yangi savdo ochilmadi: oxirgi signaldan 30 daqiqa oʻtmagan yoki spred keng.'}
 }
 return A;
}
/* karta qatorlari: narx, ostida pips; v56 rejasida — qulf narxi, SL suriladigan joy va nishon */
function lvRows(A,c1){
 const E=c1&&c1.ok?c1.E:A.me!=null?A.me:(A.el+A.eh)/2,R0=Math.abs(E-A.sl),t=(n,v)=>v==null?null:[n,f(v),`${ppOf(v-E)}${R0>0?' · 1:'+(Math.abs(v-E)/R0).toFixed(1):''}`],mx=['Eng koʻp ushlash',holdTxt(LAB.HOLD.swing[1]),''];
 if(A.pl){const lk=A.lk!=null,dn=!!(A.rec&&A.rec.fl&&A.rec.fl.tp1);
  return[['Stop-loss',f(A.sl),ppOf(R0)],lk?[dn?'Qulf narxi ✓':'Qulf narxi',f(A.t1),`+${plAt(A.pl)} pips`]:null,lk?[dn?'SL surildi':'Oʻshanda SL',f(A.lk),`+${plLk(A.pl)} pips`]:null,t('Nishon',A.t3!=null?A.t3:A.t1),mx].filter(Boolean)}
 return[['Stop-loss',f(A.sl),ppOf(R0)],t('TP1',A.t1),t('TP2',A.t2),t('TP3',A.t3),mx].filter(Boolean);
}
const trNow=A=>{const R0=Math.abs(A.me-A.sl);return R0>0&&A.price!=null?(A.price-A.me)*(A.dir==='buy'?1:-1)/R0:0};
const trEnd=r=>r&&r.opened?r.opened+(r.om>0?+r.om:LAB.HOLD.swing[1])*6e4:null;
/* ---------- v56: oltin zonasi va savdo holati — jonli narx bilan har 3 soniyada yangilanadi ---------- */
const LP={p:null,at:0,t0:0,busy:false,miss:0,ref:0};
const pxOf=A=>LP.p!=null&&Date.now()-LP.at<2e4?LP.p:A&&A.price!=null?A.price:null;
const sPip=d=>{const I=ins(),v=I.pip>0?d/I.pip:0;return(v>=0?'+':'−')+Math.round(Math.abs(v))+' pips'};
const zBar=(seg,x,lab,aria)=>`<div class="znbar" role="img" aria-label="${esc(aria)}">${seg.map(g=>`<i class="${g[2]}" style="left:${g[0].toFixed(1)}%;width:${(g[1]-g[0]).toFixed(1)}%"></i>`).join('')}<b style="left:${Math.max(1,Math.min(99,x)).toFixed(1)}%"></b></div>${lab.length?`<div class="znx" aria-hidden="true">${lab.map(l=>`<span style="left:${l[0]}%"${l[2]?` class="${l[2]}"`:''}>${l[1]}</span>`).join('')}</div>`:''}`;
/* zonagacha masofa (narx birligida): >0 — narx zonaga hali kelmagan */
const zAway=A=>{const z=A.zone,p=pxOf(A);return z&&p!=null?(p-(A.d>0?z.hi:z.lo))*A.d:null};
function zoneHTML(A){   /* kutish holati: zona, masofa va qolgan qadamlar */
 const z=A.zone,p=pxOf(A),up=A.d>0,sd=up?'buy':'sell',nm=up?'BUY':'SELL',aw=zAway(A),inZ=aw!=null&&aw<=0,lo=Math.min(p,z.lo),hi=Math.max(p,z.hi),pad=(hi-lo)*.08||1,x=v=>(v-lo+pad)/(hi-lo+2*pad)*100,a=x(z.lo),b=Math.max(x(z.hi),a+6);
 const st=[['ok','D1, H4 va H1 bir tomonda'],[inZ?'ok':'cur','Narx zonaga qaytadi'],[inZ?'cur':'',`M5 shami ${f(z.trg)} dan ${up?'yuqorida':'pastda'} yopiladi`],['','«Hozir kiring» xabari keladi']];
 return `<div class="znh"><span class="znt ${sd}">${nm} zonasi</span><b class="znv n" translate="no">${f(z.lo)}–${f(z.hi)}</b></div>`
  +`<p class="znd"><span>Narx <b translate="no">${f(p)}</b></span><span>${inZ?'<b>zonada</b>':`zonagacha <b>${Math.max(1,Math.round(aw/ins().pip))} pips</b>`}</span></p>`
  +zBar([[Math.max(0,a),Math.min(100,b),sd]],x(p),[],`${nm} zonasi va hozirgi narx`)+`<ol class="zns">${st.map(q=>`<li class="${q[0]}">${esc(q[1])}</li>`).join('')}</ol>`;
}
function tradeBar(A){   /* ochiq savdo: SL — kirish — qulf — nishon, hozirgi narx */
 const s=A.dir==='buy'?1:-1,p=pxOf(A),T=(A.t3!=null?A.t3:A.t1),R0=Math.abs(A.me-A.sl),d=(p-A.me)*s,L=A.lk!=null?(A.t1-A.me)*s:null,D0=(T-A.me)*s,x=d<=0?30*(1+d/R0):L!=null?(d<L?30+25*d/L:55+45*(d-L)/(D0-L)):30+70*d/D0;
 return zBar(L!=null?[[0,30,'r'],[30,55,'m'],[55,100,'g']]:[[0,30,'r'],[30,100,'g']],x,[[0,'SL','l'],[30,'Kirish'],...(L!=null?[[55,'Qulf']]:[]),[100,'Nishon','r']],'SL, kirish, qulf va nishon oraligʻida hozirgi narx');
}
/* Sarlavha (#gr2), izoh (#st2) va zona bloki (#zn2) */
/* kuchli USD yangiligi oynasi (60 daqiqa oldin — 30 daqiqa keyin): robot yangi signal bermaydi; until — oyna tugashi (ketma-ket yangiliklar bitta oyna) */
function newsWin(){const F=freeF()||curF();if(!F)return null;const now=Date.now(),L=F.events.filter(e=>e.imp==='high'&&e.t>=now-18e5).sort((a,b)=>a.t-b.t),e=L.find(x=>x.t<=now+36e5);if(!e)return null;let u=e.t+18e5;for(const x of L)if(x.t>e.t&&x.t-36e5<=u)u=x.t+18e5;return{t:e.t,cur:e.cur,title:e.title,until:u}}
/* balans kichik: eng kichik lot ham belgilangan riskdan ancha katta xavf beradi */
function minWarn(c){if(!c||!c.ok||!c.min||!(c.bal>0))return'';const pc=c.real/c.bal*100;return pc>=3&&pc>=2*num($('risk').value)?`Balans kichik: eng kichik lot (0.01) bilan ham bitta SL ≈${money(c.real)} — balansning ${pc>=10?Math.round(pc):pc.toFixed(1)}% i. Sent (USC) hisobda yoki demoda savdo qiling.`:''}
/* bozor qachon ochiladi (dam olish kunlari, bayramlar, 17:15–18:00 NY tanaffusi) */
const nextOpen=()=>{let s=(Math.floor(Date.now()/9e5)+1)*900;for(let i=0;i<700;i++,s+=900)if(!LAB.shut(s,'XAUUSD'))return s*1e3;return null};
/* v59: kuchli darajalar bloki — har tomonda eng yaqin yangi (24 soat tegilmagan) $100 daraja */
function lvlHTML(q,quiet){
 const row=(x,up)=>`<li class="${up?'buy':'sell'}${x?'':' off'}"><span>${up?'▲ BUY':'▼ SELL'}</span>${x?`<b class="n" translate="no">${f(x.L)}</b><small>yana ${ppOf(x.dist)}</small>`:'<small>yaqin atrofda yoʻq</small>'}</li>`;
 return `<div class="lzh"><span class="lzt">⭐ Kuchli darajalar</span><small>tarixda 100 tadan ≈${Math.round(LAB.PLSL[planNow()].g)} tasi foydada</small></div><ul class="lzl">${row(q.u,true)}${row(q.d,false)}</ul>`
  +(SRV&&!quiet?'<p class="lzp">Narx darajani kesib oʻtsa, «Hozir kiring» xabari darhol keladi.</p>':'')
  +q.wait.map(x=>`<p class="lzp mute">${fL(x.L)} yaqinda tegilgan: qayta tegilmasa, ${dtU(x.ready*1e3)} dan keyin kuchli boʻladi.</p>`).join('');
}
/* oxirgi yopilgan signal natijasi (24 soat ichida) — savdo tugagach ham kartada koʻrinib turadi */
const lastDone=()=>((SRV?SGL.pool||SGL.list:RS.recs)||[]).filter(x=>x&&x.src==='intra'&&x.sym===sym()&&x.pl&&x.st==='closed'&&x.R!=null&&!x.dup&&!x.bad&&(isLv(x)||normOn())&&Date.now()-(x.xt||0)<864e5).sort((a,b)=>b.xt-a.xt)[0]||null;
const lastHTML=()=>{const x=lastDone();return x?`<p class="lzr"><span>Oxirgi signal</span> <b class="${x.dir}">${isLv(x)?'⭐ ':''}${D(x.dir)}${isLv(x)?` <span translate="no">${fL(x.L)}</span>`:''}</b> <b class="n ${x.R>0?'buy':x.R<0?'sell':''}">${pipTxt(x)}</b> <span class="mute">${dtU(x.xt)}</span></p>`:''};
function goldHead(){
 const A=S.auto,g=$('gr2'),e2=$('st2'),z2=$('zn2');let h,t='',b='',c='';
 if(!A)h=sess().closed?'Bozor yopiq':BARS.M15?'Maʼlumot yetarli emas':'Maʼlumot kutilmoqda';
 else if(recShut(A)){h='Signal yopildi: '+recTxt(A.rec);t='Keyingi signalni kuting.'}
 else if(A.dir!=='none'){
  const s=A.dir==='buy'?1:-1,p=pxOf(A),dp=(p-A.me)*s,rec=A.rec,op=!!(rec&&rec.st==='open'),lk=op&&A.lk!=null&&rec.fl&&rec.fl.tp1,R0=Math.abs(A.me-A.sl),far=Math.abs(dp)>.3*R0||(op&&Date.now()-rec.opened>(isLv(A)?3:10)*6e4),nm=D(A.dir);c=A.dir;
  if(lk){h=`Foyda qulflangan: +${plLk(A.pl)} pips`;t=`SL ${f(rec.sl)} da. Nishon ${f(A.t3)} yoki ${hm(trEnd(rec))} gacha. Xohlasangiz, hoziroq yopib foydani oling.`}
  else if(!far){h=`${nm} — hozir kiring`;t=(isLv(A)?`${fL(A.L)} darajasi kesildi. `:'')+'Bozor narxida kiring, SL va nishonni darhol MT5 ga qoʻying.'}
  else{h='Savdo ochiq — yangi kirish uchun kech';t=(op?`Kirish ${hm(rec.opened)} da, eng kechi ${hm(trEnd(rec))} da yopiladi.`:'')+(A.lk!=null?` Narx ${f(A.t1)} ga yetsa, SL ni ${f(A.lk)} ga suring.`:'')}
  b=`<p class="sgkd${isLv(A)?' st':''}">${isLv(A)?'⭐ Kuchli signal':'Oddiy signal · foydasi isbotlanmagan'}</p><div class="znh"><span class="znt ${A.dir}">${nm}</span><b class="znv n ${dp>=0?'buy':'sell'}">${sPip(dp)}</b></div><p class="znd"><span>Kirish <b translate="no">${!far&&A.el!=null?f(A.el)+'–'+f(A.eh):f(A.me)}</b></span><span>hozir <b translate="no">${f(p)}</b></span></p>`+tradeBar(A);
 }else if(sess().closed||LAB.shut(Date.now()/1e3,'XAUUSD')){const no=nextOpen();h='Bozor yopiq';t=no?`Yangi signal bozor ochilganda: ${dtU(no)}.`:'Yangi signal bozor ochilganda.'}
 else{
  /* v59: birinchi — kuchli darajalar, pastida oddiy signal zonasi */
  const z=A.zone,ok=A.state==='wait'&&z&&z.ok&&!z.past,q=lvlPick(pxOf(A)),n=q&&q.n,nm=n?(n.s>0?'BUY':'SELL'):'',nw=newsWin(),bk=LP.brk&&Date.now()-LP.brk.at<45e3?LP.brk:null;
  if(q)b=lvlHTML(q,A.state==='off'||nw)+lastHTML();
  if(ok)b+=`<div class="lzn"><p class="sgkd">Oddiy signal · foydasi isbotlanmagan</p>${zoneHTML(A)}</div>`;else if(A.wait&&!['off','nodata'].includes(A.state))b+=`<div class="lzn"><p class="sgkd">Oddiy signal · foydasi isbotlanmagan</p><p class="lzp">${esc(A.wait)}</p></div>`;
  if(A.state==='off'){h='Hozir yangi savdo yoʻq';t=A.wait}
  else if(!q){h='Maʼlumot kutilmoqda';t=A.state==='nodata'?A.wait:''}
  else if(nw){h='Yangilik vaqti — hozir kirmang';t=`${nw.cur} yangiligi ${hm(nw.t)} da. Yangi signal ${hm(nw.until)} dan keyin.`}
  else if(bk){h=`${fL(bk.L)} darajasi kesildi — tekshirilmoqda`;t='Robot signalni yozmoqda (bir necha soniya).'}
  else if(!n){h='Hozir kuchli daraja yoʻq';t='Yaqin darajalarga oxirgi 24 soatda tegilgan. Kuting.'}
  else if(n.dist<=TREND.LVL.near*ins().pip){const w=TREND.levels(n.s,n.L,A.atr,sym(),sprOf(),planNow());h=`${nm} · ${fL(n.L)} yaqin — tayyor turing`;t=`Yana ${ppOf(n.dist)}. Oldindan order qoʻysa ham boʻladi: ${n.s>0?'Buy Stop':'Sell Stop'} ${f(n.L+n.s*.1)}${w?`, SL ${f(w.sl)}, TP ${f(w.t3)}`:''}.`}
  else{h='Kuchli darajani kuting';t=`Eng yaqini: ${nm} ${fL(n.L)} — yana ${ppOf(n.dist)}.`}
 }
 if(g.textContent!==h)g.textContent=h;g.className='gr'+(c?' '+c:'');if(e2.textContent!==t)e2.textContent=t;
 if(goldHead.h!==b){goldHead.h=b;z2.innerHTML=b}z2.hidden=!b;
}
/* v59: kuchli daraja yaqin (≤100 pips) — bitta darajaga 6 soatda bir marta */
function levelAlert(){
 const A=S.auto;if(!A||A.dir!=='none'||A.state==='off'||!$('tgzn').checked||sess().closed||newsWin())return;const q=lvlPick(pxOf(A)),n=q&&q.n;if(!n||n.dist>TREND.LVL.near*ins().pip)return;
 const k='lvn'+n.L,now=Date.now();if(now-(+LS.get(k)||0)<216e5)return;LS.set(k,now);
 alertMe(`⭐ ${n.s>0?'BUY':'SELL'} · ${fL(n.L)} darajasi yaqin: yana ${ppOf(n.dist)}. Narx kesib oʻtsa, signal darhol keladi.`);
}
/* jonli narx yaxlit darajaga yetdi: belgilab qoʻyiladi; daraja yangi boʻlsa — server yozuvi tez-tez soʻraladi */
function levelTick(p){
 const now=Date.now(),t0=LP.ppt,p0=LP.pp>0&&now-t0<12e4?LP.pp:null,x=p0==null?null:TREND.hit(p0,p,p);LP.pp=p;LP.ppt=now;if(!x)return;
 const M=m5Now(),s=SNOW()/1e3,q=M?TREND.levelOf(TREND.before(M,s-(now-t0)/1e3),x.L,x.s,p,s,lvTouch()):null;LVT[x.L]=s;
 if(q&&q.fresh&&SRV&&!newsWin()&&!LAB.dayOff(new Date(),sym())){LP.brk={L:x.L,s:x.s,at:now};for(const d of[1500,4500,9000])setTimeout(()=>{if(!isLv(trRec(sym())))sgLoad(true)},d)}
}
/* zona yaqinlashdi — oldindan bir marta xabar (bir tomonga soatiga koʻpi bilan bitta) */
function zoneAlert(){
 const A=S.auto;if(!normOn()||!A||A.state!=='wait'||A.dir!=='none'||!A.zone||!A.zone.ok||A.zone.past||!(A.R>0)||!$('tgzn').checked||sess().closed||newsWin())return;
 const aw=zAway(A);if(aw==null||aw>Math.max(15*ins().pip,A.R/3))return;
 const k='zn'+A.d,now=Date.now();if(now-(+LS.get(k)||0)<36e5)return;LS.set(k,now);
 const nm=A.d>0?'BUY':'SELL';alertMe(`${nm} zonasi yaqin: ${f(A.zone.lo)}–${f(A.zone.hi)}. Hali kirmang — signalni kuting.`);
}
/* Jonli narx: qulf (SL ni surish) xabari — sizning savdoingiz va robot savdosi uchun, M1 sham yopilishini kutmasdan */
function lockCheck(p){
 const now=Date.now();let ch=false,mine=false;
 for(const t of S.trades){if(t.st!=='open'||t.lk==null)continue;if(t.sym===sym())mine=true;
  if(LAB.lockStep(t,p,now)){ch=true;t.price=p;const m=`Foyda +${plAt(t.pl)} pips ✓ SL ni hozir ${f(t.sl,t.dp)} ga suring: +${plLk(t.pl)} pips qulflanadi. Yetarli boʻlsa, yopib foydani oling.`;t.next=`Foyda qulflangan: SL ${f(t.sl,t.dp)}. Nishon ${f(t.t3!=null?t.t3:t.t1,t.dp)}.`;(t.log=t.log||[]).unshift({t:now,m});alertMe(`${t.sym} ${D(t.dir)}: ${m}`)}}
 if(ch){tSave();renderTrades();marks()}
 const A=S.auto,r=A&&A.rec;if(!r||r.st!=='open'||A.lk==null)return;
 const s=A.dir==='buy'?1:-1,hit=(p-A.t1)*s>=0,key='lk'+A.dir+'|'+A.st;
 if(hit&&!S.fired[key]&&!(r.fl&&r.fl.tp1)){S.fired[key]=1;if(!mine)alertMe(`${A.sym} ${D(A.dir)}: foyda +${plAt(A.pl)} pips ✓ SL ni hozir ${f(A.lk)} ga suring: +${plLk(A.pl)} pips qulflanadi. Yetarli boʻlsa, yopib foydani oling.`,{src:'intra',sym:A.sym,key:A.dir+'|'+A.st})}
 const end=hit&&!(r.fl&&r.fl.tp1)||(p-(r.sl!=null?r.sl:A.sl))*s<=0||(A.t3!=null&&(p-A.t3)*s>=0);
 if((end&&now-LP.ref>8e3)||now-SGL.at>3e4){if(now-LP.ref>8e3){LP.ref=now;sgLoad(true)}}
}
async function goldTick(){
 if(LP.busy||!SRV||!AU.tok)return;const mine=S.trades.some(t=>t.st==='open'&&t.lk!=null),op=!!trRec(sym());
 if(document.hidden?!(mine||op):!(S.tab==='asosiy'||S.tab==='bugun'||mine||op))return;
 if(sess().closed||(LP.miss>=5&&Date.now()-LP.t0<3e4))return;
 LP.busy=true;LP.t0=Date.now();
 try{const r=await fetch('/api/tick?s='+encodeURIComponent(tdSym()),{cache:'no-store',credentials:'same-origin'}),j=r.ok?await r.json():null;
  if(!j||!j.ok||!isFinite(j.p)){LP.miss++;return}LP.miss=0;LP.p=+j.p;LP.at=Date.now();
  if(S.auto&&S.auto.sym===sym())S.auto.price=LP.p;levelTick(LP.p);lockCheck(LP.p);levelAlert();
  if(S.tab==='asosiy'){goldHead();zoneAlert()}
 }catch(e){LP.miss++}finally{LP.busy=false}
}
function renderLive(){
 const A=S.auto,c1=calcA(A),has=!!(A&&A.dir!=='none'),R=has?score(c1,A):null;
 const cl=recShut(A),op=!!(A&&A.rec&&A.rec.st==='open'),on=has&&!cl;
 goldHead();
 /* aniqlik: shu rejadagi signallarning tarixiy natijasi. Halqada ham shu ehtimol (bal emas: u doim 90 va aniqlikka oʻxshab koʻrinardi) */
 const acL=on?accFn()({e:A.me,sl:A.sl,t1:A.t1,mode:'swing',sym:A.sym,mkt:true,eng:'trend',pl:A.pl,kd:A.kd}):null;
 ringP('2',acL?acL.p:null);
 $('ac2').innerHTML=accBlock(acL);$('ac2').hidden=!acL;
 $('ld2').textContent=c1.ok&&on?D(c1.dir):'';$('ld2').className=c1.ok&&on?c1.dir:'';$('ld2').parentElement.hidden=!(c1.ok&&on);$('lot2').textContent=c1.ok&&on?c1.lot.toFixed(2):'–';
 costDL('cx2',c1.ok&&on?c1:null,A);
 const rows=on?[[op?'Kirish':'Kirish (darhol)',f(A.me)],...lvRows(A,c1)]:A&&A.dir==='none'&&A.R>0&&A.state!=='off'&&!sess().closed?[['SL (taxminan)',ppOf(A.R)],...(plAt(planNow())?[['Foyda qulflanadi',`+${plAt(planNow())} pips da`]]:[]),['Nishon',ppOf(Math.min(TREND.K.tp*A.R,(TREND.LIM[sym()]||TREND.LIM.XAUUSD).tpMax*ins().pip))],['Eng koʻp ushlash',holdTxt(TREND.K.om)]]:[];
 $('lv2').innerHTML=rows.map(([a,b,c])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd>${c?`<dd class="sub">${esc(c)}</dd>`:''}</div>`).join('');
 {const w0=on&&c1.ok?c1:A&&A.dir==='none'&&A.R>0&&A.price!=null?calcL(A.price,A.price-A.R):null,w=minWarn(w0),e=$('mw2');if(e.textContent!==w)e.textContent=w;e.hidden=!w}
 {const q=!R&&A&&A.state!=='nodata'?lvlPick(pxOf(A)):null,n=q&&q.n,pv=!R&&A&&A.td&&A.state!=='nodata'&&normOn()?TREND.preview(A,{kz:sess()}):null;
  $('ck2').innerHTML=R?ckHTML(R,isLv(A)?TREND.WL:TREND.W,1):(n?`<li class="cks">Kuchli signal: ${n.s>0?'BUY':'SELL'} · ${fL(n.L)}</li>`+ckHTML(TREND.lvScore({L:n.L,s:n.s,age:n.age,fresh:true,brk:false,cost:A.cost},{kz:sess(),fmt:v=>f(v)}),TREND.WL.filter(x=>x[2]>0),1):'')+(pv?'<li class="cks">Oddiy signal shartlari</li>'+ckHTML(pv,TREND.W,1):n?'':ckHTML(null,TREND.W,1))}
 {const dm=!!(on&&op&&Math.abs(trNow(A))>.3),cd=$('lv2').closest('.card');$('lv2').classList.toggle('dim',dm);if(cd)cd.classList.toggle('nosig',dm)}   /* savdo ochiq, narx kirishdan uzoqlashgan — yangi kirish signali emas */
 {const d0=!A?'none':on?A.dir:A.d>0?'buy':A.d<0?'sell':'none',k0=A&&A.bdir===d0&&A.bck||{};tdPanel('td2',d0,A&&A.bdir===d0?{lvl:tdOk(k0.snr)||tdOk(k0.ob)||tdOk(k0.fvg),ote:tdOk(k0.pd),swp:tdOk(k0.sweep)}:{})}
 const P=[];
 if(R&&R.gate)P.push(['Diqqat: ',`${R.gate.cur} ${R.gate.title} — ${R.gate.m>=0?R.gate.m+' daqiqadan keyin':(-R.gate.m)+' daqiqa oldin chiqdi'}. Yangilik paytida kirmang.`]);
 if(on){
  P.push(['Chiqish rejasi: ',!A.pl?'TP1 da 30% ini yoping va SL ni kirishga suring, TP2 da yana 40%, qolgani TP3 gacha.':A.lk!=null?`narx ${f(A.t1)} ga yetsa, SL ni ${f(A.lk)} ga suring. Keyin nishon ${f(A.t3)} yoki 4 soat.`:`SL ni surmang. Nishon ${f(A.t3)} yoki 4 soat.`]);
  const fl=op&&A.rec.fl||{},L=(A.pl?[['Qulf',A.lk!=null&&!fl.tp1?A.t1:null],['Nishon',A.t3]]:[['TP1',fl.tp1?null:A.t1],['TP2',fl.tp2?null:A.t2],['TP3',A.t3]]).filter(x=>x[1]!=null),h=op?(trEnd(A.rec)-Date.now())/36e5:TREND.K.om/60,q=window.prognozReach&&L.length?prognozReach(L.map(x=>x[1]),h):null;
  if(q)P.push(['Prognoz: ',`${op?'savdo yopilish vaqtigacha':`narx ${holdTxt(TREND.K.om)} ichida`} yetish ehtimoli — ${q.map((p,i)=>`${L[i][0]} ${p}%`).join(', ')} (SL hisobga olinmagan).`]);
  P.push(['Vaqt chegarasi: ',`savdo eng koʻpi bilan ${holdTxt(TREND.K.om)} ushlanadi — natija boʻlmasa bozor narxida yoping. Robot ham shunday qiladi.`]);
 }
 $('sum2').innerHTML=P.map(([a,b])=>`<p>${a?`<b>${esc(a)}</b>`:''}${esc(b)}</p>`).join('');
 $('use2').hidden=true;$('take2').disabled=!on;$('take2').hidden=!on;
 $('open2').hidden=!(S.A&&S.A.src==='data'&&S.A.sym===sym());
 $('ltog').textContent=S.liveOn?'Kuzatuvni toʻxtatish':'Kuzatuvni yoqish';$('lstat').textContent=S.liveOn?(SRV?'Server 24/7 kuzatadi · bu tugma faqat shu qurilmadagi yangilanish va xabar uchun':'M5 har 5 daqiqada tekshiriladi'):'Bu qurilmada kuzatuv oʻchiq';
 /* Grafik sahifasi: joriy signalning qisqa qatori (toʻliq karta — Oltin signali sahifasida) */
 const gs=$('gsu');if(gs){const z=A&&A.state==='wait'&&A.zone&&A.zone.ok?A.zone:null,lq=!on&&!cl&&A&&A.dir==='none'&&!['off','nodata'].includes(A.state)&&!sess().closed?lvlPick(pxOf(A)):null,ln=lq&&lq.n;
  gs.innerHTML=(on?`<span class="${A.dir}"><b>${A.dir==='buy'?'▲ BUY':'▼ SELL'}</b></span><span>Kirish ${esc(f(A.me))}</span><span>SL ${esc(f(A.sl))}</span>${A.lk!=null?`<span>Qulf ${esc(f(A.t1))}</span>`:''}<span>Nishon ${esc(f(A.t3!=null?A.t3:A.t1))}</span>`
   :ln?`<span class="${ln.s>0?'buy':'sell'}"><b>⭐ ${ln.s>0?'BUY':'SELL'} <span translate="no">${fL(ln.L)}</span></b></span><span>yana ${ppOf(ln.dist)}</span>`
   :z?`<span class="${A.d>0?'buy':'sell'}"><b>${A.d>0?'▲ BUY zonasi':'▼ SELL zonasi'}</b></span><span translate="no">${esc(f(z.lo))}–${esc(f(z.hi))}</span>`
   :`<span class="mute">${cl?'Signal yopildi. Keyingi signalni kuting.':A&&A.dir==='none'&&!sess().closed?'Hozir kuchli daraja yoʻq':sess().closed?'Bozor yopiq — yangi signal bozor ochilganda':'Maʼlumot kutilmoqda'}</span>`)+'<a href="#asosiy">Batafsil</a>';gs.hidden=false}
 if(S.tab==='asosiy'&&window.prognozMini)prognozMini();
 ui();renderHome();
}
function renderAll(){renderSig();renderFund();renderMon();renderJ();renderLive();renderScalp();renderTrades();renderSetup();renderHome();renderDay();renderPlan()}

/* ---------- ogohlantirishlar ---------- */
function beep(){if(!$('snd').checked)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.resume)ac.resume();const t=ac.currentTime;for(let i=0;i<3;i++){const o=ac.createOscillator(),g=ac.createGain(),s=t+i*.28;o.frequency.value=i===2?1175:880;g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.25,s+.02);g.gain.exponentialRampToValueAtTime(.0001,s+.2);o.connect(g);g.connect(ac.destination);o.start(s);o.stop(s+.22)}}catch{}}
function sysNotify(m,tag,quiet){try{if(!('Notification' in window)||Notification.permission!=='granted'||!LS.get('notify'))return;const o={body:window.I18N?I18N.t(m):m,icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:tag||('aitt-'+Date.now()),renotify:!quiet,silent:!!quiet,vibrate:quiet?undefined:[200,100,200]};if('serviceWorker' in navigator)navigator.serviceWorker.ready.then(r=>r.showNotification('AI treyding',o)).catch(()=>{});else new Notification('AI treyding',o)}catch{}}
/* Har xabarda vaqt va setap holati: faol / kirish bajarildi / oʻtib ketdi / yopildi. Holat oʻzi yangilanadi,
   telefon bildirishnomasi ham (xuddi shu tag bilan) yangi holatga almashadi. Oxirgi xabarlar qayta ochilganda ham saqlanadi. */
const ALOG=(()=>{try{const a=LS.get('alog');return Array.isArray(a)?a.slice(0,12):[]}catch{return[]}})();
function sigStatus(g){
 if(!g)return null;
 const rc=typeof recFor==='function'?recFor(g.src,g.sym,g.key):null;
 if(rc){if(rc.st==='pending')return{c:'live',t:'Faol — kirish kutilmoqda'};if(rc.st==='open')return{c:'open',t:'Kirish bajarildi — savdo ochiq'};
  return{c:rc.R==null?'gone':rc.R>.05?'win':rc.R<-.05?'loss':'gone',t:(rc.R==null?'Oʻtib ketdi — ':'Yopildi — ')+recTxt(rc)}}
 if(g.src==='intra'&&g.sym===sym()&&S.auto){const A=S.auto;if(A.dir==='none'||A.dir+'|'+A.st!==g.key)return{c:'gone',t:'Oʻtib ketdi — setap endi yoʻq'}}
 if(Date.now()-g.t>(g.src==='scalp'?36e5:12*36e5))return{c:'gone',t:'Eskirgan — natija kuzatilmadi'};
 return{c:'live',t:'Faol'};
}
const ago=t=>{const m=Math.round((Date.now()-t)/6e4);return m<1?'hozir':m<60?m+' daq oldin':Math.floor(m/60)+' soat oldin'};
function renderLog(){
 const ul=$('log');if(!ALOG.length){ul.innerHTML='<li class="mute">Hali xabar yoʻq. Robot setap topsa yoki ochiq savdoda oʻzgarish boʻlsa, shu yerda koʻrinadi.</li>';return}
 ul.innerHTML=ALOG.map((a,i)=>{const s=sigStatus(a.g);return `<li class="lg"><time>${hm(a.t)}</time><span>${esc(a.m)}${s?`<br><span class="lst ${s.c}">Holat: ${esc(s.t)}</span>`:''}</span></li>`}).join('');
}
function tstat(){
 const s=sigStatus(S.tsig),p=$('tts');p.hidden=!s;if(s){p.textContent='Holat: '+s.t;p.className='tts '+s.c}
 if(S.tat)$('ttm').textContent=`${hm(S.tat)} · ${ago(S.tat)}`;
 let ch=false;
 for(const a of ALOG){if(!a.g)continue;const s2=sigStatus(a.g);if(s2&&a.c!==s2.c){if(a.c&&(s2.c!=='live'))sysNotify(`${a.m.slice(0,80)} (${hm(a.t)}) — ${s2.t}`,'aitt-'+a.g.src+'|'+a.g.sym+'|'+a.g.key,true);a.c=s2.c;ch=true}}
 if(ch)try{_lsSet('alog',ALOG)}catch{}
 renderLog();
}
function alertMe(m,g){
 const now=Date.now();if(g)g=Object.assign({t:now},g);
 S.tat=now;S.tsig=g||null;$('tt').textContent=m;tstat();
 $('toast').hidden=false;clearTimeout(S.tt);S.tt=setTimeout(()=>{$('toast').hidden=true;S.tsig=null},g?45000:20000);
 ALOG.unshift({t:now,m,g:g||null,c:g?(sigStatus(g)||{}).c:null});while(ALOG.length>12)ALOG.pop();try{_lsSet('alog',ALOG)}catch{}renderLog();
 const s=sigStatus(g);beep();sysNotify(`${hm(now)} · ${m}${s?'\nHolat: '+s.t:''}`,g?'aitt-'+g.src+'|'+g.sym+'|'+g.key:null);try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch{}
}
function checkAlerts(){
 const A=S.A,R=score(),thr=+$('thr').value,sc=R?R.sc:null;
 if(A&&!A.sample&&A.src!=='auto'&&sc!=null&&sc>=thr&&!R.old&&(S.last==null||S.last<thr))alertMe(`${A.sym} ${D(A.dir)}: bal ${sc}/100 — chegaradan (${thr}) oshdi. Darajalarni tekshiring.`);
 S.last=sc;
 const s=sess();if(S.kzWas===false&&s.kz)alertMe(`${s.label} boshlandi.`);S.kzWas=s.kz;
 const e=nextEv(15);if(e&&e.m>=0){const k=e.t+e.title;if(!S.fired[k]){S.fired[k]=1;alertMe(`${e.m} daqiqadan keyin: ${e.cur} ${e.title} (yuqori taʼsir).`)}}
}
function checkLive(){
 if(!S.liveOn)return;const A=S.auto;
 if(!A||A.dir==='none'||recShut(A)){zoneAlert();return}
 const R=score(calcA(A),A),k='intra|'+A.sym+'|'+A.dir+'|'+A.st;   /* signal bir marta, kaliti boʻyicha; server xabari takrorlanmasin (SGL.rep) */
 if(!R||R.gate||S.fired['t'+k]||A.me==null||(!isLv(A)&&!normOn())||(A.rec&&Date.now()-(A.rec.opened||0)>=(isLv(A)?3:10)*6e4)||Math.abs(trNow(A))>.3)return;   /* narx kirishdan uzoqlashgan yoki yangilik paytida «hozir kiring» deyilmaydi */
 S.fired['t'+k]=1;if(SGL.rep.has(k)||(SGL.al&&A.rec&&+A.rec.id<=SGL.al))return;SGL.rep.add(k);
 alertMe(`${isLv(A)?`⭐ Kuchli signal: ${fL(A.L)} darajasi kesildi. `:''}${A.sym} ${D(A.dir)} — hozir kiring: ${f(A.me)}. SL ${f(A.sl)} (${ppOf(A.R)}).${A.lk!=null?` Narx ${f(A.t1)} ga yetsa, SL ni ${f(A.lk)} ga suring.`:''} Nishon ${f(A.t3!=null?A.t3:A.t1)}.`,{src:'intra',sym:A.sym,key:A.dir+'|'+A.st});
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
/* Sarlavhadagi izoh: serverdagi robot haqiqatan ishlayotgan boʻlsa (holat 2 daqiqada bir yangilanadi) — qachon kuzatishi + keyingi kill zone.
   Robot hamma sessiyada (Osiyo, London, New York, oraliq soatlar) ishlaydi; faqat bozor yopiq paytda dam oladi.
   Robot aylanishi 15 daqiqadan koʻp yangilanmasa — robot javob bermayapti, shuni koʻrsatamiz. */
function kznSet(s){
 let lead='',nx=s.closed||!s.next?'':`Keyingi: ${s.next.n} — ${hm(s.next.at)} · New York ${s.ny}`;
 const e=SRV&&SGL.eng;
 if(e&&e.ticks>0){const now=new Date(),fxc=LAB.sessAt(now,false,'XAUUSD').closed,hb=e.sc&&e.sc.at;
  lead=hb&&Date.now()-hb>9e5?`Robot javob bermayapti — oxirgi tekshiruv ${hm(hb)}`:fxc?'Oltin bozori yopiq':LAB.dayOff(now,'XAUUSD')?'Bozor yopilishiga oz qoldi — yangi signal yoʻq':'Robot oltinni 24/7 kuzatadi';
  if(fxc)nx=''}
 const r=$('kzr'),x=$('kzx');if(r.textContent!==lead)r.textContent=lead;if(x.textContent!==nx)x.textContent=nx;
}
function tick(){const d=new Date(),s=sess(d);ribbon(d);$('now').textContent=hm(d);$('kz').textContent=s.label;$('kz').className='kz'+(s.kz?' on':'');kznSet(s);renderSig();renderFund();renderMon();renderLive();checkAlerts();checkLive();runTrades();SC.kzPrev=s.kz;renderScalp();renderTrades();renderHome();renderDay();renderPlan()}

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
 if(!e)return'Xato.';if(e.name==='AbortError')return'Toʻxtatildi.';if(e.code==='nokey')return'AI uchun ⚙ Sozlamada Claude API kalitini kiriting.';if(e.code==='json')return'Javobni oʻqib boʻlmadi. Qayta urinib koʻring.';
 const s=e.status,m=String(e.message||'');
 if(s===401)return'Claude API kaliti notoʻgʻri.';if(s===403)return'Bu kalitga ruxsat yoʻq.';if(s===429)return'Claude limiti: biroz kuting.';if(s===400&&/credit|balance/i.test(m))return'Claude hisobida mablagʻ yetarli emas.';if(s===529||s>=500)return'Claude hozir band — keyinroq urinib koʻring.';
 if(e instanceof TypeError)return'Claude bilan aloqa yoʻq — internetni tekshiring.';return'Claude: '+str(m,160);
}

function ui(){$('go').disabled=S.busy;$('go').textContent=S.busy?'Tahlil qilinmoqda…':'Tahlil qilish';$('stop').hidden=!S.busy;$('stop2').hidden=!S.busy;$('ai2').disabled=S.busy||!live3();$('ai2').textContent=S.busy?'Claude tahlil qilmoqda…':'Claude tahlili'}
async function fund(sig){const s=sym(),r=await claude(pFund(),{web:true,signal:sig});const j=pj(r.text);if(!j||typeof j!=='object'||Array.isArray(j))throw{code:'json'};S.F=normF(j,r.sources,s);LS.set('F',S.F);renderFund()}
async function runAI(kind){
 if(S.busy)return;
 const say=m=>{(kind==='data'?$('ais'):$('st')).textContent=m};
 if(!KEY.get('an')){say('AI tahlil uchun ⚙ Sozlamada Claude API kalitini kiriting. Kalitsiz avto-tahlil «Grafik» tabida ishlaydi.');return}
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
 $('gsym').value=$('sym').value;$('ssym').value=$('sym').value;$('asym').value=$('sym').value;$('fsym').value=$('sym').value;
 if(user){$('cs').value=I.cs;if(S.A&&S.A.sym===sym())applyA();else{for(const i of['e','sl','t1','t2'])$(i).value='';S.manual=false}}
}
function vals(){const o={};for(const i of FIELDS){const e=$(i);if(e)o[i]=e.type==='checkbox'?e.checked:e.value}return o}
function setVals(o){if(!o)return;const oth=o.sym!=null&&!TD[o.sym];   /* v56: faqat oltin — eski tanlov (EURUSD va h.k.) va uning kontrakt hajmi tiklanmaydi */
 for(const i of FIELDS){if(!(i in o)||i==='sym'||i==='csym'||(oth&&i==='cs'))continue;const e=$(i);if(!e)continue;if(e.type==='checkbox')e.checked=!!o[i];else e.value=o[i]}}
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
  for(const l of d.l){const y=Y(l.p);if(y==null)continue;let xa=l.t1==null?0:X(l.t1),xb=l.t2==null?m.width:X(l.t2);if(xa==null)xa=0;if(xb==null)xb=m.width;if(xb-xa<2)continue;x.strokeStyle=l.c;x.lineWidth=l.w||1;x.setLineDash(l.dash||[]);x.beginPath();x.moveTo(xa,y);x.lineTo(xb,y);x.stroke();x.setLineDash([]);if(l.lab){const tw=x.measureText(l.lab).width,tx=l.la===2?Math.max(xa+4,xb-tw-8):l.la?xa+4:l.t2==null?Math.max(xa+4,xb-tw-8):Math.max(xa,(xa+xb)/2-tw/2);txt.push([l.lab,tx,y-8,l.c])}}
  const bg=col('--bg');for(const[t,a,b,c]of txt){const w=x.measureText(t).width+6;if(!free(a-3,b,w,15))continue;x.fillStyle=rgba(bg,.78);x.fillRect(a-3,b-7.5,w,15);x.fillStyle=c;x.fillText(t,a,b)}
 });
}
function tick2(t,type){const d=new Date(t*1000);return type===0?String(d.getFullYear()):type===1?tr(MON[d.getMonth()]):type===2?tr(`${d.getDate()}-${MON[d.getMonth()]}`):hm(d)}
function initChart(){
 if(ch)return true;
 if(!window.LightweightCharts){cmsg('Grafik kutubxonasi yuklanmadi','Sahifani yangilang.',false);return false}
 const C=cc();
 ch=LightweightCharts.createChart($('chart'),{autoSize:true,layout:{background:{type:'solid',color:C.bg},textColor:C.ink,fontFamily:'Inter, system-ui, sans-serif'},grid:{vertLines:{color:C.grid},horzLines:{color:C.grid}},rightPriceScale:{borderColor:C.line,minimumWidth:72},timeScale:{borderColor:C.line,timeVisible:true,secondsVisible:false,rightOffset:6,tickMarkFormatter:tick2},localization:{timeFormatter:t=>dt(t*1000),priceFormatter:p=>f(p)},crosshair:{mode:0}});
 cs=ch.addCandlestickSeries({upColor:C.buy,downColor:C.sell,borderVisible:false,wickUpColor:C.buy,wickDownColor:C.sell});
 if(cs.attachPrimitive)cs.attachPrimitive(prim);
 if(window.CD){CD.colors(C.buy,C.sell);CD.attach(cs,cdInfoG);CD.clock($('gclk'),()=>ch)}
 ch.subscribeCrosshairMove(p=>legend(p));
 return true;
}
function themeChart(){renderTV();themeS();drTheme();if(!ch)return;const C=cc();ch.applyOptions({layout:{background:{type:'solid',color:C.bg},textColor:C.ink},grid:{vertLines:{color:C.grid},horzLines:{color:C.grid}},rightPriceScale:{borderColor:C.line},timeScale:{borderColor:C.line}});cs.applyOptions({upColor:C.buy,downColor:C.sell,wickUpColor:C.buy,wickDownColor:C.sell});if(window.CD)CD.colors(C.buy,C.sell);marks();if(window.TX)TX.theme()}

function toSec(v){if(v==null)return null;if(typeof v==='number')return v>1e12?Math.floor(v/1000):v;const s=String(v).trim();const m=s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);if(!m)return null;return Date.UTC(+m[1],+m[2]-1,+m[3],+(m[4]||0),+(m[5]||0),+(m[6]||0))/1000}
function objBars(arr){const out=[];for(const v of arr){if(!v||typeof v!=='object')continue;const t=toSec(v.datetime),o=num(v.open),h=num(v.high),l=num(v.low),c=num(v.close);if([t,o,h,l,c].some(x=>x==null||!Number.isFinite(x)))continue;out.push({t,o,h:Math.max(h,o,c),l:Math.min(l,o,c),c})}out.sort((a,b)=>a.t-b.t);const r=[];for(const b of out){if(r.length&&r[r.length-1].t===b.t)r[r.length-1]=b;else r.push(b)}return r}
async function td(path,params){
 if(SRV){const u=new URL('/api/td/'+path,location.origin);for(const k in params)u.searchParams.set(k,params[k]);
  const r=await fetch(u.toString(),{cache:'no-store',credentials:'same-origin'});let j=null;try{j=await r.json()}catch{}
  if(r.status===401){auLost(AUE.auth);throw{code:'td',status:0,message:'Kirish kerak — qayta kiring'}}
  if(!r.ok||!j||j.status==='error'||(j.code&&+j.code>=400))throw{code:'td',status:(j&&+j.code)||r.status,message:(j&&j.message)||('HTTP '+r.status)};
  return j}
 const key=KEY.get('td');if(!key)throw{code:'nokey'};
 const u=new URL('https://api.twelvedata.com/'+path);for(const k in params)u.searchParams.set(k,params[k]);u.searchParams.set('apikey',key);
 const r=await fetch(u.toString(),{cache:'no-store'});
 let j=null;try{j=await r.json()}catch{}
 if(!r.ok||!j||j.status==='error'||(j.code&&+j.code>=400))throw{code:'td',status:(j&&+j.code)||r.status,message:(j&&j.message)||('HTTP '+r.status)};
 return j;
}
const dot=s=>/[.!?…]$/.test(s)?s:s+'.';
function tdErr(e,j){
 const tf=j.tf,k=j.s+'|'+tf,msg=str(e&&e.message,200),stt=e&&e.status,mj=j.s===tdSym()&&MAIN.includes(tf),sj=j.s===tdSym()&&tf==='M1';
 if(e&&e.code==='nokey'){cmsg('Twelve Data kaliti kerak','Grafik uchun ⚙ Sozlamada bepul Twelve Data API kalitini kiriting.',true,'settings');scMsg('Twelve Data kaliti kerak','Skalping uchun ⚙ Sozlamada bepul Twelve Data API kalitini kiriting.',true);return}
 if(stt===401||stt===403||/api ?key|apikey/i.test(msg)){POLL.stop=true;cmsg('Twelve Data kaliti ishlamadi',msg||'Kalitni tekshiring.',true,'settings');scMsg('Twelve Data kaliti ishlamadi',msg||'Kalitni tekshiring.',true);return}
 if(stt===429||/credits|limit/i.test(msg)){const day=/day|daily/i.test(msg);POLL.until=Date.now()+(day?9e5:6e4);const t=day?'Twelve Data kunlik limiti (800 soʻrov) tugadi — limit yangilanganda davom etadi.':'Twelve Data daqiqalik limiti tugadi — 1 daqiqadan keyin davom etadi.';if(BARS[S.ctf])lst(t);else if(mj)cmsg('Biroz kuting',t,false);if(CACHE[tdSym()+'|M1'])slst(t);else if(sj)scMsg('Biroz kuting',t,false);return}
 POLL.err[k]=Date.now()+(stt===404||stt===400?6e5:3e4);
 const t=e instanceof TypeError?'Twelve Data bilan aloqa yoʻq — internetni tekshiring.':'Twelve Data: '+dot(msg||'xato');
 if(mj){if(BARS[S.ctf]&&BARS[S.ctf].bars)lst(t+' Oxirgi maʼlumot koʻrsatilmoqda.');else if(tf===S.ctf)cmsg('Maʼlumot kelmadi',t,true,'retry')}
 if(sj){if(CACHE[k])slst(t+' Oxirgi maʼlumot koʻrsatilmoqda.');else scMsg('Maʼlumot kelmadi',t,false)}
}
const ivOf=tf=>{const R=+$('rf').value||12e4;return tf==='M15'?R:tf===S.ctf?Math.min(R,RFX[tf]):RFX[tf]};
function tdCount(){const d=new Date().toLocaleDateString('sv'),o=LS.get('tdn'),v=o&&o.d===d?o:{d,n:0};v.n++;LS.set('tdn',v)}
const tdToday=()=>{const o=LS.get('tdn');return o&&o.d===new Date().toLocaleDateString('sv')?o.n:0};
function jobs(){
 const J=new Map(),add=(s,tf,ms,pri)=>{if(!s)return;const k=s+'|'+tf,o=J.get(k);if(!o)J.set(k,{s,tf,ms,pri});else{o.ms=Math.min(o.ms,ms);o.pri=Math.min(o.pri,pri)}};
 const s=tdSym();
 if(S.liveOn&&s){for(const tf of new Set([S.ctf,'M15','H1','H4']))add(s,tf,ivOf(tf),tf===S.ctf?0:2);add(s,'D1',36e5,3);if(isTr())add(s,'M5',SRV?6e4:3e5,1)}
 if(SC.on&&s){add(s,'M1',+$('srf').value||6e4,0);add(s,'M15',3e5,1)}
 for(const t of openTrades())if(t.tds)add(t.tds,fastT(t)?'M1':'M15',fastT(t)?6e4:12e4,1);
 return[...J.values()];
}
function ensurePoll(){if(!POLL.t)POLL.t=setInterval(pump,4000)}
/* v52: server OANDA / MT5 / Bitstamp dan olsa, soʻrov limiti yoʻq — kerakli taymfreymlar birga yuklanadi (v53: manba aniqlanishi bilan qolganlari darhol soʻraladi) va har sham yopilishi bilan yangilanadi */
/* server soati: qurilma soati adashgan boʻlsa ham sham yopilganini toʻgʻri bilish uchun */
let SKW=0;const SNOW=()=>Date.now()+SKW;
const freeSrc=s=>SRV&&(/^(BTC|ETH)/.test(s||'')?SRCC==='Bitstamp':SRCN==='OANDA'||SRCN==='MT5');
const newBar=(j,c,now)=>{now=SNOW();const m=(TFS[j.tf]||900)*1e3;return freeSrc(j.s)&&Math.floor((now-3e3)/m)>Math.floor((c.at-3e3)/m)};
/* yopilgan shamlar: maʼlumot olingan paytda tugallanmagan oxirgi sham hisobga kirmaydi (LAB.fin) */
const doneB=(c,tf)=>{if(!c||!c.bars)return null;const sec=TFS[tf]||900,b=c.bars,t=Math.min(c.at||Infinity,SNOW())/1e3;let n=b.length;while(n&&b[n-1].t+sec>t)n--;return n===b.length?b:b.slice(0,n)};
async function pump(){
 if(POLL.busy||POLL.stop||!KEY.get('td'))return;
 if(document.hidden&&!(SC.on||openTrades().length))return;
 const now=Date.now();if(now<POLL.until)return;
 POLL.stamps=POLL.stamps.filter(t=>now-t<6e4);
 const at=j=>CACHE[j.s+'|'+j.tf],age=j=>{const c=at(j);return c?SNOW()-c.at:Infinity};
 let J=jobs().filter(j=>(POLL.err[j.s+'|'+j.tf]||0)<=now&&now-(POLL.lp[j.s+'|'+j.tf]||0)>=3e3&&(age(j)>=j.ms||newBar(j,at(j),now))).sort((a,b)=>a.pri-b.pri||age(b)-age(a));
 if(!J.length)return;
 if(freeSrc(J[0].s))J=J.filter(j=>freeSrc(j.s)).slice(0,6);else{if(POLL.stamps.length>=7)return;J=J.slice(0,1);POLL.stamps.push(now)}
 POLL.busy=true;for(const j of J)POLL.lp[j.s+'|'+j.tf]=now;
 try{await Promise.all(J.map(pull));runTrades()}finally{POLL.busy=false}
 if(freeSrc(J[0].s))setTimeout(pump,30);   // qolganlari boʻlsa darhol; bitta taymfreym 3 soniyadan tez qayta soʻralmaydi (POLL.lp)
}
async function pull(j){
 tdCount();
 try{
  const r=await td('time_series',{symbol:j.s,interval:IV[j.tf],outputsize:OUT[j.tf],timezone:'UTC'});
  const bars=LAB.clean(objBars(Array.isArray(r.values)?r.values:[]),TFS[j.tf]||900,j.s);if(!bars.length)throw{code:'td',message:'Maʼlumot boʻsh keldi'};
  if(r.now>0){const d=r.now-Date.now();SKW=Math.abs(d)<2e3?0:d}
  const k=j.s+'|'+j.tf,old=r.cached_at>0&&r.now>=r.cached_at?r.now-r.cached_at:0;CACHE[k]={bars,at:SNOW()-old,s:j.s};delete POLL.err[k];
  if(j.s===tdSym()){
   if(MAIN.includes(j.tf)){BARS[j.tf]=CACHE[k];if(S.liveOn)LS.set('live',1);if(j.tf===S.ctf&&S.tab==='grafik')plot();recompute();if(window.TX)TX.card()}
   if(j.tf==='M1'||j.tf==='M15')scalpRecompute();
  }
 }catch(e){tdErr(e,j)}
}
function clearChart(){if(cs){cs.setData([]);for(const p of pls)cs.removePriceLine(p);pls=[];prim.set({z:[],l:[]})}drawn=null;if(window.TX)TX.clear()}
function startLive(){
 S.liveOn=true;POLL.stop=false;
 if(!KEY.get('td')){cmsg('Twelve Data kaliti kerak','Grafik uchun ⚙ Sozlamada bepul Twelve Data API kalitini kiriting.',true,'settings');renderLive();return}
 const s=tdSym();
 if(!s){BARS={};S.auto=null;clearChart();renderLive();cmsg('Bu instrument jonli grafikda yoʻq',$('sym').value==='CUSTOM'?'Asosiy tabida instrument belgisini kiriting (masalan GBPAUD).':'Twelve Data indekslarni bermaydi. Yuqoridagi «TradingView» koʻrinishida koʻring.',false);return}
 if(LV.sym!==s){BARS={};S.auto=null;S.lastAuto=null;S.lastState=null;POLL.err={};clearChart();renderLive();LV.sym=s}
 if(!BARS[S.ctf])cmsg('Grafik yuklanmoqda…',s+' · '+srcName(),false);
 ensurePoll();
 pump();
}
function plot(){
 const B=BARS[S.ctf];if(!B||!B.bars||!initChart())return;
 const key=B.s+'|'+S.ctf,data=B.bars.map(b=>({time:b.t,open:b.o,high:b.h,low:b.l,close:b.c})),n=data.length;
 if(!drawn||drawn.key!==key){const dp=dpOf();cs.applyOptions({priceFormat:{type:'price',precision:dp,minMove:1/10**dp}});cs.setData(data);ch.timeScale().setVisibleLogicalRange({from:Math.max(0,n-90),to:n+5});drawn={key,last:data[n-1].time}}
 else{for(const d of data)if(d.time>=drawn.last)cs.update(d);drawn.last=Math.max(drawn.last,data[n-1].time)}
 $('cmsg').hidden=true;
 lst(`${B.s} · ${S.ctf} · narx ${f(data[n-1].close)} · yangilandi ${hm(B.at)} · ${srcName()}`);
 marks();if(window.TX)TX.plot();
}
const act=()=>{const A=S.A;return A&&A.src==='data'&&A.sym===sym()&&Date.now()-A.t<4*36e5&&A.dir!=='none'?A:S.auto};
function marks(){
 if(!cs)return;const B=BARS[S.ctf];if(!B||!B.bars||!drawn){prim.set({z:[],l:[]});return}
 const b=B.bars,n=b.length;if(n<20)return;
 const C=cc(),a=SMC.atrA(b),L=S.ctf==='H4'||S.ctf==='D1'?2:3,P=SMC.pivots(b,L),St=SMC.structure(b,P,L),F=SMC.fvgs(b,a),z=[],l=[],Y=LAYS();
 let nb=0,ns=0;if(Y.ob)for(const e of St.ev.slice(-12).reverse()){const o=SMC.obFor(b,e),q=SMC.zoneState(b,o,e.i+1);if(q.broken>=0)continue;if(e.dir>0){if(nb>=2)continue;nb++}else{if(ns>=2)continue;ns++}z.push({t:b[o.i].t,top:o.top,bottom:o.bottom,fill:rgba(e.dir>0?C.buy:C.sell,.16),ink:e.dir>0?C.buy:C.sell,lab:'OB'})}
 if(Y.fvg)for(const q of F.filter(q=>q.filled<0).slice(-4))z.push({t:b[q.i].t,top:q.top,bottom:q.bottom,fill:rgba(q.dir>0?C.buy:C.sell,.09),ink:q.dir>0?C.buy:C.sell,lab:'FVG'});
 if(Y.st)for(const e of St.ev.slice(-6))l.push({t1:b[e.from].t,t2:b[e.i].t,p:e.lvl,c:e.dir>0?C.buy:C.sell,w:1.2,dash:[5,4],lab:e.type});
 gzPd(b,P,St,C,z,l,Y);
 const au=S.auto;if(Y.liq&&au&&au.sym===sym()){const px=b[n-1].c,t0=b[Math.max(0,n-36)].t;for(const q of [...au.liq].sort((x,y)=>Math.abs(x.price-px)-Math.abs(y.price-px)).slice(0,4))l.push({t1:t0,t2:null,p:q.price,c:C.mute,w:1,dash:[2,3],lab:q.kind+(q.swept?' ✓':''),la:1})}
 const A=act();
 for(const p of pls)cs.removePriceLine(p);pls=[];
 if(Y.set&&A&&A.dir!=='none'&&A.el!=null&&A.sym===sym()){
  const t0=A.st&&b.find(x=>x.t>=A.st);z.push({t:t0?t0.t:b[Math.max(0,n-24)].t,top:A.eh,bottom:A.el,fill:rgba(C.cob,.22),ink:C.cob,lab:tr(A.src==='data'?'Kirish (Claude)':'Kirish')});
  const pl=(price,color,title,ls)=>pls.push(cs.createPriceLine({price,color,lineWidth:2,lineStyle:ls||0,axisLabelVisible:true,title}));
  pl((A.el+A.eh)/2,C.cob,tr('Kirish'));pl(A.sl,C.sell,'SL');if(A.pl){if(A.lk!=null){pl(A.t1,C.buy,tr('Qulf'),2);pl(A.lk,C.sell,tr('Yangi SL'),2)}pl(A.t3!=null?A.t3:A.t1,C.buy,tr('Nishon'))}else{if(A.t1!=null)pl(A.t1,C.buy,'TP1');if(A.t2!=null)pl(A.t2,C.buy,'TP2',2);if(A.eng==='trend'&&A.t3!=null)pl(A.t3,C.buy,'TP3',2)}
 }
 /* v56: kutish holatida — kelayotgan zona */
 if(Y.set&&A&&A.state==='wait'&&A.zone&&A.zone.ok&&A.sym===sym()){const up=A.d>0,q=up?C.buy:C.sell;z.push({t:b[Math.max(0,n-18)].t,top:A.zone.hi,bottom:A.zone.lo,fill:rgba(q,.2),ink:q,lab:tr(up?'BUY zonasi':'SELL zonasi')})}
 /* v59: kuchli darajalar — har tomonda eng yaqin yangi $100 daraja */
 if(Y.set&&au&&au.sym===sym()&&au.dir==='none'){const q=lvlPick(pxOf(au));for(const x of q?[q.u,q.d]:[])if(x)pls.push(cs.createPriceLine({price:x.L,color:x.s>0?C.buy:C.sell,lineWidth:2,lineStyle:2,axisLabelVisible:true,title:x.s>0?'⭐ BUY':'⭐ SELL'}))}
 for(const t of openTrades().filter(t=>t.tds===tdSym())){pls.push(cs.createPriceLine({price:t.e,color:C.ink,lineWidth:1,lineStyle:1,axisLabelVisible:true,title:tr('Savdo')}));pls.push(cs.createPriceLine({price:t.sl,color:C.sell,lineWidth:1,lineStyle:1,axisLabelVisible:true,title:tr('Savdo SL')}))}
 if(window.TX)TX.lines(b,l,C);
 prim.set({z,l});
}
/* grafik qatlamlari (☰ Grafik): qaysi zonalar chiziladi */
const LAYD={set:1,ob:0,fvg:0,gz:0,liq:0,st:0,pd:0};   /* v56: sukut boʻyicha faqat zona va savdo darajalari — grafik toza; qolganini tugma bilan yoqasiz */
const LAYS=()=>Object.assign({},LAYD,LS.get('lay56')||{});
function layBtns(){const Y=LAYS();for(const b of $('glay').children)b.setAttribute('aria-pressed',String(!!Y[b.dataset.l]))}
/* Golden zone (OTE 0.618–0.786) — oxirgi impuls boʻyicha; Premium/Discount — oxirgi swing diapazonining 50% chizigʻi */
function gzPd(b,P,St,C,z,l,Y){
 const n=b.length,e=St.ev[St.ev.length-1];
 if(Y.gz&&e&&e.i<n-1){let s=e.from,x=e.i;for(let i=e.from;i<=e.i;i++)if(e.dir>0?b[i].l<b[s].l:b[i].h>b[s].h)s=i;for(let i=e.i;i<n;i++)if(e.dir>0?b[i].h>b[x].h:b[i].l<b[x].l)x=i;
  const lo=e.dir>0?b[s].l:b[x].l,hi=e.dir>0?b[x].h:b[s].h,rg=hi-lo;
  if(rg>0){const a1=e.dir>0?hi-rg*.786:lo+rg*.618,a2=e.dir>0?hi-rg*.618:lo+rg*.786,gold='rgb(214,164,42)';
   z.push({t:b[x].t,top:a2,bottom:a1,fill:'rgba(214,164,42,.18)',ink:gold,lab:tr('Golden zone 0.62–0.79')});
   l.push({t1:b[x].t,t2:null,p:(hi+lo)/2,c:gold,w:1,dash:[6,4],lab:'0.5',la:1})}}
 if(Y.pd){const hs=P.filter(p=>p.k==='H'),ls=P.filter(p=>p.k==='L'),H=hs[hs.length-1],Lw=ls[ls.length-1];
  if(H&&Lw){const hi=b[H.i].h,lo=b[Lw.i].l;if(hi>lo){const eq=(hi+lo)/2,t0=b[Math.min(H.i,Lw.i)].t;
   z.push({t:t0,top:hi,bottom:eq,fill:rgba(C.sell,.06),ink:C.sell,lab:tr('Premium')});z.push({t:t0,top:eq,bottom:lo,fill:rgba(C.buy,.06),ink:C.buy,lab:tr('Discount')});
   l.push({t1:t0,t2:null,p:eq,c:C.mute,w:1,dash:[3,3],lab:tr('Equilibrium'),la:1})}}}
}
/* sham yopilishigacha sanoq (assets/cd.js): oxirgi shamning ochilish vaqti, ochilish va joriy narxi. Grafik hozir shu maʼlumotni chizgan boʻlsa */
const lastAgg=(bs,sec)=>{const L=bs[bs.length-1],t=Math.floor(L.t/sec)*sec;let i=bs.length-1,h=L.h,l=L.l;while(i>0&&bs[i-1].t>=t){i--;if(bs[i].h>h)h=bs[i].h;if(bs[i].l<l)l=bs[i].l}return{t,o:bs[i].o,h,l,c:L.c}};
function cdInfoG(){const B=BARS[S.ctf];if(!B||!B.bars||!B.bars.length||!drawn||drawn.key!==B.s+'|'+S.ctf)return null;const z=B.bars[B.bars.length-1];return{t:z.t,o:z.o,c:z.c,sec:TFS[S.ctf],grace:CD.GRACE[S.ctf]}}
function cdInfoS(){const s=tdSym(),m=s&&CACHE[s+'|M1'];if(!m||!m.bars||!m.bars.length||!sdrawn||sdrawn.key!==s+'|'+SC.tf)return null;const m5=SC.tf==='M5',z=m5?lastAgg(m.bars,300):m.bars[m.bars.length-1];return{t:z.t,o:z.o,c:z.c,sec:m5?300:60,grace:CD.GRACE[SC.tf]}}
/* jonli narx: har soniyada /api/tick → oxirgi sham yangilanadi (OANDA, Bitstamp, MT5 boʻlsa) */
const LT={busy:false,ok:0,miss:0},BAK={};
/* Bid / Ask / spred (OANDA va Bitstamp beradi; MT5 manbasida boʻlmasa yashirinadi) */
function bidAsk(j,g,sk){
 const ok=!!j&&isFinite(j.b)&&isFinite(j.a)&&j.b>0&&j.a>=j.b;
 for(const[id,on]of[['gba',g],['sba',sk]]){const el=$(id);if(!el)continue;
  if(!ok||!on){if(!el.hidden)el.hidden=true;BAK[id]='';continue}
  const s=f(j.b)+'|'+f(j.a-j.b)+'|'+f(j.a);if(BAK[id]!==s){BAK[id]=s;el.querySelector('.bb b').textContent=f(j.b);el.querySelector('.bs').textContent=f(j.a-j.b);el.querySelector('.ba b').textContent=f(j.a)}
  if(el.hidden)el.hidden=false}
}
async function liveTick(){
 if(LT.busy||!SRV||document.hidden)return;const g=S.tab==='grafik'&&S.view.g!=='tv'&&cs&&drawn,sk=S.tab==='skalping'&&S.view.s!=='tv'&&scs&&sdrawn;if(!g&&!sk){$('glive').hidden=true;bidAsk(null);return}
 const s=tdSym();if(!s)return;if(LT.miss>=5&&Date.now()-LT.ok<6e4)return;LT.busy=true;
 try{const r=await fetch('/api/tick?s='+encodeURIComponent(s),{cache:'no-store',credentials:'same-origin'}),j=r.ok?await r.json():null;
  if(!j||!j.ok||!isFinite(j.p)){LT.miss++;if(LT.miss>=5)LT.ok=Date.now();$('glive').hidden=true;bidAsk(null);return}LT.miss=0;bidAsk(j,g,sk);
  const ap=(B,sec)=>{if(!B||B.s!==s||!B.bars||!B.bars.length)return null;const bs=B.bars,last=bs[bs.length-1],t=Math.floor(j.t/1000/sec)*sec;if(t<last.t)return null;
   if(t===last.t){last.c=j.p;if(j.p>last.h)last.h=j.p;if(j.p<last.l)last.l=j.p}else bs.push({t,o:last.c,h:Math.max(last.c,j.p),l:Math.min(last.c,j.p),c:j.p});
   return bs[bs.length-1]};
  const up=(ser,z)=>ser.update({time:z.t,open:z.o,high:z.h,low:z.l,close:z.c});
  if(g){const z=ap(BARS[S.ctf],TFS[S.ctf]);if(z){up(cs,z);drawn.last=Math.max(drawn.last,z.t);$('glive').hidden=false;legend(null)}}
  if(sk){const B=CACHE[s+'|M1'],z=B&&ap(B,60);if(z){const b=SC.tf==='M5'?lastAgg(B.bars,300):z;up(scs,b);sdrawn.last=Math.max(sdrawn.last,b.t)}}
 }catch(e){LT.miss++}finally{LT.busy=false}
}
function legend(p){const el=$('clg');if(!el||!cs)return;const B=BARS[S.ctf];if(!B||!B.bars||!B.bars.length){el.textContent='';return}
 let x=null;if(p&&p.time!=null){x=B.bars.find(v=>v.t===p.time)}if(!x)x=B.bars[B.bars.length-1];const pv=B.bars[B.bars.indexOf(x)-1],ch2=pv?(x.c/pv.c-1)*100:0;
 el.innerHTML=`<b>${esc(B.s)} · ${esc(S.ctf)}</b> O <span>${f(x.o)}</span> H <span>${f(x.h)}</span> L <span>${f(x.l)}</span> C <span>${f(x.c)}</span> <span class="${ch2>=0?'up':'dn'}">${ch2>=0?'+':''}${ch2.toFixed(2)}%</span>`}
function recompute(){
 const s=tdSym(),M=BARS.M15,H1=BARS.H1,H4=BARS.H4;
 if(!M||!H1||!H4||!M.bars||!H1.bars||!H4.bars||M.s!==s||H1.s!==s||H4.s!==s){renderLive();return}
 let r=null;try{const Mc=doneB(M,'M15');r=LAB.guard(SMC.build(Mc,H1.bars,H4.bars,v=>f(v)),Mc)}catch(e){r=null;lst('Avto-tahlil xatosi: '+str(e&&e.message,120))}
 if(r)r=trendA(r,s);   /* v56: signal faqat trend dvigatelidan (assets/trend.js) */
 S.auto=r;
 renderLive();marks();checkLive();
 if(r&&r.dir!=='none'){const R=score(calcA(r),r);if(r.eng==='trend')rsTrend(sym(),s,r,R?R.sc:null)}renderPlan();lvMapRender();
}
function tfBtns(){for(const b of $('tfs').children)b.setAttribute('aria-pressed',String(b.dataset.tf===S.ctf))}

/* ---------- skalping: M1/M5, Fibonacci OTE, likvidlik, M1 CHoCH ---------- */
function rnOf(p){const I=ins();if(I.rn)return I.rn;return p<5?.005:p<500?.5:p<5000?5:p<50000?50:500}
function slst(m){$('slst').textContent=m}
function scMsg(t,d,btn){$('smt').textContent=t;$('smd').textContent=d||'';$('sconn').hidden=!btn;$('smsg').hidden=false}
function scalpRecompute(){
 if(!SCALP_ON)return;
 const s=tdSym(),m1=s&&CACHE[s+'|M1'],m15=s&&CACHE[s+'|M15'];
 if(!m1||!m15){SC.res=null;renderScalp();return}
 const se=sess(),b=doneB(m1,'M1'),px=m1.bars[m1.bars.length-1].c;let r=null;   /* v52: faqat yopilgan M1/M15 shamlar (tarixiy sinov va server roboti bilan bir xil) */
 if(se.closed)slst(se.hol?'Bozor yopiq (bayram) — skalp tahlili bozor ochilganda davom etadi.':'Bozor yopiq (dam olish) — skalp tahlili bozor ochilganda davom etadi.');
 else try{const c15=doneB(m15,'M15'),e15=c15.length?c15[c15.length-1].t+900:0;r=SCALP.build(b,c15.slice(-300).concat(SCALP.agg(b.filter(x=>x.t>=e15),15)),{fmt:v=>f(v),rn:rnOf(b[b.length-1].c),spread:sprOf(),kz:se.kz,kzLabel:se.label,news:nextEv(15),lim:LAB.limOf(sym(),'scalp')})}catch(e){r=null;slst('Skalp tahlili xatosi: '+str(e&&e.message,120))}
 if(r){r.sym=sym();r.t=Date.now();if(r.price!=null){const Rx=r.sl!=null?Math.abs(px-r.price)/Math.abs(r.price-r.sl):0;if(r.state==='go'&&Rx>.25){r.state='late';r.trigger=`Kech: narx kirishdan ${Rx.toFixed(1)}R uzoqlashdi — quvmang, keyingi qaytishni kuting.`}r.price=px;const lm=LAB.limOf(sym(),'scalp');if(r.state==='go'&&lm&&lm.slMax>0&&Math.abs(px-r.sl)>lm.slMax)r.sl=px-(r.dir==='buy'?1:-1)*lm.slMax}const off=r.dir!=='none'?LAB.scalpOff(new Date(),!!ins().c):'';if(off&&['wait','zone','go','pending'].includes(r.state)){r.state='off';r.trigger=off}}
 SC.res=r;if(S.tab==='skalping')plotScalp();renderScalp();checkScalp();
}
const SST={wait:'Kutish — narx OTE ga qaytsin',zone:'Narx zonada — tasdiq kutilmoqda',go:'KIRISH — tasdiq bor',pending:'Tasdiq bor — limit qoʻying',late:'Kech qoldi — quvmang',stale:'Impuls eskirdi — yangisini kuting',weak:'Sifat past — oʻtkazib yuboring',off:'Juma kechqurun — yangi skalp yoʻq'};
/* skalp spredi: maydon boʻsh boʻlsa — instrumentning odatiy spredi (LAB.INS.sp) */
const sprOf=()=>num($('sspr').value)||ins().sp||0;
/* Aniq xarajat (lab.js LAB.costCalc): spred + komissiya + swap — Sozlama → Broker xarajatlari */
function costOf(c){return c&&c.ok?LAB.costCalc(c,{spr:sprOf(),comm:num($('cmm').value),swl:num($('swl').value),sws:num($('sws').value),nights:+$('swn').value||0,triple:$('swd').value,now:new Date()}):null}
function costKV(c,A){
 const x=costOf(c);if(!x||!x.ok)return[];const rr=v=>v==null?'—':'1:'+v.toFixed(2);
 if(A&&A.pl)return[['SL da yoʻqotish',`${money(-x.loss)} · ${(x.loss/c.bal*100).toFixed(2)}%`],...(A.lk!=null?[['Qulfda kamida',`+${money(plLk(A.pl)*ins().pip*c.vpl*c.lot-(x.commission>0?x.commission:0))}`]]:[]),['Nishonda sof foyda',x.n1==null?'—':`${x.n1>=0?'+':''}${money(x.n1)}`],['Xarajat (jami)',money(x.cost)]];
 return[['Xarajat (jami)',`${money(x.cost)} · ${x.costR==null?'—':x.costR.toFixed(2)+'R'}`],['Spred',money(x.spread)],
  ...(x.commission>0?[['Komissiya',money(x.commission)]]:[]),...(x.units>0&&x.swap!==0?[['Swap',money(-x.swap)]]:[]),
  ['SL da yoʻqotish',`${money(-x.loss)} · ${(x.loss/c.bal*100).toFixed(2)}%`],['Zararsizlik narxi',f(x.be)],
  ['TP1 sof foyda',x.n1==null?'—':`${x.n1>=0?'+':''}${money(x.n1)} · ${rr(x.rr1)}`],['Zararsizlik chegarasi (TP1)',x.pbe1==null?'—':(x.pbe1*100).toFixed(0)+'%']];
}
function costMsg(c){
 const x=costOf(c);if(!x||!x.ok)return[];const m=[];
 if(x.units>0&&x.swap!==0)m.push(`Swap ${x.units} marta yechiladi (uch baravar kun hisobga olingan).`);
 if(x.share1!=null&&x.share1>0.25)m.push(`Xarajat TP1 yalpi foydasining ${Math.round(x.share1*100)}% ini yeydi — TP1 yaqin boʻlsa savdo oʻzini oqlamaydi.`);
 return m;
}
const costDL=(id,c,A)=>{const e=$(id);if(e)e.innerHTML=costKV(c,A).map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')};
/* Shu setap uchun yozilgan robot savdosi (ochiq / kutilayotgan / yopilgan): kalit = yoʻnalish|impuls boshi|CHoCH vaqti. Karta va grafik shu yozuvni koʻrsatadi. */
const scRec=r=>r&&r.dir!=='none'&&r.fib?(r.choch&&recFor('scalp',sym(),r.dir+'|'+r.fib.t0+'|'+r.choch.t2))||recFor('scalp',sym(),r.dir+'|'+r.fib.t0):null;
/* Robotning haqiqiy savdosi (kartada va grafikda koʻrsatiladi): shu setapning yozuvi; yozuv takroriy boʻlsa — oldingi ochiq yozuv (takroriyni robot hisobga olmaydi). Yopilgan yozuv koʻrsatilmaydi. */
const scRb=r=>{const x=scRec(r);if(!x)return null;if(x.dup){const ea=(SGL.act||[]).find(y=>y.src==='scalp'&&y.sym===x.sym&&y.dir===x.dir&&y.st!=='closed');return ea?{x:ea,dup:1}:null}return x.st==='closed'?null:{x,dup:0}};
/* Robot bu rejaga savdo ochmaydigan holatlar: impuls eskirgan (30+ daqiqa), narx 1R dan ortiq uzoqlashgan, sifat past. */
const scDim=r=>!!(r&&r.dir!=='none'&&['stale','late','weak'].includes(r.state));
function renderScalp(){
 if(!SCALP_ON)return;
 const r=SC.res&&SC.res.sym===sym()?SC.res:null,thr=+$('sthr').value,I=ins(),s=tdSym(),m1=s?CACHE[s+'|M1']:null;
 $('sthv').textContent=thr;if(S.tab==='skalping'&&window.prognozMini)prognozMini();
 const sbS=r&&r.dir!=='none'&&r.score!=null?sbOf(sym(),'s',r.dir):null;
 ring('3',r&&r.score!=null?sbApply(r.score,sbS,nextEv(15)):null,thr);
 $('gr3').textContent=!r?(m1?'Maʼlumot yetarli emas':SC.on?'Maʼlumot kutilmoqda':'Kuzatuv oʻchiq'):r.dir==='none'?(r.state==='invalid'?'Setap bekor boʻldi':'Setap yoʻq — kuting'):SST[r.state];
 $('gr3').className='gr'+(r&&(r.state==='go'||r.state==='pending')?' '+r.dir:'');
 $('st3').textContent=r?(r.dir==='none'?r.wait:r.trigger):!s?'Bu instrument skalpingda yoʻq: Twelve Data indekslarni bermaydi.':'';
 const rcS=scRec(r),clS=!!(rcS&&rcS.st==='closed');
 if(clS){$('gr3').textContent='Setap yopildi';$('gr3').className='gr';$('st3').textContent=recMsg(rcS)}
 const acS=r&&!clS&&r.dir!=='none'&&r.e!=null&&r.sl!=null&&r.t1!=null&&['wait','zone','go','pending','weak'].includes(r.state)?accFn()({e:r.state==='go'&&r.price!=null?r.price:r.e,sl:r.sl,t1:r.t1,mode:'scalp',weak:r.state==='weak',sym:sym()}):null;
 $('ac3').innerHTML=accBlock(acS);$('ac3').hidden=!acS;
 const spr=sprOf(),c1=r&&r.dir!=='none'&&r.e!=null&&!clS?calcL(r.e,r.sl,r.t1,r.t2,{rp:num($('srisk').value),add:spr}):{ok:false};SC.c1=c1;
 $('ld3').textContent=c1.ok?D(c1.dir):'Setap kutilmoqda';$('ld3').className=c1.ok?c1.dir:'';$('ld3').parentElement.classList.toggle('empty',!c1.ok);$('lot3').textContent=c1.ok?c1.lot.toFixed(2):'–';
 costDL('cx3',c1.ok?c1:null);
 const rr=p=>c1.ok&&p!=null?' · 1:'+(Math.abs(p-c1.E)/c1.dist).toFixed(1):'';
 const pS=p=>c1.ok&&p!=null?ppOf(p-c1.E):'';
 $('lv3').innerHTML=(r&&r.dir!=='none'&&r.e!=null?[['Kirish',f(r.e),r.plan==='limit'?'limit · Fib 0.705':'M1 tasdiq'],['Stop-loss',f(r.sl),pS(r.sl)],['TP1'+rr(r.t1),f(r.t1),[pS(r.t1),r.tl[0]]],['TP2'+rr(r.t2),f(r.t2),[pS(r.t2),r.tl[1]]],...(r.t3!=null?[['TP3'+rr(r.t3),f(r.t3),[pS(r.t3),r.tl[2]]]]:[]),['Eng koʻp ushlash',holdTxt(LAB.HOLD.scalp[1]),'']]:[]).map(([a,b,c])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd>${Array.isArray(c)?c.filter(Boolean).map(x=>`<dd class="sub">${esc(x)}</dd>`).join(''):c?`<dd class="sub">${esc(c)}</dd>`:''}</div>`).join('');
 const dimS=!clS&&scDim(r);$('lv3').classList.toggle('dim',dimS);
 const m=[];
 if(dimS)m.push('Bu reja hozir yangi signal emas: robot yangi savdo ochmaydi. Chiziqlar va raqamlar faqat maʼlumot uchun.');
 if(c1.ok){const pp=I.pt?`${f(c1.dist)} punkt`:`${(c1.dist/I.pip).toFixed(1)} pips`;
  m.push(`Stop ${pp}${spr?' + spred':''} — shuning uchun lot ${c1.lot.toFixed(2)}. Xavf: ${money(c1.real)} (${(c1.real/c1.bal*100).toFixed(2)}%)${c1.p1!=null?`, TP1 da yarmini yopsangiz +${money(c1.p1/2)}`:''}.`);
  const lev=+$('slev').value;if(lev>0){const mg=c1.lot*c1.vpl*c1.E/lev;m.push(`Marja ≈ ${money(mg)} (1:${lev})${mg>.5*c1.bal?' — balansning yarmidan koʻp, lotni kamaytiring.':'.'}`)}
  if(c1.min)m.push('Hisoblangan lot 0.01 dan kichik — 0.01 bilan xavf belgilangandan katta boʻladi.');
  m.push(...costMsg(c1))}
 else if(r&&r.dir!=='none'&&c1.msg)m.push(c1.msg);
 $('cm3').innerHTML=msgHTML(m);
 $('sck').innerHTML=ckHTML(r&&r.dir!=='none'?{c:r.checks,st:sbS}:null,SCALP.W);
 {const c=(r&&r.checks)||{};tdPanel('td3',r&&r.dir!=='none'&&!clS?r.dir:'none',{lvl:tdOk(c.zone)||tdOk(c.round),ote:tdOk(c.ote),swp:tdOk(c.sweep)})}
 const P=[];
 let rbH='';
 const rb=r&&r.price!=null?scRb(r):null;
 if(rb){   /* robotning haqiqiy savdosi: kirish/SL/TP1 yozilgan paytdagidek, hozirgi natija R da */
  const q=rb.x,sg=q.dir==='buy'?1:-1,sl0=q.sl0!=null?q.sl0:q.sl,rk=Math.abs(q.e-sl0),lr=rk>0?(r.price-q.e)*sg/rk:null;
  rbH=`<p class="rbt"><b>Robot savdosi${Number.isFinite(+q.id)?` <a href="#signallar" data-sgid="${+q.id}">#${+q.id}</a>`:''}: </b>${esc(`${D(q.dir)} kirish ${f(q.e)} · SL ${f(sl0)} · TP1 ${f(q.t1)} — ${q.st==='open'?'ochiq'+(lr!=null?', hozir '+rfm(lr):'')+sgOpenL(q):'kirish kutilmoqda'}${rb.dup?' · bu reja takroriy — hisobga olinmaydi':''}`)}</p>`}
 if(r&&r.dir!=='none'){if(r.model)P.push(['Model: ',r.model]);if(r.e!=null&&window.prognozReach&&!scDim(r)){const q=prognozReach([r.t1,r.t2,r.t3],1);if(q)P.push(['Prognoz: ',`narx ${holdTxt(LAB.HOLD.scalp[1])} ichida yetish ehtimoli — ${q.map((p,i)=>`TP${i+1} ${p}%`).join(', ')} (SL hisobga olinmagan).`])}if(r.inval)P.push(['Bekor boʻladi: ',r.inval]);P.push(['Chiqish rejasi: ','TP1 da yarmini yoping va SL ni kirishga suring, TP2 da yana 30%, qolgani TP3 gacha. «Savdoga kirdim» ni bossangiz, buni robot kuzatib boradi.']);P.push(['Vaqt chegarasi: ',`savdo eng koʻpi bilan ${holdTxt(LAB.HOLD.scalp[1])} ushlanadi — natija boʻlmasa bozor narxida yoping. Robot ham shunday qiladi.`])}
 for(const x of(r&&r.warn)||[])P.push(['Diqqat: ',x]);
 const dd=dayGuard();P.push(['Bugun: ',dd.n?`${dd.n} ta savdo · ${rfm(dd.netR)}${dd.streak?` · ketma-ket ${dd.streak} ta stop`:''}`:'hali savdo yopilmagan.']);
 if(dd.stop)P.push(['Toʻxtang: ',`${dd.why}. Bugun yangi savdo ochmang.`]);
 $('rb3').innerHTML=rbH;{const cd=$('lv3').closest('.card');if(cd)cd.classList.toggle('nosig',dimS)}
 $('ssum').innerHTML=P.map(([a,b])=>`<p>${a?`<b>${esc(a)}</b>`:''}${esc(b)}</p>`).join('');
 $('stake').disabled=!(r&&r.dir!=='none'&&r.e!=null&&c1.ok);
 $('stog').textContent=SC.on?'Kuzatuvni toʻxtatish':'Kuzatuvni yoqish';
 $('sstat').textContent=`${SC.on?'Kuzatuv yoqilgan':'Kuzatuv oʻchiq'} · har ${Math.round((+$('srf').value||6e4)/1000)} s · ${SRV?'maʼlumot: '+srcName():'bugun ~'+tdToday()+' ta Twelve Data soʻrovi (shu qurilmadan)'}`;
 renderHome();
}
function checkScalp(){
 const r=SC.res;if(!r||r.dir==='none'||!r.fib||r.sym!==sym())return;
 const thr=Math.min(80,+$('sthr').value),k=r.fib.t0+'|'+r.fib.t1,w=r.dir==='buy'?'yuqoriga':'pastga';
 if(r.state==='zone'&&r.score>=thr-20&&!SC.fired['z'+k]){SC.fired['z'+k]=1;alertMe(`⚡ ${r.sym} skalp ${D(r.dir)}: narx OTE zonasida (${f(r.zone.lo)}–${f(r.zone.hi)}). M1 da ${w} CHoCH kuting.`,r.fib?{src:'scalp',sym:r.sym,key:r.dir+'|'+r.fib.t0}:null)}
 const busy=openTrades().some(t=>t.tds===tdSym()&&t.mode==='scalp'&&t.dir===r.dir);
 if(!busy&&(r.state==='go'||r.state==='pending')&&r.score>=thr&&r.choch){const g=r.state[0]+k+'|'+r.choch.t2;if(!SC.fired[g]){SC.fired[g]=1;const c1=SC.c1||{},dd=dayGuard();alertMe(`⚡ ${r.state==='go'?'Kirish':'Limit'} ${r.sym} ${D(r.dir)}: ${f(r.e)}${r.state==='go'?'':' (limit order)'} · SL ${f(r.sl)} (${ppOf(r.sl-r.e)}) · TP1 ${f(r.t1)} (${ppOf(r.t1-r.e)})${c1.ok?` · ${c1.lot.toFixed(2)} lot`:''} · bal ${r.score}${accTxt(accFn()({e:r.state==='go'&&r.price!=null?r.price:r.e,sl:r.sl,t1:r.t1,mode:'scalp'}))}${dd.stop?' · bugungi limitga yetgansiz!':''}`,r.fib?{src:'scalp',sym:r.sym,key:r.dir+'|'+r.fib.t0}:null)}}
}
function initSChart(){
 if(sch)return true;if(!window.LightweightCharts)return false;
 const C=cc();
 sch=LightweightCharts.createChart($('schart'),{autoSize:true,layout:{background:{type:'solid',color:C.bg},textColor:C.ink,fontFamily:'Inter, system-ui, sans-serif'},grid:{vertLines:{color:C.grid},horzLines:{color:C.grid}},rightPriceScale:{borderColor:C.line,minimumWidth:72},timeScale:{borderColor:C.line,timeVisible:true,secondsVisible:false,rightOffset:6,tickMarkFormatter:tick2},localization:{timeFormatter:t=>dt(t*1000),priceFormatter:p=>f(p)},crosshair:{mode:0}});
 scs=sch.addCandlestickSeries({upColor:C.buy,downColor:C.sell,borderVisible:false,wickUpColor:C.buy,wickDownColor:C.sell});
 const lo={lineWidth:1,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false};
 se9=sch.addLineSeries(Object.assign({color:C.cob},lo));se21=sch.addLineSeries(Object.assign({color:C.mute},lo));
 if(scs.attachPrimitive)scs.attachPrimitive(prim2);
 if(window.CD){CD.colors(C.buy,C.sell);CD.attach(scs,cdInfoS);CD.clock($('sclk'),()=>sch)}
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
  if(r.e!=null){const dim=scDim(r),pl=(price,color,title,ls)=>spls.push(scs.createPriceLine({price,color:dim?rgba(color,.4):color,lineWidth:dim?1:2,lineStyle:dim?2:(ls||0),axisLabelVisible:true,title}));
   pl(r.e,C.cob,tr(dim?'Kirish — signal emas':'Kirish'));pl(r.sl,C.sell,'SL');pl(r.t1,C.buy,'TP1');pl(r.t2,C.buy,'TP2',2);pl(r.t3,C.buy,'TP3',2)}
  {const rb=scRb(r),x=rb&&rb.x;if(x&&x.e!=null){const sl=x.sl0!=null?x.sl0:x.sl,ln=(price,color,title)=>spls.push(scs.createPriceLine({price,color,lineWidth:1,lineStyle:1,axisLabelVisible:true,title}));
   ln(x.e,C.ink,tr('Robot')+(Number.isFinite(+x.id)?' #'+x.id:''));ln(sl,C.sell,tr('Robot SL'))}}
 }
 for(const t of openTrades().filter(t=>t.tds===tdSym())){spls.push(scs.createPriceLine({price:t.e,color:C.ink,lineWidth:1,lineStyle:1,axisLabelVisible:true,title:tr('Savdo')}));spls.push(scs.createPriceLine({price:t.sl,color:C.sell,lineWidth:1,lineStyle:1,axisLabelVisible:true,title:tr('Savdo SL')}))}
 prim2.set({z,l});
}
function stfBtns(){for(const b of $('stfs').children)b.setAttribute('aria-pressed',String(b.dataset.tf===SC.tf))}
function startScalp(){
 if(!SCALP_ON)return;
 SC.on=true;LS.set('scon',1);POLL.stop=false;
 if(!KEY.get('td')){scMsg('Twelve Data kaliti kerak','Skalping uchun ⚙ Sozlamada bepul Twelve Data API kalitini kiriting.',true);renderScalp();return}
 const s=tdSym();if(!s){scMsg('Bu instrument skalpingda yoʻq','Twelve Data indekslarni bermaydi. Oltin, forex yoki kriptoni tanlang.',false);renderScalp();return}
 if(!CACHE[s+'|M1'])scMsg('Grafik yuklanmoqda…',s+' · M1 · '+srcName(),false);
 ensurePoll();pump();renderScalp();
}
function stopScalp(){SC.on=false;LS.set('scon',0);renderScalp()}
function scSym(){SC.res=null;sdrawn=null;if(scs){scs.setData([]);for(const p of spls)scs.removePriceLine(p);spls=[];prim2.set({z:[],l:[]});se9.setData([]);se21.setData([])}if(SC.on&&(S.tab==='skalping'||KEY.get('td')))startScalp();scalpRecompute()}

/* ---------- ochiq savdolar: kuzatish, boshqarish, «keyin nima boʻladi» ---------- */
const openTrades=()=>S.trades.filter(t=>t.st==='open'||t.st==='pending');
function tomb(k,id){if(!id)return;const o=LS.get(k)||{};o[id]=Date.now();LS.set(k,o)}
const tfp=t=>[t.st,t.sl,t.part,t.res,t.e,t.lot,t.t1,t.t2,t.t3,JSON.stringify(t.fl||{})].join('|');
function tSave(){for(const t of S.trades){const f=tfp(t);if(t._fp!==f){if(t._fp!==undefined||!t.mt)t.mt=Date.now();t._fp=f}}S.trades=S.trades.filter(t=>t.st==='open'||t.st==='pending'||Date.now()-(t.xt||0)<6*36e5).slice(0,30);LS.set('trades',S.trades)}
function vplNow(E){const I=ins(),cs0=num($('cs').value);if(!(cs0>0))return null;if(I.q==='USD')return cs0;if(I.base)return E>0?cs0/E:null;const k=num($('kurs').value);return k>0?cs0/k:null}
function friLate(){try{const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(new Date()),g=k=>(p.find(x=>x.type===k)||{}).value;return g('weekday')==='Fri'&&(+g('hour')%24)*60+(+g('minute'))>=930}catch{return false}}
const fastT=t=>t.mode==='scalp'||!!t.pl;   /* v56: rejali savdo M1 da kuzatiladi */
const tData=t=>t.tds?CACHE[t.tds+'|'+(fastT(t)?'M1':'M15')]:null;
function runTrades(){
 const now=Date.now(),se=sess(),kzEnd=SC.kzPrev===true&&!se.kz,news=nextEv(15),fri=friLate();let chg=false;
 for(const t of S.trades){
  if(t.st!=='open'&&t.st!=='pending')continue;const m=tData(t);if(!m||!m.bars||m.bars.length<5)continue;
  const sc=fastT(t),sb=sc?SCALP.agg(m.bars,5):m.bars;let r=null;
  try{r=SCALP.manage(t,{bars:m.bars,tf:sc?60:900,sb,stf:sc?'M5':'M15',now,kzEnd,news:t.sym===sym()?news:null,fri:fri&&!t.c,fmt:v=>f(v,t.dp)})}catch(e){r=null}
  if(!r)continue;
  const log=t.log||[];Object.assign(t,r.T);t.log=log;t.price=r.price;
  for(const e of r.ev){t.log.unshift({t:now,m:e.m});alertMe(`${t.sym} ${D(t.dir)}: ${e.m}`)}
  t.log=t.log.slice(0,10);
  if(t.st==='closed'&&!t.jid){if(t.res==='skip')t.jid='skip';else toJournal(t)}
  chg=true;
 }
 if(chg){tSave();renderTrades();marks();smarks()}
 rsRun();
}
function toJournal(t){
 const s=t.dir==='buy'?1:-1,R0=Math.abs(t.e-t.sl0),rr=v=>v!=null&&R0>0?+((v-t.e)*s/R0).toFixed(2):null,id=Date.now().toString(36)+Math.random().toString(36).slice(2,7);
 S.journal.unshift({id,mt:Date.now(),t:t.opened,ct:t.xt||Date.now(),sym:t.sym,dir:t.dir,sc:t.sc??null,src:t.mode==='scalp'?'scalp':'track',mode:t.mode,e:t.e,sl:t.sl0,t1:t.pl?t.t3:t.t1,t2:t.t2,lot:+(+t.lot||0).toFixed(2),rr1:rr(t.pl?t.t3:t.t1),rr2:rr(t.t2),res:t.res,R:t.R,dp:t.dp,vpl:t.vpl||null,pl:Number.isFinite(t.R)&&t.vpl>0&&t.lot>0&&R0>0?+(t.R*R0*t.lot*t.vpl).toFixed(2):null});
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
function nextFor(t){if(t.pl)return null;const m=tData(t);if(!m||!m.bars||m.bars.length<30)return null;const sc=t.mode==='scalp',sb=sc?SCALP.agg(m.bars,5):m.bars,liq=sc?(SC.res&&SC.res.sym===t.sym?SC.res.liq:[]):(S.auto&&S.auto.sym===t.sym?S.auto.liq:[]);try{return SCALP.next(t.dir,sb,sb[sb.length-1].c,{stf:sc?'M5':'M15',liq,fmt:v=>f(v,t.dp)},t.st!=='open')}catch{return null}}
const MODE={scalp:'skalp · M1',swing:'kun ichi'},RESL={tp2:'oxirgi maqsad',tp1:'foyda bilan',be:'zararsiz (BE)',sl:'stop-loss'};
function tradeHTML(t){
 const F=v=>v==null?'—':f(v,t.dp),s=t.dir==='buy'?1:-1,R0=Math.abs(t.e-t.sl0)||0,pd=t.st==='pending',op=t.st==='open'||pd,fl=t.fl||{};
 const pr=pd?null:op?t.price:t.exit,R=pr==null||!R0?null:op?(t.real||0)+(1-(t.part||0))*(pr-t.e)*s/R0:t.R,usd=R!=null&&t.vpl?R*R0*t.lot*t.vpl:null;
 const lv=t.pl?[['Kirish',F(t.e)],[`SL${fl.tp1&&t.lk!=null?' (surilgan)':''}`,F(t.sl)],...(t.lk!=null?[[fl.tp1?'Qulf narxi ✓':'Qulf narxi',F(t.t1)]]:[]),['Nishon',F(t.t3!=null?t.t3:t.t1)]]:[['Kirish',F(t.e)],[`SL${fl.be||fl.tp1?' (surilgan)':''}`,F(t.sl)],[`TP1${fl.tp1?' ✓':''}`,F(t.t1)],[`TP2${fl.tp2?' ✓':''}`,F(t.t2)]];if(!t.pl&&t.t3!=null)lv.push(['TP3',F(t.t3)]);
 const st=!KEY.get('td')?'Kuzatish uchun Twelve Data kaliti kerak (⚙ Sozlama).':!t.tds?'Bu instrument narxi Twelve Data da yoʻq — avtomatik kuzatib boʻlmaydi.':op&&t.price==null?'Narx kutilmoqda…':'';
 const nx=t.tds&&t.price!=null&&!pd&&t.res!=='skip'?nextFor(t):null,dk=k=>{const v=S.dopen[k+t.id];return v==null?k==='nx'&&op:v};
 const conf=S.tconf&&S.tconf.id===t.id&&S.tconf.until>Date.now();
 return `<article class="card trade t-${t.dir}" aria-label="${esc(t.sym+' '+D(t.dir))} savdosi">
<div class="thd"><div><b class="${t.dir}">${esc(t.sym)} ${D(t.dir)}</b> <span class="mute">${esc(t.pl&&PLT[t.pl]?PLT[t.pl][0]:MODE[t.mode]||'')} · ${(+t.lot||0).toFixed(2)} lot · ${esc(hm(t.opened))} dan</span></div><b class="pl${R==null?'':R>=0?' buy':' sell'}">${R==null?'—':t.pl?sPip(R*R0):(R>=0?'+':'')+R.toFixed(2)+'R'}${usd!=null?' · '+(usd>=0?'+':'')+esc(money(usd)):''}</b></div>
<dl class="lvls${t.pl?'':' c5'}">${lv.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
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
/* reja tanlansa bitta nishon (TP) qoladi, qulf narxi oʻzi hisoblanadi */
function dlgPl(){const on=!!$('tdpl').value;for(const e of document.querySelectorAll('#tdlg .tdold'))e.hidden=on;$('tdt1l').textContent=on?'Nishon (TP)':'TP1'}
function dlgClose(){const d=$('tdlg');if(d.close)d.close();else d.removeAttribute('open')}
function dlgOpen(pre){
 pre=pre||{};Object.assign(DLG,{id:pre.id||null,lotTouched:!!pre.id||pre.lot!=null,sc:pre.sc??null,model:pre.model||'',sym:pre.sym||sym()});
 $('tdpl').value=pre.pl&&PLT[pre.pl]?pre.pl:'';dlgPl();
 const dp=pre.dp??dpOf(),r=v=>v==null||v===''||!Number.isFinite(+v)?'':(+v).toFixed(dp);
 $('tdh').textContent=pre.id?'Savdoni tahrirlash':'Savdoni kuzatishga olish';
 $('tdsym').textContent=`Instrument: ${DLG.sym}${pre.id?'':' · narxlarni brokeringizdagi haqiqiy kirishga moslang'}`;
 $('tde').value=r(pre.e);$('tdsl').value=r(pre.sl);$('tdt1').value=r(pre.t1);$('tdt2').value=r(pre.t2);$('tdt3').value=r(pre.t3);$('tdl').value=pre.lot!=null?(+pre.lot).toFixed(2):'';
 $('tdm').checked=pre.mode==='scalp';
 const px=(()=>{const m=CACHE[tdSym()+'|M1']||CACHE[tdSym()+'|M15'];return m&&m.bars.length?m.bars[m.bars.length-1].c:null})();
 $('tdlim').checked=pre.id?pre.st==='pending':px!=null&&pre.e!=null&&pre.sl!=null&&(px-pre.e)*(pre.e>pre.sl?1:-1)>.1*Math.abs(pre.e-pre.sl);$('tddel').hidden=!pre.id;$('tddel').textContent='Savdoni oʻchirish';$('tddel').dataset.ok='';$('tdmsg').textContent='';
 dlgCalc();if(!pre.id){const g=dayGuard();if(g.stop)$('tdmsg').textContent=`Diqqat: ${g.why}. Bugun tanaffus qilish yaxshiroq — baribir kirsangiz, riskni kamaytiring.`}
 const d=$('tdlg');if(d.showModal)d.showModal();else d.setAttribute('open','');
}
function dlgCalc(){
 const E=num($('tde').value),SL=num($('tdsl').value),sc=$('tdm').checked,spr=sc?num($('sspr').value)||0:0,msg=[];
 $('tddir').textContent=E>0&&SL>0&&E!==SL?`Yoʻnalish: ${SL<E?'BUY — SL kirishdan past':'SELL — SL kirishdan yuqori'}`:'Yoʻnalish SL qayerdaligiga qarab aniqlanadi.';
 if(E>0&&SL>0&&E!==SL&&DLG.sym===sym()){const c=calcL(E,SL,num($('tdt1').value),num($('tdt2').value),{rp:num($(sc?'srisk':'risk').value),add:spr});
  if(c.ok){if(!DLG.lotTouched)$('tdl').value=c.lot.toFixed(2);const lot=num($('tdl').value)||c.lot,risk=lot*(c.dist+spr)*c.vpl;msg.push(`Xavf: ${money(risk)} (${(risk/c.bal*100).toFixed(2)}%)`);if(c.rr1!=null)msg.push(`${$('tdpl').value?'Nishon':'TP1'} gacha 1:${c.rr1.toFixed(2)}`)}}
 {const pl=$('tdpl').value,T=num($('tdt1').value);if(pl&&E>0&&SL>0&&E!==SL&&T>0){const q=TREND.lockOf(SL<E?1:-1,E,T,DLG.sym,sprOf(),pl);if(q.lk!=null)msg.push(`Narx ${f(q.t1)} ga yetsa, SL ni ${f(q.lk)} ga suring`)}}
 $('tdmsg').innerHTML=msg.map(x=>`<span>${esc(x)}</span>`).join(' · ');
}
function dlgSave(){
 const E=num($('tde').value),SL=num($('tdsl').value),T=[num($('tdt1').value),num($('tdt2').value),num($('tdt3').value)],lot=num($('tdl').value),sc=$('tdm').checked,err=m=>{$('tdmsg').textContent=m};
 if(!(E>0&&SL>0))return err('Kirish narxi va stop-loss ni kiriting.');
 if(E===SL)return err('Stop-loss kirish narxiga teng boʻlmasligi kerak.');
 const dir=SL<E?'buy':'sell',s=dir==='buy'?1:-1;
 if(T[0]==null)return err('Kamida TP1 ni kiriting.');
 for(const[i,v]of T.entries())if(v!=null&&(v-E)*s<=0)return err(`TP${i+1} foyda tomonida boʻlishi kerak.`);
 if(!(lot>0))return err('Lotni kiriting.');
 const pl=$('tdpl').value||null,tg=(pl?T.slice(0,1):T).filter(v=>v!=null).sort((a,b)=>(a-b)*s);
 const pf=pl?(q=>({pl,be:0,om:TREND.K.om,t1:q.t1,lk:q.lk,t2:null,t3:tg[0]}))(TREND.lockOf(s,E,tg[0],DLG.sym,sprOf(),pl)):{t1:tg[0],t2:tg[1]??null,t3:tg[2]??null,pl:null,lk:null};   /* v56: reja — qulf narxi sizning kirishingizdan hisoblanadi */
 const lim=$('tdlim').checked;
 if(DLG.id){const t=S.trades.find(x=>x.id===DLG.id);if(t){const moved=t.fl&&(t.fl.be||t.fl.tp1);if(t.st==='pending'&&!lim)Object.assign(t,{st:'open',opened:Date.now()});else if(t.st==='open'&&lim&&!moved)Object.assign(t,{st:'pending',created:Date.now(),opened:Date.now()});Object.assign(t,{dir,e:E,sl:SL,...pf,lot,mode:sc?'scalp':'swing',slAt:Date.now()});if(!pl)delete t.be;if(!moved)t.sl0=SL;(t.log=t.log||[]).unshift({t:Date.now(),m:`Tahrirlandi: kirish ${f(E,t.dp)}, SL ${f(SL,t.dp)}.`})}}
 else{const I=ins();S.trades.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),sym:sym(),tds:tdSym(),c:!!I.c,mode:sc?'scalp':'swing',dir,e:E,sl0:SL,sl:SL,lot,vpl:vplNow(E),dp:dpOf(),created:Date.now(),opened:Date.now(),st:lim?'pending':'open',fl:{},part:0,real:0,om:LAB.HOLD[sc?'scalp':'swing'][1],...pf,sc:DLG.sc,model:DLG.model,log:[{t:Date.now(),m:lim?`Limit order kuzatilmoqda: narx ${f(E)} ga qaytsa savdo ochildi deb hisoblayman. SL va TP ni MT5 ning oʻzida ham qoʻying.`:'Kuzatuv boshlandi. Har bir muhim oʻzgarishda xabar beraman. SL va TP ni MT5 ning oʻzida ham qoʻying.'}]})}
 tSave();ensurePoll();dlgClose();renderTrades();marks();smarks();pump();
}

/* ---------- TradingView vidjetlari (boshqa domenda ochiladi — kalitlarga kira olmaydi) ---------- */
function ccode(){const m={USD:'us',EUR:'eu',GBP:'gb',JPY:'jp',AUD:'au',CAD:'ca',CHF:'ch',NZD:'nz',CNY:'cn'},set=new Set(['us']);for(const c of String(ins().cur||'').split(/[ ,]+/))if(m[c])set.add(m[c]);return[...set].join(',')}
const tzName=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'Etc/UTC'}catch{return'Etc/UTC'}};
function tvChartURL(iv){return 'https://s.tradingview.com/widgetembed/?'+new URLSearchParams({symbol:tvSym(),interval:iv||'15',theme:theme(),style:'1',locale:'en',timezone:tzName(),withdateranges:'1',hidesidetoolbar:'0',symboledit:'1',saveimage:'1',studies:'[]',hideideas:'1'}).toString()}
const TVW='https://www.tradingview-widget.com';
function tvWidgetURL(name,cfg,qs){const u=new URL(`${TVW}/embed-widget/${name}/`);for(const[k,v]of Object.entries(qs))u.searchParams.set(k,v);u.hash=encodeURIComponent(JSON.stringify(Object.assign({width:'100%',height:'100%',colorTheme:theme(),isTransparent:false,utm_source:location.hostname,utm_medium:'widget',utm_campaign:name},cfg)));return u.toString()}
function setSrc(el,u){if(el&&el.dataset.u!==u){el.dataset.u=u;el.src=u}}
/* TradingView’ning toʻliq grafigi (Advanced Chart): chapda chizish asboblari, yuqorida taymfreym/indikatorlar, kompyuterda oʻngda kuzatuv roʻyxati */
const TVIV={M1:'1',M5:'5',M15:'15',H1:'60',H4:'240',D1:'D'};
function tvAdvURL(iv){
 const wide=matchMedia('(min-width:1100px)').matches,lang=window.I18N?I18N.lang:'uz',loc=lang==='ru'?'ru':'en';
 const cfg={autosize:true,symbol:tvSym(),interval:iv,timezone:tzName(),theme:theme(),style:'1',locale:loc,withdateranges:true,hide_side_toolbar:false,allow_symbol_change:true,save_image:true,calendar:false,support_host:'https://www.tradingview.com'};
 if(wide){cfg.watchlist=Object.keys(INS).map(k=>INS[k].tv).filter(Boolean);cfg.details=true}
 return tvWidgetURL('advanced-chart',cfg,{locale:loc,v:[tvSym(),iv,theme(),wide?1:0].join('|')});
}
function renderTV(){
 if(S.tab==='grafik'&&S.view.g==='tv')setSrc($('tvc'),tvAdvURL(TVIV[S.ctf]||'15'));
 if(S.tab==='skalping'&&S.view.s==='tv')setSrc($('stv'),tvAdvURL(SC.tf==='M5'?'5':'1'));
 if(S.tab==='bugun'&&$('newsd').open){
  const ts=tvSym(),cc=ccode(),bare=ts.split(':').pop();
  setSrc($('tvcal'),tvWidgetURL('events',{importanceFilter:'0,1',countryFilter:cc},{locale:'en',v:theme()+'|'+cc}));
  setSrc($('tvnews'),ts?tvWidgetURL('timeline',{symbol:ts,displayMode:'regular'},{symbol:ts,v:theme()}):tvWidgetURL('timeline',{feedMode:'all_symbols',displayMode:'regular'},{v:theme()}));
  const na=$('tvnewsa');na.href=bare?`https://www.tradingview.com/symbols/${encodeURIComponent(bare)}/news/`:'https://www.tradingview.com/news/';na.textContent=(bare?bare+' boʻyicha barcha':'Barcha')+' yangiliklar TradingViewʼda ↗';
 }
}
function viewBtns(){for(const[seg,k]of[['gview','g'],['sview','s']])for(const b of $(seg).children)b.setAttribute('aria-pressed',String(b.dataset.v===S.view[k]))}
function applyView(){const g=S.view.g==='tv',v=S.view.s==='tv';$('chart').hidden=g;$('tvc').hidden=!g;$('gtools').hidden=g;$('tvnote').hidden=!g;$('schart').hidden=v;$('stv').hidden=!v;$('stvnote').hidden=!v;$('tvcd').hidden=!g;$('stvcd').hidden=!v;viewBtns();renderTV();if(window.CD)CD.now()}

/* ---------- umumiy: foiz, R, kun ---------- */
const pct=v=>v==null||!Number.isFinite(v)?'—':Math.round(v*100)+'%';
const rfm=v=>v==null||!Number.isFinite(v)?'—':(v>0.004?'+':v<-0.004?'−':'')+Math.abs(v).toFixed(2)+'R';
const dayStart=(d=new Date())=>{const x=new Date(d);x.setHours(0,0,0,0);return x.getTime()};
const WD=['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba'];
const GH=(()=>{const h=location.hostname.match(/^([^.]+)\.github\.io$/i),p=location.pathname.split('/').filter(Boolean)[0];return h&&p?h[1]+'/'+p:'primeta-design/Ai-trading-website'})();
async function tdSlot(){for(let k=0;k<120;k++){const now=Date.now();POLL.stamps=POLL.stamps.filter(t=>now-t<6e4);if(!POLL.busy&&POLL.stamps.length<7)return;await new Promise(r=>setTimeout(r,1000))}throw{code:'td',message:'Soʻrovlar navbati band — bir daqiqadan keyin qayta urinib koʻring.'}}
async function tdBars(s,iv,n){await tdSlot();POLL.busy=true;POLL.stamps.push(Date.now());tdCount();try{const r=await td('time_series',{symbol:s,interval:iv,outputsize:Math.max(30,Math.min(5000,Math.round(n))),timezone:'UTC'});return LAB.clean(objBars(Array.isArray(r.values)?r.values:[]),IVS[iv]||900,s)}finally{POLL.busy=false}}
const errText=e=>e&&e.code==='nokey'?'Twelve Data kaliti kerak.':e instanceof TypeError?'Twelve Data bilan aloqa yoʻq.':str(e&&e.message,160)||'Xato';

/* ---------- kunlik risk nazorati ---------- */
function jPL(r){if(Number.isFinite(r.pl))return r.pl;if(!Number.isFinite(r.R))return null;const v=+r.vpl,lot=+r.lot;if(v>0&&lot>0&&Number.isFinite(r.e)&&Number.isFinite(r.sl))return r.R*Math.abs(r.e-r.sl)*lot*v;return null}
function dayGuard(){
 const d0=dayStart(),rows=S.journal.filter(r=>(r.ct||r.t)>=d0&&['tp1','tp2','sl','be'].includes(r.res)&&(Number.isFinite(r.R)||Number.isFinite(r.pl))).sort((a,b)=>(b.ct||b.t)-(a.ct||a.t));
 const bal=num($('bal').value)||0,rp=num($('risk').value)||1,lim=num($('dlim').value)||3,mx=Math.max(1,Math.round(num($('dmax').value)||5)),sk=Math.max(1,Math.round(num($('dstk').value)||2));
 let netR=0,pl=0,plOk=true,streak=0;
 for(const r of rows){if(Number.isFinite(r.R))netR+=r.R;const v=jPL(r);if(v==null){plOk=false;pl+=(r.R||0)*bal*rp/100}else pl+=v}
 for(const r of rows){const x=Number.isFinite(r.R)?r.R:(r.pl>0?1:r.pl<0?-1:0);if(x<-.05)streak++;else if(x>.05)break}
 const lim$=bal*lim/100,loss=Math.max(0,-pl),used=lim$>0?loss/lim$:0,open=openTrades().length;
 const stop=used>=1||rows.length>=mx||streak>=sk,warn=!stop&&(used>=.6||rows.length>=mx-1||(sk>1&&streak===sk-1));
 const why=used>=1?`kunlik zarar limiti (${lim}%) tugadi`:rows.length>=mx?`bugun ${rows.length} ta savdo — limitingiz ${mx} ta`:streak>=sk?`ketma-ket ${streak} ta stop`:'';
 return{n:rows.length,netR,pl,plOk,streak,lim,lim$,loss,used,mx,sk,stop,warn,why,open};
}
function renderDay(){
 if(!$('day'))return;const g=dayGuard();
 $('dayst').textContent=g.stop?'Toʻxtang':g.warn?'Ehtiyot':'Normal';$('dayst').className='pill '+(g.stop?'bad':g.warn?'wn':'on');
 $('dayr').textContent=rfm(g.netR);$('dayr').className='n '+(g.netR>.005?'buy':g.netR<-.005?'sell':'');
 $('dayp').textContent=g.n?(g.plOk?'':'≈ ')+money(g.pl):'yopilgan savdo yoʻq';
 $('dayn').textContent=`${g.n}/${g.mx}`;$('days').textContent=g.streak?`ketma-ket ${g.streak} ta stop`:g.open?`${g.open} ta ochiq`:'savdo';
 $('dayl').textContent=money(g.lim$);$('dayu').textContent=`${Math.round(Math.min(1,g.used)*100)}% ishlatildi`;
 const m=$('daym');m.style.width=Math.min(100,Math.round(g.used*100))+'%';m.className=g.stop?'bad':g.warn?'wn':'';
 $('daytx').textContent=g.stop?`Bugun yetarli: ${g.why}. Yangi savdo ochmang — ertaga toza bosh bilan davom eting.`:g.warn?'Limitga yaqinlashdingiz — keyingi savdoni faqat eng kuchli setapda oching.':`Qoida: kuniga koʻpi bilan ${money(g.lim$)} zarar, ${g.mx} ta savdo, ketma-ket ${g.sk} ta stopdan keyin tanaffus. ⚙ Sozlamada oʻzgartiriladi.`;
}

/* ---------- robot statistikasi: har setap virtual savdo sifatida sinaladi ---------- */
const RS={recs:[],dirty:false,seen:0};
function rsLoad(){const a=LS.get('rstat');RS.recs=Array.isArray(a)?a.filter(r=>r&&r.key&&r.dir&&Number.isFinite(r.t)):[]}
function rsSave(){if(!RS.dirty)return;RS.dirty=false;if(RS.recs.length>1000)RS.recs=RS.recs.slice(-1000);LS.set('rstat',RS.recs);if(S.tab==='jurnal'&&S.jv==='robot')renderRS()}
function rsAdd(o){
 const key=o.src+'|'+o.sym+'|'+o.key;let r=RS.recs.find(x=>x.key===key);
 if(r){if(r.st==='pending'&&o.sc!=null&&o.sc>(r.scm==null?-1:r.scm)){r.scm=o.sc;RS.dirty=true}return r}
 r=LAB.mkRec(Object.assign({},o,{key}));RS.recs.push(r);RS.dirty=true;return r;
}
/* v51: trend (Day, oltin) signali. Server rejimida uni server yozadi (brain.js trendRun); serversiz nusxada — shu brauzer. Bir vaqtda bitta savdo, 30 daqiqa tanaffus. */
function rsTrend(k,tds,A,sc){
 if(SRV||!A||A.rec||A.dir==='none'||A.st==null||!tds||LAB.sessAt(new Date(),!!(INS[k]||{}).c,k).closed)return;
 const now=Date.now();if(RS.recs.some(r=>r.eng==='trend'&&r.pl&&r.sym===k&&(r.st!=='closed'||now-r.t<TREND.K.cool*6e4)))return;
 rsAdd({src:'intra',eng:'trend',key:A.dir+'|'+A.st,sym:k,tds,dir:A.dir,e:A.me,market:true,sl:A.sl,t1:A.t1,t2:A.t2,t3:A.t3,sc,t:now,model:A.model,dp:INS[k]?INS[k].dp:dpOf(),kz:sess().kz,...TREND.recO(A)});
 rsSave();
}
function rsRun(){
 const now=Date.now();
 for(const r of RS.recs){
  if(r.st==='closed'||!r.tds)continue;
  const sc=r.mode==='scalp',tr=r.eng==='trend',m=CACHE[r.tds+'|'+(sc?'M1':tr?'M5':'M15')],m15=tr?CACHE[r.tds+'|M15']:null;
  if(!m||!m.bars||m.bars.length<5||now-m.at>(sc?3:20)*6e4)continue;
  const from=r.lt?r.lt*1000:r.created;
  if(m.bars[0].t*1000>from){r.st='closed';r.res='nodata';r.xt=now;RS.dirty=true;continue}
  if(LAB.advance(r,m.bars,{tf:sc?60:tr?300:900,sb:sc?SCALP.agg(m.bars,5):tr?(m15&&m15.bars)||m.bars:m.bars,stf:sc?'M5':'M15',now}))RS.dirty=true;
 }
 rsSave();
}
/* v56: rejali signal natijasi pipsda (spred ayirilgan), eski yozuvlar R da */
const pipTxt=r=>{const v=LAB.pipsNet(r);return(v>=0?'+':'−')+Math.round(Math.abs(v))+' pips'};
const resTxt=r=>r.pl&&r.st==='closed'&&r.R!=null?pipTxt(r):r.st==='pending'?'kirish kutilmoqda':r.st==='open'?'ochiq':r.res==='skip'?'kirilmadi — narx qaytmadi':r.res==='exp'?'kirilmadi — eskirdi':r.res==='nodata'?'maʼlumot yetmadi':rfm(r.R)+(r.res==='time'?' · vaqt':r.fl&&r.fl.tp1?' · TP1 ✓':'');
const resCls=r=>r.st!=='closed'||r.R==null?'mute':r.R>.05?'buy':r.R<-.05?'sell':'';

/* natija egri chizigʻi (bitta qator, 0R chizigʻi, oxirgi qiymat yozuvi, sensorli koʻrsatkich) */
const pTx=v=>(v>=0?'+':'−')+Math.round(Math.abs(v))+' pips';
function curveSVG(pts,unit,w){
 if(!pts||pts.length<2)return'';
 const W=w||(innerWidth<600?360:640),H=170,pl=6,pr=66,pt=12,pb=14,ys=pts.map(p=>p[1]),mn=Math.min(0,...ys),mx=Math.max(0,...ys),sp=(mx-mn)||1,n=pts.length;
 const X=i=>pl+(W-pl-pr)*(i/(n-1)),Y=v=>pt+(H-pt-pb)*(1-(v-mn)/sp),fm=v=>unit==='$'?money(v):unit==='p'?pTx(v):rfm(v);
 const d=pts.map((p,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(p[1]).toFixed(1)).join(' '),last=ys[n-1],y0=Y(0),yl=Y(last);
 return `<figure class="eqw"><svg class="eq" viewBox="0 0 ${W} ${H}" role="img" aria-label="Natija egri chizigʻi: ${n} ta savdo, oxiri ${esc(fm(last))}" data-u="${unit||'R'}" data-p="${esc(JSON.stringify(pts.map(p=>[Math.round(p[0]/6e4),p[1]])))}">
<line class="z" x1="${pl}" x2="${W-pr}" y1="${y0.toFixed(1)}" y2="${y0.toFixed(1)}"/>${Math.abs(y0-yl)>14?`<text class="ax" x="${W-pr+8}" y="${(y0+4).toFixed(1)}">0</text>`:''}
<path class="ln" d="${d}"/><circle class="dot" cx="${X(n-1).toFixed(1)}" cy="${yl.toFixed(1)}" r="4"/><text class="lb" x="${W-pr+8}" y="${(yl+4).toFixed(1)}">${esc(unit==='p'?fm(last).replace(' pips',''):fm(last))}</text>
<g class="hv" style="display:none"><line class="cx" x1="0" x2="0" y1="${pt}" y2="${H-pb}"/><circle class="dot" r="5" cx="0" cy="0"/></g>
<rect class="hit" x="${pl}" y="0" width="${W-pl-pr}" height="${H}"/></svg><figcaption class="eqt mute" aria-live="polite">Barmoq yoki sichqonchani chiziq ustida yuring — har savdodan keyingi natija.</figcaption></figure>`;
}
function eqHover(e){
 const sv=e.target.closest&&e.target.closest('svg.eq');if(!sv)return;
 let P;try{P=JSON.parse(sv.dataset.p)}catch{return}if(!P||P.length<2)return;
 const vb=sv.viewBox.baseVal,r=sv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*vb.width,W=vb.width,pl=6,pr=66,n=P.length;
 const i=Math.max(0,Math.min(n-1,Math.round((x-pl)/(W-pl-pr)*(n-1)))),hv=sv.querySelector('.hv'),ys=P.map(p=>p[1]),mn=Math.min(0,...ys),mx=Math.max(0,...ys),sp=(mx-mn)||1;
 const X=pl+(W-pl-pr)*(i/(n-1)),Y=12+(vb.height-26)*(1-(P[i][1]-mn)/sp);
 hv.style.display='';hv.querySelector('line').setAttribute('x1',X);hv.querySelector('line').setAttribute('x2',X);hv.querySelector('circle').setAttribute('cx',X);hv.querySelector('circle').setAttribute('cy',Y);
 const cap=sv.parentElement.querySelector('.eqt');if(cap)cap.textContent=`${i+1}-savdo · ${dt(P[i][0]*6e4)} · jami ${sv.dataset.u==='$'?money(P[i][1]):sv.dataset.u==='p'?pTx(P[i][1]):rfm(P[i][1])}`;
}
function statsHTML(sm,recs,o){
 const a=sm.all;if(!a.n)return `<p class="mute">${esc(o.empty)}</p>`;
 const tile=(l,v,s,cl)=>`<div class="tile"><span class="mute">${esc(l)}</span><b class="n ${cl||''}">${esc(v)}</b><span class="mute">${esc(s)}</span></div>`;
 const tiles=`<div class="tiles">${tile('Signallar',String(a.n),`${a.done} tasi yopildi`)}${tile('Yutuq',pct(a.win),a.done?(a.base!=null?`tasodifiy kirishda ≈${pct(a.base)}`:`${a.done} ta savdodan`):'hali savdo yopilmadi')}${tile('Oʻrtacha natija',a.done?`${a.pips>=0?'+':'−'}${Math.abs(a.pips/a.done).toFixed(1)} pips`:'—',`har bir savdoga · ${rfm(a.avg)}`,a.avg>.004?'buy':a.avg<-.004?'sell':'')}${tile('Jami',a.done?`${a.pips>=0?'+':'−'}${Math.round(Math.abs(a.pips))} pips`:'—',`${rfm(a.sum)} · eng katta pasayish −${sm.dd.toFixed(2)}R`,a.sum>.004?'buy':a.sum<-.004?'sell':'')}</div>`;
 const tb=(title,obj,order,lab)=>{const ks=order.filter(k=>obj[k]);if(!ks.length)return'';return `<div class="brk"><h3>${esc(title)}</h3><table class="st"><thead><tr><th scope="col"><span class="sr">Guruh</span></th><th scope="col">Savdo</th><th scope="col">Yutuq</th><th scope="col">Oʻrtacha</th></tr></thead><tbody>${ks.map(k=>{const g=obj[k];return `<tr><th scope="row">${esc(lab(k))}</th><td>${g.done}</td><td>${pct(g.win)}</td><td class="${g.avg>.004?'buy':g.avg<-.004?'sell':''}">${rfm(g.avg)}</td></tr>`}).join('')}</tbody></table></div>`};
 const pp=x=>x<.01?'1% dan kam':Math.round(x*100)+'%';
 const guide=a.done>=10?(()=>{const L=[];
  if(a.base!=null)L.push(`Yutuq ${pct(a.win)}. Tasodifiy kirishda ham ≈${pct(a.base)} boʻlardi — haqiqiy afzallik: oʻrtacha ${rfm(a.avg)} savdoga.`);
  if(sm.streak)L.push(`Tarixda ketma-ket eng koʻp ${sm.streak} ta zarar boʻlgan. Kelajakda bundan uzunroq seriya ham boʻlishi mumkin.`);
  if(sm.cs>0)L.push(`Spred (xarajat) ayirilgan: −${sm.cs.toFixed(2)}R. Komissiya, sirpanish va yangiliklar hisobga olinmagan.`);
  if(a.p!=null)L.push(a.avg<=0?'Hozircha afzallik yoʻq: oʻrtacha natija nol yoki manfiy.':a.p<.05&&a.done>=100?`Natija tasodif boʻlishi ehtimoli ${pp(a.p)} — statistik jihatdan ishonchli. Bu kelajakni kafolatlamaydi.`:`Natija tasodif boʻlishi ehtimoli ${pp(a.p)} — hali ishonchli emas (ishonch uchun 100+ savdo va 5% dan past kerak).`);
  return L.length?`<div class="rdg"><h3>Natijani toʻgʻri oʻqish</h3><ul>${L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''})():'';
 const note=a.done<30?`<p class="tag">Hali kam: ${a.done} ta yopilgan savdo. 30–50 tadan keyin xulosa qiling — bitta yaxshi yoki yomon kun natijani buzib koʻrsatadi.</p>`:'';
 const list=recs.slice().sort((x,y)=>y.t-x.t).slice(0,o.list||12).map(r=>`<li><span class="mute">${esc(dt(r.t))}</span><b class="${r.dir}">${esc(r.sym)} ${D(r.dir)}</b><span class="mute">${isLv(r)?'⭐ '+fL(r.L):r.pl&&PLT[r.pl]?PLT[r.pl][0]:r.src==='scalp'?'skalp':''}</span><span class="${resCls(r)}">${esc(resTxt(r))}</span></li>`).join('');
 return tiles+note+curveSVG(sm.curve,'R')+guide+`<div class="brkg">${tb('Signal turi boʻyicha',sm.byG||{},['gl','gn'],k=>k==='gl'?'⭐ Kuchli: $100 daraja':'Oddiy: zona')}${tb('Sessiya boʻyicha',sm.byS,['as','lo','ny','x'],k=>LAB.SES[k])}</div>`+(list?`<h3 class="lh">Oxirgi setaplar</h3><ul class="rlist">${list}</ul>`:'');
}
function renderRS(){
 if(!$('rsout'))return;
 if(SRV){$('rsclr').hidden=true;if(!SGL.recs||Date.now()-SGL.rat>6e4){SGL.rat=Date.now();auCall('recs').then(r=>{if(r&&r.ok){SGL.recs=r.recs;renderRS()}}).catch(()=>{});if(!SGL.recs){$('rsout').innerHTML='<p class="mute">Server maʼlumoti yuklanmoqda…</p>';return}}}
 const per=S.rsper||'30',src=S.rssrc||'all',from=per==='all'?0:Date.now()-(+per)*864e5;
 const recs=LAB.counted(SRV?SGL.recs:RS.recs).filter(r=>r.t>=from&&r.res!=='nodata'&&(src==='all'||r.src===src));
 $('rsout').innerHTML=statsHTML(LAB.summary(recs),recs,{empty:'Hali signal yoʻq. Kuzatuv yoqilgan boʻlsa, har signal shu yerga oʻzi tushadi va natijasi kuzatiladi.',src:src==='all'});
 for(const b of $('rsper').children)b.setAttribute('aria-pressed',String(b.dataset.v===per));
 for(const b of $('rssrc').children)b.setAttribute('aria-pressed',String(b.dataset.v===src));
}

/* ---------- backtest (Web Workerʼda) ---------- */
const BT={w:null,busy:false,res:null};
const BTN={intra:[1000,2500,5000],scalp:[1500,3000,5000],trend:[2500,5000]};
/* serverda (OANDA/Bitstamp) uzunroq tarix: kichik namuna aldaydi — 2 kunlik natija tasodif boʻlishi mumkin */
const BTNL={intra:[12000,24000],scalp:[14000,28000],trend:[15000,30000]};
/* v51: oltinda Day robotining oʻzi M5 da ishlaydi (trend.js) — tarix ham M5 shamlarda */
const btK=()=>'trend';   /* v56: faqat oltin signali */
/* davr yorligʻi: shamlar sonidan haqiqiy muddat. Kripto — 24/7; forex va metall — kuniga ~23 soat, haftasiga 5 kun (shuning uchun 24 000 ta M15 sham ≈ 12 oy, 8 oy emas) */
function btLbl(k,n,cr){const tf=k==='scalp'?1:k==='trend'?5:15,td=n*tf/(cr?1440:1380),cal=cr?td:td*7/5,nf=x=>String(x).replace('.',','),r5=x=>Math.round(x*2)/2;
 const t=cal<10?`${nf(r5(td))} kun`:cal<75?`${Math.max(1,Math.round(cal/7))} hafta`:`${Math.max(1,Math.round(cal/30.4))} oy`;
 return `≈ ${t} (${n>=10000?String(n).replace(/\B(?=(\d{3})+$)/g,' '):n} sham)`}
async function tdHist(s,iv,n){if(n<=5000||!SRV)return tdBars(s,iv,Math.min(n,5000));const r=await td('history',{symbol:s,interval:iv,outputsize:Math.round(n)});return LAB.clean(objBars(Array.isArray(r.values)?r.values:[]),IVS[iv]||900,s)}
function btOpts(){const k=btK(),sel=$('btn'),cur=+sel.value,cr=!!ins().c,L=BTN[k].concat(SRV&&SGL.eng&&(SGL.eng.free||[]).includes(sym())?BTNL[k]:[]).map(n=>[n,btLbl(k,n,cr)]);sel.innerHTML=L.map(([v,l])=>`<option value="${v}"${v===cur?' selected':''}>${l}</option>`).join('');if(!L.some(([v])=>v===cur))sel.value=String(L[1][0]);for(const b of $('btk').children){b.setAttribute('aria-pressed',String(b.dataset.v===(S.btk||'intra')));if(b.dataset.v==='intra')b.textContent=isTr()?'Day trade · M5':'Intraday · M15'}}
function btUi(){$('btgo').hidden=BT.busy;$('btx').hidden=!BT.busy;$('btp').hidden=!BT.busy}
function btStop(m){if(BT.w){BT.w.terminate();BT.w=null}BT.busy=false;btUi();if(m)$('bts').textContent=m}
async function btRun(){
 if(BT.busy)return;
 const kind=btK(),n=+$('btn').value||2500,s=tdSym(),k=sym(),I=ins();
 if(!KEY.get('td')){$('bts').textContent='Avval Twelve Data kalitini ulang (Asosiy tab).';return}
 if(!s){$('bts').textContent='Bu instrument uchun Twelve Data maʼlumoti yoʻq.';return}
 if(!window.Worker){$('bts').textContent='Bu brauzer fon hisobini qoʻllamaydi.';return}
 BT.busy=true;btUi();$('btp').value=0;$('bts').textContent='Shamlar yuklanmoqda ('+srcName()+')…';
 try{
  const d={};
  if(kind==='trend'){d.M5=await tdHist(s,'5min',n);d.M15=await tdHist(s,'15min',Math.ceil(n/3)+120);d.H1=await tdHist(s,'1h',Math.ceil(n/12)+320);d.H4=await tdHist(s,'4h',Math.ceil(n/48)+220);d.D1=await tdBars(s,'1day',Math.min(5000,Math.ceil(n/200)+320))}
  else if(kind==='intra'){d.M15=await tdHist(s,'15min',n);d.H1=await tdHist(s,'1h',Math.ceil(n/4)+320);d.H4=await tdHist(s,'4h',Math.ceil(n/16)+220)}
  else{d.M1=await tdHist(s,'1min',n);d.M15=await tdHist(s,'15min',Math.ceil(n/15)+320)}
  const main=kind==='trend'?d.M5:kind==='intra'?d.M15:d.M1;if(!BT.busy)return;
  if(!main||main.length<400){btStop('Maʼlumot yetarli emas (kamida 400 ta sham kerak).');return}
  $('bts').textContent='Robot oʻtgan shamlarda qadam-baqadam yurmoqda…';
  BT.w=new Worker('assets/bt.js?v=62');
  BT.w.onmessage=e=>{const m=e.data||{};
   if(m.p!=null){$('btp').value=m.p;$('bts').textContent=`Hisoblanmoqda… ${Math.round(m.p*100)}%`;return}
   if(m.err){btStop('Backtest xatosi: '+str(m.err,160));return}
   if(m.done){BT.res={kind,sym:k,bars:m.bars||main.length,cmp:m.cmp||null,from:main[0].t*1000,to:main[main.length-1].t*1000,t:Date.now(),spr:sprOf(),pl:planNow(),recs:m.recs};LS.set('bt',BT.res);btStop('');$('bts').textContent=`Tayyor · ${hm(Date.now())}`;renderBT()}};
  BT.w.onerror=()=>btStop('Backtest ishga tushmadi — sahifani yangilang.');
  BT.w.postMessage({kind,data:d,o:{dp:I.dp!=null&&$('sym').value!=='CUSTOM'?I.dp:dpOf(),rn:rnOf(main[main.length-1].c),spread:kind==='intra'?0:sprOf(),sym:k,crypto:!!I.c,pl:planNow()}});
 }catch(e){btStop('Maʼlumot olinmadi: '+errText(e))}
}
function renderBT(){
 const el=$('btout');if(!el)return;const R=BT.res||(BT.res=LS.get('bt'));
 if(!R||!Array.isArray(R.recs)){el.innerHTML='';return}
 el.innerHTML=`<p class="mute">${esc(R.sym)} · ${R.pl&&PLT[R.pl]?'Oltin signali · '+PLT[R.pl][0]:'Oldingi versiya natijasi'} · ${esc(dtY(R.from))} — ${esc(dtY(R.to))} · ${R.bars} ta sham${R.kind!=='intra'&&R.spr?` · spred ${R.spr}`:''}</p>`+(R.cmp&&R.cmp.all?(()=>{const N=LAB.summary(R.recs),sR=x=>(x>=0?'+':'−')+Math.abs(+x||0).toFixed(2)+'R';return `<p class="tag bcmp">Taqqoslash, xuddi shu shamlarda: <b>yangi himoyalangan darajalar</b> — ${N.all.done} savdo, ${sR(N.all.sum)}, eng katta pasayish −${N.dd}R · <b>eski struktura darajalari</b> — ${R.cmp.all.done} savdo, ${sR(R.cmp.all.sum)}, eng katta pasayish −${R.cmp.dd}R. Dam olish kunlaridagi “tekis” shamlar hisobga olinmaydi.</p>`})():'')+statsHTML(LAB.summary(R.recs),R.recs,{empty:'Bu davrda robot birorta ham signal bermadi. Uzunroq davrni tanlang.',list:20,src:false});
}

/* ---------- v56: foydani olish rejasi (Sozlama) ---------- */
function renderPlanCfg(){
 const el=$('plo');if(!el)return;const cur=planNow(),own=!SRV||AU.role==='owner',P=LAB.PLST;
 const h=Object.keys(PLT).map(k=>`<button type="button" role="radio" aria-checked="${k===cur}" data-pl="${k}"${own&&(!SRV||SGL.eng)?'':' disabled'}><b>${PLT[k][0]}</b><span>${PLT[k][1]}.</span><small>⭐ Kuchli: 100 tadan ≈${Math.round(LAB.PLSL[k].g)} tasi foydada, oʻrtacha +${LAB.PLSL[k].avg} pips</small><small>Oddiy: 100 tadan ≈${Math.round(P[k].g)} tasi foydada, oʻrtacha +${P[k].avg} pips</small></button>`).join('');
 if(el.innerHTML!==h)el.innerHTML=h;if(!own)$('plst').textContent='Rejani sayt egasi tanlaydi.';
 const t=$('plhow');if(t){const r=plHow();if(t.innerHTML!==r)t.innerHTML=r}
}
/* ---------- bugungi reja ---------- */
function renderPlan(){
 const el=$('plbody');if(!el)return;const A=S.auto&&S.auto.sym===sym()?S.auto:null,k=sym();$('plsym').textContent=k;
 if(!A){el.innerHTML=`<p class="mute">${!KEY.get('td')?'Twelve Data kaliti ulangach, bugungi reja shu yerda tuziladi.':S.liveOn?'Robot maʼlumot yuklayapti — reja shu yerda chiqadi.':'Kuzatuvni yoqsangiz, bugungi reja (trend, muhim darajalar, sessiyalar) shu yerda tuziladi.'}</p>`;return}
 const tr=tf=>{const e=(A.structure||[]).filter(x=>x.tf===tf).pop();return e?e.dir:'range'},arr=d=>d==='bullish'?'↑ oʻsish':d==='bearish'?'↓ tushish':'↔ aniq emas',cl=d=>d==='bullish'?'buy':d==='bearish'?'sell':'';
 const h4=tr('H4'),h1=tr('H1');
 const bias=h4===h1&&h4!=='range'?`Bugungi yoʻnalish: ${h4==='bullish'?'BUY':'SELL'} ustun — H4 va H1 bir tomonda. Teskari setaplarni oʻtkazib yuboring.`:'Yoʻnalish aniq emas — H4 va H1 turlicha. Faqat eng kuchli setapni oling yoki kuting.';
 const NM={'PDH':'Kechagi high','PDL':'Kechagi low','Asia H':'Osiyo high','Asia L':'Osiyo low'};
 const L=(A.liq||[]).filter(q=>NM[q.kind]).map(q=>`<li><span>${NM[q.kind]}</span><b>${f(q.price)}</b><span class="mute">${q.swept?'olingan ✓':'olinmagan'}</span></li>`).join('');
 const r=A.range,pos=r&&r.high>r.low?(A.price-r.low)/(r.high-r.low):null;
 const tl=(a,b)=>{const x=LAB.nyToday(a),y=LAB.nyToday(b);return x&&y?`${hm(x)}–${hm(y)}`:'—'};
 const F0=k===sym()?curF():S.F,d0=dayStart(),ev=F0&&F0.sym===k&&Array.isArray(F0.events)?F0.events.filter(e=>e.imp==='high'&&e.t>=d0&&e.t<d0+864e5):null;
 const news=ev?(ev.length?ev.map(e=>`<li><span>${esc(hm(e.t))}</span><b>${esc(e.cur)}</b><span>${esc(e.title)}</span></li>`).join(''):'<li class="mute">Bugun muhim yangilik yoʻq.</li>'):'<li class="mute">«AI tahlil» tabida Claude bilan yangilang yoki pastdagi taqvimni oching.</li>';
 el.innerHTML=`<p class="bias">${esc(bias)}</p><div class="plg">
<div><h3>Trend</h3><ul class="plist">${['H4','H1','M15'].map(t=>`<li><span>${t}</span><b class="${cl(tr(t))}">${arr(tr(t))}</b></li>`).join('')}</ul></div>
<div><h3>Muhim darajalar</h3><ul class="plist">${L||'<li class="mute">Hali hisoblanmadi</li>'}</ul>${pos!=null?`<p class="mute">Narx kunlik diapazonning ${Math.round(pos*100)}% qismida — ${pos>.5?'premium (sotish uchun qulayroq)':'discount (sotib olish uchun qulayroq)'}.</p>`:''}</div>
<div><h3>Sessiyalar (sizning vaqtingiz)</h3><ul class="plist"><li><span>London KZ</span><b>${tl(120,300)}</b></li><li><span>New York KZ</span><b>${tl(420,600)}</b></li></ul></div>
<div><h3>Muhim yangiliklar</h3><ul class="plist">${news}</ul></div></div>
${A.dir!=='none'&&recShut(A)?`<p class="mute">Robot: oxirgi ${D(A.dir)} setap yopildi — ${esc(recTxt(A.rec))}. Yangi setap kutilmoqda.</p>`:A.dir!=='none'?`<p>Robot: <b class="${A.dir}">${D(A.dir)}</b> — kirish ${f(A.me)}, SL ${f(A.sl)}, nishon ${f(A.t3!=null?A.t3:A.t1)}.</p>`:`<p class="mute"><span>Robot:</span> <span>${esc(A.wait||'hozir setap yoʻq.')}</span></p>`}`;
}

/* ---------- jurnal tahlili va MT5 import ---------- */
const jVal=r=>Number.isFinite(r.R)?r.R:Number.isFinite(r.pl)?r.pl:0;
function jAgg(a){const R=a.filter(r=>Number.isFinite(r.R)),pl=a.map(jPL).filter(Number.isFinite),w=a.filter(r=>jVal(r)>.05).length;return{n:a.length,win:a.length?w/a.length:null,sumR:R.reduce((s,r)=>s+r.R,0),nR:R.length,pl:pl.reduce((s,v)=>s+v,0),npl:pl.length}}
function renderJA(){
 const el=$('jan');if(!el)return;
 const cl=S.journal.filter(r=>['tp1','tp2','sl','be'].includes(r.res)&&(Number.isFinite(r.R)||Number.isFinite(r.pl))).sort((a,b)=>(a.ct||a.t)-(b.ct||b.t));
 if(cl.length<2){el.innerHTML='';return}
 const usePL=cl.filter(r=>Number.isFinite(jPL(r))).length>=cl.length*.8;let eq=0;
 const pts=cl.map(r=>{eq+=usePL?(jPL(r)||0):(Number.isFinite(r.R)?r.R:0);return[r.ct||r.t,+eq.toFixed(2)]});
 const grp=fn=>{const m={};for(const r of cl){const k=fn(r);(m[k]=m[k]||[]).push(r)}return m};
 const tb=(title,m,order,lab)=>{const ks=order.filter(k=>m[k]);if(!ks.length)return'';return `<div class="brk"><h3>${esc(title)}</h3><table class="st"><thead><tr><th scope="col"><span class="sr">Guruh</span></th><th scope="col">Savdo</th><th scope="col">Yutuq</th><th scope="col">${usePL?'Natija':'Jami R'}</th></tr></thead><tbody>${ks.map(k=>{const g=jAgg(m[k]),v=usePL?g.pl:g.sumR;return `<tr><th scope="row">${esc(lab(k))}</th><td>${g.n}</td><td>${pct(g.win)}</td><td class="${v>0.004?'buy':v<-0.004?'sell':''}">${usePL?money(v):rfm(v)}</td></tr>`}).join('')}</tbody></table></div>`};
 const typ=r=>r.src==='mt5'?'mt5':r.mode==='scalp'?'scalp':r.src==='track'||r.mode==='swing'?'intra':'qol';
 el.innerHTML=`<h3 class="lh">Balans egri chizigʻi</h3>`+curveSVG(pts,usePL?'$':'R')+`<div class="brkg">${tb('Sessiya boʻyicha',grp(r=>LAB.sesKey(r.t)),['as','lo','ny','x'],k=>LAB.SES[k])}${tb('Hafta kuni boʻyicha',grp(r=>new Date(r.t).getDay()),[1,2,3,4,5,6,0].map(String),k=>WD[+k])}${tb('Turi boʻyicha',grp(typ),['intra','scalp','qol','mt5'],k=>({intra:'Intraday',scalp:'Skalp',qol:'Qoʻlda',mt5:'MT5 import'})[k])}${tb('Yoʻnalish boʻyicha',grp(r=>r.dir),['buy','sell'],k=>D(k))}</div>`;
}
function mt5Key(s){s=String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');let best=null;for(const k of Object.keys(INS))if(k!=='CUSTOM'&&s.startsWith(k)&&(!best||k.length>best.length))best=k;return best}
function mt5Parse(txt){
 const doc=new DOMParser().parseFromString(txt,'text/html'),rows=[...doc.querySelectorAll('tr')];
 const cellsOf=tr=>{const o=[];for(const c of tr.children){if(!/^(TD|TH)$/.test(c.tagName))continue;if(c.classList.contains('hidden')||(c.getAttribute('style')||'').replace(/\s/g,'').includes('display:none'))continue;const t=c.textContent.replace(/\s+/g,' ').trim(),n=Math.max(1,+c.getAttribute('colspan')||1);o.push(t);for(let i=1;i<n;i++)o.push('')}return o};
 const low=a=>a.map(x=>x.toLowerCase());
 const hi=rows.findIndex(tr=>{const c=low(cellsOf(tr));return c.some(x=>x==='symbol'||x==='символ')&&c.some(x=>x==='profit'||x==='прибыль')&&c.some(x=>/^s\s*\/\s*l$/.test(x))});
 if(hi<0)return null;
 const h=low(cellsOf(rows[hi])),ix=(names,nth=0)=>{let k=-1;for(let i=0;i<h.length;i++)if(names.includes(h[i])){if(nth--===0){k=i;break}}return k};
 const I={t1:ix(['time','время']),pos:ix(['position','позиция']),sym:ix(['symbol','символ']),type:ix(['type','тип']),vol:ix(['volume','объем','объём']),p1:ix(['price','цена']),sl:h.findIndex(x=>/^s\s*\/\s*l$/.test(x)),tp:h.findIndex(x=>/^t\s*\/\s*p$/.test(x)),t2:ix(['time','время'],1),p2:ix(['price','цена'],1),com:ix(['commission','комиссия']),sw:ix(['swap','своп']),pr:ix(['profit','прибыль'])};
 if([I.t1,I.sym,I.type,I.vol,I.p1,I.p2,I.pr].some(v=>v<0))return null;
 const nm=v=>{const x=parseFloat(String(v||'').replace(/\s/g,'').replace(',','.'));return Number.isFinite(x)?x:null};
 const tm=v=>{const m=String(v||'').match(/(\d{4})\.(\d{2})\.(\d{2})\s+(\d{2}):(\d{2})(?::(\d{2}))?/);return m?Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+(m[6]||0)):null};
 const out=[];
 for(let i=hi+1;i<rows.length;i++){
  const c=cellsOf(rows[i]);if(c.length<8){if(out.length)break;continue}
  const lc=low(c);if(lc.some(x=>x==='symbol'||x==='символ'))break;
  const type=lc[I.type];if(type!=='buy'&&type!=='sell')continue;
  const e=nm(c[I.p1]),x=nm(c[I.p2]),lot=nm(c[I.vol]),t=tm(c[I.t1]),ct=tm(c[I.t2]);if(!(e>0&&x>0&&lot>0&&t))continue;
  out.push({pos:I.pos>=0?c[I.pos]:'',sym:c[I.sym],dir:type,lot,e,x,sl:I.sl>=0?nm(c[I.sl]):null,tp:I.tp>=0?nm(c[I.tp]):null,t,ct:ct||t,pl:(nm(c[I.pr])||0)+(I.com>=0?nm(c[I.com])||0:0)+(I.sw>=0?nm(c[I.sw])||0:0)});
 }
 return out;
}
async function mt5Import(file){
 const u8=new Uint8Array(await file.arrayBuffer());let txt;
 if(u8[0]===0xFF&&u8[1]===0xFE)txt=new TextDecoder('utf-16le').decode(u8.subarray(2));
 else if(u8[0]===0xFE&&u8[1]===0xFF)txt=new TextDecoder('utf-16be').decode(u8.subarray(2));
 else{txt=new TextDecoder('utf-8').decode(u8);if((txt.match(/\u0000/g)||[]).length>txt.length/4)txt=new TextDecoder('utf-16le').decode(u8)}
 const P=mt5Parse(txt);
 if(!P)return'Bu MT5 hisobotiga oʻxshamadi. MT5 da: «Tarix» (History) → oʻng tugma → «Hisobot» (Report) → HTML sifatida saqlang.';
 if(!P.length)return'Hisobotda yopilgan pozitsiya topilmadi.';
 const ids=new Set(S.journal.map(r=>r.id));let n=0;
 for(const p of P){
  const id='mt5-'+(p.pos||p.t+'-'+p.sym+'-'+p.e);if(ids.has(id))continue;
  const k=mt5Key(p.sym),s=p.dir==='buy'?1:-1,R=p.sl>0&&Math.abs(p.e-p.sl)>0&&(p.e-p.sl)*s>0?+((p.x-p.e)*s/Math.abs(p.e-p.sl)).toFixed(2):null;
  const res=R!=null?(R>.05?'tp1':R<-.05?'sl':'be'):(p.pl>0?'tp1':p.pl<0?'sl':'be');
  S.journal.push({id,mt:Date.now(),t:p.t,ct:p.ct,sym:k||String(p.sym).slice(0,20),dir:p.dir,sc:null,src:'mt5',mode:'mt5',e:p.e,sl:p.sl||null,t1:p.tp||null,t2:null,lot:+p.lot.toFixed(2),rr1:null,rr2:null,res,R,pl:+p.pl.toFixed(2),dp:k?INS[k].dp:2,x:p.x});ids.add(id);n++;
 }
 S.journal.sort((a,b)=>b.t-a.t);jSave();renderJ();
 return n?`${n} ta MT5 savdosi qoʻshildi${P.length>n?` (${P.length-n} tasi avval qoʻshilgan)`:''}.`:'Hammasi avval qoʻshilgan.';
}

/* ---------- mashq (trenajor): oʻtgan shamlarni birma-bir ochish ---------- */
const DR={tf:'M15',bars:[],i:0,end:0,pos:null,play:null,ch:null,cs:null,pls:[],cache:{},rob:true};
const prim3=mkPrim(()=>[DR.ch,DR.cs]);
function drLoad(){const o=LS.get('drill');DR.res=Array.isArray(o)?o.slice(-200):[]}
function drInit(){
 if(DR.ch)return true;if(!window.LightweightCharts)return false;const C=cc();
 DR.ch=LightweightCharts.createChart($('drchart'),{autoSize:true,layout:{background:{type:'solid',color:C.bg},textColor:C.ink,fontFamily:'Inter, system-ui, sans-serif'},grid:{vertLines:{color:C.grid},horzLines:{color:C.grid}},rightPriceScale:{borderColor:C.line},timeScale:{borderColor:C.line,timeVisible:true,secondsVisible:false,rightOffset:8,tickMarkFormatter:tick2},localization:{timeFormatter:t=>dt(t*1000),priceFormatter:p=>f(p,DR.dp)},crosshair:{mode:0}});
 DR.cs=DR.ch.addCandlestickSeries({upColor:C.buy,downColor:C.sell,borderVisible:false,wickUpColor:C.buy,wickDownColor:C.sell});
 if(DR.cs.attachPrimitive)DR.cs.attachPrimitive(prim3);
 return true;
}
function drTheme(){if(!DR.ch)return;const C=cc();DR.ch.applyOptions({layout:{background:{type:'solid',color:C.bg},textColor:C.ink},grid:{vertLines:{color:C.grid},horzLines:{color:C.grid}},rightPriceScale:{borderColor:C.line},timeScale:{borderColor:C.line}});DR.cs.applyOptions({upColor:C.buy,downColor:C.sell,wickUpColor:C.buy,wickDownColor:C.sell});drDraw()}
async function drNew(){
 drPause();const s=tdSym();
 if(!KEY.get('td')){$('drst').textContent='Mashq uchun Twelve Data kaliti kerak (Asosiy tab).';return}
 if(!s){$('drst').textContent='Bu instrument uchun Twelve Data maʼlumoti yoʻq.';return}
 const ck=s+'|'+DR.tf;let B=DR.cache[ck];
 if(!B||Date.now()-B.at>6*36e5){$('drst').textContent='Oʻtgan shamlar yuklanmoqda…';try{B={bars:await tdBars(s,DR.tf==='M5'?'5min':'15min',2000),at:Date.now()};DR.cache[ck]=B}catch(e){$('drst').textContent='Maʼlumot olinmadi: '+errText(e);return}}
 const n=B.bars.length;if(n<300){$('drst').textContent='Maʼlumot yetarli emas.';return}
 const lo=Math.min(420,Math.floor(n*.4)),hi=Math.max(lo+1,n-200),i=lo+Math.floor(Math.random()*(hi-lo));
 Object.assign(DR,{bars:B.bars,i,end:Math.min(n-1,i+240),pos:null,sym:sym(),dp:dpOf(),A:null});
 if(!drInit()){$('drst').textContent='Grafik kutubxonasi yuklanmadi.';return}
 DR.cs.applyOptions({priceFormat:{type:'price',precision:DR.dp,minMove:1/10**DR.dp}});
 DR.cs.setData(DR.bars.slice(0,i+1).map(b=>({time:b.t,open:b.o,high:b.h,low:b.l,close:b.c})));
 DR.ch.timeScale().setVisibleLogicalRange({from:i-90,to:i+12});
 $('drst').textContent='Narx qayerga borishini oʻylang: BUY, SELL yoki «Keyingi sham» bilan kuting.';drDraw();drUi();
}
function drRobot(){
 if(DR.tf!=='M15'||!$('drrob').checked)return null;
 const m=DR.bars.slice(Math.max(0,DR.i-299),DR.i+1);if(m.length<120)return null;
 try{return SMC.build(m,SCALP.agg(m,60),SCALP.agg(DR.bars.slice(Math.max(0,DR.i-1200),DR.i+1),240),v=>f(v,DR.dp))}catch{return null}
}
function drDraw(){
 if(!DR.cs||!DR.bars.length)return;const C=cc(),z=[],l=[];
 for(const p of DR.pls)DR.cs.removePriceLine(p);DR.pls=[];
 const A=DR.A=drRobot(),b=DR.bars;
 if(A&&A.dir!=='none'&&A.el!=null){const t0=A.st||b[Math.max(0,DR.i-24)].t;z.push({t:t0,top:A.eh,bottom:A.el,fill:rgba(C.cob,.2),ink:C.cob,lab:'Robot: '+D(A.dir)});l.push({t1:t0,t2:null,p:A.sl,c:C.sell,w:1,dash:[4,3],lab:'SL'});if(A.t1!=null)l.push({t1:t0,t2:null,p:A.t1,c:C.buy,w:1,dash:[4,3],lab:'TP1'})}
 const P=DR.pos;if(P){const pl=(price,color,title)=>DR.pls.push(DR.cs.createPriceLine({price,color,lineWidth:2,lineStyle:0,axisLabelVisible:true,title}));pl(P.e,C.ink,'Kirish');pl(P.sl,C.sell,'SL');pl(P.tp,C.buy,'TP')}
 prim3.set({z,l});
 $('drt').textContent=`${DR.sym} · ${DR.tf} · ${dt(b[DR.i].t*1000)}`;
}
function drStep(k=1){
 if(!DR.bars.length||DR.i>=DR.end)return false;
 for(let q=0;q<k&&DR.i<DR.end;q++){
  DR.i++;const x=DR.bars[DR.i];DR.cs.update({time:x.t,open:x.o,high:x.h,low:x.l,close:x.c});
  const P=DR.pos;if(P&&!P.done){const up=P.dir==='buy',hs=up?x.l<=P.sl:x.h>=P.sl,ht=up?x.h>=P.tp:x.l<=P.tp;
   if(hs||ht){P.done=true;P.R=hs?-1:+((P.tp-P.e)*(up?1:-1)/Math.abs(P.e-P.sl)).toFixed(2);P.xt=x.t;DR.res.push({t:Date.now(),sym:DR.sym,tf:DR.tf,dir:P.dir,R:P.R,rob:P.rob});DR.res=DR.res.slice(-200);LS.set('drill',DR.res);drPause();
    $('drst').textContent=hs?`SL ga tegdi: −1R. ${P.rob?'Robot darajalari bilan':'ATR stopi bilan'} edi — keyingi safar kirishdan oldin zonani kuting.`:`TP ga yetdi: ${rfm(P.R)}. Yaxshi savdo!`;break}}
 }
 drDraw();drUi();return true;
}
function drPlay(){if(DR.play){drPause();return}DR.play=setInterval(()=>{if(!drStep(1))drPause()},650);drUi()}
function drPause(){if(DR.play){clearInterval(DR.play);DR.play=null}drUi()}
function drOpen(dir){
 if(!DR.bars.length||DR.pos&&!DR.pos.done)return;const x=DR.bars[DR.i],e=x.c,A=DR.A,a=SMC.atrA(DR.bars.slice(Math.max(0,DR.i-60),DR.i+1)),atr=a[a.length-1];
 let sl,rob=false;if(A&&A.dir===dir&&A.sl!=null&&(e-A.sl)*(dir==='buy'?1:-1)>0){sl=A.sl;rob=true}else sl=dir==='buy'?e-1.5*atr:e+1.5*atr;
 const R=Math.abs(e-sl),tp=dir==='buy'?e+2*R:e-2*R;DR.pos={dir,e,sl,tp,rob,done:false,t:x.t};
 $('drst').textContent=`${D(dir)} ${f(e,DR.dp)} · SL ${f(sl,DR.dp)} (${rob?'robot':'1.5 ATR'}) · TP ${f(tp,DR.dp)} (2R). Endi shamlarni oching.`;drDraw();drUi();
}
function drUi(){
 const has=DR.bars.length>0,open=DR.pos&&!DR.pos.done;
 $('drstep').disabled=!has||DR.i>=DR.end;$('drplay').disabled=!has||DR.i>=DR.end;$('drplay').textContent=DR.play?'Pauza':'Avto';
 $('drbuy').disabled=!has||open;$('drsell').disabled=!has||open;$('drend').disabled=!has||!open;
 const a=DR.res||[],w=a.filter(r=>r.R>0).length,sum=a.reduce((s,r)=>s+r.R,0);
 $('drsum').textContent=a.length?`Mashqlar: ${a.length} ta · yutuq ${Math.round(w/a.length*100)}% · jami ${rfm(sum)}`:'Hali mashq qilinmadi.';
}

/* ---------- Telegram bot (GitHub Actions) uchun kalit matni ---------- */
function tgCode(){let c=LS.get('tgcode');if(!c){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';c='';const r=new Uint32Array(6);crypto.getRandomValues(r);for(const v of r)c+=A[v%A.length];LS.set('tgcode',c)}return c}
function tgBlob(){
 const cfg={v:1,td:KEY.get('td'),tg:KEY.get('tg'),code:tgCode(),sym:$('sym').value==='CUSTOM'?'XAUUSD':$('sym').value,syms:[],thr:+$('thr').value,sthr:+$('sthr').value,bal:num($('bal').value)||0,risk:num($('risk').value)||1,srisk:num($('srisk').value)||1,spr:num($('sspr').value)||0,acct:$('acct').value,win:$('tgwin').value,scalp:$('tgsc').value==='1',brief:$('tgbr').value,all:$('tgall').checked,tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'};
 return'AITT1:'+btoa(unescape(encodeURIComponent(JSON.stringify(cfg))));
}
function renderTG(){
 if(!$('tgcode'))return;$('tgcode').textContent=tgCode();
 if(document.activeElement!==$('tgk'))$('tgk').value=KEY.get('tg');
 const w=LS.get('tgwin'),sc=LS.get('tgsc'),br=LS.get('tgbr');if(w)$('tgwin').value=w;if(sc!=null)$('tgsc').value=sc?'1':'0';
 $('tgbr').value=br||(()=>{const o=-new Date().getTimezoneOffset();return o<=-180&&o>=-600?'ny':'lo'})();
}

/* ---------- kirish (email kodi + Authenticator) va qurilmalararo sinxronlash ---------- */
const AU={cs:{},api:'',tok:'',email:'',role:'',totp:false,ver:0,busy:false,dirty:false,merging:false,last:0,err:'',ticket:'',email0:'',dT:null,booted:false};
const SYNC_SET=['v','scan','tgwin','tgsc','tgbr','tgcode','sbal','nskip','ctf','stf','vg','vs','rsper','rssrc','btk','syk'];
const SYNC_COL=['journal','trades','rstat','drill','A','F','jdel','tdel'];
const API_RE=/^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,}\/exec$/;
const _lsSet=LS.set,_keySet=KEY.set;
LS.set=(k,v)=>{_lsSet(k,v);if(!AU.merging)syncTouch(k)};
KEY.set=(k,v)=>{_keySet(k,v);if(!AU.merging&&(k==='td'||k==='an'||k==='tg'))syncTouch('key')};
function syncTouch(k){
 if(!AU.tok)return;
 const sec=SYNC_SET.includes(k)?'set':k==='key'?'k':SYNC_COL.includes(k)?'c':null;if(!sec)return;
 if(sec!=='c'){const st=LS.get('sts')||{};st[sec]=Date.now();_lsSet('sts',st)}
 else{const g=colSig(k);if(AU.cs[k]===g)return;AU.cs[k]=g}
 AU.dirty=true;syncSoon(k==='rstat'?12e4:k==='trades'?3e4:4e3);
}
function colSig(k){
 const a=k==='journal'?S.journal:k==='trades'?S.trades:k==='rstat'?RS.recs:k==='drill'?DR.res:null;
 if(k==='A')return String(S.A&&S.A.t);if(k==='F')return String(S.F&&S.F.t);if(k==='jdel'||k==='tdel')return JSON.stringify(LS.get(k)||{}).length+'';
 if(!a)return'';if(k==='rstat')return[a.length,a.filter(r=>r.st==='closed').length,a.filter(r=>r.st==='open').length].join('|');
 return[a.length,a.reduce((m,x)=>Math.max(m,x.mt||0),0),a.filter(x=>x.res&&x.res!=='open').length].join('|');
}
function syncSoon(ms){if(AU.dT&&AU.dTat<=Date.now()+ms)return;clearTimeout(AU.dT);AU.dTat=Date.now()+ms;AU.dT=setTimeout(()=>{AU.dT=null;syncNow()},ms)}
function auApi(){
 if(SRV)return '/api/rpc';
 let q=null;try{q=new URLSearchParams(location.search).get('api')}catch(e){}
 if(q==='off'){try{localStorage.removeItem('aitt.api');localStorage.removeItem('aitt.auth')}catch(e){}}
 if(q&&API_RE.test(q))_lsSet('api',q);
 const cfg=typeof window.AITT_API==='string'&&API_RE.test(window.AITT_API)?window.AITT_API:'';
 return cfg||LS.get('api')||'';
}
async function auCall(a,o){
 if(SRV){const r=await fetch('/api/rpc',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:JSON.stringify(Object.assign({a},o||{}))});if(!r.ok)throw{err:r.status===429?'rate':'http',status:r.status};return r.json()}
 const r=await fetch(AU.api,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({a},AU.tok?{tok:AU.tok}:{},o||{})),redirect:'follow',cache:'no-store'});
 if(!r.ok)throw{err:'http',status:r.status};
 return r.json();
}
const AUE={not_invited:'Bu email taklif qilinmagan. Sayt egasidan taklif soʻrang.',rate:'Juda koʻp urinish — bir soatdan keyin qayta urinib koʻring.',wrong:'Kod notoʻgʻri.',expired:'Kod eskirgan — yangisini soʻrang.',tries:'Urinishlar tugadi — yangi kod soʻrang.',email:'Email notoʻgʻri.',auth:'Sessiya tugagan — qayta kiring.',forbidden:'Bu amal faqat sayt egasi uchun.',owner:'Egasini olib tashlab boʻlmaydi.',big:'Maʼlumot juda katta.',conflict:'Boshqa qurilma bilan toʻqnashuv — qayta urinilmoqda.',server:'Server xatosi.',http:'Server javob bermadi.'};
const auErr=e=>e instanceof TypeError?'Internet yoki server bilan aloqa yoʻq.':e&&e.err==='server'&&e.msg?'Server xatosi: '+e.msg:(e&&AUE[e.err])||(e&&e.msg)||'Xato yuz berdi.';
const devName=()=>{const u=navigator.userAgent||'';return(/iPhone|iPad/.test(u)?'iPhone/iPad':/Android/.test(u)?'Android':/Mac/.test(u)?'Mac':/Windows/.test(u)?'Windows':'Qurilma')+' · '+(/Edg\//.test(u)?'Edge':/Chrome\//.test(u)?'Chrome':/Safari\//.test(u)?'Safari':/Firefox\//.test(u)?'Firefox':'brauzer')};

Object.assign(AUE,{creds:'Email yoki parol notoʻgʻri.',locked:'5 marta xato kiritildi — akkaunt 15 daqiqaga bloklandi.',weak:'Parol kamida 8 belgidan iborat boʻlsin.',setup:'Birinchi kirish kodi notoʻgʻri (Railway loglaridagi eng oxirgi kodni oling).',done:'Ega allaqachon yaratilgan — oddiy kirishdan foydalaning.',invite_bad:'Taklif havolasi eskirgan yoki ishlatilgan. Sayt egasidan yangisini soʻrang.',exists:'Bu email bilan akkaunt allaqachon bor.',role:'Bu amal faqat sayt egasi uchun.',notg:'Serverda TG_TOKEN yoʻq — Railway Variables ga Telegram bot tokenini qoʻshing.',tgdown:'Telegram bot hozir ishlamayapti.',origin:'Soʻrov boshqa saytdan keldi — rad etildi.'});
/* ---------- server rejimi (Railway): parol bilan kirish, birinchi sozlash, taklif havolasi ---------- */
const SG={mode:'login',inv:''};
async function srvGate(){
 let inv=null;try{inv=new URLSearchParams(location.search).get('invite')}catch(e){}
 SG.mode='login';auStep(1);$('aupw').hidden=false;$('aupw2').hidden=true;$('ausc').hidden=true;$('aue').readOnly=false;$('aup').autocomplete='current-password';
 $('aut').removeAttribute('pattern');$('aut').maxLength=14;
 $('aun').textContent='Email va parolingiz bilan kiring. Akkauntni faqat sayt egasi ochadi.';$('aus').textContent='Saytga kirish';
 try{
  if(inv){const r=await auCall('invite_info',{token:inv});
   if(r.ok){SG.mode='invite';SG.inv=inv;$('aue').value=r.email;$('aue').readOnly=true;$('aupw2').hidden=false;$('aup').autocomplete='new-password';$('auh').textContent=r.kind==='reset'?'Yangi parol':'Taklif';$('aun').textContent=(r.kind==='reset'?'Yangi parol oʻrnating':'Sizni saytga taklif qilishdi — parol oʻylab toping')+' (kamida 8 belgi).';$('aus').textContent='Saqlash va kirish';return}
   $('aum').textContent=AUE.invite_bad}
  const st=await auCall('state');
  if(st&&st.setup){SG.mode='setup';$('ausc').hidden=false;$('aupw2').hidden=false;$('aup').autocomplete='new-password';$('auh').textContent='Birinchi sozlash';$('aun').textContent='Siz sayt egasisiz: Railway loglaridagi «BIRINCHI KIRISH KODI», emailingiz va yangi parol.';$('aus').textContent='Egani yaratish'}
 }catch(e){$('aum').textContent=auErr(e)}
}
async function srvSubmit(){
 const e=String($('aue').value||'').trim().toLowerCase(),p=$('aup').value||'',b=$('aus');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)){$('aum').textContent=AUE.email;return}
 if(SG.mode!=='login'){if(p.length<8){$('aum').textContent=AUE.weak;return}if(p!==$('aup2').value){$('aum').textContent='Parollar bir xil emas.';return}}
 else if(!p){$('aum').textContent='Parolni kiriting.';return}
 b.disabled=true;$('aum').textContent='';
 try{
  const r=SG.mode==='setup'?await auCall('setup',{code:$('ausci').value,email:e,password:p,dev:devName()}):SG.mode==='invite'?await auCall('accept',{token:SG.inv,password:p,dev:devName()}):await auCall('login',{email:e,password:p,dev:devName()});
  if(!r.ok)throw r;
  $('aup').value='';$('aup2').value='';
  if(r.need==='totp'){AU.email0=e;$('aut').value='';auStep(3,'Authenticator kodi yoki 10 belgili tiklash kodi.');return}
  if(SG.mode==='invite')try{history.replaceState(null,'',location.pathname+location.hash)}catch(x){}
  SG.mode='login';await auDone(r);
 }catch(x){$('aum').textContent=x&&x.err==='creds'&&x.left!=null&&x.left<3?AUE.creds+` Yana ${x.left} ta urinish qoldi.`:auErr(x)}
 finally{b.disabled=false}
}
/* ---------- Signallar tabi: server yozib borayotgan har bir setap va uning natijasi ---------- */
const SGL={list:[],act:[],sum:null,eng:null,f:'all',s:'all',sym:'',dup:false,per:'0',v:'',op:new Set(),t:null,at:0,seen:+(LS.get('sgseen')||0),al:+(LS.get('sgal')||0),busy:false,rep:new Set(),recs:null,rat:0,pt:null,why:new Map()};
/* Telegram va signal xabarlari saytdagi «Ogohlantirishlar» chegarasiga amal qiladi */
function prefsPush(){if(!SRV||!AU.tok)return;clearTimeout(SGL.pt);SGL.pt=setTimeout(()=>auCall('prefs',{thr:+$('thr').value,sthr:+$('sthr').value,lang:window.I18N?I18N.lang:'uz',lot:$('tglot').checked,cx:$('tgcx').checked,zn:$('tgzn').checked,ns:$('tgns').checked}).catch(()=>{}),1500)}
addEventListener('langchange',()=>prefsPush());
const sgRes=x=>x.pl&&x.st==='closed'&&x.R!=null?pipTxt(x):x.st==='pending'?'kirish kutilmoqda':x.st==='open'?'savdo ochiq':x.res==='skip'?'kirilmadi — narx qaytmadi':x.res==='exp'?'kirilmadi — eskirdi':x.res==='nodata'?'maʼlumot yetmadi':x.R==null?'—':(x.R>=0?'+':'−')+Math.abs(x.R).toFixed(2)+'R'+(x.res==='sl'?' · SL':x.res==='be'?' · BE':x.res==='time'?' · vaqt':x.res==='tp2'?' · oxirgi nishon':x.fl&&x.fl.tp1?' · TP1 ✓':'');
const sgCls=x=>x.st!=='closed'||x.R==null?'mute':x.R>.05?'buy':x.R<-.05?'sell':'';
/* Signal hayoti: zona berildi → narx zonaga kirdi (faol) → natija; yoki bekor (narx kelmadi / kirmasdan TP1 ga ketdi) */
const SGX={scalp:30,intra:480};   /* eski yozuvlar: kirish kutish muddati, daqiqa (LAB.EXPM). Yangi yozuvlarda muddat yozuvning oʻzida: pm — kutish, om — ushlash chegarasi (LAB.HOLD) */
const rfm2=v=>(v>=0?'+':'−')+Math.abs(v).toFixed(2)+'R';
const SGPL={tp2:'Nishon ✓',tp1:'Foyda bilan yopildi ✓',be:'Zararsiz yopildi',sl:'SL — zarar',time:'4 soat tugadi — yopildi'};   /* v56 rejali signallar */
const sgOut=x=>x.pl?pipTxt(x):rfm2(x.R);
const SGRES={tp2:'Oxirgi nishon ✓',tp1:'TP1 ✓ — foyda bilan yopildi',be:'Zararsiz yopildi (BE)',sl:'SL — zarar rejadagidek',time:'Vaqt tugadi — yopildi'};
/* ochiq savdo qachon majburan yopiladi (v51) */
const sgEnd=x=>x.st==='open'&&x.opened&&x.om>0?x.opened+x.om*6e4:null;
function sgOpenL(x){const e=sgEnd(x);return e?` · eng kechi ${hm(e)} da yopiladi`:''}
function sgLeft(x){const m=Math.round((x.t+(x.pm||SGX[x.src]||480)*6e4-Date.now())/6e4);return m<=0?'':m>=90?` · yana ~${Math.round(m/60)} soat`:` · yana ${m} daqiqa`}
function sgSteps(x){
 const S0=[],z=x.el!=null&&x.eh!=null;
 S0.push({k:'ok',t:x.t,l:x.mk?sgWhy(x):z?'Zona berildi':'Limit kirish berildi'});
 if(!x.mk){
  if(x.opened)S0.push({k:'ok',t:x.opened,l:z?'Narx zonaga kirdi — savdo faol':'Narx kirish darajasiga keldi — savdo faol'});
  else if(x.st==='pending')S0.push({k:'cur',l:'Narx kutilmoqda'+sgLeft(x)});
  else S0.push({k:'x',t:x.xt,l:x.res==='skip'?'Kirilmadi — narx qaytmasdan TP1 ga ketdi':x.res==='exp'?'Kirilmadi — narx kelmadi, muddat tugadi':'Kirilmadi — maʼlumot yetmadi'});
 }
 if(x.opened){
  if(x.st==='open')S0.push({k:'cur',l:'Savdo ochiq'+(x.fl&&x.fl.tp1?(x.pl?' · foyda qulflangan':' · TP1 ✓, SL kirishda'):'')+sgOpenL(x)});
  else if(x.R!=null)S0.push({k:x.R>.05?'win':x.R<-.05?'loss':'ok',t:x.xt,l:((x.pl?SGPL:SGRES)[x.res]||x.res)+' · '+sgOut(x)});
  else if(x.st==='closed')S0.push({k:'x',t:x.xt,l:'Maʼlumot yetmadi'});
 }
 return S0;
}
/* Signallar: holat guruhi, qisqa matnlar, kirish izohi */
const sgK=x=>x.st==='pending'?'wait':x.st==='open'?'live':x.opened?'done':'cancel';
const SGRS={tp2:'TP2 ✓',tp1:'TP1 ✓',be:'Zararsiz (BE)',sl:'SL',time:'Vaqt tugadi'};
const SGMK=[['','—'],['in','Kirdim'],['no','Kirmadim'],['miss','Oʻtkazib yubordim']];
function sgWhy(x){if(!x.mk)return'';if(x.src==='scalp')return'Tasdiq shami keldi — darhol kirildi';if(isLv(x))return`${fL(x.L)} darajasi kesildi — signal`;if(x.eng==='trend')return x.pl?'Narx zonadan qaytdi — signal':'M5 tasdiqladi — darhol kirildi';return (x.em||((x.sc||0)>=75?'market':'in'))==='in'?'Narx zonada edi — darhol kirildi':'Bal ≥75 — zona kutilmadi, darhol kirildi'}
function sgEnt(x,lab){const s=x.sym,z=x.el!=null&&x.eh!=null;if(lab)return x.mk?`Kirish <b>${f2(x.e,s)}</b> <small class="mute">darhol</small>`:z?`Zona <b>${f2(x.el,s)}–${f2(x.eh,s)}</b>`:`Limit <b>${f2(x.e,s)}</b>`;return x.mk?`<b>${f2(x.e,s)}</b> <small class="mute">darhol</small>`:z?`<b>${f2(x.el,s)}–${f2(x.eh,s)}</b> <small class="mute">zona</small>`:`<b>${f2(x.e,s)}</b> <small class="mute">limit</small>`}
function sgStat(x){const k=sgK(x);if(k==='wait')return'Narx kutilmoqda'+sgLeft(x);if(k==='live')return'Savdo ochiq'+(x.fl&&x.fl.tp1?(x.pl?' · foyda qulflangan':' · TP1 ✓, SL kirishda'):'')+(x.pl?'':' · eski qoida');if(k==='done')return x.R!=null?((x.pl?SGPL:SGRS)[x.res]||x.res):'Maʼlumot yetmadi';return x.res==='skip'?'Kirilmadi — kirmasdan TP1 ga ketdi':x.res==='exp'?'Kirilmadi — narx kelmadi':'Kirilmadi — maʼlumot yetmadi'}
const sgDp=x=>x.dup?' <span class="sgdp" title="Shu yoʻnalishda ochiq savdo bor paytda yozilgan — hisobga olinmaydi">Takror</span>':'';
const sgScC=x=>{const sc=x.sc,thr=+$(x.src==='scalp'?'sthr':'thr').value;return sc==null?'':sc>=thr?' hi':sc>=60?' mid':''};
const sgPp=(x,p)=>p==null||x.e==null?'':` <small class="mute">(${ppOf(p-x.e,x.sym)})</small>`;
const sgAcc=x=>accChip(accFn()({e:x.e,sl:x.sl0!=null?x.sl0:x.sl,t1:x.t1,mode:x.src==='scalp'?'scalp':'swing',sym:x.sym,mkt:!!x.mk,eng:x.eng,pl:x.pl,kd:x.kd}));
const sgRc=x=>x.R==null?'mute':x.R>.05?'buy':x.R<-.05?'sell':'';
function sgStb(x){return x.stb&&((x.stb.a||[]).length||(x.stb.o||[]).length)?`<p class="sgst"><span class="mute">Strategiyalar</span> <b class="${x.stb.b>0?'buy':x.stb.b<0?'sell':''}">${x.stb.b>0?'+':x.stb.b<0?'−':''}${Math.abs(x.stb.b)}</b> <span translate="no">${[...(x.stb.a||[]).map(id=>'✓ '+esc((x.stb.nm||{})[id]||id)),...(x.stb.o||[]).map(id=>'✗ '+esc((x.stb.nm||{})[id]||id))].join(' · ')}</span></p>`:''}
function sgWhyP(x){if(isLv(x))return `<p class="sgwhy"><b>Qoida:</b> ${fL(x.L)} darajasi kamida 24 soat tegilmagan edi, narx uni kesib oʻtdi — shu tomonga bozor narxida kirish. <b>Reja:</b> ${esc(PLT[x.pl]?PLT[x.pl][1]:'')}. Eng koʻpi 4 soat.</p>`;if(x.pl)return `<p class="sgwhy"><b>Qoida:</b> D1, H4 va H1 bir tomonda, narx M5 zonasidan qaytdi — bozor narxida kirish. <b>Reja:</b> ${esc(PLT[x.pl]?PLT[x.pl][1]:'')}. Eng koʻpi 4 soat.</p>`;if(x.eng==='trend')return `<p class="sgwhy"><b>Qoida:</b> D1, H4 va H1 bir tomonda, M5 da tasdiq shami yopildi — bozor narxida kirish. TP1 da 30%, TP2 da 40%, TP3 da qolgani yopiladi; eng koʻpi 4 soat ushlanadi.</p>`;if(!x.mk||x.src==='scalp'||(x.em||((x.sc||0)>=75?'market':'in'))==='in')return'';const z=x.el!=null&&x.eh!=null;
 return `<p class="sgwhy"><b>Nega zona emas?</b> Bal ${x.sc==null?'—':x.sc} (≥75). Tarixiy sinovda bunday setaplarning ~86% ida narx zonaga qaytmagan — kutilsa, foydali savdolarning koʻpi oʻtib ketardi. Shuning uchun robot bozor narxida kirdi, SL oʻsha, TP — 2R va 3R.${z?` Setap zonasi ${f2(x.el,x.sym)}–${f2(x.eh,x.sym)} faqat maʼlumot uchun.`:''}</p>`}
const sgTL=x=>`<ol class="sgtl">${sgSteps(x).map(p=>`<li class="${p.k}"><span>${esc(p.l)}</span>${p.t?`<time>${esc(dt(p.t))}</time>`:''}</li>`).join('')}</ol>`;
const sgMarkSel=x=>`<select class="sgms" data-id="${x.id}" aria-label="Siz nima qildingiz: ${esc(x.sym)} #${x.id}">${SGMK.map(([k,t])=>`<option value="${k}"${(x.mark||'')===k?' selected':''}>${t}</option>`).join('')}</select>`;
function sgDet(x){return `<div class="sgdx">${sgTL(x)}<div class="sgdi">${sgWhyP(x)}<p class="sgl">${x.mk&&x.el!=null&&x.src!=='scalp'?'':''}SL ${f2(x.sl0,x.sym)}${sgPp(x,x.sl0)}${x.pl?(x.lk!=null?` · qulf ${f2(x.t1,x.sym)}${sgPp(x,x.t1)}, SL → ${f2(x.lk,x.sym)}`:'')+` · nishon ${f2(x.t3,x.sym)}${sgPp(x,x.t3)}`:` · TP1 ${f2(x.t1,x.sym)}${sgPp(x,x.t1)}`}${x.pl?'':x.t2!=null?' · TP2 '+f2(x.t2,x.sym)+sgPp(x,x.t2):''}${!x.pl&&x.t3!=null?' · TP3 '+f2(x.t3,x.sym)+sgPp(x,x.t3):''}${x.exit!=null?' · chiqish '+f2(x.exit,x.sym):''}</p>${sgStb(x)}${sgWhyBox(x)}<p class="mute sgmeta">${[x.model?`<span${isLv(x)?'':' translate="no"'}>${esc(x.model)}</span>`:'',x.ses?`<span>${esc(x.ses)}</span>`:'',x.ind?`<span>indikatorlar ${x.ind[0]}/${x.ind[1]}</span>`:'',`<span translate="no">#${x.id}</span>`].filter(Boolean).join(' · ')}</p></div></div>`}
/* ---------- v45: signal sabablari (^ ichida), daraja xaritasi, Fibonachchi/SNR hisob-kitobi, signal soni ---------- */
const LVX=window.LV;
const LVN={fib:'Fib',swing:'Swing',round:'Yaxlit narx',ref:'Kecha/hafta'};
const lvPc=v=>Math.round(v*100)+'%';
/* daraja yonidagi tarixiy reaksiya: «tarixda 45% qaytgan · tasodifiy 48%» (+ hukm). pr/b — ulush, vd — eq/up/dn/few, u — tegilmagan */
function lvStat(pr,b,vd,u){
 if(pr==null)return u?'':'<span class="lvs">allaqachon tegilgan</span>';
 const c=vd==='up'?' up':vd==='dn'?' dn':'';
 return `<span class="lvs${c}">tarixda ${lvPc(pr)} qaytgan · tasodifiy chiziqda ${lvPc(b==null?0:b)}${vd==='dn'?' · koʻproq oʻtib ketgan':vd==='up'?' · koʻproq qaytgan':''}</span>`;
}
function sgLvHtml(lv,x){
 if(!lv)return'<p class="mute">Bu signalda daraja maʼlumoti saqlanmagan.</p>';
 const s=x.sym,e=x.e,famT=f=>Object.keys(LVN).filter(k=>f&&f[k]).map(k=>`${LVN[k]} ${f[k]}`).join(' · ');
 const it=c=>{const d=c.p-e;return `<li><span><span class="lvp">${f2(c.p,s)}</span> <small class="mute">${d>=0?'+':'−'}${f2(Math.abs(d),s)}</small> <span class="lvl">${c.l.map(l=>`<span>${esc(l)}</span>`).join('')}${c.n>c.l.length?`<small class="mute">+${c.n-c.l.length}</small>`:''}</span></span>${lvStat(c.pr,c.b,c.vd,c.u)}</li>`};
 const sec=(t,n,fam,z,a)=>`<h5>${t}</h5><p class="mute lvfam"><span>Darajalar:</span> <b>${n}</b> <span>${famT(fam)}</span></p><ul class="lvi">${a.map(it).join('')}</ul>${z>a.length?`<p class="mute lvmore">yana ${z-a.length} ta nuqta</p>`:''}`;
 const near=lv.near||[],path=lv.path||[];
 return (near.length?sec(`Kirish atrofidagi darajalar · ±${lv.w} ATR`,lv.nn||near.length,lv.fam,lv.zn||near.length,near):`<h5>Kirish atrofidagi darajalar · ±${lv.w} ATR</h5><p class="mute">Yaqin atrofda daraja yoʻq.</p>`)
  +(path.length?sec('TP1 yoʻlidagi darajalar',lv.np||path.length,lv.pfam,lv.zp||path.length,path):'');
}
/* ^ ichidagi «Sabablar» bloki: bajarilgan shartlar soni, shartlar roʻyxati (izohi bilan), yaqin darajalar. Maʼlumot serverdan ochilganda olinadi (why RPC). */
function sgWhyBody(x){
 const w=SGL.why.get(x.id);
 if(w==null)return'<p class="mute">Sabablar yuklanmoqda…</p>';
 if(w===0)return'<p class="mute">Sabablar yuklanmadi. Keyinroq qayta urinib koʻring.</p>';
 const ck=w.ck,y=w.why;
 if(!ck&&!(y&&y.lv))return'<p class="mute">Bu signal eski versiyada yozilgan — sabablar saqlanmagan.</p>';
 const sc=x.src==='scalp',tr0=x.eng==='trend'&&window.TREND,WL=sc?SCALP.W:tr0?(isLv(x)?TREND.WL:TREND.W):null,main=WL?WL.filter(v=>v[2]>0):WI,info=WL?WL.filter(v=>!v[2]):W;
 let R=null,nm=[0,0],ni=[0,0],rows='';
 if(ck){R={c:{}};for(const k of Object.keys(ck))R.c[k]={ok:!!ck[k],na:!!(y&&y.na&&y.na.includes(k)),note:(y&&y.n&&y.n[k])||''};
  const cn=L=>{let a=0,b=0;for(const v of L){const q=R.c[v[0]];if(!q||q.na)continue;b++;if(q.ok)a++}return[a,b]};nm=cn(main);ni=cn(info);
  const r=(L,inf)=>L.map(([k,l,wt])=>ckRow(R,k,l,wt,inf)).join('');
  rows=`<ul class="ck sgck">${WL?'':'<li class="cks">Ishonch omillari · asosiy 30 ball + quyidagilar</li>'}${r(main)}</ul>`
   +`<details class="sgi2"><summary>${WL?'Qoʻshimcha belgilar':'Setap tuzilishi (ICT/SMC)'} <b>${ni[0]}/${ni[1]}</b></summary><ul class="ck sgck">${r(info,1)}</ul><p class="mute">Maʼlumot uchun, ball bermaydi</p></details>`;
 }
 const n=nm[0]+ni[0];
 return (ck?`<h4 class="sgwh">Sabablar: <b>${n} ta</b></h4><p class="mute sgwc">Jami ${nm[1]+ni[1]} shartdan ${n} tasi bajarilgan · ball beradigan ${nm[0]}/${nm[1]}</p>${rows}`:'')
  +sgLvHtml(y&&y.lv,x)
  +(y&&y.bf?(y.n&&Object.keys(y.n).length?'<p class="mute sgwn">Bu signal oldingi versiyada yozilgan: sabablar signal yozilgan paytdagi shamlardan qayta hisoblangan.</p>':'<p class="mute sgwn">Bu signal oldingi versiyada yozilgan: darajalar signal yozilgan paytdagi shamlardan qayta hisoblangan, shart izohlari saqlanmagan.</p>'):'')
  +'<p class="mute sgwn">Ball — sabablar yigʻindisi, yutish ehtimoli emas: tarixiy sinovda yuqori ball ham, daraja yonida kirish ham natijani yaxshilamagan.</p>';
}
const sgWhyBox=x=>`<div class="sgwx" data-wid="${x.id}">${sgWhyBody(x)}</div>`;
function sgWhyFill(id){
 const x=SGL.list.find(v=>v.id===id)||SGL.act.find(v=>v.id===id);if(!x)return;
 for(const el of document.querySelectorAll(`[data-wid="${id}"]`))el.innerHTML=sgWhyBody(x);
}
function sgWhyEnsure(id){
 if(SGL.why.has(id))return;
 SGL.why.set(id,null);
 auCall('why',{id}).then(r=>{SGL.why.set(id,r&&r.ok?r:0)}).catch(()=>{SGL.why.set(id,0);setTimeout(()=>{if(SGL.why.get(id)===0)SGL.why.delete(id)},15e3)}).then(()=>sgWhyFill(id));
}
/* ---------- Day sahifasi: reaksiya xaritasi ---------- */
const LVM={k:'',open:new Set()};
function lvMapRender(force){
 const el=$('lvmap');if(!el||!LVX)return;
 const s=tdSym(),M=BARS.M15,H1=BARS.H1,H4=BARS.H4;
 if(!s||!M||!H1||!H4||!M.bars||!H1.bars||!H4.bars||M.s!==s||H1.s!==s||H4.s!==s||M.bars.length<60){if(!el.firstChild)el.innerHTML='<p class="mute">Maʼlumot yuklanmoqda…</p>';return}
 const mb=M.bars,lb=mb[mb.length-1];let rg=0;for(const b of mb.slice(-20))rg+=b.h-b.l;rg=rg/20||1;
 const key=sym()+'|'+lb.t+'|'+Math.round(lb.c/(rg*.25));
 if(!force&&key===LVM.k)return;
 let map=null;try{map=LVX.build(mb,H1.bars,H4.bars)}catch(e){map=null}
 LVM.k=key;
 if(!map){el.innerHTML='<p class="mute">Daraja xaritasi uchun maʼlumot yetarli emas.</p>';return}
 const sy=sym(),F=v=>f2(v,sy),ar=LVX.around(map,4,6);
 const zone=z=>{const up=z.mid>map.price,k=z.mid.toFixed(2),it=z.items.map(q=>`<li><span><b>${esc(q.lab)}</b> <span class="lvp">${F(q.p)}</span></span>${q.stat?lvStat(q.stat.p,q.stat.base,q.stat.v,1):''}</li>`).join('');
  return `<details class="lvz ${up?'rs':'sp'}" data-k="${k}"${LVM.open.has(k)?' open':''}><summary><span class="lvp">${F(z.mid)}</span><span class="lvd ${up?'sell':'buy'}">${up?'+':'−'}${F(Math.abs(z.d))} · ${z.da.toFixed(1)} ATR</span><span class="lvq">${z.n} sabab · ${z.fam.map(a=>LVN[a]||a).join(' · ')}</span></summary><ul class="lvi">${it}</ul></details>`};
 const up=ar.up.slice().reverse(),dn=ar.dn;
 el.innerHTML=`<p class="mute lvnow">Joriy narx <b>${F(map.price)}</b> · ATR <b>${F(map.atr)}</b> · faqat tegilmagan darajalar</p>`
  +(up.length?`<h5>Qarshilik (yuqorida)</h5>${up.map(zone).join('')}`:'')
  +`<div class="lvpx"><span>Narx</span><b>${F(map.price)}</b></div>`
  +(dn.length?`<h5>Qoʻllab-quvvat (pastda)</h5>${dn.map(zone).join('')}`:'')
  +(up.length||dn.length?'':'<p class="mute">Yaqin atrofda tegilmagan daraja yoʻq.</p>')
  +'<p class="mute lvft">Daraja — kuzatish joyi, kirish signali emas. Oltinda 6.9 yillik sinovda Fibonachchi, swing, yaxlit narx va kecha/hafta darajalaridan qaytish tasodifiy chiziqdan farq qilmagan (hisob-kitob: Signallar sahifasi).</p>';
}
/* ---------- Signallar: «Fibonachchi va SNR haqiqatan ishlaydimi?» (6.9 yillik oltin) ---------- */
function fbName(k){
 const a=k.split('|');
 if(a[0]==='fibret')return LVX.label({k:'fibret',tf:a[1],r:+a[2]});
 if(a[0]==='fibext')return LVX.label({k:'fibext',tf:a[1],r:+a[2]});
 if(a[0]==='swing')return LVX.label({k:'swing',tf:a[1],s:a[2]});
 if(a[0]==='round')return a[1]==='r100'?'Yaxlit narx · 100 ning karralisi':'Yaxlit narx · 50 ning karralisi';
 return LVX.label({k:'ref',r:a[1]});
}
function fbRender(){
 const el=$('fbbox');if(!el||!LVX)return;
 const S=LVX.STAT,nb=S['null|H1'];if(!nb){el.innerHTML='';return}
 const K=['fibret|H1|0.382','fibret|H1|0.5','fibret|H1|0.618','fibret|H1|0.705','fibret|H1|0.786','fibext|H1|1.272','fibext|H1|1.618','fibext|H1|2.618','swing|H1|H','swing|H1|L','round|r50','round|r100','ref|PDH','ref|PDL','ref|PWH','ref|PWL','ref|AsH','ref|AsL','ref|LoH','ref|LoL'];
 const row=k=>{const v=S[k],t=LVX.statOf(k);if(!v||!t)return'';const cls=t.v==='dn'||t.v==='up'?' '+t.v:'';
  return `<li><span class="lvn1">${esc(fbName(k))}</span><span class="mute lvn2" translate="no">n=${v[0]}</span><b class="lvn3${cls}">${lvPc(v[1])}</b></li>`};
 el.innerHTML=`<p>Narx darajaga birinchi marta tegsa, qaysi biri oldin boʻldi: 1 ATR ga qaytdimi yoki 1 ATR oʻtib ketdimi? 2020–2026 yillik oltin, 608 mingdan ortiq tegish. Tasodifiy chiziqlar ham shu oʻlchovda ≈${lvPc(nb[1])} beradi — mezon shu. Jadval H1 daraja turlari uchun (H4 ham shunga oʻxshash). Qizil — tasodifiy chiziqdan sezilarli past: narx koʻproq oʻtib ketgan.</p>`
  +`<ul class="lvt"><li class="lvt0"><span class="lvn1">Tasodifiy chiziq (nazorat)</span><span class="mute lvn2" translate="no">n=${nb[0]}</span><b class="lvn3">${lvPc(nb[1])}</b></li>${K.map(row).join('')}</ul>`
  +'<ul class="lvk"><li>Fibonachchi 0.618 dan qaytish tasodifiy chiziqdan sezilarli farq qilmaydi: boshqa nisbatlar (0.382, 0.5, 0.705) ham shunday.</li>'
  +'<li>Uzaytmalar (1.272, 1.618, 2.618) va yaxlit narxlar, kecha/hafta High da narx tasodifiydan koʻproq oʻtib ketgan: oltin 2020 dan beri oʻsgan, shuning uchun choʻqqilar koʻproq buzilgan.</li>'
  +'<li>Bir joyda bir nechta daraja toʻplansa (konfluens) ham qaytish ortmadi. Reaksiya hajmi: oʻrtacha ≈1.8 ATR, median ≈1 ATR — tasodifiy chiziq bilan bir xil.</li>'
  +'<li>Har tegishda savdo qilish (turli SL/TP juftliklari) spreddan keyin hamma turda manfiy chiqdi. 3616 kombinatsiyadan oʻqitish davrida yaxshi koʻringan 30 tasining 6 tasi keyingi ikki davrda ham plyusda — tasodif doirasida.</li></ul>'
  +'<p class="tag">Xulosa: Fibonachchi va SNR — kuzatish joyi hamda stop/maqsad uchun maʼlumot. Ular yolgʻiz kirish signali sifatida aniqlikni oshirmaydi, shuning uchun ball ham ular bilan boʻrttirilmadi.</p>';
}
/* ---------- Signallar: «Haftasiga nechta signal?» ---------- */
function lvFreqRender(){
 const el=$('lvbox');if(!el)return;const W=143,P=LAB.PLST;   /* 2024-mart … 2026-dekabr: 143 hafta (research/quick) */
 el.innerHTML=`<p>⭐ Kuchli signal haftasiga odatda 3 ta (2026-yilda 1 tadan 10 tagacha). Narx har kuni yangi $100 darajaga yetmaydi, shuning uchun signalsiz kunlar — xato emas.</p><p>Oddiy signal kuniga 2–3 ta chiqadi, lekin foydasi isbotlanmagan. Shuning uchun sukut boʻyicha oʻchirilgan (⚙ Sozlamada yoqiladi); natijasi shu sahifada baribir hisoblanadi.</p>`
  +`<table class="st lvf"><caption>Oddiy signallar</caption><thead><tr><th scope="col">Reja</th><th scope="col">Haftasiga</th><th scope="col">Foydada</th><th scope="col">Oʻrtacha</th></tr></thead><tbody>${Object.keys(P).map(k=>`<tr><th scope="row">${PLT[k][0]}</th><td>${(P[k].n/W).toFixed(1)}</td><td>${Math.round(P[k].g)}%</td><td>+${P[k].avg} pips</td></tr>`).join('')}</tbody></table>`
  +'<p class="mute">Tez rejada signal koʻproq: savdo tez yopiladi va robot keyingisini oladi. Oʻrtacha natija spreddan keyin, zararlar ham kirgan.</p>';
}
function sgRow(x){
 const up=x.dir==='buy',s=x.sym,k=sgK(x),op=SGL.op.has(x.id);
 return `<tr class="sgr ${k}${op?' op':''}"><td><span class="sgtm"><button type="button" class="sgx" data-sgx="${x.id}" aria-expanded="${op}" title="Batafsil"><span class="sr">Batafsil: ${esc(s)} #${x.id}</span></button><time>${esc(dt(x.t))}</time></span></td>`
  +`<td><b class="${up?'buy':'sell'}">${up?'▲ BUY':'▼ SELL'}</b>${isLv(x)?` <span class="sgst1" title="Kuchli signal">⭐ <span translate="no">${fL(x.L)}</span></span>`:''}${x.src==='scalp'?' <small class="mute">Skalp</small>':''}${sgDp(x)}</td>`
  +`<td>${x.pl?'':`<span class="sgsc${sgScC(x)}">${x.sc==null?'—':x.sc}</span>`}${sgAcc(x)}</td><td class="sgn">${sgEnt(x)}</td><td class="sgn">${f2(x.sl0,s)}</td><td class="sgn">${x.pl&&x.lk==null?'—':f2(x.t1,s)}</td><td class="sgn">${f2(x.t3!=null?x.t3:x.t2,s)}</td>`
  +`<td class="sgs ${k}">${esc(sgStat(x))}</td><td class="sgn ${sgRc(x)}">${x.R==null?'—':sgOut(x)}</td><td>${sgMarkSel(x)}</td></tr>`
  +(op?`<tr class="sgd"><td colspan="10">${sgDet(x)}</td></tr>`:'');
}
function sgCard(x,mini){
 const up=x.dir==='buy',s=x.sym,k=sgK(x);
 const head=`<span class="sgt"><b class="${up?'buy':'sell'}">${up?'▲ BUY':'▼ SELL'} <span translate="no">${esc(s)}</span></b>${isLv(x)?`<span class="sgst1" title="Kuchli signal">⭐ <span translate="no">${fL(x.L)}</span></span>`:''}${x.src==='scalp'?'<span class="mute">Skalp</span>':''}${sgDp(x)}<span class="sgr">${sgAcc(x)}${x.pl?'':`<span class="sgsc${sgScC(x)}" title="Bal">${x.sc==null?'—':x.sc}</span>`}</span></span>`
  +`<span class="sgz">${sgEnt(x,1)}</span>`
  +`<span class="sgfoot"><span class="sgs ${k}">${esc(sgStat(x))}</span>${x.R!=null?`<b class="${sgRc(x)}">${sgOut(x)}</b>`:''}<time class="mute">${esc(dt(x.t))}</time></span>`;
 return `<li class="sgi ${k}"><details${SGL.op.has(x.id)?' open':''} data-id="${x.id}"><summary>${head}</summary>${sgDet(x)}<div class="sgm"><span class="mute">Siz:</span>${sgMarkSel(x)}</div></details></li>`;
}
function sgFunnel(a){
 const n=a.done||0,p=v=>n?Math.round(v/n*100):0,z=Math.max(0,n-(a.pos||0)-(a.minus||0)),row=(l,v,c,hz,pc)=>hz&&!v?'':`<div class="fnr ${c}"><span>${l}</span><span class="fnb" aria-hidden="true"><i style="width:${n?Math.min(100,Math.max(v?2:0,v/n*100)):0}%"></i></span><b>${v}${pc===false?'':`<small>${p(v)}%</small>`}</b></div>`;
 return `<div class="fun" role="list">${row('Foyda bilan yopildi',a.pos||0,'ent')}${row('Zarar bilan yopildi',a.minus||0,'cx')}${row('Nolga yaqin',z,'pd',1)}${row('Hozir ochiq',a.live||0,'lv',1,false)}${row('Kirilmadi (eski qoida)',a.miss||0,'pd',1,false)}</div>`;
}
function sgOpen(){if(!SRV){$('sgoff').hidden=false;$('sgview').hidden=true;$('sgsum').hidden=true;$('sgbar').hidden=true;$('sgtabw').hidden=true;$('sgboard').hidden=true;$('sglist').hidden=true;$('sgst').textContent='';return}sgLoad();clearInterval(SGL.t);SGL.t=setInterval(()=>{if(!document.hidden)sgLoad()},6e4)}
function sgStop(){clearInterval(SGL.t);SGL.t=null}
async function sgLoad(quiet){
 if(!SRV||!AU.tok||SGL.busy)return;SGL.busy=true;if(!quiet)$('sgst').textContent='Yangilanmoqda…';
 const bg=quiet&&S.tab!=='signallar',flt=!bg&&!!(+SGL.per||SGL.s!=='all'||SGL.sym);   // filtr faqat Signallar sahifasida; fon yuklashi doim toʻliq roʻyxat
 try{const r=await auCall('signals',flt?{n:SGL.n||150,per:+SGL.per||0,src:SGL.s==='all'?'':SGL.s,sym:SGL.sym||''}:{n:bg?150:(SGL.n||150)});if(!r.ok)throw r;
  SGL.act=r.act||[];SGL.eng=r.eng;SGL.at=Date.now();if(r.eng&&r.eng.provider&&r.eng.provider.name!==SRCN){SRCN=r.eng.provider.name;pump()}kznSet(sess());   /* v56: manba kirgandan keyin ham darhol maʼlum — aks holda shamlar sekin (4 soniyada bittadan) yangilanardi */
  if(!flt)SGL.pool=r.list;
  if(!bg){SGL.list=r.list;SGL.total=r.total||r.list.length;SGL.sum=r.sum}
  if(S.auto){if(isTr()&&BARS.M15&&BARS.M15.s===tdSym())recompute();else renderLive();renderHome();renderPlan()}renderPlanCfg();
  if(r.prefs){if(typeof r.prefs.lot==='boolean')$('tglot').checked=r.prefs.lot;if(typeof r.prefs.cx==='boolean')$('tgcx').checked=r.prefs.cx;$('tgzn').checked=r.prefs.zn!==false;$('tgns').checked=r.prefs.ns===true;if(+r.prefs.thr!==+$('thr').value||+r.prefs.sthr!==+$('sthr').value||r.prefs.lang!==(window.I18N?I18N.lang:'uz'))prefsPush()}
  const top=Math.max(0,...r.list.map(x=>x.id),...SGL.act.map(x=>x.id));
  if(SGL.seen&&quiet&&!flt){const q=LAB.newAlerts(r.list,{seen:SGL.seen,al:SGL.al,thr:+$('thr').value,sthr:+$('sthr').value,rep:SGL.rep});for(const x of q.n)if(x.pl&&(isLv(x)||normOn()))alertMe(`${isLv(x)?'⭐ Kuchli signal':'Yangi signal'} #${x.id}: ${x.dir==='buy'?'BUY':'SELL'} ${x.sym} — kirish ${f2(x.e,x.sym)}, SL ${f2(x.sl0,x.sym)} (${ppOf(x.sl0-x.e,x.sym)})${x.lk!=null?`. Narx ${f2(x.t1,x.sym)} ga yetsa, SL ni ${f2(x.lk,x.sym)} ga suring`:''}. Nishon ${f2(x.t3!=null?x.t3:x.t1,x.sym)}.`,{src:x.src,sym:x.sym,key:x.key,t:x.t})}
  if(quiet&&!flt&&top>SGL.al){SGL.al=top;_lsSet('sgal',top)}   /* xabar berilgan oxirgi id: har bir signal bir marta xabar beradi */
  if(S.tab==='signallar'||!SGL.seen){SGL.seen=top;_lsSet('sgseen',top);if(top>SGL.al){SGL.al=top;_lsSet('sgal',top)}}
  if(!bg)renderSignals()}
 catch(e){if(!bg)$('sgst').textContent=auErr(e);if(e&&e.err==='auth')auLost(AUE.auth)}
 finally{SGL.busy=false}
}
function sgFilt(L){const f=SGL.f;return f==='all'?L:L.filter(x=>sgK(x)===f)}
function sgView(){if(!matchMedia('(min-width:700px)').matches)return'list';return SGL.v||(matchMedia('(min-width:900px)').matches?'tab':'list')}   /* telefonda faqat kartalar — holat filtri bilan */
/* «Natijani qanday oʻqish kerak» — joriy roʻyxatning oʻz raqamlari bilan. Yangi qoida (v56) alohida: eski natijalar unga tegishli emas. */
function sgDiag(su,L0){
 if(!su||!su.raw||!su.raw.n)return'';
 const g=su.byG||{},b=g.gl||{done:0,pos:0,pips:0},a=g.gn||{done:0,pos:0,pips:0},old=['gt','go','gs'].map(k=>g[k]).filter(x=>x&&x.done),on=old.reduce((s,x)=>s+x.done,0),op=old.reduce((s,x)=>s+(x.pips||0),0),T=LAB.PLSL[planNow()],T0=LAB.PLST[planNow()],ln=[],pv=v=>(v>=0?'+':'−')+Math.round(Math.abs(v))+' pips';
 ln.push(b.done?`⭐ Kuchli signallar: ${b.done} ta savdo yopildi, ${b.pos} tasi foyda bilan, jami ${pv(b.pips)}.`:'⭐ Kuchli signallar boʻyicha hali savdo yopilmadi (haftasiga odatda 3 ta).');
 ln.push(`Tarixda kuchli signallarning 100 tadan ≈${Math.round(T.g)} tasi foyda bilan yopilgan, har savdoga oʻrtacha +${T.avg} pips.`);
 if(a.done)ln.push(`Oddiy signallar: ${a.done} ta savdo yopildi, ${a.pos} tasi foyda bilan, jami ${pv(a.pips)}. Tarixda oʻrtacha +${T0.avg} pips — foydasi isbotlanmagan.`);
 if(on)ln.push(`Eski qoidalar: ${on} ta savdo, jami ${pv(op)}. Zarar bergan qismlari oʻchirildi: yorilishda kirish va skalping.`);
 if(su.dup>0)ln.push(`${su.dup} ta takror signal hisobga kirmagan: ular ochiq savdo bor paytda yozilgan.`);
 ln.push('5–10 ta savdo hech narsani isbotlamaydi. Kamida 30 ta yopilgan savdodan keyin xulosa qiling. Kafolat yoʻq.');
 return `<details class="card sgdiag" open><summary><span class="h3">Natijani qanday oʻqish kerak</span></summary><ul>${ln.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></details>`;
}
function renderSignals(){
 const L0=SGL.list.filter(x=>!x.bad),nDup=L0.filter(x=>x.dup).length,L=SGL.dup?L0:L0.filter(x=>!x.dup),su=SGL.sum,eg=SGL.eng;
 if(eg&&eg.provider)SRCN=eg.provider.name;$('sgst').textContent=eg?`${eg.ses?eg.ses.label:''} · maʼlumot: ${eg.provider?(eg.provider.name==='MT5'?'MT5'+(eg.provider.acct?' ('+eg.provider.acct+')':''):eg.provider.name):'Twelve Data'}${eg.sc&&eg.sc.at?` · robot tekshiruvi ${hm(eg.sc.at)}`:''} · yangilandi ${hm(SGL.at)}${eg.err?' · ⚠️ '+eg.err:''}${eg.provider&&eg.provider.err?' · ⚠️ '+eg.provider.err:''}`:'';
 $('sgsrc').value=SGL.s||'all';$('sgper').value=SGL.per||'0';
 if(su){const a=su.all,g=su.byG||{},ss=su.byS||{},rk=num($('risk').value),pv=v=>(v>=0?'+':'−')+Math.round(Math.abs(v))+' pips',cl=v=>v>.5?'buy':v<-.5?'sell':'';
  const row=(lab,x)=>x&&x.done?`<tr><th scope="row">${lab}</th><td>${x.done}</td><td>${Math.round((x.pos||0)/x.done*100)}%</td><td class="${cl(x.pips)}">${pv(x.pips)}</td></tr>`:'';
  const tb=(cap,rows)=>rows?`<table class="st sgbt"><caption>${cap}</caption><thead><tr><th scope="col"><span class="sr">Guruh</span></th><th scope="col">Savdo</th><th scope="col">Foydada</th><th scope="col">Jami</th></tr></thead><tbody>${rows}</tbody></table>`:'';
  const per=SGL.per==='7'?'oxirgi 7 kun':SGL.per==='30'?'oxirgi 30 kun':'butun davr';
  $('sgsum').innerHTML=`<div class="sgs1"><h3 class="h3">Oltin signallari natijasi <small class="mute">${per}</small></h3>${sgFunnel(a)}</div>`
   +`<div class="sgs2"><div class="tiles"><div class="tile"><span>Jami natija</span><b class="${cl(a.pips)}">${a.done?pv(a.pips):'—'}</b><small>${a.done} savdo · ${a.done?Math.round((a.pos||0)/a.done*100):0}% foydada</small>${a.done&&rk>0?`<small>≈ ${(a.sum<0?'−':'+')+Math.abs(a.sum*rk).toFixed(1)}% balans · har savdoda ${rk}% risk bilan</small>`:''}</div><div class="tile"><span>Oʻrtacha savdo</span><b class="${a.done?cl(a.pips/a.done):''}">${a.done?pv(a.pips/a.done):'—'}</b><small>${a.done?rfm2(a.avg):''}</small></div></div></div>`
   +`<div class="sgs3">${tb('Qoida boʻyicha',row('⭐ Kuchli: $100 daraja',g.gl)+row('Oddiy: zona',g.gn)+row('Oldingi qoida (22–23-dekabr)',g.gt)+row('Eski qoida',g.go)+row('Eski skalping',g.gs))}${(()=>{const t=tb('Sessiya boʻyicha',['as','lo','ny','x'].map(k=>row(esc(LAB.SES[k]||k),ss[k])).join(''));return t?`<details class="sgses"${SGL.sesOpen?' open':''}><summary>Sessiya boʻyicha</summary>${t}</details>`:''})()}</div>`}
 $('sgdiag').innerHTML=sgDiag(su,L0);
 {const b=$('sgdup');b.hidden=!nDup;if(nDup)b.innerHTML=`<span>${nDup} ta takroriy signal ${SGL.dup?'koʻrsatilgan':'yashirilgan'}: shu yoʻnalishda ochiq savdo bor paytda yozilgan, hisobga olinmaydi.</span> <button type="button" aria-pressed="${SGL.dup}">${SGL.dup?'Yashirish':'Koʻrsatish'}</button>`}
 /* holat soni (filtrdagi roʻyxat boʻyicha) */
 const cn={all:L.length,wait:0,live:0,done:0,cancel:0};for(const x of L)cn[sgK(x)]++;
 for(const c of $('sgflt').querySelectorAll('.cnt'))c.textContent=cn[c.dataset.c]||0;
 const v=sgView();for(const b of $('sgview').children)b.setAttribute('aria-pressed',String(b.dataset.v===v));
 $('sgflt').hidden=v==='board';$('sgtabw').hidden=v!=='tab';$('sgboard').hidden=v!=='board';$('sglist').hidden=v!=='list';
 const fl=sgFilt(L),empty=`<p class="mute sgempty">${L.length?'Bu filtrda signal yoʻq.':'Hali signal yoʻq. Robot har 5 daqiqada tekshiradi — signal chiqishi bilan shu yerda va Telegramda koʻrinadi.'}</p>`;
 if(v==='tab')$('sgtb').innerHTML=fl.length?fl.map(sgRow).join(''):`<tr><td colspan="10">${empty}</td></tr>`;
 else if(v==='board'){const col=(k,t)=>{const xs=L.filter(x=>sgK(x)===k);return `<section class="sgcol ${k}" aria-label="${t}"><h3>${t} <span class="cnt">${xs.length}</span></h3><ol class="sglist">${xs.map(x=>sgCard(x,1)).join('')||'<li class="mute sgempty">—</li>'}</ol></section>`};
  $('sgboard').innerHTML=col('wait','Kutilmoqda')+col('live','Faol')+col('done','Natija')+col('cancel','Kirilmadi')}
 else $('sglist').innerHTML=fl.length?fl.map(x=>sgCard(x)).join(''):`<li>${empty}</li>`;
 $('sgmore').hidden=!(SGL.total>L.length);
 for(const id of SGL.op)sgWhyEnsure(id);
}
const f2=(v,s)=>v==null?'—':(+v).toFixed(((LAB.INS[s]||{}).dp)??2);
/* ---------- server rejimida Sozlama: Telegram ulash, parolni oʻzgartirish ---------- */
async function tgSrv(){
 if(!SRV)return;try{const r=await auCall('tg_status');if(!r.ok)throw r;
  $('tgss').textContent=!r.on?'Serverda TG_TOKEN yoʻq — Railway Variables ga bot tokenini qoʻshing.':r.err?'⚠️ '+r.err:r.chats.length?`Ulangan ✅ @${r.bot} · ${r.chats.length} ta chat`:`Bot tayyor: @${r.bot}. «Botni ulash» ni bosing.`;
  $('tgun').hidden=!r.chats.length}catch(e){$('tgss').textContent=auErr(e)}
}
/* maʼlumot manbai nomi: serverda OANDA / MT5 / Twelve Data, GitHub Pages rejimida Twelve Data */
let SRCN='',SRCC='';const srcName=()=>SRV?(SRCN||'server'):'Twelve Data';
function srvUI(){
 td('api_usage',{}).then(j=>{if(j&&j.provider){SRCN=j.provider;SRCC=j.crypto||'';pump();renderLive&&renderLive()}}).catch(()=>{});
 if(!SRV)return;
 for(const el of $('tgcard').children)if(el.tagName!=='H3'&&el.id!=='tgsrv')el.hidden=true;$('tgsrv').hidden=false;$('nsl').hidden=false;
 const h=$('tdkh');if(h)h.closest('.card').hidden=true;
 $('ltog').parentElement.hidden=true;$('rf').parentElement.hidden=true;   /* v56: serverda kuzatuv doim yoqiq, narx har soniyada yangilanadi */
 $('alink').hidden=true;$('apw').hidden=false;$('syk').closest('label').hidden=true;
 const mc=$('mt5card');for(const el of mc.children)if(el.tagName!=='H3'&&el.id!=='mt5srv')el.hidden=true;$('mt5srv').hidden=false;mc.querySelector('h3').textContent='MT5 koʻprigi — limitsiz maʼlumot';
 for(const el of document.querySelectorAll('.m5url'))el.textContent=location.origin;
}
/* MT5 koʻprigi: holat, kalit (faqat egasi), ulanishni kutish */
const M5={last:null,timer:0,until:0};
const agoS=s=>s<90?s+' soniya':s<5400?Math.round(s/60)+' daqiqa':s<172800?Math.round(s/3600)+' soat':Math.round(s/86400)+' kun';
async function m5Srv(){
 if(!SRV)return;
 try{const r=await auCall('feed_status');if(!r.ok)throw r;M5.last=r;const s=r.s||{},own=AU.role==='owner';
  $('m5own').hidden=!own;$('m5off').hidden=!(own&&r.key);if($('m5key').dataset.ok!=='1')$('m5key').textContent=r.key?'Yangi kalit yaratish':'Kalit yaratish';
  const syms=Object.entries(s.syms||{}).map(([b,n])=>b===n?b:`${b} (${n})`).join(', '),full=(s.series||[]).filter(x=>x.full).length;
  $('m5st').textContent=s.alive?`Ulangan ✅ ${s.server||''}${s.company?' · '+s.company:''} · ${syms||'instrumentlar tanlanmoqda'}${full?'':' · tarix yuklanmoqda…'} · oxirgi aloqa ${agoS(s.age||0)} oldin`
   :!r.key?(own?'Hali ulanmagan. Pastdagi qadamlarni bajaring.':'Hali ulanmagan — buni sayt egasi qiladi.')
   :s.age!=null?`Uzilgan: oxirgi aloqa ${agoS(s.age)} oldin${s.server?' ('+s.server+')':''}. Kompyuter va MT5 yoqiqmi? Hozircha robot Twelve Data bilan ishlayapti.`
   :'Kalit bor, lekin EA hali ulanmagan. EA grafikda turibdimi va WebRequest ruxsati berilganmi — tekshiring.';
 }catch(e){$('m5st').textContent=auErr(e)}
}
function m5Poll(ms){M5.until=Math.max(M5.until,Date.now()+ms);if(M5.timer)return;M5.timer=setInterval(()=>{if(Date.now()>M5.until||S.tab!=='sozlama'||document.hidden){clearInterval(M5.timer);M5.timer=0;return}m5Srv()},5000)}
/* Claude tugmasi faqat kalit boʻlsa koʻrinadi — bepul sahifalarda pullik narsa turmasin */
function aiBtns(){const on=!!KEY.get('an');for(const id of ['ai2','ais'])if($(id))$(id).hidden=!on}
/* kirish oynasi */
function auStep(n,msg,bad){
 $('auf1').hidden=n!==1;$('auf2').hidden=n!==2;$('auf3').hidden=n!==3;
 $('auh').textContent=n===1?'Saytga kirish':n===2?'Kodni kiriting':'Ikki bosqichli himoya';
 $('aun').textContent=n===1?'Emailingizni kiriting — unga 6 xonali kod yuboramiz. Faqat taklif qilingan emaillar kira oladi.':n===2?`Kod yuborildi: ${AU.email0}. Xat kelmasa, «Spam» papkasini ham tekshiring.`:'Authenticator ilovasidagi 6 xonali kodni kiriting.';
 $('aum').textContent=msg||'';$('aum').className='aum'+(bad?' bad2':'');
 setTimeout(()=>{const f=n===1?$('aue'):n===2?$('auc'):$('aut');try{f.focus()}catch(e){}},50);
}
function auShow(on){if(on&&SRV)setTimeout(srvGate,0);document.body.classList.toggle('locked',on);$('auth').hidden=!on;$('auoff').hidden=SRV||!(on&&!(typeof window.AITT_API==='string'&&API_RE.test(window.AITT_API)));if(on){drPause();const p=new URLSearchParams(location.search).get('e');if(p&&!$('aue').value)$('aue').value=p;auStep(1)}}
function auSave(r){AU.tok=r.tok;AU.email=r.email;AU.role=r.role;AU.totp=!!r.totp;_lsSet('auth',{tok:AU.tok,email:AU.email,role:AU.role,totp:AU.totp})}
function auLost(m){AU.tok='';_lsSet('auth',null);auShow(true);if(m)$('aum').textContent=m}
async function auSend(e){
 const btn=$('aus');btn.disabled=true;$('aum').textContent='Yuborilmoqda…';$('aum').className='aum';
 try{const r=await auCall('code',{email:e});if(!r.ok)throw r;AU.email0=e;$('auc').value='';auStep(2,'Kod yuborildi. 10 daqiqa amal qiladi.')}
 catch(x){$('aum').textContent=auErr(x);$('aum').className='aum bad2'}
 finally{btn.disabled=false}
}
async function auDone(r){
 auSave(r);auShow(false);$('aue').value='';$('auc').value='';$('aut').value='';
 try{history.replaceState(null,'',location.pathname+location.hash)}catch(e){}
 await syncNow(true);bootRobots();renderAcct();renderUsers();
}

/* sinxronlash: har bo‘limni birlashtirish */
const mtOf=r=>r?(r.mt||r.xt||r.ct||(r.lt?r.lt*1000:0)||r.t||r.created||0):0;
const newer=(x,y)=>mtOf(y)>mtOf(x)?y:x;
const rsPick=(x,y)=>x.st==='closed'&&y.st!=='closed'?x:y.st==='closed'&&x.st!=='closed'?y:newer(x,y);
function mergeArr(a,b,key,del,pick){
 const m=new Map();for(const x of a||[])if(x&&x[key]!=null)m.set(x[key],x);
 for(const y of b||[]){if(!y||y[key]==null)continue;const x=m.get(y[key]);m.set(y[key],x?pick(x,y):y)}
 if(del)for(const id in del){const x=m.get(id);if(x&&del[id]>=mtOf(x))m.delete(id)}
 return[...m.values()];
}
function delMerge(a,b){const o=Object.assign({},a||{});for(const k in b||{})o[k]=Math.max(o[k]||0,+b[k]||0);const cut=Date.now()-90*864e5;for(const k in o)if(o[k]<cut)delete o[k];return o}
function syncPayload(){
 const set={};for(const k of SYNC_SET){const v=LS.get(k);if(v!==null&&v!==undefined)set[k]=v}
 const st=LS.get('sts')||{};
 return{v:1,set:{ts:st.set||0,v:set},keys:LS.get('syk')!==false?{ts:st.k||0,v:{td:SRV?'':KEY.get('td'),an:KEY.get('an'),tg:KEY.get('tg')}}:null,
  journal:S.journal,jdel:LS.get('jdel')||{},trades:S.trades,tdel:LS.get('tdel')||{},rstat:RS.recs,drill:DR.res||[],A:S.A&&!S.A.sample?S.A:null,F:S.F||null};
}
function sig(d){if(!d)return'';const mx=a=>(a||[]).reduce((m,x)=>Math.max(m,mtOf(x)),0);return JSON.stringify([d.set&&d.set.ts,d.keys&&d.keys.ts,(d.journal||[]).length,mx(d.journal),Object.keys(d.jdel||{}).length,(d.trades||[]).length,mx(d.trades),Object.keys(d.tdel||{}).length,(d.rstat||[]).length,mx(d.rstat),(d.rstat||[]).filter(r=>r.st==='closed').length,(d.drill||[]).length,d.A&&d.A.t,d.F&&d.F.t])}
function syncApply(R){
 if(!R||R.v!==1)return;
 const sym0=$('sym').value;let reSet=false,aNew=false;
 AU.merging=true;
 try{
  const st=LS.get('sts')||{};
  if(R.set&&R.set.ts>(st.set||0)){for(const k in R.set.v)if(SYNC_SET.includes(k))_lsSet(k,R.set.v[k]);st.set=R.set.ts;reSet=true}
  if(R.keys&&LS.get('syk')!==false&&R.keys.ts>(st.k||0)){const v=R.keys.v||{};for(const k of['td','an','tg'])_keySet(k,v[k]||'');st.k=R.keys.ts}
  _lsSet('sts',st);
  const jdel=delMerge(LS.get('jdel'),R.jdel),tdel=delMerge(LS.get('tdel'),R.tdel);_lsSet('jdel',jdel);_lsSet('tdel',tdel);
  S.journal=mergeArr(S.journal,R.journal,'id',jdel,newer).sort((a,b)=>(b.t||0)-(a.t||0)).slice(0,1000);_lsSet('journal',S.journal);
  S.trades=mergeArr(S.trades,R.trades,'id',tdel,newer).filter(t=>t.st==='open'||t.st==='pending'||Date.now()-(t.xt||0)<6*36e5).slice(0,30);_lsSet('trades',S.trades);
  RS.recs=mergeArr(RS.recs,R.rstat,'key',null,rsPick).sort((a,b)=>a.t-b.t).slice(-1000);_lsSet('rstat',RS.recs);
  DR.res=mergeArr(DR.res||[],R.drill,'t',null,x=>x).sort((a,b)=>a.t-b.t).slice(-200);_lsSet('drill',DR.res);
  if(R.A&&(!S.A||S.A.sample||(R.A.t||0)>(S.A.t||0))){S.A=R.A;_lsSet('A',S.A);aNew=true}
  if(R.F&&(!S.F||(R.F.t||0)>(S.F.t||0))){S.F=R.F;_lsSet('F',S.F)}
 }finally{AU.merging=false}
 if(reSet){setVals(LS.get('v'));riskChips();const v0=S.view;S.view={g:LS.get('vg')==='tv'?'tv':'robot',s:LS.get('vs')==='tv'?'tv':'robot'};$('syk').checked=LS.get('syk')!==false;
  if(v0.g!==S.view.g||v0.s!==S.view.s){applyView();if(v0.g==='tv'&&S.view.g==='robot'){drawn=null;plot()}if(v0.s==='tv'&&S.view.s==='robot'){sdrawn=null;plotScalp()}}}
 onSym(false);if($('sym').value!==sym0){renderTV();if(S.liveOn)startLive();scSym()}
 if(aNew&&S.A&&S.A.sym===sym())applyA();
 renderAll();renderTG();renderScanCfg();renderKeys();if(S.tab==='jurnal')showJV(S.jv);
}
async function syncNow(force){
 if(!AU.tok||!AU.api)return;
 if(AU.busy){AU.again=true;return}
 AU.busy=true;AU.err='';renderAcct();
 try{
  const r=await auCall('pull');if(!r.ok)throw r;
  syncApply(r.data);AU.ver=r.ver;let remote=r.data;
  for(let i=0;i<4;i++){
   const p=syncPayload();if(!force&&!AU.dirty&&sig(p)===sig(remote))break;if(force&&!AU.dirty&&remote&&sig(p)===sig(remote))break;
   const w=await auCall('push',{base:AU.ver,data:p});
   if(w.ok){AU.ver=w.ver;AU.dirty=false;break}
   if(w.err==='conflict'){syncApply(w.data);AU.ver=w.ver;remote=w.data;continue}
   throw w;
  }
  AU.last=Date.now();
 }catch(e){AU.err=auErr(e);if(e&&e.err==='auth')auLost(AUE.auth)}
 finally{AU.busy=false;renderAcct();if(S.tab==='sozlama'&&AU.role==='owner')renderUsers();if(AU.again){AU.again=false;syncSoon(1500)}}
}
async function auLogout(){
 const b=$('aout');if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Rostdan chiqasizmi? Yana bosing';setTimeout(()=>{b.dataset.ok='';b.textContent='Chiqish'},5000);return}
 b.disabled=true;try{await syncNow();await auCall('logout')}catch(e){}
 for(const k of['td','an','tg'])_keySet(k,'');
 for(const k of['auth','journal','trades','rstat','drill','A','F','sts','jdel','tdel','v','scan','bt','tgcode'])try{localStorage.removeItem('aitt.'+k)}catch(e){}
 location.replace(location.pathname);
}

/* Sozlama: hisob va foydalanuvchilar */
function renderAcct(){
 if(!$('acard'))return;const on=!!AU.api&&!!AU.tok;
 $('aon').hidden=!on;$('aoff').hidden=!!AU.api;
 if(!AU.api){$('aapi').value=$('aapi').value||'';return}
 if(!on)return;
 $('awho').textContent=AU.email;$('arole').textContent=AU.role==='owner'?'egasi':'foydalanuvchi';
 $('ast').textContent=AU.busy?'Sinxronlanmoqda…':AU.err?AU.err:AU.last?`Sinxronlandi: ${hm(AU.last)} · har oʻzgarishda va har 5 daqiqada.`:'Hali sinxronlanmagan.';
 $('ast').className=AU.err?'bad2':'mute';
 $('syk').checked=LS.get('syk')!==false;
 $('a2s').textContent=AU.totp?'Yoqilgan: kirishda email kodidan keyin Authenticator kodi ham soʻraladi.':'Oʻchiq. Yoqsangiz, emailingizni kimdir egallasa ham Authenticator kodisiz kira olmaydi.';
 if(!S.a2)$('a2b').textContent=AU.totp?'Authenticatorʼni oʻchirish':'Authenticatorʼni yoqish';
}
async function renderUsers(){
 const c=$('ucard');if(!c)return;if(AU.role!=='owner'||!AU.tok){c.hidden=true;return}c.hidden=false;
 try{const r=await auCall('users');if(!r.ok)throw r;
  $('ulist').innerHTML=r.users.map(u=>`<li><div><b>${esc(u.email)}</b><span class="mute">${u.role==='owner'?'egasi':'foydalanuvchi'} · ${u.seen?'oxirgi kirish '+esc(dtU(u.seen)):'hali kirmagan'}${u.dev?` · ${u.dev} ta qurilma`:''}${u.totp?' · 2FA':''}</span></div>${u.role==='owner'?'':`<button type="button" class="sm q dg" data-urm="${esc(u.email)}">Olib tashlash</button>`}</li>`).join('');
 }catch(e){$('ums').textContent=auErr(e)}
}
function bootRobots(){
 if(AU.booted)return;AU.booted=true;
 if(S.tab!=='grafik'&&KEY.get('td')&&(SRV||LS.get('live')||LS.get('live')===null))startLive();
 if(SC.on&&S.tab!=='skalping'&&KEY.get('td'))startScalp();
 if(openTrades().length&&KEY.get('td')){ensurePoll();pump()}
}

/* ---------- tablar ---------- */
const JV=['savdo','robot','bt','mashq'];
function showJV(v){
 /* Serverda robot natijasi «Signallar tahlili» sahifasida — jurnalda takrorlanmaydi */
 {const rb=$('jvseg').querySelector('[data-jv="robot"]');if(rb)rb.hidden=!!SRV}if(SRV&&v==='robot')v='savdo';
 v=JV.includes(v)?v:'savdo';S.jv=v;LS.set('jv',v);
 for(const x of JV)$('jv-'+x).hidden=x!==v;for(const b of $('jvseg').children)b.setAttribute('aria-pressed',String(b.dataset.jv===v));
 if(v==='savdo')renderJ();
 if(v==='robot')renderRS();
 if(v==='bt'){btOpts();btUi();renderBT()}
 if(v==='mashq'){drInit();drUi()}else drPause();
}
function showTab(t){
 if(t==='tradingview'){S.view.g='tv';LS.set('vg','tv')}
 t={forecast:'prognoz',prognosis:'prognoz',signal:'signallar',eslatma:'signallar',pullik:'ai',paid:'ai',tahlil:'ai',tradingview:'grafik',today:'bugun',home:'bugun',daytrade:'asosiy',trade:'asosiy',chart:'grafik',signals:'signallar',scalping:'skalp',skalping:'skalp',scalp:'skalp',journal:'jurnal',settings:'sozlama',strategies:'strategiya',strategiyalar:'strategiya',strat:'strategiya'}[t]||t;if(!TABS.includes(t))t='asosiy';S.tab=t;if(window.shellTab)shellTab(t);
 for(const x of TABS){$('v-'+x).hidden=x!==t;const tb=$('t-'+x);if(tb)tb.setAttribute('aria-selected',String(x===t))}
 $('gear').classList.toggle('on',t==='sozlama');$('t-ai').classList.toggle('on',t==='ai');if(t==='sozlama')$('gear').setAttribute('aria-current','page');else $('gear').removeAttribute('aria-current');
 scrollTo(0,0);
 if(t==='asosiy'){renderSetup();renderHome();renderPlanCfg();if(SRV)goldTick()}
 if(t==='grafik'){applyView();if(initChart()){drawn=null;plot()}startLive();renderLive();if(window.TX)TX.open()}
 if(t==='signallar')sgOpen();else sgStop();
 if(t==='strategiya'&&window.stratsOpen)stratsOpen();
 if(t==='jurnal')showJV(S.jv);else drPause();
 if(t==='sozlama'){if(SRV)$('zintro').textContent='Sozlamalar hisobingizga saqlanadi va hamma qurilmangizda bir xil. Telegram bot shu yerdagi balans, risk, til va xabar chegarasiga amal qiladi.';renderKeys();renderPlanCfg();renderTG();renderAcct();renderUsers();tgSrv();m5Srv();if(SRV)m5Poll(6e4)}
 if(t==='asosiy')renderDay();
 if(t==='skalp'&&window.scOpen)scOpen();
 if(t==='bugun'){renderPlan();if(window.todayRender)todayRender()}
 if(t==='prognoz'){if(!SRV&&!S.liveOn)startLive();if(window.prognozOpen)prognozOpen()}
 if(t==='asosiy'&&window.prognozMini)prognozMini();
 renderTV();
}

/* ---------- sozlamalar ---------- */
function renderStart(){renderSetup();renderHome()}
function renderSetup(){
 const el=$('setup');if(!el)return;
 const nt='Notification' in window,k=!!KEY.get('td'),b=!!LS.get('sbal'),n=!nt||(Notification.permission==='granted'&&!!LS.get('notify'))||!!LS.get('nskip'),st=[k,b,n],cur=st.indexOf(false);
 el.hidden=cur<0;const tot=SRV?2:3;$('sup').textContent=(st.filter(Boolean).length-(SRV?1:0))+'/'+tot;$('su1').hidden=SRV;$('hsu').textContent='Sozlash: '+tot+' qadam';
 ['su1','su2','su3'].forEach((id,i)=>{const li=$(id);li.classList.toggle('done',st[i]);li.classList.toggle('cur',i===cur)});
 $('su1d').textContent=k?'Ulangan.':'Jonli narxlar uchun. Bepul.';
 $('su2d').textContent=b?`Balans ${money(num($('bal').value)||0)}, risk ${$('risk').value}%.`:'Lot shu boʻyicha hisoblanadi.';
 $('su3d').textContent=n&&nt&&Notification.permission==='granted'?'Yoqilgan.':n?'Keyinroq — Sozlamada yoqish mumkin.':'Signal chiqqanda va foydani qulflash vaqtida xabar keladi.';
 if(document.activeElement!==$('hbal'))$('hbal').value=$('bal').value;$('hacct').value=$('acct').value;
}
function miniRing(sc,dash,stroke){return`<svg class="rring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--line)" stroke-width="10"/><circle cx="50" cy="50" r="42" fill="none" stroke="${esc(stroke||'var(--line)')}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${esc(dash||'0 264')}" transform="rotate(-90 50 50)"/><text x="50" y="61" text-anchor="middle" font-size="32" font-family="Space Grotesk, Inter, sans-serif" font-weight="700" fill="var(--ink)">${esc(sc)}</text></svg>`}
function robotHTML(k){
 const id=k===1?'2':'3',on=k===1?S.liveOn:SC.on,key=!!KEY.get('td'),tab=k===1?'grafik':'skalping',s=tdSym();
 const head=`<div class="rh"><div><h3>${k===1?'Intraday robot':'Skalp robot'}${key&&s?`<span class="pill${on?' on':''}">${on?'Yoniq':'Oʻchiq'}</span>`:''}</h3><p class="mute">${k===1?'M15 · ishonch bali: H1 trend, BOS, RSI':'M1/M5 · Fibonacci OTE, sweep, CHoCH'}${SRV?' · server 24/7 kuzatadi, tugma faqat shu qurilmadagi xabar uchun':''}</p></div>${key&&s?`<button class="sm${on?'':' p'}" data-rob="${k}">${on?'Oʻchirish':'Yoqish'}</button>`:''}</div>`;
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
 KEY.set('an',v);aiBtns();$('kans').textContent='Tekshirilmoqda…';save();
 try{const r=await fetch('https://api.anthropic.com/v1/models?limit=1',{headers:{'x-api-key':v,'anthropic-version':AV,'anthropic-dangerous-direct-browser-access':'true'}});if(!r.ok){let j=null;try{j=await r.json()}catch{}throw{status:r.status,message:j&&j.error&&j.error.message}}$('kans').innerHTML='<span class="ok2">Kalit ishlayapti.</span> AI tahlil yoqildi.'}
 catch(e){$('kans').innerHTML=`<span class="bad2">Ishlamadi:</span> ${esc(aiErr(e))}`}
}

/* ---------- hodisalar ---------- */
document.addEventListener('input',e=>{const id=e.target.id;if(!FIELDS.includes(id))return;if(['e','sl','t1','t2'].includes(id))S.manual=true;if(id==='csym')onSym(false);save();renderSig();renderMon();renderLive();if(id==='risk')riskChips();if(id==='bal'||id==='risk')renderSetup();if(id==='thr')renderJ();if(id==='sspr')scalpRecompute();else if(['srisk','sthr','bal','risk','cs','kurs'].includes(id))renderScalp();if(['dlim','dmax','dstk','bal','risk'].includes(id))renderDay()});
document.addEventListener('change',e=>{const id=e.target.id;
 if(id==='sym'||id==='gsym'||id==='ssym'||id==='asym'||id==='fsym'){if(id!=='sym')$('sym').value=$(id).value;onSym(true);save();renderAll();renderTV();if(S.liveOn)startLive();scSym()}
 if(id==='srf'||id==='slev'){save();renderScalp();if(id==='srf')pump()}
 if(id==='acct'){save();renderSig();renderLive();renderScalp();renderSetup()}
 if(id==='rf'){save();if(S.liveOn)pump()}
 if(id==='csym'&&S.liveOn)startLive();
 if(id==='model'||id==='snd')save();
});
function riskChips(){const v=num($('risk').value);document.querySelectorAll('[data-r]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.r===v)))}
document.querySelectorAll('[data-r]').forEach(b=>b.addEventListener('click',()=>{$('risk').value=b.dataset.r;riskChips();save();renderSig();renderMon();renderLive();renderScalp();renderSetup()}));
$('tfs').addEventListener('click',e=>{const b=e.target.closest('[data-tf]');if(!b||b.dataset.tf===S.ctf)return;S.ctf=b.dataset.tf;LS.set('ctf',S.ctf);tfBtns();drawn=null;if(BARS[S.ctf]&&BARS[S.ctf].s===tdSym())plot();else{if(cs){cs.setData([]);prim.set({z:[],l:[]})}if(window.TX)TX.clear();cmsg('Grafik yuklanmoqda…',`${tdSym()||''} · ${S.ctf}`,false)}renderTV();pump()});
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
 if(!KEY.get('an')){fst('Fundamental tahlil uchun ⚙ Sozlamada Claude API kalitini kiriting. Jonli taqvim va yangiliklar Asosiy tabida bor.');return}
 S.fbusy=true;fctl=new AbortController();$('fgo').textContent='Toʻxtatish';const t0=Date.now(),tm=setInterval(()=>fst(`Internetdan qidirilmoqda… ${Math.round((Date.now()-t0)/1000)} s`),1000);
 try{await fund(fctl.signal);fst('Yangilandi · '+hm(Date.now()))}catch(e){fst(aiErr(e))}
 clearInterval(tm);S.fbusy=false;fctl=null;$('fgo').textContent='Yangilash';renderAll();checkAlerts();checkLive();
});
$('snd').addEventListener('change',()=>{if($('snd').checked)beep()});
$('tx').addEventListener('click',()=>{$('toast').hidden=true});
$('tva').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b)copy(b.dataset.c,b,'Nusxa')});
$('cpy').addEventListener('click',()=>{const t=sigText();if(!t){$('cpm').textContent='Avval darajalarni kiriting.';return}copy(t,$('cpm'),'')});
function jsm(m){const e=$('jsm');e.textContent=m;e.hidden=false;clearTimeout(S.jsmT);S.jsmT=setTimeout(()=>{e.hidden=true},8000)}
$('jsave').addEventListener('click',()=>{
 const c0=calc(),R=score(c0),A=S.A;
 if(!c0.ok){jsm('Avval kirish va SL ni kiriting.');return}
 if(A&&A.sample&&!S.manual){jsm('Namuna tahlil saqlanmaydi — oʻz tahlilingizni qiling yoki darajalarni kiriting.');return}
 S.journal.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),mt:Date.now(),t:Date.now(),sym:sym(),dir:c0.dir,sc:R?R.sc:null,src:A&&!A.sample?A.src||'shot':'manual',e:c0.E,sl:c0.SL,t1:c0.T1,t2:c0.T2,lot:+c0.lot.toFixed(2),rr1:c0.rr1!=null?+c0.rr1.toFixed(2):null,rr2:c0.rr2!=null?+c0.rr2.toFixed(2):null,res:'open',R:null,dp:dpOf(),vpl:c0.vpl||null});
 jSave();renderJ();jsm('Jurnalga saqlandi. Natijasini «Jurnal» tabida belgilang.');
});
$('jt').addEventListener('change',e=>{const s=e.target.closest('select[data-id]');if(!s)return;const r=S.journal.find(x=>x.id===s.dataset.id);if(!r)return;const v=s.value;r.mt=Date.now();r.res=v;r.R=v==='tp1'?r.rr1:v==='tp2'?(r.rr2!=null?r.rr2:r.rr1):v==='sl'?-1:v==='be'?0:null;jSave();s.blur();S.jdirty=false;renderJ()});
$('jt').addEventListener('focusout',()=>{if(S.jdirty)setTimeout(renderJ,0)});
$('jt').addEventListener('click',e=>{const b=e.target.closest('button[data-del]');if(!b)return;if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Tasdiqlash';setTimeout(()=>{b.dataset.ok='';b.textContent='Oʻchirish'},4000);return}S.journal=S.journal.filter(x=>x.id!==b.dataset.del);tomb('jdel',b.dataset.del);jSave();renderJ()});
$('jexp').addEventListener('click',()=>{const b=new Blob([JSON.stringify(S.journal,null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='savdo-jurnali-'+new Date().toLocaleDateString('sv')+'.json';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)});
$('jimp').addEventListener('change',async e=>{const fl=e.target.files[0];e.target.value='';if(!fl)return;try{const arr=JSON.parse(await fl.text());if(!Array.isArray(arr))throw 0;const ids=new Set(S.journal.map(x=>x.id));let n=0;for(const x of arr)if(x&&typeof x.id==='string'&&!ids.has(x.id)&&Number.isFinite(x.t)){S.journal.push(x);n++}S.journal.sort((a,b)=>b.t-a.t);jSave();renderJ();$('jst').textContent=n+' ta yozuv tiklandi.'}catch{$('jst').textContent='Fayl notoʻgʻri.'}});
$('ktdc').addEventListener('click',()=>checkTD());
$('kanc').addEventListener('click',checkAN);
$('ktdx').addEventListener('click',()=>{KEY.set('td','');$('ktd').value='';$('ktds').textContent='Kalit oʻchirildi.';POLL.stop=true;renderStart()});
$('kanx').addEventListener('click',()=>{KEY.set('an','');aiBtns();$('kan').value='';$('kans').textContent='Kalit oʻchirildi.'});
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

$('take2').addEventListener('click',()=>{const A=S.auto;if(!A||A.dir==='none')return;const R=score(calcA(A),A),p=pxOf(A),go=p!=null&&Math.abs(p-A.me)<=.3*Math.abs(A.me-A.sl);dlgOpen(A.pl?{mode:'swing',e:go?p:A.me,sl:A.sl,t1:A.t3!=null?A.t3:A.t1,sc:R?R.sc:null,model:A.model,pl:A.pl}:{mode:'swing',e:A.me,sl:A.sl,t1:A.t1,t2:A.t2,t3:A.t3,sc:R?R.sc:null,model:A.model})});
$('jtrack').addEventListener('click',()=>{const c0=calc(),R=score(c0);if(!c0.ok){$('cm').textContent='Avval kirish va SL ni kiriting.';return}dlgOpen({mode:'swing',e:c0.E,sl:c0.SL,t1:c0.T1,t2:c0.T2,lot:+c0.lot.toFixed(2),sc:R?R.sc:null,model:S.A&&S.A.model||''})});
$('acwhy').addEventListener('toggle',()=>{if($('acwhy').open)renderAc()});
$('tpwhy').addEventListener('toggle',()=>{if($('tpwhy').open)renderTp()});$('d76w').addEventListener('toggle',()=>{if($('d76w').open)render76()});
$('lvwhy').addEventListener('toggle',()=>{if($('lvwhy').open)lvFreqRender()});
$('fbwhy').addEventListener('toggle',()=>{if($('fbwhy').open)fbRender()});
$('lvmap').addEventListener('toggle',e=>{const d=e.target;if(d&&d.classList&&d.classList.contains('lvz')){if(d.open)LVM.open.add(d.dataset.k);else LVM.open.delete(d.dataset.k)}},true);
$('stake').addEventListener('click',()=>{const r=SC.res;if(!r||r.dir==='none'||r.e==null)return;const m=CACHE[tdSym()+'|M1'],px=m?m.bars[m.bars.length-1].c:r.e;dlgOpen({mode:'scalp',e:r.state==='go'?px:r.e,sl:r.sl,t1:r.t1,t2:r.t2,t3:r.t3,sc:r.score,model:r.model})});
$('stfs').addEventListener('click',e=>{const b=e.target.closest('[data-tf]');if(!b||b.dataset.tf===SC.tf)return;SC.tf=b.dataset.tf;LS.set('stf',SC.tf);stfBtns();sdrawn=null;plotScalp();renderTV()});
$('stog').addEventListener('click',()=>{if(SC.on)stopScalp();else startScalp()});
$('ltog').addEventListener('click',()=>{if(S.liveOn)stopLive();else startLive();renderLive()});
$('sconn').addEventListener('click',()=>{location.hash='sozlama'});
for(const i of['tde','tdsl','tdt1','tdt2','tdt3'])$(i).addEventListener('input',dlgCalc);
$('tdm').addEventListener('change',dlgCalc);
$('tdpl').addEventListener('change',()=>{dlgPl();dlgCalc()});
$('tdl').addEventListener('input',()=>{DLG.lotTouched=true;dlgCalc()});
$('tdf').addEventListener('submit',e=>{e.preventDefault();dlgSave()});
$('tdno').addEventListener('click',dlgClose);
$('tddel').addEventListener('click',()=>{const b=$('tddel');if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Tasdiqlash: oʻchirish';return}tomb('tdel',DLG.id);S.trades=S.trades.filter(x=>x.id!==DLG.id);tSave();dlgClose();renderTrades();marks();smarks()});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tadd){dlgOpen({mode:'swing',pl:planNow()});return}
 const id=b.dataset.tedit||b.dataset.tclose||b.dataset.treopen||b.dataset.thide;if(!id)return;
 const t=S.trades.find(x=>x.id===id);if(!t)return;
 if(b.dataset.tedit)dlgOpen({id:t.id,st:t.st,sym:t.sym,mode:t.mode,e:t.e,sl:t.sl,t1:t.pl?t.t3:t.t1,t2:t.t2,t3:t.pl?null:t.t3,lot:t.lot,dp:t.dp,pl:t.pl});
 else if(b.dataset.tclose){if(!(S.tconf&&S.tconf.id===id&&S.tconf.until>Date.now())){S.tconf={id,until:Date.now()+5e3};renderTrades();setTimeout(()=>{if(S.tconf&&S.tconf.id===id){S.tconf=null;renderTrades()}},5200);return}S.tconf=null;if(t.st==='pending'){Object.assign(t,{st:'closed',res:'skip',jid:'skip',xt:Date.now()});tSave();renderTrades();marks();smarks()}else closeNow(t)}
 else if(b.dataset.treopen)reopen(t);
 else if(b.dataset.thide){tomb('tdel',t.id);S.trades=S.trades.filter(x=>x!==t);tSave();renderTrades()}
});
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.k)S.dopen[d.dataset.k]=d.open},true);
$('newsd').addEventListener('toggle',renderTV);
for(const[seg,k,lk]of[['gview','g','vg'],['sview','s','vs']])$(seg).addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b||b.dataset.v===S.view[k])return;S.view[k]=b.dataset.v;LS.set(lk,S.view[k]);applyView();if(b.dataset.v==='robot'){if(k==='g'){drawn=null;plot()}else{sdrawn=null;plotScalp()}}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-rob]');if(!b)return;if(b.dataset.rob==='1'){if(S.liveOn)stopLive();else startLive()}else{if(SC.on)stopScalp();else startScalp()}renderHome()});
$('hkc').addEventListener('click',()=>checkTD($('hk'),$('hks')));
$('auf1').addEventListener('submit',e=>{e.preventDefault();if(SRV)return srvSubmit();const v=String($('aue').value||'').trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)){auStep(1,AUE.email,true);return}auSend(v)});
$('auf2').addEventListener('submit',async e=>{e.preventDefault();const c=String($('auc').value||'').replace(/\D/g,'');if(c.length!==6){$('aum').textContent='6 xonali kodni kiriting.';$('aum').className='aum bad2';return}
 $('aum').textContent='Tekshirilmoqda…';$('aum').className='aum';
 try{const r=await auCall('verify',{email:AU.email0,code:c,dev:devName()});if(!r.ok)throw r;if(r.need==='totp'){AU.ticket=r.ticket;$('aut').value='';auStep(3);return}await auDone(r)}
 catch(x){$('aum').textContent=auErr(x)+(x&&x.left!=null?` Yana ${x.left} ta urinish.`:'');$('aum').className='aum bad2'}});
$('auf3').addEventListener('submit',async e=>{e.preventDefault();const raw=String($('aut').value||'').trim(),rc=SRV&&raw.replace(/[^A-Za-z0-9]/g,'').length===10,c=rc?raw:raw.replace(/\D/g,'');if(!rc&&c.length!==6)return;
 try{const r=await auCall('verify2',{ticket:AU.ticket,code:c});if(!r.ok)throw r;await auDone(r)}
 catch(x){$('aum').textContent=auErr(x)+(x&&x.left!=null?` Yana ${x.left} ta urinish.`:'');$('aum').className='aum bad2';if(x&&x.err==='expired')auStep(1,AUE.expired,true)}});
$('auback').addEventListener('click',()=>auStep(1));
for(const id of['thr','sthr'])$(id).addEventListener('change',prefsPush);
$('sgflt').addEventListener('click',e=>{const b=e.target.closest('button[data-f]');if(!b)return;SGL.f=b.dataset.f;for(const x of $('sgflt').children)x.setAttribute('aria-pressed',String(x===b));renderSignals()});
$('sgview').addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(!b)return;SGL.v=b.dataset.v;LS.set('sgv',SGL.v);renderSignals()});
for(const [id,k] of [['sgsrc','s'],['sgper','per']])$(id).addEventListener('change',e=>{SGL[k]=e.target.value;SGL.n=150;SGL.op.clear();sgLoad()});
$('sgdup').addEventListener('click',e=>{if(!e.target.closest('button'))return;SGL.dup=!SGL.dup;renderSignals()});
for(const id of['ssum','rb3'])$(id).addEventListener('click',e=>{const a=e.target.closest('[data-sgid]');if(a)SGL.op.add(+a.dataset.sgid)});
$('sgtb').addEventListener('click',e=>{const b=e.target.closest('button[data-sgx]');if(!b)return;const id=+b.dataset.sgx;if(SGL.op.has(id))SGL.op.delete(id);else SGL.op.add(id);renderSignals();const nb=$('sgtb').querySelector(`[data-sgx="${id}"]`);if(nb)nb.focus()});
$('v-signallar').addEventListener('toggle',e=>{const d=e.target;if(d&&d.classList&&d.classList.contains('sgses')){SGL.sesOpen=d.open;return}if(d&&d.classList&&d.classList.contains('sgs3')){SGL.allOpen=d.open;return}if(!d||d.tagName!=='DETAILS'||!d.dataset.id)return;const id=+d.dataset.id;if(d.open){SGL.op.add(id);sgWhyEnsure(id)}else SGL.op.delete(id)},true);
$('v-signallar').addEventListener('change',async e=>{const sl=e.target.closest('select.sgms');if(!sl)return;const id=+sl.dataset.id,x=SGL.list.find(y=>y.id===id);if(!x)return;const m=sl.value;sl.disabled=true;try{const r=await auCall('mark',{id,m});if(!r.ok)throw r;x.mark=m;renderSignals()}catch(er){alertMe(auErr(er));sl.value=x.mark||''}finally{sl.disabled=false}});
$('sgmoreb').addEventListener('click',()=>{SGL.n=Math.min(500,(SGL.n||150)+150);sgLoad()});
for(const id of ['tglot','tgcx','tgzn','tgns'])$(id).addEventListener('change',prefsPush);
$('tgns').addEventListener('change',()=>{if(S.auto){if(isTr()&&BARS.M15&&BARS.M15.s===tdSym())recompute();else renderLive()}});
$('tglink').addEventListener('click',async()=>{const b=$('tglink');b.disabled=true;try{const r=await auCall('tg_link');if(!r.ok)throw r;$('tgl').hidden=false;$('tgl').innerHTML=`Telegramda oching va <b>Start</b> ni bosing (15 daqiqa amal qiladi): <a href="${esc(r.link)}" target="_blank" rel="noopener">${esc(r.link)}</a>`;try{window.open(r.link,'_blank','noopener')}catch(x){}setTimeout(tgSrv,15e3)}catch(e){$('tgss').textContent=e&&e.err==='tgdown'&&e.msg?'⚠️ '+e.msg:auErr(e)}finally{b.disabled=false}});
$('m5key').addEventListener('click',async()=>{const b=$('m5key');
 if(M5.last&&M5.last.key&&b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Eski kalit oʻchadi — yana bosing';setTimeout(()=>{b.dataset.ok='';b.textContent='Yangi kalit yaratish'},5000);return}
 b.dataset.ok='';b.disabled=true;
 try{const r=await auCall('feed_key');if(!r.ok)throw r;$('m5k').value=r.key;$('m5kw').hidden=false;try{await navigator.clipboard.writeText(r.key);$('m5kc').textContent='Nusxalandi';setTimeout(()=>{$('m5kc').textContent='Nusxalash'},3000)}catch(x){}await m5Srv();m5Poll(5*6e4)}
 catch(e){$('m5st').textContent=auErr(e)}finally{b.disabled=false}});
$('m5kc').addEventListener('click',()=>{$('m5k').select();copy($('m5k').value,$('m5kc'),'Nusxalash')});
$('m5off').addEventListener('click',async()=>{const b=$('m5off');if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Rostdan uzilsinmi? Yana bosing';setTimeout(()=>{b.dataset.ok='';b.textContent='MT5 ni uzish'},5000);return}
 b.dataset.ok='';b.textContent='MT5 ni uzish';try{const r=await auCall('feed_off');if(!r.ok)throw r;$('m5kw').hidden=true;$('m5k').value='';await m5Srv()}catch(e){$('m5st').textContent=auErr(e)}});
$('tgun').addEventListener('click',async()=>{try{const r=await auCall('tg_unlink');if(!r.ok)throw r;$('tgl').hidden=true;tgSrv()}catch(e){$('tgss').textContent=auErr(e)}});
$('apok').addEventListener('click',async()=>{const o=$('apo').value,n=$('apn').value;if(n.length<8){$('apm').textContent=AUE.weak;return}try{const r=await auCall('passwd',{old:o,password:n});if(!r.ok)throw r;$('apo').value='';$('apn').value='';$('apm').textContent='Parol oʻzgartirildi. Boshqa qurilmalardagi kirishlar yopildi.'}catch(e){$('apm').textContent=auErr(e)}});
$('auoff').addEventListener('click',()=>{try{localStorage.removeItem('aitt.api');localStorage.removeItem('aitt.auth')}catch(e){}location.replace(location.pathname+'#sozlama')});
$('aures').addEventListener('click',()=>{if(AU.email0)auSend(AU.email0)});
$('aout').addEventListener('click',auLogout);
$('asn').addEventListener('click',()=>syncNow(true));
$('syk').addEventListener('change',()=>{LS.set('syk',$('syk').checked);renderAcct()});
$('alink').addEventListener('click',async()=>{const u=location.origin+location.pathname+'?api='+encodeURIComponent(AU.api)+'&e='+encodeURIComponent(AU.email);try{await navigator.clipboard.writeText(u);$('ast').textContent='Havola nusxalandi — boshqa qurilmada oching va shu email bilan kiring.'}catch{$('ast').textContent=u}});
$('aapis').addEventListener('click',async()=>{const v=String($('aapi').value||'').trim();if(!API_RE.test(v)){$('aapim').textContent='Manzil https://script.google.com/macros/s/…/exec koʻrinishida boʻlishi kerak.';return}
 $('aapim').textContent='Tekshirilmoqda…';const old=AU.api;AU.api=v;
 try{const r=await auCall('hello');if(!r.ok)throw r;_lsSet('api',v);$('aapim').textContent='Ulandi. Endi Google hisobingiz emaili bilan kiring.';renderAcct();auShow(true)}
 catch(x){AU.api=old;$('aapim').textContent='Ulanib boʻlmadi: '+auErr(x)+' Web app «Anyone» uchun joylanganini tekshiring.'}});
$('a2b').addEventListener('click',async()=>{
 if(S.a2){S.a2=null;$('a2f').hidden=true;$('a2set').hidden=true;renderAcct();return}
 if(AU.totp){S.a2='off';$('a2f').hidden=false;$('a2set').hidden=true;$('a2b').textContent='Bekor qilish';$('a2s').textContent='Oʻchirish uchun Authenticator kodini kiriting.';$('a2c').value='';$('a2c').focus();return}
 try{const r=await auCall('totp_init');if(!r.ok)throw r;S.a2='on';$('a2k').textContent=r.secret.replace(/(.{4})/g,'$1 ').trim();$('a2u').href=r.uri;$('a2set').hidden=false;$('a2f').hidden=false;$('a2b').textContent='Bekor qilish';$('a2s').textContent='Kalitni ilovaga qoʻshing va ilova koʻrsatgan 6 xonali kodni kiriting.';$('a2c').value=''}
 catch(x){$('a2s').textContent=auErr(x)}});
$('a2ok').addEventListener('click',async()=>{const c=String($('a2c').value||'').replace(/\D/g,'');if(c.length!==6){$('a2s').textContent='6 xonali kodni kiriting.';return}
 try{const r=await auCall(S.a2==='off'?'totp_off':'totp_on',{code:c});if(!r.ok)throw r;if(r.codes){$('a2rc').hidden=false;$('a2rc').textContent='Tiklash kodlari — faqat hozir koʻrinadi, yozib qoʻying (telefon yoʻqolsa shular bilan kirasiz):\n'+r.codes.join('   ')}AU.totp=!!r.totp;_lsSet('auth',{tok:AU.tok,email:AU.email,role:AU.role,totp:AU.totp});S.a2=null;$('a2f').hidden=true;$('a2set').hidden=true;renderAcct()}
 catch(x){$('a2s').textContent=auErr(x)}});
$('uinb').addEventListener('click',async()=>{const v=String($('uinv').value||'').trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)){$('ums').textContent=AUE.email;return}
 $('uinb').disabled=true;$('ums').textContent='Taklif yuborilmoqda…';
 try{const r=await auCall('invite',{email:v,site:location.origin+location.pathname});if(!r.ok)throw r;if(r.link){$('ums').innerHTML=`<b>${esc(v)}</b> uchun taklif havolasi (7 kun). Shu odamga yuboring — u parol oʻylab topib kiradi:<input class="lnk" readonly value="${esc(r.link)}" onclick="this.select()">`;try{navigator.clipboard.writeText(r.link)}catch(x){}}else $('ums').textContent=`Taklif xati yuborildi: ${v}. U faqat shu email bilan kira oladi.`;$('uinv').value='';renderUsers()}
 catch(x){$('ums').textContent=auErr(x)}finally{$('uinb').disabled=false}});
$('ulist').addEventListener('click',async e=>{const b=e.target.closest('[data-urm]');if(!b)return;if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Tasdiqlash';setTimeout(()=>{b.dataset.ok='';b.textContent='Olib tashlash'},4000);return}
 try{const r=await auCall('remove',{email:b.dataset.urm});if(!r.ok)throw r;$('ums').textContent=`Olib tashlandi: ${b.dataset.urm}. Endi u kira olmaydi.`;renderUsers()}catch(x){$('ums').textContent=auErr(x)}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&AU.tok&&Date.now()-AU.last>6e4)syncNow()});
$('jvseg').addEventListener('click',e=>{const b=e.target.closest('[data-jv]');if(b)showJV(b.dataset.jv)});
$('rsper').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b){S.rsper=b.dataset.v;LS.set('rsper',S.rsper);renderRS()}});
$('rssrc').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b){S.rssrc=b.dataset.v;LS.set('rssrc',S.rssrc);renderRS()}});
$('rsclr').addEventListener('click',()=>{const b=$('rsclr');if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Rostdan tozalansinmi? Yana bosing';setTimeout(()=>{b.dataset.ok='';b.textContent='Statistikani tozalash'},5000);return}RS.recs=[];RS.dirty=true;rsSave();b.dataset.ok='';b.textContent='Statistikani tozalash';renderRS()});
$('plo').addEventListener('click',async e=>{const b=e.target.closest('button[data-pl]');if(!b||b.disabled)return;const k=b.dataset.pl;if(k===planNow())return;
 if(!SRV){LS.set('gplan',k);renderPlanCfg();$('plst').textContent='Saqlandi — keyingi signaldan boshlab amal qiladi.';if(S.auto)recompute();return}
 b.disabled=true;try{const r=await auCall('gold_plan',{pl:k});if(!r.ok)throw r;if(SGL.eng)SGL.eng.plan=r.plan;$('plst').textContent='Saqlandi — keyingi signaldan boshlab amal qiladi.';renderPlanCfg();if(S.auto)recompute()}catch(er){$('plst').textContent=auErr(er)}finally{b.disabled=false}});
$('btk').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b||BT.busy)return;S.btk=b.dataset.v;LS.set('btk',S.btk);btOpts()});
$('btgo').addEventListener('click',btRun);
$('btx').addEventListener('click',()=>btStop('Toʻxtatildi.'));
$('drtf').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b||b.dataset.v===DR.tf)return;DR.tf=b.dataset.v;for(const x of $('drtf').children)x.setAttribute('aria-pressed',String(x.dataset.v===DR.tf));$('drrob').disabled=DR.tf!=='M15';drNew()});
$('drnew').addEventListener('click',drNew);
$('drstep').addEventListener('click',()=>{drPause();drStep(1)});
$('drplay').addEventListener('click',drPlay);
$('drend').addEventListener('click',()=>{drPause();let k=0;while(DR.pos&&!DR.pos.done&&k++<400&&drStep(1));});
$('drbuy').addEventListener('click',()=>drOpen('buy'));
$('drsell').addEventListener('click',()=>drOpen('sell'));
$('drrob').addEventListener('change',drDraw);
$('tgk').addEventListener('input',()=>KEY.set('tg',$('tgk').value.trim()));
$('tgkv').addEventListener('click',()=>{const i=$('tgk'),sh=i.type==='password';i.type=sh?'text':'password';$('tgkv').textContent=sh?'Yashirish':'Koʻrsatish'});
$('tgwin').addEventListener('change',()=>LS.set('tgwin',$('tgwin').value));
$('tgsc').addEventListener('change',()=>LS.set('tgsc',$('tgsc').value==='1'));
$('tgbr').addEventListener('change',()=>LS.set('tgbr',$('tgbr').value));
$('tgcode2').addEventListener('click',async()=>{const tg=$('tgk').value.trim();KEY.set('tg',tg);if(!KEY.get('td')){$('tgs').textContent='Avval Twelve Data kalitini ulang (yuqorida).';return}if(!/^\d{5,}:[\w-]{20,}$/.test(tg)){$('tgs').textContent='Avval BotFather bergan bot tokenini toʻliq joylang.';return}$('tgs').textContent='Kod tayyorlanmoqda…';try{const r=await fetch('bot/Code.gs?v=62',{cache:'no-store'});if(!r.ok)throw 0;const t="var AITT_BOT_CFG='"+tgBlob()+"'; // sizning sozlamangiz — bu faylni hech kimga bermang\n"+(await r.text());await navigator.clipboard.writeText(t);$('tgs').textContent=`Bot kodi nusxalandi (${Math.round(t.length/1024)} KB). Unda tokeningiz va sozlamangiz bor. script.google.com da yangi loyihaga joylang, saqlang va «ornatish» ni Run qiling.`}catch{$('tgs').textContent='Nusxalab boʻlmadi — pastdagi «Code.gs» havolasidan yuklab oling va matnini joylang.'}});
if($('tgcp'))$('tgcp').addEventListener('click',async()=>{
 const tg=$('tgk').value.trim();KEY.set('tg',tg);
 if(!KEY.get('td')){$('tgs').textContent='Avval Twelve Data kalitini ulang (yuqorida).';return}
 if(!/^\d{5,}:[\w-]{20,}$/.test(tg)){$('tgs').textContent='Bot tokeni notoʻgʻri koʻrinadi. BotFather bergan «123456789:AA…» koʻrinishidagi matnni toʻliq joylang.';return}
 const b=tgBlob();let ok=false;try{await navigator.clipboard.writeText(b);ok=true}catch{}
 const ta=$('tgblob');ta.value=b;ta.hidden=ok;if(!ok){ta.focus();ta.select()}
 $('tgs').textContent=ok?'Kalit matni nusxalandi. Apps Script → ⚙ Loyiha sozlamalari → Script properties → AITT_BOT ga joylang.':'Avtomatik nusxalab boʻlmadi — pastdagi matnni belgilab, nusxalang.';
});
$('tgnew').addEventListener('click',()=>{const b=$('tgnew');if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Rostdanmi? Yana bosing';setTimeout(()=>{b.dataset.ok='';b.textContent='Yangi kod'},4000);return}b.dataset.ok='';b.textContent='Yangi kod';try{localStorage.removeItem('aitt.tgcode')}catch(e){}LS.set('tgcode',null);renderTG();$('tgs').textContent='Yangi kod tayyor. Endi «Bot kodini nusxalash» ni bosib, Apps Scriptʼdagi kodni almashtiring, saqlang va Manage deployments → New version qiling. Soʻng botga yangi kodni yuboring.'});
$('tgcc').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(tgCode());$('tgs').textContent='Kod nusxalandi — uni botingizga yuboring.'}catch{$('tgs').textContent='Kodni qoʻlda yozing: '+tgCode()}});
$('mt5f').addEventListener('change',async e=>{const fl=e.target.files[0];e.target.value='';if(!fl)return;$('mt5s').textContent='Oʻqilmoqda…';try{$('mt5s').textContent=await mt5Import(fl)}catch(err){$('mt5s').textContent='Fayl oʻqilmadi: '+str(err&&err.message,120)}});
document.addEventListener('pointermove',e=>{if(e.target.closest&&e.target.closest('svg.eq'))eqHover(e)},{passive:true});
document.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('svg.eq'))eqHover(e)},{passive:true});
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
 $('gsym').innerHTML=$('sym').innerHTML;$('ssym').innerHTML=$('sym').innerHTML;$('asym').innerHTML=$('sym').innerHTML;$('fsym').innerHTML=[...$('sym').options].filter(o=>TD[o.value]).map(o=>o.outerHTML).join('');
 S.view={g:LS.get('vg')==='tv'?'tv':'robot',s:LS.get('vs')==='tv'?'tv':'robot'};
 AU.api=auApi();{const a=LS.get('auth');if(a&&a.tok&&AU.api){AU.tok=a.tok;AU.email=a.email||'';AU.role=a.role||'';AU.totp=!!a.totp}}
 setVals(LS.get('v'));jLoad();riskChips();rsLoad();drLoad();
 S.jv=LS.get('jv')||'savdo';SGL.v=['tab','board','list'].includes(LS.get('sgv'))?LS.get('sgv'):'';S.rsper=LS.get('rsper')||'30';S.rssrc=LS.get('rssrc')||'all';S.btk=LS.get('btk')==='scalp'?'scalp':'intra';
 const tr=LS.get('trades');S.trades=Array.isArray(tr)?tr.filter(t=>t&&t.id&&t.e>0&&t.sl0>0):[];
 SC.tf='M1';stfBtns();SC.on=false;
 S.F=LS.get('F')||null;S.A=LS.get('A')||null;
 if(!S.A&&sym()==='XAUUSD'){S.A=Object.assign({},SAMPLE,{t:Date.now()-12*6e4});if(num($('e').value)==null)applyA()}
 const c=LS.get('ctf');S.ctf=['M15','H1','H4','D1'].includes(c)?c:'M15';tfBtns();
 onSym(false);
 S.last=(score()||{}).sc;if(S.last===undefined)S.last=null;
 renderStart();renderAll();tick();setInterval(tick,3e4);
 const ro=new ResizeObserver(()=>draw());ro.observe($('map'));
 srvUI();aiBtns();showTab(location.hash.slice(1));renderLog();setInterval(tstat,1e4);
 if(SRV){$('logcard').hidden=true;$('plan').hidden=true;/* serverda kun rejasi — «Bugun» kartalari *//* serverda hamma xabar va setap «Signallar tahlili»da */setInterval(()=>{if(AU.tok&&S.tab!=='signallar')sgLoad(true)},12e4);{const sg0=n=>{if(AU.tok){sgLoad(true);newsLoad()}else if(n<8)setTimeout(()=>sg0(n+1),1500)};setTimeout(()=>sg0(0),1200)}setInterval(newsLoad,30*6e4)}
 if(AU.api&&!AU.tok)auShow(true);else bootRobots();
 if(AU.tok){syncNow();auCall('me').then(r=>{if(r&&r.ok){AU.role=r.role;AU.totp=!!r.totp;_lsSet('auth',{tok:AU.tok,email:r.email,role:r.role,totp:AU.totp});renderAcct();renderUsers()}else if(r&&r.err==='auth')auLost(AUE.auth)}).catch(()=>{})}
 setInterval(()=>{if(AU.tok&&!document.hidden)syncNow()},5*6e4);
 renderAcct();
 if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
/* grafik asboblari: qatlamlar, toʻliq ekran, jonli narx */
$('glay').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(!b)return;const Y=LAYS();Y[b.dataset.l]=Y[b.dataset.l]?0:1;LS.set('lay56',Y);layBtns();marks()});
$('gfs').addEventListener('click',()=>{const on=document.body.classList.toggle('gfull');$('gfs').setAttribute('aria-pressed',String(on));if(ch)setTimeout(()=>ch.timeScale().scrollToRealTime(),60)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('gfull')){document.body.classList.remove('gfull');$('gfs').setAttribute('aria-pressed','false')}});
layBtns();setInterval(liveTick,1000);setInterval(goldTick,3000);
if(window.CD){const cr=()=>!!ins().c;CD.strip($('tvcd'),{tfs:['M1','M5','M15','H1','H4','D1'],crypto:cr});CD.strip($('stvcd'),{tfs:['M1','M5','M15','H1','H4'],crypto:cr})}
addEventListener('langchange',()=>{if(ch){ch.timeScale().applyOptions({tickMarkFormatter:tick2});marks()}if(sch)sch.timeScale().applyOptions({tickMarkFormatter:tick2})});
/* boshqa fayllar (today.js, draw.js …) uchun kichik oyna */
window.APP={get SRV(){return SRV},normOn,dt,calcL,money,minWarn,curveSVG,dtU,fL,alertMe:(m,g)=>alertMe(m,g),td,objBars,hasKey:()=>!!KEY.get('td'),accChip:x=>accChip(accFn()(x)),auCall,auErr,S,$,showTab,get AU(){return AU},chart:()=>({ch,cs,sym:tdSym(),bars:BARS[S.ctf],sec:TFS[S.ctf],tf:S.ctf}),schart:()=>({sch,scs,tf:SC.tf,drawn:sdrawn}),marks:()=>marks(),bars:tf=>{const B=BARS[tf];return B&&B.s===tdSym()?B:null},sym:()=>sym(),act:()=>act()};
start();
})();
