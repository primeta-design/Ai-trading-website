# research/zone — daraja tekshiruvi: ICT, SMC, Fibonachchi va boshqalar (v71, 2026-dekabr)

Savol (foydalanuvchi): «Robot eng ishonchli zonani tanlaydimi? Zonani tanlashdan oldin uni hamma strategiya bilan tekshirish kerak: ICT, SMC, Fibonachchi zona ishonchli yoki yoʻqligini koʻrsatadi».

## Tekshiruv (oldindan belgilangan, `assets/zone.js`)
Har daraja beshta strategiya bilan solishtiriladi; faqat daraja kesilguncha yopilgan M15, H1, H4 va D1 shamlaridan.

| Strategiya | Rozi boʻlish sharti |
| --- | --- |
| Trend | D1, H4, H1 da EMA 20/50 shu tomonda — 3 tadan 2 tasi |
| SMC | H1 tuzilmasi (oxirgi BOS/CHoCH), oxirgi 4 soatda M15 BOS, narx orqasida buzilmagan H1 order blok — 2 tasi |
| ICT | ochiq FVG (M15 yoki H1), qarshi likvidlik olingan (M15 sweep), darajada olinmagan likvidlik — 2 tasi |
| Fibonachchi | H1/H4 oyogʻining chizigʻi (0.236–0.786, 1–2.618) darajadan ±0.25 ATR(H1) ichida |
| Eski High/Low | H1/H4 swing, kechagi yoki oʻtgan hafta High/Low — ±0.25 ATR(H1) ichida |

## 1. Robotning oʻz tarixi (226 signal, 2024–2026, S5, xarajatdan keyin)
| Nechta rozi | Signal | Foydada | Oʻrtacha |
| --- | --- | --- | --- |
| 0–2 | 12 | 83% | −2.6 pips |
| 3 | 63 | 75% | +18.2 |
| 4 | 89 | 85% | +33.9 |
| 5 | 62 | 89% | +47.1 |

Chiroyli koʻrinadi, lekin namuna kichik (4–5 va 0–3 farqi t 1.3). Shuning uchun xuddi shu taʼrif oʻzgartirilmasdan mustaqil namunalarda tekshirildi.

## 2. Mustaqil tekshiruv (2 846 kesilish, `study.js`, OANDA M5 2006–2023 va M1 2023-oktabr – 2026)
Oʻrtacha sof natija SL ulushida (R). $50 va $25 larda strategiyaning oʻzi foyda bermaydi — ular faqat «tekshiruv yaxshi va yomon darajani ajratadimi» degan savol uchun.

| Namuna | 0–2 rozi | 3–5 rozi | Farq |
| --- | --- | --- | --- |
| 2006–2023, $100 | 50: 60%, +0.13 | 433: 68%, +0.23 | +0.10 (t 0.6) |
| 2006–2023, $50 | 36: 58%, −0.36 | 395: 65%, −0.02 | +0.34 (t 2.7) |
| 2006–2023, $25/$75 | 58: 50%, −0.16 | 876: 58%, −0.12 | +0.05 (t 0.3) |
| 2023–2026, $100 | 16: 81% | 219: 77% | +0.23 (t 1.1) |
| 2023–2026, $50 | 20: 85% | 256: 71% | −0.04 (t −0.3) |
| 2023–2026, $25/$75 | 35: 57% | 452: 69% | +0.16 (t 1.4) |
| **Birga** | 215 | 2 631 | **+0.14R (t 2.5)** |

Boshqa savollar (hamma namuna birga, farq R da): 4+ rozi +0.07 (t 1.7); **5/5 −0.01 (t −0.2)**; trend +0.02 (0.5); SMC +0.08 (1.4); ICT +0.05 (1.0); Fibonachchi +0.05 (0.9); eski High/Low +0.02 (0.5); kill zone +0.01 (0.2); silver bullet +0.02 (0.5). 2006–2023 yillarda $100 darajalarda 4–5 rozi guruh 0–3 dan yomonroq (t −1.7) — 1-jadvaldagi «qancha koʻp, shuncha yaxshi» takrorlanmadi.

Beshtasi ham rozi, lekin yaxlit $100 boʻlmagan 531 daraja: oʻrtacha ≈ −0.05R — foyda yoʻq.

Boshqa oʻlchamlar bilan (±0.15 … ±0.4 ATR, likvidlik ±0.25 … ±0.6 ATR) «3+ rozi» farqi +0.08 … +0.11R (t 1.2–1.9): belgisi bir xil, kuchi kichik. Davrlar boʻyicha: 6 davrdan 4 tasida musbat, 2 tasida ≈ 0.

## 3. Oldindan koʻrsatish ishonchlimi
226 signalda: kesilishdan 1 soat oldin 3+ boʻlgan 207 darajadan 206 tasi, 4 soat oldin 197 tadan 193 tasi kesilganda ham 3+ qolgan. Demak, sahifada «tasdiqlandi» turgan darajaga orderni oldindan qoʻyish robotning qaroriga mos keladi. Aksincha, 4 soat oldin kuchsiz boʻlgan 29 darajadan 21 tasi narx yaqinlashganda tekshiruvdan oʻtgan.

## Xulosa
- Robot 5 tadan kamida 3 tasi rozi boʻlmagan darajada signal bermaydi (≈6% signal kamayadi, tarixda oʻrtachasi −3 pips edi). Dalil bor, lekin kuchsiz.
- 3, 4 va 5 orasida farq isbotlanmagan: 5/5 kafolat emas. Lot shunga qarab oʻzgartirilmaydi.
- ICT, SMC, Fibonachchi yoki trend yolgʻiz oʻzi ishonchli darajani ajratmaydi; ustunlik — 24 soat tegilmagan yaxlit $100 darajaning oʻzida.

Testlar: `node research/zone_test.js`, robotning toʻsishi — `research/keys_test.js`.
