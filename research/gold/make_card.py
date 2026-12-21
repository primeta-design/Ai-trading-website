"""4) Saytdagi «Oltin harakati» kartasi uchun maʼlumot: out/*.json → assets/goldrep-data.js   (python3 make_card.py)
Raqamlar qoʻlda yozilmaydi — hammasi 01–03 skript natijalaridan olinadi."""
import json, os
here = os.path.dirname(os.path.abspath(__file__)); out = lambda n: json.load(open(os.path.join(here, 'out', n + '.json')))
T, R = out('time'), out('rules'); RB = out('robot') if os.path.exists(os.path.join(here, 'out', 'robot.json')) else None
B = T['blocks']; ON = T['overnight']['on08']; H = R['hyp']; J = R['judas']; BR = R['brk']
LV = dict(events=608344, bounce=50.4, rnd=47.8)       # research/levels (v45): qaytish ulushi va tasodifiy daraja
j = lambda d: [v for k, v in d.items()]
def rng(d, f): xs = [v[f] for v in d.values()]; return min(xs), max(xs)
jn = [v['n'] for v in J.values()]; jr = [v['avgR'] for v in J.values()]
tr = R['trend']; d100 = tr['Donchian 100/50 uzun']; bh = tr['Buy&Hold']
G = R['gap']['gap10_+1h']
SL = {x['et']: x for x in T['slots']['top']}
assert '05:15' in SL and '16:45' in SL, 'slot ro‘yxatida 05:15 / 16:45 yo‘q'
data = dict(
    v=1, from_=T['from'], to=T['to'], sessions=T['sessions'], bars=T['bars'], spread=0.4, cost_bp=T['cost_bp'],
    vol=T['vol_by_hr'],
    blocks=[dict(id=k, mean=B[k]['mean'], hit=round(B[k]['hit'] * 100, 1), yp=B[k]['ypos'], yt=B[k]['ytot'], tr=B[k]['train']['mean'], va=B[k]['val']['mean'], fi=B[k]['final']['mean']) for k in ('asia', 'lon', 'nyam', 'nypm', 'gap')],
    night=dict(gross=ON['gross']['mean'], gross_t=ON['gross']['t'], net=ON['net']['mean'], net_t=ON['net']['t'], hit=round(ON['gross']['hit'] * 100, 1), usd=T['on08_usd'], sd=ON['gross']['sd'], n=ON['gross']['n'], n18=T['night18'],
               yp=ON['net']['ypos'], yt=ON['net']['ytot'], tr=ON['net']['train']['mean'], va=ON['net']['val']['mean'], fi=ON['net']['final']['mean'],
               swap5=T['swap']['5']['mean'], swap5_t=T['swap']['5']['t'], recent=T['recent'], quarters=[[k, v['net']] for k, v in T['quarters'].items()]),
    ideas=dict(
        lvl=LV, robot=dict(n=RB['n'], R=RB['meanR'], t=RB['t'], buy=RB['dir']['buy']['R'], sell=RB['dir']['sell']['R']) if RB else None,
        night=dict(net=ON['net']['mean'], t=ON['net']['t']), asia=dict(mean=B['asia']['mean'], t=B['asia']['t'], yp=B['asia']['ypos'], yt=B['asia']['ytot']),
        gap=dict(tr=B['gap']['train']['mean'], late=round((B['gap']['val']['mean'] * B['gap']['val']['n'] + B['gap']['final']['mean'] * B['gap']['final']['n']) / (B['gap']['val']['n'] + B['gap']['final']['n']), 2)),
        slots=dict(n=T['slots']['n'], a=SL['05:15']['mean'], b=SL['16:45']['mean'], ua=SL['05:15']['usd'], ub=SL['16:45']['usd']),
        judas=dict(n0=min(jn), n1=max(jn), r0=min(jr), r1=max(jr)),
        brk=dict(n=BR['Osiyo->London+NY(12:00) BRK sl=opp tp=1.5']['n'], R=BR['Osiyo->London+NY(12:00) BRK sl=opp tp=1.5']['avgR'], t=BR['Osiyo->London+NY(12:00) BRK sl=opp tp=1.5']['t_R']),
        mom=dict(n=R['mom']['n'], t=R['mom']['mean_t']), hyp=dict(n=10),
        wgap=dict(n=G['n'], net=G['net'], t=G['t']), fomc=dict(n=R['fomc']['n'], mv=R['fomc']['move_fomc'], base=R['fomc']['move_other'], t=max(abs(R['fomc']['post']['t']), abs(R['fomc']['post2']['t']))),
        trend=dict(annual=d100['annual'], dd=d100['maxdd'], bh_dd=bh['maxdd'], bh=bh['annual'], entries=d100['entries']),
    ))
# ---- makro omillar (research/macro/drivers.py → out/drivers.json) ----
MP = os.path.join(here, '..', 'macro', 'out', 'drivers.json')
if os.path.exists(MP):
    M = json.load(open(MP)); A = M['A_td']['all']; Bq = M['B_td']; Cq = M['C']; Dq = M['D']; Eq = M['E']; Hq = M['H']; sma = Dq['sma200_longonly']; bhq = Dq['buyhold']
    rate = Hq['real_foiz']; usd = Hq['dollar']
    data['v'] = 2
    data['macro'] = dict(
        days=M['data']['td']['n'], y0=int(M['data']['td']['from_'][:4]), y1=int(M['data']['td']['to'][:4]),
        r2=dict(d=A['r2'], w=Cq['hafta']['contemp']['all']['r2'], m=Cq['oy']['contemp']['all']['r2']),
        oos=dict(d=Bq['oos_r2'], w=Cq['hafta']['oos_r2'], m=Cq['oy']['oos_r2']),
        beta=A['beta'], bt=A['t'], hit=round(Bq['oos_hit']['hit'] * 100, 1), z=Bq['oos_hit']['z'], net=Bq['all_oos']['net_bp'], net_t=Bq['all_oos']['net_t'],
        resid=dict(c=Eq['residual']['corr'], t=Eq['residual']['t']),
        trend=dict(annual=sma['annual'], bh=bhq['annual'], dd=sma['maxdd'], bh_dd=bhq['maxdd'], sharpe=sma['sharpe'], bh_sharpe=bhq['sharpe'], flips=sma['flips']),
        robot=dict(n=Hq['n'], usd=dict(a=usd['R_a'], b=usd['R_b'], d=usd['diff'], t=usd['t']),
                   rate=dict(a=rate['R_a'], b=rate['R_b'], d=rate['diff'], t=rate['t'], tc=rate['t_cl'], s=[rate['by_split'][k]['diff'] for k in ('train', 'val', 'final')])))
data['from'] = data.pop('from_')
js = '/* «Oltin harakati» kartasi maʼlumoti — research/gold/make_card.py yasagan (qoʻlda oʻzgartirmang). */\nwindow.GOLDREP=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
p = os.path.join(here, '..', '..', 'assets', 'goldrep-data.js'); open(p, 'w').write(js); print(len(js), 'bayt →', os.path.abspath(p)); print(json.dumps(data['ideas'], ensure_ascii=False)[:1400])
