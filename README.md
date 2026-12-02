# Twin Trigger — BTC 24h Race Bot

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/berkahmuse/btc-race-1201-syukuran/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/berkahmuse/btc-race-1201-syukuran/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

Entry for [Race a BTC trading bot live for 24 hours](https://make.fun/bounty/btc-race-24h-20261201-1800) — a bot that trades Coinbase Wrapped BTC (cbBTC) against USDC on 1-minute on-chain bars with $1,000 of paper money. Nothing is traded for real.

## Strategy

On this dev window the only ideas that make money are confirmed-trend entries — a slow-momentum entry and a Donchian breakout entry each catch the same single up-move, while every mean-reversion idea (RSI dip-buys, Bollinger bands, EMA crosses) loses money in offline testing. The race window is unseen, so waiting for one trigger alone risks entering late; Twin Trigger therefore fires on the earlier of two confirmed-trend signals:

- **Enter** 100% of equity when the close is up at least 20 bps over the trailing 30 bars, OR prints a fresh 30-bar high.
- **Ride** behind a 2.5% trailing stop measured from the highest close since entry.
- **Bank it:** once the position is up 2% over its cost, the stop tightens to 1%.
- **Re-enter** only on a fresh high above the peak it just left, so a choppy top cannot churn it.
- **Fallback:** if it has still never traded by bar 1260, it buys the next close above its 50-bar exponential average, so the entry always meets the competition's 1-trade guardrail.

Long only, at most one order per reply, fully deterministic — the same bars always give the same orders.

## Dev window (local grade)

| Check | Result |
|---|---|
| Local grade, run 1 | net PnL **+$41.60** (2 trades, max drawdown 1.22%) |
| Local grade, run 2 | net PnL **+$41.60** — byte-identical action log |
| Dev gate (PnL > 0) | **PASS** |

Best dev PnL of the three entries in this batch (Ridge Runner +$40.31, Breakout Rider +$35.76).

## Layout

- `main.ts` — the bot (Node 22, `agent-fun/bars-replay/v1`)
- `vendor/makefun-bars.ts` — byte-identical copy of the kit's SDK shim

## License

MIT — see [LICENSE](LICENSE).
