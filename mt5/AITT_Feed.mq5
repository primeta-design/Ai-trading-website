//+------------------------------------------------------------------+
//| AITT_Feed.mq5 - MT5 -> AI treyding serveri (Railway) ko'prigi     |
//|                                                                  |
//| 1) Server so'ragan instrumentlarning shamlarini (M1, M5, M15, H1) |
//|    saytingiz serveriga yuboradi: so'rov limiti yo'q, narx -       |
//|    aynan brokeringizniki (Exness, OANDA va boshqalar).            |
//| 2) Server topgan faol setaplarni shu grafikda chizadi.            |
//|                                                                  |
//| SAVDO QILMAYDI. Kompyuter o'chsa, server o'zi Twelve Data'ga      |
//| qaytadi; yoqilganda EA uzilgan joyidan davom etadi.               |
//|                                                                  |
//| O'rnatish:                                                        |
//|  1. Fayl -> Open Data Folder -> MQL5 -> Experts ga shu faylni     |
//|     qo'ying, MetaEditor'da oching va Compile (F7) ni bosing.      |
//|  2. Tools -> Options -> Expert Advisors: "Allow WebRequest for    |
//|     listed URL" ni belgilang va sayt manzilini qo'shing.          |
//|  3. EA ni istalgan grafikka torting: InpServer - sayt manzili,    |
//|     InpKey - saytdagi Sozlama -> MT5 ko'prigi -> Kalit yaratish.  |
//+------------------------------------------------------------------+
#property copyright "AI treyding tahlilchisi"
#property version   "2.00"
#property description "Shamlarni AI treyding serveriga yuboradi va server topgan setaplarni grafikda chizadi. Savdo qilmaydi."

input string InpServer = "";   // Sayt manzili (https://...up.railway.app)
input string InpKey    = "";   // Saytdagi MT5 kaliti (aitt_...)
input int    InpEvery  = 5;    // Yuborish oralig'i, soniya
input bool   InpDraw   = true; // Setaplarni grafikda chizish

#define PFX "AITTF_"
#define VER "2.00"
#define NTF 4

string   g_want[];          // server so'ragan instrumentlar: XAUUSD, EURUSD ...
string   g_bsym[];          // ularning brokerdagi nomi: XAUUSD.sml, XAUUSDm ... ("" - topilmadi)
string   g_fq[];            // to'liq tarix navbati: "XAUUSD M15 5000"
string   g_wkey   = "";     // oxirgi W ro'yxati (o'zgarmasa nomlar qayta qidirilmaydi)
string   g_inst   = "";     // shu nusxaning tasodifiy belgisi (ikki grafikda ochilsa server ajratadi)
string   g_status = "";     // xato yoki ko'rsatma
string   g_msg    = "";     // serverdan kelgan xabar
string   g_sig    = "";     // grafikdagi setap haqida qisqa matn
datetime g_okAt   = 0;      // oxirgi muvaffaqiyatli javob (kompyuter vaqti)
datetime g_wait   = 0;      // xatodan keyingi urinish vaqti
int      g_err    = 0;      // oxirgi WebRequest xatosi
int      g_unsync = 0;      // tarix hali sinxron emasligi sababli o'tkazib yuborilganlar
long     g_sent   = 0;      // jami yuborilgan shamlar

//+------------------------------------------------------------------+
int OnInit()
  {
   MathSrand((int)GetTickCount());
   g_inst = IntegerToString(MathRand()) + IntegerToString(MathRand()) + IntegerToString(MathRand());
   int sec = InpEvery;
   if(sec < 2)
      sec = 2;
   if(sec > 60)
      sec = 60;
   EventSetTimer(sec);
   Show();
   return(INIT_SUCCEEDED);
  }
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
  {
   EventKillTimer();
   ObjectsDeleteAll(0, PFX);
   Comment("");
  }
//+------------------------------------------------------------------+
void OnTick()  { }
void OnTimer() { Cycle(); }

//+------------------------------------------------------------------+
//| Yordamchilar                                                      |
//+------------------------------------------------------------------+
string Trim(string s)
  {
   StringTrimLeft(s);
   StringTrimRight(s);
   return(s);
  }

string OneLine(string s)
  {
   StringReplace(s, "\r", " ");
   StringReplace(s, "\n", " ");
   return(Trim(s));
  }

string Base()
  {
   string u = Trim(InpServer);
   while(StringLen(u) > 0 && StringGetCharacter(u, StringLen(u) - 1) == '/')
      u = StringSubstr(u, 0, StringLen(u) - 1);
   if(StringLen(u) > 0 && StringFind(u, "http://") != 0 && StringFind(u, "https://") != 0)
      u = "https://" + u;
   return(u);
  }

string Key()
  {
   return(Trim(InpKey));
  }

ENUM_TIMEFRAMES TfAt(const int j)
  {
   switch(j)
     {
      case 0:
         return(PERIOD_M1);
      case 1:
         return(PERIOD_M5);
      case 2:
         return(PERIOD_M15);
     }
   return(PERIOD_H1);
  }

string TfName(const int j)
  {
   switch(j)
     {
      case 0:
         return("M1");
      case 1:
         return("M5");
      case 2:
         return("M15");
     }
   return("H1");
  }

int TfIndex(const string s)
  {
   for(int j = 0; j < NTF; j++)
      if(TfName(j) == s)
         return(j);
   return(-1);
  }

int WantIndex(const string b)
  {
   for(int i = 0; i < ArraySize(g_want); i++)
      if(g_want[i] == b)
         return(i);
   return(-1);
  }

void RemoveFirst(string &a[])
  {
   int n = ArraySize(a);
   for(int i = 1; i < n; i++)
      a[i - 1] = a[i];
   if(n > 0)
      ArrayResize(a, n - 1);
  }

void QueueFull(const string s)
  {
   int n = ArraySize(g_fq);
   for(int i = 0; i < n; i++)
      if(g_fq[i] == s)
         return;
   ArrayResize(g_fq, n + 1);
   g_fq[n] = s;
  }

//+------------------------------------------------------------------+
//| Saytdagi nom (XAUUSD) <-> brokerdagi nom (XAUUSD.sml, XAUUSDm)    |
//+------------------------------------------------------------------+
string KnownBase(const string sym)
  {
   string up = sym;
   StringToUpper(up);
   string B[] = {"XAUUSD", "XAGUSD", "EURUSD", "GBPUSD", "AUDUSD", "USDJPY", "USDCAD", "USDCHF", "GBPJPY", "EURJPY", "BTCUSD", "ETHUSD"};
   for(int i = 0; i < ArraySize(B); i++)
      if(StringFind(up, B[i]) >= 0)
         return(B[i]);
   if(StringFind(up, "GOLD") >= 0)
      return("XAUUSD");
   if(StringFind(up, "SILVER") >= 0)
      return("XAGUSD");
   return("");
  }

string Resolve(const string base)
  {
   string best = "";
   int    bestSc = -1;
   int    total = SymbolsTotal(false);
   for(int i = 0; i < total; i++)
     {
      string nm = SymbolName(i, false);
      string up = nm;
      StringToUpper(up);
      int p  = StringFind(up, base);
      int sc = -1;
      if(up == base)
         sc = 1000;
      else
         if(p == 0)
            sc = 600 - (StringLen(up) - StringLen(base));     // XAUUSD.sml, XAUUSDm, XAUUSD_i
         else
            if(p > 0 && p <= 2)
               sc = 400 - (StringLen(up) - StringLen(base));  // #XAUUSD
            else
               if((base == "XAUUSD" && StringFind(up, "GOLD") == 0) || (base == "XAGUSD" && StringFind(up, "SILVER") == 0))
                  sc = 200 - StringLen(up);
      if(sc < 0)
         continue;
      if(SymbolInfoInteger(nm, SYMBOL_VISIBLE) != 0)
         sc += 50;                                           // Market Watch'dagisi - siz savdo qiladigan nom
      if(sc > bestSc)
        {
         bestSc = sc;
         best = nm;
        }
     }
   if(best != "")
      SymbolSelect(best, true);
   return(best);
  }

void SetWant(string &f[], const int m)
  {
   string k = "";
   for(int i = 1; i < m; i++)
      k += f[i] + ",";
   if(k == g_wkey)
      return;
   g_wkey = k;
   int n = m - 1;
   if(n < 0)
      n = 0;
   ArrayResize(g_want, n);
   ArrayResize(g_bsym, n);
   for(int i = 0; i < n; i++)
     {
      g_want[i] = f[i + 1];
      g_bsym[i] = Resolve(f[i + 1]);
     }
  }

//+------------------------------------------------------------------+
//| So'rov matni                                                      |
//+------------------------------------------------------------------+
string Header()
  {
   string base = KnownBase(_Symbol);
   if(base == "")
      base = "-";
   string srv = OneLine(AccountInfoString(ACCOUNT_SERVER));
   StringReplace(srv, " ", "_");
   if(srv == "")
      srv = "-";
   return("AITT1 " + IntegerToString((long)TimeTradeServer()) + " " + IntegerToString(TerminalInfoInteger(TERMINAL_CONNECTED)) + " " +
          IntegerToString(TerminalInfoInteger(TERMINAL_BUILD)) + " " + VER + " " + base + " " + g_inst + "\n" +
          "A " + srv + " " + OneLine(AccountInfoString(ACCOUNT_COMPANY)) + "\n");
  }

// i - instrument, j - taymfreym; full=true: to'liq tarix, aks holda oxirgi bir nechta sham
int AddSeries(string &body, const int i, const int j, const int count, const bool full)
  {
   ENUM_TIMEFRAMES tf = TfAt(j);
   if(full && SeriesInfoInteger(g_bsym[i], tf, SERIES_SYNCHRONIZED) == 0 && g_unsync < 6)
     {
      g_unsync++;          // MT5 tarixni hali yuklayapti - server 30 soniyadan keyin yana so'raydi
      return(0);
     }
   MqlRates r[];
   int n = CopyRates(g_bsym[i], tf, 0, count, r);
   if(n <= 0)
      return(0);
   if(full)
      g_unsync = 0;
   int dg = (int)SymbolInfoInteger(g_bsym[i], SYMBOL_DIGITS);
   StringAdd(body, "C " + g_want[i] + " " + TfName(j) + (full ? " f\n" : " u\n"));
   for(int k = 0; k < n; k++)
      StringAdd(body, IntegerToString((long)r[k].time) + " " + DoubleToString(r[k].open, dg) + " " + DoubleToString(r[k].high, dg) + " " +
                DoubleToString(r[k].low, dg) + " " + DoubleToString(r[k].close, dg) + " " + IntegerToString(r[k].tick_volume) + "\n");
   g_sent += n;
   return(n);
  }

//+------------------------------------------------------------------+
//| HTTP                                                              |
//+------------------------------------------------------------------+
int Post(const string body, string &ans)
  {
   char   data[], res[];
   string rh;
   int n = StringToCharArray(body, data, 0, WHOLE_ARRAY, CP_UTF8);
   if(n > 0)
      ArrayResize(data, n - 1);   // oxirgi 0 baytsiz
   string hdr = "Content-Type: text/plain\r\nX-AITT-Key: " + Key() + "\r\n";
   ResetLastError();
   int code = WebRequest("POST", Base() + "/api/feed", hdr, 20000, data, res, rh);
   g_err = (code == -1) ? GetLastError() : 0;
   ans = (code == -1) ? "" : CharArrayToString(res, 0, WHOLE_ARRAY, CP_UTF8);
   return(code);
  }

string ErrLine(const string ans)
  {
   string L[];
   int n = StringSplit(ans, '\n', L);
   for(int i = 0; i < n; i++)
      if(StringFind(L[i], "E ") == 0)
         return(Trim(StringSubstr(L[i], 2)));
   return("");
  }

bool Handle(const int code, const string ans)
  {
   if(code == -1)
     {
      if(g_err == 4014)
         Status("WebRequest ruxsati yo'q. Tools -> Options -> Expert Advisors: 'Allow WebRequest for listed URL' ni belgilang va " + Base() + " ni qo'shing.");
      else
         Status("Serverga ulanib bo'lmadi (xato " + IntegerToString(g_err) + "). Internetni va sayt manzilini tekshiring.");
      g_wait = TimeLocal() + 15;
      return(false);
     }
   if(code == 401)
     {
      string e = ErrLine(ans);
      Status(e != "" ? e : "Kalit noto'g'ri. Saytda Sozlama -> MT5 ko'prigi -> Kalit yaratish, so'ng InpKey ga qo'ying.");
      g_wait = TimeLocal() + 60;
      return(false);
     }
   if(code != 200)
     {
      string e = ErrLine(ans);
      Status("Server javobi " + IntegerToString(code) + (e == "" ? " - birozdan keyin yana urinaman." : ": " + e));
      g_wait = TimeLocal() + (code == 409 ? 30 : 20);
      return(false);
     }
   g_okAt = TimeLocal();
   g_status = "";
   Parse(ans);
   return(true);
  }

void Parse(const string txt)
  {
   string L[];
   int n = StringSplit(txt, '\n', L);
   string sig[];
   int ns = 0;
   g_msg = "";
   for(int i = 0; i < n; i++)
     {
      string l = Trim(L[i]);
      if(l == "")
         continue;
      string f[];
      int m = StringSplit(l, ' ', f);
      if(m < 1)
         continue;
      if(f[0] == "W")
         SetWant(f, m);
      else
         if(f[0] == "F" && m >= 4)
            QueueFull(f[1] + " " + f[2] + " " + f[3]);
         else
            if(f[0] == "G" && m >= 13)
              {
               ArrayResize(sig, ns + 1);
               sig[ns] = l;
               ns++;
              }
            else
               if(f[0] == "E")
                  g_msg = StringSubstr(l, 2);
     }
   if(InpDraw)
      Draw(sig, ns);
  }

//+------------------------------------------------------------------+
//| Asosiy sikl: avval so'ralgan to'liq tarix, keyin oxirgi shamlar   |
//+------------------------------------------------------------------+
void Cycle()
  {
   if(StringLen(Base()) < 12)
     {
      Status("Sayt manzilini kiriting (InpServer), masalan https://...up.railway.app");
      return;
     }
   if(StringLen(Key()) < 10)
     {
      Status("Saytdagi MT5 kalitini kiriting (InpKey): Sozlama -> MT5 ko'prigi -> Kalit yaratish.");
      return;
     }
   if(TimeLocal() < g_wait)
      return;
   for(int rnd = 0; rnd < 4; rnd++)
     {
      string body = Header();
      string fullKeys = "|";
      int taken = 0;
      while(ArraySize(g_fq) > 0 && taken < 2)
        {
         string q[];
         int qm = StringSplit(g_fq[0], ' ', q);
         RemoveFirst(g_fq);
         if(qm < 3)
            continue;
         int wi = WantIndex(q[0]);
         int wj = TfIndex(q[1]);
         if(wi < 0 || wj < 0 || g_bsym[wi] == "")
            continue;
         int cnt = (int)StringToInteger(q[2]);
         if(cnt < 10)
            cnt = 10;
         if(cnt > 5000)
            cnt = 5000;
         if(AddSeries(body, wi, wj, cnt, true) > 0)
            fullKeys += q[0] + " " + q[1] + "|";
         taken++;
        }
      for(int i = 0; i < ArraySize(g_want); i++)
        {
         if(g_bsym[i] == "")
           {
            body += "M " + g_want[i] + " -\n";
            continue;
           }
         body += "M " + g_want[i] + " " + g_bsym[i] + " " + IntegerToString(SymbolInfoInteger(g_bsym[i], SYMBOL_DIGITS)) + "\n";
         for(int j = 0; j < NTF; j++)
            if(StringFind(fullKeys, "|" + g_want[i] + " " + TfName(j) + "|") < 0)
               AddSeries(body, i, j, 4, false);
        }
      string ans = "";
      int code = Post(body, ans);
      if(!Handle(code, ans))
         break;
      if(ArraySize(g_fq) == 0)
         break;
     }
   Show();
  }

//+------------------------------------------------------------------+
//| Grafikda chizish                                                  |
//+------------------------------------------------------------------+
void Line(const string id, const double price, const color clr, const ENUM_LINE_STYLE st, const int w, const string label)
  {
   string name = PFX + id;
   if(price <= 0)
     {
      ObjectDelete(0, name);
      ObjectDelete(0, name + "_t");
      return;
     }
   datetime t1 = TimeCurrent() - PeriodSeconds(PERIOD_CURRENT) * 40;
   datetime t2 = TimeCurrent();
   if(ObjectFind(0, name) < 0)
      ObjectCreate(0, name, OBJ_TREND, 0, t1, price, t2, price);
   ObjectMove(0, name, 0, t1, price);
   ObjectMove(0, name, 1, t2, price);
   ObjectSetInteger(0, name, OBJPROP_COLOR, clr);
   ObjectSetInteger(0, name, OBJPROP_STYLE, st);
   ObjectSetInteger(0, name, OBJPROP_WIDTH, w);
   ObjectSetInteger(0, name, OBJPROP_RAY_RIGHT, true);
   ObjectSetInteger(0, name, OBJPROP_SELECTABLE, false);
   ObjectSetInteger(0, name, OBJPROP_BACK, true);
   ObjectSetString(0, name, OBJPROP_TOOLTIP, label + " " + DoubleToString(price, _Digits));

   string tn = name + "_t";
   if(ObjectFind(0, tn) < 0)
      ObjectCreate(0, tn, OBJ_TEXT, 0, t1, price);
   ObjectMove(0, tn, 0, t1, price);
   ObjectSetString(0, tn, OBJPROP_TEXT, label + "  " + DoubleToString(price, _Digits));
   ObjectSetString(0, tn, OBJPROP_FONT, "Arial");
   ObjectSetInteger(0, tn, OBJPROP_FONTSIZE, 8);
   ObjectSetInteger(0, tn, OBJPROP_COLOR, clr);
   ObjectSetInteger(0, tn, OBJPROP_ANCHOR, ANCHOR_LEFT_LOWER);
   ObjectSetInteger(0, tn, OBJPROP_SELECTABLE, false);
  }

void Zone(const string id, const double lo, const double hi, const color clr)
  {
   string name = PFX + id;
   datetime t1 = TimeCurrent() - PeriodSeconds(PERIOD_CURRENT) * 40;
   datetime t2 = TimeCurrent() + PeriodSeconds(PERIOD_CURRENT) * 20;
   if(ObjectFind(0, name) < 0)
      ObjectCreate(0, name, OBJ_RECTANGLE, 0, t1, hi, t2, lo);
   ObjectMove(0, name, 0, t1, hi);
   ObjectMove(0, name, 1, t2, lo);
   ObjectSetInteger(0, name, OBJPROP_COLOR, clr);
   ObjectSetInteger(0, name, OBJPROP_FILL, true);
   ObjectSetInteger(0, name, OBJPROP_BACK, true);
   ObjectSetInteger(0, name, OBJPROP_SELECTABLE, false);
  }

string StText(const string s)
  {
   if(s == "open")
      return("savdo ochiq");
   if(s == "pending")
      return("kirish kutilmoqda");
   return(s);
  }

// G <id> <intra|scalp> <buy|sell> <pending|open> <bal> <kirish> <SL> <TP1> <TP2> <TP3> <zona past> <zona yuqori>
void Draw(string &sig[], const int ns)
  {
   string keep = "|";
   string ids[] = {"e", "sl", "t1", "t2", "t3"};
   bool   iDone = false, sDone = false;
   g_sig = "";
   for(int k = 0; k < ns; k++)
     {
      string f[];
      if(StringSplit(sig[k], ' ', f) < 13)
         continue;
      bool sc = (f[2] == "scalp");
      if((sc && sDone) || (!sc && iDone))
         continue;                      // har turdan faqat eng yangisi
      if(sc)
         sDone = true;
      else
         iDone = true;
      string p   = sc ? "s" : "i";
      bool   buy = (f[3] == "buy");
      string tag = "#" + f[1] + " " + (buy ? "BUY" : "SELL") + (f[5] == "-1" ? "" : " bal " + f[5]);
      double el  = StringToDouble(f[11]);
      double eh  = StringToDouble(f[12]);
      if(!sc && el > 0 && eh > 0)
        {
         Zone(p + "z", el, eh, buy ? C'38,79,170' : C'150,52,44');
         keep += PFX + p + "z|";
        }
      color ce = sc ? clrGold : (buy ? clrDodgerBlue : clrOrangeRed);
      ENUM_LINE_STYLE ls = sc ? STYLE_DOT : STYLE_SOLID;
      Line(p + "e",  StringToDouble(f[6]),  ce, ls, 2, tag + (f[4] == "open" ? " - kirildi" : " - kirish"));
      Line(p + "sl", StringToDouble(f[7]),  clrTomato, ls, 1, "SL");
      Line(p + "t1", StringToDouble(f[8]),  clrMediumSeaGreen, ls, 1, "TP1");
      Line(p + "t2", StringToDouble(f[9]),  clrMediumSeaGreen, STYLE_DASH, 1, "TP2");
      Line(p + "t3", StringToDouble(f[10]), clrMediumSeaGreen, STYLE_DASH, 1, "TP3");
      for(int q = 0; q < ArraySize(ids); q++)
         keep += PFX + p + ids[q] + "|" + PFX + p + ids[q] + "_t|";
      g_sig += (g_sig == "" ? "" : "\n") + (sc ? "Skalp " : "Intraday ") + tag + " - " + StText(f[4]);
     }
   for(int i = ObjectsTotal(0, -1, -1) - 1; i >= 0; i--)
     {
      string nm = ObjectName(0, i, -1, -1);
      if(StringFind(nm, PFX) == 0 && StringFind(keep, "|" + nm + "|") < 0)
         ObjectDelete(0, nm);
     }
   ChartRedraw();
  }

//+------------------------------------------------------------------+
//| Grafikdagi holat matni                                            |
//+------------------------------------------------------------------+
void Status(const string m)
  {
   g_status = m;
   Show();
  }

void Show()
  {
   string s = "AITT ko'prik v" + VER + " - savdo qilmaydi\n";
   if(g_okAt > 0)
      s += "Server: ulangan, oxirgi javob " + IntegerToString((long)(TimeLocal() - g_okAt)) + " s oldin\n";
   else
      s += "Server: hali ulanmagan\n";
   s += "Hisob: " + AccountInfoString(ACCOUNT_SERVER) + (TerminalInfoInteger(TERMINAL_CONNECTED) != 0 ? "" : "  (broker bilan aloqa yo'q!)") + "\n";
   string ls = "";
   for(int i = 0; i < ArraySize(g_want); i++)
      ls += (i > 0 ? ", " : "") + g_want[i] + (g_bsym[i] == "" ? " (topilmadi)" : (g_bsym[i] == g_want[i] ? "" : "=" + g_bsym[i]));
   if(ls != "")
      s += "Yuborilmoqda: " + ls + "\n";
   if(ArraySize(g_fq) > 0)
      s += "Tarix yuborilmoqda: yana " + IntegerToString(ArraySize(g_fq)) + " ta qator\n";
   if(g_status != "")
      s += "! " + g_status + "\n";
   if(g_msg != "")
      s += "Server: " + g_msg + "\n";
   if(g_sig != "")
      s += g_sig + "\n";
   Comment(s);
  }
//+------------------------------------------------------------------+
