# v51 — qisqa ushlash: skalp 1 soatgacha, Day trade 4 soatgacha (faqat XAUUSD)

Foydalanuvchi qoidasi: **skalp 10–200 pips, tez kirib tez chiqish; Day trade 30–500 pips, eng koʻpi 3–4 soat; SL 200–300 pips juda katta.** Oltinda 1 pip = $0.10.

## 1. Oldin qanday edi (v50, tarix va jonli qoida bilan)

| | SL (oʻrta / 90%) | TP1 (oʻrta) | Ushlash |
| --- | --- | --- | --- |
| Day, 2026 iyul–dekabr (240 savdo) | 238 / 487 pips | 476 pips | 68% i 4 soatdan, 14% i 1 kundan uzoq |
| Skalp, 2026 iyul–dekabr (128 savdo) | 49 / 91 pips | 65 pips (oxirgi TP 46% ida 200 pipsdan uzoq) | oʻrtacha 54, 34% i 60 daqiqadan uzoq, eng koʻpi 240 daqiqa |

Oltin 2026 oktabr–dekabrda bir tomonga oʻrtacha qancha yurgan (mediana / 90%): 15 daqiqada 28 / 92 pips, 1 soatda 59 / 184, 4 soatda 119 / 368. Demak 476 pipslik TP1 ga 4 soatda deyarli yetib boʻlmaydi — shikoyat toʻgʻri edi.

## 2. Day trade: nima sinaldi

Maʼlumot: M5 (2024-02-26 → 2026-12-18), M15 (2020 → 2026). Hamma joyda 4 soatlik chegara, bir shamda SL ham TP ham boʻlsa — SL, spred ayirilgan.

| Gʻoya | Natija | Qaror |
| --- | --- | --- |
| Eski kirish (M15 OB/BOS, bal ≥75) + SL 1.5×ATR(M15) + 1.5R | 6.9 yil: −0.082R (2020–23 −0.15, 2026 +0.10) | yoʻq |
| Eski kirish, zonaga limit | hamma variantda manfiy | yoʻq |
| M15 impuls → Fibonacci OTE → M5 CHoCH | ≈0 yoki manfiy (100–200 savdo) | yoʻq |
| D1/H4/H1 hamfikr + M5 EMA20 pullback, SL 1.5×ATR, 2R | tanlov davri (2024-11 → 2026-12) +0.090R (t 2.2); **koʻrilmagan davr** (2024-03 → 11) +0.056R | **olindi** |
| D1/H4/H1 hamfikr + 20 sham breakout va RSI 70/30, 2R | tanlov +0.104R (t 2.2); koʻrilmagan +0.088R | **olindi** |
| Xuddi shu triggerlar, hamfikrsiz | ≈0 | yoʻq |
| Hamfikr tomonga tasodifiy vaqtda kirish (nazorat) | +0.06R (t 1.7) | — ustunlikning bir qismi trenddan |

Spred nisbatini hozirgi darajada (3.5% ATR) olsak, koʻrilmagan davrda +0.103R va +0.135R.

### Tanlangan qoida (`assets/trend.js`)

- **Yoʻnalish:** D1, H4, H1 da tugagan shamlar boʻyicha EMA20/EMA50 — uchalasi bir tomonda (3/3).
- **Tasdiq (M5, yopilgan sham):** EMA20 ga qaytib trend tomonga yopilish, yoki oxirgi 20 sham choʻqqisi/pastligini RSI(14) ≥70 / ≤30 bilan buzish.
- **SL** = 1.5×ATR(14, M15), 30–150 pips oraligʻida. **TP** = 1R / 2R / 3R (≤500 pips), 30% / 40% / 30%; TP1 dan keyin SL kirishda, TP2 dan keyin TP1 da.
- **Vaqt:** 4 soatda bozor narxida yopiladi. Bir vaqtda bitta savdo, signallar orasida 30 daqiqa. Spred SL ning 8% idan oshsa yoki juma NY 13:00 dan keyin — yangi savdo yoʻq.

### Natija — saytning haqiqiy dvigateli bilan (`walk_trend.js`, spred $0.25)

| Davr | Savdo | Oʻrtacha |
| --- | --- | --- |
| Hammasi (2024-02 → 2026-12) | 1 643 | **+0.086R** (t 3.0), TP1 48.8%, foydali yopilgan 53.6%, oʻrtacha 110 daqiqa; eng katta pasayish 27.4R, ketma-ket 9 ta zarar |
| 2024 / 2025 / 2026 | 408 / 636 / 599 | +0.067 / +0.130 / +0.052R |
| **2026 iyul–dekabr** | 268 | **+0.030R** — deyarli nol; SL oʻrta 105 pips |

Spred sezgirligi (`out/trend_sweep.json`): $0.15 +0.099R, $0.25 +0.086R, $0.30 +0.061R, $0.40 +0.072R, $0.50 +0.048R. Tasodifiy kirishda TP1 ga 44% yetadi (−0.025R).

### Cheklovlar

- Qoida shu tarixda tanlangan; M15 dagi oʻxshash qoida 2020–2023 yillarda ≈0 yoki biroz manfiy edi — ustunlik kuchli trend davrlariga bogʻliq.
- Oxirgi yarim yil deyarli nol. Daraja «B — umidli», «isbotlangan» emas. Kafolat yoʻq.
- Eski Day (kunlab, SL 146–240 pips) shu davrda +0.084R bergan (1 499 savdo, t 2.0) — yangi qoida foydani **oshirmaydi**, faqat SL ni ikki barobar kichraytiradi va savdoni 4 soatga sigʻdiradi.

## 3. TP yaqinlashsa nima boʻladi (Day signallari, `tpnear.js`)

| TP | Yetadi | Oʻrtacha |
| --- | --- | --- |
| ≈10 pips | 88% | −0.065R (t −9.6) |
| ≈30 pips | 76% | −0.046R |
| ≈50 pips | 66% | −0.028R |
| ≈100 pips (1R) | 48% | +0.013R |
| ≈200 pips (2R) | 24% | +0.067R |
| ≈300 pips (3R) | 14% | +0.123R |

«10 pips kafolat» yoʻq: 88% ga yetadi, lekin qolgan 12% dagi SL foydani yeb, zararga olib chiqadi.

## 4. Skalp: 60 daqiqa, SL ≤60, TP ≤200 pips

Kirish qoidasi oʻzgarmadi (M5 impuls → OTE → M1 CHoCH + v3 filtr). M1 uchun trend triggerlari ham sinaldi (`trig1.js`): spredsiz +0.05…0.08R, spreddan keyin ≈0 — olinmadi.

Saytning haqiqiy dvigateli (`walk_scalp.js`), limit buy uchun ask tegishi sharti bilan (`askfill.js`), spred $0.25:

| Davr | Savdo | TP1 | Oʻrtacha |
| --- | --- | --- | --- |
| 8 ta begona oyna (2023–2026) | 79 | 49% | +0.21R |
| 2026 iyul–sentabr | 50 | 38% | +0.04R |
| 2026 oktabr–dekabr | 66 | 45% | +0.12R |
| **Jami** | **195** | **45%** | **+0.13R (t 1.5)** |

Eski qoida (chegarasiz, 4 soat): 212 savdo, +0.17R, TP1 52%, oʻrtacha 55 daqiqa, eng uzoq TP 1 770 pips. Yangisi: +0.16R (bir xil toʻlish sharti bilan), oʻrtacha 32, eng koʻpi 61 daqiqa, SL ≤60, TP ≤200 pips. Farq shovqin ichida — chegaralar natijani buzmadi.

Bitta TP bilan: 10 pips 82% → −0.04R; 20 pips 68% → −0.04R; 30 pips 58% → −0.04R; 50 pips 48% → +0.07R; 80 pips 29% → +0.10R.

## 5. Boshqa instrumentlar

BTC, ETH, EURUSD da tor SL (1.5×ATR) natijani yomonlashtirdi (−0.08 / −0.13 / −0.23R), 4 soatlik chegaraning oʻzi esa deyarli taʼsir qilmadi. Shuning uchun u yerda SL/TP eskicha, faqat **4 soatlik chegara** (va limit buyruq 2 soat) qoʻshildi.

## 6. Topilgan xato (oldingi tadqiqotlarda)

M1 fayllarining vaqti notoʻgʻri oʻqilgan ekan: iyul–sentabr fayli 1 soatga, sentabr–oktabr fayli 11 soatga surilgan (Twelve Data yorligʻi Sidney vaqtida, bittasi esa allaqachon UTC edi). Narx tuzilmasiga taʼsir qilmaydi, lekin sessiya va «bozor yopiq» filtri notoʻgʻri ishlagan. `data.js` buni tuzatadi: hamma segment M15 bilan 0.001 dan kam farq qiladi. Bu yerdagi skalp raqamlari tuzatilgan maʼlumotda.

## Qayta yurgizish

Shamlar repoda yoʻq (hajmi katta). `DATA` — `research/`, `research51/`, `test/gold6/` papkalari turgan joy.

- `m5merge.js` M5 sahifalarini birlashtiradi · `parity.js` jonli `TREND.build` va tarixiy yurish bir xil signal berishini tekshiradi (12 000 sham, 498/498)
- `walk_trend.js` Day · `walk_scalp.js new|old` skalp · `tpnear.js`, `tp10.js` TP masofasi · `trig.js`, `trig_oos.js`, `trig15.js`, `trend.js` tanlov va koʻrilmagan davr
- Testlar: `research/trend_test.js`, `research/hold_test.js`

Moliyaviy maslahat emas.
