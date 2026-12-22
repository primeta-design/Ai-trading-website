# Oltin (XAUUSD) qoʻllanma: gʻoyalar sinovi (v50)

Soʻrov: «day trade — TP ga kelishi aniq boʻlgan, xavfi kichik holatlar; skalping — tez kirib tez chiqish; top-down (D1/H4/H1 bir tomonga, M15 da BOS, golden zonadan qaytish, tasdiq), order block, SNR, chiziq ostida/ustida yopilish, trend liniya, retest, engulfing + Fibo (0.5 → 1.272/1.618), «3 ta sabab topsang — kir». Hammasini oʻrganib, day trade 100%, skalp 90–95% ishlaydigan qilish.»

Bu hujjat — shu gʻoyalarning **tarixiy sinovi** va ularning saytdagi oʻrni. Moliyaviy maslahat emas.

## Qisqa xulosa (halol)

1. **90–100% (yoki 100% day trade) — hech bir qoida bermadi, bermaydi ham.** Oʻrtacha savdoda urish foizi va TP masofasi bir-biriga bogʻliq: TP yaqin boʻlsa urish foizi oshadi, lekin zararsizlik chegarasi ham oshadi (quyida).
2. **Sinalgan 10 ta gʻoyadan birortasi spreddan keyin foyda bermadi.** Tasodifiy nazoratdan statistik ahamiyatli yaxshi chiqqanlari: D1/H4/H1 hamfikrligi (EMA 20/50) va «3 sabab» sanogʻi (har sabab ≈ +0.03R) — lekin ikkalasi ham spreddan keyin manfiy.
3. **Hamfikrlik foydasi asosan 2024–26 (oltin koʻtarilgan yillar)**da: 2020–23 da deyarli yoʻq (+0.02R, t = 0.9). Trendga bogʻliq, doimiy qonuniyat deb boʻlmaydi.
4. **Engulfing + Fibo (0.5 → 1.272/1.618)** M15 da tasodifiy vaqtdagi kirishdan **yomonroq** chiqdi (t = −5.0).
5. **Skalp «TP1 ga 60 daqiqada yetmasa chiq» qoidasi** foyda bermaydi (−0.015R/savdo, t = −0.5), lekin 2 soatdan uzoq ushlanishni 18 dan 6 taga tushiradi. Siz aytgan «skalp 1 soatgacha» qoidasi sifatida saytda yoqilgan (faqat yangi setaplarga).
6. Saytga **foydani kafolatlovchi** emas, **sifat filtri va halol maʼlumot** qoʻshildi: Top-down paneli, «sabablar» sanogʻi, «Oltin qoʻllanma» kartasi.

## Matematika: nega «aniq TP» va «yuqori foiz» birga boʻlmaydi

Zararsizlik (break-even) urish foizi = 1 / (1 + R), bunda R = TP masofasi / SL masofasi (spredni qoʻshib). TP yaqinlashsa R kichrayadi — kerakli foiz oshadi. Oltin M1/M15 tarixida (v40, spred hisobga olingan):

| TP masofasi | Haqiqiy urish | Zararsizlik uchun kerak |
| --- | --- | --- |
| 0.3R | 72.0% | 79.8% |
| 0.5R | 63.4% | 68.9% |
| 1R | 48.1% | 50.8% |
| 2R | 30.3% | 31.7% |
| 3R | 20.7% | 21.2% |

Hamma joyda haqiqiy foiz zararsizlikdan past. Yaqin TP «koʻp yutish» hissini beradi, lekin kam yutuqlar bitta SL bilan yoʻqoladi.

## Usul

- Maʼlumot: XAUUSD M15, **162 838 sham, 2020-01-23 → 2026-12-17 (6.9 yil)**; H1/H4 shundan yigʻilgan. Skalp uchun M1: 2026-yil iyul, sentyabr va 10-oktyabr — 19-dekabr (jami 5.5 oy).
- Spred: har kirishga **$0.40** (skalp sinovida $0.25), savdo yopilganda R dan ayriladi. Spredsiz natija alohida koʻrsatiladi.
- Faqat **tugagan** yuqori taymfreym shamlari ishlatiladi (kelajakni koʻrish yoʻq).
- Har gʻoya **tasodifiy nazorat** bilan solishtiriladi: tasodifiy chiziqlar, tasodifiy vaqtdagi kirishlar. t — kun boʻyicha klasterlangan standart xato bilan.
- Natija — R (SL birligi) da, TP 1.5R yoki gʻoya oʻz nishoni; 48 sham (M15) ushlash.

## Gʻoyalar va natijalar

| Gʻoya | Natija (spreddan keyin) | Hukm |
| --- | --- | --- |
| **D1/H4/H1 hamfikrligi** (EMA 20/50), 81 240 kirish | 3/3 mos: urish 40.1%, **−0.062R**; 0/3: 35.7%, −0.176R; farq **+0.113R (t = 5.3)**. 2020–23: +0.02R (t = 0.9); 2024–26: +0.126R (t = 5.1). Spredsiz: 3/3 **+0.052R**. Zararsizlik ≈ $0.20–0.25 spred | Kichik ustunlik, foyda yoʻq |
| Xuddi shu, **robotning oʻz 3 569 setapida** | Hammasi +0.003R (t = 0.1). 3/3 mos: +0.042R, qolgani −0.024R (farq +0.066, t = 1.2); 2020–23 da −0.08R, 2024–26 da +0.17R | Isbotlanmagan |
| Hamfikrlik **tuzilma (BOS)** boʻyicha | Farq +0.025R (t = 1.1) | Ustunligi yoʻq |
| **Malay SNR** (H1/H4 yopilish choʻqqi/pastliklari; 26 519 daraja, 101 579 tegish) | Fresh daraja: H1 tasodifiy chiziqdan −0.030R (t = −1.5), H4 −0.018R; unfresh −0.034R (t = −1.7) | Ustunligi yoʻq |
| **Yopilishdan keyin retest** (SBR/RBS) | H1: −0.26R (7 941 ta), tasodifiy chiziqdan −0.030R (t = −1.3) | Ustunligi yoʻq |
| **Daraja ustida yopilish — davom** (breakout) | H1: −0.120R, tasodifiy chiziqdan +0.029R yaxshi (t = 1.6; 7 yilning 6 tasida) — lekin oʻzi manfiy | Isbotlanmagan |
| **Engulfing + Fibo 0.5 → 1.272 / 1.618** (limit) | M15: TP 1.272 — urish 38.4% (zararsizlik 40.6%), −0.315R, tasodifiy vaqtdan **−0.068R (t = −5.0)**; TP 1.618 — 31.5% (32.2%), −0.044R. H1: farq ≈ 0 | Zararli |
| **«3 sabab»** (top-down, daraja, kill zone, OTE, likvidlik olinishi; 18 714 engulfing/pin kirish) | Sabablar soni 0…4: −0.224, −0.191, −0.180, −0.127, −0.071R (tasodifiy −0.168…−0.122). Har sabab **+0.029R (t = 3.2)**. 3+ sabab: urish 38.9%, −0.119R; 0–2: 36.2%, −0.196R. Spredsiz 3+ **+0.023R** | Kichik ustunlik, foyda yoʻq |
| «3 sabab» **robotning oʻz setaplarida** | Top-down + kill zone ikkalasi bor: 417 ta, +0.040R; qolgani 3 152 ta, −0.002R (farq +0.04, t = 0.5). Kill zone alohida −0.040R | Takrorlanmadi |
| **Skalp TP1 vaqti** (120 ta M1 savdo) | TP1 gʻoliblarining medianasi **19 daqiqa** (25%: 9, 75%: 50, 90%: 70); 85% i 60 daqiqa ichida, 42% i 15 daqiqada. Chegara: 15 daq −0.02R, 30 daq −0.03R, **60 daq +0.03R**, 120 daq +0.06R, chegarasiz +0.04R (hammasi |t| < 1) | Isbotlanmagan |

«3 sabab» boʻyicha: ishlaydigan sabablar — **top-down hamfikr** (+0.065R BOS, +0.050R EMA), **kill zone** (+0.043R); **daraja** (+0.015R), **OTE** (+0.005R), **likvidlik olinishi** (+0.021R) — farq bermadi. Yaʼni ustozingiz aytgan «3 sabab» qoidasi **sifat filtri** sifatida mantiqli (sabab koʻp boʻlsa natija yaxshilanadi), lekin oʻzi foyda kafolati emas.

### Dvigatel darajasida skalp sinovi (TP1 muddati)

Toʻliq robot boshqaruvi (TP1 da yarim yopish, BE, TP2/TP3) bilan 120 ta savdoda:

| Variant | Jami R | Oʻrtacha R | TP1/TP2 | SL | Vaqt |
| --- | --- | --- | --- | --- | --- |
| Chegarasiz (eski) | +13.89 | +0.116 (t = 1.0) | 58 | 61 | 1 |
| TP1 ga 30 daqiqa | +3.31 | +0.028 (t = 0.3) | 39 | 46 | 35 |
| **TP1 ga 60 daqiqa** | +12.09 | +0.101 (t = 0.9) | 50 | 54 | 16 |

Juftlab farq: 60 daqiqada −0.015R/savdo (t = −0.5, 16 ta savdo oʻzgargan); 30 daqiqada **−0.088R/savdo (t = −1.5, 35 ta oʻzgargan)** — yaʼni 30 daqiqalik muddat yaxshi savdolarni kesadi, shuning uchun 60 tanlandi. Oʻrtacha ushlash 56 → 44 daqiqa, 120 daqiqadan uzoq: 18 → 6. Qattiq 60 daqiqalik **ochiq savdo** cheklovi (runnerlarni ham kesadi) kuchsizroq edi (+0.096R) — shuning uchun faqat **TP1 gacha** boʻlgan bosqichga qoʻyildi.

## Saytda nima qoʻshildi (v50)

- **Top-down paneli** (Day va Skalping kartalarida): D1/H4/H1 yoʻnalishi (tugagan shamlarda EMA 20/50), «hamfikr N/3», beshta sabab (top-down, kill zone, muhim daraja, OTE, likvidlik) va «qoida «3 sabab» bajarilgan / bajarilmagan». Oltin uchun tarixiy raqamlar. **Faqat maʼlumot** — ballga qoʻshilmaydi, robotning qaroriga taʼsir qilmaydi.
- **«Oltin qoʻllanma» kartasi** (Strategiyalar): 10 ta gʻoya, hukmlar, «3 sabab» grafigi, skalp vaqt jadvali, manbalar.
- **Skalp vaqt chegarasi:** TP1 ga kirgandan 60 daqiqada yetmasa robot bozor narxida yopadi (`res: time`); skalp rejasida «Vaqt chegarasi» qatori bor. Eski yozuvlar oʻz qoidasi bilan tugaydi.
- **v51 yangilanishi:** skalp endi har qanday holatda eng koʻpi 60 daqiqa (SL ≤60, TP ≤200 pips), oltin Day savdosi eng koʻpi 4 soat (SL 30–150, TP ≤500 pips) — sabab va raqamlar: `research/shorthold/README.md`.

## Sinalmagan yoki sinalishi cheklangan narsalar

- **Trend liniya** — qoʻlda chizish subyektiv; avtomatik taʼrifi tuzilmadi, shuning uchun sinalmadi.
- **Order block / FVG** alohida sinalmadi: ular robot setaplari ichida tekshiruv sifatida bor (jami natija ≈ 0). Tashqi tadqiqotlarda ular tasodifiy nazoratdan ajralmaydi.
- **Flat/range** va «yopilish chizigʻi» — SNR va breakout orqali qisman.
- **Skalp** namunasi kichik (120 savdo, 5.5 oy): t < 1 — natija tasodifdan ajralmaydi.
- **Spred** real brokerga bogʻliq: $0.40 dan past boʻlsa natijalar yaxshilanadi (hamfikrlik va «3 sabab» spredsiz plyusga yaqin), yuqori boʻlsa yomonlashadi. Komissiya/swap alohida.
- 2024–26 oltin kuchli koʻtarilgan; boshqa rejimda natijalar farq qilishi mumkin.
- Videolarni tomosha qila olmayman: matn, transkript va maqolalar asosida oʻrgandim.

## Manbalar

- NY Fed — Osler, *Support for Resistance* (2000): https://www.newyorkfed.org/research/epr/00v06n2/0007osle.html (nashr etilgan S/R darajalari va yumaloq sonlardan qaytish — kichik, bir necha foiz punkt).
- NY Fed — Osler, *Currency orders and exchange-rate dynamics*: https://www.newyorkfed.org/medialibrary/media/research/staff_reports/sr125.pdf
- Alanazi, *Bullish and bearish engulfing patterns in forex* (2020), Eur. J. Finance: https://econpapers.repec.org/RePEc:taf:eurjfi:v:26:y:2020:i:15:p:1484-1505 (24 juftlik, 2000–2018: foyda bor-yoʻqligi statistik jihatdan nozik, tranzaksiya xarajati katta toʻsiq).
- Amaliyotchilar materiallari (Malay SNR, SMC/ICT, konfluens qoidalari) matn sifatida oʻqildi va **oʻz tarixiy sinovimiz** bilan tekshirildi — ularning daʼvolari manba sifatida emas, sinov gipotezasi sifatida ishlatildi.

## Qayta hisoblash

```
DATA=/yoʻl/M15.json,H1.json,H4.json node research/playbook/study.js out/study.json
WALK=/yoʻl/recs.json node research/playbook/extra.js
node research/playbook/scalp_time.js
BASEONLY=1 P1=60 node research/playbook/scalp_om.js <m1.json> 39600 XAUUSD 0.25 <out.json>
node research/playbook/p1_summary.js <baseDir> <p1Dir>
node research/playbook/make_card.js            # assets/playbook-data.js
```

Batafsil — `research/playbook/README.md`. Oʻtmishdagi natija kelajakni kafolatlamaydi: avval **demo hisobda** sinang, riskni kichik ushlang (har savdoda 0.5–1%).
