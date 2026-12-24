# research/day3y — «Kuchli darajalar» strategiyasi (v63–v64, 2026-dekabr)

> **v64 xulosasi: faqat yaxlit $100 darajalar.** Saytning oʻz hisobi (server, S5) turlarga ajratilganda foydaning hammasi $100 darajalardan chiqdi:
>
> | 2024–2026, tez reja, 2.5 pips | Savdo | 8 s | 20 s | 30 s | 60 s | 2 daq | 5 daq | Oldindan order |
> | --- | --- | --- | --- | --- | --- | --- | --- | --- |
> | **$100, ≥24 soat** (saytdagi yakuniy roʻyxat) | 227 | 83.3%, **+31.1** (t 3.5) | +26.5 | +24.9 | +18.5 | +16.7 | +3.4 | 80.6%, +23.5 (t 2.7) |
> | 10 kunlik choʻqqi/tub, ≥24 soat | 104 | 76%, −0.1 | +4.4 | +5.2 | −2.8 | +10.5 | — | 77%, +10.6 (t 1.2) |
>
> Yillar ($100, 8 s): 2024 — 36 savdo, 78%, jami +382 pips; 2025 — 71, 85%, +2 668; 2026 — 120, 84%, +4 018. BUY 116 savdo 75%, oʻrtacha +29; SELL 111 savdo 92%, +33. Eng katta pasayish 785 pips, ketma-ket eng koʻp 3 zarar, 34 oydan 22 tasi foydali, oʻrtacha yutuq +62, zarar −119 pips. Rejalar: b 73.1%, +30.8; p 41.4%, +30.5. Skalping rejasi: 220 savdo, 82.3%, +18.7. +10 pips da yopish: 90%, −2.2; +20: 86%, +0.7; +30: 83%, +4.8; +50: 77%, +11.5; +100: 63%, +18.3.
>
> Mustaqil davr, 2006–2023 (M5, SL/qulf narxga nisbatan, natija $4 000 dagi pipsga keltirilgan, haqiqiy spred ayirilgan): $100 — 482 savdo: keyingi shamda kirish +11.3 (t 1.8), spred SL ning ≤12% i boʻlsa +15.9 (t 2.1), oldindan order +27.8 (t 4.1, 18 yildan 15 tasi foydali); 10 kunlik — 819 savdo: −1.3 / +4.5 / +17.9. Yaʼni 10 kunlik choʻqqi/tubda ustunlik bor, lekin faqat birinchi soniyalarda va ikki barobar kichik: signal oʻqib qoʻlda kiradigan odam uni ololmaydi.
>
> Kod: `TREND.LVL.days` (0 — faqat $100; 10 — 10 kunlik ham). Quyidagi matn v63 dagi birinchi hisob — ikkala tur birga.

Savol (foydalanuvchi): «Day trade sahifasi hech narsa qilmayapti … tashqi manbalardan strategiyalarni yigʻ, oʻrgan va oʻzimizning yangi strategiyamizni yarat … 80% dan koʻproq foyda boʻlsin».

## Maʼlumot
- **OANDA** bid/ask shamlari (demo hisob, server `/api/td/page`): M1 2024-01-01 … 2026-12-23 (1 055 107 ta), M5 2006-03 … 2023-12 (1 269 163 ta, mustaqil tekshiruv), har signal atrofida S5 (5 soniyalik). Shamlar repoga kiritilmagan.
- Kirish — signaldan keyingi haqiqiy narx, xarajat 2.5 pips («sof» ustunlarda OANDA ning oʻsha paytdagi haqiqiy spredi). Bir sham ichida SL birinchi, qulf keyingi shamdan amal qiladi.
- Twelve Data M1 tarixi yorilish strategiyalarida soxta ustunlik beradi (sham yopilishi va keyingi ochilish orasida sakrash) — ishlatilmadi.

## Tashqi manbalardan olingan gʻoyalar va natijasi
| Gʻoya | Manba | Natija (OANDA, xarajatdan keyin) |
| --- | --- | --- |
| Ochilish diapazoni yorilishi (08:45 va 08:20, 09:30, London, Osiyo) | Forex Tester blogi: 208 savdo, 35% yutuq, PF 1.30 | 2024–26 da yaxshi koʻrinadi, 2006–2023 da ≈ 0 — **rad** |
| Anomal kun davomi (kunlik σ dan katta harakat) | Caporale va Plastun, 2021 | kirish paytida maʼlum boʻlgan narx bilan hisoblanganda zarar — **rad** |
| Kun ichi momentum (oxirgi yarim soat) | Baltussen va boshq., 2021 | t ≤ 1.9 — **rad** |
| Bollinger qaytishi, M5 impulsiga ergashish, yangilik sakrashiga ergashish | turli bloglar | zarar yoki t ≤ 1.7 — **rad** |
| Osiyo sessiyasidagi oʻsish: NY 16:50 da BUY, 20:50 da yopish | «overnight drift» adabiyoti | 2024–26: 596 kecha, 73% yutuq, +9.8 pips, lekin kechalik swap (≈5 pips, chorshanba uch baravar) bilan +2.2 (t 0.6); 2006–2022 da ≈ 0 — **rad** |
| Yaxlit narxlar ortidagi stop orderlar | Osler (NY Fed SR125, SR150); Aggarwal va Lucey, 2007 | $100 daraja, 24 soat tegilmagan: **ishlaydi** (v59 da topilgan) |
| N kunlik choʻqqi/tub yorilishi (Donchian) | klassik trend qoidasi | **faqat 24 soatdan beri tegilmagan 10+ kunlik choʻqqi/tubda ishlaydi** — yangi topilma |

87% yutuqli strategiya ham zarar qilishi mumkin (mql5 blogidagi misolda PF 1.00): yuqori foiz oʻzi ustunlik emas, shuning uchun har variantda oʻrtacha foyda va t-qiymat ham koʻrilgan.

## Oʻzimizning strategiya: «Kuchli darajalar»
1. **Daraja** — yaxlit $100 (4 500, 4 600 …) yoki oxirgi 10 savdo kunining eng yuqori / eng past narxi.
2. **Shart** — darajaga kamida 24 soat tegilmagan.
3. **Kirish** — narx darajani kesib oʻtishi bilan shu tomonga, bozor narxida (yoki oldindan qoʻyilgan Buy Stop / Sell Stop).
4. **SL** — 2×ATR(M15), 50–150 pips oraligʻida. **Nishon** — 4×SL, koʻpi bilan 500 pips.
5. **Qulf** — narx +30 pips yurganda SL kirishdan +10 pips ga (sof) suriladi.
6. **Vaqt** — koʻpi bilan 4 soat, NY 16:55 dan kech emas (kunlik tanaffus oldidan yopiladi).
7. **Signal yoʻq**: yakshanba kechasi (NY), NY 16:00–18:05, juma NY 13:00 dan keyin, bayram oldidan, kuchli USD yangiligi atrofida (−60…+30 daqiqa), spred SL ning 12% idan keng boʻlsa. Bir vaqtda bitta savdo, 30 daqiqa tanaffus.

### Natija, 2024-yanvar … 2026-dekabr (S5 yoʻl, yakshanbasiz, bittadan savdo; saytdagi kod — `TREND.tracker` — bilan yakuniy qayta hisob)
| Kirish kechikishi | Savdo | Foydada | Oʻrtacha (2.5 pips) |
| --- | --- | --- | --- |
| **8 soniya** (server tarixi shunday hisoblanadi) | 318 | 80.5% | +20.3 pips (t 3.1; haqiqiy spred bilan +16.3) |
| 20 soniya | ≈318 | 82.0% | +25.4 |
| 30 soniya | ≈318 | 82.1% | +24.0 |
| 60 soniya | ≈318 | 82.1% | +21.3 |
| 2 daqiqa | ≈318 | 80.5% | +14.6 |
| 5 daqiqa | ≈318 | 76.6% | +11.6 |
| Oldindan qoʻyilgan stop order (1 pip sirpanish) | 345 | 80% | +23.5 |

Yillar (8 s): 2024 — 73 savdo, 76.7%, jami +791 pips; 2025 — 102, 82.4%, +3 028; 2026 — 143, 81.1%, +2 642. Jami +6 461 pips. Haftasiga oʻrtacha 2 ta (2026-yilda 3 ta). Skalping rejasi (SL 100, +20 → SL +7.5, nishon +300, 2 soat): 328 savdo, 83.2%, +13.6 pips, jami +4 475.

Hammasini tezroq yopish yomonroq: +10 pips da yopish — 91% yutuq, oʻrtacha 0.0 pips; +20 — 86%, +2.8; +30 — 82%, +5.7; +50 — 74%, +11.1; +100 — 59%, +14.7.

Birinchi hisobdagi 20 soniyalik variantda (yakshanba bilan, 389 savdo): oʻrtacha yutuq +51, oʻrtacha zarar −101 pips, 36 oydan 26 tasi foydali, eng katta pasayish 456 pips, ketma-ket eng koʻp 4 zarar.

Chiqish rejalari: +30→+10: 81–82%, +20…+25; +60→+10: 69–71%, ≈+27; SL surilmaydi: 40–42%, ≈+28 pips. +20→+5: 85%, +22, lekin haqiqiy spred bilan yutuqlarning uchdan biri nolga tushadi — shuning uchun +30→+10 tanlandi.

### Bir xil qoida, boshqa darajalar (2024–2026, kirish keyingi daqiqada, yakshanbasiz)
| Guruh | Savdo | Foydada | Oʻrtacha | t |
| --- | --- | --- | --- | --- |
| **Kuchli darajalar ($100 + 10 kunlik, ≥24 soat)** | 355 | 77% | **+21.0** | 3.3 |
| $100, 24 soat ichida tegilgan | 1 877 | 73% | −0.9 | −0.4 |
| $50 daraja, ≥24 soat | 282 | 71% | +9.4 | 1.2 |
| $50 daraja, 24 soat ichida tegilgan | 2 056 | 73% | +0.8 | 0.4 |
| 10 kunlik choʻqqi/tub, 24 soat ichida tegilgan | 94 | 74% | −0.3 | 0.0 |
| 3–7 kunlik choʻqqi/tub (10 kunlik emas) | 268 | 71% | +2.6 | 0.4 |
| Tasodifiy kirish | 4 000 | 71% | −1.1 | −0.9 |

Yutuq foizi hamma guruhda 71–77% (uni chiqish rejasi beradi), pul esa faqat kuchli darajalarda ishlangan.

### Mustaqil tekshiruv, 2006–2023 (M5, SL = 2×ATR narxning 0.12–0.40% i, qulf 0.27R → 0.1R)
- 1 267 savdo: yalpi +21.8% R (t 6), haqiqiy spreddan keyin +7.5% R (t 2.4); spred SL ning ≤12% i boʻlganlarda (718 savdo) +10.8% R (t 2.8).
- Yoʻnalish kuchi (kirishdan 60 daqiqa keyin): 20 kunlik choʻqqi/tub +5.9 bp (t 5.1), 24 soatdan «yosh» darajalarda ≈ 0, 7 kundan eskisida +12.4 bp (t 4.3). $100 daraja +6.0 bp (t 3.0).
- Yakshanba kechasi: 2006–2023 da −9% R, 2024–26 da deyarli 0 — shuning uchun chiqarib tashlandi.

## Halol xulosa
- «Doim yutadi» degan strategiya yoʻq. Bu qoida oxirgi 3 yilda 100 savdodan ≈ 80 tasini foydada yopgan; 10 oydan 3 tasi zarar bilan tugagan.
- Bitta zarar oʻrtacha ikkita yutuqqa teng: SL qoʻymasdan savdo qilish yoki lotni oshirish butun foydani yoʻqotadi.
- Tarixiy hisobda yangilik filtri yoʻq (eski taqvim saqlanmagan); jonli robot yangilik paytida signal bermaydi, shuning uchun jonli signal biroz kamroq boʻladi.

## Skriptlar
`lib.js`, `gens.js` — brauzer konsolida ishlaydigan tadqiqot funksiyalari (sayt bilan bir xil kelib chiqish: `/api/td/page`). Sayt va serverdagi qoida — `assets/trend.js` (`TREND.LVL`, `TREND.keys`), tarix — `lib/keyhist.js`.

Bu — oʻtmish haqidagi hisob, kelajak vaʼdasi emas. Moliyaviy maslahat emas.
