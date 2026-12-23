# research/quick — «tez foyda» tadqiqoti (v56, 2026-dekabr)

Savol (foydalanuvchi): «Faqat oltin. Zona oldindan berilsin. Foydani 10 pips boʻlsa ham olaylik. Biz faqat yutqazyapmiz».

## Maʼlumot
- **OANDA** M1 bid/ask shamlari (demo hisob, server `/api/td/page` orqali): 2024-01 … 2026-12, 1 054 447 ta; M5 2010–2023, 998 154 ta; S5 (5 soniyalik) — yorilish gʻoyasini tekshirish uchun. Shamlar repoga kiritilmagan.
- Twelve Data M1 tarixi bu savolga **yaroqsiz** chiqdi: sham yopilishi bilan keyingi ochilish oʻrtasida oʻrtacha 5 pips sakrash bor, natijada «bashorat qilsa boʻladigan» soxta qonuniyat koʻrinadi (IC 0.48). Eski skalp raqamlari (+0.13…+0.21R) shu maʼlumotdan edi.

## Qoida
D1, H4, H1 (EMA20/50) uchalasi bir tomonda → M5 da EMA9/20/50 tartibda, oldingi sham EMA20 ga tegdi, bu sham trend tomonga EMA9 dan nariga yopildi → bozor narxida kirish. SL = 1.5×ATR(M15), 30–150 pips. Bir vaqtda bitta savdo, signallar orasida 30 daqiqa, eng koʻpi 4 soat, nishon 4R (≤500 pips). Xarajat 2.5 pips (oltin spredi). Bir sham ichida SL birinchi, qulf keyingi shamdan amal qiladi (ehtiyotkor hisob).

## Chiqish rejalari (2024-mart … 2026-dekabr, robot qoidasi bilan)
| Reja | Savdo | Foydada | Oʻrtacha | Yutuq / zarar | t |
| --- | --- | --- | --- | --- | --- |
| **Tez (sukut)**: +30 → SL +10 | 1 762 | 69.5% | +2.2 pips (+0.036R) | +36 / −74 | 1.0 |
| **Muvozanatli**: +60 → SL +10 | 1 462 | 58.1% | +5.7 pips (+0.068R) | +69 / −69 | 1.9 |
| **Sabrli**: SL surilmaydi | 1 199 | 38.4% | +8.2 pips (+0.091R) | +149 / −80 | 2.0 |
| Tasodifiy kirish, tez reja | 10 376 | 66.1% | −2.2 pips | | −2.8 |

Tez reja yarim yillar boʻyicha: 2024-I +4.9, 2024-II +0.1, 2025-I +3.8, 2025-II +4.6, 2026-I +3.3, **2026-II −3.4** pips. Yaʼni foyda isbotlanmagan: oylarning taxminan yarmi manfiy.
Qulf yaqinlashtirilsa foiz oshadi, foyda yoʻqoladi: +15→+5: 80%, −0.9 pips; +20→+10: 76%, −0.2 pips; +40→+10: 64%, +3.8 pips.

## «Har safar 10 pips olib yopish»
Bir xil signallar, hammasi +N pips da yopiladi: +5 — 90%, −2.6 pips; **+10 — 85%, −2.8 pips (t −3.8)**; +20 — 77%, −2.3; +30 — 71%, −1.8; +50 — 62%, −0.4; +100 — 50%, +2.8. Zarar oʻrtacha −73 pips: 100 savdoda 85 × 10 − 15 × 73 = −245 pips.

## Olib tashlangan
- **Yorilishda kirish** (`mom`: 20 sham choʻqqisi + RSI 70/30): 2010–2023 da ustunlik yoʻq, 14–23-dekabr 2026 da 6 tadan 6 tasi zarar (−642 pips).
- **Skalping**: 2025-iyul … 2026-dekabr, 497 mustaqil savdo: TP1 42% (tasodifiy 44%), −0.06R, −3 pips. Signallar oʻchirildi.

## Sinalib, qoʻshilmagan
- (v59 da toʻliq qayta tekshirildi: `research/rounds`) $50 yaxlit narx, kechagi High/Low, Osiyo va London diapazoni yorilishi: M1 da +6 pips/savdo va 76% yutuq koʻringan edi, lekin 5 soniyalik shamlarda tekshirilganda ustunlik yorilishning birinchi 5 soniyasida ekani chiqdi — real toʻldirishda −0.5 … −3 pips.
- Vaqt bilan chiqish (20–120 daqiqa), kichikroq/kattaroq SL (1–2 ATR), soat filtri, qisman yopish — natijani barqaror yaxshilamadi.
- 5–60 daqiqalik yoʻnalishni model bilan bashorat qilish: IC 0.01–0.03 — spredni qoplamaydi.

## Zona xabari
Narx zonaga SL ning ⅓ qismidan yaqin kelganda, bir tomonga soatiga bitta: 2026-yilda kuniga oʻrtacha 3.3 ta, yarmi 60 daqiqa ichida signalga aylangan (median 20 daqiqa).

## Skript
`quick.js` — shu jadvallarni qayta hisoblash: `node research/quick/quick.js m1.json`, bu yerda fayl `[[t, bo, bh, bl, bc, so, sh, sl], …]` (bid OHLC va ask−bid, 1/1000 $; `/api/td/page` javobi ham shu tartibda).

Bu — oʻtmish haqidagi hisob, kelajak vaʼdasi emas. Moliyaviy maslahat emas.
