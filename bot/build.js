// bot/Code.gs ni yigʻadi: robotlar (engine, scalp, lab) + bot yadrosi + Apps Script ulanishi — bitta fayl.
const fs=require('fs'),path=require('path'),R=path.resolve(__dirname,'..');
const head=`/* AI treyding tahlilchisi — Telegram bot (Google Apps Script)
   Bu faylni oʻzgartirmang: sayt repozitoriyasidagi bot/build.js yigʻadi.
   Oʻrnatish: script.google.com → Yangi loyiha → hammasini oʻchirib, shu matnni joylang → Saqlash.
   Soʻng: ⚙ Loyiha sozlamalari → Script properties → AITT_BOT (saytdan nusxalangan matn).
   Keyin yuqorida «ornatish» funksiyasini tanlab, «Run» (Ishga tushirish) ni bosing.
   Saytga kod bilan kirish va sinxron uchun: Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone). */
var window=globalThis;
`;
const parts=['assets/engine.js','assets/scalp.js','assets/lab.js','bot/core.js','bot/gas.js','bot/auth.js'].map(f=>`\n/* ===== ${f} ===== */\n`+fs.readFileSync(path.join(R,f),'utf8'));
fs.writeFileSync(path.join(R,'bot/Code.gs'),head+parts.join('\n'));
console.log('bot/Code.gs',fs.statSync(path.join(R,'bot/Code.gs')).size,'bayt');
