# research/rounds — «76% strategiya» diagnostikasi va $100 darajalar (v59, 2026-dekabr)

Savol (foydalanuvchi): «76% yutadigan strategiyani qoʻshdingmi? Keling, tekshiraylik».

## Maʼlumot
OANDA bid/ask (demo hisob, server `/api/td/page` orqali): M1 2024-01 … 2026-12-23 (1 054 775 sham), M5 2010–2023 (997 314 sham), S5 (5 soniyalik) — har kesilishdan keyingi 4 soat. Shamlar repoga kiritilmagan. Hisob oʻrta narxda, xarajat 2.5 pips; bir sham ichida SL birinchi, qulf keyingi shamdan amal qiladi.

## 1. Birinchi «76%» qoida nega qoʻshilmadi
Har $50 darajani kesish, +20 pips da ⅓ qismi olinib SL kirishga suriladi, SL 100 pips:

| Kirish | Savdo | Foydada | Oʻrtacha |
| --- | --- | --- | --- |
| Aynan daraja narxida | 3 477 | 76.4% | +3.6 pips (t 3.3) |
| 1 daqiqa keyin | | 75% | +0.8 pips (t 0.6) |
| **Tasodifiy narx chiziqlari** | | **76.1%** | **−2.2 pips (t −4)** |

76% kirishdan emas, chiqishdan: nishon yaqin, SL uzoq. Tasodifiy chiziqda ham shuncha yutadi va zarar beradi.

## 2. Nima ishlaydi
Kesilgandan keyingi siljish faqat haqiqiy yaxlit darajalarda bor va **daraja qancha uzoq tegilmagan boʻlsa, shuncha kuchli**: 1 soatdan kam — nolga yaqin, 4 soatdan koʻp — yaxshiroq, 24 soatdan koʻp — eng yaxshi (ikkala davrda ham). $50 li (3 550) darajalarda ustunlik yoʻq.

**Qoida:** kamida 24 soat tegilmagan $100 daraja kesilsa — shu tomonga darhol kirish. SL 1.5×ATR(M15), 30–150 pips; nishon 4R (≤500 pips); eng koʻpi 4 soat; bir vaqtda bitta daraja savdosi, 30 daqiqa tanaffus; juma NY 13:00 dan keyin va bayram oldidan yoʻq.

2024-yanvar … 2026-dekabr, 303 savdo (2024: 38, 2025: 94, 2026: 171), kesilgandan 20 soniya keyin kirish:

| Reja | Foydada | Oʻrtacha | Yutuq / zarar | t |
| --- | --- | --- | --- | --- |
| Tez: +30 → SL +10 | 78.2% | +24.1 pips | +57 / −95 | 3.3 |
| Muvozanatli: +60 → SL +10 | 69.3% | +28.7 pips | +85 / −99 | 3.4 |
| Sabrli: SL surilmaydi | 33.3% | +17.5 pips | +269 / −108 | |
| Hammasi +10 pips da yopilsa | 88.8% | **−2.1 pips** | | |

**Kechikish** (tez reja): 0 s +20.0 · 5 s +16.3 · 10 s +21.7 · 20 s +24.1 · 30 s +24.8 · 45 s +11.6 · 60 s +13.3 · 120 s +5.7 · 180 s +7.4 pips. Demak birinchi 30–60 soniya muhim.

**Mustaqil davr (2010–2023, M5, keyingi sham ochilishida kirish):** 470 savdo, 67% foydada, +0.295R (t 4.7).
**Tasodifiy panjara:** $100 qadamli panjara 5 dollardan 20 marta siljitildi — haqiqiy $100 darajalar ikkala davrda ham 1-oʻrinda.

## 3. Zaif tomonlari
- Yarim yillar (tez reja): 2024-I +1.7, 2024-II +3.2, 2025-I −0.1, 2025-II +41, 2026-I +34, 2026-II +25 pips. **Foydaning deyarli hammasi 2025-yil iyulidan beri** (narx va volatillik oshgan davr).
- 34 oydan 21 tasi foydali, eng yomoni 2026-fevral −705 pips; eng katta pasayish 832 pips, ketma-ket zarar 4 ta.
- OANDA ning haqiqiy spredi bilan (2.5 pips oʻrniga) oʻrtacha +15.3 pips (t 2.1).
- Trend filtri 2010–2023 da yordam bermadi, shuning uchun qoʻshilmagan. SL, qulf, nishon va vaqtni oʻzgartirish natijani +15…+31 pips oraligʻida qoldiradi.
- Qoida shu tarixda tanlangan: jonli natija yomonroq boʻlishi mumkin.

## 4. Amalda
Haftasiga odatda 3 ta signal (2026: 1–10). Narx darajaga ≤100 pips yaqinlashganda oldindan xabar — haftasiga ≈3.8 ta, 74% i 4 soat ichida kesilgan, median 16 daqiqa oldin.
Taqqoslash, 2026-yil: $100 darajalar — 171 savdo, jami +5 147 pips; zonaga qaytish (oddiy signal) — 733 savdo, jami +81 pips.

## Skript
`node research/rounds/rounds.js m1.json [s5.json]` — jadvallarni qayta hisoblash (fayl tartibi `research/quick` dagidek). Birlik testlari: `research/rounds_test.js`, robot: `research/robot_test.js`.

Bu — oʻtmish haqidagi hisob, kelajak vaʼdasi emas. Moliyaviy maslahat emas.
