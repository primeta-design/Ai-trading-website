# i18n/dict.json (uz → [en, ru]) dan assets/i18n-dict.js ni yasaydi.  python3 i18n/build.py [qoʻshiladigan.json …]
import json, sys, os
here=os.path.dirname(os.path.abspath(__file__)); p=os.path.join(here,'dict.json')
d=json.load(open(p)) if os.path.exists(p) else {}
for f in sys.argv[1:]:
    for k,v in json.load(open(f)).items(): d[k]=v
d=dict(sorted(d.items()))
json.dump(d,open(p,'w'),ensure_ascii=False,indent=0)
js='/* Lugʻat: oʻzbekcha asl matn → [English, Русский]. {0}, {1} — raqam, vaqt, sana yoki tiker joyi. i18n/dict.json dan yasalgan: python3 i18n/build.py */\nwindow.I18N_DICT='+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n'
open(os.path.join(here,'..','assets','i18n-dict.js'),'w').write(js)
print(len(d),'entries')
