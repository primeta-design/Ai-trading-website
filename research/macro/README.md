# research/macro — Makro omillar oltinni «hisoblab» beradimi? (v48)

**Savol.** Dollar, real foiz, obligatsiya va xavf (fond bozori) oltin narxini aniq hisoblab beradimi — ya'ni ular bilan ertangi harakatni oldindan topib, qoida qurish mumkinmi?

**Qisqa javob.** Omillar harakatning bir qismini *shu vaqtning oʻzida* tushuntiradi (kunlik ≈ 20%, haftalik ≈ 24%, oylik ≈ 31%), lekin *keyingi* davrni oldindan koʻrmasdan bashorat qilmaydi (R² ≤ 0, spreddan keyin foyda yoʻq). Shuning uchun omillar signal ballga qoʻshilmadi; robot va ball oʻzgarmadi. Bu moliyaviy maslahat emas; Claude savdo qilmaydi.

## Maʼlumot
Twelve Data, kunlik yopilishlar: **XAU/USD** (oltin), **UUP** (dollar indeksi ETF), **TIP** (inflyatsiyaga bogʻlangan obligatsiyalar ETF — real foiz proksisi), **IEF** (7–10 yillik AQSh obligatsiyasi ETF), **SPY** (fond bozori, xavf), **EUR/USD**. Oltin 2007-11-12 … 2026-12-21 (4 807 kun). 2020 dan keyin oltinning NY 16:00 narxi `research/gold` dagi M15 shamlardan olinadi (ETF yopilishi bilan aynan bir vaqt).
Maʼlumot fayllari (`data/*.csv`) **repoga qoʻyilmaydi** — provayder maʼlumoti (`.gitignore`). Natijalar: `out/drivers.json`.

## Sinov qoidalari (natijaga qarashdan oldin yozilgan)
- **Davrlar:** train 2008–2019, validation 2020–2023, final 2024 – 2026-12. Robot setaplari (H) uchun: 2020–23 / 2024 / 2025–26.
- **Bashorat testlari** faqat oʻtmish maʼlumotidan foydalanadi: kengayuvchi oyna (OOS); E testida — oxirgi 500 kun. Kelajakka qarash yoʻq.
- **Xarajat:** aylanma spred $0.4/unsiya — pozitsiya har oʻzgarganda uning yarmi (bir tomonga), narxga nisbatan. **Swap (ushlab turish xarajati) hisobga olinmagan.**
- **Ishonchli t:** White (HC1) xatolari; robot setaplarida bir oy ichidagi setaplar bogʻliq boʻlgani uchun oy boʻyicha klaster t ham beriladi.
- **Koʻp sinov:** bir necha test oilasi (A–H), koʻp variant; bitta «t>2» yagona isbot emas (H da 4 ta tekshiruv: dollar, real foiz, ikkalasi, xavf).

## Natijalar
**A. Bir vaqtda tushuntirish (kunlik daromad ~ UUP + TIP + IEF + SPY).** R² = **0.199** (n = 4 807); train 0.205 / val 0.291 / final 0.173. Koeffitsiyentlar (oltin %, omil +1% ga): UUP −0.79 (t −15.4), TIP +0.42 (t 4.6), IEF +0.17 (t 2.3), SPY +0.02 (t 1.0). NY 16:00 bilan tekislangan 2020–26: R² 0.205 (n = 1 678). Ishonchli faqat dollar va real foiz.

**B. Ertangi kunni bashorat.**

| Tekshiruv | Natija |
| --- | --- |
| In-sample R² | 0.0016 |
| Kengayuvchi oyna OOS R² (19 yil) | **−0.0022** |
| Yoʻnalishni topish | 51.1% (z 1.41, n 4 056) |
| Bashorat ishorasi bilan savdo, spreddan keyin | −0.56 bp/kun (t −0.34); train −1.99 / val +0.71 / final +2.12 |
| NY-tekislangan (2020–26): OOS R² / yoʻnalish / savdo | −0.0228 / 52.2% (z 1.49) / +1.21 bp (t 0.33); val −8.55, final +7.09 bp |

**C. Haftalik va oylik (ustma-ust tushmaydigan).**

| Davr | Bir vaqtda R² (train / val / final) | Keyingi davrni bashorat: in-sample / OOS | Oltinning oʻz-oʻzidan corr |
| --- | --- | --- | --- |
| Haftalik (n 998) | 0.242 (0.279 / 0.382 / 0.126) | 0.014 / **−0.0041** (n 797) | −0.008 (t −0.27) |
| Oylik (n 230) | 0.314 (0.362 / 0.374 / 0.238) | 0.0164 / **−0.0249** (n 169) | −0.058 (t −0.87) |

**D. Trend / momentum (19 yil, kunlik, spreddan keyin).** SMA200 yoki L kunlik daromad ishorasi.

| Qoida | Yiliga | Sharpe | Maks. pasayish | t | Kirish/chiqish |
| --- | --- | --- | --- | --- | --- |
| Ushlab turish | +7.7% | 0.42 | −59.0% | 1.85 | — |
| SMA200, faqat uzun | +6.9% | 0.50 | −37.8% | 2.13 | 136 |
| L63, faqat uzun | +6.4% | 0.47 | −39.6% | 2.05 | 222 |
| L126, faqat uzun | +8.1% | 0.58 | −35.0% | 2.50 | 136 |
| L252, faqat uzun | +5.7% | 0.40 | −47.2% | 1.69 | 112 |
| L126, uzun/qisqa | +8.4% | 0.47 | −43.7% | 2.02 | 136 |
| L21, uzun/qisqa | +0.5% | 0.03 | −98.7% | 0.13 | 475 |

Trend filtri daromadni emas, **pasayishni** kamaytiradi (−59% → −35…−38%) — bu xavfni boshqarish, foyda ustunligi emas. 9 ta variantdan eng yaxshisi tanlansa, natija ortiqcha yaxshi koʻrinadi; SMA200 — oldindan tanlangan standart qoida. 2024–26 dagi kuchli trend final davrni hamma qoidada yaxshi qilib koʻrsatadi.

**E. «Omillar tushuntirmagan» harakat ertasi qaytadimi?** Qoldiq → ertangi oltin: corr −0.021 (t −1.37, n 4 306); omillar bilan izohlangan qism: +0.006 (t 0.4). Hech narsa.

**H. Robot setaplari (3 569 ta, 6.9 yil).**

| Filtr | Mos kelsa | Mos kelmasa | Farq | t / oy klaster t |
| --- | --- | --- | --- | --- |
| Dollar trendi (UUP EMA20/50, BUY ↔ dollar tushmoqda) | −0.011R (n 1 825) | +0.018R (n 1 744) | −0.030R | −0.7 / −0.49 |
| Real foiz trendi (TIP EMA20/50) | +0.047R (n 1 957) | −0.050R (n 1 612) | +0.096R | 2.29 / 1.67 |

Real foiz boʻyicha davrlar: 2020–23 **−0.009R** (t −0.16), 2024 +0.375R (klaster t 3.23), 2025–26 +0.171R (klaster t 1.61). Birinchi davrda yoʻq, 4 ta test ichida bittasi — **isbotlanmagan**; dollar omili ta'sir qilmaydi. Serverda dollar omili hamon faqat yoziladi (ballga qoʻshilmaydi): `lib/brain.js`.

## Xulosa
1. Omillar «nega yurdi» degan savolga qisman javob beradi (20–31%), «ertaga qayerga» degan savolga emas.
2. Oltinning oʻzi ham oʻz-oʻzidan oldindan aytilmaydi (haftalik/oylik corr ≈ 0).
3. Faqat trend filtri xavfni kamaytiradi; bu kunlik qaror, kun ichi robotni oʻzgartirmaydi.
4. Robot setaplariga real foiz filtri: kuzatishda qoldiramiz, ballga qoʻshmaymiz (yangi maʼlumot kelganda qayta tekshiriladi).

## Cheklovlar
- ETF proksilar (UUP, TIP, IEF, SPY) — DXY, TIPS rentabelligi, VIX emas; WGC GRAM kabi modellar koʻproq omil (xavf va momentum koʻrsatkichlari) ishlatadi, shuning uchun ularning tushuntirish ulushi bundan yuqori boʻlishi mumkin. Bir vaqtda tushuntirish ≠ oldindan bilish.
- Oltinning kunlik shami 17:00 NY da yopiladi, ETFlar 16:00 da: 2020 dan oldingi qismda 1 soatlik nomuvofiqlik bor (NY-tekislangan test bilan tekshirildi, xulosa oʻzgarmadi).
- 2024–26 oltin uchun rekord trend yillari: trend qoidalarining final natijasi ortiqcha yaxshi koʻrinadi.
- Swap yoʻq: CFD da uzun pozitsiya har kecha swap toʻlaydi, shuning uchun D dagi yillik foizlar real hisobdagidan yuqori (ushlab turishda ham, filtrda ham).
- Haftalik (797) va oylik (169) OOS namunalari kichik.

## Qanday takrorlash
```
# 1) Maʼlumot (Twelve Data kaliti kerak): time_series, interval=1day, outputsize=5000, symbol = XAU/USD, UUP, TIP, IEF, SPY, EUR/USD
#    → research/macro/data/{xau,uup,tip,ief,spy,eur}_d.csv   (ustunlar: datetime;open;high;low;close[;volume], ';' ajratgich)
# 2) Robot setaplari (6.9 yil) — research/gold/README.md dagi koʻrsatma:
DATA=/yoʻl/gold6 node ../walk_gold.js /tmp/walk_full.json
# 3) Testlar:
cd research/macro && DATA=/yoʻl/gold6 WALK=/tmp/walk_full.json python3 drivers.py      # python3 -I EMAS
```
`python3 -I` ishlatilmasin — skript oʻz papkasidan `common.py` ni import qiladi.
