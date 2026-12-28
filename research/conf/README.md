# research/conf — skalping tasdiqlari foizni oshiradimi? (v82, 2026-dekabr)

Savol (foydalanuvchi): «Tasdiq bormi BUY yoki SELL ga? Skalping-chi? Hammasini tekshirib, tasdiqlarni olib, necha foiz aniqligini ayt».

## Usul
Saytning oʻz tekshiruvi (`lib/conf.js`) tarixda aynan jonlidagidek yurgizildi: har M15 yopilishida faqat shu paytgacha yopilgan shamlar beriladi, keyin ikkala tomonga savdo ochiladi.

- Shamlar: Twelve Data, M5 va M15, 2024-mart – 2026-dekabr, 59 326 vaqt × 2 tomon = 118 652 savdo. Taqiqlangan soatlar (NY 16:00–18:05) kirmagan.
- Kirish — keyingi M5 ochilishi. SL va nishon teng: 0.75 ATR(H1), 50–150 pips (oʻrtacha 89). Eng koʻpi 2 soat, spred 3 pips. Bitta shamda SL ham, nishon ham boʻlsa — SL. Kirish oxirgi yopilish narxida olinsa ham natija shu (farq ≤0.4%).
- «Kerak» — oʻrtacha yutuq va zararga qarab, zarar qilmaslik uchun kerak boʻlgan foiz. ± — 95% xato, kunlar boʻyicha guruhlangan.

| Tekshiruv | Oʻtish sharti (BUY uchun; SELL — teskarisi) |
| --- | --- |
| Kuchli zona | oxirgi bir soatning tubida 9 strategiyadan 5+ tasi rozi, narx undan 0.6 ATR(H1) dan uzoqlashmagan |
| M15 yopilishi | oxirgi yopilgan M15 sham yashil va yuqori 40% ida yopilgan |
| Sweep | oxirgi 4 ta M15 yoki 2 ta H1 shamda oldingi tub ostiga tushib qaytgan |
| M5 burilishi | oxirgi bir soatda M5 tuzilmasi yuqoriga yorilgan (BOS/CHoCH) |
| Trend | M15, H1, H4, D1 da EMA 20/50 — 4 tadan 3+ tasi yuqoriga |
| Indikatorlar | H1 da 13 indikatordan yuqorini koʻrsatayotgani kamida 5 taga koʻp |
| Vaqt | NY 03:00–12:00 va 60 daqiqa ichida kuchli yangilik yoʻq (tarixda faqat vaqt tekshirilgan) |

## Natija
| Tasdiqlar soni | Savdo | Foydada | Kerak | Oʻrtacha |
| --- | --- | --- | --- | --- |
| 0 | 5 497 | 47.2% ±2.1 | 50.9% | −0.055R |
| 1 | 19 666 | 46.6% ±1.0 | 50.3% | −0.056R |
| 2 | 33 342 | 47.1% ±0.6 | 50.2% | −0.047R |
| 3 | 33 223 | 47.8% ±0.7 | 49.9% | −0.033R |
| 4 | 19 860 | 48.0% ±1.0 | 50.0% | −0.034R |
| 5 | 6 335 | 47.6% ±1.9 | 49.8% | −0.037R |
| 6–7 | 729 | 48.6% ±4.7 | 49.4% | −0.013R |

**Tasdiq koʻpaysa ham foiz oshmaydi.** Alohida olinganda zona, M15 yopilishi, sweep, M5 burilishi va vaqt hech narsa qoʻshmagan (farq 1% dan kam). Faqat trend taʼsir qilgan:

| 4 taymfreymdan shu tomonda | Savdo | Foydada | Kerak | Oʻrtacha |
| --- | --- | --- | --- | --- |
| 0 (trendga butunlay qarshi) | 19 998 | 44.3% ±1.6 | 51.0% | −0.105R |
| 1 | 24 438 | 47.3% ±1.4 | 49.4% | −0.033R |
| 2 | 29 780 | 47.6% ±0.3 | 50.2% | −0.041R |
| 3 | 24 438 | 47.0% ±1.4 | 50.2% | −0.049R |
| 4 (hammasi shu tomonda) | 19 998 | 50.7% ±1.6 | 49.6% | +0.016R |

Yaʼni eng yaxshi holat ham faqat zararsiz chegarada. Bu ham barqaror emas: 2020-yil – 2024-fevral (faqat M15, 162 734 savdo) da 0 va 4 orasida farq deyarli yoʻq — 44.3% va 44.9%, kerak ≈51%.

- Kichik nishon (SL ning uchdan biri): 67.3% foydada, lekin 71.8% kerak. Yuqori foiz oʻzi ustunlik emas.
- Hamma belgidan tuzilgan model (32 ta belgi, har 3 oyda faqat oʻtgan maʼlumotdan qayta oʻqitilgan) ham sinovda foyda bermadi: eng ishongan 5% ida 48.3% (kerak 50.6%).
- Robot qoidasi (24 soat tegilmagan $100 daraja yorilishi) — 220 savdo, 82% foydada, kerak ≈69% (`research/scalp3y`, `research/day3y`; oʻrtacha zarar ≈100 pips deb olingan). Qoida shu tarixda tanlangan, haqiqiy natija pastroq boʻlishi mumkin.

## Saytda
AI sahifasida skalping, «tasdiq bormi», «BUY yoki SELL», «necha foiz» savoliga jadval chiqadi: tasdiqlar soni, shunday holatlar (trend va qolgan tasdiqlar soni bir xil) tarixda necha foiz foydada yopilgani va nechta kerakligi, 7 tekshiruv, solishtirish uchun boshqa holatlar. Raqamlarni Claude emas, sayt hisoblaydi (`lib/conf.json`). Robot signaliga taʼsir qilmaydi.

## Skript
`node research/conf/study.js scan M5.bin M15.bin out0.json 0 2` (ikkinchi qism: `out1.json 1 2`), keyin `node research/conf/study.js table out0.json out1.json write`. Testlar: `node research/conf_test.js`.

Bu — oʻtmish haqidagi hisob, kelajak vaʼdasi emas. Moliyaviy maslahat emas.
