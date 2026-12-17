/* ---------- Google Apps Script ulanishi ----------
   1) ornatish() — bir marta ishga tushiring: har daqiqalik jadval yaratiladi.
   2) tick() — jadval chaqiradi: Telegram buyruqlari, setaplar, savdo kuzatuvi.
   3) doGet() — MT5 koʻrsatkichi uchun signal (Web app sifatida joylansa).
   4) sinov() — botga sinov xabari. toxtatish() — jadvalni oʻchirish. */
function aittEnv_(){
  var P=PropertiesService.getScriptProperties(),CA=CacheService.getScriptCache();
  function fetch_(u,o){var r=UrlFetchApp.fetch(u,Object.assign({muteHttpExceptions:true,followRedirects:true},o||{}));return{code:r.getResponseCode(),text:r.getContentText()}}
  return{
    get:function(u){return fetch_(u)},
    post:function(u,o){return fetch_(u,{method:'post',contentType:'application/json',payload:JSON.stringify(o)})},
    now:function(){return Date.now()},
    load:function(){var n=+(P.getProperty('S_n')||0),j='';for(var i=0;i<n;i++)j+=P.getProperty('S_'+i)||'';try{return j?JSON.parse(j):{}}catch(e){return{}}},
    save:function(s){var j=JSON.stringify(s),o={},n=Math.ceil(j.length/8000)||1;for(var i=0;i<n;i++)o['S_'+i]=j.slice(i*8000,(i+1)*8000);o.S_n=String(n);P.setProperties(o)},
    sig:function(k,v){if(v===undefined)return P.getProperty('G_'+k);P.setProperty('G_'+k,v)},
    cget:function(k){var v=CA.get(k);if(!v)return null;try{return JSON.parse(v)}catch(e){return null}},
    cput:function(k,v,t){try{CA.put(k,JSON.stringify(v),t||21600)}catch(e){}},
    b64:function(s){return Utilities.newBlob(Utilities.base64Decode(s)).getDataAsString('UTF-8')},
    log:function(m){console.log(m)}
  };
}
function tick(){
  var lock=LockService.getScriptLock();if(!lock.tryLock(2000))return;
  try{var r=AITT.run(aittEnv_(),PropertiesService.getScriptProperties().getProperty('AITT_BOT'));if(r&&r.sent&&r.sent.length)console.log('Yuborildi: '+r.sent.length+' ta xabar')}
  finally{lock.releaseLock()}
}
function ornatish(){
  var raw=PropertiesService.getScriptProperties().getProperty('AITT_BOT');
  if(!raw)throw new Error('Avval: Loyiha sozlamalari (⚙) → Script properties → AITT_BOT nomli xususiyat qoʻshing (saytdagi «Kalit matnini nusxalash»).');
  if(!AITT.cfgOf(aittEnv_(),raw))throw new Error('AITT_BOT matni notoʻgʻri. Saytdan qayta nusxalang va toʻliq joylang.');
  ScriptApp.getProjectTriggers().forEach(function(t){if(t.getHandlerFunction()==='tick')ScriptApp.deleteTrigger(t)});
  ScriptApp.newTrigger('tick').timeBased().everyMinutes(1).create();
  tick();
  console.log('Tayyor ✅ Bot har daqiqada ishlaydi. Endi Telegramʼda botingizga saytdagi kodni yuboring.');
}
function toxtatish(){
  ScriptApp.getProjectTriggers().forEach(function(t){if(t.getHandlerFunction()==='tick')ScriptApp.deleteTrigger(t)});
  console.log('Bot toʻxtatildi. Qayta yoqish: ornatish');
}
function sinov(){
  var E=aittEnv_(),S=E.load(),C=AITT.cfgOf(E,PropertiesService.getScriptProperties().getProperty('AITT_BOT'));
  if(!C)throw new Error('AITT_BOT topilmadi yoki notoʻgʻri.');
  if(!S.chat){console.log('Bot hali ulanmagan: Telegramʼda botingizga kodni yuboring ('+C.code+'), bir daqiqadan keyin qayta urinib koʻring.');return}
  var r=E.post('https://api.telegram.org/bot'+C.tg+'/sendMessage',{chat_id:S.chat,text:'Sinov xabari ✅ Bot ishlayapti.'});
  console.log(r.code===200?'Yuborildi.':'Telegram javobi: '+r.code);
}
function doGet(e){
  var p=(e&&e.parameter)||{},E=aittEnv_(),C=AITT.cfgOf(E,PropertiesService.getScriptProperties().getProperty('AITT_BOT'));
  var ok=C&&String(p.k||'').toUpperCase()===String(C.code).toUpperCase();
  var txt=ok?(E.sig(String(p.s||'XAUUSD').toUpperCase().replace(/[^A-Z0-9]/g,''))||'v=1\nerr=nodata'):'v=1\nerr=key';
  return ContentService.createTextOutput(txt).setMimeType(ContentService.MimeType.TEXT);
}
