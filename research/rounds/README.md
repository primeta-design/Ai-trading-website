# research/rounds — «76% strategiya» diagnostikasi va $100 darajalar (v59–v60, 2026-dekabr)

Savol (foydalanuvchi): «76% yutadigan strategiyani qoʻshdingmi? Keling, tekshiraylik».

## Maʼlumot
OANDA bid/ask (demo hisob, server `/api/td/page` orqali): M1 2024-01 … 2026-12-23 (1 054 866 sham), M5 2010–2023 (≈1 mln sham), S5 (5 soniyalik) — har kesilishdan keyingi 4 soat (307 hodisa, 889 274 sham). Shamlar repoga kiritilmagan. Hisob oʻrta narxda, spred alohida ayiriladi; bir sham ichida SL birinchi, qulf keyingi shamdan amal qiladi.

## 1. Birinchi «76%» qoida nega qoʻshilmadi
Har $50 darajani kesish, +20 pips da ⅓ qismi olinib SL kirishga suriladi, SL 100 pips:

| Kirish | Savdo | Foydada | Oʻrtacha |
| --- | --- | --- | --- |
| Aynan daraja narxida | 3 477 | 76.4% | +3.6 pips (t 3.3) |
| 1 daqiqa keyin | | 75% | +0.8 pips (t 0.6) |
| **Tasodifiy narx chiziqlari** | | **76.1%** | **−2.2 pips (t −4)** |

76% kirishdan emas, chiqishdan: nishon yaqin, SL uzoq. Tasodifiy chiziqda ham shuncha yutadi va zarar beradi.

## 2. Nima ishlaydi
**Qoida:** kamida 24 soat tegilmagan $100 daraja (3 500, 3 600 …) kesilsa — shu tomonga darhol kirish. SL 1.5×ATR(M15), 30–150 pips; nishon 4R (≤500 pips); eng koʻpi 4 soat; bir vaqtda bitta daraja savdosi, 30 daqiqa tanaffus; juma NY 13:00 dan keyin va bayram oldidan yoʻq; narx darajadan 0.5R dan uzoqlashgan yoki jonli spred SL ning 12% idan keng boʻlsa — yoʻq.

2024-yanvar … 2026-dekabr, 248 savdo. Kirish — kesilgandan keyingi 0–30 soniya boʻyicha oʻrtacha, **OANDA ning haqiqiy spredi ayirilgan** (kesilgan paytda 2025–2026-yillarda odatda 7–8 pips):

| Reja | Foydada | Oʻrtacha | Yutuq / zarar | t |
| --- | --- | --- | --- | --- |
| Tez: +30 → SL +10 | 77.7% | +20.2 pips | +52 / −92 | 2.8 |
| Muvozanatli: +60 → SL +10 | 67.8% | +24.2 pips | +81 / −96 | 2.7 |
| Sabrli: SL surilmaydi | 35.8% | +19.6 pips | +260 / −115 | 1.5 |

Spredi tor brokerda (2.5 pips) shu savdolar: tez 80.9%, +24.7 pips (t 3.5); muvozanatli 70.8%, +28.7; sabrli 36.1%, +24.3.

**Kechikish** (tez reja): 0–5 s +18.9 · 10–20 s +22.6 · 25–35 s +17.6 · **45–60 s +7.6 · 1.5–3 daqiqa +7.5 pips**. Bitta aniq soniyaga qarab xulosa qilib boʻlmaydi: 5 soniya farq oʻrtachani ±7 pips oʻzgartiradi (v59 da saytda yozilgan +24.1 — faqat 20 soniya va 2.5 pips xarajat uchun edi; v60 da almashtirildi).

**Spred chegarasi** (tez reja, haqiqiy spred bilan): SL ning ≤8% i — 192 savdo, +17.3 pips; 8–12% — 56 savdo, +30.2; 12–20% — 26 savdo, −4.6; >20% — 18 savdo, −31.9. Shuning uchun chegara 12%.

**Tegilmagan vaqt hal qiladi** (tez reja, keyingi sham ochilishida kirish, haqiqiy spred):

| Oxirgi tegishdan beri | 2024–2026, pips | 2010–2023, R ning % i |
| --- | --- | --- |
| < 1 soat | −6.8 | −1.1 |
| 1–4 soat | −7.8 | −1.6 |
| 4–24 soat | +5.7 | −1.7 |
| 24–72 soat | +28.1 | +22.5 |
| > 72 soat | +20.0 | +32.1 |

Faqat M1 shamlar bilan (S5 siz, kirish keyingi daqiqa ochilishida): 249 savdo, 71.5% foydada, +22.8 pips (t 2.6) — S5 dagi natijaga yaqin.

**Mustaqil davr (2010–2023, M5, pipslar R ga masshtablangan):** 459 savdo, 67.3% foydada, +28.6% R (t 4.6); **14 yilning har birida oʻrtacha natija musbat**.
**Tasodifiy panjara:** $100 qadamli panjara 5 dollardan 20 marta siljitildi — haqiqiy $100 darajalar ikkala davrda ham 1-oʻrinda (2024–26: +22.8, keyingisi +5.9; 2010–23: +28.6, keyingisi +11.0).

## 3. Zaif tomonlari
- Yarim yillar (tez reja): 2024-I +6.4, 2024-II −0.6, 2025-I −2.1, 2025-II +35.1, 2026-I +30.6, 2026-II +19.3 pips. **2024–2026 dagi foydaning deyarli hammasi 2025-yil iyulidan beri.**
- 33 oydan 19 tasi foydali, eng yomoni 2026-fevral −284 pips; eng katta pasayish 431 pips, ketma-ket zarar 3 ta.
- Trend filtri 2010–2023 da yordam bermadi, shuning uchun qoʻshilmagan. «Hammasini +10 pips da yopish»: 88.8% yutuq, lekin −2.1 pips.
- Jonli natija yomonroq boʻlishi mumkin: sirpanish, yangilik, kech kirish.

## 4. Amalda
2026-yilda haftasiga oʻrtacha 2.8 ta signal (0–8). Narx darajaga ≤100 pips yaqinlashganda oldindan xabar — haftasiga ≈3.8 ta, 74% i 4 soat ichida kesilgan, median 16 daqiqa oldin.
Taqqoslash, 2026-yil: $100 darajalar — 145 savdo, jami ≈+3 700 pips; zonaga qaytish (oddiy signal) — 733 savdo, jami +81 pips.

## Skript
`node research/rounds/rounds.js m1.json s5.json` va `node research/rounds/rounds.js m5_2010_2023.json old` — shu jadvallarni qayta hisoblaydi (fayl tartibi `research/quick` dagidek). Skript SL 30 pips boʻlgan 4 savdoni ham oladi: 252 savdo, tez 77.3% va +20.1 pips, muvozanatli 67.1% va +23.9, sabrli 35.7% va +19.4 — saytdagi raqamlar bilan deyarli bir xil. Birlik testlari: `research/rounds_test.js`, robot: `research/robot_test.js`.

Bu — oʻtmish haqidagi hisob, kelajak vaʼdasi emas. Moliyaviy maslahat emas.
