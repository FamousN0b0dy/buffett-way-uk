/*
 * The Snowball — game engine.
 * Pure logic: no DOM. Works in the browser (window.BW_ENGINE) and in Node.
 *
 * Money is always in "today's pounds" (real terms, deflated with CPI), so a
 * 1950 salary reads like a salary today. Market returns are the real monthly
 * history of the US stock market (S&P 500, dividends reinvested), from
 * Robert Shiller's data. UK tax rules are today's (2026/27), applied
 * throughout, so the lessons carry over to real life.
 */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const REAL_M = root.BW_MARKET || (isNode ? require('../data/market.js') : null);
  let M = REAL_M;
  const C = root.BW_CONTENT || (isNode ? require('./content.js') : null);
  const STOCKS = root.BW_STOCKS || (isNode ? safeRequire('../data/stocks.js') : null);
  const SANDBOX = root.BuffettSandbox || (isNode ? safeRequire('./sandbox/market.js') : null);

  function safeRequire(p) { try { return require(p); } catch (e) { return null; } }

  // ---------------------------------------------------------------------------
  // UK rules (2026/27). Thresholds held in today's money.
  // ---------------------------------------------------------------------------
  const UK = {
    personalAllowance: 12570, basicLimit: 50270, higherLimit: 125140,
    niMain: 0.08, niUpper: 0.02,
    isaAllowance: 20000,
    dividendAllowance: 500, dividendRates: [0.1075, 0.3575, 0.3935],
    cgtExempt: 3000, cgtRates: [0.18, 0.24],
    studentLoanThreshold: 25000, studentLoanRate: 0.09,
    statePension: 11973, statePensionAge: 67, pensionAccessAge: 57,
    autoEnrolEmployee: 0.05, autoEnrolEmployer: 0.03, employerMatchCap: 0.02,
    cardApr: 0.229
  };

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const BIRTH_YEAR = 1930;
  const START_YEAR = 1948;
  const SANDBOX_START = 2027, SANDBOX_YEARS = 40, SANDBOX_AGE = 25;

  const ASSETS = {
    tracker: { name: 'Stock market tracker', short: 'Tracker', fee: 0.001, equity: true, about: 'Owns every company in the market for a tiny fee. Follows the real market.' },
    active: { name: 'Managed fund', short: 'Managed', fee: 0.015, equity: true, about: 'A star manager picks shares for you, for a 1.5% yearly fee. Most fail to beat the tracker after fees.' },
    bonds: { name: 'Government bonds', short: 'Bonds', fee: 0.001, equity: false, about: 'Loans to the government. Steadier than shares, lower long-run returns, and they suffer when inflation jumps.' },
    cash: { name: 'Cash (uninvested)', short: 'Cash', fee: 0, equity: false, about: 'Money waiting in the account. Safe from crashes, not from inflation.' },
    hot: { name: 'Hot tech fund', short: 'Hot fund', fee: 0.0075, equity: true, about: 'Whatever is exciting this year. Bought on hype.' }
  };

  // Approximate yearly real returns for the hype fund in bubble years,
  // modelled loosely on tech-heavy indices. Other years it tracks the market x1.6.
  const HOT_YEARS = { 1968: 0.45, 1969: -0.35, 1970: -0.3, 1971: 0.2, 1972: 0.15, 1973: -0.45, 1974: -0.4,
    1998: 0.75, 1999: 0.8, 2000: -0.42, 2001: -0.3, 2002: -0.35,
    2020: 1.4, 2021: -0.3, 2022: -0.65 };

  // ---------------------------------------------------------------------------
  // Random numbers: seeded so a game can be replayed and tested.
  // ---------------------------------------------------------------------------
  function rand(s) {
    s.rng = (s.rng + 0x6D2B79F5) | 0;
    let t = s.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function randn(s) {
    const u = Math.max(1e-9, rand(s)), v = rand(s);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  // ---------------------------------------------------------------------------
  // Market series: real (inflation-adjusted) price indices per month.
  // ---------------------------------------------------------------------------
  const REAL_SERIES = buildSeries();
  let SERIES = REAL_SERIES;

  function buildSeries() {
    const n = M.months.length;
    const tr = new Array(n), bond = new Array(n), cashRate = new Array(n), infl = new Array(n);
    tr[0] = 1; bond[0] = 1;
    for (let i = 1; i < n; i++) {
      const realStep = M.cpi[i - 1] / M.cpi[i];
      const nominal = (M.price[i] + M.div[i] / 12) / M.price[i - 1];
      tr[i] = tr[i - 1] * nominal * realStep;
      // 10-year government bond: carry plus price change from the yield move.
      const y0 = M.rate[i - 1] / 100, y1 = M.rate[i] / 100;
      const bondNominal = 1 + y0 / 12 - 7.5 * (y1 - y0);
      bond[i] = bond[i - 1] * bondNominal * realStep;
    }
    for (let i = 0; i < n; i++) {
      // Savings accounts paid roughly the long rate minus 1.5 points.
      cashRate[i] = Math.max(0.002, (M.rate[i] - 1.5) / 100);
      const j = Math.max(0, i - 12);
      infl[i] = i >= 12 ? M.cpi[i] / M.cpi[j] - 1 : 0.02;
    }
    return { tr, bond, cashRate, infl };
  }

  function monthIndex(year, month) { // month 0..11; may point past the data for the future
    const y0 = Number(M.months[0].slice(0, 4)), m0 = Number(M.months[0].slice(5, 7)) - 1;
    return (year - y0) * 12 + (month - m0);
  }
  const REAL_LAST_YEAR = Number(REAL_M.months[REAL_M.months.length - 1].slice(0, 4));
  let LAST_YEAR = REAL_LAST_YEAR;
  let FIRST_YEAR = START_YEAR;

  function marketStats(year) {
    if (M.sandbox) return sandboxStats();
    const i = monthIndex(year, 0);
    const p = M.price[i], d = M.div[i], e = M.earn[i];
    let e10 = 0, k = 0;
    for (let j = Math.max(0, i - 119); j <= i; j++) { e10 += M.earn[j] * M.cpi[i] / M.cpi[j]; k++; }
    return {
      index: p, pe: e > 0 ? p / e : null, cape: k ? p / (e10 / k) : null,
      dividendYield: d / p, bondYield: M.rate[i] / 100, inflation: SERIES.infl[i],
      cashRate: SERIES.cashRate[i]
    };
  }

  function assetPrice(s, key, mi) {
    if (key === 'tracker' || key === 'active' || key === 'hot') return SERIES.tr[mi] * (s.drift[key] || 1);
    if (key === 'bonds') return SERIES.bond[mi];
    if (key === 'cash') return 1;
    if (key.startsWith('stk:')) return stockPrice(key.slice(4), mi);
    return 1;
  }

  // ---------------------------------------------------------------------------
  // Individual stocks (data/stocks.js): real adjusted monthly prices for
  // renamed companies. Optional; the game plays without them.
  // ---------------------------------------------------------------------------
  const REAL_STOCK_INDEX = {};
  if (STOCKS && STOCKS.list) {
    for (const st of STOCKS.list) {
      st.startIndex = REAL_M.months.indexOf(st.start);
      REAL_STOCK_INDEX[st.id] = st;
    }
  }
  let STOCK_INDEX = REAL_STOCK_INDEX;
  let STOCK_LIST = STOCKS && STOCKS.list ? STOCKS.list : [];
  function stockPrice(id, mi) {
    const st = STOCK_INDEX[id];
    if (!st) return 0;
    const k = mi - st.startIndex;
    if (k < 0) return st.p[0];
    if (k >= st.p.length) return st.p[st.p.length - 1];
    return M.sandbox ? st.p[k] : st.p[k] * M.cpi[st.startIndex] / M.cpi[mi]; // deflate to real
  }
  function stockAlive(id, mi) {
    const st = STOCK_INDEX[id];
    if (!st) return false;
    const k = mi - st.startIndex;
    return k >= 0 && k < st.p.length;
  }
  // Research numbers for one share, using only data up to month mi.
  function stockStats(id, mi) {
    const st = STOCK_INDEX[id];
    if (!st || !stockAlive(id, mi)) return null;
    const first = Math.max(st.startIndex, 0);
    const p = (k) => stockPrice(id, k);
    const ret = (months) => { const a = mi - months; return a >= first ? p(mi) / p(a) - 1 : null; };
    const ann = (months) => { const r = ret(months); return r == null ? null : Math.pow(1 + r, 12 / months) - 1; };
    const life = mi - first;
    const sinceAnn = life >= 12 ? Math.pow(p(mi) / p(first), 12 / life) - 1 : null;
    // Volatility, beta and drawdown over the last 5 years (or since listing).
    const from = Math.max(first + 1, mi - 59);
    const rs = [], ms = [];
    for (let k = from; k <= mi; k++) { rs.push(Math.log(p(k) / p(k - 1))); ms.push(Math.log(SERIES.tr[k] / SERIES.tr[k - 1])); }
    const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
    const mr = mean(rs), mm = mean(ms);
    let v = 0, cov = 0, vm = 0;
    for (let i = 0; i < rs.length; i++) { v += (rs[i] - mr) ** 2; cov += (rs[i] - mr) * (ms[i] - mm); vm += (ms[i] - mm) ** 2; }
    const vol = rs.length > 2 ? Math.sqrt(v / (rs.length - 1) * 12) : null;
    const beta = vm > 0 ? cov / vm : null;
    let peak = 0, dd = 0;
    for (let k = first; k <= mi; k++) { peak = Math.max(peak, p(k)); dd = Math.min(dd, p(k) / peak - 1); }
    const year = Number(M.months[mi].slice(0, 4));
    const dy = M.sandbox ? (sbMarket && sbMarket.view(id) ? sbMarket.view(id).dividendYield : null) : st.dy[year - 1] != null ? st.dy[year - 1] : null;
    const divYears = Object.keys(st.dy).map(Number).filter((y) => y < year);
    let divStreak = 0;
    for (let y = year - 1; st.dy[y] != null; y--) divStreak++;
    const mkt5 = mi - 60 >= first ? SERIES.tr[mi] / SERIES.tr[mi - 60] - 1 : null;
    return {
      id, name: st.name, sector: st.sector, desc: st.desc, listed: st.start, region: st.cur === 'GBp' || st.cur === 'GBP' ? 'UK' : 'US',
      r1: ret(12), r5: ann(60), r10: ann(120), sinceAnn, vol, beta, maxDrawdown: dd, dividendYield: dy,
      divYears: divYears.length, divStreak, vsMarket5: mkt5 != null && ret(60) != null ? (1 + ret(60)) / (1 + mkt5) - 1 : null
    };
  }
  // Real value of 1 invested at listing (or `fromMi`), month by month up to mi.
  function stockSeries(id, mi, fromMi) {
    const st = STOCK_INDEX[id];
    if (!st) return [];
    const a = Math.max(st.startIndex, fromMi || 0), out = [];
    for (let k = a; k <= mi; k++) out.push({ m: k, v: stockPrice(id, k) / stockPrice(id, a), mkt: SERIES.tr[k] / SERIES.tr[a] });
    return out;
  }
  function listedStocks(s) {
    const mi = s.mi;
    return STOCK_LIST.filter((st) => stockAlive(st.id, mi));
  }

  // ---------------------------------------------------------------------------
  // Sandbox mode: a market of fictional companies (js/sandbox/market.js) run in
  // lockstep with the game. It is rebuilt from its seed on load, so only the
  // seed and the month count are saved.
  // ---------------------------------------------------------------------------
  let sbMarket = null;
  function sandboxProvider(seed) {
    sbMarket = SANDBOX.createMarket({ seed, numCompanies: 40, startYear: SANDBOX_START });
    const P = { sandbox: true, months: [], price: [], div: [], earn: [], cpi: [], rate: [] };
    const ser = { tr: [], bond: [], cashRate: [], infl: [] };
    M = P; SERIES = ser; STOCK_INDEX = {}; STOCK_LIST = [];
    FIRST_YEAR = SANDBOX_START; LAST_YEAR = SANDBOX_START + SANDBOX_YEARS - 1;
    recordSandboxMonth();
    return P;
  }
  function recordSandboxMonth(stepResult) {
    const d = sbMarket.date();
    const P = M, ser = SERIES, i = P.months.length;
    P.months.push(d.year + '-' + String(d.month + 1).padStart(2, '0'));
    const econ = sbMarket.economy();
    P.price.push(1); P.div.push(0.035); P.earn.push(0); P.cpi.push(1); P.rate.push(econ.giltYield * 100);
    ser.tr.push(sbMarket.index.totalReturnLevel / 100);
    const y = econ.giltYield;
    ser.bond.push(i ? ser.bond[i - 1] * (1 + P.rate[i - 1] / 1200 - 7.5 * (y - P.rate[i - 1] / 100)) : 1);
    ser.cashRate.push(Math.max(0.002, y - 0.005)); ser.infl.push(0);
    const divs = {};
    if (stepResult) for (const dv of stepResult.dividends) divs[dv.companyId] = (divs[dv.companyId] || 0) + dv.perShare;
    for (const c of sbMarket.list()) {
      if (c.status && c.status !== 'listed') continue;
      let st = STOCK_INDEX[c.id];
      if (!st) {
        st = { id: c.id, name: c.name, sector: c.sectorName, desc: c.description, start: P.months[i], startIndex: i, p: [], dy: {}, cur: 'GBp', ticker: c.ticker, t: '' };
        STOCK_INDEX[c.id] = st; STOCK_LIST.push(st);
        st._raw = c.price;
        st.p.push(1);
        continue;
      }
      const prevRaw = st._raw;
      const adj = prevRaw > 0 ? (c.price + (divs[c.id] || 0)) / prevRaw : 1;
      st.p.push(st.p[st.p.length - 1] * adj);
      st._raw = c.price;
    }
    if (stepResult) for (const ev of stepResult.events) {
      if (ev.type === 'bankruptcy' && STOCK_INDEX[ev.companyId]) STOCK_INDEX[ev.companyId].end = 'bust';
    }
  }
  function sandboxAdvance(s, months) {
    const out = [];
    for (let k = 0; k < months; k++) { const r = sbMarket.step(); recordSandboxMonth(r); out.push(...r.events); }
    return out;
  }
  function sandboxStats() {
    const L = sbMarket.list().filter((c) => !c.status || c.status === 'listed');
    let cap = 0, earn = 0, div = 0;
    for (const c of L) { cap += c.marketCap; if (c.pe > 0) earn += c.marketCap / c.pe; div += c.marketCap * (c.dividendYield || 0); }
    const e = sbMarket.economy();
    return { index: sbMarket.index.level, pe: earn > 0 ? cap / earn : null, cape: null, dividendYield: cap ? div / cap : 0, bondYield: e.giltYield, inflation: 0, cashRate: Math.max(0.002, e.giltYield - 0.005), recession: e.recession, gdpGrowth: e.gdpGrowth };
  }
  // Point the engine at the right market for this game (call after load).
  function useMarket(s) {
    if (s && s.mode === 'sandbox') {
      if (!SANDBOX) throw new Error('Sandbox market is not loaded');
      sandboxProvider(s.sbSeed);
      const target = s.mi;
      while (M.months.length - 1 < target) { const r = sbMarket.step(); recordSandboxMonth(r); }
    } else {
      M = REAL_M; SERIES = REAL_SERIES; STOCK_INDEX = REAL_STOCK_INDEX; STOCK_LIST = STOCKS && STOCKS.list ? STOCKS.list : [];
      FIRST_YEAR = START_YEAR; LAST_YEAR = REAL_LAST_YEAR; sbMarket = null;
    }
    ENGINE.STOCK_INDEX = STOCK_INDEX; ENGINE.months = M.months; ENGINE.START_YEAR = FIRST_YEAR; ENGINE.LAST_YEAR = LAST_YEAR;
  }

  // ---------------------------------------------------------------------------
  // New game
  // ---------------------------------------------------------------------------
  function newGame(opts) {
    opts = opts || {};
    const sandbox = opts.mode === 'sandbox';
    const seed0 = opts.seed != null ? opts.seed : Math.floor(Math.random() * 1e9);
    useMarket(sandbox ? { mode: 'sandbox', sbSeed: seed0, mi: 0 } : null);
    const s = {
      v: 2,
      seed: seed0, mode: sandbox ? 'sandbox' : 'story', sbSeed: seed0, avatar: opts.avatar || null,
      year: FIRST_YEAR, age: sandbox ? SANDBOX_AGE : START_YEAR - BIRTH_YEAR, mi: monthIndex(FIRST_YEAR, 0),
      name: opts.name || 'You',
      path: null, working: false, retired: false,
      salary: 0, growthBoost: 0, monthsOut: 0, studentLoan: false,
      cash: 1500, debt: 0,
      accounts: { isa: {}, sipp: {}, gia: {} },
      plan: {
        saveRate: 0.05, pensionExtra: 0, emergencyMonths: 3, payDebtFirst: true,
        mix: { tracker: 100, active: 0, bonds: 0, cash: 0 },
        pensionMix: { tracker: 100, active: 0, bonds: 0, cash: 0 },
        retireSpendRatio: 1
      },
      drift: { tracker: 1, active: 1, hot: 1 },
      twin: 0, contributed: 0,
      adviceFee: 0,
      isaUsed: 0, retireSpend: 0, retireAge: 67,
      flags: {}, seen: {},
      stats: { feesPaid: 0, taxPaid: 0, panicSells: 0, heldCrashes: 0, boughtDips: 0, hype: 0, highFee: 0, scammed: 0, wise: 0, given: 0, cardInterest: 0, quizRight: 0, quizTotal: 0 },
      lessons: [],
      log: [],
      history: [], // one point per month: { m, nw, mkt }
      yearly: [],
      milestones: {},
      queue: [],
      lastYear: null,
      over: false
    };
    s.rng = s.seed | 0;
    if (sandbox) { s.path = 'work'; s.working = true; s.salary = opts.salary || 32000; s.cash = 5000; s.name = opts.name || 'You'; }
    // Each game gets its own luck for the managed fund (yearly real alpha before fees).
    s.activeAlpha = {};
    for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) s.activeAlpha[y] = -0.004 + randn(s) * 0.035;
    recordMonth(s);
    queueYearStart(s);
    return s;
  }

  // ---------------------------------------------------------------------------
  // Helpers exposed to content effects
  // ---------------------------------------------------------------------------
  function money(n) {
    const neg = n < 0; n = Math.abs(n);
    let str;
    if (n >= 1e6) str = '£' + (n / 1e6).toFixed(n >= 1e7 ? 1 : 2) + 'm';
    else str = '£' + Math.round(n).toLocaleString('en-GB');
    return (neg ? '-' : '') + str;
  }
  function pct(x, dp) { return (x * 100).toFixed(dp == null ? 1 : dp) + '%'; }

  function holdingValue(s, key, h, mi) { return h.u * assetPrice(s, key, mi == null ? s.mi : mi); }
  function wrapperValue(s, w, mi) {
    let v = 0;
    const acc = s.accounts[w];
    for (const k in acc) v += holdingValue(s, k, acc[k], mi);
    return v;
  }
  function equityValue(s) {
    let v = 0;
    for (const w in s.accounts) for (const k in s.accounts[w]) {
      if (k === 'cash' || k === 'bonds') continue;
      v += holdingValue(s, k, s.accounts[w][k]);
    }
    return v;
  }
  function netWorth(s, mi) {
    return s.cash - s.debt + wrapperValue(s, 'isa', mi) + wrapperValue(s, 'sipp', mi) + wrapperValue(s, 'gia', mi);
  }
  function invested(s) { return wrapperValue(s, 'isa') + wrapperValue(s, 'gia') + wrapperValue(s, 'sipp'); }
  function versusIndex(s) {
    const mine = invested(s), twin = s.twin;
    const paidIn = s.paidIn || 0, out = s.withdrawn || 0;
    return { mine, twin, diff: mine - twin, ratio: twin > 0 ? mine / twin - 1 : 0, contributed: paidIn, netContributed: s.contributed, withdrawn: out,
      myReturn: paidIn > 0 ? (mine + out) / paidIn - 1 : 0, indexReturn: paidIn > 0 ? (twin + out) / paidIn - 1 : 0 };
  }
  function investable(s) { return wrapperValue(s, 'isa') + wrapperValue(s, 'gia'); }

  function addLog(s, text, kind) {
    s.log.unshift({ year: s.year, text, kind: kind || 'info' });
    if (s.log.length > 400) s.log.length = 400;
  }
  function learn(s, key) {
    if (!C.LESSONS[key] || s.lessons.includes(key)) return;
    s.lessons.push(key);
    addLog(s, 'Lesson learned: ' + C.LESSONS[key].title, 'lesson');
  }

  function buy(s, w, key, amount) {
    if (amount <= 0) return;
    const acc = s.accounts[w];
    const price = assetPrice(s, key, s.mi);
    if (!price) return;
    if (!acc[key]) acc[key] = { u: 0, c: 0 };
    acc[key].u += amount / price;
    acc[key].c += amount;
    if (key.startsWith('stk:')) { s.everOwned = s.everOwned || {}; s.everOwned[key.slice(4)] = true; }
  }
  // Sell `amount` (or all if amount >= value) of a holding. Returns cash raised after CGT.
  function sell(s, w, key, amount) {
    const acc = s.accounts[w], h = acc[key];
    if (!h || h.u <= 0) return 0;
    const value = holdingValue(s, key, h);
    if (value <= 0) { delete acc[key]; return 0; }
    const frac = Math.min(1, amount / value);
    const proceeds = value * frac, cost = h.c * frac;
    h.u *= 1 - frac; h.c -= cost;
    if (h.u * assetPrice(s, key, s.mi) < 0.5) delete acc[key];
    if (w === 'gia') {
      const gain = proceeds - cost;
      s.realisedGains = (s.realisedGains || 0) + gain;
    }
    return proceeds;
  }
  function addToWrapper(s, w, amount, mix) {
    mix = mix || s.plan.mix;
    const total = Object.values(mix).reduce((a, b) => a + b, 0) || 1;
    for (const k in mix) if (mix[k] > 0) buy(s, w, k, amount * mix[k] / total);
  }
  // External money in and out of investments. The "index twin" gets exactly
  // the same flows but sits 100% in the tracker, so players can compare.
  function contribute(s, w, amount, mix) {
    if (amount <= 0) return;
    addToWrapper(s, w, amount, mix);
    s.twin += amount; s.contributed += amount; s.paidIn = (s.paidIn || 0) + amount;
  }
  // Withdrawals shrink the twin by the same fraction of the pot, so a big gift
  // or retirement spending never drains a smaller twin faster than yours.
  function withdraw(s, w, need) {
    const before = invested(s);
    const got = raiseFromWrapper(s, w, need);
    twinOut(s, got, before);
    return got;
  }
  function twinOut(s, amount, before) {
    const frac = before > 0 ? Math.min(1, amount / before) : 1;
    s.twin = Math.max(0, s.twin * (1 - frac)); s.contributed -= amount; s.withdrawn = (s.withdrawn || 0) + amount;
  }
  // Sell from a wrapper, cash first, then non-stock funds pro rata, then stocks.
  function raiseFromWrapper(s, w, need) {
    let got = 0;
    const acc = s.accounts[w];
    const order = ['cash', 'bonds', 'tracker', 'active', 'hot'].concat(Object.keys(acc).filter((k) => k.startsWith('stk:')));
    for (const k of order) {
      if (got >= need) break;
      if (!acc[k]) continue;
      got += sell(s, w, k, need - got);
    }
    return got;
  }

  function spend(s, amount, label) {
    let text = `${label}: ${money(amount)}.`;
    if (s.cash >= amount) { s.cash -= amount; return text + ' Paid from your savings.'; }
    let need = amount - s.cash; s.cash = 0;
    const fromGia = withdraw(s, 'gia', need); need -= fromGia;
    const fromIsa = need > 0 ? withdraw(s, 'isa', need) : 0; need -= fromIsa;
    if (fromGia + fromIsa > 0) text += ` You had to sell ${money(fromGia + fromIsa)} of investments to cover it.`;
    if (need > 0) {
      s.debt += need;
      text += ` ${money(need)} went on a credit card at ${pct(UK.cardApr)}.`;
      learn(s, 'emergency');
    }
    return text;
  }
  function receive(s, amount, label) { s.cash += amount; addLog(s, `${label}: +${money(amount)}`, 'good'); return `${label}: ${money(amount)}.`; }

  function investCash(s, amount) {
    amount = Math.min(amount, s.cash);
    if (amount <= 0) return 0;
    s.cash -= amount;
    const room = Math.max(0, UK.isaAllowance - s.isaUsed);
    const toIsa = Math.min(room, amount);
    s.isaUsed += toIsa;
    contribute(s, 'isa', toIsa);
    contribute(s, 'gia', amount - toIsa);
    return amount;
  }

  function rebalance(s, wrappers) {
    wrappers = wrappers || ['isa', 'gia', 'sipp'];
    for (const w of wrappers) {
      const acc = s.accounts[w];
      let raised = 0;
      for (const k of Object.keys(acc)) if (!k.startsWith('stk:')) raised += sell(s, w, k, Infinity);
      addToWrapper(s, w, raised, w === 'sipp' ? s.plan.pensionMix : s.plan.mix);
    }
    settleCgt(s);
  }

  function panicSell(s) {
    let total = 0;
    for (const w of ['isa', 'gia', 'sipp']) {
      const acc = s.accounts[w];
      for (const k of Object.keys(acc)) {
        if (k === 'cash' || k === 'bonds') continue;
        const got = sell(s, w, k, Infinity);
        total += got;
        buy(s, w, 'cash', got);
      }
    }
    s.plan.mix = { tracker: 0, active: 0, bonds: 0, cash: 100 };
    s.plan.pensionMix = { tracker: 0, active: 0, bonds: 0, cash: 100 };
    s.flags.panicMi = s.mi;
    s.stats.panicSells++;
    settleCgt(s);
    learn(s, 'panic');
    return total;
  }

  function settleCgt(s) {
    const gains = s.realisedGains || 0;
    s.realisedGains = 0;
    if (gains <= UK.cgtExempt) return 0;
    const rate = s.salary > UK.basicLimit ? UK.cgtRates[1] : UK.cgtRates[0];
    const tax = (gains - UK.cgtExempt) * rate;
    s.cash -= tax; s.stats.taxPaid += tax;
    addLog(s, `Capital gains tax on sales outside your ISA: ${money(tax)}`, 'bad');
    return tax;
  }

  // Trading individual shares or funds from the portfolio screen.
  function trade(s, w, key, amount, side) {
    if (s.over) return { ok: false, msg: 'The game is over.' };
    if (w === 'sipp' && key === 'hot') return { ok: false, msg: 'Your pension provider does not offer that fund.' };
    if (side === 'buy') {
      const acc = s.accounts[w];
      const available = acc.cash ? holdingValue(s, 'cash', acc.cash) : 0;
      let fromCash = Math.min(available, amount);
      let need = amount - fromCash;
      let newMoney = 0;
      if (need > 0 && w !== 'sipp') {
        const room = w === 'isa' ? Math.max(0, UK.isaAllowance - s.isaUsed) : Infinity;
        const spare = Math.max(0, s.cash - emergencyTarget(s));
        newMoney = Math.min(need, room, spare);
        need -= newMoney;
      }
      if (need > 1) return { ok: false, msg: w === 'isa' ? 'Not enough uninvested cash in your ISA, and new money is limited by your emergency fund and the £20,000 ISA allowance.' : 'Not enough uninvested cash in that account. Move some to cash first by selling.' };
      if (fromCash > 0) sell(s, w, 'cash', fromCash);
      if (newMoney > 0) { s.cash -= newMoney; if (w === 'isa') s.isaUsed += newMoney; }
      buy(s, w, key, amount);
      s.stats.trades = (s.stats.trades || 0) + 1;
      return { ok: true, msg: `Bought ${money(amount)} of ${displayName(key)}.` };
    }
    const got = sell(s, w, key, amount);
    buy(s, w, 'cash', got);
    settleCgt(s);
    s.stats.trades = (s.stats.trades || 0) + 1;
    return { ok: true, msg: `Sold ${money(got)} of ${displayName(key)}. The money waits as cash in the same account.` };
  }

  function displayName(key) {
    if (ASSETS[key]) return ASSETS[key].name;
    if (key.startsWith('stk:')) { const st = STOCK_INDEX[key.slice(4)]; return st ? st.name : 'Unknown share'; }
    return key;
  }

  // ---------------------------------------------------------------------------
  // UK tax on earned income
  // ---------------------------------------------------------------------------
  function incomeTax(taxable) {
    let pa = UK.personalAllowance;
    if (taxable > 100000) pa = Math.max(0, pa - (taxable - 100000) / 2);
    const basicBand = UK.basicLimit - UK.personalAllowance;
    let t = 0, rest = Math.max(0, taxable - pa);
    const b = Math.min(rest, basicBand); t += b * 0.2; rest -= b;
    const h = Math.min(rest, UK.higherLimit - UK.basicLimit + (UK.personalAllowance - pa)); t += h * 0.4; rest -= h;
    t += rest * 0.45;
    return t;
  }
  function nationalInsurance(pay) {
    const main = Math.max(0, Math.min(pay, UK.basicLimit) - UK.personalAllowance);
    const upper = Math.max(0, pay - UK.basicLimit);
    return main * UK.niMain + upper * UK.niUpper;
  }
  function taxBand(income) { return income > UK.higherLimit ? 2 : income > UK.basicLimit ? 1 : 0; }

  function payslip(s) {
    const months = Math.max(0, 12 - (s.monthsOut || 0));
    if (!s.working) {
      if (s.path === 'uni' && s.age < 21) return { gross: 6000, pension: 0, employer: 0, tax: 0, ni: 0, loan: 0, takeHome: 6000, note: 'Part-time work while studying' };
      if (s.retired) {
        const sp = s.age >= UK.statePensionAge ? UK.statePension : 0;
        return { gross: sp, pension: 0, employer: 0, tax: incomeTax(sp), ni: 0, loan: 0, takeHome: sp - incomeTax(sp), note: 'State Pension' };
      }
      return { gross: 0, pension: 0, employer: 0, tax: 0, ni: 0, loan: 0, takeHome: 0 };
    }
    const gross = s.salary * months / 12;
    const enrolled = s.salary >= 10000;
    const empRate = enrolled ? UK.autoEnrolEmployee + s.plan.pensionExtra : 0;
    const pension = gross * empRate;
    const employer = enrolled ? gross * (UK.autoEnrolEmployer + Math.min(s.plan.pensionExtra, UK.employerMatchCap)) : 0;
    const taxable = gross - pension; // salary sacrifice
    const tax = incomeTax(taxable), ni = nationalInsurance(taxable);
    const loan = s.studentLoan ? Math.max(0, taxable - UK.studentLoanThreshold) * UK.studentLoanRate : 0;
    return { gross, pension, employer, tax, ni, loan, takeHome: gross - pension - tax - ni - loan };
  }

  function emergencyTarget(s) {
    const slip = payslip(s);
    const monthly = s.retired ? s.retireSpend / 12 : slip.takeHome * (1 - s.plan.saveRate) / 12;
    return Math.max(0, monthly * s.plan.emergencyMonths);
  }

  // ---------------------------------------------------------------------------
  // Play one year
  // ---------------------------------------------------------------------------
  function playYear(s) {
    if (s.over || s.queue.length) return null;
    const rep = { year: s.year, age: s.age, startNw: netWorth(s), events: [] };
    const slip = payslip(s);
    rep.slip = slip;
    s.isaUsed = s.isaPrefill || 0; s.isaPrefill = 0;

    // 1. Pension contributions go straight into the SIPP.
    if (slip.pension + slip.employer > 0) contribute(s, 'sipp', slip.pension + slip.employer, s.plan.pensionMix);
    s.stats.taxPaid += slip.tax + slip.ni;

    // 2. Spending and saving.
    let spending, saving;
    if (s.retired) {
      spending = s.retireSpend;
      saving = slip.takeHome - spending;
    } else {
      saving = slip.takeHome * s.plan.saveRate;
      spending = slip.takeHome - saving;
      if (s.monthsOut) { // out of work: spending continues for the whole year
        const fullSpend = s.salary * 0.62 * (1 - s.plan.saveRate);
        spending = Math.max(spending, fullSpend);
        saving = slip.takeHome - spending;
      }
    }
    rep.spending = spending; rep.saving = saving;

    // 3. Credit card interest.
    if (s.debt > 0) {
      const interest = s.debt * UK.cardApr;
      s.debt += interest; s.stats.cardInterest += interest;
      rep.cardInterest = interest;
    }

    // 4. Waterfall for the year's saving (or shortfall).
    if (saving < 0) {
      let need = -saving;
      if (s.retired) need = drawdown(s, need, slip);
      if (need > 0) { const t = spend(s, need, 'Shortfall this year'); rep.shortfall = need; rep.events.push(t); }
    } else {
      let left = saving;
      if (s.debt > 0) {
        const pay = s.plan.payDebtFirst ? Math.min(left, s.debt) : Math.min(left, s.debt * 0.05);
        s.debt -= pay; left -= pay; rep.debtPaid = pay;
      }
      const target = emergencyTarget(s);
      if (s.cash < target) { const top = Math.min(left, target - s.cash); s.cash += top; left -= top; rep.toCash = top; }
      const room = Math.max(0, UK.isaAllowance - s.isaUsed);
      const toIsa = Math.min(room, left); s.isaUsed += toIsa; left -= toIsa;
      contribute(s, 'isa', toIsa); rep.toIsa = toIsa;
      if (left > 0) { contribute(s, 'gia', left); rep.toGia = left; }
    }
    // Any cash above twice the target is swept into investments if the plan says so.
    if (!s.retired && s.plan.sweepCash !== false) {
      const extra = s.cash - emergencyTarget(s) * 2;
      if (extra > 500) rep.swept = investCash(s, extra);
    }

    // 5. Month by month through the market.
    if (M.sandbox) {
      const evs = sandboxAdvance(s, 12);
      rep.sandboxEvents = evs;
    }
    const startMi = s.mi;
    const mkStart = SERIES.tr[startMi];
    let peak = netWorth(s), worstDrop = 0, mktPeak = mkStart, mktWorst = 0;
    const cashRate = SERIES.cashRate[startMi];
    const realCash = (1 + cashRate) / (1 + SERIES.infl[startMi]) - 1;
    const alpha = s.activeAlpha[s.year] || 0;
    const hot = HOT_YEARS[s.year];
    for (let m = 0; m < 12; m++) {
      const prev = s.mi;
      const next = Math.min(M.months.length - 1, prev + 1);
      if (next === prev) break;
      s.mi = next;
      const mktStep = SERIES.tr[next] / SERIES.tr[prev];
      // Drift multipliers turn the tracker series into the managed and hot funds.
      s.drift.active *= Math.pow(1 + alpha, 1 / 12);
      s.drift.hot *= hot != null ? Math.pow(1 + hot, 1 / 12) / mktStep : Math.pow(mktStep, 0.6);
      // Fees: take units away monthly.
      for (const w in s.accounts) {
        const acc = s.accounts[w];
        for (const k in acc) {
          let fee = ASSETS[k] ? ASSETS[k].fee : k.startsWith('stk:') ? 0 : 0;
          if (k !== 'cash' && s.adviceFee) fee += s.adviceFee;
          if (k === 'cash') { acc[k].u *= Math.pow(1 + realCash, 1 / 12); continue; }
          if (k.startsWith('stk:') && !stockAlive(k.slice(4), next) && stockAlive(k.slice(4), prev)) {
            delistStock(s, w, k, prev);
            continue;
          }
          if (fee > 0) {
            const val = holdingValue(s, k, acc[k]);
            s.stats.feesPaid += val * fee / 12;
            acc[k].u *= 1 - fee / 12;
          }
        }
      }
      s.cash *= Math.pow(1 + realCash, 1 / 12);
      s.twin *= mktStep * (1 - ASSETS.tracker.fee / 12);
      const nw = netWorth(s);
      peak = Math.max(peak, nw);
      worstDrop = Math.min(worstDrop, nw / peak - 1);
      mktPeak = Math.max(mktPeak, SERIES.tr[next]);
      mktWorst = Math.min(mktWorst, SERIES.tr[next] / mktPeak - 1);
      recordMonth(s);
    }
    rep.marketReturn = SERIES.tr[s.mi] / mkStart - 1;
    rep.marketWorst = mktWorst;
    rep.worstDrop = worstDrop;
    rep.inflation = SERIES.infl[s.mi];

    // 6. Tax on dividends and interest outside the ISA and pension.
    const giaTax = taxGia(s, startMi);
    if (giaTax > 0) { s.cash -= giaTax; s.stats.taxPaid += giaTax; rep.giaTax = giaTax; }
    settleCgt(s);

    // 7. Career and life move on.
    const prevAge = s.age;
    s.year++; s.age++;
    if (s.flags.redundantRecently) s.flags.redundantRecently--;
    s.monthsOut = 0;
    if (s.working) {
      let g = s.age < 30 ? 0.035 : s.age < 40 ? 0.022 : s.age < 50 ? 0.01 : 0.0;
      if (s.path === 'uni') g += 0.008;
      s.salary *= 1 + g + s.growthBoost;
    }
    if (s.path === 'uni' && s.age === 21 && s.mode !== 'sandbox') { s.working = true; s.salary = 31000; s.studentLoan = true; addLog(s, 'You graduate and start your first graduate job on £31,000.', 'good'); }
    if (s.studentLoan && s.age >= 61) { s.studentLoan = false; addLog(s, 'Your student loan is written off after 40 years.', 'info'); }
    if (s.working && s.age >= s.retireAge) retire(s);

    rep.endNw = netWorth(s);
    s.lastYear = rep;
    s.yearly.push({ year: rep.year, age: prevAge, nw: rep.endNw, mkt: rep.marketReturn, infl: rep.inflation });
    checkMilestones(s);
    if (s.year > LAST_YEAR || s.age > 96) { endGame(s); return rep; }
    if (rep.sandboxEvents) queueSandboxNews(s, rep.sandboxEvents);
    queueAfterYear(s, rep);
    queueYearStart(s);
    return rep;
  }

  function delistStock(s, w, k, prevMi) {
    const st = STOCK_INDEX[k.slice(4)];
    const h = s.accounts[w][k];
    const last = h.u * stockPrice(k.slice(4), prevMi);
    const recovered = st && st.end === 'bust' ? 0 : last;
    delete s.accounts[w][k];
    if (recovered > 0) buy(s, w, 'cash', recovered);
    addLog(s, st && st.end === 'bust'
      ? `${st.name} went bust. Your shares are worthless.`
      : `${st ? st.name : 'A company'} was taken over or delisted. ${money(recovered)} was paid into your ${w.toUpperCase()} as cash.`, st && st.end === 'bust' ? 'bad' : 'info');
  }

  function taxGia(s, startMi) {
    const acc = s.accounts.gia;
    let dividends = 0, interest = 0;
    const dy = M.div[startMi] / M.price[startMi];
    for (const k in acc) {
      const v = holdingValue(s, k, acc[k]);
      if (k === 'bonds' || k === 'cash') interest += v * Math.max(0, M.rate[startMi] / 100 - 0.01);
      else dividends += v * dy;
    }
    const band = taxBand(s.salary);
    const divTax = Math.max(0, dividends - UK.dividendAllowance) * UK.dividendRates[band];
    const psa = band === 0 ? 1000 : band === 1 ? 500 : 0;
    const intTax = Math.max(0, interest - psa) * [0.2, 0.4, 0.45][band];
    return divTax + intTax;
  }

  function drawdown(s, need, slip) {
    // Take what we need: cash above the buffer, then GIA, then pension, then ISA.
    const fromCash = Math.min(need, Math.max(0, s.cash - emergencyTarget(s)));
    s.cash -= fromCash; need -= fromCash;
    if (need > 0) need -= withdraw(s, 'gia', need);
    if (need > 0 && s.age >= UK.pensionAccessAge) {
      // Pension: 25% tax-free, the rest taxed as income on top of the State Pension.
      const sippVal = wrapperValue(s, 'sipp');
      if (sippVal > 0) {
        let gross = need / 0.85;
        gross = Math.min(gross, sippVal);
        const taxable = gross * 0.75;
        const tax = incomeTax(slip.gross + taxable) - incomeTax(slip.gross);
        withdraw(s, 'sipp', gross);
        s.stats.taxPaid += tax;
        need -= gross - tax;
      }
    }
    if (need > 0) need -= withdraw(s, 'isa', need);
    return Math.max(0, need);
  }

  function retire(s) {
    s.working = false; s.retired = true;
    const slip = { takeHome: s.salary * 0.72 };
    s.retireSpend = slip.takeHome * (1 - s.plan.saveRate) * s.plan.retireSpendRatio;
    addLog(s, `You retire at ${s.age}. You plan to spend ${money(s.retireSpend)} a year.`, 'good');
  }

  function recordMonth(s) {
    s.history.push({ m: s.mi, nw: Math.round(netWorth(s)), inv: Math.round(invested(s)), twin: Math.round(s.twin) });
  }

  const MILESTONES = [
    { key: 'm10k', amount: 10000, label: 'First £10,000' },
    { key: 'm100k', amount: 100000, label: '£100,000' },
    { key: 'm250k', amount: 250000, label: '£250,000 high net worth line' },
    { key: 'm1m', amount: 1000000, label: 'Millionaire' },
    { key: 'm5m', amount: 5000000, label: '£5m: very high net worth' }
  ];
  function checkMilestones(s) {
    const nw = netWorth(s);
    for (const ms of MILESTONES) {
      if (!s.milestones[ms.key] && nw >= ms.amount) {
        s.milestones[ms.key] = { year: s.year - 1, age: s.age - 1 };
        addLog(s, `Milestone: ${ms.label} at age ${s.age - 1}.`, 'milestone');
        s.queue.push({ id: 'milestone', key: ms.key });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Event queue
  // ---------------------------------------------------------------------------
  function chapterFor(year) {
    for (let i = C.CHAPTERS.length - 1; i >= 0; i--) if (year >= C.CHAPTERS[i].from) return C.CHAPTERS[i];
    return C.CHAPTERS[0];
  }

  function queueYearStart(s) {
    const sandbox = s.mode === 'sandbox';
    if (!sandbox) {
      const ch = chapterFor(s.year);
      if (!s.seen['ch' + ch.id]) { s.seen['ch' + ch.id] = true; s.queue.push({ id: 'chapter', ch: ch.id }); }
      if (s.year === START_YEAR) { s.queue.push({ id: 'tutorial' }); s.queue.push({ id: 'path' }); }
      for (const h of C.HISTORY) if ((h.when === 'start' ? h.year === s.year : h.year === s.year - 1) && !s.seen['h' + h.year + h.title]) {
        s.seen['h' + h.year + h.title] = true;
        s.queue.push({ id: 'history', year: h.year, title: h.title });
      }
      const story = root.BUFFETT_STORY;
      if (story && story.chapters) for (const chp of story.chapters) for (const [bi, b] of (chp.beats || []).entries()) {
        const by = b.trigger ? b.trigger.year : b.year;
        const key = 'sb' + chp.id + bi;
        if (s.seen[key]) continue;
        if ((b.backstory && s.year === START_YEAR) || (!b.backstory && by === s.year)) { s.seen[key] = true; s.queue.push({ id: 'story', ch: chp.id, beat: bi }); }
      }
    } else if (s.year === SANDBOX_START) s.queue.push({ id: 'sandboxIntro' });
    const offset = sandbox ? SANDBOX_START - START_YEAR : 0;
    for (const lessonYear of C.COURSE) if (lessonYear.year + offset === s.year && !s.seen['c' + lessonYear.key]) {
      s.seen['c' + lessonYear.key] = true;
      s.queue.push({ id: 'course', key: lessonYear.key });
    }
    if (s.age === 57 && !s.flags.retireAsked) s.queue.push({ id: 'retireAge' });
    if (s.age === 60 && !s.flags.glideAsked) s.queue.push({ id: 'glide' });
    if (s.age === 76 && !s.flags.pledgeAsked) s.queue.push({ id: 'pledge' });
    // One random life event in about 45% of years.
    if (s.year > START_YEAR + 1 && rand(s) < 0.45) {
      const pool = C.LIFE_EVENTS.filter((e) => (e.repeat || !s.seen['le' + e.id]) && e.when(s, api) && !(e.once && s.seen['le' + e.id]));
      const total = pool.reduce((a, e) => a + e.weight, 0);
      let r = rand(s) * total;
      for (const e of pool) { r -= e.weight; if (r <= 0) { s.seen['le' + e.id] = true; s.queue.push({ id: 'life', ev: e.id }); break; } }
    }
  }

  function queueAfterYear(s, rep) {
    const eq = equityValue(s);
    const crash = rep.marketReturn < -0.15 || rep.marketWorst < -0.2;
    if (crash && eq > 2000 && !s.flags.panicMi) {
      s.queue.unshift({ id: 'crash', drop: rep.marketWorst, ret: rep.marketReturn, lost: rep.startNw - Math.min(rep.startNw, rep.endNw) });
    } else if (crash) {
      s.stats.heldCrashes += eq > 2000 ? 1 : 0;
    }
    if (s.flags.panicMi && s.mi - s.flags.panicMi >= 12) {
      const since = SERIES.tr[s.mi] / SERIES.tr[s.flags.panicMi] - 1;
      s.queue.push({ id: 'rebound', since });
    }
  }

  function queueSandboxNews(s, events) {
    const held = new Set();
    for (const w in s.accounts) for (const k in s.accounts[w]) if (k.startsWith('stk:')) held.add(k.slice(4));
    const items = [];
    for (const ev of events) {
      const mine = ev.companyId && held.has(ev.companyId);
      if (ev.type === 'recession' || ev.type === 'bankruptcy' || (mine && ev.type !== 'results')) items.push(ev);
      if (ev.companyId || ev.type === 'recession') addLog(s, (ev.headline || ev.text || ev.type), mine ? 'event' : 'info');
    }
    if (items.length) s.queue.push({ id: 'sbnews', items: items.slice(0, 4).map((e) => ({ type: e.type, text: e.headline || e.text || e.type, mine: !!(e.companyId && held.has(e.companyId)) })) });
  }

  function currentEvent(s) {
    const q = s.queue[0];
    if (!q) return null;
    return describe(s, q);
  }

  // Turns a queued item into title, body paragraphs and choices.
  function describe(s, q) {
    const H = C.EVENT_TEXT;
    switch (q.id) {
      case 'chapter': {
        const ch = C.CHAPTERS.find((c) => c.id === q.ch);
        return { kind: 'chapter', title: `Chapter ${ch.id}: ${ch.name}`, sub: ch.buffett, body: ch.story, lesson: ch.lesson, guide: ch.guide, choices: [{ label: 'Begin the chapter' }] };
      }
      case 'tutorial': return { kind: 'guide', title: H.tutorial.title, body: H.tutorial.body, guide: H.tutorial.guide, choices: [{ label: 'Got it' }] };
      case 'path': return { kind: 'choice', title: H.path.title, body: H.path.body, choices: H.path.choices.map((c) => ({ label: c.label, hint: c.hint })) };
      case 'history': {
        const h = C.HISTORY.find((x) => x.year === q.year && x.title === q.title);
        return { kind: 'news', title: h.title, sub: String(h.year), body: h.body, lesson: h.lesson ? C.LESSONS[h.lesson] && C.LESSONS[h.lesson].title : null, guide: h.guide, stats: marketStats(s.year), choices: (h.choices || [{ label: 'Carry on' }]).map((c) => ({ label: c.label, hint: c.hint })) };
      }
      case 'course': {
        const c = C.COURSE.find((x) => x.key === q.key);
        return { kind: 'course', title: c.title, sub: 'Investing fundamentals, lesson ' + (C.COURSE.indexOf(c) + 1) + ' of ' + C.COURSE.length, body: c.body, guide: c.guide, quiz: c.quiz ? { q: c.quiz.q } : null, choices: c.quiz ? c.quiz.options.map((o) => ({ label: o })) : [{ label: 'Got it' }] };
      }
      case 'life': {
        const e = C.LIFE_EVENTS.find((x) => x.id === q.ev);
        return { kind: 'life', title: e.title, body: [e.body(s, api)], choices: e.choices.map((c) => ({ label: c.label })) };
      }
      case 'crash': return {
        kind: 'crash', title: H.crash.title,
        body: [H.crash.body(s, q, api)], guide: H.crash.guide,
        choices: H.crash.choices.map((c) => ({ label: c.label, hint: c.hint }))
      };
      case 'rebound': return { kind: 'choice', title: H.rebound.title, body: [H.rebound.body(s, q, api)], choices: H.rebound.choices.map((c) => ({ label: c.label })) };
      case 'retireAge': return { kind: 'choice', title: H.retireAge.title, body: H.retireAge.body, choices: H.retireAge.choices.map((c) => ({ label: c.label, hint: c.hint })) };
      case 'glide': return { kind: 'choice', title: H.glide.title, body: H.glide.body, guide: H.glide.guide, choices: H.glide.choices.map((c) => ({ label: c.label, hint: c.hint })) };
      case 'pledge': return { kind: 'choice', title: H.pledge.title, body: [H.pledge.body(s, api)], choices: H.pledge.choices.map((c) => ({ label: c.label, hint: c.hint })) };
      case 'milestone': {
        const ms = MILESTONES.find((m) => m.key === q.key);
        return { kind: 'milestone', title: ms.label, body: [H.milestone(s, ms, api)], choices: [{ label: 'Keep rolling' }] };
      }
      case 'end': return { kind: 'end', title: 'Your life in money', body: [], choices: [] };
      case 'story': {
        const chp = root.BUFFETT_STORY.chapters.find((c) => c.id === q.ch);
        const b = chp.beats[q.beat];
        const lines = (b.dialogue || []).map((d) => d.text);
        const uk = b.ukToday || b.ukApplication;
        const body = [b.summary || b.text, ...(b.events || []).map((e) => e.text)].filter(Boolean);
        if (b.ukThen && b.ukThen.text) body.push('In Britain then: ' + b.ukThen.text);
        if (uk && uk.text) body.push('In Britain today: ' + uk.text);
        const lesson = b.lesson ? (b.lesson.title + (b.lesson.principle ? ': ' + b.lesson.principle : '')) : null;
        const qt = b.lesson && b.lesson.quote ? '\u201c' + b.lesson.quote.text + '\u201d (' + (b.lesson.quote.source || 'Warren Buffett') + ')' : null;
        return { kind: 'story', title: b.title || chp.title, sub: (b.month ? MONTHS[b.month - 1] + ' ' : '') + (b.year || '') + ' \u00b7 ' + chp.title, body, lesson, guide: lines[0] ? lines.join(' ') : qt, quote: qt, choices: [{ label: 'Carry on' }] };
      }
      case 'sandboxIntro': return { kind: 'guide', title: H.sandboxIntro.title, body: H.sandboxIntro.body, guide: H.sandboxIntro.guide, choices: [{ label: 'Let\u2019s go' }] };
      case 'sbnews': return { kind: 'news', title: q.items.some((i) => i.mine) ? 'News about your shares' : 'Market news', sub: String(s.year - 1), body: q.items.map((i) => (i.mine ? 'You own this: ' : '') + i.text), choices: [{ label: 'Noted' }] };
      default: return { kind: 'info', title: q.id, body: [], choices: [{ label: 'OK' }] };
    }
  }

  // Apply the player's choice on the front event. Returns outcome text (may be '').
  function choose(s, idx) {
    const q = s.queue[0];
    if (!q) return '';
    const H = C.EVENT_TEXT;
    let out = '';
    switch (q.id) {
      case 'path': out = H.path.choices[idx].effect(s, api); break;
      case 'history': {
        const h = C.HISTORY.find((x) => x.year === q.year && x.title === q.title);
        if (h.choices && h.choices[idx].effect) out = h.choices[idx].effect(s, api) || '';
        if (h.lesson) learn(s, h.lesson);
        break;
      }
      case 'course': {
        const c = C.COURSE.find((x) => x.key === q.key);
        if (c.quiz) {
          s.stats.quizTotal++;
          if (idx === c.quiz.answer) { s.stats.quizRight++; out = 'Correct. ' + c.quiz.why; }
          else out = 'Not quite. ' + c.quiz.why;
        }
        if (c.lesson) learn(s, c.lesson);
        break;
      }
      case 'life': {
        const e = C.LIFE_EVENTS.find((x) => x.id === q.ev);
        out = e.choices[idx].effect(s, api) || '';
        break;
      }
      case 'crash': out = H.crash.choices[idx].effect(s, api, q) || ''; break;
      case 'rebound': out = H.rebound.choices[idx].effect(s, api, q) || ''; break;
      case 'retireAge': s.flags.retireAsked = true; out = H.retireAge.choices[idx].effect(s, api) || ''; break;
      case 'glide': s.flags.glideAsked = true; out = H.glide.choices[idx].effect(s, api) || ''; break;
      case 'pledge': s.flags.pledgeAsked = true; out = H.pledge.choices[idx].effect(s, api) || ''; break;
      default: break;
    }
    s.queue.shift();
    if (out) addLog(s, out, 'event');
    return out;
  }

  // ---------------------------------------------------------------------------
  // End of game and scorecard
  // ---------------------------------------------------------------------------
  function endGame(s) {
    s.over = true;
    s.queue = [{ id: 'end' }];
    addLog(s, s.mode === 'sandbox' ? 'Your sandbox career is complete.' : 'The game ends in ' + LAST_YEAR + ', today.', 'milestone');
  }

  function scorecard(s) {
    const nw = netWorth(s);
    const at67 = s.yearly.find((y) => y.age === 66) || (s.mode === 'sandbox' ? s.yearly[s.yearly.length - 1] : null);
    const peak = s.yearly.reduce((a, y) => Math.max(a, y.nw), 0);
    const avgPot = s.yearly.reduce((a, y) => a + Math.max(0, y.nw), 0) / Math.max(1, s.yearly.length);
    const feeDrag = s.stats.feesPaid / Math.max(1, avgPot * s.yearly.length);
    const grade = (x) => (x >= 85 ? 'A' : x >= 70 ? 'B' : x >= 55 ? 'C' : x >= 40 ? 'D' : 'E');
    const temperament = clamp(70 + s.stats.heldCrashes * 6 + s.stats.boughtDips * 8 - s.stats.panicSells * 30);
    const costs = clamp(100 - feeDrag * 100 * 60 - s.stats.highFee * 10);
    const discipline = clamp(70 + s.stats.wise * 3 - s.stats.hype * 12 - s.stats.scammed * 25 - (s.stats.cardInterest > 2000 ? 15 : 0));
    const knowledge = clamp(s.stats.quizTotal ? 40 + 60 * s.stats.quizRight / s.stats.quizTotal : 50);
    const tier = nw >= 5e6 ? 'Very high net worth' : nw >= 1e6 ? 'High net worth: you made it' : nw >= 250000 ? 'Comfortably off' : nw >= 50000 ? 'Getting there' : 'Starting over';
    return {
      netWorth: nw, at67: at67 ? at67.nw : null, peak, tier,
      given: s.stats.given, feesPaid: s.stats.feesPaid, taxPaid: s.stats.taxPaid,
      grades: [
        { key: 'Temperament', score: temperament, grade: grade(temperament), note: s.stats.panicSells ? 'You sold in a panic at least once.' : 'You held your nerve through every crash.' },
        { key: 'Costs', score: costs, grade: grade(costs), note: `You paid ${money(s.stats.feesPaid)} in fund fees over your life.` },
        { key: 'Discipline', score: discipline, grade: grade(discipline), note: s.stats.hype ? `You chased ${s.stats.hype} hot tip${s.stats.hype > 1 ? 's' : ''}.` : 'You never chased a hot tip.' },
        { key: 'Knowledge', score: knowledge, grade: grade(knowledge), note: `${s.stats.quizRight} of ${s.stats.quizTotal} lesson questions right.` }
      ],
      milestones: MILESTONES.map((m) => ({ label: m.label, at: s.milestones[m.key] || null }))
    };
  }
  function clamp(x) { return Math.max(0, Math.min(100, Math.round(x))); }

  // Stats object for the achievements module (see docs/ACHIEVEMENTS.md).
  function achievementStats(s) {
    const vi = versusIndex(s);
    const holdings = [];
    const sectors = new Set();
    let largest = 0, tracker = 0, weightedFee = 0;
    const inv = invested(s) || 1;
    for (const w in s.accounts) for (const k in s.accounts[w]) {
      const v = holdingValue(s, k, s.accounts[w][k]);
      if (v < 1) continue;
      holdings.push(k);
      if (k === 'tracker') tracker += v;
      if (k.startsWith('stk:')) { const st = STOCK_INDEX[k.slice(4)]; if (st) sectors.add(st.sector); largest = Math.max(largest, v / inv); }
      else if (k !== 'cash') largest = Math.max(largest, k === 'tracker' ? 0 : v / inv);
      weightedFee += v * ((ASSETS[k] ? ASSETS[k].fee : 0) + (k !== 'cash' ? s.adviceFee : 0));
    }
    const peak = s.history.reduce((a, h) => Math.max(a, h.nw), 0);
    let maxDd = 0, pk = 0;
    for (const h of s.history) { pk = Math.max(pk, h.inv); if (pk > 1000) maxDd = Math.min(maxDd, h.inv / pk - 1); }
    return {
      mode: s.mode || 'story', year: s.year, age: s.age, netWorth: netWorth(s), peakNetWorth: peak,
      isaUsedThisYear: s.isaUsed, isaAllowance: UK.isaAllowance,
      portfolioReturnSinceStart: vi.myReturn,
      indexReturnSinceStart: vi.indexReturn,
      maxDrawdownHeld: s.stats.panicSells ? 0 : -maxDd,
      panicSells: s.stats.panicSells, heldCrashes: s.stats.heldCrashes, boughtDips: s.stats.boughtDips,
      holdingsCount: new Set(holdings).size, sectorsCount: sectors.size,
      feesPaidTotal: s.stats.feesPaid, avgFeePct: inv > 1 ? weightedFee / inv * 100 : 0, taxPaidTotal: s.stats.taxPaid,
      debt: s.debt, cash: s.cash, emergencyMonths: s.plan.emergencyMonths,
      pensionValue: wrapperValue(s, 'sipp'), isaValue: wrapperValue(s, 'isa'), giaValue: wrapperValue(s, 'gia'),
      hypeBuys: s.stats.hype, scammed: s.stats.scammed, quizRight: s.stats.quizRight, quizTotal: s.stats.quizTotal,
      lessonsLearned: s.lessons.slice(), lessonsTotal: Object.keys(C.LESSONS).length, milestones: s.milestones,
      retired: s.retired, givenToCharity: s.stats.given, trackerValue: tracker, largestHoldingPct: largest * 100,
      trades: s.stats.trades || 0
    };
  }

  // ---------------------------------------------------------------------------
  // Save / load
  // ---------------------------------------------------------------------------
  function serialise(s) { return JSON.stringify(s); }
  function restore(json) { const s = JSON.parse(json); if (!s || s.v !== 2) return null; useMarket(s); return s; }

  const api = {
    UK, ASSETS, money, pct, rand, randn, spend, receive, learn, addLog, buy, sell, rebalance, panicSell,
    investCash, wrapperValue, equityValue, netWorth, investable, payslip, emergencyTarget, marketStats,
    addToWrapper, raiseFromWrapper, settleCgt, retire, contribute, withdraw, invested, versusIndex,
    real(s, x) { return x; }, // money is already in today's pounds
    moveToHot(s, frac) {
      const amount = wrapperValue(s, 'isa') * frac;
      const got = raiseFromWrapper(s, 'isa', amount);
      buy(s, 'isa', 'hot', got);
    },
    give(s, frac) {
      const total = netWorth(s) * frac;
      let need = total;
      const fromCash = Math.min(need, Math.max(0, s.cash - emergencyTarget(s))); s.cash -= fromCash; need -= fromCash;
      for (const w of ['gia', 'isa', 'sipp']) if (need > 0) need -= withdraw(s, w, need);
      settleCgt(s);
      const given = total - Math.max(0, need);
      s.stats.given += given;
      learn(s, 'giving');
      return `You gave ${money(given)} to charity. Your money will do good long after you.`;
    },
    moveWithinIsa(s, amount, multiple) {
      amount = Math.min(amount, wrapperValue(s, 'isa'));
      const got = raiseFromWrapper(s, 'isa', amount);
      buy(s, 'isa', 'cash', got * (1 + multiple));
    }
  };

  var ENGINE = {
    UK, ASSETS, SERIES, START_YEAR, LAST_YEAR, BIRTH_YEAR, MILESTONES,
    newGame, playYear, currentEvent, choose, trade, rebalance, panicSell,
    netWorth, wrapperValue, equityValue, invested, versusIndex, holdingValue, payslip, emergencyTarget, marketStats, chapterFor,
    listedStocks, stockPrice, stockAlive, stockStats, stockSeries, achievementStats, marketTr: (mi) => SERIES.tr[mi], HISTORY_MARKERS: [1974, 1987, 2000, 2008, 2020], STOCK_INDEX, displayName, scorecard, serialise, restore,
    money, pct, monthIndex, months: M.months, api,
    hasStocks: () => STOCK_LIST.length > 0 || !!(STOCKS && STOCKS.list && STOCKS.list.length),
    hasSandbox: () => !!SANDBOX, useMarket, sandboxView: (id) => (sbMarket ? sbMarket.view(id) : null),
    sandboxAnalyse: (id) => (sbMarket && SANDBOX.analyse ? SANDBOX.analyse(sbMarket.view(id), sbMarket.economy()) : null),
    sandboxExplain: (id) => (sbMarket ? sbMarket.explain(id) : null), isSandbox: () => !!M.sandbox,
    STOCK_COUNT: STOCKS && STOCKS.list ? STOCKS.list.length : 0
  };
  root.BW_ENGINE = ENGINE;
  if (isNode) module.exports = ENGINE;
})(typeof window !== 'undefined' ? window : globalThis);
