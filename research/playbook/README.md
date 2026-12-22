# research/playbook — «Oltin qoʻllanma» tadqiqoti (v50)

Foydalanuvchi gʻoyalari (D1/H4/H1 hamfikrligi, SNR, yopilish + retest, engulfing + Fibo, «3 sabab», skalp vaqt chegarasi) oltin tarixida **tasodifiy nazorat** bilan sinaldi. Xulosa va hukmlar — repo ildizidagi `GOLD_PLAYBOOK.md` da; sayt kartasi — `assets/playbook.js`.

## Maʼlumot (repoga kiritilmagan)

| Fayl | Mazmun |
| --- | --- |
| `M15.json`, `H1.json`, `H4.json` | XAUUSD shamlari, 2020-01-23 → 2026-12-17 (162 838 ta M15); `[{t, o, h, l, c}]`, `t` — sekund |
| `recs.json` | robotning Day setaplari (3 569 ta yopiq) — `LAB.walkIntra` yurishi |
| M1 fayllar | skalp sinovi uchun (`[[t, o, h, l, c], …]`, Twelve Data UTC+11 yorligʻi — `39600` s ayiriladi) |

## Skriptlar

| Skript | Nima qiladi |
| --- | --- |
| `lib.js` | Yuklash, agregatsiya, EMA/BOS tendensiyasi (tugagan HTF shamlari — kelajakni koʻrmaydi), oddiy simulyator, kun-klasterli standart xato, juftlab farq, `COST` (standart 0.4) |
| `study.js` | `DATA=M15,H1,H4 node study.js out.json` — **U** (D1/H4/H1 EMA/BOS hamfikrligi, 81 240 universal kirish), **L** (Malay SNR: A/V yopilish darajalari, fresh/unfresh/flip/breakout, tasodifiy chiziq nazorati), **E** (engulfing + Fibo 0.5 → 1.272/1.618, tasodifiy vaqt nazorati), **K** («3 sabab» sanogʻi: top-down, daraja, kill zone, OTE, likvidlik). Muhit: `COST`, `LIMIT` |
| `extra.js` | `WALK=recs.json node extra.js` — hamfikrlik yillar va yarmilar boʻyicha; robot setaplarida takrorlash (EMA/BOS, BUY/SELL, ball, kill zone) → `out/extra.json` (`OUT`, `COST`) |
| `scalp_time.js` | 120 ta toʻldirilgan skalp nomzodini M1 da N daqiqa chegarasi bilan qayta oʻynaydi (TP1/SL/vaqt) → `out/scalp_time.json` (`SPR`, `KINDS`) |
| `scalp_om.js` | `research/reentry_test.js` nusxasi: toʻliq dvigatel (`LAB.advance`) bilan; `OM` — ochiq savdo cheklovi, `PM` — kutish, `P1` — TP1 gacha muddat (daqiqa; 0 — yoʻq), `BASEONLY=1` — faqat asosiy nomzodlar |
| `p1_summary.js` | `node p1_summary.js <asosiy_papka> <p1_papka> [60]` — dvigatel sinovi xulosasi → `out/engine_p1.json` |
| `make_card.js` | `out/*.json` dan `assets/playbook-data.js` yasaydi (karta maʼlumoti) |

`out/` — tayyor natijalar (kichik JSON): `study.json` (spred $0.40), `study_gross.json` (spredsiz), `extra*.json`, `scalp_time.json`, `engine_p1.json`.

## Taʼriflar (kodda aynan shunday)

- **Tendensiya (taymfreym):** tugagan shamlarda EMA20 > EMA50 → yuqoriga, aks holda pastga; kamida 61 sham. EMA birinchi yopilishdan boshlanadi, k = 2/(p+1).
- **Hamfikrlik:** D1, H4, H1 uchalasi kirish yoʻnalishiga mos.
- **Kill zone:** Nyu-York vaqti bilan [02:00–05:00) va [07:00–10:00).
- **Malay SNR:** H4/H1 yopilish narxlaridan choʻqqi (A) va pastlik (V); fresh — hali tegilmagan; yopilish bilan buzilganda rol almashadi (flip); daraja 2-chi buzilishdan yoki 3 ta rad etishdan keyin tugaydi. Nazorat — narxdan tasodifiy masofada (0.5–3 ATR) qoʻyilgan sunʼiy chiziqlar, xuddi shu qoidalar bilan.
- **Engulfing + Fibo:** M15/H1 engulfing shamining 0.5 darajasiga limit; TP — 1.272 / 1.618 kengaytma; SL — engulfing chetidan 0.1 ATR ortida. Nazorat — tasodifiy vaqtda bozor kirishi (SL/TP masofasi ATR ga moslashtirilgan).
- **«3 sabab»:** umumiy trigger (engulfing yoki pin-bar), kirish keyingi ochilishda, TP 1.5R, 24 sham; sabablar — top-down hamfikr, daraja (yaqin SNR), kill zone, OTE (soʻnggi swingning 0.5–0.786 qismi, kamida 2 ATR), likvidlik supurilishi — nechtasi bor.
- **Statistika:** R (SL birligida), spred har kirishga; t — kun boʻyicha klasterlangan; «farq» — gʻoya minus nazorat.

## Cheklovlar

Bitta instrument (XAUUSD), bitta spred modeli, 2024–26 yillarda oltin koʻtarilgan; skalp namunasi kichik (120 savdo). Trend liniya sinalmadi (subyektiv). Natijalar kelajakni kafolatlamaydi.
