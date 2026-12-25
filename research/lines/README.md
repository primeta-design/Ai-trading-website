# research/lines — SNR, trend chizigʻi va flat zona ishonchliligini oshiradimi? (v75, 2026-dekabr)

Savol (foydalanuvchi): «Ishonchlilikni tekshiradiganlar orasida SNR, trend chizigʻi (3-tegishida pastga tushadi), flat (qaysi tomonga yorilsa, retest qilib shu yoʻlidan davom etadi) ham bormi?»

## Usul
`research/zone/study.js` bilan bir xil: 24 soat tegilmagan yaxlit daraja ($100, $50, $25/$75) kesiladi, robot rejasi bilan savdo, natija SL ulushida (R), xarajatdan keyin. Belgilar (`assets/lines.js`) faqat kesilguncha yopilgan M15 va H1 shamlaridan.

- 2006–2019: OANDA M5, 1 338 savdo (saytning `/api/td/page` yoʻli orqali brauzerda hisoblangan).
- 2020–2026: `node research/lines/study.js m5.bin m15.bin`, 2 155 savdo (M5 2024–2026 va M15 2020–2026; ikki namunaning 2024–2026 qismi ustma-ust tushadi).

## Natija: belgisi bor va yoʻq savdolar oʻrtachasi farqi
| Belgi | 2006–2019 | 2020–2026 |
| --- | --- | --- |
| Shu tomonda 3+ marta tegilgan butun trend chizigʻi | +0.05R (t 0.5) | +0.13R (t 2.6) |
| Qarshi trend chizigʻi yorilgan (3+ tegish) | −0.05R (t −0.8) | 0.00R (t 0.1) |
| … yorilgandan keyin retest boʻlgan | −0.08R (t −1.2) | −0.07R (t −1.5) |
| Oldinda 3+ tegishli qarshi chiziq (toʻsiq) | +0.02R (t 0.3) | +0.07R (t 1.5) |
| Flat shu tomonga yorilgan | +0.14R (t 2.3) | −0.07R (t −1.7) |
| … va retest boʻlgan | +0.16R (t 2.1) | −0.10R (t −2.0) |
| Darajada kuchli SNR (3+ tegish) | +0.10R (t 1.6) | +0.01R (t 0.3) |
| SNR 4+ tegish | +0.07R (t 1.1) | +0.01R (t 0.2) |

Hech bir belgi ikkala davrda ham ishlamadi: flat va retest 2006–2019 da yordam bergan, 2020–2026 da teskarisi. 16 ta belgi sinalganda bittasining t 2 dan oshishi tasodif bilan ham boʻladi.

Alohida strategiya sifatida (laboratoriya qoidalari, M15, 2020–2026, spred bilan): Support & Resistance −0.18R (10 546 savdo), Trendline Trading −0.17R (3 108), Retest Trading −0.16R (6 466), Range Trading −0.15R (2 512), Breakout Trading −0.17R (9 510).

## Xulosa
SNR, trend chizigʻi va flat grafikda va AI tahlilida koʻrsatiladi, zona tekshiruvida qoʻshimcha maʼlumot sifatida yoziladi, lekin robotning «5 tadan 3 tasi» qoidasiga qoʻshilmadi.
