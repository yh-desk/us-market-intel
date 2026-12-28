// The trading rule as data (V7.8, PLAN D-058; first version D-028). Pure functions, tested by `npm run check`.
//
// Buy at the next open after a day on which all of these hold:
//   1. the daily close is at or above the highest daily close in the stock's history
//   2. the stock closed above its 200-day average (50-day when it has traded for less than 200 days)
//   3. it gained more than SPY over 126 trading days (about half a year)
//   4. the company is worth at least 5 billion dollars and the stock moves at least 2.5% a day
//   5. the light is green: SPY closed above its 200-day average and the semiconductor index is not weak
// Sell: everything at the next open when the light turns red; half when the price is 40% above the buy; the rest when it
// falls 25% from the highest price since the buy, or back to the buy price once it had been 20% above it.
// The site checks 2–5 exactly and tells how far 1 is. The real stop of a position (it needs the highest
// price since that buy) belongs to the TradingView script. Prices are split-adjusted but not dividend-adjusted, as on TradingView.

export const RULE = {
  near: 0.05, // "close to a record": 6 to 8 out of 10 such stocks made one within 20 trading days (D-029)
  minAtr: 0.025, // 42-day ATR ≥ 2.5% of price: better account return in both test periods (D-029)
  minCap: 5e9, // market value in USD (D-058)
  minBars: 61, // about three months of trading, as in the script
  trail: 0.25, // sell when the price falls this far from the highest price since the buy
  half: 0.4, // sell half when the price is this far above the buy (D-051)
  guard: 0.2, // once this far above the buy, never let it turn into a loss (D-058)
  fee: 0.004, // the guarded stop sits this far above the buy, to pay for the costs
  band: 0.02, // the semiconductor index must be this far below (or back above) its average to change the light
};

/** Stop for a position whose highest price since the buy is `high` (D-040); `buy` adds the guard at the buy price (D-058). */
export const stopFrom = (high, buy) => Math.max(high * (1 - RULE.trail), buy > 0 && high >= buy * (1 + RULE.guard) ? buy * (1 + RULE.fee) : 0);
/** Price at which half is sold for a position bought at `buy` (D-051). */
export const halfFrom = (buy) => buy * (1 + RULE.half);

const max = (a) => a.reduce((m, x) => (x > m ? x : m), -Infinity);

export function smaLast(c, n) {
  if (c.length < n) return null;
  let s = 0;
  for (let i = c.length - n; i < c.length; i++) s += c[i];
  return s / n;
}

export const returnOver = (c, n) => (c.length > n ? c[c.length - 1] / c[c.length - 1 - n] - 1 : null);

/** 2 = at a record, 1 = within 5% of it, 0 = not a candidate. */
export const statusOf = ({ above, strong }, price, record) =>
  (!above || !strong ? 0 : price >= record ? 2 : price >= record * (1 - RULE.near) ? 1 : 0);

/**
 * c: closes of completed days, oldest first. price: latest price (the last close when the market is shut).
 * oldRecord: highest close before the window that c covers, if known.
 */
export function judge(c, price, spyR126, oldRecord = 0) {
  const last = c[c.length - 1];
  const record = Math.max(oldRecord, max(c));
  const [m20, m50, m200] = [20, 50, 200].map((n) => smaLast(c, n));
  const r126 = returnOver(c, Math.min(126, c.length - 1)); // a newer stock is measured since its first day, as in the script
  const line = m200 ?? m50;
  const above = line != null && last > line;
  const strong = r126 != null && spyR126 != null && r126 > spyR126;
  return { status: statusOf({ above, strong }, price, record), record, m20, m50, m200, r126, above, strong };
}

/**
 * "Think about switching" (D-052): weaker than SPY over half a year and closed below the 200-day average.
 * A reminder only: selling on it did not beat the rule in tests. s: judge() result or the `s` block of market.json.
 */
export const shouldSwitch = (s) => s.m200 != null && s.r126 != null && !s.above && !s.strong;

/** Why a held stock deserves a second look, or null (rule 8, D-058). Both are reminders: selling on them did not beat the rule in tests. */
export function switchReason(s) {
  if (shouldSwitch(s)) return '半年輸大盤，也低於 200 日均線';
  return s.weakGroup ? `所屬族群（${s.weakGroup}）跌破 200 日均線` : null;
}

/** SPY's gain over the same days as a stock with `n` closes. */
const spyOver = (spy, n) => returnOver(spy, Math.min(126, n - 1));

/** Today's verdict plus whether the stock was already at a record one completed day earlier. */
export function candidate({ closes, price, live, spyCloses, oldRecord = 0 }) {
  const now = judge(closes, price, spyOver(spyCloses, closes.length), oldRecord);
  const c0 = live ? closes : closes.slice(0, -1);
  const s0 = live ? spyCloses : spyCloses.slice(0, -1);
  const before = c0.length ? judge(c0, c0[c0.length - 1], spyOver(s0, c0.length), oldRecord) : now;
  const was = before.status === 2;
  return { ...now, was, isNew: now.status === 2 && !was };
}

/** SPY's half of the light, and since when it has been that way. dates and closes cover completed days only. */
export function marketGate(dates, closes) {
  const up = (e) => {
    const m = smaLast(closes.slice(0, e + 1), 200);
    return m == null ? null : closes[e] > m;
  };
  const e = closes.length - 1;
  const now = up(e);
  let i = e;
  while (i > 0 && up(i - 1) === now) i--;
  return { up: now, close: closes[e], m200: smaLast(closes, 200), r126: returnOver(closes, 126), date: dates[e], since: up(i - 1) == null ? null : dates[i] };
}

/**
 * The other half of the light: the semiconductor index is weak from the close more than 2% below its 200-day average until
 * the close more than 2% above it. The band keeps the light from flickering around the line (D-058).
 */
export function semiGate(dates, closes) {
  let weak = false;
  let since = null;
  for (let i = 199; i < closes.length; i++) {
    const m = smaLast(closes.slice(i - 199, i + 1), 200);
    const now = closes[i] < m * (weak ? 1 + RULE.band : 1 - RULE.band);
    if (now !== weak) since = dates[i];
    weak = now;
  }
  const e = closes.length - 1;
  const m200 = smaLast(closes, 200);
  return m200 == null ? null : { up: !weak, close: closes[e], m200, date: dates[e], since };
}

/** Green only when both halves are. Data from before V7.8 has no semiconductor half. */
export const isGreen = (market) => Boolean(market.up) && market.semi?.up !== false;

/** A reminder, never a buy signal (D-058): averages lined up 5 > 10 > 20 > 60, an up day, and twice the usual volume. */
export function surge(bars) {
  const c = bars.map((b) => b.raw);
  if (c.length < 61) return false;
  const [m5, m10, m20, m60] = [5, 10, 20, 60].map((n) => smaLast(c, n));
  const usual = bars.slice(-21, -1).reduce((a, b) => a + b.volume, 0) / 20;
  return c.at(-1) > c.at(-2) && bars.at(-1).volume >= 2 * usual && m5 > m10 && m10 > m20 && m20 > m60;
}

/** The fund that stands for a stock's group in the switch reminder, as in the script. */
export const groupFund = (industry, etf) => (/^Semiconductor/.test(industry ?? '') ? 'SMH' : etf);

/** The last n closes with their 200-day averages, for the chart next to the market light. */
export function gateHistory(dates, closes, n = 126) {
  const from = Math.max(199, closes.length - n);
  const r2 = (x) => Math.round(x * 100) / 100;
  const idx = closes.map((_, i) => i).slice(from);
  return { dates: idx.map((i) => dates[i]), close: idx.map((i) => r2(closes[i])), m200: idx.map((i) => r2(smaLast(closes.slice(0, i + 1), 200))) };
}

/** Wilder average true range as a share of price. bars: { high, low, close } */
export function atrShare(bars, n = 42) {
  if (bars.length < n + 1) return null;
  let a = 0;
  for (let i = 1; i < bars.length; i++) {
    const { high, low, close } = bars[i];
    const pc = bars[i - 1].close;
    const tr = Math.max((high ?? close) - (low ?? close), Math.abs((high ?? close) - pc), Math.abs((low ?? close) - pc));
    a = i <= n ? a + tr / n : a + (tr - a) / n;
  }
  return a / bars[bars.length - 1].close;
}

/** A one-day jump of 8× or a fall to 5% is a data error (usually a missed split). */
export const hasBreak = (c) => c.some((x, i) => i > 0 && (x / c[i - 1] > 8 || x / c[i - 1] < 0.05));
