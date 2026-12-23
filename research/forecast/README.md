# Oltin narxini prognoz qilish: nima ishlaydi, nima ishlamaydi (v52)

Savol: sayt kelajakni prognoz qila oladimi va qanchalik aniq? Maʼlumot: XAUUSD M15, 2020-yanvar … 2026-dekabr (162 838 sham). Hamma sinov **koʻrilmagan** davrda: model faqat oldingi shamlarda moslanadi, keyingi oyda tekshiriladi.

| Prognoz | Koʻrilmagan sinov, 2022–2026 | Xulosa |
| --- | --- | --- |
| **Zona** (narx High/Low bilan ham chiqmaydi) | 80% zona: 1 soat 79.7%, 4 soat 79.7%, 24 soat 81.6%; 90% zona: 90.0 / 90.0 / 90.6% (27 796 / 24 018 / 22 844 prognoz) | **Ishlaydi**, har yili 78–86% |
| **Darajaga yetish** (bugungi/kechagi High-Low, yaxlit narx) | ishonchli chaqiriqlar (≥80% yoki ≤20%): 96.6 / 94.0 / 90.9% toʻgʻri; hammasi: 89.0 / 82.6 / 77.7% | **Ishlaydi**, kalibrlash 45° chiziqda |
| **Hozirgi sham yashil/qizil yopilishi** | H4 75.9%, D1 76.4%, W1 77.3%; ishonch ≥80% boʻlganda 92.0 / 95.8 / 94.4% | **Ishlaydi**; sham boshida 62–68%, oxirida 85–99%. Kirish signali emas: sham allaqachon yurgan tomonini saqlaydi |
| **Yoʻnalish** (keyingi soatlar) | 1 soat 51.6%, 4 soat 51.8%, 24 soat 50.8% (52 belgili LightGBM + logistik ham 51–52%) | **Deyarli tanga.** Shuning uchun signal emas |
| Robot signallari (v51 trend) | 1 soat 50.7%, 2 soat 52.4%, 4 soat 55.4% signal tomonda (1 626 signal) | Kichik ustunlik |

## Usul (`assets/forecast.js`)

1. Har M15 shamning haqiqiy diapazoni = **kun vaqti naqshi** (NY soati, 96 katak) × **faollik darajasi**. Daraja — yarim-umri 1 soat, 6 soat, 1 kun, 1 hafta, 1 oy boʻlgan oʻrtachalardan regressiya (HAR), 1 / 4 / 16 / 92 katak uchun alohida, orada chiziqli.
2. Ishonch kengliklari — moslash oynasidagi (~20 000 sham) standartlangan haqiqiy ogʻishlarning kvantillari. Normal taqsimot faraz qilinmaydi.
3. **Yangiliklar:** NFP/CPI/FOMC oynasida oddiy 80% zona faqat 12–36% ushlagan. Koʻpaytirgichlar 2022–23 da oʻlchandi va 2024–26 da tekshirildi: 80% → 80–86%. Yangilikdan keyin qolgan kataklarda koʻpaytirgichning 0.6 darajasi (76–84%).
4. Bayramlar va yopiq soatlar (`LAB.holi`, `FC.isOpen`) hisobga olinadi.

BTC va ETH da 1 va 4 soatlik zona 79–80%, 24 soatlik 70–72% (tarix qisqa edi); EURUSD da qisqa tarix bilan 75 / 70 / 60%. Shuning uchun sahifada har instrumentning **oʻz** 30 kunlik sinovi va jonli natijasi koʻrsatiladi.

## Jonli tekshiruv

`lib/forecast.js` har soat boshida prognozni `fc` jadvaliga yozadi (faqat shu paytgacha yopilgan shamlardan), muddati oʻtgach haqiqiy High/Low/yopilish bilan solishtiradi. Yozilgan natija oʻzgartirilmaydi. Server kech ishga tushsa, oʻtgan soat uchun orqaga prognoz yozilmaydi. Sinov: `node research/forecast_test.js`.

## Fayllar

- `eval5y.js`, `rep.js` — sayt kodi bilan 5 yillik sinov (`out/hist_2022_2026.json` — saytdagi «5 yil» jadvali shundan); `fc.js`, `events.js`, `dirx.js`, `others.js`, `sigreach.js`, `screach.js` (TP ga yetish ehtimoli: Day va skalp signallarida) — yordamchilar.
- `vol*.py`, `cone.py`, `news*.py`, `lvl1.py`, `candle.py`, `model.py` — zona, konus, yangilik, daraja va sham tadqiqoti; `feat.py`, `dir1–4.py`, `sigdir.py` — yoʻnalish.
- Skriptlar mahalliy `/home/claude/research52` va `research51` papkalaridagi shamlarni oʻqiydi (repoda yoʻq).

## Yana bir topilma: 73% tekshiruv yarim shamda

`research/fresh_test.js`: sayt brauzerda ochiq turganda server keshi sham oʻrtasida yangilanardi va robot tugallanmagan shamni yopilgan deb olardi — M5 tekshiruvlarining 73% ida (634 / 864). 22-dekabrdagi #154 SELL (−1.02R) shu xato bilan chiqqan. v52 da tuzatildi.
