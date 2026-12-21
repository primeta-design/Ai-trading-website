# research/ — qisqa TP va «aniqlik» tadqiqoti (v40)

Savol: TP ni yaqin qoʻysak (20–50 pips), aniqlik 70% dan oshadimi va foyda keladimi? Qoidalar bitta maʼlumotda tanlanib, oʻsha maʼlumotda baholanmasligi uchun hamma narsa shamma-sham, spreddan keyin sinaldi.

Natijalar va xulosa — asosiy `README.md` dagi «Qisqa TP bilan 70%+ aniqlik» boʻlimida. Bu papkada ularni qayta hisoblash uchun skriptlar bor.

## Maʼlumot
Shamlar repoga kiritilmagan (Twelve Data). `research/data/` ga yoki `DATA=/yoʻl` bilan quyidagi JSON fayllarni qoʻying — har biri `[[vaqt_sek, open, high, low, close], …]`:

| Fayl | Mazmun | Davr (2026) |
| --- | --- | --- |
| `m15H.json`, `m15L.json` | XAUUSD M15 (ikki boʻlak, birlashtiriladi) | 18-may — 18-dek |
| `h1L.json`, `h4L.json` | XAUUSD H1, H4 | shu davr |
| `td_BTC.json`, `td_ETH.json` | BTC/USD, ETH/USD M15 | 26-may — 20-dek |
| `td_EUR.json` | EUR/USD M15 | 15-iyul — 19-dek |

Hafta oxiridagi tekis shamlar `LAB.clean` bilan olib tashlanadi. Narx oʻzgarishi shu davrda: oltin −19%, BTC −38%, ETH −25%, EURUSD −6% (hammasi tushgan — natijalarni baholashda hisobga oling).

## Skriptlar
| Skript | Nima qiladi |
| --- | --- |
| `tp_study.js` | Har TP masofasida (0.3R … 3R) hamma `rr` ga sezgir strategiyalarning savdolarini jamlaydi: TP ga yetish, zararsizlik chegarasi, sof natija → `tpstudy.json` |
| `lab_scan.js` | 4 instrument × strategiyalar × TP masofasi; Benjamini–Hochberg (q = 10%) va jamlangan tekshiruv → `DATA/lab_scan_summary.json` |
| `walk.js SYM` | Robotning oʻz kodi (`LAB.walkIntra`) bilan shamma-sham yurish → `DATA/walk_SYM.json` (savdolar roʻyxati) |
| `summary.js SYM,…` | Yurish natijasi: ball, yoʻnalish, kirish turi, oylar boʻyicha |
| `groups.js` | Yurish natijasidan `assets/lab.js → PRIOR` dalil guruhlari (n, h, s, R, Q, B, Rw, Rl) → `groups.json` |

`groups.json` dagi sakkiz guruh `assets/lab.js` dagi `PRIOR` bilan bir xil boʻlishi kerak (`scalp` va `weak` — v35/v34 tadqiqotidan, bu yerda qayta hisoblanmaydi).

## Metod (qisqacha)
- **Kirish:** keyingi shamning ochilishida; **SL** — strategiyaning oʻz SL i yoki 1.5×ATR; **TP** — `rr` × xavf; vaqt chegarasi 48 sham; bir shamda ikkalasiga tegsa **SL birinchi** (konservativ).
- **Xarajat:** XAUUSD 0.4, EURUSD 0.00014, kripto `narx × 0.0006` (har savdoga, R ga aylantiriladi).
- **«Yetadi»** — narx stopdan oldin TP ga yetgan savdolar ulushi. **«Zararsiz uchun kerak»** — oʻrtacha natija nolga teng boʻlishi uchun shu ulush: `L / (W + L)`, W — gʻalabadagi oʻrtacha R, L — zarardagi oʻrtacha |R|.
- **Statistik tekshiruv:** t-statistika, bir tomonlama p; koʻp strategiya sinalgani uchun Benjamini–Hochberg (q = 10%).

## Cheklovlar
Bitta bozor rejimi (hamma instrument tushgan), 5–7 oy, oltin qoidalari shu maʼlumotda tanlangan (in-sample), spred oʻrtacha qiymat, M15 ichidagi tartib nomaʼlum (SL birinchi deb olingan). Bu — kelajak haqida va'da emas, moliyaviy maslahat emas.

## 6.9 yillik oltin tekshiruvi (v43)
Natijalar — asosiy `README.md` dagi «Oltin: 6.9 yillik halol tekshiruv» boʻlimida. Skriptlar:
| Skript | Nima qiladi |
| --- | --- |
| `walk_gold.js` | Robotning kun ichi dvigatelini (`LAB.walkIntra`) tarixda yurgizadi. Kirish: `M15.json`, `H1.json`, `H4.json` (UTC). `DATA=/yoʻl node research/walk_gold.js chiqish.json [boshlanish] [tugash]` (6.9 yil ≈ 6–7 daqiqa) |
| `walk_scalp.js` | Skalp dvigatelini (`LAB.walkScalp`) M1 oynada yurgizadi (`m1.json` + `M15.json`) |
| `mkprior.js` | Yurish fayllaridan `PRIOR` raqamlarini hisoblaydi (spreddan keyin; limit buy uchun ask tegishi sharti) |
| `audit_lookahead.js` | Detektorlarni oldinga qarashga tekshiradi (sintetik qator, 3 soniya): kelajakni buzish va kirish shami yopilishini surish |
Twelve Data vaqt belgisi Sidney vaqtida keladi (`Australia/Sydney`); UTC ga oʻtkazib saqlang.

## Daraja reaksiyasi: Fibonachchi / SNR / yaxlit narx (v45)
Natijalar — asosiy `README.md` dagi «Signal kam va ishonchsiz — nega?» boʻlimida. Maʼlumot: `M15.json`, `H1.json`, `H4.json` (`[t,o,h,l,c]`, UTC soniya, oltin 2020-01-24 … 2026-12-18; repoda yoʻq — katta). Hamma skript `DATA=/yoʻl` oladi, chiqish `OUT` (standart `DATA/out`; `ev.bin` ≈90 MB — repoga qoʻshmang).
| Skript | Nima qiladi |
| --- | --- |
| `levels_test.js` | `assets/levels.js` testi: sintetik qatorlar (oyoqlar, Fib/uzaytma tegilgan-tegilmagan, zonalar, `reasons`, oldinga qaramaslik) + `node research/levels_test.js /yoʻl/gold6` bilan haqiqiy maʼlumot (42 tekshiruv) |
| `levels/events.js` | 608 344 «birinchi tegish» hodisasi: qaytdi/oʻtib ketdi, reaksiya hajmi, 8 xil SL/TP natijasi; `ev.bin` yozadi (≈1 daqiqa) |
| `levels/stat.js` | `ev.bin` dan jadval (`assets/levels.js` dagi `STAT`): daraja turi boʻyicha qaytish ulushi, kun boʻyicha klaster bootstrap 95% oraligʻi, tasodifiy chiziq nazorati |
| `levels/oos.js` | 3 616 (guruh × SL/TP) kombinatsiya: <2024 da tanlab, 2024–2026-05 va undan keyin tekshirish (koʻp sinash tasodifini koʻrsatadi) |
| `levels/setups.js`, `levels/setups_ana.js` | Tarixiy Day setaplar (`walk_gold.js` chiqishi) uchun kirishdagi daraja belgilari va ularning natijaga taʼsiri (TP1 %, oʻrtacha R, 3 davr) |
| `levels/freq.js` | Takrorsiz setap soni (haftasiga) va natija, bal boʻyicha |
Cheklov: bitta instrument (oltin) va bitta oʻsish davri; «qaytish» 1 ATR mezonida; koʻp sinashda tasodifiy «topilmalar» chiqadi — shuning uchun tasdiqlanmagan hech narsa signalga ball qoʻshmaydi.

## Oltin harakati: «yashirin algoritm» bormi? (v47)
Papka: `research/gold/` — vaqt qonuniyati («kechasi uzun», Osiyo/London/NY bloklari, 15 daqiqalik slotlar, volatillik soati), 10 ta oldindan belgilangan gipoteza, Judas, breakout, momentum, hafta oxiri gap, FOMC, kunlik trend va robot setaplari — hammasi spreddan keyin, train/val/final boʻyicha. Natijalar va qayta hisoblash — `research/gold/README.md`; sayt kartasi — `assets/goldrep.js`.
