# AI treyding tahlilchisi

Forex, oltin va kripto uchun jonli grafik va tahlil paneli. Telefonda ham, kompyuterda ham ishlaydi, ilova sifatida bosh ekranga oʻrnatiladi.

**Sayt:** https://primeta-design.github.io/Ai-trading-website/

## Boʻlimlar

| Tab | Nima bor |
| --- | --- |
| **Asosiy** | Birinchi ochilishda 3 qadamli sozlash (kalit, balans va risk, bildirishnoma). Keyin: ochiq savdolar, ikki robot (Intraday M15 va Skalp M1) holati bitta tugma bilan yoqish/oʻchirish, oxirgi xabarlar, iqtisodiy taqvim va yangiliklar. |
| **Grafik** | Intraday robot: M15/H1/H4/D1 jonli grafik, setap, lot va konfluens. «TradingView» tugmasi bilan TradingViewʼning toʻliq grafigiga oʻtiladi. |
| **Skalping** | Skalp robot: M1/M5 grafik, Fibonacci OTE setapi, lot, uchta TP. «TradingView» koʻrinishi ham bor. |
| **AI tahlil** | Claude bilan skrinshot tahlili, «Signal va lot» kalkulyatori (kalitsiz ham ishlaydi), fundamental tahlil. |
| **Jurnal** | Yopilgan savdolar, haqiqiy yutuq foizi, faylga yuklab olish va tiklash. |
| **Sozlama** (tepadagi ⚙ tugma) | Twelve Data va Claude kalitlari, balans va risk, ogohlantirish chegaralari, skalp sozlamalari, ilovani oʻrnatish. |

Eski havolalar ishlayveradi: `#signal` → AI tahlil, `#tradingview` → Grafik (TradingView koʻrinishi).

## Nima qiladi

- **Jonli grafik** — Twelve Data narxlari bilan TradingView Lightweight Charts™ shamli grafigi (M15, H1, H4, D1).
- **Avto-tahlil (SMC / ICT / SNR / CRT)** — bozor tuzilmasi (BOS, CHoCH), order block, FVG, likvidlik (EQH/EQL, PDH/PDL, Osiyo high/low), sweep, premium/discount, OTE, CRT va kill zone grafikda avtomatik chiziladi va konfluens bali hisoblanadi.
- **Skalping tabi** — M1/M5 grafikda Fibonacci OTE (0.618–0.79), likvidlik sweep, M1 CHoCH tasdigʻi, EMA 9/21/50 va kill zone boʻyicha skalp setapi: kirish, SL, uchta TP (Fib 0, −0.27, −0.618 yoki olinmagan likvidlik), bal, lot, marja va kunlik zarar limiti.
- **Ochiq savdoni kuzatish** — «Savdoga kirdim» bosilgach (yoki «+ Savdo qoʻshish» bilan oʻz savdongizni qoʻshsangiz) robot savdoni kuzatadi: limit order ochildimi, BE, TP1 da yarmini yopish, TP2, trailing stop, teskari CHoCH, vaqt stopi, kill zone tugashi, yangilik — har biri boʻyicha xabar beradi va «keyin nima boʻladi» tahlilini koʻrsatadi. Yopilgan savdo jurnalga yoziladi.
- **Lot va risk kalkulyatori** — balans va risk foiziga qarab lot, SL/TP masofasi, foyda va R:R. Cent (USC) hisoblar ham qoʻllanadi.
- **Claude AI tahlili (ixtiyoriy)** — jonli shamlar yoki TradingView/MT5 skrinshotini Claude tekshiradi, internetdan iqtisodiy taqvim va yangiliklarni qidiradi.
- **TradingView** — Grafik va Skalping tablarida TradingViewʼning toʻliq grafigi, Asosiy tabda iqtisodiy taqvim va jonli yangiliklar.
- **Ogohlantirishlar** — bal chegaradan oshsa, narx kirish zonasiga kelsa, skalp tasdigʻi chiqsa, ochiq savdoda biror narsa oʻzgarsa, kill zone boshlansa yoki muhim yangilikka 15 daqiqa qolsa: ovoz va telefon bildirishnomasi.
- **Claudesiz ham ishlaydi** — grafik, avto-tahlil, skalping, savdo kuzatuvi va lot hisobi uchun faqat bepul Twelve Data kaliti kerak. Fundamental tahlil boʻlmasa, bal texnik shartlardan hisoblanadi.
- **Jurnal** — savdo natijalarini belgilab, haqiqiy yutuq foizini koʻrasiz. Faylga yuklab olish va tiklash mumkin.

## Boshlash

1. [twelvedata.com](https://twelvedata.com/register) da bepul hisob oching va API kalitini nusxalang.
2. Saytni oching: **Asosiy** tabdagi sozlash kartasiga kalitni joylang va «Saqlash va tekshirish»ni bosing. Intraday robot oʻzi yoqiladi.
3. Balans va riskni kiriting («Davom etish»), soʻng bildirishnomalarni yoqing.
4. Skalp robotni xohlasangiz Asosiy tabda «Yoqish» bilan yoqing.
5. Ixtiyoriy: [platform.claude.com](https://platform.claude.com/) da Claude API kaliti yarating va ⚙ Sozlamada kiriting — AI tahlil va yangiliklar yoqiladi.

Telefonda ilova sifatida oʻrnatish: Android (Chrome) — menyu ⋮ → «Ilovani oʻrnatish»; iPhone (Safari) — Ulashish → «Bosh ekranga».

## Maxfiylik

Sayt serversiz ishlaydi. API kalitlari faqat sizning brauzeringizda (localStorage) saqlanadi va faqat Twelve Data hamda Anthropic serverlariga yuboriladi. Repozitoriyda hech qanday kalit yoʻq. TradingView grafigi, taqvim va yangiliklar TradingViewʼning oʻz domenida (alohida oynada) ochiladi va kalitlarga kira olmaydi.

## Cheklovlar

- Twelve Data bepul tarifi: daqiqasiga 8, kuniga 800 soʻrov. «Har 2 daqiqa» rejimida taxminan 21 soat kuzatishga yetadi; skalping yoqilsa soatiga yana 60–70 soʻrov ketadi.
- Twelve Data indekslarni (US30, NAS100) bermaydi — ularni Grafik tabidagi «TradingView» koʻrinishida koʻring.
- Twelve Data narxi brokeringiz (masalan, Exness MT5) narxidan bir necha punkt farq qilishi mumkin.
- Kuzatuv sayt ochiq turganda ishlaydi; telefon brauzerni fonda toʻxtatsa, xabar kelmaydi. SL va TP ni MT5 ning oʻzida qoʻying, 24/7 xabar uchun darajalarni TradingView yoki MT5 alertiga kiriting.
- Savdo kuzatuvi Twelve Data narxiga qaraydi: brokerdagi haqiqiy SL/TP ijrosi biroz farq qilishi mumkin. Kerak boʻlsa savdoni «Qayta ochish» yoki «Tahrirlash» bilan tuzating.
- Claude API Claude obunasidan alohida, ishlatilganiga qarab toʻlanadi.

## Fayllar

| Fayl | Vazifasi |
| --- | --- |
| `index.html` | Sahifa tuzilmasi |
| `assets/style.css` | Dizayn |
| `assets/app.js` | Ilova mantiqi: maʼlumot, grafik, lot, Claude, jurnal |
| `assets/engine.js` | SMC/ICT avto-tahlil dvigateli |
| `assets/scalp.js` | Skalping dvigateli, ochiq savdoni boshqarish va «keyin nima boʻladi» tahlili |
| `sw.js`, `manifest.webmanifest`, `icons/` | Ilova sifatida oʻrnatish va oflayn ochilish |
| `assets/vendor/` | TradingView Lightweight Charts™ 4.2.0 (Apache-2.0) |

## Ogohlantirish

Bu vosita qaror qabul qilishga yordam beradi, moliyaviy maslahat emas. Konfluens bali yutish ehtimoli emas. Avto-tahlil va AI xato qilishi mumkin: darajalarni tekshiring va har savdoda stop-loss qoʻying.
