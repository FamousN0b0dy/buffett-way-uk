# The Long Game: invest the Buffett way (UK)

An educational browser game about long-term, diversified investing with UK rules
(ISA, SIPP, tax). You are born in 1930, the same year as Warren Buffett, and live
through the same real market history he did, from 1948 to today, with his life
as a long tutorial. Your goal: reach high net worth (£1m in today's money) the
patient way.

*Educational only, not financial advice. Past returns do not predict future
returns. Mr Moat is an original character; the game is not affiliated with or
endorsed by Warren Buffett or Berkshire Hathaway.*

## Play

Open `index.html` in a browser. No install, no build step. Progress saves in
your browser.

- **Story mode (1948 to 2026).** Yearly turns on the real calendar. Chapter
  cards and dated story beats from Buffett's life, real history headlines
  (1974, Black Monday, the dot-com bust, 2008, Covid), a 15-lesson
  fundamentals course with questions, life events, crashes where you choose to
  panic, hold or buy, retirement, and a Giving Pledge moment.
- **Sandbox mode (2027 to 2066).** Design your own investor, then invest in 40
  fictional UK companies whose share prices follow their fundamentals. Read
  their annual reports (revenue, margins, return on capital, cash, debt) and
  Mr Moat's checklist.
- **You vs the index.** Every pound you put in or take out also goes into a
  shadow "index twin", so the Ledger always shows whether your choices beat a
  plain low-cost tracker.
- **Market and research.** Market-wide P/E, CAPE, dividend yield, bond yield
  and inflation for every year. Share pages for 225 real US and UK companies
  under made-up names, with returns, dividends, volatility and drawdowns using
  only data up to the current year. The real names are revealed at the end.
- **Honours.** 72 achievements.

## Data

- `data/market.js`: Robert Shiller's monthly S&P 500 prices, dividends,
  earnings, CPI and bond yields (via github.com/datasets/s-and-p-500), built by
  `node tools/build-market.mjs tools/shiller-sp500.csv`.
- `data/stocks.js`: real monthly dividend-adjusted share prices from Yahoo
  Finance, built by `node tools/fetch-stocks.mjs` from `tools/stock-list.txt`.
  **Not committed** while the repository is public, because Yahoo's terms do
  not allow redistribution. Without it the game still runs; the share pages
  are empty in story mode.
- `data/quiz.js`, `data/story/chapters.js`: quiz bank and Buffett life script.

All money is in today's pounds (deflated by CPI). Market returns are US market
returns shown in pounds, ignoring currency moves. UK tax rules are simplified
2026/27 rules applied throughout, so the lessons carry over to real life.

## Tests

```
node tests/sim.test.js       # whole-life simulations: index beats fees, patience beats panic
node tests/sandbox.test.js   # fictional company market
```

## Files

| Path | What |
| --- | --- |
| `js/engine.js` | Game rules: money, UK tax, wrappers, market, events, scorecard |
| `js/content.js` | Chapters, history, course, life events, lessons |
| `js/ui.js`, `js/chart.js`, `js/guide.js` | Screens, charts, Mr Moat and avatars |
| `js/achievements.js` | Honours |
| `js/sandbox/market.js` | Fictional companies driven by fundamentals |
