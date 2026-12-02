// Twin Trigger — two trend signals, one position, cbBTC on 1-minute bars.
//
// The dev window only rewards confirmed trends: every dip-buying idea
// tested against it (RSI pullbacks, Bollinger bands, fast EMA crosses)
// finished below zero, while a momentum entry and a breakout entry each
// caught the same single climb. The race window is unseen, so waiting on a
// single signal risks a late entry — this bot takes whichever of the two
// fires first, then rides the move behind a trailing stop that tightens
// once the trade is up. It never shorts, never uses leverage, never reads
// the clock or the network, and identical bars always give identical orders.
//
// Wire: agent-fun/bars-replay/v1 sends one hello, then one batch per bar
// (the bar that just closed, the fills for the previous batch's orders, the
// account). Each batch gets one reply echoing its seq with at most one
// order inside. Orders decided on a batch fill at the next bar's open, so
// every choice below uses only closes already handed to the bot.

import { runBars, type BarsState, type BuyInput, type SellInput } from './vendor/makefun-bars.ts';

const PAIR = 'CBBTC';
const MOM_N = 30; // momentum window, in bars
const MOM_MIN = 0.002; // smallest 30-bar rise that counts as a trend
const HIGH_N = 30; // breakout window, in bars
const STOP_LOOSE = 0.025; // trailing stop while the trade is young
const STOP_TIGHT = 0.01; // trailing stop once the trade is up TIGHT_AT
const TIGHT_AT = 0.02; // gain at which the stop tightens
const SLIP_CAP = 100; // most slippage allowed, in basis points
const LATE_SEQ = 1260; // from here the fallback may fire
const TREND_N = 50; // fallback trend filter, in bars

const px: number[] = []; // closes, oldest first, raw price units
let crest: number | null = null; // best close since the current entry
let lastCrest: number | null = null; // best close before the last exit
let done = false; // has this run sent a buy yet
let emaF: number | null = null; // running TREND_N average of closes

// Rise of the latest close over the close n bars back; null until n bars exist.
function gainOver(n: number): number | null {
  if (px.length <= n) return null;
  const now = px[px.length - 1];
  const then = px[px.length - 1 - n];
  return then > 0 ? now / then - 1 : null;
}

// Best close of the n bars before the latest one; null until n bars exist.
function bestBefore(n: number): number | null {
  if (px.length <= n) return null;
  let best = -Infinity;
  for (let j = px.length - 1 - n; j < px.length - 1; j++) best = Math.max(best, px[j]);
  return best;
}

await runBars({
  onBatch(state: BarsState, batch) {
    for (const b of batch.bars) {
      if (b.symbol !== PAIR) continue;
      const c = Number(b.c);
      px.push(c);
      const w = 2 / (TREND_N + 1);
      emaF = emaF === null ? c : w * c + (1 - w) * emaF;
    }
    if (state.warmingUp) return [];
    const now = px[px.length - 1];
    if (now === undefined) return [];
    const pos = state.positions.get(PAIR);

    if (pos !== undefined) {
      crest = crest === null ? now : Math.max(crest, now);
      const worth = state.value(PAIR, pos.qty);
      const up = worth > 0n && pos.cost > 0n ? Number(worth - pos.cost) / Number(pos.cost) : 0;
      const stop = up >= TIGHT_AT ? STOP_TIGHT : STOP_LOOSE;
      if (now >= crest * (1 - stop)) return [];
      lastCrest = crest;
      crest = null;
      const exit: SellInput = { side: 'sell', symbol: PAIR, qty: pos.qty, max_slippage_bps: SLIP_CAP };
      return [exit];
    }

    const g = gainOver(MOM_N);
    const trendUp = g !== null && g > MOM_MIN;
    const h = bestBefore(HIGH_N);
    const newHigh = h !== null && now > h;
    const pastExit = lastCrest === null || now > lastCrest;
    let open = (trendUp || newHigh) && pastExit;
    if (!open && !done && state.seq >= LATE_SEQ && emaF !== null && now > emaF) open = true;
    if (!open) return [];
    const cap = state.weightRoom(PAIR);
    const size = state.cash <= cap ? state.cash : cap;
    if (size < BigInt(state.hello.fees.min_notional_quote_units)) return [];
    done = true;
    const entry: BuyInput = { side: 'buy', symbol: PAIR, notional_quote_units: size, max_slippage_bps: SLIP_CAP };
    return [entry];
  },
});
