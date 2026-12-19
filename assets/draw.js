/* Grafikda chizish (TradingView uslubida): gorizontal chiziq, trend chizigʻi, toʻrtburchak (zona), Fibonacci.
   Chizmalar har instrument uchun shu qurilmada saqlanadi va har qanday taymfreymda oʻz joyida turadi. */
(function(){
 'use strict';
 const A=()=>window.APP||{},$=id=>document.getElementById(id);
 const LV=[0,.236,.382,.5,.618,.705,.786,1];
 const D={tool:null,p1:null,hov:null,list:[],sym:null,ch:null,cs:null,prim:null,arm:0};
 const load=s=>{try{D.list=JSON.parse(localStorage.getItem('aitt_drw:'+s)||'[]')}catch(e){D.list=[]}};
 const save=()=>{try{localStorage.setItem('aitt_drw:'+D.sym,JSON.stringify(D.list.slice(-80)))}catch(e){}};
 const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim()||'#3a60f4';
 // vaqt (soniya) ↔ mantiqiy indeks: har qanday taymfreymda bir xil joy
 function lg(t){const c=A().chart(),b=c.bars&&c.bars.bars;if(!b||!b.length)return null;const n=b.length,sec=c.sec||900;
  if(t>=b[n-1].t)return n-1+(t-b[n-1].t)/sec;if(t<=b[0].t)return (t-b[0].t)/sec;let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(b[m].t<=t)lo=m;else hi=m}return lo+(t-b[lo].t)/Math.max(1,b[hi].t-b[lo].t)}
 function tOf(l){const c=A().chart(),b=c.bars&&c.bars.bars;if(!b||!b.length||l==null)return null;const n=b.length,sec=c.sec||900;
  if(l>=n-1)return Math.round(b[n-1].t+(l-(n-1))*sec);if(l<=0)return Math.round(b[0].t+l*sec);const i=Math.floor(l);return Math.round(b[i].t+(l-i)*(b[i+1].t-b[i].t))}
 // grafik ichidagi nuqta (piksel) → {vaqt, narx}; narx shkalasi yoki vaqt oʻqi ustida boʻlsa null
 function pt(x,y){if(!D.cs)return null;const ts=D.ch.timeScale();let w=0,h=0;try{w=ts.width();h=ts.height()}catch(e){}const el=$('chart');if(w&&x>w)return null;if(h&&y>el.clientHeight-h)return null;
  const pr=D.cs.coordinateToPrice(y),l=ts.coordinateToLogical(x);if(pr==null||l==null)return null;return {t:tOf(l),p:pr}}
 function fmt(p){const c=A().chart();try{return D.cs.priceFormatter().format(p)}catch(e){return (+p).toFixed(2)}}
 function draw(target){
  if(!D.ch||!D.cs)return;const ts=D.ch.timeScale(),X=t=>{const l=lg(t);return l==null?null:ts.logicalToCoordinate(l)},Y=p=>D.cs.priceToCoordinate(p);
  const col=css('--link'),items=D.list.slice();if(D.tool&&D.p1&&D.hov)items.push({k:D.tool,a:D.p1,b:D.hov,tmp:1});
  target.useMediaCoordinateSpace(({context:x,mediaSize:m})=>{
   x.font='600 11px Inter, system-ui, sans-serif';x.textBaseline='bottom';x.lineWidth=1.6;
   for(const d of items){
    x.globalAlpha=d.tmp?.6:1;x.strokeStyle=col;x.fillStyle=col;x.setLineDash([]);
    if(d.k==='h'){const y=Y(d.a.p);if(y==null)continue;x.beginPath();x.moveTo(0,y);x.lineTo(m.width,y);x.stroke();x.fillText(fmt(d.a.p),6,y-2);continue}
    const x1=X(d.a.t),y1=Y(d.a.p),x2=X(d.b.t),y2=Y(d.b.p);if([x1,y1,x2,y2].some(v=>v==null))continue;
    if(d.k==='t'){x.beginPath();x.moveTo(x1,y1);x.lineTo(x2,y2);x.stroke();for(const[a,b]of[[x1,y1],[x2,y2]]){x.beginPath();x.arc(a,b,3,0,7);x.fill()}}
    else if(d.k==='r'){const l=Math.min(x1,x2),t=Math.min(y1,y2),w=Math.abs(x2-x1),h=Math.abs(y2-y1);x.globalAlpha=(d.tmp?.6:1)*.16;x.fillRect(l,t,w,h);x.globalAlpha=d.tmp?.6:1;x.strokeRect(l,t,w,h)}
    else if(d.k==='f'){const l=Math.min(x1,x2),r=m.width,gp=[Y(d.b.p+(d.a.p-d.b.p)*.618),Y(d.b.p+(d.a.p-d.b.p)*.786)];
     if(gp[0]!=null&&gp[1]!=null){x.globalAlpha=(d.tmp?.6:1)*.18;x.fillStyle='rgb(214,164,42)';x.fillRect(l,Math.min(gp[0],gp[1]),r-l,Math.abs(gp[1]-gp[0]));x.globalAlpha=d.tmp?.6:1;x.fillStyle=col}
     for(const v of LV){const p=d.b.p+(d.a.p-d.b.p)*v,y=Y(p);if(y==null)continue;x.setLineDash(v===0||v===1?[]:[4,3]);x.beginPath();x.moveTo(l,y);x.lineTo(r,y);x.stroke();x.fillText(v+' · '+fmt(p),l+4,y-2)}
     x.setLineDash([2,3]);x.beginPath();x.moveTo(x1,y1);x.lineTo(x2,y2);x.stroke()}
   }
   x.globalAlpha=1;x.setLineDash([]);
  });
 }
 function hint(){const h=$('ghint');if(!h)return;h.textContent=!D.tool?'':D.tool==='h'?'Chiziq qoʻyiladigan narxni grafikda bosing.':D.p1?'Ikkinchi nuqtani bosing.':'Birinchi nuqtani bosing.'}
 function btns(){for(const b of $('gdraw').querySelectorAll('[data-d]'))if('hrtf'.includes(b.dataset.d))b.setAttribute('aria-pressed',String(D.tool===b.dataset.d));hint()}
 function req(){if(D.prim&&D.prim._p)D.prim._p.requestUpdate()}
 function onPt(x,y){if(!D.tool)return;const q=pt(x,y);if(!q)return;
  if(D.tool==='h'){D.list.push({k:'h',a:q});D.tool=null}else if(!D.p1)D.p1=q;else{D.list.push({k:D.tool,a:D.p1,b:q});D.p1=null;D.hov=null;D.tool=null}
  save();btns();req()}
 function onMove(x,y){if(!D.tool||!D.p1)return;const q=pt(x,y);if(q){D.hov=q;req()}}
 function attach(){
  const c=A().chart?A().chart():null;if(!c||!c.ch||!c.cs)return;
  if(c.cs!==D.cs){D.ch=c.ch;D.cs=c.cs;D.prim={_p:null,attached(p){this._p=p},detached(){this._p=null},updateAllViews(){},paneViews(){return this._v||(this._v=[{zOrder:()=>'top',renderer:()=>({draw})}])}};
   if(D.cs.attachPrimitive)D.cs.attachPrimitive(D.prim)}
  if(c.sym&&c.sym!==D.sym){D.sym=c.sym;load(c.sym);D.p1=null;D.tool=null;btns()}
  req();
 }
 const box=$('gdraw');if(!box)return;
 // oʻz bosish aniqlovchimiz: grafikni surish (drag) chizma qoʻymaydi, faqat qisqa bosish (tap/klik)
 const cel=$('chart');let down=null;const loc=e=>{const r=cel.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
 cel.addEventListener('pointerdown',e=>{if(D.tool)down={x:e.clientX,y:e.clientY,t:Date.now()}},true);
 cel.addEventListener('pointerup',e=>{if(!D.tool||!down)return;const ok=Math.hypot(e.clientX-down.x,e.clientY-down.y)<10&&Date.now()-down.t<700;down=null;if(ok){attach();onPt(...loc(e))}},true);
 cel.addEventListener('pointermove',e=>{if(D.tool&&D.p1)onMove(...loc(e))},true);
 box.addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b)return;const k=b.dataset.d;attach();
  if('hrtf'.includes(k)){D.tool=D.tool===k?null:k;D.p1=null;D.hov=null}
  else if(k==='u'){D.list.pop();save()}
  else if(k==='x'){if(!D.list.length)return;if(Date.now()-D.arm>4000){D.arm=Date.now();const h=$('ghint');if(h)h.textContent='Hamma chizmalarni oʻchirish uchun yana bosing.';return}D.arm=0;D.list=[];save()}
  btns();req()});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&D.tool){D.tool=null;D.p1=null;D.hov=null;btns();req()}});
 setInterval(attach,700);
 window.DRAW={get state(){return {tool:D.tool,p1:!!D.p1,n:D.list.length,sym:D.sym}}};
})();
