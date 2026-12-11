# Sandbox mode: fictional companies

`js/sandbox/market.js` builds a stock market of made-up British companies for
sandbox mode. Each company has hidden traits that drive its real business
results, and the share price is the crowd's imperfect opinion of those results.
Over a few years prices wander; over decades they follow the fundamentals. A
player who reads the reports the way Buffett would tends to beat the index,
though not every time.

Plain JS, no dependencies. Browser: `window.BuffettSandbox`. Node:
`require('./js/sandbox/market.js')`. Tests: `node tests/sandbox.test.js`.

## Units

- Everything is in **today's pounds** (no inflation). Gilt yields are real yields.
- Company figures (revenue, profit, debt) are in **£ millions**.
- Share prices, EPS, dividends per share and book value per share are in **pence**.
- Time moves in months. Each company publishes annual results in its own
  month and pays dividends twice a year (two thirds with the results, one third
  six months later), like most UK companies.

## API

```js
const m = BuffettSandbox.createMarket({ seed: 123, numCompanies: 40, startYear: 2027 });
m.list()             // public view of every company (no hidden traits)
m.view('c4' | 'TICK')// one company: name, ticker, sector, description, price, marketCap,
                     // pe, dividendYield, priceToBook, earningsYield, reports[], priceHistory[],
                     // managementLetter[]
m.step()             // advance one month -> { date, events, dividends }
m.stepYear()         // advance twelve months, same shape
m.date()             // { year, month, label }
m.economy()          // { recession, gdpGrowth, giltYield, costOfCapital, ... }
m.index              // { level, totalReturnLevel, history[] } cap-weighted benchmark (100 at start)
m.explain(id)        // end-of-game debrief: hidden traits, events, lessons, return breakdown
m.serialize()        // JSON string for saving; BuffettSandbox.loadMarket(json) restores it
BuffettSandbox.analyse(view, m.economy())  // Buffett checklist from visible data only
BuffettSandbox.SECTORS                     // [{ id, name }]
```

`dividends` entries are `{ companyId, perShare }` in pence: multiply by the
player's shares. `events` entries are `{ type, companyId?, headline }` with
types `results`, `recession`, `disruption`, `scandal`, `rights_issue`,
`bankruptcy` and `ipo`, which also suit achievements (for example "held a
company through a recession", "sold before the scandal", "owned a ten-bagger").

Each annual report has: revenue, operatingProfit, operatingMargin, interest,
netIncome, operatingCashFlow, capex, freeCashFlow, dividends, buybacks,
acquisitions, sharesIssued, netDebt, equity, sharesOutstanding, eps, dps,
bookValuePerShare, roe, roic, interestCover, cashConversion, writedowns.

## Hidden traits

| Trait | What it does | How a careful player can spot it |
|---|---|---|
| Moat (0 to 1) | How long high returns on capital last before competitors erode them; shields against disruption | ROIC high year after year, even in recessions; steady margins; letter talks about pricing power |
| Management skill | Skilled managers buy back shares only when cheap and avoid poor deals; weak ones overpay for acquisitions that earn 2 to 4% | Acquisition spending in the reports; ROIC drifting down after deals; letter about "scale" and "number one" |
| Management integrity | Dishonest managers inflate profits and skim value. Inflated profits pile up until an accounting scandal (write-down, fine, damaged moat) | Cash conversion below 1 year after year; promotional letter full of "adjusted" figures |
| Cyclicality | How hard recessions hit profits | Swinging margins and EPS; sector |
| Debt appetite | Net debt target. Too much debt in a bad year forces a rights issue or bankruptcy | Net debt / operating profit, interest cover |
| Growth runway | How much capital the company can reinvest at its ROIC; fades over time | Revenue and capital growth in the record |

Sectors (14) set the starting ranges: food brands, brewing and spirits,
insurance, banks, retail, water and power, mining, pharma, software,
housebuilding, airlines, engineering, newspapers (shrinking runway) and rail.
Names are invented place-style names checked not to match real listed companies.

## How a year of business works

1. Without a moat, ROIC fades towards the cost of capital (6.5% real).
   Companies with no moat can be hit by a cheaper competitor.
2. This year's ROIC = underlying ROIC + cyclicality x economy + noise.
3. Profit = ROIC x invested capital, less interest at gilt yield + 2%, less 25%
   corporation tax and anything dishonest managers skim.
4. The company reinvests to grow capital by its runway. What is left pays the
   dividend (boards avoid cuts), then buybacks, debt repayment or acquisitions
   depending on management skill.
5. If interest cover falls below 1.5 the company raises equity through a rights
   issue at half the share price, or goes bust if it is losing money with
   heavy debt. New companies float each January to replace failures, usually
   priced a little optimistically.

## How the price is set

`price = earning power x crowd's P/E x market mood x company mood`

- Earning power is average EPS over the last three years, excluding one-off write-downs.
- The crowd's P/E is 60% a sensible value formula, `(1 - growth/ROIC) / (r - growth)`,
  and 40% naive extrapolation of recent EPS growth. It also assumes high
  returns will be competed away, so it **underprices real moats** and overprices
  fashionable growth. It cannot see faked profits until the scandal.
- Market mood swings with recessions; company mood is random noise that fades
  over about three years. These make short-term prices unreliable.

This gives the game its lesson: returns come from earnings growth plus
dividends plus the change in valuation, and only the first two compound.

## The analysis aid

`analyse()` runs a 13-point Buffett checklist on what the player can see:
returns on capital (level, worst year, trend), margin stability, cash
conversion, debt, interest cover, EPS growth and consistency, dilution,
acquisitions, a conservative value estimate with margin of safety, and
earnings yield versus gilts. It returns each check with a plain-English
explanation, a quality score, a value score and a combined Buffett score.
Suggest showing the checks as teaching hints and keeping the scores for an
optional "ask the guide" button, so the player still has to think.

## Does analysis pay? (tested)

Across 30 random markets over 20 years (`tests/sandbox.test.js`), buying the 8
best Buffett scores at the start and holding returns about **8.5% a year real**,
the cap-weighted index about **7.0%**, and the 8 worst about **5.4%**. The top 8
beat the index in most markets but not all. The index swings about 20% a year
and single shares about 30%, close to real UK shares.

## Notes for the game

- An equally weighted basket of all companies also tends to beat the
  cap-weighted index by about 1% a year, as in the real world. Charging
  realistic dealing costs (0.5% stamp duty on UK share purchases plus a fee)
  keeps frequent traders honest.
- A saved market is about 0.5 MB of JSON after a few decades (price history is
  capped at 50 years per company).
