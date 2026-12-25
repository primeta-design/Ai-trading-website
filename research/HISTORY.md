# Tarix: v1–v72

> Arxiv. Bu yerda saytning oldingi versiyalari, sinovlar va rad etilgan gʻoyalar yozilgan; tilga olingan sahifa va fayllarning bir qismi v73 da olib tashlangan. Hozirgi sayt — [README.md](../README.md).

Faqat **oltin (XAUUSD)** uchun signal: kuchli daraja oldindan, signal, foydani qulflash xabari, jonli grafik va narx prognozi. Telefonda ham, kompyuterda ham ishlaydi, ilova sifatida bosh ekranga oʻrnatiladi.

**Sayt:** https://primeta-design.github.io/Ai-trading-website/

## Boʻlimlar

| Sahifa | Nima bor |
| --- | --- |
| **Bugun** (birinchi sahifa) | Oltinga taʼsir qiladigan (USD) yangiliklar va ssenariylar, kun yoʻnalishi, robotning ochiq savdolari. |
| **Day trade** | Ball halqali signal kartasi: ochiq signal yoki eng yaqin kuchli daraja toʻliq setap koʻrinishida (kirish, SL, qulf, nishon, lot, xarajat); konfluens (**daraja tekshiruvi**: trend, SMC, ICT, Fibonachchi, eski High/Low), reaksiya xaritasi, prognoz, kunlik himoya; **«Robot signallari» jadvali**. |
| **Skalping** (sinov) | Jonli M1/M5 grafik (signal chiziqlari, TradingView koʻrinishi) va shu karta tezroq chiqish bilan: SL 100 pips, +20 da qulf, eng koʻpi 2 soat; oʻzining «Robot signallari» jadvali. |
| **Signallar** | Faqat robot bergan signallar, Day trade va Skalping birga: tepada hozirgilari (ochiq savdo yoki narx kutayotgan order), pastida oldin berilganlari. Tahlil yoʻq. |
| **Prognoz** | Narx 1/4/24 soatda chiqmaydigan zona, darajaga yetish ehtimoli, sham qanday yopilishi va shu prognozlarning tekshirilgan aniqligi. |
| **Grafik** | M1–D1 jonli grafik: zona va savdo darajalari, xohlasangiz OB/FVG/likvidlik qatlamlari, indikatorlar, TradingView koʻrinishi. |
| **Signallar tahlili** | Statistika va izohlar: har signal tafsiloti, qoida boʻyicha hisob, «nega 10 pips olib yopib boʻlmaydi». |
| **Strategiyalar** | Oltin tadqiqotlari va strategiyalar laboratoriyasi. |
| **Jurnal** | Savdolaringiz, backtest, mashq, MT5 hisobotini import qilish. |
| **Sozlama** | Balans, risk, foydani olish rejasi, broker xarajatlari, xabarlar, Telegram, MT5, til. |

Eski havolalar ishlayveradi: `#tradingview` → Grafik (TradingView koʻrinishi), `#skalp` → Skalping.

## Nima qiladi

- **Jonli grafik** — Twelve Data narxlari bilan TradingView Lightweight Charts™ shamli grafigi (M15, H1, H4, D1).
- **Avto-tahlil (SMC / ICT / SNR / CRT)** — bozor tuzilmasi (BOS, CHoCH), order block, FVG, likvidlik (EQH/EQL, PDH/PDL, Osiyo high/low), sweep, premium/discount, OTE, CRT va kill zone grafikda avtomatik chiziladi va konfluens bali hisoblanadi.
- **Ochiq savdoni kuzatish** — «Savdoga kirdim» bosilgach (yoki «+ Savdo qoʻshish» bilan oʻz savdongizni qoʻshsangiz) robot savdoni kuzatadi: limit order ochildimi, BE, TP1 da yarmini yopish, TP2, trailing stop, teskari CHoCH, vaqt stopi, kill zone tugashi, yangilik — har biri boʻyicha xabar beradi va «keyin nima boʻladi» tahlilini koʻrsatadi. Yopilgan savdo jurnalga yoziladi.
- **Lot va risk kalkulyatori** — balans va risk foiziga qarab lot, SL/TP masofasi, foyda va R:R. Cent (USC) hisoblar ham qoʻllanadi.
- **Claude AI tahlili (ixtiyoriy)** — jonli shamlar yoki TradingView/MT5 skrinshotini Claude tekshiradi, internetdan iqtisodiy taqvim va yangiliklarni qidiradi.
- **TradingView** — Grafik va Skalping tablarida TradingViewʼning toʻliq grafigi, Asosiy tabda iqtisodiy taqvim va jonli yangiliklar.
- **Ogohlantirishlar** — narx zonaga yaqinlashsa, signal chiqsa, foydani qulflash (SL ni surish) vaqti kelsa, ochiq savdoda biror narsa oʻzgarsa, kill zone boshlansa yoki muhim yangilikka 15 daqiqa qolsa: ovoz va telefon bildirishnomasi.
- **Claudesiz ham ishlaydi** — grafik, avto-tahlil, skalping, savdo kuzatuvi va lot hisobi uchun faqat bepul Twelve Data kaliti kerak. Fundamental tahlil boʻlmasa, bal texnik shartlardan hisoblanadi.
- **Jurnal** — savdo natijalarini belgilab, haqiqiy yutuq foizini koʻrasiz. Faylga yuklab olish va tiklash mumkin.
- **Robot statistikasi** — robot topgan har setap virtual savdo sifatida sinaladi (limit kirish, robotning boshqaruv rejasi bilan chiqish): bal, sessiya va robot boʻyicha TP1 foizi va oʻrtacha R.
- **Backtest** — robot oʻtgan shamlarda qadam-baqadam yuradi (fon oqimida, sahifa qotmaydi): intraday 5000 tagacha M15, skalp 5000 tagacha M1 sham (serverda ulangan juftliklarda 12 000–28 000 tagacha). Har savdodan spred ayiriladi; natija «Natijani toʻgʻri oʻqish» blokida tasodifiy kirish bilan solishtiriladi.
- **Kunlik himoya** — kunlik zarar limiti (%), kuniga savdo soni, ketma-ket stopdan keyin tanaffus. Limitga yetsangiz ogohlantiradi.
- **Bugungi reja** — H4/H1/M15 trendi, kechagi va Osiyo high/low, premium/discount, sessiyalar vaqti, muhim yangiliklar.
- **Mashq** — oʻtgan kunning tasodifiy joyi ochiladi, keyingi shamlar yashirin: BUY/SELL qilib, natijani koʻrasiz.
- **MT5 importi** — MT5 «Tarix → Hisobot (HTML)» faylidan yopilgan pozitsiyalar jurnalga qoʻshiladi.
- **Signal sabablari va reaksiya xaritasi (v45)** — Signallar sahifasida setap qatoridagi ^ tugmasi nechta sabab borligini va qaysilari ekanini tushuntiradi; Asosiy sahifada narx atrofidagi Fibonachchi/swing/yaxlit narx/kecha-hafta darajalari xaritasi. Daraja tarixda tasodifiy chiziqdan yaxshiroq reaksiya bermagani uchun bu maʼlumot, ball emas.
- **Telegram bot (24/7)** — sayt yopiq boʻlsa ham setap, ertalabki reja va savdo kuzatuvi xabarlari (pastda).
- **MT5 koʻrsatkichi** — bot darajalarini MT5 grafigida broker narxida chizadi, push xabar yuboradi, savdo qilmaydi (pastda).

## Boshlash

1. [twelvedata.com](https://twelvedata.com/register) da bepul hisob oching va API kalitini nusxalang.
2. Saytni oching: **Asosiy** tabdagi sozlash kartasiga kalitni joylang va «Saqlash va tekshirish»ni bosing. Intraday robot oʻzi yoqiladi.
3. Balans va riskni kiriting («Davom etish»), soʻng bildirishnomalarni yoqing.
4. Ixtiyoriy: [platform.claude.com](https://platform.claude.com/) da Claude API kaliti yarating va ⚙ Sozlamada kiriting — AI tahlil va yangiliklar yoqiladi.

Telefonda ilova sifatida oʻrnatish: Android (Chrome) — menyu ⋮ → «Ilovani oʻrnatish»; iPhone (Safari) — Ulashish → «Bosh ekranga».

## Kirish va qurilmalararo sinxron

Sayt faqat **taklif qilingan emailga kelgan 6 xonali kod** bilan ochiladi; xohlasangiz, ikkinchi bosqich — Authenticator ilovasi kodi. Kirish serveri ham Google Apps Scriptʼda (`bot/auth.js`, `bot/Code.gs` ichida): kodlar egasining Gmailʼidan yuboriladi, har foydalanuvchining maʼlumoti egasining Google Driveʼida alohida faylda saqlanadi.

- **Egasi** — Apps Script egasining Google emaili (yoki `OWNER_EMAIL` xususiyati). Faqat egasi ⚙ Sozlama → «Foydalanuvchilar»da taklif qiladi va olib tashlaydi.
- Taklif qilinmagan email kod ololmaydi; kod faqat oʻsha pochtaga boradi, 10 daqiqa amal qiladi, 5 ta notoʻgʻri urinishdan keyin bekor boʻladi.
- Bir emaildagi hamma qurilmada jurnal, sozlamalar, savdolar, robot statistikasi va (xohlasangiz) API kalitlari bir xil boʻladi. Har foydalanuvchining maʼlumoti alohida.

Ulash: `bot/Code.gs` ni Apps Scriptʼga joylang → **Deploy → New deployment → Web app** (Execute as: Me, Who has access: Anyone) → manzilni ⚙ Sozlama → «Hisob va sinxronlash» ga joylang. Manzil `assets/config.js` ga yozilsa, sayt har qanday qurilmada kirishni talab qiladi.

## Telegram bot (24/7)

Bot foydalanuvchining oʻz Google hisobida, **Google Apps Script**ʼda har daqiqada bepul ishlaydi. Robotlar sayt bilan bir xil kodda (`assets/engine.js`, `assets/scalp.js`, `assets/lab.js`); `bot/build.js` ularni bot yadrosi bilan bitta `bot/Code.gs` fayliga yigʻadi.

1. Telegramʼda @BotFather → `/newbot` → token.
2. Saytda ⚙ Sozlama → Telegram bot: tokenni joylang, «Bot kodini nusxalash».
3. script.google.com → yangi loyiha → kodni joylang → saqlang.
4. Saytda «Kalit matnini nusxalash» → Apps Script ⚙ Loyiha sozlamalari → Script properties → `AITT_BOT`.
5. `ornatish` funksiyasini **Run** qiling va ruxsat bering.
6. Telegramʼda botga saytdagi kodni yuboring — «Ulandi ✅».

Buyruqlar: `/holat`, `/reja`, `/kirdim` (oxirgi signalni kuzatish), `/yopdim`, `/savdolar`, `/balans 1500`, `/risk 1`, `/instrument EURUSD`, `/pauza`, `/davom`.

Apps Script boti kill zone atrofida (yoki tanlansa, ish kuni davomida) ishlaydi va kuniga 400 tadan koʻp Twelve Data soʻrovi yubormaydi (Railway serveri esa hamma sessiyada ishlaydi — v42). Bal fundamental va yangilik filtrisiz — faqat texnik shartlardan.

## MT5 koʻrsatkichi

Railway server rejimida `mt5/AITT_Feed.mq5` ishlatiladi (pastda «MT5 koʻprigi»). Eski GitHub Pages + Apps Script rejimi uchun: `mt5/AITT_Signals.mq5` — Expert Advisor, lekin **savdo qilmaydi**: bot Web appʼidan (Apps Script → Deploy → Web app) signalni oʻqib, zonalar va SL/TP chiziqlarini broker narxiga moslab chizadi, MetaTrader push xabarini yuboradi. MT5 «WebRequest» roʻyxatiga `https://script.google.com` va `https://script.googleusercontent.com` qoʻshilishi kerak.

## Maxfiylik

Sayt serversiz ishlaydi. API kalitlari faqat sizning brauzeringizda (localStorage) saqlanadi va faqat Twelve Data hamda Anthropic serverlariga yuboriladi. Repozitoriyda hech qanday kalit yoʻq. TradingView grafigi, taqvim va yangiliklar TradingViewʼning oʻz domenida (alohida oynada) ochiladi va kalitlarga kira olmaydi.

## Daraja tekshiruvi: ICT, SMC, Fibonachchi (v71)

Foydalanuvchi: «Robot eng ishonchli zonani tanlaydi va foyda kafolatlangan, toʻgʻrimi? Zonani tanlashdan oldin uni hamma strategiya bilan tekshirish kerak — ICT, SMC, Fibonachchi zona ishonchli yoki yoʻqligini koʻrsatadi».

- **Kafolat yoʻq:** tarixda 100 signaldan ≈17 tasi zarar bilan yopilgan.
- **Har daraja signaldan oldin 5 strategiya bilan tekshiriladi** (`assets/zone.js`, robot va sayt uchun bitta kod): trend (D1/H4/H1), SMC (tuzilma, BOS, order blok), ICT (FVG, sweep, likvidlik), Fibonachchi, eski High/Low. **5 tadan kamida 3 tasi rozi boʻlmasa, Day trade ham, Skalping ham signal bermaydi**; tekshiruv daraja kesilgan zahoti robotning oxirgi yopilgan shamlarida qilinadi.
- **Sayt:** konfluens kartasida BUY va SELL darajalari yonma-yon — har strategiya ✓/✗ va nima topilgani (eski Top-down paneli oʻrnida); jadvallarda «✓ 4/5»; kuchsiz darajada «hozir kuchsiz — order qoʻymang», ball ≤50; kesilib, oʻtmagan daraja va sababi bir kun koʻrinib turadi.
- **Asosiy karta tekshiruvdan oʻtgan darajani koʻrsatadi (v72):** ikkala tomondan narxga eng yaqin tasdiqlangan daraja; hech biri oʻtmagan boʻlsa — eng yaqini «kuchsiz» belgisi bilan. Kuchsiz daraja jadvalda pastda turadi.
- **Telegram:** signal va «daraja yaqin» xabarlarida tekshiruv qatori; kuchsiz daraja haqida oldindan xabar yuborilmaydi; xabar berilgan daraja kesilganda oʻtmasa — «signal yoʻq» xabari (orderi borlar uchun).
- **Sinov (`research/zone`, OANDA 2006–2026, 2 846 kesilish):** 0–2 tasi rozi boʻlgan darajalar 3–5 tasidan savdoga oʻrtacha 0.14R yomonroq (t 2.5) — filtr shu. 3, 4 va 5 orasida farq isbotlanmagan (5/5 kafolat emas); hech bir strategiya yolgʻiz oʻzi yaxshi darajani ajratmaydi; beshtasi rozi, lekin yaxlit $100 boʻlmagan darajalar foydasiz. Robot tarixida filtr 226 signaldan 12 tasini olib tashlaydi (ularning oʻrtachasi −3 pips), foiz oʻzgarmaydi (83%).
- Testlar: `research/zone_test.js` (14), `research/keys_test.js` (43).

## 22-dekabrdagi koʻrinish + yangi strategiya (v70)

Foydalanuvchi: «Yangi strategiyadan oldingi sayt yaxshi edi, faqat yangi strategiyani qoʻshish kerak edi». Uch versiya rasmi koʻrsatildi, u 22-dekabrdagisini (v55: skalpingda jonli grafik, ball halqasi, konfluens) tanladi; eski signallarni emas, faqat ishonchlisini soʻradi.

- **Joylashuv v55 dagidek:** menyu tartibi, birinchi sahifa «Bugun», Day trade (prognoz qatori, ball halqali karta, Top-down, konfluens, reaksiya xaritasi), Skalping (M1/M5 grafik, TradingView, karta, konfluens), grafik qatlamlari yoniq. Farqi: faqat oltin — instrument tanlovi va skaner yoʻq.
- **Signal faqat yangi strategiyadan.** Ikkala kartada ochiq signal, boʻlmasa eng yaqin $100 daraja toʻliq setap boʻlib turadi: «Kuting — narx 3,700 ga yetsin», Buy Stop / Sell Stop narxi, SL, qulf, nishon, lot. Ball — shartlar roʻyxati: kutishda 70, daraja kesilsa 90 (`TREND.lvScore`). Tanaffusda «Tanaffus — … gacha» va keyingi setap koʻrinadi. Eski OTE/CHoCH setaplari sahifadan olib tashlandi.
- **Skalping grafigi:** kirish, SL, qulf va nishon chiziqlari, tepada keyingi BUY/SELL darajalari yorligʻi. «Savdoga kirdim» — skalping rejasi bilan kuzatish (+20 pips → SL +7.5).
- **Jadvallar:** «Oldin berilgan signallar» — yangi strategiyaniki; eski (oʻchirilgan) strategiyaniki alohida guruhda, hisobi yozilgan, tugma bilan ochiladi.
- Skalping kartasidagi foiz yonida tasodifiy kirish natijasi: shu chiqish rejasi bilan 2 710 ta tasodifiy kirish — 71% foydada, lekin oʻrtacha −4 pips (kuchli darajada 82%, +19).
- Texnik: `assets/app.js` → `lvSetup`, `planCard`, `planNotes`, `renderLive`, `renderScalp`; holat `assets/sig.js` dan (`SIG.view`, `SIG.head`) — karta va jadvalda bir xil raqam.

## «Signallar» sahifasi (v69)

Foydalanuvchi: «Men aytgandek emas — boshqa yorliqda birorta signal topolmadim». Sabab: «Signallar tahlili» da roʻyxat statistika va izohlar ostida, ekrandan pastda edi; sahifalardagi jadvalda esa «hali signal yoʻq» yozuvi birinchi turardi.

- Yangi sahifa `#signal` va savdo sahifalari tepasida yorliqlar: **Day trade · Skalping · Signallar**. Ochiq signal boʻlsa «Signallar» yonida (menyuda ham) yashil nuqta.
- Roʻyxat ikki qism: **Hozirgi signallar** — ochiq savdo («hozir kiring» / jonli pips) yoki narx kutayotgan Buy Stop va Sell Stop; **Oldin berilgan signallar** — yangisi tepada, natijasi bilan. Eski (oʻchirilgan) qoida haqida bitta izoh jadval ostida.
- Karta, jadval va roʻyxatda jonli pips bitta narxdan, spreddan keyin hisoblanadi (`assets/sig.js` → `fresh`).

## Robot signallari jadvali (v67–v68)

Foydalanuvchi: «Savdolar tarixi kerak emas — robot menga bergan signallar roʻyxati kerak. Yangi setap chiqsa, qayerda koʻraman? Sahifa oldingidek qolsin, faqat bitta jadval qoʻshilsin».

- Sahifalar koʻrinishi v62 holiga qaytarildi. Qoida va robot (v64–v66), sinxronlash tuzatishi va toʻgʻri raqamlar qoldi.
- **Day trade** va **Skalping** da bitta jadval, uch guruh: (1) **Keyingi setap** — narx kutayotgan eng yaqin BUY va SELL (order narxi, SL, qulf, nishon, necha pips qolgani) yoki signal hozir nega yoʻqligi va qachon qaytishi; signal chiqsa, shu joyda «Yangi signal — hozir kiring»; (2) **Robot bergan signallar** — hozirgi qoida, yangisi tepada; (3) **Eski qoida signallari** — oʻchirilgan qoidalar, natijasi yashirilmagan.
- 2024-yildan qayta hisoblangan tarix sahifada va Telegramda (`/skalp`, `/stat`) koʻrsatilmaydi. U fonda, faqat tekshiruv uchun: `/healthz?s=2`.
- Karta, jadval va Telegramdagi order, SL va TP narxlari bir xil (daraja ±1 pips dan hisoblanadi).
- Texnik: `lib/day.js` va `lib/sc.js` faqat jonli yozuvlarni qaytaradi (eski qoida `o: 1`), `assets/sig.js` — jadval. Test: `research/sc_test.js` (54).

## Day trade sahifasi va «Kuchli darajalar» strategiyasi (v63–v64)

> Sahifalar koʻrinishi v67 da oʻzgardi (yuqoridagi boʻlim); strategiya va raqamlar amalda.

**Shikoyat:** «Day trade sahifasi hech narsa qilmayapti, doim “setap yoʻq” deydi. Skalping sahifasidagidek hammasi koʻrinib tursin; tashqi manbalardan strategiyalarni yigʻ, oʻrgan va oʻzimizning yangisini yarat; 80% dan koʻproq yutsin; har bir mayda xato tuzatilsin.»

**Strategiya.** Internet va ilmiy maqolalardagi 10 dan ortiq gʻoya bir xil narxlarda (OANDA, 2024–2026, spreddan keyin) sinaldi; deyarli hammasi rad etildi. Yaxlit $100 darajalar yorilishi esa **darajaga kamida 24 soat tegilmagan boʻlsa** pul ishlaydi. Shundan oʻz qoidamiz yasaldi:

1. Daraja — yaxlit $100, ≥24 soat tegilmagan. (v63 da 10 kunlik choʻqqi/tub ham bor edi. Serverda alohida hisoblanganda ular 3 yilda 104 savdoda 76% yutgan, lekin oʻrtacha 0 pips bergan; jami foydaning hammasi $100 darajalardan edi. v64 da olib tashlandi — signal kamroq, lekin toza.)
2. Narx kesib oʻtsa — shu tomonga darhol (yoki oldindan qoʻyilgan Buy Stop / Sell Stop).
3. SL = 2×ATR(M15), 50–150 pips; nishon 4×SL, koʻpi bilan 500 pips; +30 pips da SL kirishdan +10 pips ga; eng koʻpi 4 soat va NY 16:55 dan kech emas.
4. Signal yoʻq: yakshanba kechasi, NY 16:00–18:05, juma 13:00 dan keyin, bayram oldi, kuchli USD yangiligi (−60…+30 daqiqa), spred SL ning 12% idan keng.

| 2024-yanvar … 2026-dekabr, kirish kesilgandan 8 soniya keyin | Savdo | Foydada | Oʻrtacha | Jami |
| --- | --- | --- | --- | --- |
| Day trade (tez reja) | 227 | 83.3% | +31.1 pips | +7 067 |
| Skalping (SL 100, +20 → SL +7.5, 2 soat) | 220 | 82.3% | +18.7 pips | +4 113 |

2006–2023 da alohida tekshirilgan (M5, 482 savdo): haqiqiy spreddan keyin ham foydali — keyingi shamda kirilsa +11 pips (hozirgi narxga keltirilgan, t 1.8), oldindan qoʻyilgan order bilan +28 (t 4.1; 18 yildan 15 tasi foydali). Halol tomoni: 100 tadan ≈17 tasi zarar, bitta zarar ikkita oʻrtacha yutuqqa teng, har uch oydan bittasi minus (34 oydan 22 tasi foydali), eng katta pasayish 785 pips, haftasiga ≈2 signal (2026: 2.4). Tasodifiy kirish ham shu chiqish rejasi bilan 71% yutadi, lekin pul yoʻqotadi — shuning uchun foiz emas, oʻrtacha foyda qaraladi. Tafsilot va rad etilganlar: `research/day3y`.

**Nima oʻzgardi**
- **Day trade** (`#asosiy`, oldingi «Oltin signali») va **Skalping** (`#skalping`) bir xil tuzilishda: darajalar narvoni (keyingi BUY/SELL, masofa, order/SL/TP narxi), signallar jadvali (2024-yildan hammasi + jonli), yillar va rejalar boʻyicha natija, qoida. Bozor yopiq, tanaffus, juma, yangilik yoki «daraja yaqin» holati va signallar qachon qaytishi har doim yoziladi.
- **Eski «oddiy» signal** (trendda zonaga qaytish, 69%, +2 pips) oʻchirildi; arxivi «Signallar tahlili → Eski qoidalar».
- **Strategiyalar** sahifasi: tepada oʻz strategiyamiz va sinab koʻrilganlar roʻyxati; **Bugun** — hozirgi signal holati; **Signallar** — jadval izohlardan oldin; **Grafik** — kompyuterda boshqaruv ikki qatorda; **Jurnal** — boʻsh holat; **Sozlamalar** — reja kartalari va oraliqlar tekislandi.
- **Topilgan eski xato:** v56 dan beri sozlama va jurnal serverga yozilmasdi (`syncApply` oʻchirilgan funksiyani chaqirib toʻxtardi) — tuzatildi, endi hamma qurilmada bir xil.
- **Skalping:** ochiq kuchsiz $50 savdo ⭐ signalni toʻsib qoʻyardi — endi faqat kuchli darajalar.

**Texnik.** `assets/trend.js` — darajalar (`keys`, `crossed`, `tracker`, `quiet`, `capOf`); `assets/sig.js` — ikkala sahifa; `lib/keyhist.js` — tarix (birinchi ishga tushganda bir marta, fonda ≈8 daqiqa; M1 + kesilish atrofida S5), `lib/day.js` — Day jadvali, `lib/sc.js` — skalping savdosi, `lib/brain.js` — 3 soniyalik kuzatuv va `keyView`. RPC: `day`, `scalp`. `/healthz?s=1` — natija, `/healthz?s=2` — tarix yuklanishi. Testlar: `research/keys_test.js` (36), `research/sc_test.js` (51: tarix mustaqil sodda hisob bilan solishtiriladi), qolganlari oʻzgarmagan.

## Skalping sahifasi va uning signallar jadvali (v61–v62)

> v63 da almashtirildi: jadval endi faqat kuchli darajalar ($100 va 10 kunlik) uchun, tarixni `lib/keyhist.js` yuklaydi (`lib/scstar.js` va `assets/sc.js` olib tashlandi). Quyidagisi — tarix uchun.

Foydalanuvchi: «Skalping sahifasining alohida jadvali boʻlsin, unda shu sahifa beradigan signallar tursin». Menyuda **Skalping** (`#skalping`) — faqat serverda (Railway) ishlaydi.

**Qoida — oʻsha 76% qoidasi, 0.01 lotda ham bajariladigan koʻrinishda.** Daraja kesilsa, shu tomonga bozor narxida darhol kirish; SL 100 pips, nishon +300 pips, eng koʻpi 2 soat, bir vaqtda bitta savdo. Narx +20 pips ga yetsa, SL kirishdan +7.5 pips ga suriladi: spreddan (2.5 pips) keyin 5 pips sof foyda qulflanadi. (Birinchi sinovda +20 pips da ⅓ qism yopilgan — 0.01 lotni boʻlib yopib boʻlmaydi.) Juma kechqurun, bayram oldidan, kuchli USD yangiligi oynasida va spred 12 pips dan keng boʻlsa — signal yoʻq.

**3 yillik tekshiruv** (`research/scalp3y`, OANDA 2024-yanvar … 2026-dekabr): har $50 darajada 6 059 savdo, 74% i foydada, lekin **jami −15 747 pips**. Faqat **⭐ — kamida 24 soat tegilmagan yaxlit $100 daraja** foyda bergan: 262 savdo, 83% foydada, jami +4 197 pips (oʻrtacha +16; 30–60 soniya kechiksa ≈ +9; 2024-yilda deyarli nol). Shuning uchun v62 dan boshlab signal va xabar faqat ⭐ da; qolgan darajalar «Hamma daraja» yorligʻida hisob uchun turadi.

**Sahifada:** (1) keyingi ⭐ BUY / SELL darajasi, masofa, necha soat tegilmagani; signal chiqsa kirish, SL, qulf narxi, nishon, lot va jonli pips; (2) **signallar jadvali** — vaqt, tomon, kirish, SL, qulf, nishon, chiqish, natija; ⭐ uchun 2024-yildan beri hammasi (oylar boʻyicha jamlangan), robot jonli berganlarida «jonli» yozuvi; (3) natija — yillar boʻyicha, egri chiziq va 3 yillik tekshiruv jadvali; (4) qoida va xabar tugmasi (sukut boʻyicha oʻchiq; Telegramda `/skalp on`).

⭐ darajalar «Oltin signali» sahifasidagi kuchli darajalar bilan bir xil: u yerda SL 1.5×ATR(M15) va 4 soatgacha ushlash, oʻrtacha natija kattaroq. Bir darajada faqat bittasiga kirish kerak.

**Texnik.** `lib/sc.js` — qoida, robot (3 soniyada bir narx) va hisob; `lib/scstar.js` — ⭐ tarixi (2024-yildan, serverda bir marta, fonda ≈5 daqiqa, uzilsa davom etadi). Yozuvlar alohida `sc` jadvalida: jonli (`h` yoʻq), oldingi 4 hafta hamma darajalar (`h: 1`), ⭐ tarixi (`h: 2`); kirish — kesilgandan 8 soniya keyingi S5 narxi. RPC: `scalp` (yengil holat har 4 s, jadval faqat yangilik boʻlganda). `/healthz?s=1` — kirmasdan tekshirish uchun umumiy hisob (shaxsiy maʼlumotsiz). Testlar: `node research/sc_test.js`, `node research/sclong_test.js`.

## «76% strategiya» tekshiruvi va kuchli darajalar (v59–v60)

> v63 da qoida kengaytirildi (10 kunlik choʻqqi/tub, SL 2×ATR, sokin soatlar) — yuqoridagi boʻlimga qarang.

**Savol:** «76% yutadigan strategiyani qoʻshdingmi? Tekshiraylik». **Javob:** birinchi koʻrinishida — yoʻq: har $50 darajani kesish 76% yutgan, lekin tasodifiy narx chiziqlari ham 76% yutadi va zarar beradi (−2.2 pips). Foiz kirishdan emas, chiqishdan edi (nishon yaqin, SL uzoq).

**Ishlaydigan qismi topildi va qoʻshildi — ⭐ kuchli signal:** kamida 24 soat tegilmagan $100 daraja (3,500, 3,600 …) kesilsa, shu tomonga darhol kirish. Tafsilot: `research/rounds`.

| Reja (248 savdo, 2024–2026, OANDA ning haqiqiy spredi ayirilgan) | Foydada | Har savdoga oʻrtacha |
| --- | --- | --- |
| Tez (+30 → SL +10) | 77.7% | +20.2 pips |
| Muvozanatli (+60 → SL +10) | 67.8% | +24.2 pips |
| Sabrli (4R) | 35.8% | +19.6 pips |

Mustaqil davrda (2010–2023, 459 savdo) ham ishlagan: 14 yilning har birida oʻrtacha natija foydali. 24 soat ichida tegilgan darajada esa ustunlik yoʻq.

Zaif tomoni: haftasiga ≈3 ta signal; 2024–2026 dagi foydaning deyarli hammasi 2025-yil iyulidan beri; 33 oydan 14 tasi zararli; 1 daqiqa kechiksa ustunlikning yarmidan koʻpi yoʻqoladi. Kafolat yoʻq, avval demo.

**v60:** raqamlar alohida skript bilan qayta hisoblandi (`research/rounds/rounds.js`) va ehtiyotkorroq qiymatga almashtirildi: v59 dagi +24.1 pips bitta kechikish (20 s) va 2.5 pips xarajat uchun edi, endi 0–30 soniya oʻrtachasi va OANDA ning haqiqiy spredi bilan. Kuchli signal uchun spred chegarasi SL ning 8% idan 12% iga oʻzgardi: 8% da yaxshi signallarning uchdan biri oʻtib ketardi, 12% dan kengida esa ustunlik yoʻq.

**Nima oʻzgardi**
- **Robot** jonli narxni har 3 soniyada darajalar bilan solishtiradi va kesilgan zahoti signal yozadi (sham yopilishini kutmaydi). Yangilik oynasida, keng spredda, narx 0.5R dan uzoqlashib ketganda yoki narx 2 daqiqadan koʻp kuzatilmagan boʻlsa — signal yoʻq.
- **SL, qulf va nishon ham har 3 soniyada** tekshiriladi (oldin faqat M1 sham yopilganda): natija xabari darhol keladi.
- **Sayt:** birinchi sahifada har ikki tomondagi eng yaqin kuchli daraja va masofa, ≤100 pips qolganda «tayyor turing» va oldindan qoʻyish mumkin boʻlgan Buy/Sell Stop (SL, TP bilan), oxirgi signal natijasi; grafikda ⭐ chiziqlar; Signallar sahifasida «76% strategiya: tekshiruv natijasi».
- **Telegram:** sukut boʻyicha faqat ⭐ kuchli signallar va «daraja yaqin» xabari. Oddiy signallar (zonaga qaytish, foydasi isbotlanmagan) saytda ham, Telegramda ham oʻchiq; yoqish: ⚙ Sozlama → Ogohlantirishlar yoki `/oddiy on` (`/normal on`). Ularning natijasi «Signallar tahlili»da baribir hisoblanadi.
- Statistika, aniqlik va backtest ikki turni alohida koʻrsatadi.

Testlar: `research/rounds_test.js` (38), `research/robot_test.js` (29: yangi daraja kesilsa 3 soniyada signal, 24 soat ichida tegilgan daraja / yangilik / keng spredda — yoʻq, shamlar aynan kesilish paytida yangilansa ham signal oʻtib ketmaydi).

## Faqat oltin: zona oldindan va foydani qulflash (v56–v58)

Foydalanuvchi savoli: «faqat oltin kerak, zona berilsin, foydani 10 pips boʻlsa ham olaylik, faqat yutqazyapmiz». Jonli jurnalni tekshirganda: 15 ta oltin savdosining 12 tasi bir paytda +10 pips va undan koʻp foydada boʻlgan, lekin robot buni qulflashni aytmagan.

**Nima oʻzgardi**
- **Faqat XAUUSD.** Boshqa instrumentlar, skaner va «sinov signallari» sayt, robot va Telegramdan olib tashlandi (eski yozuvlar bazada qoladi, koʻrsatilmaydi).
- **Zona oldindan.** D1/H4/H1 bir tomonda boʻlsa, M5 EMA20–EMA50 oraligʻi zona sifatida koʻrsatiladi: chegaralar, masofa (jonli narx, 3 soniyada bir) va qaysi narxda yopilsa kirish boʻlishi. Narx yaqinlashganda sayt va Telegram oldindan xabar beradi (`/zona off` bilan oʻchadi).
- **Foydani qulflash.** Narx +30 pips boʻlishi bilan (server narxni 3 soniyada bir tekshiradi, sham yopilishini kutmaydi) «SL ni kirishdan +10 pips ga suring» xabari keladi. «Savdoga kirdim» bosilgan savdoda ham shunday.
- **Uch reja** (Sozlama → Foydani olish rejasi, egasi tanlaydi): tez (+30 → SL +10, sukut), muvozanatli (+60 → SL +10), sabrli (SL surilmaydi). Hammasida nishon 4R, eng koʻpi 4 soat.
- **Yorilishda kirish va skalping oʻchirildi**: haqiqiy OANDA narxlarida ustunligi yoʻq (skalp: 497 savdo, −0.06R).
- Natijalar pipsda; halqada doim 90 chiqadigan «bal» oʻrniga shu signalning tarixiy ehtimoli.

**Halol raqamlar** (OANDA M1 bid/ask, 2024-mart … 2026-dekabr, 2.5 pips xarajat; `research/quick`)

| Reja | Savdo | Foydada | Har savdoga oʻrtacha |
| --- | --- | --- | --- |
| Tez (+30 → SL +10) | 1 762 | 69.5% | +2.2 pips |
| Muvozanatli (+60 → SL +10) | 1 462 | 58.1% | +5.7 pips |
| Sabrli (4R) | 1 199 | 38.4% | +8.2 pips |
| Har safar +10 pips da yopish | 2 332 | 84.6% | **−2.8 pips** |

Tez reja koʻp yutadi, lekin foydasi kichik va isbotlanmagan (t ≈ 1; 2026-yil ikkinchi yarmi −3.4 pips). 100% ishlaydigan qoida topilmadi va yoʻq.

**Bayram oldi:** bozor bayram sabab 4 soat ichida yopilsa (masalan 24-dekabr NY 13:45, 31-dekabr NY 17:00) yangi savdo ochilmaydi; bozor yopiq paytda sahifa keyingi ochilish vaqtini koʻrsatadi.

**v57:** yangilanish paytida eski qoida (v55) bilan ochiq qolgan savdo «hozir kiring» deb koʻrsatilmaydi va yangi signalni toʻsmaydi — «eski qoida» belgisi bilan oʻz qoidasi boʻyicha tugaydi.

**v58:** kuchli USD yangiligi oynasida (60 daqiqa oldin — 30 daqiqa keyin) robot signal yozmaydi, zona xabari ham yubormaydi, sahifa esa «Yangilik vaqti — hozir kirmang» va qaysi vaqtdan keyin signal boʻlishini koʻrsatadi (oldin bunday signal yozilib, saytda «hozir kiring» deb chiqishi mumkin edi). Balans kichik boʻlsa (0.01 lot bilan bitta SL balansning 3% idan koʻp) kartada va Telegramda ogohlantirish: sent hisob yoki demo.

**Tuzatilgan xatolar:** spred kengayganda signal toʻxtatadigan filtr aslida ishlamagan (narx notoʻgʻri belgi bilan soʻralgan) — tuzatildi; saytga yangi kirgandan keyin shamlar sekin yangilanardi — tuzatildi; brauzer endi robot yozmagan signalni «hozir kiring» deb koʻrsatmaydi.

Testlar: `research/trend_test.js`, `research/robot_test.js` (soxta bozor bilan toʻliq aylanish: qulf xabari 3 soniya ichida, qulflangan savdo zarar bermaydi, keng spredda signal yoʻq).

## Tarjimalar toʻliq (v54–v55)

- Kam uchraydigan matnlar — xatolar, ogohlantirishlar, savdo kuzatuvi xabarlari, backtest, jurnal, kirish oynasi — ingliz va rus tillarida ham tarjima qilindi (lugʻat 2,073 → 2,701 yozuv, v55). Tekshiruv: dvigatel chiqaradigan 240 xil haqiqiy matn, 346 ta namuna gap va 10 ta sahifada oʻzbekcha qoldiq yoʻq.
- Prognoz: sinovda 80% zona 76% dan kam ushlagan boʻlsa, yashil «✓» belgisi qoʻyilmaydi.

## Prognoz — hamma juftlik va signal kartalarida (v53)

- **Prognoz sahifasida instrument tanlovi:** oltin, kumush, 8 valyuta juftligi, BTC, ETH. Har biri oʻz 30 kunlik qayta sinovi bilan; 5 yillik jadval faqat oltinda.
- **Signal kartasida TP larga yetish ehtimoli** (Day trade — 4 soat, skalping — 1 soat). Oʻtgan signallarda tekshirildi, foizlar ehtiyotkor tomonda:

| Yetdi (SL hisobga olinmagan) | TP1 model / haqiqiy | TP2 | TP3 |
| --- | --- | --- | --- |
| Day trade, 4 soat (1,643 signal) | 56 / 61% | 30 / 34% | 16 / 20% |
| Skalping, 1 soat (70 signal — kam) | 51 / 64% | 26 / 40% | 11 / 23% |

- **Tezroq yuklash:** maʼlumot manbai aniqlanishi bilan qolgan taymfreymlar darhol soʻraladi (oldin 4 soniyalik navbat kutilardi); bitta taymfreym 3 soniyadan tez qayta soʻralmaydi.
- Telegram holati matnlari toʻliq tarjima qilindi.

## Narx prognozi va jonli aniqlik; yarim sham xatosi tuzatildi (v52)

**Prognoz sahifasi (`#prognoz`)** — 5 yillik koʻrilmagan sinovda (2022–2026, oltin) tekshirilgan. Toʻliq: [research/forecast/README.md](research/forecast/README.md).

| Prognoz | Toʻgʻri chiqqani |
| --- | --- |
| 80% zona: narx 1 / 4 / 24 soat ichida oraliqdan chiqmaydi | 79.7 / 79.7 / 81.6% |
| 90% zona | 90.0 / 90.0 / 90.6% |
| «Shu darajaga yetadi / yetmaydi» (ishonch ≥80%) | 96.6 / 94.0 / 90.9% |
| Hozirgi H4 / D1 / W1 shami yashil yoki qizil yopiladi | 75.9 / 76.4 / 77.3% |
| Keyingi 1 / 4 soat yoʻnalishi | 51.6 / 51.8% — deyarli tanga, signal emas |

- Server har soat boshida prognozni bazaga yozadi (`fc` jadvali) va muddati oʻtgach tekshiradi: «Jonli» boʻlimi. Kuchli yangilik oldidan zona kengayadi. Telegramda `/prognoz` (`/forecast`), kunlik xulosada keyingi 24 soat zonasi.
- Kod: `assets/forecast.js` (hisob, sayt va server bir xil), `lib/forecast.js` (model, jurnal), `assets/prognoz.js` (sahifa). Serversiz nusxada model brauzerda moslanadi.

**Topilgan va tuzatilgan xato.** Sayt brauzerda ochiq turganda server robot **hali yopilmagan shamni yopilgan deb** oʻqirdi (M5 tekshiruvlarining 73% ida): yolgʻon yoki kech signal. 22-dekabrdagi oltin #154 SELL (−1.02R) shundan chiqqan, #161 esa 5 daqiqa kechikkan. Endi server ham, brauzer ham faqat yopilgan shamlarda qaror qiladi (`LAB.fin`, `market.js` da manbaga qarab kechikish). Sinov: `node research/fresh_test.js`.

**Boshqa oʻzgarishlar**

- **Faqat oltinda signal.** Boshqa 11 juftlikda qoida ustunligi isbotlanmagan (18–22 dekabr jonli: 74 savdo, −33R), shuning uchun u yerda savdo yozilmaydi — faqat tahlil va prognoz. Egasi Sozlama → «Boshqa juftliklarda sinov signallari» dan yoqishi mumkin.
- **Bayram kalendari** (`LAB.holi`): Rojdestvo, Yangi yil, Good Friday, AQSh bayramlarida erta yopilish — «Bozor yopiq (bayram)».
- **Tezroq:** OANDA / Bitstamp / MT5 manbasida hamma taymfreym birga yuklanadi (jonli saytda Day kartasi 21 s oʻrniga 6.6–8 s; v53 da yana tezlashdi) va har sham yopilishi bilan yangilanadi.
- **Signallar sahifasi:** natija qoida va instrument boʻyicha alohida (yangi qoida, eski qoida, skalping, boshqa juftliklar).
- **Himoya:** Content-Security-Policy va HSTS. Telegram dagi bir martalik tarmoq uzilishi endi xato boʻlib osilib turmaydi.

## Qisqa ushlash: skalp 1 soatgacha, Day trade 4 soatgacha, SL kichik (v51)

Shikoyat: «Day trade kunlab emas, 3–4 soat; SL 200–300 pips juda katta; skalp tez kirib tez chiqish». Tekshiruv buni tasdiqladi: 2026-yil iyul–dekabrda Day signallarining SL i oʻrtacha 238 pips, TP1 i 476 pips edi, 68% i 4 soatdan uzoq ushlangan. Toʻliq tadqiqot: [research/shorthold/README.md](research/shorthold/README.md).

| | Oldin (v50) | Endi (v51) |
| --- | --- | --- |
| **Day (oltin)** | M15 order block, SL oʻrta 238 pips, 3 kungacha | D1/H4/H1 bir tomonda + M5 tasdiq (`assets/trend.js`), SL 30–150 (oʻrta 105) pips, TP 1R/2R/3R ≤500 pips, **4 soatgacha** |
| **Skalp (oltin)** | SL 91 pipsgacha va undan katta, oxirgi TP chegarasiz, 4 soatgacha | SL ≤60, TP ≤200 pips, **60 daqiqagacha** |
| **Boshqa instrumentlar** | Day 3 kungacha | SL/TP eskicha (tor SL u yerda natijani yomonlashtirdi), Day 4 soatgacha, limit 2 soat |

- **Natija (tarix, spreddan keyin):** Day 1 643 savdo +0.086R (2024 +0.07, 2025 +0.13, 2026 +0.05; oxirgi yarim yil +0.03R), TP1 49%, eng katta pasayish 27R, ketma-ket 9 tagacha zarar. Skalp 195 savdo +0.13R, TP1 45%. Ikkalasi ham «B — umidli»: isbotlangan emas, kafolat emas.
- **«10 pips kafolat» yoʻq:** Day signallarida 10 pipsga 88% yetadi, lekin bitta SL oʻsha yutuqlarni yeb, −0.065R chiqadi. Jadval Day kartasida («Oltinda Day trade qanday ishlaydi»).
- **Kartalar va xabarlar:** SL va TP yonida pips, «Eng koʻp ushlash», ochiq savdoda «eng kechi HH:MM da yopiladi». «Savdoga kirdim» bilan kuzatilgan savdoga ham vaqt chegarasi xabari keladi. Telegram xabarida ham pips va muddat bor.
- **Server:** `lib/brain.js` — `trendRun` (har M5 sham), `trendWatch` (ochiq savdo har daqiqada M1 bilan); bir vaqtda bitta Day savdo. Eski ochiq yozuvlar oʻz qoidasi bilan tugaydi: muddat yozuvning oʻzida (`rec.om`, `rec.pm`).
- **Strategiyalar laboratoriyasi** ham shu muddatlarda sinaydi (Day 4 soat, skalp 1 soat; oldin 12 / 3).
- Google Apps Script boti (`bot/Code.gs`) yangilanmadi — u eski (v40) qoidalarda. Yangi signallar Railway serveridagi botdan keladi.
- Testlar: `node research/trend_test.js`, `node research/hold_test.js`.

## Oltin qoʻllanma: gʻoyalar sinovi, top-down paneli, skalp vaqt chegarasi (v50)
Soʻrov: «day trade — TP ga kelishi aniq, xavfi kichik; skalping — tez kirib tez chiqish (15 daqiqa–1 soat); top-down, order block, SNR, yopilish + retest, trend liniya, engulfing + Fibo (0.5 → 1.272/1.618), «3 ta sabab topsang kir» — hammasini oʻrganib, day trade 100%, skalp 90–95% ishlaydigan qil.» Hammasi 6.9 yillik oltin M15 tarixida (162 838 sham, spred $0.40, tasodifiy nazorat, kun-klasterli t) sinaldi; toʻliq hisobot — **`GOLD_PLAYBOOK.md`**, kod — `research/playbook/`.
- **Asosiy natija (halol): 90–100% yoʻq.** Sinalgan 10 ta gʻoyadan birortasi spreddan keyin foyda bermadi. TP yaqinlashsa urish foizi oshadi, lekin zararsizlik chegarasi (1/(1+R)) tezroq oshadi. Tasodifiydan statistik ahamiyatli yaxshi chiqqanlar: **D1/H4/H1 hamfikrligi** (EMA 20/50: 3/3 mos −0.06R, 0/3 −0.18R; farq +0.11R, t = 5.3 — lekin asosan 2024–26 da, 2020–23 da +0.02R; spredsiz +0.05R) va **«3 sabab» sanogʻi** (har sabab ≈ +0.03R, t = 3.2; 3+ sabab spredsiz +0.02R, spredli −0.12R). Robotning oʻz 3 569 setapida bu takrorlanmadi. **Malay SNR**, yopilishdan keyin **retest**, **BOS hamfikrligi** — ustunligi yoʻq; **breakout** tasodifiydan biroz yaxshi, lekin manfiy; **engulfing + Fibo 0.5 → 1.272/1.618** M15 da tasodifiy vaqtdagi kirishdan yomonroq (−0.07R, t = −5.0). Trend liniya (subyektiv) sinalmadi.
- **Skalp vaqti (120 ta M1 savdo):** TP1 gʻoliblarining medianasi 19 daqiqa, 85% i 60 daqiqa ichida. Chegara 15 daqiqa −0.02R, 30 daqiqa −0.03R, **60 daqiqa +0.03R**, chegarasiz +0.04R (t < 1). Toʻliq dvigatel (yarim yopish, BE, TP2/TP3) bilan «TP1 ga 60 daqiqa»: oʻrtacha +0.101R vs +0.116R, juft farq −0.015R (t = −0.5; «TP1 ga 30 daqiqa» esa −0.088R, t = −1.5 — yomon): foyda bermaydi, lekin 2 soatdan uzoq ushlash 18 → 6, oʻrtacha ushlash 56 → 44 daqiqa. Qattiq 60 daqiqalik ochiq savdo cheklovi runnerlarni kesadi va yomonroq (+0.096R).
- **Nima qoʻshildi:** (1) **Top-down paneli** (Day va Skalping kartalarida; v71 da oʻrniga «Daraja tekshiruvi» keldi, `assets/topdown.js` olib tashlandi): D1/H4/H1 yoʻnalishi (tugagan shamlarda EMA 20/50), «hamfikr N/3», beshta sabab (top-down, kill zone, muhim daraja, OTE, likvidlik) va «qoida «3 sabab» bajarilgan/bajarilmagan»; oltin uchun tarixiy raqamlar. **Faqat maʼlumot: ballga qoʻshilmaydi, robot qaroriga taʼsir qilmaydi.** (2) Strategiyalar sahifasida **«Oltin qoʻllanma: gʻoyalaringiz sinovi»** kartasi (`assets/playbook.js`, maʼlumot — `assets/playbook-data.js`; 10 ta gʻoya, hukmlar, «3 sabab» grafigi, skalp vaqt jadvali, manbalar; uch tilda). (3) **Skalp: TP1 ga yetish muddati** (`LAB.EXPM.scalp[2]` = 60 daqiqa): kirgandan 60 daqiqada TP1 olinmasa robot bozor narxida yopadi (`res: time`, «· vaqt»); skalp rejasida «Vaqt chegarasi» qatori. Muddat yozuvga yaratilganda muhrlanadi (`rec.p1`) — **eski yozuvlar oʻz qoidasi bilan tugaydi**, serverdagi ochiq savdolar oʻzgarmaydi.
- **Nima qoʻshilmadi:** yangi signal qoidasi yoki ball oʻzgarishi yoʻq — hech bir gʻoya spreddan keyin foyda isbotlamadi. Top-down hamfikrlikni majburiy filtr qilish ham isbotlanmagan (robot setaplarida +0.066R, t = 1.2).
- **Testlar:** `research/topdown_test.js` (v71 da panel bilan birga olib tashlandi; EMA tadqiqotdagi bilan bir xil, trend ±1/0, shakllanayotgan sham tashlanadi, kill zone chegaralari, bitta taymfreym nomaʼlum boʻlsa sabab sanalmaydi, XSS), `node research/p1_test.js` (yangi skalp yozuvida `p1 = 60`, 59 daqiqada ochiq, 61 da `time`, TP1 olingan savdo yopilmaydi, eski yozuv yopilmaydi, limit 30 daqiqada eskiradi), brauzer testi: strelkalar mustaqil EMA hisobiga mos, karta 10 qator/grafik/jadval/3 havola, toʻqnashuv yoʻq, 3 tilda oʻzbekcha matn qoldigʻi yoʻq; `sw.js` `aitt-v50`, i18n 1829 yozuv (Top-down paneli va uning ekran-oʻqigich matnlari «yuqoriga/pastga», «Muhim daraja», karta qatorlari, skalp «Vaqt chegarasi»).

## Takroriy «Yangi setap» xabari va «signal emas» rejalar (v49)
Soʻrov: «yana qayta kirish yani oxshayapti deganimi yoki bu yana bir tasdiqmi? … yana yangi set up, grafik holatidan kelib chiqib … bu berilgan set up Signal analysis da yoq, nega bu beriladigan signal qani?». Kod va jonli maʼlumot bilan tekshirildi:
- **Takroriy xabar — xato edi (tuzatildi).** Fon soʻrovi (`sgLoad(true)`, har 2 daqiqada) `SGL.seen` dan katta har bir signalni xabar qilardi, `SGL.seen` esa faqat «Signallar» sahifasi ochiqligida yangilanar edi. Skalping sahifasida turganda bitta signal (#108) har 2 daqiqada qayta eʼlon qilinar (ovoz/tebranish bilan) — bu qayta kirish ham, yangi tasdiq ham emas edi. Endi `SGL.al` (oxirgi xabar qilingan id, saqlanadi) va `LAB.newAlerts()` bor: har bir signal id **bir marta** xabar qiladi; takroriy (`dup`) va mantiqsiz (`bad`) yozuvlar xabar qilmaydi; ball chegarasi (skalp — `sthr`, day — `thr`) oldingidek.
- **«Ikkinchi reja» (18:02, OB limit) nega «Signallar tahlili»da yoʻq.** U yangi setap emas: kaliti (yoʻnalish | impuls boshi | CHoCH vaqti) #108 bilan bir xil. Impulsdan 30 daqiqadan koʻp oʻtgani uchun holat `stale` («Impuls eskirdi»), narx 1R dan uzoqlashsa `late` («Kech qoldi») boʻladi; robot faqat `go`/`pending` rejadan signal yozadi, shuning uchun bu rejalar signal boʻlmaydi. Oldin esa karta va grafik ularni oddiy rejadek yorqin chizar edi — shuning uchun «signal qani?» savoli tugʻildi.
- **Ekranda endi:** eskirgan / kech / sifati past rejada darajalar plitkalari, ball halqasi va «SELL 0.02 lot» xira boʻladi; «Bu reja hozir yangi signal emas: robot yangi savdo ochmaydi» izohi chiqadi; grafikda reja chiziqlari xira punktir va «Kirish — signal emas» deb yoziladi. Shu setap uchun robot yozuvi boʻlsa, plitkalar tagida **«Robot savdosi #ID: kirish · SL · TP1 — ochiq, hozir ±R»** qatori (daraja yozilgan paytdagidek) va grafikda ingichka nuqtali «Robot #ID» / «Robot SL» chiziqlari koʻrinadi; havola «Signallar»da shu qatorni ochadi. Yozuv takroriy boʻlsa (oldingi ochiq setap bor) — oldingisi koʻrsatiladi va «bu reja takroriy — hisobga olinmaydi» deyiladi.
- **«Kech» yoki «qayta» kirishni signalga aylantirsa-chi? — tarix bilan tekshirildi** (`research/reentry_test.js`; XAUUSD M1, 5.5 oy, 3 ta toʻplam, spred 0.25, saytdagi dvigatel bilan): robotning hozirgi qoidasi (impuls ≤30 daqiqa) — 120 yopiq savdo, oʻrtacha **+0.12R**, jami +13.9R (t ≈ +1.0: isbotlangan emas); impuls eskirgandan keyingi birinchi kirish — 264 yopiq savdo, oʻrtacha **−0.14R**, jami −37.7R (t ≈ −2.0; SL 58%, TP1 38%) — 31–45 daqiqa −0.08R, 46–60 −0.25R, 61–90 −0.05R, 91+ −0.38R (guruhlar kichik, yakka-yakka ishonchli emas). Bir setapda 0.5R dan pastroq ikkinchi kirish («qayta kirish») 5.5 oyda atigi 2 marta uchradi (ikkalasi SL, −1.05R): dvigatel odatda bir necha daqiqada yangi impulsga oʻtadi, shuning uchun bunday signal deyarli chiqmaydi va xulosa uchun kam. **Natija:** 30 daqiqalik yangilik qoidasi tarix bilan mos, eskirgan rejalar signal qilinmadi. Cheklov: qoidalar shu maʼlumotda tanlangan (in-sample); bitta tarixiy tanlama kelajakni kafolatlamaydi. Bu moliyaviy maslahat emas.
- **Cheklov:** «Robot savdosi» qatori server rejimida koʻrinadi (mijoz rejimida yozuv kalitlari boshqa formatda); robot yozuvi yaratilgandan soʻng qator keyingi fon yangilanishida (≤2 daqiqa) chiqadi.
- **Testlar:** `node research/alerts_test.js` (13 tekshiruv: takroriy soʻrovda bitta xabar, yangi id bir marta, `dup`/`bad`/chegara, ≤3 ta), `node research/dup_test.js` (14), brauzer E2E (server rejimi, tezlashtirilgan virtual soat): bitta xabar va takrorlanmaydi, eskirgan/kech reja xira, robot qatori (kutilayotgan, ochiq, takroriy), JS xatolari yoʻq; `sw.js` `aitt-v49`, i18n 1769 yozuv: Skalp kartasining holat sarlavhalari va izohlari («Narx zonada», «KIRISH — tasdiq bor», «Tasdiq bor — limit qoʻying», «Kech qoldi», ularning tushuntirish matnlari, «M1 tasdiq», «M5 pastlik») English va Русский tilida oldin tarjima qilinmagan edi — qoʻshildi; «Kech: narx … {0}R» kaliti raqam bilan birga tokenlangani uchun hech qachon mos kelmasdi — tuzatildi.

## Aniq xarajat hisobi va makro omillar (v48)
Soʻrov: «hammasini aniq hisoblay olishi uchun kerak boʻlgan hamma narsani qoʻsh va kerakli narsalarni test qil». Avval saytda nima hisoblanishi tekshirildi: lot/risk kalkulyatori va dollar omili (faqat yoziladi) bor edi; **komissiya, swap, zararsizlik narxi, «kechasi uzun»ning shaxsiy hisobi va makro omillar tekshiruvi yoʻq edi** — hammasi qoʻshildi va sinaldi.
- **Broker xarajatlari** (Sozlamalar → Savdo va risk): spred (narxda; boʻsh boʻlsa instrumentning odatiy spredi), komissiya (lot boshiga, bir tomonga), swap long/short (MT5 belgisi: minus — toʻlov), ushlab turish (0–5 ta rollover), uch baravar swap kuni (chorshanba / juma / yoʻq). Skalping kartasidagi spred maydoni shu yerga koʻchirildi (saqlangan qiymat oʻzgarmaydi).
- **Hisob** (`LAB.costCalc`, `LAB.swapUnits` — `assets/lab.js`): xarajat = spred × hajm + 2 × komissiya × lot − swap × birlik × lot. Rollover NY 17:00 (yozgi/qishki vaqt hisobga olinadi), hafta oxirida rollover yoʻq, uch baravar kun — 3 birlik. Zararsizlik narxi = kirish ± (spred + (komissiya − swap) / lot qiymati); xarajatdan keyingi sof R:R va zararsizlik chegarasi (TP1 ga necha foiz yetishi kerak).
- **Qayerda koʻrinadi:** «Signal va lot» (AI tahlil sahifasi), Day trade va Skalp kartalarida — Xarajat (jami), Spred, Komissiya, Swap, SL da yoʻqotish, Zararsizlik narxi, TP1 sof foyda, Zararsizlik chegarasi; xarajat TP1 yalpi foydasining 25% idan oshsa ogohlantirish. **Lot hisobi (balans, risk, stop masofasi) va Telegram/server xabarlari oʻzgarmadi** — xarajat faqat qoʻshimcha qatorlar (skalpda spredning stopga qoʻshilishi avvalgidek).
- **«Kechasi uzun» sizning xarajatlaringiz bilan** (oltin kartasi, Sozlamadagi qiymatlar bilan jonli yangilanadi): 1 lot, bir kecha, oʻrtacha: yalpi − spred − komissiya ± swap = sof; zararsiz swap; bitta kechaning tebranishi (≈ ±$2 347, 1σ) va ustunlikni 2σ da tasdiqlash uchun kerak boʻlgan kechalar soni (masalan komissiya $3.5 va swap −$60 bilan ≈ 6 100 kecha, yaʼni ≈ 26 yil — 2–3 oylik demo hisob natijani isbotlay olmaydi). **Yangi natija:** rollover dan oʻtmaydigan variant (18:00 NY ochilishida kirib, 08:00 da chiqish) swap yechmaydi, lekin tarixda spreddan keyin +2.9 bp (t 1.5), ochilishdan 30 daqiqa keyin kirilsa +1.2 bp (t 0.66) — ustunlik yoʻqoladi (`research/gold/time_of_day.py`).
- **Makro omillar** (`research/macro/`, 19 yillik kunlik maʼlumot): dollar, real foiz, obligatsiya va fond bozori oltin harakatining kunlik ≈20%, haftalik ≈24%, oylik ≈31% ini *shu vaqtning oʻzida* tushuntiradi, lekin *keyingi* davrni oldindan koʻrmasdan bashorat qilmaydi (OOS R² −0.2% / −0.4% / −2.5%; yoʻnalish 51.1%; spreddan keyin −0.56 bp/kun). **Omillar ballga qoʻshilmadi.** Robot setaplarida: dollar trendiga mos kelish natijani oʻzgartirmaydi (−0.03R, t −0.7); real foiz trendiga mos kelish +0.10R (t 2.3, oy klaster t 1.7), lekin 2020–23 da yoʻq — isbotlanmagan. SMA200 trend filtri pasayishni −59% dan −38% gacha kamaytiradi, daromadni oshirmaydi (swapsiz hisob).
- Oltin kartasida gʻoyalar 13 → **18** (12 ishlamadi, 3 isbotlanmagan, 3 kichik ustunlik); «Makro omillar» boʻlimi va «Xarajatlaringiz bilan» bloki qoʻshildi (uch tilda).
- **Testlar:** `node research/cost_test.js` (49 tekshiruv: swap birliklari — qish/yoz, seshanba/chorshanba/juma/shanba; qoʻlda hisoblangan misol; SELL; swap tushumi; 4 000 tasodifiy xususiyat testi), `node research/gold_test.js` (44: karta, qoʻlda hisob, 3 000 tasodifiy xususiyat, har matn en/ru da), mutatsiya tekshiruvi (16 ta notoʻgʻri formulaning 16 tasi ushlandi), brauzer testi uz/en/ru, 360–1280 px, yorugʻ/qorongʻi.
- **Cheklovlar:** komissiya va swapni brokeringizdan oʻzingiz kiritasiz (MT5 → Market Watch → XAUUSD → Specification); «kechasi uzun» hisobi har kecha 1 ta rollover va haftada 5 kecha deb oladi; ETF proksilar (UUP, TIP, IEF, SPY) — DXY va VIX emas; kunlik trend testlarida swap yoʻq; maʼlumot fayllari (`research/macro/data/`) provayder maʼlumoti sifatida repoga qoʻyilmaydi.
- Bu moliyaviy maslahat emas. Oʻtmishdagi natija kelajakni kafolatlamaydi.

## Oltin harakati: «yashirin algoritm» bormi? (v47)
Savol: oltin grafigini kimdir yoki nimadir harakatlantiradi — shu «algoritm»ni topib, aniq ishlaydigan strategiya qurish mumkinmi? Dunyo manbalari (World Gold Council, CFTC, NY Fed, DOJ, akademik ishlar) oʻrganildi va 6.9 yillik oltin tarixida (M15, 2020-01 … 2026-12) 13 ta gʻoya spreddan keyin, oldindan belgilangan davrlarda (train 2020–23, val 2024, final 2025–26) sinaldi.

**Halol natija: yashirin, har safar ishlaydigan algoritm topilmadi — hech bir gʻoya isbotlanmadi.**
- **Narxni nima harakatlantiradi:** WGC modeliga koʻra makro omillar (iqtisodiy oʻsish, xavf, foiz va dollar, momentum) ≈70% ni tushuntiradi, ≈30% — tushuntirilmaydi; markaziy banklar va Osiyo talabi, AQSh soatlarida ETF/fyuchers sotuvi; fyuchers hajmining ≈80% i avtomatik; stop-buyurtmalar yaxlit narxlarda toʻplanadi; spoofing sudlangan va noqonuniy.
- **Bashorat qilinadigan yagona narsa — harakat soati:** 08:00–11:00 NY da 15 daqiqalik harakat 16:00 dagidan ≈2.5 barobar katta; FOMC ning birinchi 15 daqiqasida ≈5.6 barobar. Yoʻnalish esa oldindan aytib boʻlmaydi.
- **Kichik ustunlik (isbotlanmagan): «kechasi uzun»** — NY yopilishidan 08:00 gacha oltin oʻrtacha +5.8 bp (≈$1.76/unsiya) oʻsgan; spred ($0.4) dan keyin **+4.0 bp** (t=2.1), 7 yilning 5 tasida plyus, davrlar boʻyicha +0.8 / +6.6 / +8.6; yillik 5% swap bilan +2.1 bp (t=1.1); **soʻnggi 63 kechada −4.4 bp**. Osiyo seansi — shu effektning ustma-ust koʻrinishi.
- **Ishlamadi:** Fibonachchi/SNR/yaxlit narx (v45), robotning Day setaplari (+0.003R, BUY +0.05R / SELL −0.06R — bu trend, signal emas), 92 ta 15 daqiqalik slot (barqaror, lekin ≈$0.2–0.4 — spreddan oshmaydi), Judas/stop-hunt FADE (har savdoga −0.19…−0.42R, 0/7 yil), diapazon breakout, 36 sozlamali momentum (t>2 — 0 ta), seansdan seansga davom, FOMC yoʻnalishi, yopiq bozor sakrashi (yoʻqolgan).
- **Isbotlanmagan:** hafta oxiri gap yopilishi (87 hodisa, +7.6 bp, t=1.4); kunlik Donchian 100/50 (yiliga +11%, maks. pasayish −21%, lekin **6.9 yilda 4 ta savdo**).
- **Nima qoʻshildi:** Strategiyalar sahifasida «Oltin harakati: yashirin algoritm bormi?» kartasi (`assets/goldrep.js`, maʼlumot — `assets/goldrep-data.js`; uch tilda). **Robot, ball va signal qoidalari oʻzgarmadi** — yangi signal yaratilmadi: topilgan effekt spred/swapdan keyin yetarli emas.
- **Tadqiqot kodi:** `research/gold/` (`time_of_day.py`, `rules.py`, `robot.py`, `make_card.py`; natijalar `out/*.json`; tafsilot — `research/gold/README.md`). Test: `node research/gold_test.js` (v48 da 44 tekshiruv: maʼlumot butunligi, karta, qoʻlda hisob, har bir matn en/ru da).
- Bu moliyaviy maslahat emas. Oʻtmishdagi natija kelajakni kafolatlamaydi.

## «Signal kam va ishonchsiz — nega?» va Fibonachchi / SNR reaksiya tadqiqoti (v45)
Savol: signal juda kam va ishonchsiz; narx Fibonachchi (0→1 oyoqda 0.618 dan qaytish, 1.272 / 1.618 / 2.618 uzaytmalarda reaksiya), SNR zonalari va yaxlit narxda reaksiya bersa va shu «sabablar» tasdiq boʻlsa, aniqlik oshadimi? Sayt ^ tugmasi ichida nechta sabab va qaysilari ekanini koʻrsatsin.

**Nima oʻlchandi** (oltin, 2020-01 … 2026-12, M15/H1/H4 — 162 838 sham, kelajakka qaramasdan: daraja tuzilgan paytdan keyin «maʼlum» boʻladi):
- **608 344 ta «birinchi tegish»**: Fib qaytish (0.236 … 0.786) va uzaytma (1 / 1.272 / 1.618 / 2 / 2.618) — H1 va H4 oyoqlarida; swing S/R; yaxlit narx (10 / 50 / 100); kechagi, oʻtgan hafta, Osiyo va London High/Low. «Qaytdi» = narx darajadan 1 ATR qaytdi va 1 ATR oʻtib ketmadi. Nazorat — tasodifiy darajalar.
- **Natija: hech bir daraja tasodifiy chiziqdan yaxshi emas.** Tasodifiy chiziq H1: 47.8% [46.7–48.9]. Fib 0.618 H1: 50.4% [48.3–52.5] (n=1789; boshqa nisbatlar 48–50% — 0.618 alohida emas). Uzaytmalar tasodifdan koʻproq **oʻtib ketadi**: 1.272 — 45.0%, 1.618 — 43.5%, 2.618 — 43.4%; yaxlit narx 50 — 44.5%, 100 — 42.6%; kechagi High 42.9%, oʻtgan hafta High 41.1% (oltin 2020 dan beri oʻsgan, shuning uchun choʻqqilar koʻproq buzilgan). Reaksiya hajmi: oʻrtacha ≈1.8 ATR (≈$14), median ≈1 ATR (≈$8) — tasodifiy chiziq bilan bir xil. Bir joyda bir nechta daraja toʻplansa (konfluens) ham qaytish ortmadi.
- **Har tegishda savdo qilish** (8 xil SL/TP juftligi, spred 0.4) hamma turda manfiy (−0.06 … −0.37R). 3616 (guruh × juftlik) kombinatsiyadan <2024 da yaxshi koʻringan 30 tasining **6 tasi** keyingi ikki davrda ham plyusda — tasodifiy tanlovda ham ≈7 kutilardi; oltovi ham nostandart mayda nisbatlar (0.32, 0.34, 0.4, 0.42 — bir-biriga oʻxshash), standart Fibonachchi emas.
- **Toʻgʻridan-toʻgʻri sinov: 1 731 ta mustaqil, kirilgan Day setap** (takrorsiz, 6.9 yil). Kirishda yaqin daraja bor-yoʻqligi natijani oldindan aytmaydi: Fib 0.618 yaqinida TP1 24.4% / **−0.04R** (yoʻqida 26.7% / +0.08R); yaxlit narx yaqinida +0.13R va yoʻqida 0.00R (z 1.5 — ishonchli emas, ≈17 sinovdan bittasi); PDH/PDL/Osiyo/London yaqinida −0.12R. Kirishdagi daraja soni (1519/1731 da ≥5 ta) ma'lumot bermaydi. TP1 yoʻlida ≥3 daraja boʻlsa TP1 ulushi 37–40% dan 23–24% ga tushadi, lekin oʻrtacha R oʻzgarmaydi — bu masofa effekti, sifat emas.
- **Bal natijani oldindan aytmaydi:** 90+ ball — TP1 21.8%, +0.03R; 75–89 — 22.3%, +0.02R; 60–74 — 34.7% (limit kirish), +0.08R; 60 dan past — 32.3%, −0.04R (standart xato ±0.03–0.08R).

**Nega signal kam?** Takrorlar olib tashlangach (v44) 6.9 yilda 6 661 yozuv emas, **3 936 ta setap ≈ haftasiga 11, shundan ≈5 tasida narx kirish darajasiga keladi.** Bal ≥90 — haftasiga ≈0.9 (oyiga ≈4); ≥75 — ≈3.4; ≥60 — ≈7.7. Telegram standartda faqat bal ≥90 Day signalni yuboradi, shuning uchun «kam» koʻrinadi. (Oldin yozilgan «≥90 ≈ haftasiga 2» takrorlar bilan edi — tuzatildi.) Sayt: Signallar sahifasidagi **«Nega signal kam? Signal soni»** kartasi shu jadvalni koʻrsatadi va `Kam · 90+` / `Oʻrta · 75+` / `Koʻp · 60+` tugmalari faqat ogohlantirish chegarasini oʻzgartiradi (sifatni emas).

**Nima qoʻshildi (v45) — faqat maʼlumot, ball va kirish qoidalari oʻzgarmagan:**
- `assets/levels.js` — daraja xaritasi (`LV.build`): Fib qaytish/uzaytma (H1/H4 oyoqlari, `legsOf`), swing S/R, yaxlit narx, kechagi/hafta/sessiya High-Low; tegilgan/tegilmagan holati; 0.5 ATR dan kichik zonalar; `LV.reasons` — kirish atrofidagi va TP1 yoʻlidagi darajalar; `LV.stat` — har daraja turining tarixiy qaytish foizi va tasodifiy chiziq bilan solishtirma (koʻp sinash ehtiyotkorligi: ≥5 pp farqsiz «koʻproq qaytgan» deyilmaydi).
- **Server:** har yangi signalga `feat.ck` (shartlar) va `feat.why` (izohlar + darajalar surati) yoziladi; `why` RPC sabablarni ^ ochilganda yuklaydi (roʻyxat yengil qoladi). **Eski Day signallar (v46):** `feat.why` yoʻq signal ^ bilan birinchi ochilganda server signal yozilgan paytdagi **yopilgan** shamlardan (OANDA/Bitstamp tarix yoʻli — umumiy sham keshiga tegmaydi, Twelve Data limiti sarflanmaydi) daraja xaritasini qayta hisoblab `feat.why` ga (`bf:1`) bir marta saqlaydi; shart izohlari faqat qayta hisoblangan shartlar saqlangan `feat.ck` bilan toʻliq mos kelsagina qoʻshiladi, aks holat — faqat darajalar. Saytda bunday signalda «oldingi versiyada yozilgan … qayta hisoblangan» izohi chiqadi. Skalp (M1) signallari, tarixi yetmaydigan juda eski signallar va OANDA/Bitstamp bermaydigan juftliklar tiklanmaydi («daraja maʼlumoti saqlanmagan»).
- **Sayt, signal ^ tugmasi:** «Sabablar: N ta» va «Jami A shartdan N tasi bajarilgan · ball beradigan a/b»; har shart izohi bilan; **Kirish atrofidagi darajalar (±0.5 ATR)** va **TP1 yoʻlidagi darajalar** (Fib/Swing/yaxlit narx/kecha-hafta, har biri tarixiy qaytish foizi bilan); ball tushuntirishi.
- **Sayt, Asosiy sahifa:** «Reaksiya xaritasi» — narx ustidagi/ostidagi tegilmagan darajalar zonalari, har biri nechta sabab va qaysi oila ekanini koʻrsatadi. **Signallar sahifasi:** «Fibonachchi va SNR haqiqatan ishlaydimi?» kartasi (yuqoridagi jadval).
- **Qabul qilinmadi:** Fib/SNR/yaxlit narxga asoslangan yangi kirish detektori, bal ogʻirligi, «daraja yonida kirish» filtri — tarixiy sinovda ustunlik yoʻq (yuqoriga qarang). Daraja — kuzatish joyi va stop/maqsad uchun maʼlumot.
- **Halol xulosa:** aniqlikni oshiradigan Fib/SNR formulasi topilmadi; v45 buni **isbotlab koʻrsatadi** va signal sabablarini ochiq tushuntiradi. Koʻproq signal = koʻproq savdo, sifat bir xil: risk kichik boʻlsin, natijani 100+ yopilgan savdodan keyin baholang.
- Test: `node research/levels_test.js [maʼlumot papkasi]` (42 tekshiruv). Tadqiqot skriptlari: `research/levels/` (`events.js` → `stat.js` → jadval, `oos.js`, `setups.js` + `setups_ana.js`, `freq.js`).

## «79 ta signalning koʻpchiligi SL boʻldi — nega?» tahlili va tuzatishlar (v44)
Savol: jonli jurnaldagi 79–80 ta signalning koʻpi «yutqazdi». Har bir yozuv **haqiqiy M1 shamlar** (Twelve Data, 18–21 dekabr) bilan qayta tekshirildi.
- **Hisob xatosi yoʻq.** Barcha SL tegishlari shamlarda haqiqatan boʻlgan (yozuv 12 soniya – 16 daqiqa kechikib yopilgan); «kirilmadi» deb belgilanganlari ham shamlarga mos. Natija: 46 ta signal limit zonasiga narx qaytmay tugagan (zarar ham, foyda ham yoʻq — avval «Bekor» deb koʻrsatilib, yutqazgandek taassurot berardi), 34 tasi savdoga aylangan, 21 ta yopilgan natijadan **5 ta TP1, 16 ta SL** (−9.45R, oʻrtacha −0.45R).
- **TP1 ga yetish 23.8% — 6.9 yillik tarixiy sinovdagi bilan aynan bir xil** (oltin bozor kirishi: 23.8%). Yaʼni signallar «buzilmagan»: strategiyaning oʻzi 2R maqsadga ≈4 dan 1 marta yetadi va tarixda ustunligi isbotlanmagan (v43). Hech bir sozlash hamma signalni yutuq qila olmaydi.
- **Takrorlar yutqazishni bir necha baravar koʻpaytirib koʻrsatgan.** 80 ta signalning **25 tasi** shu instrument va yoʻnalishda oldingi signal hali ochiq (yoki kutilayotgan) paytda yozilgan (bir xil bozor harakatining nusxasi); ularning 10 tasi natijaga yetgan (−6.09R). Mustaqil hisob: **11 ta natija — 3 yutuq, 8 SL, −3.36R (oʻrtacha −0.31R)** — 21 ta emas.
- **Mantiqsiz yozuv:** #15 EURUSD skalp (kirish 1.07, SL 1.27, TP1 0.77) buzuq maʼlumotdan chiqqan.
- **Skalp:** 20 ta skalpning 14 tasi brauzerdan kelgan edi (server skalpi v42 gacha faqat kill zone da ishlagan); ulardan atigi 1 tasi savdoga aylangan, qolganlarida narx zonaga qaytmagan. Serverning 6 ta skalpidan 2 tasi kirgan va ikkalasi SL — 3 savdo hech narsani isbotlamaydi.
- **Tuzatildi (v44):**
  - `LAB.dupMark` / `LAB.badRec` / `LAB.counted`: takror signal **saqlanadi va kuzatiladi**, lekin statistika, aniqlik (`accMk`), kunlik hisobot va strategiya jadvaliga kirmaydi; mantiqsiz darajali signal (SL 0 yoki juda uzoq, TP1 masofasi 0.15R dan kichik / 8R dan katta) endi yozilmaydi (`rad: mantiqsiz darajalar` logi).
  - **Telegram:** shu chatga shu instrument/manba/yoʻnalishda allaqachon yuborilgan va hali yopilmagan signal boʻlsa, yangisi yuborilmaydi (bir yoʻnalishda xavf yigʻilmasin). «Kirmadim» yoki «Oʻtkazib yubordim» belgisi toʻsiqni oladi; yuborilmagan (chegaradan past) signal yangisini toʻsmaydi.
  - **Brauzer** server kuzatadigan juftlik uchun skalpni yozmaydi (shakllanayotgan sham bilan hisoblash backtestda sinalmagan; server yopilgan shamlarda, hamma sessiyada kuzatadi).
  - **Sayt:** «Bekor» → «Kirilmadi» (narx kelmadi — zarar emas); «Nega koʻpchiligi muvaffaqiyatsiz?» kartasi (jonli hisoblangan sabablar, tarixiy kutilma bilan solishtirish, takrorsiz natija); takrorlar «Takror» belgisi bilan, «Koʻrsatish/Yashirish» tugmasi orqali; instrument filtri standart XAUUSD va eslab qolinadi.
- **Sinalib, qabul qilinmadi:** «hafta oxiridan oldin savdoni yopish» qoidasi. 6.9 yilda hafta oxirini ushlab yotgan 238 savdo: ushlab turilgani oʻrtacha +0.424R, hafta oxirida yopilgani +0.362R (farq −0.062R, t −1.19) — foyda bermaydi, qoʻshilmadi. Tarixiy yurishda takror signalning oʻrtacha natijasi mustaqildan farq qilmaydi (−0.012R va +0.019R) — takrorlar foydani emas, faqat tasavvurni buzadi. Seshanba kirishlari −0.087R (t −2.08) chiqdi, lekin bu koʻp tekshiruvdan tasodifan kutiladigan natija — qoida qilinmadi.
- **Halol xulosa:** v44 signallarni yutuqli qilmaydi — u hisobni **toʻgʻri va tushunarli** qiladi (takror va «kirilmadi» yutqazish emas). Strategiyaning haqiqiy sifatini koʻrish uchun **kamida 100–150 ta mustaqil yopilgan savdo** kerak (hozir 11). Telegram daraja C/D (oltin day trade, kripto, forex) ni `/hammasi on` bermaguncha yubormaydi.
- Test: `node research/dup_test.js [jurnal.psv]`.

## Oltin: 6.9 yillik halol tekshiruv va tuzatishlar (v43)
Savol: oltinda kun ichida (day trade) va skalpda hamma narsani sinab, eng aniq signallarni qoldirish mumkinmi? Shu uchun robot va strategiyalar laboratoriyasi **2020-yanvar — 2026-dekabr** (6.9 yil, ≈163 ming M15 sham) tarixida qayta yurgizildi. Robot qoidalari 2026-may — dekabr maʼlumotida tanlangan edi, shuning uchun undan oldingi davr qoidalar uchun **begona**, yaʼni halol sinov.
- **Maʼlumot:** Twelve Data M15 (2020-01-24 dan), H1/H4 shu M15 dan yigʻilgan. TD vaqti Sidney vaqtida keladi — UTC ga oʻtkazildi (yozgi/qishki vaqt bilan; eski UTC fayllar bilan farq 0). Hafta oxiri va kunlik tanaffus `LAB.clean` bilan olib tashlanadi. Skalp uchun M1: 8 ta alohida ≈2 haftalik oyna (2023-mart … 2026-iyun).
- **Day trade robot** (hozirgi qoidalar, robotning oʻz kodi, spred 0.25): 6.9 yilda 3 569 savdo, oʻrtacha **+0.003R**. Begona davrda (3 254 savdo) **−0.008R** (95% oraliq −0.06 … +0.04), TP1 ga 25% yetgan, profit factor 0.98. Qoidalar tanlangan davrda (2026-may — dekabr, 315 savdo) +0.12R. Yillar: 2020 +0.04, 2021 −0.11, 2022 −0.11, 2023 0.00, 2024 −0.02, 2025 +0.15, 2026 +0.07. Xulosa: 2026 dagi foyda tasodif va oltin trendiga bogʻliq, ustunlik **isbotlanmadi**.
- **Yoʻnalish tanlash:** robotning buy/sell yoʻnalishi teskarisiga almashtirilsa ham TP1 (1R) ga yetish 36.7% ga qarshi 36.4% (3 494 savdo) — yoʻnalishni oldindan topish qobiliyati yoʻq. Begona davrda sotuvlar −0.10R (t −3.0), xaridlar +0.06R (oltin oʻsgan yillar).
- **Filtrlar:** 48 ta xususiyat (H4/kunlik trend, tebranish, sessiya, hafta kuni, zona kengligi …) va ularning 1 176 ta yakka/juft birikmasi 2020–2023 da ishonchli ustunlik bermadi (n ≥ 120, +0.08R va t ≥ 1.8 ga yetgan birikma 0 ta; natijalar aralashtirilganda tasodifan ≈17 ta chiqadi). Eng yaxshisi: tebranish eng yuqori 10% da +0.10R (308 savdo, t 1.5, 7 yildan 6 tasi musbat) — nomzod, isbotlanmagan.
- **Strategiyalar laboratoriyasi** (155 detektor × 5 ta TP masofasi = 775 variant, M15, spred bilan): barqaror foydali variant yoʻq. H1 (725 variant) va H4 (600 variant) da t > 2 chiqqanlar kam va koʻp variantdan tasodifan kutiladigan miqdorda. Eng yaxshisi H4 Ichimoku, TP 3R: 224 savdo, +0.22R, t 2.2, 7 yilning hammasida musbat — **kuzatuv nomzodi** (jonli sinov kerak, isbotlanmagan).
- **Aniqlik va foyda bir-biriga qarama-qarshi:** TP yaqinlashsa TP1 ga yetish foizi oshadi, lekin zararsizlik chegarasi undan tezroq oshadi (TP → yetadi / zararsizlik): 0.25R → 75% / 80%, 0.5R → 58% / 67%, 1R → 37% / 50%, 2R → 17% / 33%, 3R → 8% / 25%. Oʻrtacha natija hammasida −0.00 … −0.05R. «90–95% aniqlik» faqat shunday foydasiz TP bilan mumkin.
- **Laboratoriyada xato topildi va tuzatildi:** 6 ta ICT detektori (BPR, IFVG, Breaker, BPR+FVG, Rejection Block, ICT 2022) limit kirishda avval kirish shamining **yopilishiga** qarab zonadan chiqib ketdimi deb, keyin zonaga tegdimi deb tekshirgan — bu kelajakni bilish edi: ular tarixda «isbotlangan» (t ≈ 4) koʻrinib, ballga ±10 bonus qoʻshgan. Tuzatilgach ular −0.17 … −0.30R beradi. `vol_tpo` ning bin kengligi butun qator medianasidan olinardi (kelajak shamlarga bogʻliq) — endi faqat kundan oldingi shamlardan. Doimiy tekshiruv: `node research/audit_lookahead.js` (A — kelajak shamlarni buzish, B — limit signal shamining yopilishini surish; hamma detektor «toza» boʻlishi shart).
- **Aniqlik jadvali (`PRIOR`) yangilandi:** oltin day trade — 2026 ning 304 savdosi oʻrniga 6.9 yil: bozor kirishi 2 899 savdo, TP1 23.8% (tasodif 25.1%), +0.008R → daraja **C**; limit 670 savdo, 34.3% (33.1%), −0.020R → **C**. Skalp — 2026 ning 128 savdosi (qoidalar shu yerda tanlangan) oʻrniga 8 ta begona M1 oyna (75 savdo; limit buy uchun narx kirishdan spred qadar pastga tushishi, yaʼni ask tegishi sharti bilan): TP1 56.0% (tasodif 47.7%), +0.138R (t 1.07), 8 oynadan 5 tasi musbat, oyna boʻyicha 95% oraliq −0.15 … +0.38 → daraja **B**, isbotlanmagan. Bozor kirishi −0.01R (38 savdo), limit +0.29R (37); sotuv +0.40R (35), xarid −0.09R (40) — namunalar kichik, bunga qarab qoida oʻzgartirilmadi.
- **Telegramga taʼsiri:** oltin day trade endi daraja C (ustunlik isbotlanmagan), shuning uchun Telegramga faqat «hammasi» yoqilganda keladi (`/hammasi on` yoki sozlamalarda); saytda hamma setap koʻrinadi. Skalp (daraja B) odatdagidek keladi. Jonli savdolar yigʻilib, daraja B ga koʻtarilsa, avtomatik yuboriladi.
- **Halol xulosa:** robot — qaror yordamchisi (zona, stop, risk, jurnal), «kafolatli signal» emas. Day trade da isbotlangan ustunlik yoʻq; skalpda kichik, hali ishonchsiz ustunlik bor. Aniqlik darajasi endi 6.9 yillik raqamga tayanadi va jonli savdolar yigʻilgani sari oʻzi yangilanadi (`accMk`).
- Kod: `research/walk_gold.js` (kun ichi tarixiy yurish), `research/walk_scalp.js` (skalp), `research/mkprior.js` (`PRIOR` raqamlari: shu uch skript bilan aynan bir xil chiqadi), `research/audit_lookahead.js`.

## Robot hamma sessiyada ishlaydi (v42)
Talab: «hamma sessiyada, bozor ochilishidan yopilgunigacha ishlasin». Jonli bazada tekshirildi (18–19 dekabr): serverning **5 ta** skalp signalining hammasi kill zone ichida (juma 02:00–03:37 NY) yaratilgan; qolgan 13 tasi saytdan (brauzer ochiq paytda) kelgan. Sabab: v34 da «server skalpida kill zone talabi olib tashlandi» deyilgan edi, lekin `lib/brain.js` aylanishining tashqi sharti `scalp && se.kz` qolib ketgan edi — skalp faqat kill zone + Silver Bullet oynalarida (sutkaning ≈8 soati) ishlardi. BTC/ETH uchun esa dam olish kunlari ham oʻchiq edi (kill zone forex soati boʻyicha hisoblanardi). Kunlik (Day trade) tahlil avvaldan bozor ochiq paytda ishlagan.
- **Skalp endi har daqiqada, bozor ochiq HAR QANDAY vaqtda:** Osiyo, London, New York va oraliq soatlar; BTC/ETH — 24/7. Skalp v2 ning tarixiy sinovi sessiya cheklovisiz oʻtkazilgan va kill zone natijani yaxshilamagan — endi server ham shunday ishlaydi. Faqat Twelve Data limitiga bogʻliq (OANDA/MT5/Bitstamp yoʻq) birinchi juftlik eski tartibda, kill zone atrofida qoladi — limit tugamasin.
- **Eskirgan maʼlumotda yangi setap yoʻq:** oxirgi yopilgan M1 sham 5 daqiqadan (kunlik tahlilda M15 sham 40 daqiqadan) eski boʻlsa, yangi signal yozilmaydi — hafta ochilishi, kunlik tanaffus (17:00–18:00 NY) va uzilishda eski narxdan kirish chiqmasin. Ochiq signallar baribir kuzatiladi. **Spred kengayganda ham** (joriy bid/ask odatiy spredning 3 baravaridan oshsa — hafta ochilishi, kunlik tanaffus, yangilik) yangi skalp yozilmaydi; narx olinmasa toʻsmaydi. Jonli OANDA demo spredi hozir odatiydan 2–10 barobar tor (oltin 0.13–0.32, odatiy 0.25), shuning uchun oddiy paytda bu qoida ishlamaydi.
- **Qoidalar va ball oʻzgarmadi.** Juma NY 15:00 dan keyin yangi skalp ochilmaydi (hafta yopilishidan oldin) — oʻz oʻrnida. Yangilik filtri ham. Har signal qaysi sessiyada (Osiyo/London/New York/boshqa vaqt) tugʻilgani yozib boriladi: «Sessiya boʻyicha» jadvali qaysi soatlar yaxshi yoki yomonligini koʻrsatadi — kamida 30–50 ta yopilgan savdodan keyin ishonchli.
- **Sarlavhada:** «Robot hamma sessiyada kuzatadi» (hafta oxirida «Forex va oltin yopiq · BTC/ETH 24/7 kuzatiladi», juma kechqurun «yangi skalp ochilmaydi»). «Signal tahlili» satrida «skalp tekshiruvi 17:08» — serverning oxirgi aylanishi (`/api/rpc signals → eng.sc`).
- **Eskirgan xato belgisi:** «⚠️ OANDA: HTTP 520» kabi vaqtinchalik xatolar 30 daqiqadan keyin koʻrinmaydi. Xato har juftlik va har aylanish (kunlik / skalp) boʻyicha alohida eslab qolinadi: oʻsha juftlik keyingi safar muvaffaqiyatli oʻtsa oʻchadi, boshqa juftlikning muvaffaqiyati uni yashirmaydi. Token xatosi (401) tuzatilmaguncha turadi.
- Testlar: yangi `t_allses` (86 tekshiruv: 10 ta ochiq va 4 ta yopiq vaqt, Twelve Data limiti, xatolar, ularning juftlik boʻyicha tiklanishi va eskirishi, 299/301 va 2390/2410 soniya chegaralari, spred 2.9×/3.1×); `sw.js` `aitt-v42`.

## Sanoq izohi tuzatildi va yopiq bozorda «ochilishiga» vaqti (v41)
Savol: «TradingView ongidagi sham yopilishigacha vaqt koʻrinmayapti — u hamma forex uchun edi, faqat oltinga qolmaganmi?» Tekshiruv:
- **Sanoq faqat oltin uchun emas.** Mantiq instrumentga bogʻliq emas (`CD.left`, `CD.fxClosed`). Jonli maʼlumotda (yakshanba 02:15 UTC): BTC va ETH 04:57 koʻrsatdi (oxirgi sham 02:00 UTC), EUR/USD, GBP/JPY, XAG/USD, XAU/USD ning oxirgi shami juma 21:45 UTC — hafta oxiri yopiq, sanoq **ataylab** yashirin (yangi sham yoʻq). Bozor yakshanba 17:00 NY (qishda 22:00 UTC = Toshkent dushanba 03:00) da ochiladi.
- **Notoʻgʻri izoh tuzatildi.** v39 «vidjet sanoqni umuman koʻrsatmaydi» degan edi. Aslida vidjetning oʻz menyusida bor (⚙ → Labels → Countdown to bar close), faqat har yuklanganda oʻchib qoladi va koʻrsatuvchi parametrni oldindan berib boʻlmaydi. Saytdagi izoh (`.cdn`, Grafik va Skalping) endi shuni aytadi; sanoq qatori grafik **tagida** qoladi (iframe ichidagi narx oʻqiga oʻrnatib boʻlmaydi).
- **Yopiq bozorda «ochilishiga» vaqti:** «Bozor yopiq — dam olish kunlari» oʻrniga endi «Bozor yopiq — ochilishiga 34:12:05» (har soniyada). `CD.fxOpenAt(now)`: shanba → yakshanba 17:00 NY, juma ≥17:00 → yakshanba 17:00 NY, yakshanba <17:00 → shu kuni 17:00 NY; ochiq boʻlsa `null`. Yozgi/qishki vaqt hafta oxirida ham toʻgʻri (mart: 47 soat, noyabr: 49 soat).
- Testlar: `t_cd` 87 → 107; i18n 1492 yozuv; `sw.js` `aitt-v41`.

## Qisqa TP bilan «70%+ aniqlik»: tarixiy sinov va isbotlanmagan signallar (v40)
Savol: TP ni yaqin (20–50 pips) qoʻysak, aniqlik 70% dan oshadimi va foyda keladimi? Buni real shamlarda, spreddan keyin sinadik. **Qisqa javob: 70% dan yuqori urish mumkin, lekin foyda emas — yaqin TP eng yomon natija beradi.**

**1) TP masofasi ↔ urish ↔ natija** (110–118 ta mashhur strategiyaning oʻrtachasi — SMC/ICT, indikator, breakout; M15; har strategiya har TP masofasida alohida sinaldi; `research/tpstudy.json`). XAUUSD, 18-may — 18-dek 2026, 117 strategiya:

| TP (stopga nisbatan) | TP ga yetgan | Zararsiz uchun kerak | Oʻrtacha natija |
| --- | --- | --- | --- |
| 0.3R (≈20 pips) | 72.0% | 79.8% | −0.10R |
| 0.5R | 63.4% | 68.9% | −0.08R |
| 1R | 48.1% | 50.8% | −0.05R |
| 2R | 30.3% | 31.7% | −0.04R |
| 3R | 20.7% | 21.2% | −0.02R |

TP yaqinlashgan sari urish foizi oshadi, lekin **zararsizlik chegarasi tezroq oshadi**: har gʻalaba kichrayadi (+0.26R), har zarar deyarli oʻsha (−1.03R), spred esa kichik daromadning katta qismini yeydi. Realdagi urish foizi har masofada tasodifiy yurishdagidan 2–5 punkt past chiqdi. BTCUSD (−0.31R … −0.23R), ETHUSD (−0.23R … −0.14R) va EURUSD (−0.33R … −0.26R) da (0.3R … 3R) natija yanada yomon, chunki spred stopga nisbatan katta. Sayt: Signallar sahifasi → «Nega aniqlik 70% emas? TP masofasi va natija» (instrument tanlanadi).

**2) Strategiyalar laboratoriyasi.** TP = 0.3R, 0.5R, 0.75R, 1R, 1.5R, 2R da 138–147 ta strategiya, 4 instrument (XAUUSD, BTCUSD, ETHUSD, EURUSD), Benjamini–Hochberg tuzatishi (q = 10%): **birorta strategiya ham statistik sinovdan oʻtmadi** (na bitta instrumentda, na jamlanganda), va hamma instrumentda birdan musbat strategiya ham yoʻq. Yaxshi koʻringanlari (ayiq bayroq, Donchian breakout, NY ochilishi) sotuv tomoniga bogʻliq: sinov davrida hamma instrument tushgan (oltin −19%, BTC −38%, ETH −25%, EURUSD −6%).

**3) Robotning oʻz dvigateli** (`LAB.walkIntra`, M15, shamma-sham yurish, spreddan keyin):

| Instrument | Davr | Savdo | Oʻrtacha | Jami | Eng katta pasayish |
| --- | --- | --- | --- | --- | --- |
| XAUUSD | 18-may — 18-dek | 304 | +0.12R | +36.9R | −16.5R |
| BTCUSD | 26-may — 20-dek | 436 | −0.02R | −9.3R | −57.5R |
| ETHUSD | 26-may — 20-dek | 393 | −0.08R | −33.2R | −71.9R |
| EURUSD | 15-iyul — 19-dek | 242 | −0.10R | −23.2R | −34.4R |

Kirish turi boʻyicha: **bozor narxida** (bal ≥75) — oltin +0.165R (TP1 ga 28.7%, tasodifiy 25.1%, p = 0.027), kripto +0.011R, EURUSD −0.073R; **zonaga limit** (bal <75) — oltin −0.055R, kripto −0.264R (t = −3.0), EURUSD −0.184R. Ball ham silliq ishlamaydi: 90+ guruhi 75–89 dan yaxshi emas (oltin +0.02R vs +0.22R, BTC −0.09R vs +0.09R). Xulosa: robotning kichik ustunligi faqat **oltin + bozor narxida kirish** da koʻrindi va u hali isbotlanmagan; BTC/ETH/EURUSD da ustunlik yoʻq, limit kirishlar hamma joyda zarar.

**Nima oʻzgardi (v40):**
- **Aniqlik guruhlari** (`assets/lab.js → PRIOR`, `accMk`): endi instrument sinfi (oltin / BTC+ETH / EURUSD / boshqa) va kirish turi (bozor / limit) boʻyicha 8 guruh; tarixiy sinovi yoʻq instrument (masalan GBPUSD) faqat tasodifiy bazani koʻrsatadi (daraja C, oraliq yoʻq) va jonli savdolari yigʻilgani sari oʻz guruhini yaratadi.
- **Zararsizlik chegarasi:** `be = L / (W + L)` (W, L — oʻrtacha gʻalaba va zarar, R da). Kartada «zararsiz boʻlish uchun ≈23%» koʻrinadi; «Nega aynan shu foiz?» da tarixdagi urish bilan solishtiriladi. Qisqa hukm: «Tarixda kichik foyda bor, lekin hali isbotlanmagan» / «ustunlik isbotlanmagan» / «oʻtkazib yuborish tavsiya etiladi».
- **A darajasi qattiqlashdi:** 150+ savdo va p < 0.005 (oldin 100+ va p < 0.05). Hozir hech bir guruh A emas.
- **Telegram (server va Apps Script bot):** standartda faqat daraja A/B signallar yuboriladi. C (noaniq) va D (zaif) saytda saqlanadi; birinchi marta bir martalik izoh keladi. Hammasini olish: saytda Sozlama → «Ogohlantirishlar» → «Telegramga ustunligi isbotlanmagan signallarni ham yuborish» yoki Telegramda `/hammasi on` (`/all on`). Hozirgi standartda faqat oltin (bozor narxida) signallari yetib keladi.
- **Jami natija balansning % ida:** Signallar sahifasida «−3.23R» yonida «≈ −3.2% balans · har savdoda 1% risk bilan».
- **Aniqlik jadvali** (Jurnal → Backtest) hamma guruhni, zararsizlik chegarasi va oʻrtacha natija bilan koʻrsatadi.

**Halol cheklovlar:** (1) bitta bozor rejimi — sinov davrida hamma instrument tushgan; koʻtarilish davrida natija boshqacha boʻlishi mumkin. (2) davr qisqa: 5–7 oy (EURUSD uchun 5 oy). (3) Oltin qoidalari shu maʼlumotda tanlangan (in-sample), +0.165R tashqi namunada tasdiqlanmagan. (4) Spred `INS`/`COST` dagi odatiy qiymatlar; haqiqiy broker spredi, sirpanish, komissiya farq qiladi. (5) M15 shamida SL va TP bir shamda tegsa, SL birinchi hisoblanadi (konservativ). (6) Robotning sayt ishga tushgandan beri jonli savdolari tarixiy sinov davri bilan qisman ustma-ust tushadi — ular `accMk` ga qoʻshiladi (bir necha oʻnlab savdo, taʼsiri kichik). Moliyaviy maslahat emas, kafolat emas; avval demo hisobda kuzating.

**Qayta hisoblash** (`research/`): shamlar repoga kiritilmagan (Twelve Data); `research/data/` ga `[vaqt, open, high, low, close]` massivi koʻrinishida qoʻying (`m15H/m15L/h1L/h4L.json` — oltin, `td_BTC/td_ETH/td_EUR.json`) yoki `DATA=papka` bering. `node research/tp_study.js` (TP jadvali), `node research/lab_scan.js` (BH tekshiruvi), `node research/walk.js XAUUSD` (robot yurishi), `node research/groups.js` (`PRIOR` guruhlari → `groups.json`), `node research/summary.js BTCUSD`.

## Sham yopilishigacha sanoq, Bid/Ask va soat (v39)
TradingView hisobingizdagi grafikda narx tagida «sham yopilishigacha» vaqt har soniyada yuradi. Bizda ham:
- **«Robot tahlili» grafiklarida (Grafik va Skalping)** oxirgi narx yorligʻi tagida `MM:SS` (soatlarda `H:MM:SS`) sanoq, **har soniyada** va **tanlangan taymfreymga qarab** (M1 … D1; Skalpingda M1/M5). Sanoq faqat qurilma soatidan hisoblanadi (serverga soʻrov yoʻq): `yopilish = oxirgi sham vaqti + (necha sham oʻtgani + 1) × taymfreym`. Rangi sham yoʻnalishiga qarab (yashil/qizil), matn rangi kontrastga qarab. Bozor yopiq boʻlsa yoki maʼlumot eskirgan boʻlsa (oxirgi sham yoshi taymfreym + kechikish chegarasidan oshsa: M1 90 s, M5/M15 150 s, H1 630 s, H4 1830 s, D1 3630 s) sanoq yashirinadi — notoʻgʻri raqam koʻrsatmaydi. Kod: `assets/cd.js` (`left`, `fmt`, `Prim`).
- **TradingView koʻrinishida** vidjetning oʻz sanogʻi bor, lekin u oʻzi yonmaydi: grafik pastki-oʻng burchagidagi ⚙ → *Labels* → *Countdown to bar close* (ruscha: *Метки* → *Обратный отсчёт до закрытия бара*) uni narx tagida koʻrsatadi, har bir instrument va taymfreymga mos. Vidjet bu tanlovni **har yuklanganda unutadi** va uni tashqaridan oldindan yoqib boʻlmaydi (v41 da tekshirildi: `overrides:{"mainSeriesProperties.showCountdown":true}`, eski `widgetembed` URL parametrlari, `enabled_features`, `use_localstorage_for_settings` — ikkala vidjet ham eʼtiborsiz qoldiradi; ota-sahifa iframe ichiga kira olmaydi; ota-sahifa vidjetning taymfreymini ham bila olmaydi). (Bu qatordagi oldingi tahrirda «vidjet sanoqni umuman koʻrsatmaydi» deb yozilgan edi — notoʻgʻri; v41 tuzatdi.) Shuning uchun grafik tagida **barcha taymfreymlar uchun sanoq qatori** (M1, M5, M15, H1, H4, D1) va soniyali soat + UTC farqi chiqadi. Forex/metall/indeks uchun H4 va kunlik chegara NY 17:00 ga bogʻlangan (yozgi/qishki vaqtga mos, `Intl` orqali), kripto uchun UTC; juma 17:00 NY dan yakshanba 17:00 NY gacha «Bozor yopiq». Robot grafiklari esa oʻz shamlari (OANDA: UTC 00:00 dan) bilan hisoblaydi.
- **Grafik burchagidagi soat:** oʻq va vaqt shkalasi kesishgan joyda qurilma vaqti (soniyali) va UTC farqi (TradingView dagi `04:36:18 UTC+5` kabi).
- **Bid / Ask / spred:** grafik chap-yuqorisida (Skalpingda ham). Manba: OANDA S5 sham (`price=MBA`) yoki Bitstamp ticker; MT5 manbasida boʻlmasa yashirinadi. Faqat koʻrsatish uchun — savdo tugmasi emas. Server: `/api/tick` endi `b`, `a` ni ham qaytaradi (`lib/oanda.js`, `lib/bitstamp.js`).
- **Yorliqlar ustma-ust tushishi tuzatildi.** Kutubxona (LWC 4.2) yorliqlarni yuqori va pastki yarim guruhga ajratib suradi: markaz chizigʻida oxirgi narx va TP1 yorligʻi bir-birini yopib qoʻyardi; primitiv yorliqlarning siljitilgan joyi ham har chizishda yoʻqolardi (sanoq yorligʻi SL/TP ustiga chiqib ketardi); balandligi har xil yorliqlar (17 va 21 px) orasidagi masofa notoʻgʻri edi. **`assets/vendor/lightweight-charts.standalone.production.js` da 3 ta kichik oʻzgartirish** (Apache-2.0 4(b): fayl boshidagi izohda sanalgan) — kutubxonani yangilasangiz qayta qoʻllash kerak.
- **Boshqa tuzatishlar:** (1) Skalping M5 da jonli narx M1 shamini M5 grafikka qoʻshardi (vaqti M5 ga toʻgʻri kelmaydigan «yetim» sham) — endi M5 sham M1 lardan yigʻiladi. (2) Boshqa qurilmadan sinxronlanganda «TradingView/Robot» koʻrinishi oʻzgarsa, tugmalar va grafik yangilanmasdi (tugma javob bermay qolardi). (3) Grafik izohi (`O H L C`) endi «jonli» belgisi tagida qolmaydi; oʻq kengligi (`minimumWidth: 72`) sanoq yorligʻi bilan sakramaydi.
- **Cheklov:** sanoq faqat qurilma soatiga tayanadi (soat notoʻgʻri boʻlsa u ham notoʻgʻri; oʻrtacha kechikish ≈ 0.5 s, soniya chegarasiga tekislangan). Kunlik shamlarda yozgi/qishki vaqt oʻtgan kuni TradingView koʻrinishidagi qator 1 soat farq qilmaydi (`Intl` hisoblaydi), lekin boshqa brokerning kunlik chegarasi boshqacha boʻlishi mumkin.
- Testlar: `t_cd` (v41 da 107 tekshiruv: format, davrlar, NY 17:00 va yozgi/qishki vaqt oʻtishlari, yil davomidagi xossa testi, hafta oxiri, ochilishgacha vaqt), `t_tick_ba` (12: bid/ask), `t_feed` (+2: `/api/tick` bid/ask).

## Vela (LuxAlgo) bilan taqqoslash va «Texnik oʻqish» (v37)
Vela — grafik platforma (800+ indikator, chizish asboblari, replay, paper trading va Quant: AI strategiya yozib backtest qiladi). Uning «Technical reading» qismi 5 ta tekshiruvning (trend, RSI, MACD, ATR, balans) umumiy xulosasi — tarixda sinalmagan. Bu saytda esa har bir indikator laboratoriyadagi oʻz strategiyalarining natijasi bilan yonma-yon koʻrsatiladi.

| | Vela | Bu sayt |
| --- | --- | --- |
| Indikatorlar | 800+ | 13 ta asosiysi, laboratoriyada sinalgan |
| Indikator xulosasi | 5 tekshiruv, dalilsiz | 13 indikator 3 oilada (trend, momentum, joylashuv) + har birining tarixiy sinovi |
| Strategiya tekshiruvi | Quant yozgan qoida, bitta backtest | 150+ strategiya, spred hisobi, koʻp sinov nazorati (Benjamini–Hochberg), jamlanma natija egri chizigʻi va oxirgi savdolar |
| Robot, Telegram, til | alertlar va paper trading | Railway da 24/7 robot, Telegram bot, 3 til (uz/en/ru), bepul |

- **Grafik → «Texnik oʻqish»:** M15/H1/H4/D1 boʻyicha EMA 20/50, EMA 200, Supertrend, Parabolic SAR, Ichimoku, ADX/DI, RSI, MACD, Stochastic, CCI, Bollinger %B, VWAP, Donchian va ATR (maʼlumot uchun). Bir oiladagi indikatorlar deyarli bir narsani oʻlchaydi, shuning uchun «9 ta oʻsish» 9 ta mustaqil tasdiq emas — kartada oilalar alohida va robot setapi bilan solishtiriladi. Hisob: `assets/ind.js` (laboratoriya bilan bir xil formulalar, `t_ind` 89 tekshiruv; lookahead yoʻq).
- **Grafik → «Indikatorlar»:** EMA 20/50/200, Bollinger, Supertrend, VWAP, Donchian va Osiyo diapazoni (00:00–08:00 London) qatlami. Supertrend va VWAP trend/kun almashganda uziladi (Lightweight Charts 4.2 boʻsh nuqtada chiziqni uzmaydi, shuning uchun chiziqlar `assets/tech.js` da oʻzimiz chiziladi).
- **Strategiyalar → hisobot:** har bir isbotlangan/istiqbolli/zararli strategiyada jamlanma natija (R) egri chizigʻi va oxirgi 6 savdo (`lib/strat/index.js`: `eq`, `et`, `tl`; eski hisobotlarda yoʻq boʻlsa koʻrsatilmaydi).
- **Indikatorlar kelishuvi ballga qoʻshilmadi.** Robotning XAUUSD dagi 208 ta Day trade va 124 ta skalp savdosida (8-iyul — 18-dek 2026) kirish paytidagi indikatorlar kelishuvi 17 ta oldindan belgilangan xususiyat boʻyicha sinaldi (koʻp sinov nazorati, q = 10%). Day trade: hech biri TP1 yoki R boʻyicha ishonchli emas (eng yaxshi xom p = 0.073 va 0.014, tuzatishdan oʻtmaydi; 208 savdoning 180 tasida hamma oilalar allaqachon mos edi). Skalp: bogʻliq emas (ρ = −0.087, p = 0.34; TP1 50.6% va 48.9%). Laboratoriyada indikator strategiyalari XAUUSD M15 da: EMA 200 «istiqbolli» (+0.134R, PF 1.22), qolganlari «ustunligi yoʻq» (EMA kesishmasi −0.061R, PF 0.91). Shuning uchun kartadagi kelishuv tavsif, ball emas.

### London Breakout (Osiyo diapazoni) tekshiruvi
Vela Quant chatidagi qoida: Osiyo diapazoni 00:00–08:00 London; 08:00–12:00 ichida diapazondan tashqarida birinchi yopilishda kirish; sessiyada 1 savdo; stop diapazonning qarama-qarshi chetida; maqsad 1.5R; XAUUSD H1; komissiya va slippage yoʻq.
- **Bizning maʼlumotda qayta hisoblash:** Vela oynasida (2026-mart — noyabr) 44 savdo, Velaning 40 savdosidan 39 tasi sana va yoʻnalish boʻyicha mos keldi. Yutuq 56.8%, PF 2.05, sof +1364 (Vela: 60%, PF 2.33, +1425). Raqamlari ichki izchil: 24 yutuq, 60.0%.
- **Oynadan oldin** (2025-01-22 — 2026-02-28): 101 savdo, yutuq 38.6%, PF 1.38, maksimal pasayish 510 (1 unsiya uchun $). Yarim yilliklar: 2025-I PF 2.02; 2025-II PF 0.77 (zarar); 2026 yan–fev PF 3.03. 2026 sen–dek: 13 savdo, PF 1.04 (deyarli nol).
- **Tasodifiy yoʻnalish testi** (4000 marta, kirish va stop geometriyasi bir xil): Vela oynasida P = 0.005; oynadan oldin P = 0.128 (ishonchli emas); oxirgi 4 oyda P = 0.28.
- **Savdolar xarakteri:** Velaning 40 savdosidan 28 tasi 24 soatdan koʻp ushlangan (median 47 soat, eng uzogʻi 595); qisqa pozitsiyalar 28 savdo +1333, uzunlari 12 savdo +92; birinchi 20 savdo PF 3.75, oxirgi 20 savdo PF 1.36. Oltin shu davrda 5192 dan 3490 gacha tushgan — qoida koʻp kunli trend davrida ishlagan. 24 soatlik vaqt chegarasi qoʻyilsa oynadan oldingi ustunlik yoʻqoladi (PF 0.93).
- **Xulosa:** qoida bitta tushish trendida yaxshi, boshqa davrlarda zaif yoki zarar. Ballga va laboratoriyaga qoʻshilmadi (laboratoriya simulyatori koʻp kunlik ushlash va diapazon stopini aks ettira olmaydi); grafikda faqat «Osiyo diapazoni» qatlami bor. Real hisobda 1 unsiya (≈0.01 lot) uchun maksimal pasayish $245–$510 — kichik hisob uchun xavfli. Avval demo (OANDA practice) va 30–50 savdo kuzatish tavsiya etiladi.
- **Maʼlumot eslatmasi:** Twelve Data MCP XAU/USD soatlik vaqtlarini Sydney mahalliy vaqtida (UTC emas) qaytaradi — tadqiqotda `Australia/Sydney` bilan UTC ga oʻtkazilgan (mavjud UTC fayl bilan tekshirilgan: farq 0).
- **v37.1–v38:** eski formatdagi strategiya hisobotlari (`v: 1`, egri chiziqsiz) deploydan keyin avtomatik qayta hisoblanadi: hisobot formati 2, navbatda roʻyxat tartibida (XAUUSD birinchi), xato boʻlsa (masalan, OANDA vaqtinchalik 520) 20 daqiqadan keyin qayta uriniladi (`lib/stratlab.js` → `pending`). Sana va vaqt (`18-dek 13:30`) endi EN/RU da ham tarjima qilinadi (lugʻat kaliti `{0} {1}`).
- Kod: `assets/ind.js`, `assets/tech.js`, `lib/strat/index.js` (`curve`), `assets/strats.js` (`eqHTML`, `tlHTML`). Testlar: `t_ind` (89), `t_rep` (523), `t_pending` (13).

## «Aniqlik» belgisi — ball yonida setapning tarixiy TP1 ehtimoli (v36)
**Ball oʻzgarmadi** — u strategiyalar bergan chek-roʻyxat bali. Uning yoniga alohida belgi qoʻyildi: **Aniqlik ≈X%** va daraja (A/B/C/D). Bu «90–95% yutaman» degan va'da **emas**: shu turdagi setaplar tarixda TP1 ga stopdan oldin necha foiz yetgan — shu.
- **Qanday hisoblanadi** (`assets/lab.js → accMk`): `p = tasodifiy yurish ehtimoli(shu setapning oʻz geometriyasi) + w × ustunlik`. Birinchi qism — TP1 stopdan necha R uzoqda boʻlsa, narx tasodifiy yursa ham shuncha foiz yetadi (skalpda 0.9R / 1.3R / 1.5R → 55% / 46% / 42%; day trade 2R → ≈27%). Ikkinchi qism — tarixda robot shu tasodifiy darajadan qancha ustun chiqqani. Qoidalar shu maʼlumotda tanlangani uchun ustunlikning faqat `w` ulushi olinadi (boshida 50%, jonli savdolar qoʻshilgan sari oshadi: `w = n/(n+n₀)`). Oraliq: `p ± 1.96·√(p(1−p)/n)`.
- **Boshlangʻich tarix (`PRIOR`)**, spreddan keyin, robotning oʻz kodi bilan (oltin guruhlari v43 da 6.9 yillik tarixga almashtirilgan — yuqoridagi boʻlim). v36 da faqat XAUUSD (8-iyul — 18-dek 2026): skalp (v35 qoidalari) 128 savdo, TP1 ga 49.2% (tasodifiy 45.0%), oʻrtacha +0.13R, p = 0.12; sifat filtri rad etgan skalplar 175 savdo, 39.4% (tasodifiy 42.6%), −0.09R. v40 da day trade guruhi sakkizga boʻlindi (pastda).
- **Daraja:** A «isbotlangan» (150+ savdo va p < 0.005, oʻrtacha > +0.05R — v40 da 100+/0.05 dan qattiqlashtirildi: qoidalar shu maʼlumotda tanlangan), B «umidli» (foyda bor, lekin tasodifdan ishonchli ajralmagan), C «noaniq» (savdo < 30 yoki foyda ≈ 0), D «zaif» (oʻrtacha < −0.05R yoki sifat filtri rad etgan). Guruhlar v40 dan instrument sinfi va kirish turi boʻyicha ajratilgan (pastdagi v40 boʻlimi).
- **Oʻz-oʻzidan yangilanadi:** robotning yopilgan va spred hisoblangan (`cs`) jonli savdolari havzaga qoʻshiladi (sayt: `RS.recs` yoki `SGL.recs`; server: `brain.stats()`, 5 daqiqa kesh). Darajalar shu bilan toʻgʻrilanadi.
- **Qayerda koʻrinadi:** Skalping va Day trade kartalari (katta blok va «Nega aynan shu foiz?» tushuntirishi), Signallar roʻyxati va kartalari (chip), Bugun «gʻoyalar», brauzer ogohlantirishlari, Telegram va Apps Script bot xabarlari («🎯 Aniqlik ≈X% · daraja B …»), Jurnal → Backtest da «Aniqlik belgisi qanday hisoblanadi?» jadvali. Tarixiy sinovi yoʻq instrumentlarda (masalan GBPUSD) foiz faqat tasodifiy bazadan hisoblanadi, oraliq koʻrsatilmaydi va daraja C boʻladi.
- **Halol cheklovlar:** namuna kichik va qoidalar shu maʼlumotda tanlangan (in-sample), shuning uchun raqam kafolat emas; B daraja «hali isbotlanmagan» degani. Kafolat va moliyaviy maslahat emas.
- Kod: `assets/lab.js` (`PRIOR`, `accMk`), `assets/app.js` (`accBlock`, `accChip`, `renderAc`), `lib/botlang.js` (`acc*`), `server.js` (`accLine`), `bot/core.js` (`acL`).

## Nega 82–90 ballik skalplar ham yutqazadi va nega TP1 ≈30%? (v35)
Skalp (4 ta M1 sinov: XAUUSD 8-iyul — 18-dek uch davr, EURUSD 19-noy — 18-dek) va day trade backtestlarini qayta tekshirdik. Topilmalar:
- **Ball — yutish ehtimoli emas.** Skalpda ball shartlar roʻyxati: eski qoidalarda 75–89 ballik savdolar 60–74 dan yomonroq chiqdi, 90+ yangi maʼlumotda −0.65R berdi. Demak ball natijani oldindan aytmaydi; shu sababli endi u «shartlar toʻlaligi» deb ataladi va 80 dan oshmaydi (20 ball «katta tarixiy namunada isbotlangan afzallik» uchun ajratilgan — hozircha yoʻq).
- **Spred hisobga olinmagan edi.** Backtest va jurnal spredni R dan ayirmagan (faqat stopga qoʻshgan): oltinda skalp stopining ≈5% i, EURUSD da ≈24% i. v34 dagi «+15.0R / +1.3R / +7.4R» natijalari spredsiz edi. Hozir har yopilgan savdodan `spred/stop` ayiriladi (`rec.cs`, `rec.sp`; `lab.js → chargeCost`). Spreddan keyin eski skalp qoidalari 371 savdoda **−10.0R (−0.03R/savdo, eng katta pasayish 26.4R)** berdi.
- **Sifat filtri (`weak`).** Tarixda barqaror boʻlgan 3 shart: M1 EMA 9/21 va M5 EMA 50 mos kelishi, qaytish 0.886 dan chuqur emasligi, spred ≤ stopning 12%. Bittasi yoʻq boʻlsa, setap «Sifat past — oʻtkazib yuboring» boʻladi: sayt, server va backtest uni kirish deb hisoblamaydi, Telegramga xabar ketmaydi. Qolgan omillar (M15 trendi, kill zone, sweep, OB/FVG, yumaloq daraja, R:R) uchta davrda barqaror foyda bermadi — ballsiz, faqat maʼlumot uchun. Skalp xabar chegarasi 80 dan oshmaydi (sayt, server, bot).
- **Natija:** xuddi shu backtest kodi (`LAB.walkScalp`), spreddan keyin: eski qoidalar 371 savdo −10.0R; hozirgi qoidalar 128 savdo **+16.6R (+0.13R/savdo)**, eng katta pasayish 9.3R (oldin 26.4R). EURUSD da (1 pip spred) hamma setap «spred qimmat» boʻlib chetlatiladi. Davrlar boʻyicha: +11.8R (63), +1.7R (18), nazorat davri +3.0R (47). **Diqqat:** qoidalar shu maʼlumotning katta qismida tanlangan, shuning uchun natija haqiqatdagidan chiroyliroq; nazorat davrida +0.06R/savdo (t = 0.35) — hali tasodifdan ajralmaydi. Kafolat yoʻq.
- **Day trade TP1 ≈27–30% — nega?** TP1 = 2R, stop 1R, +1R da BE. Narx tasodifiy yursa ham TP1 ga ≈25% yetadi (1/(1+2) = 33%, BE bilan ≈25%), robot ≈30% ga yetadi. Yetish foizi — geometriya tanlovi, sifat koʻrsatkichi emas: TP1 ni 1.5R ga olsak ≈37% boʻladi, lekin oʻrtacha natija deyarli oʻzgarmaydi (5 oylik oltin, 208 savdo, spreddan keyin: 2R/3R +0.14R, 1.5R/3R +0.13R; BE siz +0.10R, BE 1.5R +0.08R). Day trade da ball ≥75 va 90+ orasida farq yoʻq (n=173, +0.20R). Shuning uchun Jurnal → Backtest da endi «Natijani toʻgʻri oʻqish» bloki bor: tasodifiy TP1 foizi, eng uzun zarar seriyasi, ayirilgan spred, natija tasodif boʻlish ehtimoli (p). Jurnal → Backtest da «Nega TP1 ga yetish foizi 50% dan past?» tushuntirishi.
- **Backtest davri yorligʻi toʻgʻrilandi:** M15 da 24 000 sham oltinda ≈12 oy (bozor haftada 5 kun; oldin 24/7 deb hisoblab «8 oy» deyilgan edi). Sanalar yili bilan koʻrsatiladi.
- Kod: qoidalar `assets/scalp.js` (`W` ogʻirliklari, `DEEP`, `COST`), xarajat va statistika `assets/lab.js` (`chargeCost`, `aggr` → `base`, `t`, `p`), serverda `lib/brain.js`.

## Skalp v2 va TradingView grafigi (v34)
- **Nega 85–90 ballik skalplar yutqazdi?** Skalp robotni uzun M1 tarixida sinadik (XAUUSD 20-sen — 18-dek, EURUSD 19-noy — 18-dek, spred bilan). Eski qoidalar har sinovda zarar berdi: XAUUSD okt–dek 460 savdo −23.1R, sentabr 109 savdo −20.8R, EURUSD 236 savdo −7.7R. Yuqori bal yaxshiroq emas edi (XAUUSD 90+: 114 savdo, oʻrtacha −0.24R). Sabablari: stop juda yaqin (~1×ATR M1 — shovqin urib ketadi), TP1 juda uzoq (koʻpincha 2.5–5R), kech kirishlar (impuls soʻngan), ballda natijani yaxshilamaydigan ICT omillari (sweep, OB/FVG).
- **v2 qoidalari** (sayt, server va backtest bir xil): stop kamida 2×ATR(M1)+spred; TP1 koʻpi bilan 1.5R; faqat M1 tasdigʻi bor va impulsdan keyin 30 daqiqa ichidagi setap; Juma NY 15:00 dan yangi skalp yoʻq; sweep va OB/FVG koʻrsatiladi, lekin ballga qoʻshilmaydi; server skalpida kill zone talabi olib tashlandi (natijani yaxshilamagan) va instrumentning odatiy spredi hisobga olinadi.
- Natija (xuddi shu maʼlumot, **spredsiz** — v35 da toʻgʻrilangan, yuqoriga qarang): sentabr (tanlovda ishlatilmagan) −20.8R → +1.3R (36 savdo), XAUUSD okt–dek −23.1R → +15.0R (134), EURUSD −7.7R → +7.4R (70); eng katta pasayish 3–5 barobar kichik. Spreddan keyin bu qoidalar ≈0R edi.
- **Uzun backtest**: OANDA/Bitstamp beradigan juftliklarda Jurnal → Backtest da 2–4 hafta (skalp) va 4–8 oy (intraday) — server `/api/td/history` 30 000 tagacha shamni sahifalab oladi.
- **Grafik → TradingView**: TradingView’ning toʻliq grafigi (chapda chizish asboblari, yuqorida taymfreym/indikatorlar, kompyuterda oʻngda kuzatuv roʻyxati). Bu koʻrinishda saytning qatlam va chizish tugmalari yashiriladi (ular faqat «Robot tahlili» uchun). Til tugmalari chap menyudan olib tashlandi — ⚙ Sozlamalar → Til.

## Ixcham sahifalar va kirish usuli (v33)
- **Signallar tahlili**: kompyuterda uch koʻrinish — *Jadval* (vaqt, juftlik, bal, kirish, SL, TP, holat, natija, «Siz»; qatorni ochsangiz — tarix va izoh), *Doska* (Kutilmoqda · Faol · Natija · Bekor ustunlari) va *Kartalar*. Telefonda — ixcham kartalar. Bitta filtr qatori: holat (soni bilan), tur, juftlik, davr; xulosa ham shu filtr boʻyicha hisoblanadi.
- **Nega zona emas?** Day trade’da bal ≥75 boʻlsa robot zonani kutmasdan bozor narxida kiradi (SL oʻsha, TP 2R/3R): tarixiy sinovda bunday setaplarning ~86% ida narx zonaga qaytmagan (zonani kutish: 35 kirish, +4.4R; darhol: 243 savdo, +43.7R). Kartada, jadvalda va Telegramda sababi yoziladi. Sayt egasi ⚙ Sozlamalar → *Day trade kirish usuli* da «Faqat zonadan»ni tanlashi mumkin (skalpingga taʼsir qilmaydi).
- Takrorlar olib tashlandi: Day trade sahifasida toʻliq intraday karta + Konfluens, Grafik sahifasida grafik va qisqa setap qatori; Bugun sahifasida eski «Bugungi reja» va taqvim yoʻq (faqat TradingView yangiliklari), instrumentlar ixcham jadvalda; Jurnalda «Robot» boʻlimi yoʻq (u Signallar tahlilida); kuzatiladigan juftliklar roʻyxati bitta — ⚙ Sozlamalar → *Robot kuzatadigan juftliklar*, Day trade skaneri ham shuni koʻrsatadi.

## Telegram va sozlamalar (v31)
- Bot har foydalanuvchiga **saytda tanlagan tilida** yozadi (oʻzbek, English, русский); Telegramda `/til en` bilan ham oʻzgaradi.
- Har signalda **lot**: saytdagi balans va risk boʻyicha (Sozlamalar → Savdo va risk). 0.01 dan kichik chiqsa, xavf koʻproq ekani yoziladi.
- Narx zonaga kirsa — qisqa xabar («savdo ochildi»); zona **bekor** boʻlsa — «limit orderni oʻchiring» xabari (Sozlamalarda oʻchirsa boʻladi).
- Buyruqlar: `/bal 80`, `/skalp 75` (xabar chegarasi), `/strategiya XAUUSD`, `/stat`, `/holat`, `/signallar`, `/til`; inglizcha/ruscha nomlari ham ishlaydi (`/score`, `/scalp`, `/strategy`, `/status`, `/lang`).
- Tezlik: robot har 5 soniyada tekshiradi; OANDA/MT5/Bitstamp shami yopilgach ~8 s ichida tahlil (Twelve Data — 25 s). Skalp limitsiz manbadagi hamma kuzatuvdagi juftliklarda ishlaydi.
- Sozlamalar 4 guruhda: Savdo va risk · Xabarlar · Robot va maʼlumot · Hisob va kirish (+ Til).

## Strategiyalar laboratoriyasi (v29)
Roʻyxatdagi 248 ta strategiyaning har biri yo alohida qoida (173 ta detektor), yo boshqasining aynan oʻzi (masalan, *Break and Retest* = *Retest Trading*), yo nega sinab boʻlmasligi yozilgan (yangiliklar arxivi yoʻq, birja savdo oqimi kerak, martingale xavfli va h.k.).
- Server har kuni har bir instrument uchun uzun tarix oladi (OANDA: 40 000 tagacha sham, Bitstamp ham) va ikki rejimda sinaydi: **day trade (M15)** va **skalping (M5)**. Hisob alohida oqimda (`worker_threads`) — sayt sekinlashmaydi.
- Bir xil qoida: keyingi sham ochilishida kirish (zona strategiyalarida — limit), SL strategiyaniki yoki 1.5 ATR, TP 2R (oʻrtachaga qaytishda — oʻrtacha), vaqt chegarasi 4 soat / 1 soat (v51 gacha 12 / 3), spred ayriladi. Kelajakka qaramaydi: har qaror faqat oʻsha shamgacha boʻlgan maʼlumotdan.
- **Isbotlangan**: ≥30 savdo, oʻrtacha ≥ +0.05R, PF ≥ 1.15, tarixning ikkala yarmida ham musbat va Benjamini–Hochberg (q = 10%) testidan oʻtgan. Faqat shular robot baliga qoʻshiladi: bir yoʻnalishda +5, qarshi −5, bir vaqtda kiradigan (bogʻliq) guruhdan bittasi, jami ±10. Kirish usuli (bozor/limit) avvalgidek tasdiqlangan v2 bal boʻyicha.
- Sahifa: ☰ → **Strategiyalar**. Telegram xabarida «Strategiyalar (tarixda isbotlangan)» qatori.
- `STRATS=0` — laboratoriyani oʻchirish; `STRATS_DELAY` — birinchi ishga tushish kechikishi (ms, standart 90 000).

## Kripto: Bitstamp (v25, v56 da olib tashlangan)

BTC/USD va ETH/USD shamlari Bitstamp’ning ochiq API’sidan olinadi: kalit kerak emas, limit amalda yoʻq, narx TradingView’dagi `BITSTAMP:BTCUSD` bilan bir xil. OANDA (forex, metall) + Bitstamp (kripto) bilan Twelve Data kerak emas — `TD_KEY` endi ixtiyoriy zaxira. Kriptoni yana Twelve Data’dan olish kerak boʻlsa: `CRYPTO=td`.

## Kuzatuv limiti (v24)

OANDA (yoki ulangan MT5) beradigan juftliklar — oltin, kumush, EURUSD, GBPUSD, AUDUSD, USDJPY, USDCAD, USDCHF, GBPJPY, EURJPY — robot 24/7 limitsiz kuzatadi. Twelve Data hisobidan ketadiganlari (kripto) koʻpi bilan 4 ta. Saytdagi «Twelve Data» yozuvlari haqiqiy manba nomini koʻrsatadi.

## Maʼlumot manbai: MT5 koʻprigi (v23)

Kompyuterdagi MetaTrader 5 ichidagi `mt5/AITT_Feed.mq5` EA serverga shamlarni yuboradi: soʻrov limiti yoʻq, narx aynan brokeringizniki (Exness, OANDA, boshqa MT5 brokerlar). EA savdo qilmaydi, server topgan faol setaplarni grafikda chizadi.
1. Kompyuterga MT5 oʻrnating va hisobingizga kiring (demo ham boʻladi). Telefon va brauzerdagi MT5 EA yurgiza olmaydi.
2. Saytda ⚙ Sozlama → **MT5 koʻprigi** → `AITT_Feed.mq5` ni yuklab oling → MT5: **File → Open Data Folder → MQL5 → Experts** → MetaEditor’da **Compile**.
3. **Tools → Options → Expert Advisors** → «Allow WebRequest for listed URL» → sayt manzilini qoʻshing.
4. Saytda **Kalit yaratish** → EA ni grafikka torting: `InpServer` = sayt manzili, `InpKey` = kalit.
Bir daqiqada Sozlama’da «Ulangan» chiqadi, Telegram’ga «MT5 ulandi» xabari keladi. Railway’da qoʻshimcha oʻzgaruvchi kerak emas: kalit saytda yaratiladi, bazada faqat uning xeshi turadi.

Qanday ishlaydi: server qaysi instrumentlar kerakligini (kuzatuvdagilar, oltin boʻlsa EUR/USD, ochiq signallar, saytda ochilganlari) EA ga aytadi; EA brokerdagi nomini oʻzi topadi (`XAUUSD.sml`, `XAUUSDm`, `GOLD`…), avval toʻliq tarixni (M1, M5, M15, H1 — har biri 2 500–5 000 sham), keyin har 5 soniyada oxirgi shamlarni yuboradi. Broker vaqti UTC ga oʻtkaziladi (GMT+2/+3 serverlarda AQSh yozgi vaqti hisobga olinadi), H4 va kunlik shamlar H1 dan 00:00 UTC chegarasida yigʻiladi. EA 45 soniya jim qolsa yoki MT5 broker bilan aloqani yoʻqotsa, robot oʻzi OANDA / Twelve Data’ga qaytadi; 5 daqiqadan uzoq uzilishda egasiga Telegram xabari boradi. Uzilishdan keyin EA yetishmagan tarixni qayta yuboradi.

## Maʼlumot manbai: OANDA demo (v22)

Eslatma: OANDA v20 API OANDA Global Markets boʻlimida (Oʻzbekiston rezidentlari shu yerga tushadi) yoʻq — u holda MT5 koʻprigidan foydalaning.

`OANDA_TOKEN` qoʻyilsa, oltin va forex shamlari OANDA’dan olinadi: soʻrov limiti deyarli yoʻq, kripto esa Twelve Data’dan qoladi. Token qoʻyilmasa, hammasi avvalgidek Twelve Data’dan.
1. oanda.com → bepul **demo (practice)** hisob oching.
2. Hisob sahifasida **Manage API Access** → **Generate** → tokenni nusxalang.
3. Railway → Variables: `OANDA_TOKEN` = token, `OANDA_ENV` = `practice`.
Server logida `maʼlumot: OANDA (practice)` chiqsa, ulandi. Signallar tabida ham “maʼlumot: OANDA” koʻrinadi.

Yangiliklar filtri: bepul ForexFactory taqvimidan kuchli yangilikdan 60 daqiqa oldin va 30 daqiqa keyin yangi setap «yangilik xavfi» deb belgilanadi, bali 50 dan oshmaydi (Telegram xabari va bozor narxida kirish boʻlmaydi).
Dollar kuchi (EUR/USD H1 trendi) har oltin signali bilan yoziladi; yetarli signal yigʻilgach tekshirilib, foyda bersa ballga qoʻshiladi.

## Ishonch bali v2 (v19)

25+ usul (EMA trendlari, EMA200, RSI, MACD, ADX, Stochastic, Bollinger, sham naqshlari, kunlik high/low, yumaloq darajalar, sessiya, hafta kuni, volatillik va ICT/SMC bandlari) real XAU/USD maʼlumotida sinaldi: ikki yarmida tanlab, hech ishlatilmagan May–Iyul davrida tekshirildi.
Barqaror chiqqan 4 omil ball beradi: H1 trendi (EMA20/50) bilan bir yoʻnalish +20, BOS (trend davomi) +15, RSI momentum (BUY ≥70 / SELL ≤30) +15, juma emas +10; asosiy 30. ICT/SMC bandlari setapni tuzadi, lekin ball bermaydi.
Bal ≥75: zonani kutmasdan bozor narxida kirish (TP1 2R, TP2 3R); <75: zona oʻrtasiga limit. Backtest: May–Iyul +13.8R (70 savdo), Iyul–Dek +27.1R (234 savdo), eng katta pasayish −15.8R. Skalp bali oʻzgarmadi (M1 maʼlumoti hali kam).

## Railway server (v13) — 24/7 robot, Telegram, kirish

Server (`server.js`, `lib/`) saytni ham beradi, shuning uchun Railway manzili asosiy sayt boʻladi. GitHub Pages versiyasi eski (Apps Script) rejimda ishlashda davom etadi.

1. Railway → **New Project → Deploy from GitHub repo** → `Ai-trading-website`.
2. Shu loyihada **+ New → Database → PostgreSQL**. Sayt servisida **Variables → Add Reference → DATABASE_URL**.
3. Variables: `TD_KEY` (Twelve Data), `TG_TOKEN` (BotFather), `APP_SECRET` (uzun tasodifiy satr, keyin oʻzgartirmang), oʻzgaruvchilar roʻyxati: `env.example`. `WATCH` va `SCALP` v56 dan beri kerak emas — robot faqat oltinni kuzatadi.
4. **Settings → Networking → Generate Domain**.
5. **Deployments → View logs** → `BIRINCHI KIRISH KODI` → saytni oching → «Birinchi sozlash».
6. Eski Apps Script botida `toxtatish` funksiyasini ishga tushiring (bitta token bilan ikki bot ishlay olmaydi).
7. Saytda ⚙ Sozlama → Telegram → **Botni ulash**.

Server nima qiladi: TOPGFLEET kabi kirish (parol, 5 xato → 15 daqiqa blok, Authenticator + tiklash kodlari, faqat taklif havolasi bilan), Twelve Data keshi (kalit faqat serverda), har 15 daqiqada kunlik tahlil, har daqiqada M1 skalp (bozor ochiq HAR QANDAY vaqtda — Osiyo, London, New York va oraliq soatlar; BTC/ETH 24/7), har signalni bazaga yozib natijasini kuzatish, Telegramga setap + «Kirdim / Kirmadim / Oʻtkazib yubordim» tugmalari, natija va kunlik xulosa, `/stat` — bal boʻyicha natija.

## Robot qoidalari (v12)

- **Bozor yopiq paytdagi shamlar olib tashlanadi.** Twelve Data dam olish kunlari (juma 17:15 — yakshanba 18:00, NY vaqti) va oltinning har kungi 17:15–18:00 tanaffusida ham deyarli harakatsiz shamlar beradi. Ular tuzilmani buzib, soxta setaplar chiqarardi. Endi sayt, backtest va Telegram bot ularni tahlil qilmaydi.
- **Himoyalangan darajalar (intraday).** SL kamida 1.5×ATR(14, M15), TP1 koʻpi bilan 2R; struktura nishoni TP2 boʻlib qoladi. 23 haftalik real XAU/USD sinovida (iyul–dekabr 2026): eski darajalar −15.6R (79 savdo, eng katta pasayish −19.7R), yangilari +4.6R (68 savdo, −7.2R). Bu foyda kafolati emas — natija nolga yaqin, namuna hali kichik.
- **TP1 hisobi tuzatildi:** bitta shamda TP1 va oxirgi nishondan oʻtib ketgan savdolar ham “TP1 ga yetdi” deb sanaladi.

## Cheklovlar

- Twelve Data bepul tarifi: daqiqasiga 8, kuniga 800 soʻrov. «Har 2 daqiqa» rejimida taxminan 21 soat kuzatishga yetadi; skalping yoqilsa soatiga yana 60–70 soʻrov ketadi.
- Twelve Data indekslarni (US30, NAS100) bermaydi — ularni Grafik tabidagi «TradingView» koʻrinishida koʻring.
- Twelve Data narxi brokeringiz (masalan, Exness MT5) narxidan bir necha punkt farq qilishi mumkin.
- Kuzatuv sayt ochiq turganda ishlaydi; telefon brauzerni fonda toʻxtatsa, xabar kelmaydi. SL va TP ni MT5 ning oʻzida qoʻying, 24/7 xabar uchun darajalarni TradingView yoki MT5 alertiga kiriting.
- Savdo kuzatuvi Twelve Data narxiga qaraydi: brokerdagi haqiqiy SL/TP ijrosi biroz farq qilishi mumkin. Kerak boʻlsa savdoni «Qayta ochish» yoki «Tahrirlash» bilan tuzating.
- Claude API Claude obunasidan alohida, ishlatilganiga qarab toʻlanadi.
- Robot statistikasi va backtest — oʻtgan natija; kelajakni kafolatlamaydi. Spred hisobga olingan (skalpda — sozlamadagi qiymat, day trade da — instrumentning odatiy spredi); komissiya, sirpanish va yangilik filtri hisobga olinmagan. 30–50 tadan kam yopilgan savdo boʻyicha xulosa qilmang.
- Telegram bot Google Apps Script kvotalari doirasida ishlaydi (oddiy hisob: kuniga 90 daqiqa jadval vaqti, 20 000 ta tashqi soʻrov).
- `AITT_Signals.mq5` va `AITT_Feed.mq5` MetaEditorʼda kompilyatsiya qilinadi; bu repozitoriyda MQL5 kompilyatori yoʻq (server tomoni avtotestlarda soxta EA bilan tekshiriladi) — kompilyatsiyada xato chiqsa, xabarini yuboring.
- MT5 koʻprigi uchun kompyuter va MT5 yoqiq turishi kerak; oʻchsa robot Twelve Data limiti bilan ishlaydi.

## Fayllar

| Fayl | Vazifasi |
| --- | --- |
| `index.html` | Sahifa tuzilmasi |
| `assets/style.css` | Dizayn |
| `assets/app.js` | Ilova mantiqi: maʼlumot, grafik, lot, Claude, jurnal |
| `assets/engine.js` | SMC/ICT avto-tahlil dvigateli |
| `assets/scalp.js` | Skalping dvigateli, ochiq savdoni boshqarish va «keyin nima boʻladi» tahlili |
| `assets/trend.js` | v63: kuchli darajalar ($100 va 10 kunlik choʻqqi/tub), sokin soatlar, SL/TP, muddat (brauzer va server bir xil kod); v51 dagi trend maʼlumoti |
| `assets/sig.js` | «Robot signallari» roʻyxati («Signallar», Day trade va Skalping sahifalari), signal holati (`SIG`) va skalping xabarlari |
| `lib/day.js`, `lib/sc.js`, `lib/keyhist.js` | Day trade va Skalping jadvallari (faqat robot bergan signallar), skalping savdolari; 2024-yildan tarix — fonda, tekshiruv uchun |
| `assets/goldrep.js`, `assets/goldrep-data.js` | Strategiyalar sahifasidagi «Oltin harakati: yashirin algoritm bormi?» kartasi va uning maʼlumoti (`research/gold/make_card.py` yasaydi) (v47); v48: «Xarajatlaringiz bilan» bloki va «Makro omillar» boʻlimi (`research/macro/` natijasi) |
| `assets/zone.js` | v71: daraja tekshiruvi — trend, SMC, ICT, Fibonachchi, eski High/Low (brauzer va server bir xil kod); sinov `research/zone` |
| `assets/levels.js` | Daraja xaritasi (Fib qaytish/uzaytma, swing, yaxlit narx, kecha/hafta), signal sabablari va darajalarning tarixiy reaksiya jadvali (v45) |
| `assets/lab.js` | Umumiy modul: instrumentlar, sessiyalar, bal, lot, robot statistikasi, backtest; v48: `swapUnits`, `costCalc` (spred + komissiya + swap, zararsizlik narxi) |
| `assets/ind.js`, `assets/tech.js` | 13 indikator hisobi (laboratoriya bilan bir xil formulalar), «Texnik oʻqish» kartasi va grafik qatlamlari |
| `assets/bt.js` | Backtest fon oqimi (Web Worker) |
| `assets/cd.js` | Sham yopilishigacha sanoq (grafik yorligʻi va TradingView koʻrinishi qatori), burchakdagi soat |
| `bot/core.js`, `bot/gas.js` | Telegram bot yadrosi va Google Apps Script ulanishi |
| `bot/auth.js` | Kirish serveri: email kodi, Authenticator, taklif, sinxron (Apps Script Web app) |
| `assets/config.js` | Kirish serveri manzili |
| `bot/Code.gs` | Apps Scriptʼga joylanadigan tayyor fayl (`node bot/build.js` yigʻadi) |
| `mt5/AITT_Feed.mq5` | MT5 koʻprigi: shamlarni serverga yuboradi, setaplarni chizadi (savdo qilmaydi) |
| `lib/feed.js` | Server tomoni: MT5 shamlari, vaqtni UTC ga oʻtkazish, toʻliq tarix va uzilishni tiklash |
| `mt5/AITT_Signals.mq5` | Eski MT5 signal koʻrsatkichi (Apps Script rejimi) |
| `research/` | v40 tadqiqoti: TP masofasi jadvali (`tpstudy.json`), laboratoriya tekshiruvi, robot yurishi, `PRIOR` guruhlari (`groups.json`) va ularni qayta hisoblash skriptlari; v44: `dup_test.js` (takror/mantiqsiz signal qoidalari testi); v49: `alerts_test.js` (xabar takrori), `reentry_test.js` (kech va qayta kirish tarixi) |
| `assets/playbook.js`, `assets/playbook-data.js` | v50: Strategiyalar sahifasidagi «Oltin qoʻllanma» kartasi va uning maʼlumoti (`research/playbook/make_card.js` yasaydi) |
| `GOLD_PLAYBOOK.md`, `research/playbook/` | v50: oltin gʻoyalar sinovi — hisobot, skriptlar (`study.js`, `extra.js`, `scalp_time.js`, `scalp_om.js`, `p1_summary.js`), tayyor natijalar `out/`; test `research/p1_test.js` |
| `sw.js`, `manifest.webmanifest`, `icons/` | Ilova sifatida oʻrnatish va oflayn ochilish |
| `assets/vendor/` | TradingView Lightweight Charts™ 4.2.0 (Apache-2.0) |

## Ogohlantirish

Bu vosita qaror qabul qilishga yordam beradi, moliyaviy maslahat emas. Konfluens bali yutish ehtimoli emas. Avto-tahlil va AI xato qilishi mumkin: darajalarni tekshiring va har savdoda stop-loss qoʻying.
