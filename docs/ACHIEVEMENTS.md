# Achievements

The achievements reward the habits the game teaches: start early, stay invested
through crashes, keep fees low, use your ISA and pension, spread your money, and
let compounding do the work. A few light-hearted **Lesson** badges are earned by
making the classic mistakes (panic selling, chasing hype, scams, paying big fees),
so the player learns something even when things go wrong.

Files:

- `js/achievements.js`: the data, the icons and the unlock logic (plain script, no build).
- `css/achievements.css`: unlock toast and gallery styles.
- `dev/achievements.html`: a preview gallery of every badge, locked and unlocked, with a sample toast.

## Using it in the game

```html
<link rel="stylesheet" href="css/achievements.css">
<script src="js/achievements.js"></script>
```

Once per game year, after the year is played:

```js
const fresh = BuffettAchievements.evaluate(stats, state.achievements, state.achMemo);
for (const a of fresh) {
  state.achievements.push(a.id);
  showToast(a); // a.name, a.description, a.lesson, BuffettAchievements.iconSVG(a)
}
```

- `state.achievements` is an array of earned ids. `state.achMemo` starts as `{}` and
  must be saved with the game: it holds the streaks and peaks worked out year by
  year (years invested, ISA maxed streak, low-fee streak, peak net worth, comebacks
  and the market eras held through). Calling `evaluate` twice in the same year
  doesn't double count.
- `BuffettAchievements.forMode('story' | 'sandbox')` lists what to show in the gallery.
- `BuffettAchievements.progress(id, stats, memo)` gives 0 to 1 for a progress bar,
  or `null` if that badge has none.
- `BuffettAchievements.iconSVG(a, { size: 56, locked: true })` draws the badge. Locked
  secret badges show a question mark.
- `BuffettAchievements.totalPoints(ids)` adds up the score.

Each achievement has `id, name, category, tier, points, icon, description` (shown
once earned), `hint` (shown while locked), `lesson` (the idea it teaches), and
optionally `secret`, `modes` and `needs`.

## The stats object

All money is in today's pounds, as in the engine. These are the keys the engine
supplies. A missing key never unlocks anything; it just keeps the badges that use
it locked.

| Key | Meaning |
|---|---|
| `year`, `age` | Current game year and the player's age |
| `mode` | `'story'` or `'sandbox'` |
| `netWorth` | Everything owned minus debt |
| `isaValue`, `pensionValue`, `giaValue` | Value of each wrapper (their sum is treated as "invested") |
| `isaUsedThisYear`, `isaAllowance` | ISA paid in this tax year, and the allowance |
| `portfolioReturnSinceStart` | Total return on money paid in, as a fraction (1 = doubled) |
| `indexReturnSinceStart` | The same for a plain tracker bought with the same contributions |
| `maxDrawdownHeld` | Biggest fall from a high the player sat through, as a fraction |
| `panicSells`, `heldCrashes`, `boughtDips` | Crash behaviour counters |
| `holdingsCount`, `sectorsCount` | Diversification |
| `feesPaidTotal`, `avgFeePct` | Lifetime fees in pounds, and the current weighted yearly fee (0.001 = 0.1%) |
| `debt`, `cash`, `emergencyMonths` | Debt, cash and months of spending held in cash |
| `hypeBuys`, `scammed` | Mistake counters |
| `quizRight`, `quizTotal`, `lessonsLearned` | Learning (lessons is an array of keys; the total comes from `BW_CONTENT.LESSONS`) |
| `retired`, `givenToCharity` | Retirement flag and lifetime charity giving |

Optional extra keys, for badges that need them (mostly sandbox mode with
individual companies): `trackerValue`, `largestHoldingPct`, `companiesResearched`,
`wideMoatHoldings`, `marginOfSafetyBuys`, `belowBookBuys`, `totalBuys`,
`buysWithoutResearch`.

## The list
<!-- The tables below are generated from js/achievements.js -->
72 achievements, 2585 points in total. Tiers: Bronze 10, Silver 25, Gold 50, Legend 100, Lesson 0 (light-hearted "learned the hard way" badges, hidden until earned).

### First Steps

| Achievement | Tier | How to earn it | Mode | Extra stats |
|---|---|---|---|---|
| **First Investment** | Bronze | Invest any amount in an ISA, pension or general account. | all |  |
| **Early Bird** | Bronze | Start investing before age 21. | all |  |
| **Rainy Day Fund** | Bronze | Keep 6 months of expenses in cash. | all |  |
| **Debt Free** | Silver | Get into debt, then clear it completely. (Or better, skip the first part.) | all |  |
| **Bookworm** | Bronze | Learn 10 lessons. | all |  |
| **Graduate** | Gold | Learn every lesson in the course. | all |  |
| **Top of the Class** | Silver | Answer 10+ lesson questions with 90% right. | all |  |

### Patience

| Achievement | Tier | How to earn it | Mode | Extra stats |
|---|---|---|---|---|
| **Five-Year Plan** | Bronze | Stay invested for 5 years. | all |  |
| **Decade Club** | Silver | Stay invested for 10 years. | all |  |
| **Quarter Century** | Gold | Stay invested for 25 years. | all |  |
| **Half-Century Holder** | Legend | Stay invested for 50 years. | all |  |

### Crashes & Courage

| Achievement | Tier | How to earn it | Mode | Extra stats |
|---|---|---|---|---|
| **Diamond Grip** | Silver | Hold on through a market crash without selling. | all |  |
| **Storm Chaser** | Gold | Hold on through 3 crashes. | all |  |
| **Nerves of Steel** | Legend | Hold through 5 crashes without ever panic selling. | all |  |
| **Fearful? Not Me** | Silver | Buy more during a crash. | all |  |
| **Crisis Buyer** | Gold | Buy more during 3 crashes. | all |  |
| **Paper Hands** (secret) | Lesson | Some lessons are learned the hard way. _You sold in a panic. History says prices recovered without you. Next time, hold on._ | all |  |
| **Comeback Kid** | Gold | Recover to a new high after your net worth falls by a third. | all |  |

### History

| Achievement | Tier | How to earn it | Mode | Extra stats |
|---|---|---|---|---|
| **Survived the 1973-74 Crash** | Silver | Stay invested from 1973 to 1975 without panic selling. | story |  |
| **Survived Black Monday** | Silver | Stay invested from 1987 to 1988 without panic selling. | story |  |
| **Survived the Dot-com Bust** | Silver | Stay invested from 2000 to 2003 without panic selling. | story |  |
| **Survived the Financial Crisis** | Silver | Stay invested from 2008 to 2010 without panic selling. | story |  |
| **Survived the Pandemic Crash** | Silver | Stay invested from 2020 to 2021 without panic selling. | story |  |
| **Back to the Present** | Gold | Reach the present day. | story |  |
| **Never Flinched** | Legend | Reach the present day with no panic sales. | story |  |

### Index & Returns

| Achievement | Tier | How to earn it | Mode | Extra stats |
|---|---|---|---|---|
| **Keeping Pace** | Silver | Stay within touching distance of the tracker for 10+ years. | all |  |
| **Beat the Market** | Gold | Beat the tracker over 10+ years. | all |  |
| **Oracle in the Making** | Legend | Beat the tracker by 50% over 25+ years. | all |  |
| **Rule of 72** | Silver | Make a 100% return on what you put in. | all |  |
| **Snowball** | Legend | Make a 900% return on what you put in (10x). | all |  |
| **Rule Number One** | Gold | Invest for 20 years without a fall bigger than 25%. | all |  |
| **Index Fan** | Bronze | Own a low-cost index tracker. | all | `trackerValue` |

### Fees & Tax

| Achievement | Tier | How to earn it | Mode | Extra stats |
|---|---|---|---|---|
| **Penny Pincher** | Bronze | Keep average fees at or under 0.25% with £10k+ invested. | all |  |
| **Fee Ninja** | Silver | Keep fees at about 0.1% for 10 years running. | all |  |
| **The Croupier's Friend** (secret) | Lesson | Some lessons are learned the hard way. _You have paid over £50,000 in fund fees. The house always wins._ | all |  |
| **Tax Shelter** | Bronze | Put money into a Stocks and Shares ISA. | all |  |
| **Full Allowance** | Silver | Max out your ISA allowance in one year. | all |  |
| **Allowance Habit** | Gold | Max your ISA 5 years running. | all |  |
| **ISA Millionaire** | Legend | Grow your ISA to £1,000,000. | all |  |
| **Future You Says Thanks** | Silver | Grow your pension to £100,000. | all |  |
| **Pension Millionaire** | Gold | Grow your pension to £1,000,000. | all |  |
| **Wrapper Wise** | Silver | Keep 90% of £50k+ inside ISAs and pensions. | all |  |

### Diversification

| Achievement | Tier | How to earn it | Mode | Extra stats |
|---|---|---|---|---|
| **Basket Case** | Bronze | Own 10+ holdings in 5+ sectors. | all |  |
| **Spread Thin, Sleep Well** | Silver | Own 20+ holdings in 8+ sectors. | all |  |
| **All Eggs, One Basket** (secret) | Lesson | Some lessons are learned the hard way. _Over 80% of a £10,000+ portfolio sits in one company. Bold. Possibly too bold._ | all | `largestHoldingPct` |

### Net Worth

| Achievement | Tier | How to earn it | Mode | Extra stats |
|---|---|---|---|---|
| **Five Figures** | Bronze | Reach a net worth of £10,000. | all |  |
| **Six Figures** | Silver | Reach a net worth of £100,000. | all |  |
| **Comfortable** | Silver | Reach a net worth of £250,000. | all |  |
| **Millionaire** | Gold | Reach a net worth of £1 million. | all |  |
| **Very High Net Worth** | Gold | Reach a net worth of £5 million. | all |  |
| **Ultra High Net Worth** | Legend | Reach a net worth of £25 million. | all |  |
| **Centimillionaire** | Legend | Reach a net worth of £100 million. | all |  |
| **Ahead of Schedule** | Legend | Reach £1 million by age 40. | all |  |
| **Millionaire Before Retirement** | Gold | Reach £1 million by age 55. | all |  |
| **Work Optional** | Gold | Retire before age 60. | all |  |
| **No Borrowed Money** | Gold | Reach £1 million with zero debt. | all |  |

### Buffett Habits

| Achievement | Tier | How to earn it | Mode | Extra stats |
|---|---|---|---|---|
| **Tune Out the Noise** | Silver | Reach age 50 without buying on hype. | all |  |
| **Caught the Hype** (secret) | Lesson | Some lessons are learned the hard way. _You bought something because everyone was talking about it. Exciting stories make expensive shares._ | all |  |
| **Too Good to Be True** (secret) | Lesson | Some lessons are learned the hard way. _You fell for a scam. Guaranteed high returns never are._ | all |  |
| **Scam-Proof** | Silver | Reach age 70 without being scammed. | all |  |
| **Homework Done** | Bronze | Open the research page for 10 companies. | sandbox | `companiesResearched` |
| **Moat Spotter** | Silver | Own 5 wide-moat companies at once. | sandbox | `wideMoatHoldings` |
| **Margin of Safety** | Silver | Buy a company 30%+ below its estimated value. | sandbox | `marginOfSafetyBuys` |
| **Cigar Butts** | Bronze | Buy 3 companies priced below book value. | sandbox | `belowBookBuys` |
| **Circle of Competence** | Silver | Make 20 buys, each after researching the company. | sandbox | `totalBuys`, `buysWithoutResearch` |

### Giving Back

| Achievement | Tier | How to earn it | Mode | Extra stats |
|---|---|---|---|---|
| **Give It Forward** | Bronze | Give to charity. | all |  |
| **Gift Aid Pro** | Silver | Give £100,000 to charity. | all |  |
| **The Pledge** | Legend | Give away over half of your peak net worth. | all |  |

### Just for Fun

| Achievement | Tier | How to earn it | Mode | Extra stats |
|---|---|---|---|---|
| **Quiz Whizz** | Bronze | Get 20 lesson questions right. | all |  |
| **Gone Fishing** | Bronze | Retire. | all |  |
| **Still Going Strong** | Gold | Keep playing to age 90. | all |  |
| **Burgers and Fizzy Pop** (secret) | Bronze | Live modestly as a millionaire. _A millionaire still living on modest means, with no debt and six months of cash. The guide would approve._ | all |  |
