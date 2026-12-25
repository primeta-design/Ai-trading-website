'use strict';
/* Tahlil (lib/analyze.js) → Claude oson oʻqiydigan qisqa inglizcha JSON: Claude ulagichi (lib/mcp.js) va AI sahifasidagi Claude suhbati bir xil maʼlumot oladi */
const iso = t => (t == null ? null : new Date(t * 1e3).toISOString().slice(0, 16) + 'Z'), dir = v => (v > 0 ? 'up' : v < 0 ? 'down' : 'flat'), sd = s => (s > 0 ? 'resistance (above price)' : 'support (below price)');
const named = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [NAMES[k], v])), NAMES = { snr: 'SNR', hl: 'old high/low', rnd: 'round number', fib: 'Fibonacci', ob: 'order block', ict: 'FVG / liquidity', tl: 'trendline', flat: 'range edge', ma: 'moving average' };

function brief(f) {
  return {
    symbol: 'XAUUSD', time_utc: iso(f.t), price: f.p, price_is_live: !!f.live, market: f.stop === 'closed' ? 'closed' : 'open', atr_h1: f.atr, one_pip: 0.1, trend_ema20_50: Object.fromEntries(Object.entries(f.tr || {}).map(([k, v]) => [k, dir(v)])), indicators_up_down_of_13: f.vt, structure: Object.fromEntries(Object.entries(f.str).map(([k, x]) => [k, { bias: dir(x.s), last_event: x.n ? `${x.n} ${dir(x.d)} at ${x.p}` : null, at: iso(x.t) }])),
    strong_zones: f.zones.map(x => ({ price: x.p, from: x.lo, to: x.hi, side: sd(x.s), strategies_agree: `${x.n} of 9`, strategies: named(x.f), pips_away: x.d })),
    snr_lines: f.snr.map(x => ({ price: x.p, from: x.lo, to: x.hi, side: x.p >= f.p ? 'resistance' : 'support', touches: Object.fromEntries(x.tf), strength: ['', 'medium', 'strong', 'very strong'][x.g], first_touch: iso(x.t), pips_away: x.d })),
    trendlines: f.tl.map(x => ({ timeframe: x.tf, kind: x.s > 0 ? 'support line under lows' : 'resistance line over highs', slope: x.up ? 'up' : 'down', touches: x.n, price_now: x.now, start: [iso(x.a[0]), x.a[1]], last_touch: [iso(x.b[0]), x.b[1]], broken_at: iso(x.x), retested_at: iso(x.r) })),
    ranges: f.flat.map(x => ({ timeframe: x.tf, high: x.hi, low: x.lo, from: iso(x.t1), to: iso(x.t2), candles: x.n, state: x.s ? `broke ${dir(x.s)}${x.k ? ', then came back inside (failed breakout so far)' : ''}` : 'price still inside', broke_at: iso(x.b), retested_at: iso(x.r), continued_after_retest: !!x.g })),
    order_blocks: f.ob.map(x => ({ timeframe: x.tf, kind: x.s > 0 ? 'bullish' : 'bearish', from: x.lo, to: x.hi, at: iso(x.t) })), fair_value_gaps: f.fvg.map(x => ({ timeframe: x.tf, kind: x.s > 0 ? 'bullish' : 'bearish', from: x.lo, to: x.hi, at: iso(x.t) })), equal_highs_lows: f.liq.map(x => ({ timeframe: x.tf, kind: x.n, price: x.p })), sweeps: f.swp.map(x => ({ timeframe: x.tf, side: x.s > 0 ? 'lows swept' : 'highs swept', price: x.p, at: iso(x.t) })),
    fibonacci: f.fib.slice(0, 16).map(x => `${x.p} (${x.n} ${x.tf})`), highs_lows: f.hl.map(x => `${x.p} ${x.n}${x.u ? '' : ' (already touched)'}`), round_numbers: f.rnd.map(x => x.p), moving_averages: f.ma.map(x => `${x.n} ${x.tf}: ${x.p}`),
    robot_zones: (f.rz || []).map(x => ({ side: x.s > 0 ? 'BUY if price breaks above' : 'SELL if price breaks below', level: x.L, checks_passed: x.n == null ? null : `${x.n}/5 (needs 3)`, pips_away: x.d, plan: { entry: x.px, sl: x.sl, target: x.tp }, strategies_near_level: named(x.k) })), strategies_signalling_now: (f.sig || []).map(x => `${x.d > 0 ? 'BUY' : 'SELL'} ${x.n}${x.st ? ` [${x.st} in backtest]` : ''}`), strong_usd_news: f.news ? { utc: new Date(f.news.t).toISOString().slice(0, 16) + 'Z', title: f.news.n } : null,
    note: 'Information, not signals. In 20 years of tests neither the number of agreeing strategies nor SNR, trendline or range-retest patterns alone gave a stable edge after costs. The only tested signal is the robot zone breakout.'
  };
}
/* bitta narx tekshiruvi (analyze.check) */
const checked = c => ({ price: c.p, from: c.lo, to: c.hi, side: c.s > 0 ? 'at or above price' : 'below price', pips_away: c.d, strategies_agree: `${c.n} of 9`, strategies: named(c.f), note: 'Agreement marks a place to watch; in tests it did not raise accuracy by itself.' });
module.exports = { brief, checked, iso };
