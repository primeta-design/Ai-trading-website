# AI treyding tahlilchisi

Forex, oltin va kripto uchun jonli grafik va tahlil paneli. Telefonda ham, kompyuterda ham ishlaydi, ilova sifatida bosh ekranga oʻrnatiladi.

**Sayt:** https://primeta-design.github.io/Ai-trading-website/

## Nima qiladi

- **Jonli grafik** — Twelve Data narxlari bilan TradingView Lightweight Charts™ shamli grafigi (M15, H1, H4, D1).
- **Avto-tahlil (SMC / ICT / SNR / CRT)** — bozor tuzilmasi (BOS, CHoCH), order block, FVG, likvidlik (EQH/EQL, PDH/PDL, Osiyo high/low), sweep, premium/discount, OTE, CRT va kill zone grafikda avtomatik chiziladi va konfluens bali hisoblanadi.
- **Lot va risk kalkulyatori** — balans va risk foiziga qarab lot, SL/TP masofasi, foyda va R:R. Cent (USC) hisoblar ham qoʻllanadi.
- **Claude AI tahlili (ixtiyoriy)** — jonli shamlar yoki TradingView/MT5 skrinshotini Claude tekshiradi, internetdan iqtisodiy taqvim va yangiliklarni qidiradi.
- **TradingView tabi** — TradingViewʼning toʻliq grafigi, iqtisodiy taqvim va jonli yangiliklar.
- **Ogohlantirishlar** — bal chegaradan oshsa, narx kirish zonasiga kelsa, kill zone boshlansa yoki muhim yangilikka 15 daqiqa qolsa: ovoz va telefon bildirishnomasi.
- **Jurnal** — savdo natijalarini belgilab, haqiqiy yutuq foizini koʻrasiz. Faylga yuklab olish va tiklash mumkin.

## Boshlash

1. [twelvedata.com](https://twelvedata.com/register) da bepul hisob oching va API kalitini nusxalang.
2. Saytdagi **Sozlama** tabiga kalitni joylang va «Saqlash va tekshirish»ni bosing.
3. Ixtiyoriy: [platform.claude.com](https://platform.claude.com/) da Claude API kaliti yarating va uni ham kiriting — AI tahlil va yangiliklar yoqiladi.
4. **Jonli grafik** tabini oching.

Telefonda ilova sifatida oʻrnatish: Android (Chrome) — menyu ⋮ → «Ilovani oʻrnatish»; iPhone (Safari) — Ulashish → «Bosh ekranga».

## Maxfiylik

Sayt serversiz ishlaydi. API kalitlari faqat sizning brauzeringizda (localStorage) saqlanadi va faqat Twelve Data hamda Anthropic serverlariga yuboriladi. Repozitoriyda hech qanday kalit yoʻq. TradingView vidjetlari alohida, himoyalangan (sandbox) oynada ochiladi va kalitlarga kira olmaydi.

## Cheklovlar

- Twelve Data bepul tarifi: daqiqasiga 8, kuniga 800 soʻrov. «Har 2 daqiqa» rejimida taxminan 21 soat kuzatishga yetadi.
- Twelve Data indekslarni (US30, NAS100) bermaydi — ularni TradingView tabida koʻring.
- Twelve Data narxi brokeringiz (masalan, Exness MT5) narxidan bir necha punkt farq qilishi mumkin.
- Kuzatuv sayt ochiq turganda ishlaydi. 24/7 xabar uchun darajalarni TradingView yoki MT5 alertiga qoʻying.
- Claude API Claude obunasidan alohida, ishlatilganiga qarab toʻlanadi.

## Fayllar

| Fayl | Vazifasi |
| --- | --- |
| `index.html` | Sahifa tuzilmasi |
| `assets/style.css` | Dizayn |
| `assets/app.js` | Ilova mantiqi: maʼlumot, grafik, lot, Claude, jurnal |
| `assets/engine.js` | SMC/ICT avto-tahlil dvigateli |
| `tv.html` | TradingView vidjetlari uchun alohida sahifa |
| `sw.js`, `manifest.webmanifest`, `icons/` | Ilova sifatida oʻrnatish va oflayn ochilish |
| `assets/vendor/` | TradingView Lightweight Charts™ 4.2.0 (Apache-2.0) |

## Ogohlantirish

Bu vosita qaror qabul qilishga yordam beradi, moliyaviy maslahat emas. Konfluens bali yutish ehtimoli emas. Avto-tahlil va AI xato qilishi mumkin: darajalarni tekshiring va har savdoda stop-loss qoʻying.
