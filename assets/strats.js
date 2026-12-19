/* «Strategiyalar» sahifasi: roʻyxatdagi har bir strategiyaning tarixdagi natijasi (server laboratoriyasi),
   hozir signal berayotganlari va qaysilari ballga qoʻshilishi. Maʼlumot: strats RPC (60 s kesh). */
(function(){
 'use strict';
 const A=()=>window.APP||{},el=id=>document.getElementById(id);
 const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const ORDER=['XAUUSD','EURUSD','GBPUSD','USDJPY','XAGUSD','AUDUSD','USDCAD','USDCHF','GBPJPY','EURJPY','BTCUSD','ETHUSD'];
 const FAMN={pa:'Price action',ict:'ICT',smc:'SMC',ind:'Indikatorlar',fib:'Fibonachchi',harm:'Garmonik naqshlar',chart:'Grafik naqshlari',vol:'Hajm',liq:'Likvidlik',trend:'Trend',mr:'Oʻrtachaga qaytish',news:'Yangiliklar va fundamental',ses:'Sessiyalar',quant:'Kvant va ilgʻor usullar',other:'Boshqalar'};
 const STN={proven:'Isbotlangan',maybe:'Istiqbolli',none:'Ustunligi yoʻq',bad:'Zararli',few:'Kam savdo',na:'Sinab boʻlmadi'};
 const NAR={vol:'Hajm maʼlumoti yoʻq',partner:'Juftlik instrumentining tarixi yoʻq',err:'Hisoblashda xato'};
 const WHY={flow:'Birja savdo oqimi (bid/ask delta) kerak — forexda markaziy hajm yoʻq',newsh:'Yangiliklar arxivi yoʻq — tarixda sinab boʻlmaydi. «Bugun» sahifasida jonli ishlatiladi',pair:'Ikki instrumentda bir vaqtda savdo talab qiladi',arb:'Juda tez ulanish yoki birjalar orasidagi farq kerak — chakana savdoda imkonsiz',opt:'Opsion maʼlumoti yoʻq',sent:'Kayfiyat (sentiment) maʼlumoti yoʻq',ml:'Bu laboratoriyaning oʻzi: har bir qoida tarixda sinaladi. Alohida ML modeli qoʻshilmadi — kam maʼlumotda oʻzini aldaydi',mc:'Signal emas — risk hisobi: istiqbolli strategiyalar uchun Monte Carlo pasayishi koʻrsatiladi',mm:'Kirish qoidasi emas — pozitsiya hajmini boshqarish usuli',danger:'Xavfli — hisobni yoʻqotish ehtimoli katta, ishlatilmaydi',excl:'Siz soʻraganingizdek, faqat skalping va day trade',robot:'Bu robotning oʻzi — natijasi «Signallar tahlili» sahifasida',copy:'Boshqa treyderni nusxalash — strategiya emas',hedge:'Qarama-qarshi pozitsiya — kirish qoidasi emas'};
 const MON=['yan','fev','mar','apr','may','iyn','iyl','avg','sen','okt','noy','dek'];
 const T={sym:null,mode:'d',f:'good',cat:null,c:new Map(),busy:false,timer:0,err:''};
 const Rf=v=>v==null||!isFinite(v)?'—':(v>=0?'+':'−')+Math.abs(v).toFixed(2)+'R';
 const n0=v=>(+v||0).toLocaleString('en-US');
 const dm=t=>{const d=new Date(t*1000);return d.getDate()+'-'+MON[d.getMonth()]};
 const dmt=t=>{const d=new Date(t*1000);return dm(t)+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
 const ago=ms=>{const m=Math.round((Date.now()-ms)/6e4);return m<60?`${Math.max(1,m)} daqiqa oldin yangilandi`:m<2880?`${Math.round(m/60)} soat oldin yangilandi`:`${Math.round(m/1440)} kun oldin yangilandi`};
 const badge=st=>`<span class="sbd ${esc(st)}">${esc(STN[st]||st)}</span>`;
 const nm=id=>T.cat&&T.cat.byId[id]?T.cat.byId[id].name:id;
 function prepCat(c){c.byId={};for(const x of c.list)if(x.id&&!c.byId[x.id])c.byId[x.id]=x;c.names={};for(const x of c.list){for(const r of [x.id,...(x.alias||[])])if(r){(c.names[r]=c.names[r]||[]).includes(x.name)||c.names[r].push(x.name)}}return c}
 async function load(force){
  const sym=T.sym,mode=T.mode,k=sym+'|'+mode,c=T.c.get(k);
  if(!force&&c&&Date.now()-c.at<6e4){render();return}
  if(!A().SRV){render();return}
  T.busy=true;render();
  try{const r=await A().auCall('strats',{sym,mode,cat:T.cat?0:1});if(r&&r.ok){if(r.cat)T.cat=prepCat(r.cat);T.c.set(k,Object.assign({at:Date.now()},r));T.err=''}else T.err=r&&r.err==='auth'?'Kirish kerak':'Maʼlumot olinmadi'}
  catch(e){T.err='Server bilan aloqa yoʻq'}
  finally{T.busy=false;render()}
 }
 function head(d){
  const rep=d&&d.rep,st=d&&d.st||{},own=A().AU&&A().AU.role==='owner',cur=T.sym+' '+T.mode,run=st.cur===cur||(st.queue||[]).includes(cur);
  const btn=own?`<button type="button" class="sm" id="strun"${run?' disabled':''}>${run?'Tekshirilmoqda…':'Qayta tekshirish'}</button>`:'';
  if(!rep||!rep.rows||!rep.rows.length){
   return `<p><b>Bu instrument hali tekshirilmagan.</b></p><p class="mute">${rep&&rep.err?esc(rep.err):st.busy?'Server hozir strategiyalarni sinamoqda — bir necha daqiqada tayyor boʻladi.':'Server har kuni barcha instrumentlarni tekshiradi.'}${(st.queue||[]).length?` Navbatda: ${st.queue.length} ta.`:''}</p>${btn}`;
  }
  const c=s=>rep.rows.filter(r=>r.st===s).length,tested=rep.rows.filter(r=>r.st!=='na').length,pv=c('proven');
  const tf=T.mode==='s'?'M5':'M15';
  return `<div class="sth"><div class="stk${pv?' on':''}"><b class="num">${pv}</b><span>isbotlangan</span></div><div class="stk"><b class="num">${c('maybe')}</b><span>istiqbolli</span></div><div class="stk"><b class="num">${tested}</b><span>sinaldi</span></div></div>
   <p class="mute">${n0(rep.bars)} sham (${tf}) · ${dm(rep.from)} – ${dm(rep.to)} · ${esc(rep.src||'')} · ${ago(rep.at)}</p>
   <p class="stnote">${pv?`Ballga faqat isbotlanganlar qoʻshiladi: shu yoʻnalishda signal bersa +5, qarshi boʻlsa −5 (bogʻliq guruhdan bittasi, jami ±10).`:`Hozircha bu instrumentda tarixda isbotlangan strategiya yoʻq. Shuning uchun ball faqat robotning asosiy omillaridan — tasodifiy natijaga ishonmaymiz.`}</p>
   <div class="fh">${btn}${run?'<span class="mute">Navbatda — natija bir necha daqiqada yangilanadi.</span>':''}</div>`;
 }
 function nowHTML(d){
  if(!d)return '';const rep=d.rep,now=d.now,R=new Map(((rep&&rep.rows)||[]).map(r=>[r.id,r]));
  if(now==null)return `<h3 class="h3">Hozir signal berayotganlar</h3><p class="mute">${T.mode==='s'&&!d.free?'Skalping uchun jonli tekshiruv OANDA, Bitstamp yoki MT5 bilan ishlaydi (Twelve Data limitini yemaslik uchun).':'Hozirgi shamlar hali yuklanmadi.'}</p>`;
  const rank={proven:0,maybe:1,none:2,few:3,bad:4,na:5},L=now.slice().sort((a,b)=>(rank[(R.get(a.id)||{}).st]??6)-(rank[(R.get(b.id)||{}).st]??6)||a.ago-b.ago);
  if(!L.length)return `<h3 class="h3">Hozir signal berayotganlar</h3><p class="mute">Oxirgi ${T.mode==='s'?4:3} ta yopilgan shamda hech bir strategiya signal bermadi.</p>`;
  const one=s=>{const r=R.get(s.id)||{},up=s.d>0;return `<li class="${esc(r.st||'')}"><span class="${up?'up':'dn'}" aria-label="${up?'BUY':'SELL'}">${up?'▲':'▼'}</span><b translate="no">${esc(nm(s.id))}</b>${r.st?badge(r.st):''}<small class="mute">${s.ago?`${s.ago} sham oldin`:'oxirgi shamda'}</small></li>`};
  const top=L.filter(s=>{const st=(R.get(s.id)||{}).st;return st==='proven'||st==='maybe'}),rest=L.filter(s=>!top.includes(s));
  const buy=L.filter(s=>s.d>0).length,sell=L.length-buy;
  return `<div class="fh"><h3 class="h3">Hozir signal berayotganlar</h3><span class="mute">${buy} BUY · ${sell} SELL</span></div>
   ${top.length?`<ul class="stnow">${top.map(one).join('')}</ul>`:'<p class="mute">Isbotlangan yoki istiqbolli strategiyalardan signal yoʻq.</p>'}
   ${rest.length?`<details class="stmore"><summary>Qolganlari (${rest.length}) — tarixda ustunligi isbotlanmagan</summary><ul class="stnow">${rest.map(one).join('')}</ul></details>`:''}`;
 }
 // Jamlanma natija (R) egri chizigʻi: bitta chiziq, nol chizigʻi, oxirgi nuqta; jadval varianti — «Oxirgi savdolar»
 const EXN={tp:'TP',sl:'SL',time:'Vaqt tugadi',gap:'Gap'};
 function eqHTML(r){
  const e=r.eq;if(!Array.isArray(e)||e.length<3)return '';
  const W=320,H=92,px=8,rx=34,py=10,lo=Math.min(0,...e),hi=Math.max(0,...e),sp=hi-lo||1,last=e[e.length-1];
  const X=i=>px+i*(W-px-rx)/(e.length-1),Y=v=>py+(hi-v)*(H-2*py)/sp;
  const pts=e.map((v,i)=>X(i).toFixed(1)+','+Y(v).toFixed(1)).join(' '),y0=Y(0).toFixed(1);
  const up=last>=0;
  return `<figure class="steq ${up?'up':'dn'}"><figcaption><span>Jamlanma natija</span><b class="num ${up?'up':'dn'}">${Rf(last)}</b></figcaption>
   <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Jamlanma natija egri chizigʻi"><line class="z" x1="${px}" x2="${W-rx+6}" y1="${y0}" y2="${y0}"/><text class="zt" x="${W-rx+12}" y="${(+y0+4).toFixed(1)}">0R</text><polyline points="${pts}"/><circle cx="${X(e.length-1).toFixed(1)}" cy="${Y(last).toFixed(1)}" r="4.5"/></svg>
   ${r.et?`<div class="steqx"><span>${dm(r.et[0])}</span><span>${dm(r.et[1])}</span></div>`:''}</figure>`;
 }
 function tlHTML(r){
  const L=r.tl;if(!Array.isArray(L)||!L.length)return '';
  return `<div class="sttlw"><h5 class="sttlh">Oxirgi savdolar</h5><table class="sttl"><thead><tr><th>Vaqt</th><th>Yoʻnalish</th><th>Yopilish</th><th>Natija</th></tr></thead><tbody>${L.slice().reverse().map(([t,d,R,x])=>`<tr><td>${dmt(t)}</td><td class="${d>0?'up':'dn'}"><i aria-hidden="true">${d>0?'▲':'▼'}</i> ${d>0?'BUY':'SELL'}</td><td>${esc(EXN[x]||x||'')}</td><td class="num ${R>0?'up':R<0?'dn':''}">${Rf(R)}</td></tr>`).join('')}</tbody></table></div>`;
 }
 function rowHTML(r,rep){
  const m=T.cat&&T.cat.byId[r.id],fam=m?FAMN[m.fam]||m.fam:'',names=(T.cat&&T.cat.names[r.id]||[]).filter(x=>x!==nm(r.id));
  const grp=r.g!=null&&rep.groups&&rep.groups[r.g]&&rep.groups[r.g].length>1?rep.groups[r.g].filter(x=>x!==r.id):[];
  const kv=[...(Array.isArray(r.eq)?[]:[['Jami natija',Rf(r.sum)]]),['Foyda omili (PF)',r.pf>=99?'∞':(+r.pf).toFixed(2)],['Birinchi yarmi',`${Rf(r.h1.avg)} · ${r.h1.n}`],['Ikkinchi yarmi',`${Rf(r.h2.avg)} · ${r.h2.n}`],['t-statistika',(+r.t).toFixed(2).replace('-','−')],['Eng katta pasayish','−'+(+r.dd).toFixed(1)+'R'],...(r.mc!=null?[['Monte Carlo pasayishi (95%)','−'+(+r.mc).toFixed(1)+'R']]:[]),['Oxirgi signal',r.last?`${dmt(r.last.t)} · ${r.last.d>0?'BUY':'SELL'}`:'—']];
  return `<details class="sti ${esc(r.st)}"><summary><span class="stn"><b translate="no">${esc(nm(r.id))}</b><small>${esc(fam)}</small></span>${badge(r.st)}<span class="stv"><span class="num ${r.avg>0?'up':r.avg<0?'dn':''}">${Rf(r.avg)}</span><small>${r.n} savdo · TP ${Math.round(r.w*100)}%</small></span></summary>
   <div class="stx">${eqHTML(r)}<dl class="stdl">${kv.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
   ${tlHTML(r)}
   ${grp.length?`<p class="mute">Bir vaqtda kiradigan (bogʻliq) guruh: <span translate="no">${grp.map(id=>esc(nm(id))).join(', ')}</span> — ballda guruhdan bittasi hisoblanadi.</p>`:''}
   ${names.length?`<p class="mute">Roʻyxatdagi boshqa nomi: <span translate="no">${names.map(esc).join(', ')}</span></p>`:''}</div></details>`;
 }
 function listHTML(d){
  const rep=d&&d.rep;if(!rep||!rep.rows||!rep.rows.length||!T.cat)return '';
  const R=new Map(rep.rows.map(r=>[r.id,r]));
  if(T.f==='all'){
   const fams=T.cat.fam.map(f=>[f,T.cat.list.filter(x=>x.fam===f)]).filter(x=>x[1].length);
   return fams.map(([f,L])=>`<h4 class="stfam">${esc(FAMN[f]||f)} <small class="mute">${L.length}</small></h4><ul class="stcat">${L.map(x=>{
    if(x.id){const r=R.get(x.id);if(!r)return '';return `<li><span translate="no">${esc(x.name)}</span>${badge(r.st)}<small class="num">${r.na?esc(NAR[r.na]||''):`${Rf(r.avg)} · ${r.n}`}</small></li>`}
    if(x.alias){const rs=x.alias.map(id=>R.get(id)).filter(Boolean),best=rs.slice().sort((a,b)=>({proven:0,maybe:1}[a.st]??2)-({proven:0,maybe:1}[b.st]??2))[0];return `<li><span translate="no">${esc(x.name)}</span>${best?badge(best.st):''}<small class="mute">= <span translate="no">${x.alias.map(id=>esc(nm(id))).join(' + ')}</span></small></li>`}
    return `<li class="nax"><span translate="no">${esc(x.name)}</span><small class="mute">${esc(WHY[x.na]||x.na)}</small></li>`}).join('')}</ul>`).join('');
  }
  const pick=T.f==='bad'?rep.rows.filter(r=>r.st==='bad'):rep.rows.filter(r=>r.st==='proven'||r.st==='maybe');
  pick.sort((a,b)=>T.f==='bad'?a.avg-b.avg:(a.st==='proven'?0:1)-(b.st==='proven'?0:1)||b.avg-a.avg);
  if(!pick.length)return `<p class="mute">${T.f==='bad'?'Doimiy zarar qilgan strategiya yoʻq.':'Hali isbotlangan yoki istiqbolli strategiya yoʻq. «Hammasi» boʻlimida har bir strategiyaning natijasini koʻring.'}</p>`;
  return `<div class="stl">${pick.map(r=>rowHTML(r,rep)).join('')}</div>`;
 }
 function allHTML(d){
  const L=(d&&d.list)||[];if(!L.length)return '';
  const by=new Map();for(const x of L){if(!by.has(x.sym))by.set(x.sym,{});by.get(x.sym)[x.mode]=x}
  const syms=ORDER.filter(s=>by.has(s));
  const cell=(s,m)=>{const x=by.get(s)[m];if(!x)return `<td class="mute">—</td>`;return `<td><button type="button" class="stgo${s===T.sym&&m===T.mode?' on':''}" data-s="${s}" data-m="${m}"><b class="num">${x.proven}</b> / ${x.maybe}</button></td>`};
  return `<h3 class="h3">Boshqa instrumentlar</h3><p class="mute">Isbotlangan / istiqbolli strategiyalar soni. Bosing — oʻsha instrument ochiladi.</p>
   <table class="sttab"><thead><tr><th>Instrument</th><th>Day trade</th><th>Skalping</th></tr></thead><tbody>${syms.map(s=>`<tr><td translate="no">${s}</td>${cell(s,'d')}${cell(s,'s')}</tr>`).join('')}</tbody></table>`;
 }
 function render(){
  const v=el('v-strategiya');if(!v||v.hidden)return;
  const d=T.c.get(T.sym+'|'+T.mode);
  for(const b of el('stmode').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.m===T.mode));
  for(const b of el('stflt').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.f===T.f));
  if(!A().SRV){el('sthead').innerHTML='<p class="mute">Strategiyalar laboratoriyasi serverda ishlaydi. Saytni Railway serveridan oching.</p>';el('stnow').hidden=true;el('stres').hidden=true;el('stall').hidden=true;return}
  el('sthead').innerHTML=d?head(d):`<p class="mute">${T.busy?'Yuklanmoqda…':esc(T.err||'Yuklanmoqda…')}</p>`;
  const nh=nowHTML(d);el('stnow').hidden=!nh;el('stnow').innerHTML=nh;
  const lh=listHTML(d);el('stres').hidden=!(d&&d.rep&&d.rep.rows&&d.rep.rows.length);el('stlist').innerHTML=lh;
  const ah=allHTML(d);el('stall').hidden=!ah;el('stall').innerHTML=ah;
  if(T.err&&d)el('sthead').insertAdjacentHTML('beforeend',`<p class="warn">${esc(T.err)}</p>`);
 }
 function fillSyms(){const s=el('stsym');if(s.options.length)return;s.innerHTML=ORDER.map(k=>`<option value="${k}">${k}</option>`).join('')}
 function open(){
  fillSyms();const cur=(el('sym')&&el('sym').value)||'XAUUSD';if(!T.sym)T.sym=ORDER.includes(cur)?cur:'XAUUSD';el('stsym').value=T.sym;
  load(false);clearInterval(T.timer);T.timer=setInterval(()=>{const v=el('v-strategiya');if(!v||v.hidden){clearInterval(T.timer);return}if(!document.hidden)load(true)},6e4);
 }
 function wire(){
  el('stsym').addEventListener('change',e=>{T.sym=e.target.value;load(false)});
  el('stmode').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(!b)return;T.mode=b.dataset.m;load(false)});
  el('stflt').addEventListener('click',e=>{const b=e.target.closest('button[data-f]');if(!b)return;T.f=b.dataset.f;render()});
  el('v-strategiya').addEventListener('click',async e=>{
   const g=e.target.closest('.stgo');if(g){T.sym=g.dataset.s;T.mode=g.dataset.m;el('stsym').value=T.sym;load(false);el('v-strategiya').scrollIntoView({block:'start'});return}
   if(e.target.closest('#strun')){const b=e.target.closest('#strun');b.disabled=true;b.textContent='Navbatga qoʻyildi…';try{const r=await A().auCall('strats_run',{sym:T.sym,mode:T.mode});if(!r||!r.ok)T.err=r&&r.err==='rate'?'Juda koʻp soʻrov — keyinroq urinib koʻring':'Navbatga qoʻyib boʻlmadi'}catch(x){T.err='Server bilan aloqa yoʻq'}setTimeout(()=>load(true),4e3)}
  });
  addEventListener('langchange',render);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire);else wire();
 window.stratsOpen=open;
 if(location.hash==='#strategiya')setTimeout(()=>{const v=el('v-strategiya');if(v&&!v.hidden)open()},0);
})();
