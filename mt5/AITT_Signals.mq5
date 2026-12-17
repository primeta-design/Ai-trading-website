//+------------------------------------------------------------------+
//| AITT_Signals.mq5 - AI treyding tahlilchisi signallari             |
//| Telegram bot (Google Apps Script) topgan darajalarni grafikda     |
//| chizadi va telefonga push xabar yuboradi. SAVDO QILMAYDI.         |
//+------------------------------------------------------------------+
#property copyright "AI treyding tahlilchisi"
#property version   "1.00"
#property description "Bot topgan SMC (intraday) va skalp darajalarini broker narxida chizadi, push xabar yuboradi. Savdo qilmaydi."

input string InpUrl        = "";       // Bot Web app manzili (.../exec)
input string InpKey        = "";       // Botga yuborgan kodingiz (masalan P3BGWM)
input string InpSymbol     = "XAUUSD"; // Saytdagi instrument nomi
input int    InpRefresh    = 60;       // Yangilash oraligi, soniya
input int    InpMinScore   = 85;       // Intraday xabari: minimal bal
input int    InpScalpScore = 75;       // Skalp xabari: minimal bal
input bool   InpPush       = true;     // Telefonga push (MetaQuotes ID kerak)
input bool   InpAlert      = true;     // Terminalda Alert oynasi
input bool   InpOffset     = true;     // Broker narxiga moslash (avto farq)

#define PFX "AITT_"
string   g_seen   = "";
datetime g_warned = 0;

//+------------------------------------------------------------------+
int OnInit()
  {
   if(StringLen(InpUrl) < 10)
      Print("AITT: InpUrl bo'sh. Apps Script'da Deploy -> Web app manzilini kiriting.");
   EventSetTimer((int)MathMax(15, InpRefresh));
   Refresh();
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
void OnTimer() { Refresh(); }

//+------------------------------------------------------------------+
//| HTTP: Google javobi yo'naltirish (302) bilan keladi               |
//+------------------------------------------------------------------+
string HeaderValue(const string hdr, const string name)
  {
   string lines[];
   int n = StringSplit(hdr, '\n', lines);
   for(int i = 0; i < n; i++)
     {
      string l = lines[i];
      StringTrimLeft(l);
      StringTrimRight(l);
      int p = StringFind(l, ":");
      if(p <= 0)
         continue;
      if(StringCompare(StringSubstr(l, 0, p), name, false) == 0)
        {
         string v = StringSubstr(l, p + 1);
         StringTrimLeft(v);
         StringTrimRight(v);
         return(v);
        }
     }
   return("");
  }

string HttpGet(string url)
  {
   char   data[], res[];
   string hdr;
   for(int hop = 0; hop < 4; hop++)
     {
      ResetLastError();
      int code = WebRequest("GET", url, "", 7000, data, res, hdr);
      if(code == -1)
        {
         int err = GetLastError();
         if(TimeCurrent() - g_warned > 600)
           {
            g_warned = TimeCurrent();
            Print("AITT: WebRequest xatosi ", err, ". Servis -> Sozlamalar -> Ekspert maslahatchilari: ",
                  "https://script.google.com va https://script.googleusercontent.com manzillarini ruxsat ro'yxatiga qo'shing.");
           }
         return("");
        }
      if(code >= 300 && code < 400)
        {
         string loc = HeaderValue(hdr, "Location");
         if(loc == "")
            return("");
         url = loc;
         continue;
        }
      if(code != 200)
        {
         Print("AITT: HTTP ", code);
         return("");
        }
      return(CharArrayToString(res, 0, WHOLE_ARRAY, CP_UTF8));
     }
   return("");
  }

//+------------------------------------------------------------------+
//| "kalit=qiymat" qatorlari                                          |
//+------------------------------------------------------------------+
string Val(string &L[], const int n, const string key)
  {
   string pre = key + "=";
   for(int i = 0; i < n; i++)
      if(StringFind(L[i], pre) == 0)
        {
         string v = StringSubstr(L[i], StringLen(pre));
         StringTrimRight(v);
         return(v);
        }
   return("");
  }

double Num(string &L[], const int n, const string key)
  {
   string v = Val(L, n, key);
   if(v == "")
      return(EMPTY_VALUE);
   return(StringToDouble(v));
  }

int ServerShift()
  {
   // broker server vaqti - UTC (soniya), 30 daqiqaga yaxlitlangan
   double d = (double)(TimeTradeServer() - TimeGMT());
   return((int)(MathRound(d / 1800.0) * 1800));
  }

//+------------------------------------------------------------------+
//| Chizish                                                           |
//+------------------------------------------------------------------+
void Line(const string id, const double price, const color clr, const ENUM_LINE_STYLE st, const int w, const string label)
  {
   string name = PFX + id;
   if(price == EMPTY_VALUE || price <= 0)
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
   if(lo == EMPTY_VALUE || hi == EMPTY_VALUE || lo <= 0 || hi <= 0)
     {
      ObjectDelete(0, name);
      return;
     }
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

void Notify(const string msg)
  {
   if(InpAlert)
      Alert(msg);
   if(InpPush && !SendNotification(msg))
      Print("AITT: push yuborilmadi - Servis -> Sozlamalar -> Bildirishnomalar'da MetaQuotes ID ni kiriting.");
  }

string St(const string s)
  {
   if(s == "in")      return("narx zonada");
   if(s == "wait")    return("zonaga qaytishi kutilmoqda");
   if(s == "deep")    return("zonadan o'tib ketdi");
   if(s == "go")      return("KIRISH");
   if(s == "pending") return("LIMIT");
   if(s == "zone")    return("OTE zonasida");
   if(s == "late")    return("kech qoldi");
   return(s);
  }

//+------------------------------------------------------------------+
void Refresh()
  {
   if(StringLen(InpUrl) < 10)
     {
      Comment("AITT: InpUrl (bot Web app manzili) kiritilmagan.");
      return;
     }
   string url = InpUrl + (StringFind(InpUrl, "?") >= 0 ? "&" : "?") + "k=" + InpKey + "&s=" + InpSymbol;
   string txt = HttpGet(url);
   if(txt == "")
      return;
   string L[];
   int n = StringSplit(txt, '\n', L);
   string err = Val(L, n, "err");
   if(err != "")
     {
      Comment(err == "key" ? "AITT: kod noto'g'ri (InpKey) - botga yuborgan kodingizni kiriting."
                           : "AITT: hali signal yo'q - bot ishlayotganini /holat bilan tekshiring.");
      return;
     }

   // broker narxi bilan farq: oxirgi yopilgan M15 sham
   double off = 0.0;
   if(InpOffset)
     {
      double pc = Num(L, n, "pc");
      long   pt = StringToInteger(Val(L, n, "pt"));
      if(pc != EMPTY_VALUE && pt > 0)
        {
         datetime bt = (datetime)(pt + ServerShift());
         int sh = iBarShift(_Symbol, PERIOD_M15, bt, true);
         if(sh >= 0)
           {
            double bc = iClose(_Symbol, PERIOD_M15, sh);
            if(bc > 0 && MathAbs(bc - pc) < pc * 0.01)
               off = bc - pc;
           }
        }
     }

   long   t    = StringToInteger(Val(L, n, "t"));
   int    age  = (int)((long)TimeGMT() - t);
   string idir = Val(L, n, "idir"), ist = Val(L, n, "ist"), sdir = Val(L, n, "sdir"), sst = Val(L, n, "sst");
   double isc  = Num(L, n, "isc"),  ssc = Num(L, n, "ssc");
   bool   iOn  = (idir == "buy" || idir == "sell");
   bool   sOn  = (sdir == "buy" || sdir == "sell") && (sst == "go" || sst == "pending" || sst == "zone" || sst == "wait");
   double a    = off;

   // intraday zona va darajalar
   if(iOn)
     {
      Zone("iz", Num(L, n, "iel") + a, Num(L, n, "ieh") + a, idir == "buy" ? C'38,79,170' : C'150,52,44');
      Line("isl", Num(L, n, "isl") + a, clrTomato, STYLE_SOLID, 2, "SL");
      Line("it1", Num(L, n, "it1") + a, clrMediumSeaGreen, STYLE_SOLID, 2, "TP1");
      Line("it2", Num(L, n, "it2") + a, clrMediumSeaGreen, STYLE_DASH, 1, "TP2");
     }
   else
     {
      Zone("iz", EMPTY_VALUE, EMPTY_VALUE, clrNONE);
      Line("isl", EMPTY_VALUE, clrNONE, STYLE_SOLID, 1, "");
      Line("it1", EMPTY_VALUE, clrNONE, STYLE_SOLID, 1, "");
      Line("it2", EMPTY_VALUE, clrNONE, STYLE_SOLID, 1, "");
     }

   // skalp darajalari
   if(sOn)
     {
      Line("se",  Num(L, n, "se")  + a, clrGold, STYLE_SOLID, 2, "Skalp kirish");
      Line("ssl", Num(L, n, "ssl") + a, clrOrangeRed, STYLE_DOT, 1, "Skalp SL");
      Line("st1", Num(L, n, "st1") + a, clrLimeGreen, STYLE_DOT, 1, "Skalp TP1");
      Line("st2", Num(L, n, "st2") + a, clrLimeGreen, STYLE_DOT, 1, "Skalp TP2");
      Line("st3", Num(L, n, "st3") + a, clrLimeGreen, STYLE_DOT, 1, "Skalp TP3");
     }
   else
     {
      string ids[] = {"se", "ssl", "st1", "st2", "st3"};
      for(int i = 0; i < ArraySize(ids); i++)
         Line(ids[i], EMPTY_VALUE, clrNONE, STYLE_SOLID, 1, "");
     }
   ChartRedraw();

   // xabarlar: har yangi setap uchun bir marta
   if(iOn && isc != EMPTY_VALUE && isc >= InpMinScore && (ist == "wait" || ist == "in"))
     {
      string key = "i" + idir + Val(L, n, "iel") + Val(L, n, "isl");
      if(StringFind(g_seen, key) < 0)
        {
         g_seen = StringSubstr(g_seen + "|" + key, (int)MathMax(0, StringLen(g_seen) - 900));
         Notify(StringFormat("AITT %s %s bal %d: zona %s-%s, SL %s, TP1 %s",
                             InpSymbol, idir == "buy" ? "BUY" : "SELL", (int)isc,
                             DoubleToString(Num(L, n, "iel") + a, _Digits), DoubleToString(Num(L, n, "ieh") + a, _Digits),
                             DoubleToString(Num(L, n, "isl") + a, _Digits), DoubleToString(Num(L, n, "it1") + a, _Digits)));
        }
     }
   if(sOn && ssc != EMPTY_VALUE && ssc >= InpScalpScore && (sst == "go" || sst == "pending"))
     {
      string key = "s" + sdir + Val(L, n, "se") + Val(L, n, "ssl");
      if(StringFind(g_seen, key) < 0)
        {
         g_seen = StringSubstr(g_seen + "|" + key, (int)MathMax(0, StringLen(g_seen) - 900));
         Notify(StringFormat("AITT skalp %s %s %s: %s, SL %s, TP1 %s",
                             sst == "go" ? "KIRISH" : "LIMIT", InpSymbol, sdir == "buy" ? "BUY" : "SELL",
                             DoubleToString(Num(L, n, "se") + a, _Digits), DoubleToString(Num(L, n, "ssl") + a, _Digits),
                             DoubleToString(Num(L, n, "st1") + a, _Digits)));
        }
     }

   string ln1 = iOn ? StringFormat("Intraday: %s, bal %d - %s", idir == "buy" ? "BUY" : "SELL", (int)isc, St(ist)) : "Intraday: setap yo'q";
   string ln2 = (sdir == "buy" || sdir == "sell") ? StringFormat("Skalp: %s %s, bal %d", sdir == "buy" ? "BUY" : "SELL", St(sst), (int)ssc) : "Skalp: setap yo'q";
   Comment(StringFormat("AITT - %s  (savdo qilmaydi)\n%s\n%s\nYangilandi: %d daqiqa oldin%s\nBroker narxi farqi: %s",
                        InpSymbol, ln1, ln2, (int)MathMax(0, age / 60), age > 900 ? "  - ESKI, bot ishlayaptimi?" : "",
                        DoubleToString(off, _Digits)));
  }
//+------------------------------------------------------------------+
