/* ---------- Kirish va qurilmalararo sinxronlash (Google Apps Script Web app) ----------
   • Faqat taklif qilingan emailga 6 xonali kod yuboriladi (egasining Gmailʼidan); boshqa email kira olmaydi.
   • Ixtiyoriy 2-bosqich: Authenticator ilovasi (TOTP, RFC 6238).
   • Har foydalanuvchining maʼlumoti egasining Google Driveʼida alohida faylda; sessiya 30 kun.
   • Egasi — skript egasi (yoki OWNER_EMAIL xususiyati). Faqat egasi taklif qiladi va olib tashlaydi. */
var AUTH=(function(){
'use strict';
const P=()=>PropertiesService.getScriptProperties(),CA=()=>CacheService.getScriptCache(),now=()=>Date.now();
const hx=b=>b.map(x=>((x+256)%256).toString(16).padStart(2,'0')).join('');
const sha=s=>hx(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(s),Utilities.Charset.UTF_8));
const rnd=()=>sha(Utilities.getUuid()+'|'+Utilities.getUuid()+'|'+now());
const em=s=>{s=String(s||'').trim().toLowerCase();return /^[^\s@<>()",;]{1,64}@[a-z0-9.-]{1,253}\.[a-z]{2,}$/.test(s)?s:''};
const J=v=>{try{return v?JSON.parse(v):null}catch(e){return null}};
const SITE='https://primeta-design.github.io/Ai-trading-website/';

/* ---------- foydalanuvchilar ---------- */
function owner(){return em(P().getProperty('OWNER_EMAIL'))||em(Session.getEffectiveUser().getEmail())}
function user(e){
 if(!e)return null;const u=J(P().getProperty('AU_'+e));if(u)return u;
 if(e===owner()){const o={email:e,role:'owner',inv:now()};P().setProperty('AU_'+e,JSON.stringify(o));return o}
 return null;
}
const save=u=>P().setProperty('AU_'+u.email,JSON.stringify(u));
function all(){const ps=P().getProperties(),o=[];for(const k in ps)if(k.indexOf('AU_')===0){const u=J(ps[k]);if(u)o.push(u)}const w=owner();if(w&&!o.some(u=>u.email===w))o.push(user(w));return o}
function sessOf(e){const ps=P().getProperties(),o=[];for(const k in ps)if(k.indexOf('AS_')===0){const s=J(ps[k]);if(s&&s.email===e)o.push({k,s})}return o}

/* ---------- sessiya ---------- */
function sess(tok){
 if(typeof tok!=='string'||tok.length<40)return null;
 const k='AS_'+sha(tok),s=J(P().getProperty(k));if(!s)return null;
 if(s.exp<now()){P().deleteProperty(k);return null}
 const u=user(s.email);if(!u){P().deleteProperty(k);return null}
 if(s.exp-now()<20*864e5){s.exp=now()+30*864e5;P().setProperty(k,JSON.stringify(s))}
 return{k,s,u};
}
function open(u,dev){
 const tok=rnd()+rnd().slice(0,24),s={email:u.email,exp:now()+30*864e5,dev:String(dev||'').slice(0,80),at:now()};
 P().setProperty('AS_'+sha(tok),JSON.stringify(s));u.seen=now();save(u);
 return{ok:true,tok,email:u.email,role:u.role,totp:!!u.totp,exp:s.exp};
}

/* ---------- email kodi ---------- */
function mail(to,subject,text,html){MailApp.sendEmail({to,subject,body:text,htmlBody:html,name:'AI treyding tahlilchisi'})}
const box=(title,inner)=>`<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #dbe1ee;border-radius:14px"><h2 style="margin:0 0 12px;color:#1240e0">${title}</h2>${inner}<p style="color:#525d75;font-size:13px;margin-top:20px">AI treyding tahlilchisi · moliyaviy maslahat emas</p></div>`;
function sendCode(e){
 const u=user(e);if(!u)return{ok:false,err:'not_invited'};
 const c=CA(),n=+(c.get('AR_'+e)||0),g=+(c.get('AR_all')||0);
 if(n>=8||g>=60)return{ok:false,err:'rate'};
 const code=String(parseInt(sha(Utilities.getUuid()+now()).slice(0,10),16)%1000000).padStart(6,'0');
 c.put('AC_'+e,JSON.stringify({h:sha(code+'|'+e),exp:now()+6e5,n:0}),600);
 mail(e,`Kirish kodi: ${code} — AI treyding tahlilchisi`,
  `Kirish kodingiz: ${code}\n\nKod 10 daqiqa amal qiladi. Uni hech kimga aytmang.\nAgar siz soʻramagan boʻlsangiz, bu xatni eʼtiborsiz qoldiring.`,
  box('Kirish kodi',`<p style="font-size:34px;letter-spacing:8px;font-weight:bold;margin:8px 0">${code}</p><p>Kod 10 daqiqa amal qiladi. Uni hech kimga aytmang.</p><p style="color:#525d75">Agar siz soʻramagan boʻlsangiz, bu xatni eʼtiborsiz qoldiring.</p>`));
 c.put('AR_'+e,String(n+1),3600);c.put('AR_all',String(g+1),3600);
 return{ok:true};
}
function verify(e,code,dev){
 const c=CA(),o=J(c.get('AC_'+e));if(!o||o.exp<now())return{ok:false,err:'expired'};
 if(o.n>=5){c.remove('AC_'+e);return{ok:false,err:'tries'}}
 if(sha(String(code||'').replace(/\D/g,'')+'|'+e)!==o.h){o.n++;c.put('AC_'+e,JSON.stringify(o),600);return{ok:false,err:'wrong',left:5-o.n}}
 c.remove('AC_'+e);const u=user(e);if(!u)return{ok:false,err:'not_invited'};
 if(u.totp){const t=rnd();c.put('AT_'+t,JSON.stringify({e,dev,n:0}),600);return{ok:true,need:'totp',ticket:t}}
 return open(u,dev);
}
function verify2(t,code){
 const c=CA(),k='AT_'+String(t||'').slice(0,80),o=J(c.get(k));if(!o)return{ok:false,err:'expired'};
 const u=user(o.e);if(!u||!u.totp){c.remove(k);return{ok:false,err:'expired'}}
 if(!totpOk(u.totp,code)){o.n++;if(o.n>=5)c.remove(k);else c.put(k,JSON.stringify(o),600);return{ok:false,err:'wrong',left:5-o.n}}
 c.remove(k);return open(u,o.dev);
}

/* ---------- Authenticator (TOTP) ---------- */
const B32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32(bytes){let bits=0,v=0,o='';for(const x of bytes){v=((v<<8)|((x+256)%256))&0xffff;bits+=8;while(bits>=5){o+=B32[(v>>>(bits-5))&31];bits-=5}}if(bits>0)o+=B32[(v<<(5-bits))&31];return o}
function unb32(s){s=String(s||'').toUpperCase().replace(/[^A-Z2-7]/g,'');let bits=0,v=0;const o=[];for(const ch of s){v=((v<<5)|B32.indexOf(ch))&0xffff;bits+=5;if(bits>=8){o.push((v>>>(bits-8))&255);bits-=8}}return o}
const sb=x=>x>127?x-256:x;
function hotp(key,ctr){
 const m=[];for(let i=7;i>=0;i--){m[i]=ctr%256;ctr=Math.floor(ctr/256)}
 const h=Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_1,m.map(sb),key.map(sb)).map(x=>(x+256)%256),o=h[19]&15;
 return String((((h[o]&127)*16777216)+(h[o+1]<<16)+(h[o+2]<<8)+h[o+3])%1000000).padStart(6,'0');
}
function totpOk(sec,code,t){code=String(code||'').replace(/\D/g,'');if(code.length!==6)return false;const k=unb32(sec),s=Math.floor((t||now())/30000);for(const d of[0,-1,1])if(hotp(k,s+d)===code)return true;return false}
function totpInit(u){
 const raw=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,Utilities.getUuid()+Utilities.getUuid(),Utilities.Charset.UTF_8).slice(0,20),sec=b32(raw);
 u.tpend=sec;save(u);
 return{ok:true,secret:sec,uri:`otpauth://totp/${encodeURIComponent('AI treyding:'+u.email)}?secret=${sec}&issuer=${encodeURIComponent('AI treyding')}&digits=6&period=30`};
}
function totpOn(u,code){if(!u.tpend)return{ok:false,err:'expired'};if(!totpOk(u.tpend,code))return{ok:false,err:'wrong'};u.totp=u.tpend;delete u.tpend;save(u);return{ok:true,totp:true}}
function totpOff(u,code){if(!u.totp)return{ok:true,totp:false};if(!totpOk(u.totp,code))return{ok:false,err:'wrong'};delete u.totp;save(u);return{ok:true,totp:false}}

/* ---------- maʼlumot (Google Drive, har foydalanuvchiga bitta fayl) ---------- */
function folder(){
 const id=P().getProperty('AD_folder');if(id){try{return DriveApp.getFolderById(id)}catch(e){}}
 const f=DriveApp.createFolder('AI treyding — sinxron maʼlumot');P().setProperty('AD_folder',f.getId());return f;
}
function file(u,make){
 if(u.fid){try{return DriveApp.getFileById(u.fid)}catch(e){}}
 if(!make)return null;
 const f=folder().createFile(sha(u.email).slice(0,24)+'.json',JSON.stringify({ver:0,data:null}),'application/json');u.fid=f.getId();save(u);return f;
}
function pull(u){const f=file(u,false);if(!f)return{ok:true,ver:0,data:null};const j=J(f.getBlob().getDataAsString());return{ok:true,ver:j&&j.ver||0,data:j&&j.data||null}}
function push(u,base,data){
 const cur=pull(u);if((+base||0)!==cur.ver)return{ok:false,err:'conflict',ver:cur.ver,data:cur.data};
 const s=JSON.stringify({ver:cur.ver+1,ts:now(),data});if(s.length>8e6)return{ok:false,err:'big'};
 file(u,true).setContent(s);return{ok:true,ver:cur.ver+1};
}

/* ---------- egasi: taklif, roʻyxat, olib tashlash ---------- */
function list(o){
 if(o.role!=='owner')return{ok:false,err:'forbidden'};
 const ps=P().getProperties(),cnt={};for(const k in ps)if(k.indexOf('AS_')===0){const s=J(ps[k]);if(s&&s.exp>now())cnt[s.email]=(cnt[s.email]||0)+1}
 return{ok:true,users:all().map(u=>({email:u.email,role:u.role,inv:u.inv||null,seen:u.seen||null,totp:!!u.totp,dev:cnt[u.email]||0})).sort((a,b)=>a.role===b.role?a.email.localeCompare(b.email):a.role==='owner'?-1:1)};
}
function invite(o,e,site){
 if(o.role!=='owner')return{ok:false,err:'forbidden'};e=em(e);if(!e)return{ok:false,err:'email'};
 let u=user(e);const fresh=!u;if(!u){u={email:e,role:'user',inv:now(),by:o.email};save(u)}
 const base=/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[\w\-./]*)?$/i.test(String(site||''))?String(site):SITE;
 let api='';try{api=ScriptApp.getService().getUrl()||''}catch(x){}
 const link=base+(base.indexOf('?')>=0?'&':'?')+(api?'api='+encodeURIComponent(api)+'&':'')+'e='+encodeURIComponent(e);
 mail(e,'Sizni AI treyding tahlilchisiga taklif qilishdi',
  `${o.email} sizni AI treyding tahlilchisiga taklif qildi.\n\nKirish: ${link}\nShu emailni (${e}) kiriting — pochtangizga 6 xonali kod keladi. Boshqa email bilan kirib boʻlmaydi.`,
  box('Taklif',`<p><b>${o.email}</b> sizni AI treyding tahlilchisiga taklif qildi.</p><p><a href="${link}" style="display:inline-block;padding:12px 18px;background:#1240e0;color:#fff;border-radius:10px;text-decoration:none;font-weight:bold">Saytni ochish</a></p><p>Shu emailni (<b>${e}</b>) kiriting — pochtangizga 6 xonali kod keladi. Boshqa email bilan kirib boʻlmaydi.</p>`));
 return{ok:true,fresh};
}
function remove(o,e){
 if(o.role!=='owner')return{ok:false,err:'forbidden'};e=em(e);if(!e)return{ok:false,err:'email'};
 if(e===owner())return{ok:false,err:'owner'};
 P().deleteProperty('AU_'+e);for(const x of sessOf(e))P().deleteProperty(x.k);
 return{ok:true};
}

/* ---------- yoʻnaltirish ---------- */
function lock(f){const l=LockService.getScriptLock();l.waitLock(20000);try{return f()}finally{l.releaseLock()}}
function route(q){
 q=q||{};const a=String(q.a||'');
 if(a==='hello')return{ok:true,v:1};
 if(a==='code'){const e=em(q.email);return e?lock(()=>sendCode(e)):{ok:false,err:'email'}}
 if(a==='verify'){const e=em(q.email);return e?lock(()=>verify(e,q.code,q.dev)):{ok:false,err:'email'}}
 if(a==='verify2')return lock(()=>verify2(q.ticket,q.code));
 const S=sess(q.tok);if(!S)return{ok:false,err:'auth'};const u=S.u;
 switch(a){
  case'me':return{ok:true,email:u.email,role:u.role,totp:!!u.totp,exp:S.s.exp};
  case'pull':return pull(u);
  case'push':return lock(()=>push(user(u.email),q.base,q.data));
  case'logout':P().deleteProperty(S.k);return{ok:true};
  case'users':return list(u);
  case'invite':return lock(()=>invite(u,q.email,q.site));
  case'remove':return lock(()=>remove(u,q.email));
  case'totp_init':return lock(()=>totpInit(user(u.email)));
  case'totp_on':return lock(()=>totpOn(user(u.email),q.code));
  case'totp_off':return lock(()=>totpOff(user(u.email),q.code));
 }
 return{ok:false,err:'unknown'};
}
return{route,owner,totpOk,hotp,b32,unb32};
})();

function doPost(e){
 let q={};try{q=JSON.parse((e&&e.postData&&e.postData.contents)||'{}')}catch(x){q={}}
 let r;try{r=AUTH.route(q)}catch(x){r={ok:false,err:'server',msg:String(x&&x.message||x).slice(0,200)}}
 return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function kirishniSinash(){
 const o=AUTH.owner();
 if(!o)throw new Error('Egasi emaili aniqlanmadi. Script properties ga OWNER_EMAIL qoʻshing.');
 console.log('Egasi: '+o+'. Saytda shu email bilan kirasiz. Web app manzili: '+(ScriptApp.getService().getUrl()||'hali joylanmagan (Deploy → New deployment → Web app)'));
}

function limitniTozalash(){
 const c=CacheService.getScriptCache(),o=AUTH.owner();c.removeAll(['AR_all','AR_'+o,'AC_'+o]);
 console.log('Kod yuborish limiti tozalandi. Saytda «Kod yuborish» ni qayta bosing.');
}
