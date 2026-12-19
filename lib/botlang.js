'use strict';
// Telegram bot matnlari uch tilda. Har foydalanuvchiga saytda tanlagan tilida (users.prefs.lang) yoziladi.
// {0}, {1} … — qiymatlar (allaqachon HTML-xavfsiz).
const L = {
  buy: ['🟢 BUY', '🟢 BUY', '🟢 BUY'], sell: ['🔴 SELL', '🔴 SELL', '🔴 SELL'],
  intra: ['Intraday', 'Day trade', 'Дейтрейд'], scalp: ['Skalp', 'Scalp', 'Скальп'], score: ['Bal', 'Score', 'Балл'],
  entMkt: ['Kirish: <b>{0}</b> (hozirgi narx)', 'Entry: <b>{0}</b> (market price)', 'Вход: <b>{0}</b> (текущая цена)'],
  entLim: ['Kirish (limit): <b>{0}</b>', 'Entry (limit): <b>{0}</b>', 'Вход (лимит): <b>{0}</b>'],
  zone: [' · zona {0}–{1}', ' · zone {0}–{1}', ' · зона {0}–{1}'],
  lot: ['Lot: <b>{0}</b> · xavf {1} ({2}%)', 'Lot: <b>{0}</b> · risk {1} ({2}%)', 'Лот: <b>{0}</b> · риск {1} ({2}%)'],
  lotMin: [' — 0.01 dan kichik chiqdi, xavf koʻproq', ' — below 0.01, risk is higher', ' — меньше 0.01, риск выше'],
  ind: ['indikatorlar {0}/{1}', 'indicators {0}/{1}', 'индикаторы {0}/{1}'],
  strat: ['Strategiyalar (tarixda isbotlangan): <b>{0}</b> — {1}', 'Strategies (proven on history): <b>{0}</b> — {1}', 'Стратегии (доказаны на истории): <b>{0}</b> — {1}'],
  news: ['⚠️ Yangilik xavfi: {0} ({1}) — kirmaslik maʼqul', '⚠️ News risk: {0} ({1}) — better not to enter', '⚠️ Риск новостей: {0} ({1}) — лучше не входить'],
  inM: ['{0} daq keyin', 'in {0} min', 'через {0} мин'], agoM: ['{0} daq oldin', '{0} min ago', '{0} мин назад'],
  usd: ['Dollar: EUR/USD {0} — {1}', 'Dollar: EUR/USD {0} — {1}', 'Доллар: EUR/USD {0} — {1}'],
  usdUp: ['oʻsmoqda (dollar zaif)', 'rising (weak dollar)', 'растёт (доллар слабый)'], usdDn: ['tushmoqda (dollar kuchli)', 'falling (strong dollar)', 'падает (доллар сильный)'],
  fit: ['mos', 'aligned', 'совпадает'], nofit: ['mos emas', 'not aligned', 'не совпадает'],
  stPend: ['🟡 <b>Holat: faol</b> — narx zonaga kelishi kutilmoqda', '🟡 <b>Status: active</b> — waiting for price to reach the zone', '🟡 <b>Статус: активен</b> — ждём цену в зоне'],
  stOpen: ['🟢 <b>Holat: narx zonaga kirdi</b> — savdo ochiq', '🟢 <b>Status: price entered the zone</b> — trade open', '🟢 <b>Статус: цена вошла в зону</b> — сделка открыта'],
  stOpenMkt: ['🟢 <b>Holat: kirish bajarildi</b> — savdo ochiq', '🟢 <b>Status: entered</b> — trade open', '🟢 <b>Статус: вход выполнен</b> — сделка открыта'],
  stMiss: ['⚪ <b>Holat: bekor</b> — {0}', '⚪ <b>Status: cancelled</b> — {0}', '⚪ <b>Статус: отменён</b> — {0}'],
  stDone: ['🏁 <b>Holat: yopildi</b> — {0} {1}', '🏁 <b>Status: closed</b> — {0} {1}', '🏁 <b>Статус: закрыт</b> — {0} {1}'],
  whyExp: ['narx kelmadi, kirish muddati tugadi', 'price never came, entry window expired', 'цена не пришла, срок входа истёк'],
  whySkip: ['narx zonaga qaytmasdan TP1 ga ketdi', 'price went to TP1 without coming back to the zone', 'цена ушла к TP1, не вернувшись в зону'],
  whyNo: ['maʼlumot yetmadi', 'not enough data', 'не хватило данных'],
  cancel: ['⚪ #{0} {1} {2}: zona bekor — {3}. Limit order qoʻygan boʻlsangiz, oʻchiring.', '⚪ #{0} {1} {2}: zone cancelled — {3}. If you placed a limit order, delete it.', '⚪ #{0} {1} {2}: зона отменена — {3}. Если ставили лимитный ордер — удалите его.'],
  result: ['#{0} {1} {2}: {3} · <b>{4}</b>', '#{0} {1} {2}: {3} · <b>{4}</b>', '#{0} {1} {2}: {3} · <b>{4}</b>'],
  fill: ['🟢 #{0} {1} {2}: narx zonaga kirdi ({3}) — savdo ochildi. SL {4}.', '🟢 #{0} {1} {2}: price entered the zone ({3}) — trade opened. SL {4}.', '🟢 #{0} {1} {2}: цена вошла в зону ({3}) — сделка открыта. SL {4}.'],
  res_tp2: ['🎯 Oxirgi nishon', '🎯 Final target', '🎯 Последняя цель'], res_tp1: ['✅ TP1 olindi', '✅ TP1 hit', '✅ TP1 взят'], res_be: ['⚪ Zararsiz (BE)', '⚪ Breakeven (BE)', '⚪ Безубыток (BE)'],
  res_sl: ['❌ SL', '❌ SL', '❌ SL'], res_time: ['⏱ Vaqt tugadi', '⏱ Time limit', '⏱ Время вышло'], res_nodata: ['Maʼlumot yetmadi', 'Not enough data', 'Не хватило данных'],
  kbIn: ['✅ Kirdim', '✅ Entered', '✅ Вошёл'], kbNo: ['❌ Kirmadim', '❌ Didn’t enter', '❌ Не вошёл'], kbMiss: ['⏭ Oʻtkazib yubordim', '⏭ Missed it', '⏭ Пропустил'],
  mkIn: ['Saqlandi: kirdim', 'Saved: entered', 'Сохранено: вошёл'], mkNo: ['Saqlandi: kirmadim', 'Saved: didn’t enter', 'Сохранено: не вошёл'], mkMiss: ['Saqlandi: oʻtkazib yubordim', 'Saved: missed', 'Сохранено: пропустил'], mkOff: ['Belgi olib tashlandi', 'Mark removed', 'Отметка снята'],
  linked: ['✅ Ulandi. Endi setaplar shu yerga keladi.\nHar setap ostida: <b>Kirdim / Kirmadim / Oʻtkazib yubordim</b>. Signal natijasi baribir avtomatik kuzatiladi.\n/yordam — buyruqlar', '✅ Connected. Setups will now arrive here.\nUnder each setup: <b>Entered / Didn’t enter / Missed it</b>. The result is tracked automatically anyway.\n/help — commands', '✅ Подключено. Сетапы теперь будут приходить сюда.\nПод каждым сетапом: <b>Вошёл / Не вошёл / Пропустил</b>. Результат всё равно отслеживается автоматически.\n/help — команды'],
  badCode: ['Kod eskirgan yoki notoʻgʻri. Saytda «Botni ulash» ni qayta bosing.', 'The code is expired or wrong. Press «Connect bot» on the site again.', 'Код устарел или неверный. Нажмите «Подключить бота» на сайте ещё раз.'],
  notLinked: ['Avval saytda ulang: ☰ → Sozlamalar → Telegram → «Botni ulash».', 'Connect on the site first: ☰ → Settings → Telegram → «Connect bot».', 'Сначала подключите на сайте: ☰ → Настройки → Telegram → «Подключить бота».'],
  unknownBtn: ['Nomaʼlum tugma', 'Unknown button', 'Неизвестная кнопка'], linkFirst: ['Avval saytda ulang', 'Connect on the site first', 'Сначала подключите на сайте'], saved: ['Saqlandi', 'Saved', 'Сохранено'],
  help: ['/holat — bozor va robot holati\n/signallar — oxirgi 5 signal\n/stat — bal boʻyicha natija\n/strategiya XAUUSD — tarixda ishlagan strategiyalar\n/bal 80 — intraday xabar chegarasi (hozir <b>{0}</b>)\n/skalp 75 — skalp xabar chegarasi (hozir <b>{1}</b>)\n/til uz | en | ru — bot tili\n\nHamma setaplar baribir saqlanadi va saytdagi «Signallar tahlili» sahifasida koʻrinadi.\n\nBu moliyaviy maslahat emas: signallarni avval kuzating.',
         '/status — market and robot status\n/signals — last 5 signals\n/stat — results by score\n/strategy XAUUSD — strategies that worked historically\n/score 80 — day trade alert threshold (now <b>{0}</b>)\n/scalp 75 — scalp alert threshold (now <b>{1}</b>)\n/lang uz | en | ru — bot language\n\nAll setups are stored anyway and shown on the site’s «Signal analysis» page.\n\nThis is not financial advice: watch the signals first.',
         '/status — рынок и состояние робота\n/signals — последние 5 сигналов\n/stat — результаты по баллу\n/strategy XAUUSD — стратегии, работавшие на истории\n/score 80 — порог уведомлений дейтрейда (сейчас <b>{0}</b>)\n/scalp 75 — порог уведомлений скальпа (сейчас <b>{1}</b>)\n/lang uz | en | ru — язык бота\n\nВсе сетапы всё равно сохраняются и видны на странице «Анализ сигналов».\n\nЭто не финансовый совет: сначала понаблюдайте за сигналами.'],
  started: ['Bot ulangan. /yordam — buyruqlar.', 'The bot is connected. /help — commands.', 'Бот подключён. /help — команды.'],
  thrSet: ['✅ Intraday xabarlari: <b>{0}</b> ball va undan yuqori. Sayt sozlamasi ham oʻzgardi.', '✅ Day trade alerts: score <b>{0}</b> and above. The site setting changed too.', '✅ Уведомления дейтрейда: балл <b>{0}</b> и выше. Настройка на сайте тоже изменилась.'],
  sthrSet: ['✅ Skalp xabarlari: <b>{0}</b> ball va undan yuqori.', '✅ Scalp alerts: score <b>{0}</b> and above.', '✅ Уведомления скальпа: балл <b>{0}</b> и выше.'],
  thrAsk: ['Hozir: intraday <b>{0}</b>+, skalp <b>{1}</b>+. Oʻzgartirish: /bal 80 yoki /skalp 75 (0–100).', 'Now: day trade <b>{0}</b>+, scalp <b>{1}</b>+. Change: /score 80 or /scalp 75 (0–100).', 'Сейчас: дейтрейд <b>{0}</b>+, скальп <b>{1}</b>+. Изменить: /score 80 или /scalp 75 (0–100).'],
  langSet: ['✅ Bot tili: oʻzbekcha.', '✅ Bot language: English.', '✅ Язык бота: русский.'],
  langAsk: ['Til: /til uz, /til en yoki /til ru', 'Language: /lang uz, /lang en or /lang ru', 'Язык: /lang uz, /lang en или /lang ru'],
  noSig: ['Hali signal yoʻq.', 'No signals yet.', 'Сигналов пока нет.'],
  sgWait: ['zona kutilmoqda', 'waiting for zone', 'ждём зону'], sgOpen: ['ochiq', 'open', 'открыта'], sgSkip: ['bekor — narx qaytmadi', 'cancelled — price didn’t return', 'отмена — цена не вернулась'], sgExp: ['bekor — narx kelmadi', 'cancelled — price never came', 'отмена — цена не пришла'],
  statNone: ['Hali yopilgan signal yoʻq ({0} ta setap kuzatilmoqda). 30–50 ta yigʻilgach xulosa qilamiz.', 'No closed signals yet ({0} setups tracked). We’ll conclude after 30–50.', 'Закрытых сигналов пока нет (отслеживается сетапов: {0}). Выводы — после 30–50.'],
  statHead: ['📈 <b>Signallar natijasi</b> ({0} setap, {1} tasiga kirish boʻldi)', '📈 <b>Signal results</b> ({0} setups, {1} entered)', '📈 <b>Результаты сигналов</b> ({0} сетапов, вход по {1})'],
  statSum: ['Jami {0} · oʻrtacha {1} · TP1 {2}% · eng katta pasayish −{3}R', 'Total {0} · average {1} · TP1 {2}% · max drawdown −{3}R', 'Итого {0} · в среднем {1} · TP1 {2}% · макс. просадка −{3}R'],
  statRow: ['Bal {0}: {1} savdo · TP1 {2}% · {3}', 'Score {0}: {1} trades · TP1 {2}% · {3}', 'Балл {0}: {1} сделок · TP1 {2}% · {3}'],
  statFew: ['Hali kam ({0}/30). Xulosa uchun kamida 30–50 ta savdo kerak.', 'Still few ({0}/30). At least 30–50 trades are needed to conclude.', 'Пока мало ({0}/30). Для выводов нужно минимум 30–50 сделок.'],
  digest: ['📊 <b>Kunlik xulosa</b>: {0} signal, {1} tasiga kirish boʻldi, natija {2}.', '📊 <b>Daily summary</b>: {0} signals, {1} entered, result {2}.', '📊 <b>Итог дня</b>: сигналов {0}, вход по {1}, результат {2}.'],
  digest2: ['Umumiy ({0} savdo): {1}, eng katta pasayish −{2}R.', 'Overall ({0} trades): {1}, max drawdown −{2}R.', 'Всего ({0} сделок): {1}, макс. просадка −{2}R.'],
  digRow: ['{0}: {1} savdo, TP1 {2}%, {3}', '{0}: {1} trades, TP1 {2}%, {3}', '{0}: {1} сделок, TP1 {2}%, {3}'],
  waitData: ['maʼlumot kutilmoqda', 'waiting for data', 'ждём данные'],
  srcOanda: ['Maʼlumot: OANDA (cheksiz)', 'Data: OANDA (unlimited)', 'Данные: OANDA (без лимита)'], srcCrypto: [' · kripto: Bitstamp (cheksiz)', ' · crypto: Bitstamp (unlimited)', ' · крипто: Bitstamp (без лимита)'],
  srcMt5: ['Maʼlumot: MT5 — {0} (limit yoʻq) · Twelve Data zaxirada: bugun {1}/{2}', 'Data: MT5 — {0} (no limit) · Twelve Data backup: today {1}/{2}', 'Данные: MT5 — {0} (без лимита) · резерв Twelve Data: сегодня {1}/{2}'],
  srcTd: ['Maʼlumot: Twelve Data — bugun {0}/{1}', 'Data: Twelve Data — today {0}/{1}', 'Данные: Twelve Data — сегодня {0}/{1}'],
  mt5Off: [' · MT5 ulanmagan (kompyuter oʻchiqmi?)', ' · MT5 not connected (computer off?)', ' · MT5 не подключён (компьютер выключен?)'],
  strHead: ['🧪 <b>{0}</b> · {1}: {2} sham sinaldi', '🧪 <b>{0}</b> · {1}: tested on {2} candles', '🧪 <b>{0}</b> · {1}: проверено на {2} свечах'],
  strNone: ['Bu instrument hali tekshirilmagan — server har kuni tekshiradi.', 'This instrument hasn’t been tested yet — the server tests daily.', 'Инструмент ещё не проверен — сервер проверяет ежедневно.'],
  strProven: ['✅ Isbotlangan (ballga qoʻshiladi):', '✅ Proven (adds to score):', '✅ Доказанные (добавляются к баллу):'],
  strMaybe: ['🔎 Istiqbolli (ball bermaydi):', '🔎 Promising (no points):', '🔎 Перспективные (баллов не дают):'],
  strNo: ['Hozircha isbotlangan strategiya yoʻq — ball faqat robotning asosiy omillaridan.', 'No proven strategy yet — the score uses only the robot’s core factors.', 'Доказанных стратегий пока нет — балл только из основных факторов робота.'],
  strRow: ['• {0}: {1} savdo, oʻrtacha {2}', '• {0}: {1} trades, average {2}', '• {0}: {1} сделок, в среднем {2}'],
  strBad: ['Bunday instrument yoʻq. Masalan: /strategiya XAUUSD', 'No such instrument. Example: /strategy XAUUSD', 'Нет такого инструмента. Пример: /strategy XAUUSD'],
  modeD: ['Day trade (M15)', 'Day trade (M15)', 'Дейтрейд (M15)'], modeS: ['Skalping (M5)', 'Scalping (M5)', 'Скальпинг (M5)'],
};
// Sessiya nomlari (LAB.sessAt label) va bozor holati
const SES = {
  'London kill zone': ['London kill zone', 'London kill zone'], 'New York kill zone': ['New York kill zone', 'New York kill zone'], 'London close': ['London close', 'Закрытие Лондона'],
  'Osiyo sessiyasi': ['Asian session', 'Азиатская сессия'], 'Silver Bullet oynasi': ['Silver Bullet window', 'Окно Silver Bullet'], 'Sessiyalar oraligʻi': ['Between sessions', 'Между сессиями'], 'Bozor yopiq (dam olish)': ['Market closed (weekend)', 'Рынок закрыт (выходные)'],
};
const IX = { uz: 0, en: 1, ru: 2 };
const lang = l => IX[l] != null ? l : 'uz';
function t(l, k, ...a) { const v = L[k]; if (!v) return k; const s = v[IX[lang(l)]] || v[0]; return s.replace(/\{(\d+)\}/g, (m, i) => a[+i] == null ? '' : String(a[+i])); }
function ses(l, label) { l = lang(l); if (l === 'uz' || !label) return label || ''; return String(label).split(' · ').map(p => SES[p] ? SES[p][l === 'en' ? 0 : 1] : p).join(' · '); }
// Bot buyruqlari: har tildagi nomi → asosiy nom
const CMD = { '/yordam': '/yordam', '/help': '/yordam', '/start': '/start', '/holat': '/holat', '/status': '/holat', '/signallar': '/signallar', '/signals': '/signallar', '/stat': '/stat', '/bal': '/bal', '/score': '/bal', '/skalp': '/skalp', '/scalp': '/skalp', '/til': '/til', '/lang': '/til', '/language': '/til', '/strategiya': '/strategiya', '/strategy': '/strategiya', '/strategies': '/strategiya' };
const MENU = {
  uz: [['holat', 'Bozor va robot holati'], ['signallar', 'Oxirgi signallar'], ['stat', 'Bal boʻyicha natija'], ['strategiya', 'Tarixda ishlagan strategiyalar'], ['bal', 'Intraday xabar chegarasi: /bal 80'], ['skalp', 'Skalp xabar chegarasi: /skalp 75'], ['til', 'Til: /til uz | en | ru'], ['yordam', 'Buyruqlar']],
  en: [['status', 'Market and robot status'], ['signals', 'Latest signals'], ['stat', 'Results by score'], ['strategy', 'Strategies that worked historically'], ['score', 'Day trade alert threshold: /score 80'], ['scalp', 'Scalp alert threshold: /scalp 75'], ['lang', 'Language: /lang uz | en | ru'], ['help', 'Commands']],
  ru: [['status', 'Рынок и состояние робота'], ['signals', 'Последние сигналы'], ['stat', 'Результаты по баллу'], ['strategy', 'Стратегии, работавшие на истории'], ['score', 'Порог дейтрейда: /score 80'], ['scalp', 'Порог скальпа: /scalp 75'], ['lang', 'Язык: /lang uz | en | ru'], ['help', 'Команды']],
};
module.exports = { t, ses, lang, CMD, MENU, L };
