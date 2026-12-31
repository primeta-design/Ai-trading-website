# research/idea — AI skalping gʻoyalari ham signalmi, nechtasi ishlaydi? (v84, 2026-dekabr)

Savol (foydalanuvchi): «AI skalping uchun gʻoya beryapti, nega u signal hisobiga olinmayapti? Foizi, tasdiqlandimi yoki yoʻqmi, isboti chiqsin. Shunaqa signallarni bot ham berib tursin».

## Avval — rasmdagi ikki gʻoya (30-dekabr, Chikago vaqti)
Haqiqiy OANDA M1 narxlari `research/idea_test.js` ichida, shu ikki savdo testda qayta yurgiziladi.

| Gʻoya | Tekshiruv | Natija |
| --- | --- | --- |
| Grafikdagi SMC rejasi: BUY 3,522.65, SL 3,520.82 | impuls eskirgan, 4 ta taymfreym ham pastga — trendga qarshi | SL 17:43–17:46 da olindi, −20.8 pips. TP1 ga narx bir soat keyin yetdi |
| Claude suhbatda (17:43): narx 3,523.45–3,530.71 ga chiqib, M5 3,520.55 dan pastda yopilsa — SELL, SL 3,531.50, nishon 3,513.67 | 4 ta taymfreym ham shu tomonda | shart 19:00 da bajarildi, nishon bir daqiqada olindi, ≈ +62 pips |

Bitta yaxshi gʻoya isbot emas, shuning uchun shunday holatlarning hammasi tarixda sanaldi.

## Usul
Jonli kod bilan bir xil (`lib/idea.js` → `lib/ideahist.js`). Server oʻzi hisoblaydi va oyiga bir yangilaydi, natijasi — `/healthz?s=3`.

- OANDA M1 bid/ask shamlari, 2024-yanvar – 2026-dekabr. Har M5 yopilishida faqat shu paytgacha yopilgan shamlar beriladi.
- Hodisa — M5 burilishi: sham oxirgi choʻqqi yoki tubdan nariga yopilgan (BOS/CHoCH). Jami 13 251 ta.
- Kirish — keyingi M1 ochilishi, xarajat 2.5 pips. Bitta shamda SL ham, nishon ham boʻlsa — SL.
- SL — qaytish chetidan narida (50–110 pips), +30 pips da SL +10 ga, nishon SL ning 2 barobari (200 pipsgacha), eng koʻpi 2 soat.
- «Kerak» — oʻrtacha yutuq va zararga qarab, zarar qilmaslik uchun kerak boʻlgan foiz.

## Natija

| Holat | Savdo | Foydada | Kerak | Oʻrtacha |
| --- | --- | --- | --- | --- |
| **Uch sabab birga** (trend 4/4, kuchli zona 5+/9, M5 burilishi) | 974 | 69.4% | 66.5% | +2.8 pips |
| Trend 4/4, zona kuchsiz | 1 242 | 68.0% | 70.9% | −2.6 pips |
| Trend 3/4 | 2 832 | 66.6% | 69.0% | −2.2 pips |
| Trend 2/4 | 3 225 | 65.3% | 70.2% | −4.4 pips |
| Trend 1/4 | 2 698 | 64.8% | 69.9% | −4.8 pips |
| Trendga butunlay qarshi (0/4) | 2 052 | 63.6% | 70.8% | −6.5 pips |

Birinchi qatorda bir vaqtda faqat bitta savdo hisoblangan (jonlidagidek), qolganlarida har burilish alohida.

Uch sabab, yarim yilliklar boʻyicha (oʻrtacha pips): 2024-I +7.9, 2024-II −2.4, 2025-I +5.1, 2025-II +6.4, 2026-I −4.1, 2026-II +7.6.

**Xulosa.** Uch sabab birga boʻlsa natija boshqa hamma holatdan yaxshi va zararsiz chegaradan yuqori, lekin farq kichik: t ≈ 1.0, «isbot kuchsiz» chegarasidan bir oz past, shuning uchun saytda hozir **«isbot yoʻq»** deb turadi. Boshqa manbada (Twelve Data, M5) ham shunga yaqin: 930 savdo, 65.8%, kerak 62.2%, t ≈ 1.3. OANDA demoning oʻrtacha spredi tarixda 5.7 pips, ustunlik esa 2.8 pips — spredi keng brokerda u yoʻqoladi. Trendga qarshi gʻoyalar eng yomoni.

Qulfsiz variant (nishon SL ning 1.5–3 barobari, Twelve Data) oʻrtacha koʻproq bergan (+7 pips, t ≈ 2.1), lekin savdolarning yarmidan koʻpi zarar bilan yopilgan (47% foydada). Foydani erta qulflash tanlangan: kichik foyda boʻlsa ham olinadi.

Sinab koʻrilgan va yordam bermagan narsalar: 29 belgili model (gradient boosting) trend qoidasidan yaxshi chiqmadi; grafikdagi SMC rejasi (2026 iyul–dekabr, 487 ta) TP1 ga 62% yetgan, kerak 58–63% — ustunligi yoʻq.

## Saytda qanday ishlatiladi
- **Tasdiq** — uch sababdan nechtasi bor: `n/3`. Faqat 3/3 — «Tasdiqlandi».
- **Foiz** — xuddi shunday trend holatida xuddi shunday SL va nishon bilan savdolarning necha foizi foydada yopilgan, yonida — keragi.
- **Isbot** — `isbotlangan` (t ≥ 2.5 va ikkala yarmi foydada), `isbot kuchsiz` (t ≥ 1), `isbot yoʻq`, `tarixda zararli` (t ≤ −2).
- Bot 3/3 boʻlgandagina signal beradi (haftasiga ≈6 ta). Claude suhbatda bergan gʻoya sharti bajarilsa ochiladi va hisobga olinadi. SMC rejasi hisobga faqat 3/3 boʻlsa kiradi, qolgani alohida koʻrsatiladi.
