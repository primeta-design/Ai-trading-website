# research/scalp3y — skalping qoidasining 3 yillik tekshiruvi (v62, 2026-dekabr)

Savol (foydalanuvchi): «Skalping sahifasida shu sahifa beradigan signallar jadvali boʻlsin … 76% strategiyani tekshiraylik».

## Maʼlumot va usul
OANDA demo hisobi, bid/ask: M1 2024-01-01 … 2026-12-23 (211 sahifa, ≈1.05 mln sham) va har signal atrofidagi S5 (1 269 ta oyna). Hisob saytning oʻz kodi (`lib/sc.js` qoidasi) bilan serverda bir marta yurgizilgan (`scan.js`), yigʻindilar — `result.json`. Hisob oʻrta narxda, 2.5 pips spred ayirilgan; «haqiqiy spred» — OANDA ning shu paytdagi spredi. Bir sham ichida SL birinchi, qulf keyingi shamdan.

**Qoida (b):** daraja kesilsa shu tomonga kirish, SL 100 pips, +20 pips da SL → +7.5 pips (5 pips sof qulf), nishon +300, eng koʻpi 120 daqiqa.

## 1. Har $50 darajada (hamma signal ketma-ket, kirish keyingi M1 ochilishida, 0–60 s)
| Daraja oldin necha vaqt tegilmagan | Savdo | Foydada | Oʻrtacha | Jami |
| --- | --- | --- | --- | --- |
| < 1 soat | 4 178 | 74.0% | −3.3 (t −2.6) | −13 671 |
| 1–4 soat | 779 | 72.1% | −5.9 (t −2.2) | −4 621 |
| 4–12 soat | 389 | 77.1% | −0.5 | −189 |
| 12–24 soat | 161 | 72.0% | +1.7 | +269 |
| 24–72 soat | 200 | 69.5% | −1.9 | −375 |
| > 72 soat | 352 | 76.1% | +8.1 (t 1.7) | +2 840 |
| **Hammasi** | **6 059** | **73.9%** | **−2.6 (t −2.5)** | **−15 747** |

Yil boʻyicha: 2024 −1 106, 2025 −823, 2026 −13 817 pips. OANDA ning haqiqiy spredi bilan oʻrtacha −7.1 pips (t −6.9). Yaʼni 74% yutadigan qoida zarar beradi.

## 2. Daraja turi boʻyicha (kirish kesilgandan 8 s keyin, S5)
| Daraja | Savdo | Foydada | Oʻrtacha | Haqiqiy spred bilan |
| --- | --- | --- | --- | --- |
| **⭐ $100, ≥24 soat** | **262** | **82.8%** | **+16.0 (t 3.0)** | +12.1 (t 2.3) |
| $50 ($100 emas), ≥24 soat | 277 | 80.9% | +2.5 (t 0.6) | −1.3 |
| $100, 4–24 soat | 286 | 76.9% | +0.9 | −3.4 |
| $50, 4–24 soat | 260 | 79.6% | −7.5 (t −2.2) | −11.2 |

⭐ yillar boʻyicha: 2024 — 45 savdo, 75.6%, +2.1; 2025 — 81, 84.0%, +21.5; 2026 — 136, 84.6%, +17.3. **2024-yilda ustunlik deyarli yoʻq.**
**Kechikish (⭐):** 8 s +16.0 (82.8%) · 30 s +9.1 (80.8%) · 60 s +8.9 (79.5%).

## 3. Chiqish rejalari (⭐, 262 savdo)
| Reja | Foydada | Oʻrtacha | t |
| --- | --- | --- | --- |
| b: +20 → SL +7.5, SL 100 (saytda) | 82.8% | +16.0 | 3.0 |
| a: +20 da ⅓ yopiladi, SL → kirish (birinchi sinov) | 82.4% | +11.1 | 2.5 |
| c: +30 → SL +12.5 | 80.5% | +17.6 | 3.2 |
| d: +40 → SL +12.5 | 76.7% | +19.4 | 3.2 |
| e: b, lekin SL 60 | 76.3% | +14.3 | 2.8 |
| n: qulfsiz | 46.2% | +25.3 | 2.8 |

Foydalanuvchi yuqori foiz soʻragani uchun «b» qoldirildi; bu tanlov natijaga qarab optimallashtirilmagan (qoida oldindan bor edi).

## Xulosa
Foyda daraja tanlashdan keladi, chiqishdan emas: shu qoida har $50 darajada zarar, faqat uzoq tegilmagan $100 darajada foyda beradi. Bu `research/rounds` dagi xulosani boshqa chiqish qoidasi bilan mustaqil takrorlaydi. «Oltin signali» sahifasi shu darajalarda boshqa reja bilan (SL 1.5×ATR, 4 soatgacha) ishlaydi — oʻrtacha koʻproq olgan.

## Skript
`node research/scalp3y/table.js` — jadvallarni `result.json` dan chiqaradi. `scan.js` — toʻliq hisob (`make({db, oanda, LAB}).start()`, OANDA tokeni bor serverda). Testlar: `node research/sclong_test.js`.

Bu — oʻtmish haqidagi hisob, kelajak vaʼdasi emas. Moliyaviy maslahat emas.
