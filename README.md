# AI treyding — oltin (XAUUSD) signallari

Robot oltin narxini 24/7 kuzatadi, kuchli zonani oldindan koʻrsatadi, narx uni kesib oʻtganda signal beradi va savdo yopilguncha kuzatadi. Bundan tashqari, uch sabab birga kelganda **AI signal** beradi va Claude suhbatda bergan gʻoyalarni ham signal kabi hisobga oladi. Signallar saytda va Telegramda chiqadi.

**Sayt:** https://ai-trading-website-trading-web.up.railway.app (GitHub Pages manzili ham shu yerga olib keladi)

> Kafolat emas va moliyaviy maslahat emas. Tarixda 100 signaldan ≈17 tasi zarar bilan yopilgan. Avval demo hisobda sinang.

## Sahifalar (chap menyu)

| Sahifa | Nima bor |
| --- | --- |
| **Bugun** | Oltin narxi va kun oraligʻi, yoʻnalish (D1/H4/H1), zonalar, prognoz (narx 80% ehtimol bilan qoladigan oraliq), USD yangiliklari, signallar hisobi |
| **Trade** | Ikki tab: **Day trade** va **Skalping**. Setap kartasi (kirish, SL, qulf, nishon, lot), jonli grafik M1–D1, zona tekshiruvi. Skalpingda **AI signal** boʻlimi: BUY va SELL uchun uch sababdan qaysilari bor, tarixdagi foiz va isboti (pastda). Grafikda har taymfreym trendi va — faqat maʼlumot sifatida — trend chizigʻi (tegishlari bilan), SNR, flat va retest, SMC, ICT, Fibonachchi, High/Low, EMA, VWAP, Bollinger, Supertrend, RSI, MACD; ostida hozir signal berayotgan strategiyalar va 13 indikator jadvali. Oʻng tomondagi narxlar ustuni yuqoriga yoki pastga tortilsa (barmoq yoki sichqoncha bilan), grafik tepaga-pastga kattalashadi va kichrayadi; «Avto» — asl holati |
| **Signallar** | Ochiq savdo, hozirgi zonalar, kutilayotgan AI gʻoyalari va 24-dekabr 2026 dan beri berilgan har bir signal: Day trade, Skalping, AI. Qator ochilsa — toʻliq tahlil: qachon berilgani, foyda qachon qulflangani, TP yoki SL qachon olingani, narx yoʻli, eng katta foyda va minus, xulosa |
| **Strategiyalar** | Ishlatayotgan strategiyamiz va AI signal qoidasi, ularning 2024-yildan backtesti va roʻyxatdagi 248 strategiyaning har kungi sinovi: natija, oldingi sinovdan nima oʻzgargani, oxirgi 30 kunda ishlagani va ishlamagani |
| **AI** | Chapda suhbat, oʻngda jonli grafik. Savol ham, javob ham shu sahifada: «oltin nega tushdi?», «qanaqa kuchli SNR bor?», «3,700 kuchlimi?» — hamma strategiya bilan tekshiriladi va grafikka chiziladi (qator bosilsa, oʻsha chizma ajralib turadi). Ikki xil javob: bepul **tezkor tahlil** (doim ishlaydi) va istalgan savolga **Claude** — egasiga oʻz tarifi bilan, API kalitsiz (pastda). Skalping, «tasdiq bormi», «BUY yoki SELL», «necha foiz» savollarida ikkalasida ham **tasdiqlar jadvali** chiqadi (pastda). Claude aytgan savdo rejasi javob ostida karta boʻlib chiqadi: sharti, foizi, tasdigʻi va jonli natijasi |
| **Sozlama** | Balans, risk, Telegram, bildirishnoma, til (oʻzbek, ingliz, rus), hisob |

Uzun matnlar ^ bilan yigʻiladi va ochiq-yopiqligi eslab qolinadi.

## Claudeʼni ulash

**1. Oʻz tarifi bilan, API kalitsiz (faqat sayt egasi).** AI → **Claudeʼni ulash** → Claude hisobiga emaili bilan kiradi → chiqqan kodni saytga qoʻyadi. Bir marta qilinadi, bir yil ishlaydi. Alohida pul yechilmaydi: savollar egasining Pro, Max yoki Team tarifi limitidan ketadi. «Tez javob» — Sonnet, «Chuqur tahlil» — Opus.

Serverda Anthropicʼning rasmiy dasturi — Claude Code (`@anthropic-ai/claude-code-linux-x64`, oʻzgartirilmagan) — `claude -p` rejimida ishlaydi (`lib/cc.js`). Unga fayl, buyruq va saytning maxfiy oʻzgaruvchilari berilmaydi: faqat savol, tahlil va internet qidiruvi. Kirish Anthropic sahifasida, token bazada shifrlangan holda turadi. Obunani boshqa odamlarga ishlatishga Anthropic [ruxsat bermaydi](https://code.claude.com/docs/en/legal-and-compliance), shuning uchun boshqa foydalanuvchilarning savoli bu yoʻldan oʻtmaydi. Dastur versiyasi `package.json` da belgilangan — vaqti-vaqti bilan yangilab turing.

**2. API kalit bilan (hamma foydalanuvchiga).** «Sozlash» → «API kalit bilan»: [platform.claude.com → Billing](https://platform.claude.com/settings/billing) da mablagʻ, [API keys](https://platform.claude.com/keys/api-keys) da **Create key**, kalit saytga qoʻyiladi (yoki Railway oʻzgaruvchisi `ANTHROPIC_API_KEY`). «Tez javob» — Claude Haiku 5.5, bitta savol taxminan $0.002; «Chuqur tahlil» — Claude Sonnet 5.6, taxminan $0.03. Chegara: bir kishiga kuniga 60 savol (`AI_DAILY`), hammaga kuniga $3 (`AI_BUDGET`).

Limit tugasa yoki Claude band boʻlsa, sababi aytiladi va bepul tahlil javob beradi. AI savdo ocholmaydi va aniqlik vaʼda qilmaydi.

**Ixtiyoriy.** «Sozlash» oynasida shaxsiy havola (MCP ulagich) bor: Claude ilovasida yozilgan savolning chizmasi ham shu sahifaga keladi. Havolani bilgan odam tahlilni koʻradi va grafigingizga chizadi, lekin savdo ocholmaydi, balans va emailni koʻrmaydi. Asboblar: `gold_analysis`, `gold_candles`, `check_price`, `robot_status`, `draw_on_chart`, `clear_chart`.

## Skalping tasdiqlari

AI sahifasida skalping haqida soʻralsa, BUY va SELL uchun 7 ta tekshiruv chiqadi: kuchli zona, M15 yopilishi, sweep, M5 burilishi, trend, indikatorlar, vaqt va yangilik. Yonida — shunday holatlar 2024–2026 tarixida necha foiz foydada yopilgani va zarar qilmaslik uchun nechasi kerakligi. Hisob — `lib/conf.js`, jonli va tarixiy sinov bitta kodda.

118 652 savdolik sinov natijasi (`research/conf`): tasdiq koʻpaysa ham foiz oshmaydi (47–49%, kerak ≈50%). Faqat toʻrt taymfreymda ham trend tomonga savdo zararsiz chegaraga yetgan. Shuning uchun jadval — maʼlumot, signal emas; robot unga qarab kirmaydi.

## AI signal: uch sabab birga

| Sabab | Sharti |
| --- | --- |
| Trend | M15, H1, H4 va D1 — hammasi shu tomonda |
| Kuchli zona | oxirgi bir soatning cheti 9 strategiyadan 5+ tasi koʻrsatgan joyda |
| M5 burilishi | M5 shami oxirgi choʻqqi yoki tubdan nariga yopildi |

Uchalasi birga boʻlsa, bot signal beradi: SL 50–110 pips, +30 pips da SL +10 ga suriladi, nishon SL ning 2 barobari (200 pipsgacha), eng koʻpi 2 soat. Claude suhbatda bergan gʻoya va grafikdagi SMC rejasi ham shu uch sabab bilan tekshiriladi (`n/3`), sharti bajarilsa savdo kabi oxirigacha kuzatiladi. Hisobga SMC rejasining faqat 3/3 tasdiqlangani kiradi. Telegramda oʻchirish: `/ai off` yoki Sozlama → AI signallari.

**2024–2026 tarixida** (OANDA narxlari, spred bilan, `research/idea`): 974 savdo, 69.4% foydada, zarar qilmaslik uchun 66.5% kerak, oʻrtacha +2.8 pips. Farq kichik va hali isbotlanmagan (t ≈ 1) — sayt buni ochiq yozadi. Trendga qarshi gʻoyalar eng yomon natija bergan. Hisob har oy yangilanadi: Strategiyalar → Backtest → AI, `/healthz?s=3`.

## Strategiya: kuchli zona yorilishi

1. **Zona** — yaxlit $100 daraja (3,600, 3,700 …), narx unga kamida 24 soat tegmagan.
2. **Tekshiruv** — trend, SMC, ICT, Fibonachchi, eski High/Low: 5 tadan kamida 3 tasi rozi boʻlsa, zona ochiq (`assets/zone.js`).
3. **Kirish** — narx zonani kesgan zahoti, shu tomonga.
4. **Yopilish:**

| | SL | Foydani qulflash | Nishon | Eng koʻpi |
| --- | --- | --- | --- | --- |
| Day trade | 2×ATR, 50–150 pips | +30 pips → SL +10 | 4×SL, 500 pipsgacha | 4 soat |
| Skalping | 100 pips | +20 pips → SL +7.5 | 300 pips | 2 soat |

Signal berilmaydi: NY 16:00–18:05, juma 13:00 dan keyin, yakshanba kechasi, bayram oldidan, kuchli USD yangiligidan 60 daqiqa oldin va 30 daqiqa keyin, spred keng boʻlganda. Oʻrtacha haftasiga 2 ta signal.

**2024–2026 tarixida** (OANDA narxlari, spred bilan, tekshiruvsiz): Day trade 227 savdo, 83% foydada, oʻrtacha +31 pips; Skalping 220 savdo, 82%, +19 pips. Bitta zarar bir nechta kichik foydaga teng, qoida shu tarixda tanlangan — haqiqiy natija pastroq chiqishi mumkin. Yangilanib turadigan hisob — Strategiyalar → Backtest.

SNR, trend chizigʻi (3-tegish) va flat → yorilish → retest ham sinab koʻrilgan (2006–2026, 3,500 ga yaqin savdo, `research/lines`): aniqlikni barqaror oshirmadi, shuning uchun ular grafikda, zona tekshiruvida va AI javoblarida **qoʻshimcha maʼlumot** boʻlib turadi, signal qoidasiga kirmaydi.

## Tuzilishi

| Fayl | Vazifasi |
| --- | --- |
| `server.js` | Express server: sayt, RPC, kirish, robot va botni ishga tushirish |
| `lib/brain.js`, `lib/sc.js` | Robot: Day trade va Skalping signallari, 3 soniyada bir tekshiruv |
| `lib/site.js`, `lib/path.js` | Sayt maʼlumoti va har signalning narx yoʻli |
| `lib/bot.js`, `lib/botlang.js`, `lib/tg.js` | Telegram xabarlari va buyruqlari |
| `lib/today.js`, `lib/forecast.js`, `lib/news.js` | Bugun sahifasi, prognoz, yangiliklar taqvimi |
| `lib/keyhist.js`, `lib/btest.js`, `lib/stratlab.js`, `lib/strat/` | Backtest va strategiyalar laboratoriyasi |
| `lib/scan.js` | Grafik uchun maʼlumot: trend, indikatorlar, darajalar, hozirgi strategiya signallari |
| `lib/analyze.js`, `lib/brief.js` | AI sahifasi va Claude uchun toʻliq tahlil: SNR, trend chizigʻi, flat, SMC, ICT, Fibonachchi; 9 strategiya bilan tekshirilgan zonalar |
| `lib/idea.js`, `lib/ideahist.js` | AI signallari: uch sabab, Claude gʻoyalari va SMC rejasini kuzatish; ularning tarixiy foizi va isboti |
| `lib/conf.js`, `lib/conf.json` | Skalping tasdiqlari: 7 tekshiruv va tarixiy foizlar |
| `lib/ai.js`, `lib/cc.js`, `assets/claude.js` | Sahifaning oʻzidagi Claude javobi: oʻz tarifi (Claude Code) yoki API kalit, limit, oqim; suhbat yadrosi |
| `lib/mcp.js`, `lib/board.js` | Claude ulagichi (MCP) va Claude chizgan taxta, shaxsiy havola |
| `lib/market.js`, `lib/oanda.js`, `lib/db.js`, `lib/auth.js`, `lib/sec.js` | Narx manbalari, Postgres, kirish tizimi |
| `assets/app.js` | Sayt asosi: kirish, menyu, aloqa, signal oynasi |
| `assets/today.js`, `trade.js`, `signals.js`, `strats.js`, `ai.js`, `settings.js`, `chart.js`, `layers.js` | Sahifalar, grafik va uning ustidagi qatlamlar |
| `assets/ans.js` | AI sahifasidagi tezkor javoblar: savolni tushunish, matn va chizmalar |
| `assets/ind.js`, `assets/lines.js` | Indikatorlar; SNR, trend chizigʻi va flat (sayt ham, server ham ishlatadi) |
| `assets/i18n.js`, `assets/texts.js` | Uch til: kalit — oʻzbekcha matn |
| `assets/engine.js`, `levels.js`, `zone.js`, `trend.js`, `lab.js`, `scalp.js`, `forecast.js` | Hisob-kitob (serverda ishlaydi) |
| `research/` | Sinovlar, testlar va v1–v72 tarixi (`HISTORY.md`) |

## Oʻrnatish va testlar

Railway: repo + Postgres, oʻzgaruvchilar — `env.example`. Birinchi kirish kodi server loglarida chiqadi. `main` ga push qilinsa, oʻzi yangilanadi. Holat: `/healthz?s=1`.

```
for t in ai alerts cc claude conf cost dup forecast fresh hold idea keys levels robot rounds sc scan sclong site trend zone; do node research/${t}_test.js; done
```
