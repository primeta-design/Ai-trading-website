"""1) Vaqt qonuniyati: seans bloklari, «kechasi uzun» (NY yopilishi -> 08:00 ET), swap stresi, 92 ta 15-daqiqalik slot, volatillik soati.
   DATA=… python3 time_of_day.py   →  out/time.json"""
from common import *

df = bars('M15'); S = session_table(df)
print('yaroqli seanslar:', len(S), ' xarajat (aylanma $%.1f spred) oʻrtacha %.2f bp' % (SPREAD, S.cost.mean()))
R = {'bars': int(len(df)), 'sessions': int(len(S)), 'from': str(S.index[0].date()), 'to': str(S.index[-1].date()), 'cost_bp': round(float(S.cost.mean()), 2)}
S['gap'] = L(S.open, S.prev_close); S['asia'] = L(S.e3, S.a0); S['lon'] = L(S.n8, S.e3)
S['nyam'] = L(S.n12, S.n8); S['nypm'] = L(S.close, S.n12); S['ny'] = L(S.close, S.n8)
S['on03'] = L(S.e3, S.prev_close); S['on08'] = L(S.n8, S.prev_close); S['on12'] = L(S.n12, S.prev_close); S['full'] = L(S.close, S.prev_close)
print('\n=== Bloklar (har kun, bp, spredsiz) ===')
R['blocks'] = {}
for k in ('gap', 'asia', 'lon', 'nyam', 'nypm', 'ny', 'full'):
    r = summ(S[k], S.index); show(k, r); R['blocks'][k] = r
print('\n=== «Kechasi uzun»: oldingi yopilish -> X (ET) ===')
R['overnight'] = {}
for k in ('on03', 'on08', 'on12'):
    g = summ(S[k], S.index); n_ = summ(S[k] - S.cost, S.index)
    show(k + ' spredsiz', g); show(k + ' spreddan keyin', n_); R['overnight'][k] = dict(gross=g, net=n_)
wk = S.gapdays >= 3
R['overnight']['on08_wk'] = summ(S.on08[wk] - S.cost[wk], S.index[wk]); R['overnight']['on08_tf'] = summ(S.on08[~wk] - S.cost[~wk], S.index[~wk])
show('on08 dushanba seansi (hafta oxiri)', R['overnight']['on08_wk']); show('on08 sesh-juma', R['overnight']['on08_tf'])
R['on08_usd'] = round(float((S.n8 - S.prev_close).mean()), 2)
# Rollover (17:00 NY) dan OʻTMAYDIGAN variant: 18:00 ochilishida (a0) yoki ochilishdan 30 daqiqa keyin (a30) kirib, 08:00 da chiqish — swap yechilmaydi.
R['night18'] = {}
for k, a in (('a0', 'a0'), ('a30', 'a30')):
    g = L(S.n8, S[a]); r_g = summ(g, S.index); r_n = summ(g - S.cost, S.index)
    R['night18'][k] = dict(gross=r_g['mean'], gross_t=r_g['t'], net=r_n['mean'], net_t=r_n['t'], sd=r_g['sd'], usd=round(float((S.n8 - S[a]).mean()), 2),
                           train=r_n['train']['mean'], val=r_n['val']['mean'], final=r_n['final']['mean'], ypos=r_n['ypos'], ytot=r_n['ytot'])
    show('on08 rollover siz (%s -> 08:00) spreddan keyin' % a, r_n)
rc = S.iloc[-63:]; rn = summ(rc.on08 - rc.cost, rc.index)
R['recent'] = dict(n=int(len(rc)), from_=str(rc.index[0].date()), to=str(rc.index[-1].date()), net=rn['mean'], hit=round(float((rc.on08 > 0).mean()), 3), net_hit=round(float(((rc.on08 - rc.cost) > 0).mean()), 3))
print('oxirgi 63 seans (kechasi, spreddan keyin):', R['recent'], ' oʻrtacha $/unsiya (spredsiz):', R['on08_usd'])
nq = (S.on08 - S.cost).groupby(S.index.to_period('Q')).agg(['mean', 'count'])
R['quarters'] = {str(k): dict(net=round(float(v['mean']), 2), n=int(v['count'])) for k, v in nq.tail(8).iterrows()}
print('oxirgi 8 chorak (kechasi net, bp):', {k: v['net'] for k, v in R['quarters'].items()})
print('\n=== swap stresi (uzun pozitsiya; hafta oxiri 3 kecha) ===')
R['swap'] = {}
for rate in (0.0, 0.03, 0.05, 0.07):
    sw = rate / 360 * 1e4 * np.where(wk, 3.0, 1.0)
    r = summ(S.on08 - S.cost - sw, S.index); show(f'on08 spred+swap {int(rate*100)}%/yil', r); R['swap'][str(int(rate * 100))] = r
print('\n=== 15-daqiqalik slotlar (har sham oʻz o->c, ET) ===')
df['r'] = 1e4 * np.log(df.c / df.o); df['usd'] = df.c - df.o
df['yr'] = df.et.dt.year; df['split'] = np.where(df.yr <= 2023, 'train', np.where(df.yr == 2024, 'val', 'final'))
rows = []
for sm, g in df.groupby('sm'):
    n, m, s, t = tstat(g.r.values); h = ((sm + 18 * 60) % 1440)
    rows.append(dict(et='%02d:%02d' % (h // 60, h % 60), n=int(n), mean=round(float(m), 3), t=round(float(t), 2), usd=round(float(g.usd.mean()), 3),
                     tr=round(float(g[g.split == 'train'].r.mean()), 3), va=round(float(g[g.split == 'val'].r.mean()), 3), fi=round(float(g[g.split == 'final'].r.mean()), 3)))
SL = pd.DataFrame(rows); SL = SL[SL.n >= 1000].reset_index(drop=True); top = SL.reindex(SL.t.abs().sort_values(ascending=False).index).head(8)
print(top.to_string(index=False)); print('|t|>2:', int((SL.t.abs() > 2).sum()), 'of', len(SL), ' |t|>3:', int((SL.t.abs() > 3).sum()))
R['slots'] = {'top': top.to_dict('records'), 'n': int(len(SL)), 't2': int((SL.t.abs() > 2).sum()), 't3': int((SL.t.abs() > 3).sum())}
df['hr'] = ((df.sm + 18 * 60) % 1440) // 60
H = df.groupby('hr').r.agg(['std', 'count']); R['vol_by_hr'] = [round(float(v), 2) if c > 1000 else None for v, c in zip(H['std'], H['count'])]
print('volatillik (15 daq. sham o->c sd, bp) ET soat boʻyicha:', R['vol_by_hr'])
dump('time', R)
S.to_pickle(os.path.join(OUT, 'S.pkl'))
