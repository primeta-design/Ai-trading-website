# research/gold — «Oltin narxini nima harakatlantiradi? Yashirin algoritm bormi?» (v47)

**Savol.** Oltin grafigi tasodifiy yurmaydi: uni kimdir yoki nimadir harakatlantiradi. Shu «algoritm»ni topib, unga asoslangan, aniq ishlaydigan strategiya qurish mumkinmi?

**Qisqa javob.** Yashirin, har safar ishlaydigan algoritm topilmadi. Narxni makro omillar (real foiz, dollar, xavf, momentum), markaziy banklar va Osiyo/Gʻarb oqimlari, avtomatik fyuchers savdosi harakatlantiradi. Bashorat qilinadigan yagona narsa — **harakat soati** (volatillik), yoʻnalish emas. 6.9 yillik M15 tarixda 13 ta gʻoya spreddan keyin, oldindan belgilangan davrlarda sinaldi: **hech biri isbotlanmadi**. Yagona barqarorga oʻxshash qonuniyat — «kechasi uzun» (NY yopilishi → 08:00 NY), spreddan keyin ≈ +4 bp, swapdan keyin kamayadi, soʻnggi 63 kechada ishlamadi.

Bu moliyaviy maslahat emas; kelajak haqida va'da emas.

## Sinov qoidalari (davrlar va xarajat natijaga qarashdan oldin belgilangan)
- **Maʼlumot:** XAUUSD M15, 2020-01-24 … 2026-12-18 (162 838 sham, UTC). Savdo kuni — NY 18:00 dan 17:00 gacha; 1 653 yaroqli sessiya.
- **Davrlar:** train 2020–2023, validation 2024, final 2025 – 2026-12-18. Baholash mezoni: qoida spreddan keyin uch davrda ham va yillarning koʻpida plyus boʻlishi kerak; bitta davrda koʻrinib, boshqasida yoʻqolgan narsa «isbotlangan» emas.
- **Xarajat:** aylanma spred $0.4/unsiya (oʻrtacha ≈ 1.77 bp: 2020 da 2.25 bp, 2026 da 0.92 bp). Swap stresi: yiliga 3 / 5 / 7 %.
- **Koʻp sinov ehtiyotkorligi:** permutatsiya p-qiymati; 92 ta 15 daqiqalik slotda |t|>2 tasodifan ≈ 4–5 ta kutiladi (topilgani 9; |t|>3 — 4 ta); post-hoc tanlangan chegaralar «isbot» emas.
- **Chiqarib tashlangan:** martingale, grid, HFT, arbitraj; Claude savdo qilmaydi.

## Natijalar (hammasi spreddan keyin, M15)
| № | Gʻoya | Natija | Xulosa |
| --- | --- | --- | --- |
| 1 | Fibonachchi, SNR, yaxlit narx, kechagi High/Low (v45, `research/levels/`) | 608 344 tegish; qaytish 50.4% (tasodifiy chiziq 47.8%) | Ustunlik yoʻq |
| 2 | Robotning Day setaplari (`robot.py`) | 3 569 setap, oʻrtacha +0.003R (t 0.15); BUY +0.053R, SELL −0.061R | Ustunlik yoʻq: BUY/SELL farqi — oltin trendi |
| 3 | **Kechasi uzun** (NY yopilishi → 08:00 NY) | yalpi +5.8 bp (t 3.05, ≈ $1.76/unsiya); spreddan keyin **+4.0 bp** (t 2.11), 7 yilning 5 tasida plyus; train +0.8 / val +6.6 / final +8.6; yillik 5% swap bilan +2.1 bp (t 1.13), 7% bilan +1.4 (t 0.74); soʻnggi 63 kecha −4.4 bp | Kichik ustunlik, isbotlanmagan |
| 4 | Osiyo seansi (18:00 → 03:00 NY) | +4.0 bp (t 2.64), 6/7 yil | «Kechasi uzun» bilan bir xil effekt (ustma-ust). v48: rollover dan oʻtmaydigan variant (18:00 ochilishida kirib 08:00 da chiqish, swap yoʻq): yalpi +4.7 bp (t 2.46), spreddan keyin +2.9 bp (t 1.53); ochilishdan 30 daqiqa keyin kirilsa +1.2 bp (t 0.66) |
| 5 | Yopiq bozor sakrashi (tanaffus, dam olish) | train +1.69 bp → keyin ≈ 0 | Yoʻqolgan |
| 6 | 92 ta 15 daqiqalik slot | |t|>2: 9 ta, |t|>3: 4 ta. Uch davrda ham bir xil: 05:15 NY −1.17 bp (≈ −$0.36), 16:45 NY +0.86 bp (+$0.21) | Spred ($0.4) dan oshmaydi |
| 7 | Judas / diapazonni supurib qaytish (FADE) | 874–1 282 savdo, har savdoga −0.19 … −0.42R, 0/7 yil plyus | Zararli |
| 8 | Osiyo / London diapazoni breakout | 1 545–1 575 savdo, oʻrtacha −0.015 … −0.13R; faqat 2025–26 da plyus | Ustunlik yoʻq (trend rejimi) |
| 9 | Momentum / qaytish tarmogʻi (36 sozlama) | 14/36 plyus, t>2 — 0 ta, oʻrtacha t −0.44 | Ustunlik yoʻq |
| 10 | Seansdan seansga davom (Gao–Han–Li–Zhou kabi) — 10 gipoteza | eng yaxshisi +2.5 bp (t 1.2, train manfiy); «birinchi yarim soat → oxirgi» −1.9 bp | Ustunlik yoʻq |
| 11 | Hafta oxiri gap yopilishi | 87 hodisa, +7.6 bp (t 1.35) | Isbotlanmagan (namuna kichik) |
| 12 | FOMC | 55 yigʻilish: 14:00–14:15 NY da harakat 37.5 bp (odatda 6.7 bp); keyingi yoʻnalish t −0.33 / +0.24 | Yoʻnalishda ustunlik yoʻq |
| 13 | Kunlik trend (Donchian 100/50, faqat uzun) | yiliga +11.3%, maks. pasayish −21% (ushlab turish +9.5%, −45%); **faqat 4 ta kirish** | Isbotlanmagan: 6.9 yilda 4 ta savdo |
| 14 | Dollar, real foiz, obligatsiya, xavf → ertangi oltin (v48, `research/macro/`) | 19 yil kunlik: bir vaqtda R² 0.20, ertangi kunni bashorat OOS R² −0.002, yoʻnalish 51.1% (z 1.4), spreddan keyin −0.56 bp/kun | Ustunlik yoʻq |
| 15 | Omillar izohlamagan harakat ertasi qaytadimi (v48) | corr −0.02 (t −1.4) | Ustunlik yoʻq |
| 16 | Kunlik trend filtri SMA200, faqat uzun (v48) | 19 yilda +6.9%/yil (ushlab turish +7.7%), maks. pasayish −38% (−59%), Sharpe 0.50 (0.42); swapsiz | Kichik ustunlik: pasayishni kamaytiradi, daromadni emas |
| 17 | Robot setaplari va dollar trendi (v48) | mos −0.011R / mos emas +0.018R, farq −0.03R (t −0.7) | Ustunlik yoʻq — ballga qoʻshilmadi |
| 18 | Robot setaplari va real foiz trendi (TIP) (v48) | mos +0.047R / mos emas −0.050R, farq +0.10R (t 2.3, oy klaster 1.7); 2020–23 da −0.009R | Isbotlanmagan |

**Volatillik soati** (15 daqiqalik shamning oʻrtacha harakati, bp, NY soati): 08:00–11:00 da ≈ 18–19, 16:00 da ≈ 7.2 — ya'ni ≈ 2.5 barobar. Xarajat (spred) harakat bilan solishtirilganda eng kichik soatlar — faol soatlar.

## Nega «algoritm yoʻq» — manbalar
- World Gold Council GRAM modeli: oltin harakatining ≈ 70% ni toʻrt guruh (iqtisodiy oʻsish, xavf, muqobil xarajat — foiz/valyuta, momentum) tushuntiradi, ≈ 30% tushuntirilmaydi. WGC: Osiyoning dastlabki soatlarida oltin qoʻllab-quvvatlangan, eng katta pasayishlar AQSh soatlarida (2026 yil birinchi yarmida Osiyo +12.97%, Yevropa −1.32%, AQSh −15.08%).
- CFTC: fyuchers hajmining ≈ 80% i avtomatlashtirilgan.
- Osler (NY Fed): stop-loss va take-profit buyurtmalari yaxlit narxlarda toʻplanadi, stop-lossli «narx kaskadlari» mavjud.
- DOJ/CFTC: JPMorgan metall savdochilari 2008–2016 yillarda spoofing qilgani uchun sudlandi (CFTC jarimasi $920 mln): manipulyatsiya boʻlgan, lekin noqonuniy va fosh qilingan; u bugungi narxni oldindan aytib beradigan qoida emas.
- Gao–Han–Li–Zhou (JFE 2018): AQSh indeks ETF uchun birinchi yarim soat — oxirgi yarim soatni bashorat qiladi; oltin M15 da bu spreddan keyin tasdiqlanmadi (10-gʻoya).

## Cheklovlar
- Bitta instrument, 6.9 yil: yilma-yil rejim (2024–25 oʻsish, 2026 tushish) natijani boshqaradi. Uzun pozitsiyalar oʻsish yillarida yutadi — bu drift, signal emas.
- «Kechasi uzun» swap va sessiya chegarasiga sezgir; effekt vaqt oʻtishi bilan kuchaygan (Osiyo ishtiroki), lekin soʻnggi 63 kechada yoʻq. Haqiqiy brokerda spred/swap boshqacha.
- Donchian natijasi 4 ta savdoga tayanadi — bu statistik isbot emas.
- M15 ichidagi tartib nomaʼlum (SL birinchi deb olingan); komissiya va sirpanish alohida hisoblanmagan (momentum tarmogʻida +$0.1 sirpanish olingan).

## Qayta hisoblash
Maʼlumot repoga kiritilmagan: papkada `M15.json`, `H1.json`, `H4.json` — har biri `[[vaqt_sek, open, high, low, close], …]` (UTC). Python 3 + numpy + pandas + scipy. **`python3 -I` ishlatmang** (lokal `common.py` import boʻlmaydi).
```
cd research/gold
DATA=/yoʻl/gold6 python3 time_of_day.py             # vaqt qonuniyati → out/time.json, out/S.pkl
DATA=/yoʻl/gold6 python3 rules.py                    # gipotezalar, Judas, breakout, momentum, gap, FOMC, trend → out/rules.json
DATA=/yoʻl/gold6 node ../walk_gold.js /tmp/walk_full.json
DATA=/yoʻl/gold6 WALK=/tmp/walk_full.json python3 robot.py   # robot setaplari → out/robot.json
python3 make_card.py                                 # → assets/goldrep-data.js (sayt kartasi)
```
`out/*.pkl` — oraliq fayllar (gitda yoʻq). Saytdagi karta — `assets/goldrep.js`, Strategiyalar sahifasida «Oltin harakati».
