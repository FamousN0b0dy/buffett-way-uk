/*
 * Buffett Way UK: sandbox market of fictional companies.
 *
 * Every company has hidden traits (moat, management skill and honesty,
 * growth runway, cyclicality, debt appetite). Those traits drive its real
 * economics year by year. The share price is the market's imperfect opinion
 * of those economics, so over long periods returns follow the fundamentals,
 * and a player who reads the reports carefully is rewarded.
 *
 * Plain JS, no dependencies. In a browser it defines window.BuffettSandbox;
 * in Node it is module.exports. Money in the reports is in GBP millions,
 * share prices and per-share figures are in pence.
 *
 * See docs/sandbox-companies.md for the design.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BuffettSandbox = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TAX = 0.25;          // UK corporation tax main rate
  var COST_OF_CAPITAL = 0.065; // real (after inflation) return investors demand
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // ---------------------------------------------------------------- random
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function Rng(seed) { this.state = seed >>> 0; }
  Rng.prototype.next = function () {
    // Re-seeding each call keeps the whole state in one integer, so it serialises.
    var f = mulberry32(this.state);
    var v = f();
    this.state = (this.state + 0x6D2B79F5) >>> 0;
    return v;
  };
  Rng.prototype.uniform = function (a, b) { return a + (b - a) * this.next(); };
  Rng.prototype.normal = function (mean, sd) {
    var u = 1 - this.next(), v = this.next();
    return (mean || 0) + (sd === undefined ? 1 : sd) * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  Rng.prototype.chance = function (p) { return this.next() < p; };
  Rng.prototype.pick = function (arr) { return arr[Math.floor(this.next() * arr.length)]; };
  Rng.prototype.int = function (a, b) { return a + Math.floor(this.next() * (b - a + 1)); };

  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
  function round(x, dp) { var m = Math.pow(10, dp || 0); return Math.round(x * m) / m; }
  function avg(a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : 0; }
  function stdev(a) { var m = avg(a); return Math.sqrt(avg(a.map(function (x) { return (x - m) * (x - m); }))); }

  // ---------------------------------------------------------------- sectors
  // roic: typical return on capital; moat: typical moat strength 0..1;
  // cyc: sensitivity to the economy 0..1; runway: real growth of capital;
  // lev: typical net debt / EBIT; turnover: revenue / invested capital.
  var SECTORS = [
    { id: 'staples', name: 'Food & Household Brands', nouns: ['Foods', 'Brands', 'Provisions', 'Household'], roic: 0.18, moat: 0.65, cyc: 0.15, runway: 0.03, lev: 1.5, payout: 0.55, turnover: 1.6, dep: 0.05,
      blurb: 'Makes everyday branded products sold in supermarkets across Britain and abroad.' },
    { id: 'drinks', name: 'Brewing & Spirits', nouns: ['Brewery', 'Distillers', 'Drinks'], roic: 0.16, moat: 0.7, cyc: 0.25, runway: 0.03, lev: 2.0, payout: 0.5, turnover: 0.9, dep: 0.05,
      blurb: 'Brews beer and distils spirits under long-established brand names.' },
    { id: 'insurance', name: 'Insurance', nouns: ['Insurance', 'Assurance', 'Mutual Holdings'], roic: 0.12, moat: 0.45, cyc: 0.3, runway: 0.03, lev: 0.5, payout: 0.5, turnover: 0.8, dep: 0.02,
      blurb: 'Writes motor, home and commercial insurance and invests the premiums (the "float") until claims are paid.' },
    { id: 'bank', name: 'Banking', nouns: ['Bank', 'Building Society Group', 'Banking Group'], roic: 0.10, moat: 0.3, cyc: 0.7, runway: 0.03, lev: 3.0, payout: 0.45, turnover: 0.3, dep: 0.02,
      blurb: 'Takes deposits and lends to households and businesses.' },
    { id: 'retail', name: 'Retail', nouns: ['Stores', 'Retail', 'Outfitters'], roic: 0.12, moat: 0.3, cyc: 0.5, runway: 0.03, lev: 1.5, payout: 0.5, turnover: 2.5, dep: 0.06,
      blurb: 'Runs a chain of high-street and online shops.' },
    { id: 'utility', name: 'Water & Power', nouns: ['Water', 'Energy', 'Power Networks'], roic: 0.07, moat: 0.8, cyc: 0.05, runway: 0.02, lev: 4.5, payout: 0.8, turnover: 0.25, dep: 0.04,
      blurb: 'Owns regulated pipes and wires. Profits are capped by the regulator but very steady.' },
    { id: 'mining', name: 'Mining', nouns: ['Mining', 'Resources', 'Minerals'], roic: 0.10, moat: 0.15, cyc: 1.0, runway: 0.02, lev: 1.0, payout: 0.4, turnover: 0.6, dep: 0.09,
      blurb: 'Digs up copper, iron ore and coal and sells them at whatever the world price is.' },
    { id: 'pharma', name: 'Pharmaceuticals', nouns: ['Pharma', 'Therapeutics', 'Healthcare'], roic: 0.17, moat: 0.55, cyc: 0.1, runway: 0.04, lev: 1.5, payout: 0.5, turnover: 0.8, dep: 0.05,
      blurb: 'Develops and sells medicines protected by patents.' },
    { id: 'software', name: 'Software', nouns: ['Software', 'Systems', 'Data'], roic: 0.22, moat: 0.5, cyc: 0.35, runway: 0.10, lev: 0.3, payout: 0.1, turnover: 1.0, dep: 0.03,
      blurb: 'Sells subscription software that businesses use every day.' },
    { id: 'housebuild', name: 'Housebuilding', nouns: ['Homes', 'Housing', 'Developments'], roic: 0.13, moat: 0.2, cyc: 0.9, runway: 0.03, lev: 0.5, payout: 0.5, turnover: 0.9, dep: 0.02,
      blurb: 'Buys land and builds new homes for sale.' },
    { id: 'airline', name: 'Airlines', nouns: ['Airways', 'Air', 'Aviation'], roic: 0.06, moat: 0.05, cyc: 1.0, runway: 0.03, lev: 3.0, payout: 0.2, turnover: 1.1, dep: 0.09,
      blurb: 'Flies passengers around Europe. Fuel, staff and planes are expensive and fares are cut-throat.' },
    { id: 'engineering', name: 'Engineering', nouns: ['Engineering', 'Industries', 'Precision'], roic: 0.13, moat: 0.4, cyc: 0.6, runway: 0.03, lev: 1.5, payout: 0.4, turnover: 1.2, dep: 0.06,
      blurb: 'Designs and manufactures specialist parts for factories, aircraft and cars.' },
    { id: 'media', name: 'Newspapers & Media', nouns: ['Media', 'Publishing', 'Press'], roic: 0.15, moat: 0.45, cyc: 0.4, runway: -0.03, lev: 1.5, payout: 0.6, turnover: 1.0, dep: 0.04,
      blurb: 'Publishes regional newspapers and magazines, with a growing website.' },
    { id: 'rail', name: 'Rail & Infrastructure', nouns: ['Rail', 'Infrastructure', 'Logistics'], roic: 0.10, moat: 0.7, cyc: 0.4, runway: 0.025, lev: 3.0, payout: 0.5, turnover: 0.4, dep: 0.05,
      blurb: 'Owns freight lines, depots and terminals that would be almost impossible to build again today.' }
  ];

  // Invented place-style names, chosen so no combination is a real listed company.
  var NAME_STEMS = ['Ashcombe', 'Brackenford', 'Calderwick', 'Dunmere', 'Elderholt', 'Farrowdale', 'Greywater', 'Hollinsby',
    'Ivelmoor', 'Kestrelby', 'Larkhaven', 'Marlowgate', 'Nettlecombe', 'Oakhallow', 'Pemberleigh', 'Quarrendon',
    'Ravensholt', 'Stowmere', 'Tamberley', 'Upwick', 'Wrenford', 'Yarrowby', 'Coldmarsh', 'Bramblewick',
    'Fernleigh', 'Harrowmere', 'Kingsholt', 'Lowther Vale', 'Moorcastle', 'Norbridge', 'Oxwold', 'Penhallow',
    'Redmarley', 'Saltcombe', 'Thornbury Vale', 'Westerleigh', 'Ambleford', 'Blackwater Vale', 'Cragmoor', 'Dewsholt',
    'Edgerton', 'Foxhollow', 'Glenmarsh', 'Highcliffe', 'Ingleford', 'Jesmond Vale', 'Kilnsey', 'Langstrath'];

  // ---------------------------------------------------------------- management letters
  var LETTER = {
    honest: [
      'We made a poor acquisition three years ago and I take responsibility for it.',
      'Our results this year were helped by luck as much as skill, and I do not expect it to repeat.',
      'We report our profits the plain way. You will find no "adjusted" figures in this report.',
      'Several of our competitors are growing faster than us. Some of them are doing so unprofitably.'
    ],
    promotional: [
      'Another record year! Adjusted underlying EBITDA before exceptional items reached an all-time high.',
      'Our transformational strategy positions us for exponential growth across multiple verticals.',
      'Exceptional one-off costs, which we expect to recur next year, have been excluded from our headline figures.',
      'We are confident the market does not yet appreciate the value we are creating.'
    ],
    allocator: [
      'We judge ourselves by growth in value per share, not by how big the company gets.',
      'With our shares trading below what we believe they are worth, we bought back stock this year.',
      'We turned down two acquisitions because the prices asked would not have earned a decent return.',
      'Every pound we keep must earn more inside the business than you could earn with it yourselves.'
    ],
    empireBuilder: [
      'This year we became the third-largest company in our industry, and our goal is to be number one.',
      'We completed four acquisitions, adding substantial revenue to the group.',
      'Revenue growth remains our primary target for management bonuses.',
      'We continue to pursue scale in every market where we operate.'
    ],
    moat: [
      'Customers keep coming back to our brands even when we raise prices.',
      'Switching to a competitor would cost our customers time, money and risk, so very few do.',
      'Our network would take decades and billions of pounds for anyone to copy.'
    ],
    commodity: [
      'Prices in our industry are set by the market and we have little control over them.',
      'Competition remained intense and we had to match rivals\' price cuts.',
      'New entrants continue to add capacity to our market.'
    ]
  };

  // ---------------------------------------------------------------- economy
  // Everything is in today's pounds: no inflation, and gilt yields are real yields.
  function newEconomy() {
    return { year: 0, growth: 0.022, inflation: 0, giltYield: 0.015, coc: COST_OF_CAPITAL, recession: false, sentiment: 0, sentimentDrift: 0 };
  }
  function economyNewYear(e, rng, year) {
    e.year = year;
    var wasRecession = e.recession;
    e.recession = !wasRecession && rng.chance(0.12);
    e.growth = e.recession ? rng.normal(-0.025, 0.012) : rng.normal(0.022, 0.01);
    e.giltYield = clamp(e.inflation + 0.015 + rng.normal(0, 0.004), 0.0, 0.14);
    e.sentimentDrift = e.recession ? -0.022 : 0;
  }

  // ---------------------------------------------------------------- valuation helpers
  // Price/earnings that a business deserves if it can reinvest at `roic`
  // and grow at `g` for a long time: value = E * (1 - g/roic) / (r - g).
  function fairPE(roic, g, r) {
    r = r || COST_OF_CAPITAL;
    roic = Math.max(roic, 0.04);
    g = clamp(g, -0.03, r - 0.025);
    var reinvest = clamp(g / roic, 0, 0.95);
    return clamp((1 - reinvest) / (r - g), 3, 45);
  }

  // ---------------------------------------------------------------- company
  function newCompany(rng, id, usedNames) {
    var sector = rng.pick(SECTORS);
    var stem;
    do { stem = rng.pick(NAME_STEMS); } while (usedNames[stem] && Object.keys(usedNames).length < NAME_STEMS.length);
    usedNames[stem] = true;
    var name = stem + ' ' + rng.pick(sector.nouns);
    var ticker = (stem.replace(/[^A-Z]/gi, '').slice(0, 3) + sector.nouns[0][0]).toUpperCase();

    var moat = clamp(sector.moat + rng.normal(0, 0.2), 0, 1);
    var roicBase = clamp(0.07 + (sector.roic - 0.07) * (0.5 + moat) + rng.normal(0, 0.03), 0.03, 0.45);
    var h = {
      moat: moat,
      roicTarget: roicBase,
      roicSteady: 0, // set below: where returns settle once competition has done its work
      runway: clamp(sector.runway + rng.normal(0, 0.025), -0.05, 0.16),
      runwayDecay: rng.uniform(0.02, 0.1),
      skill: clamp(rng.normal(0.55, 0.25), 0, 1),
      integrity: rng.chance(0.82) ? rng.uniform(0.5, 1) : rng.uniform(0, 0.4),
      cyc: clamp(sector.cyc + rng.normal(0, 0.12), 0, 1),
      levTarget: clamp(sector.lev * rng.uniform(0.3, 1.6), 0, 5),
      payout: clamp(sector.payout + rng.normal(0, 0.12), 0, 0.9),
      turnover: sector.turnover * rng.uniform(0.8, 1.25),
      accrual: 0,
      history: []   // hidden events, for the debrief
    };
    var ic = Math.exp(rng.normal(Math.log(1500), 0.6)); // invested capital, GBP m
    var c = {
      id: id, name: name, ticker: ticker, sector: sector.id, sectorName: sector.name,
      description: sector.blurb,
      reportMonth: rng.int(1, 9), // month index results are published (Feb..Oct)
      h: h,
      ic: ic,
      netDebt: 0,
      shares: Math.round(ic / rng.uniform(1.5, 6)), // millions
      reports: [],
      priceHistory: [],
      price: 0,
      mispricing: rng.normal(0, 0.15),
      perceivedPE: 12,
      normEPS: 0,
      expectedGrowth: 0.03,
      monthsSinceReport: 0,
      status: 'listed',
      lastLetter: [],
      totalDividends: 0
    };
    h.roicSteady = COST_OF_CAPITAL + (roicBase - COST_OF_CAPITAL) * Math.pow(moat, 0.7);
    c.netDebt = h.levTarget * (h.roicTarget * ic / (1 - TAX)) * 0.8;
    return c;
  }

  function writeLetter(c, rng, extra) {
    var h = c.h, lines = [];
    lines.push(rng.pick(h.integrity > 0.5 ? LETTER.honest : LETTER.promotional));
    lines.push(rng.pick(h.skill > 0.5 ? LETTER.allocator : LETTER.empireBuilder));
    lines.push(rng.pick(h.moat > 0.5 ? LETTER.moat : LETTER.commodity));
    if (extra) lines.push(extra);
    return lines;
  }

  // One financial year for one company. Returns events.
  function companyYear(c, e, rng, year, noBankruptcy) {
    if (c.status !== 'listed') return [];
    var h = c.h, events = [], ev = function (type, text) { events.push({ type: type, companyId: c.id, headline: text }); h.history.push({ year: year, type: type, text: text }); };

    // 1. Competitive position: without a moat, high returns get competed away.
    // A wide moat holds returns near their peak; no moat lets them sink to
    // the cost of capital within a few years.
    var fade = (1 - h.moat) * 0.25;
    h.roicTarget += (h.roicSteady - h.roicTarget) * fade;
    if (h.moat < 0.35 && rng.chance(0.04)) {
      h.roicTarget *= 0.6; h.roicSteady = Math.min(h.roicSteady, e.coc); h.moat *= 0.7;
      ev('disruption', c.name + ' hit by a cheaper new competitor; profits under pressure.');
    } else if (h.moat >= 0.35 && rng.chance(0.008)) {
      h.moat = Math.max(0, h.moat - 0.3);
      h.roicSteady = e.coc + (h.roicSteady - e.coc) * 0.4;
      ev('disruption', 'New technology threatens ' + c.name + '\'s once-safe market.');
    }

    // 2. This year's real return on capital, hit by the economy if cyclical.
    var shock = clamp((e.growth - 0.022) / 0.02, -3, 2);
    var roic = h.roicTarget + h.cyc * 0.035 * shock + rng.normal(0, 0.012 + 0.015 * h.cyc);

    var icStart = c.ic;
    var nopat = roic * icStart;
    var ebit = nopat / (1 - TAX);
    var interest = c.netDebt > 0 ? c.netDebt * (e.giltYield + 0.02) : c.netDebt * Math.max(e.giltYield - 0.01, 0); // negative = interest earned on cash
    // Self-serving managers quietly take a cut (pay, perks, related-party deals).
    var leakage = Math.max(nopat, 0) * 0.2 * Math.pow(1 - h.integrity, 2);
    var niTrue = (ebit - interest) * (1 - TAX) - leakage;
    var revenue = icStart * h.turnover * (1 + rng.normal(0, 0.02)) * (1 + h.cyc * 0.3 * Math.min(shock, 0) * 0.1 + 0);
    var depreciation = icStart * SECTOR_BY_ID[c.sector].dep;

    // 3. Reinvestment in the core business, limited by the growth runway.
    var gOrganic = Math.max(h.runway, -0.05) + e.inflation;
    var organic = icStart * gOrganic;
    h.runway = h.runway > 0 ? h.runway * (1 - h.runwayDecay) : h.runway;
    var fcfe = niTrue - organic;

    // 4. Financing: drift towards the debt target.
    var normEbit = h.roicTarget * icStart / (1 - TAX);
    var debtTarget = h.levTarget * Math.max(normEbit, 0);
    var debtChange = (debtTarget - c.netDebt) * 0.3;
    var available = fcfe + debtChange;

    var dividends = Math.max(0, h.payout * Math.max(niTrue, 0));
    if (c.reports.length && dividends < (c.reports[c.reports.length - 1].dividends || 0) * 0.85 && niTrue > 0) {
      // British boards hate cutting dividends.
      dividends = Math.min((c.reports[c.reports.length - 1].dividends || 0), Math.max(niTrue, 0) * 1.1);
    }
    var remaining = available - dividends;
    var buyback = 0, acquisition = 0, rightsIssue = 0;
    var intrinsicPerShare = fairPE(h.roicTarget, Math.max(h.runway, 0) + e.inflation + 0.01, e.coc) * Math.max(niTrue, 0) * 100 / c.shares;

    if (remaining > 0) {
      if (h.skill > 0.5) {
        if (c.price > 0 && c.price < intrinsicPerShare * 0.9) buyback = remaining * h.skill;
        // otherwise the cash pays down debt (kept in remaining)
      } else {
        acquisition = remaining * (1 - h.skill) * 1.2; // overpays, part-funded by debt
        buyback = remaining * h.skill * 0.5;
      }
    } else if (h.skill <= 0.5 && rng.chance(0.25)) {
      acquisition = icStart * rng.uniform(0.05, 0.2); // debt-funded deal
    }
    if (acquisition > 0) {
      var acqRoic = 0.02 + h.skill * 0.08; // empire builders overpay
      h.roicTarget = (h.roicTarget * c.ic + acqRoic * acquisition) / (c.ic + acquisition);
      h.roicSteady = (h.roicSteady * c.ic + acqRoic * acquisition) / (c.ic + acquisition);
    }

    c.ic = Math.max(icStart + organic + acquisition, icStart * 0.5);
    c.netDebt = c.netDebt - (fcfe - dividends - buyback - acquisition);

    // 5. Stress: too much debt in a bad year.
    var interestCover = interest > 0 ? ebit / interest : 99;
    if (c.netDebt > 0 && interestCover < 1.5) {
      if (!noBankruptcy && ebit <= 0 && c.netDebt > c.ic * 0.4 && rng.chance(0.15 + 0.4 * h.levTarget / 6)) {
        c.status = 'bankrupt';
        ev('bankruptcy', c.name + ' collapses into administration. Shareholders are wiped out.');
      } else {
        rightsIssue = Math.max(c.netDebt - debtTarget * 0.6, 0);
        var issuePrice = Math.max(c.price * 0.5, 1);
        var newShares = rightsIssue * 100 / issuePrice;
        c.shares += newShares;
        c.netDebt -= rightsIssue;
        ev('rights_issue', c.name + ' asks shareholders for £' + Math.round(rightsIssue) + 'm in an emergency rights issue at ' + Math.round(issuePrice) + 'p.');
        c.mispricing -= 0.15;
      }
    }
    if (buyback > 0 && c.price > 0) c.shares = Math.max(c.shares - buyback * 100 / c.price, c.shares * 0.85);

    // 6. Accounting. Dishonest managers flatter profits; the truth comes out eventually.
    var overstatement = 0, writedown = 0;
    if (h.integrity < 0.45 && niTrue > 0) {
      overstatement = Math.pow(1 - h.integrity, 2) * 0.25 * niTrue;
      h.accrual += overstatement;
    }
    if (h.accrual > 0 && rng.chance(clamp(h.accrual / (c.ic * 0.25), 0.03, 0.6))) {
      var fine = c.ic * rng.uniform(0.1, 0.25);
      writedown = h.accrual + fine;
      c.netDebt += fine;
      h.accrual = 0;
      h.roicTarget *= 0.75; h.roicSteady *= 0.8; h.moat *= 0.7;
      ev('scandal', 'Accounting scandal at ' + c.name + ': £' + Math.round(writedown) + 'm of past profits were never real. The chief executive resigns.');
      h.integrity = rng.uniform(0.5, 0.8);
      c.mispricing -= 0.2;
    }

    var niReported = niTrue + overstatement - writedown;
    var ocf = niTrue + depreciation;
    var capex = depreciation + Math.max(organic, 0);
    var equityReported = c.ic - c.netDebt + h.accrual;
    var icReported = c.ic + h.accrual;

    if (c.status === 'bankrupt') { c.price = 0; return events; }

    var eps = niReported * 100 / c.shares;
    var dps = dividends * 100 / c.shares;
    c.totalDividends += dividends;
    var report = {
      year: year,
      revenue: round(revenue, 1),
      operatingProfit: round(ebit + overstatement / (1 - TAX), 1),
      operatingMargin: round((ebit + overstatement / (1 - TAX)) / revenue, 4),
      interest: round(interest, 1),
      netIncome: round(niReported, 1),
      operatingCashFlow: round(ocf, 1),
      capex: round(capex, 1),
      freeCashFlow: round(ocf - capex, 1),
      dividends: round(dividends, 1),
      buybacks: round(buyback, 1),
      acquisitions: round(acquisition, 1),
      sharesIssued: round(rightsIssue, 1),
      netDebt: round(c.netDebt, 1),
      equity: round(equityReported, 1),
      sharesOutstanding: round(c.shares, 1),
      eps: round(eps, 2),
      dps: round(dps, 2),
      bookValuePerShare: round(equityReported * 100 / c.shares, 1),
      roe: round(niReported / Math.max(equityReported, 1), 4),
      roic: round((ebit * (1 - TAX) + overstatement) / Math.max(icReported, 1), 4),
      interestCover: round(Math.min(interestCover, 99), 1),
      cashConversion: round(niReported > 0 ? (ocf - depreciation) / niReported : 0, 2),
      writedowns: round(writedown, 1)
    };
    c.reports.push(report);
    if (c.reports.length > 30) c.reports.shift();

    // 7. What the market now thinks.
    var recent = c.reports.slice(-5);
    var reportedRoic = avg(recent.map(function (r) { return r.roic; }));
    // Analysts strip out one-off write-downs when judging earning power.
    var epsList = recent.map(function (r) { return (r.netIncome + r.writedowns) * 100 / r.sharesOutstanding; });
    var growthEst = 0.03;
    if (recent.length >= 3 && recent[0].revenue > 0) growthEst = Math.pow(recent[recent.length - 1].revenue / recent[0].revenue, 1 / (recent.length - 1)) - 1;
    growthEst = clamp(growthEst, -0.05, 0.25);
    var epsGrowth = 0;
    if (epsList.length >= 3 && epsList[0] > 0 && epsList[epsList.length - 1] > 0) epsGrowth = Math.pow(epsList[epsList.length - 1] / epsList[0], 1 / (epsList.length - 1)) - 1;
    // Half "sensible" pricing on reported returns, half naive extrapolation of recent growth.
    // The crowd assumes every company's returns will drift most of the way back to
    // average, so it underprices durable moats and overprices fading ones.
    var sensible = fairPE(e.coc + (reportedRoic - e.coc) * 0.3, Math.min(growthEst, 0.03 + e.inflation), e.coc);
    var naive = clamp(13 + 50 * clamp(epsGrowth, -0.1, 0.25), 7, 30);
    // The crowd also expects high profits to be competed away, so it marks
    // down companies earning well above the cost of capital. For a company
    // with a real moat that fear is wrong, and that is the analyst's edge.
    var fadeFear = reportedRoic > e.coc ? (e.coc + (reportedRoic - e.coc) * 0.7) / reportedRoic : 1;
    c.perceivedPE = (0.6 * sensible + 0.4 * naive) * fadeFear;
    c.normEPS = Math.max(avg(epsList.slice(-3)), report.bookValuePerShare * 0.02, 0.5);
    c.expectedGrowth = clamp(growthEst, -0.05, 0.15);
    c.monthsSinceReport = 0;
    c.lastLetter = writeLetter(c, rng);
    return events;
  }

  var SECTOR_BY_ID = {};
  SECTORS.forEach(function (s) { SECTOR_BY_ID[s.id] = s; });

  function computePrice(c, marketSentiment) {
    if (c.status !== 'listed') return 0;
    var basis = c.normEPS * Math.pow(1 + c.expectedGrowth, c.monthsSinceReport / 12);
    return Math.max(basis * c.perceivedPE * Math.exp(marketSentiment + c.mispricing), 0.5);
  }

  // ---------------------------------------------------------------- market
  function Market(opts) {
    opts = opts || {};
    this.seed = (opts.seed === undefined ? Date.now() : opts.seed) >>> 0;
    this.rng = new Rng(this.seed);
    this.econ = newEconomy();
    this.year = opts.startYear || 2027;
    this.month = 0;
    this._companies = [];
    this.index = { level: 100, totalReturnLevel: 100, history: [] };
    this.monthCount = 0;
    var n = opts.numCompanies || 40, used = {}, i;
    for (i = 0; i < n; i++) this._companies.push(newCompany(this.rng, 'c' + (i + 1), used));
    // Make tickers unique.
    var seen = {};
    this._companies.forEach(function (c) { var t = c.ticker, k = 2; while (seen[t]) t = c.ticker.slice(0, 3) + k++; seen[t] = true; c.ticker = t; });

    // Warm up: run ten years of history before the player arrives,
    // so every company has a track record to study.
    var warm = opts.historyYears === undefined ? 10 : opts.historyYears;
    var startYear = this.year;
    this.year = startYear - warm - 1;
    this._warming = true;
    // One silent year to set prices, then recorded history.
    this._newYear();
    for (var m = 0; m < 12; m++) this._stepMonth(true);
    this._companies.forEach(function (c) { c.reports = []; c.priceHistory = []; c.h.history = []; c.totalDividends = 0; });
    this.index.history = [];
    while (this.year < startYear) {
      for (var mm = 0; mm < 12; mm++) this._stepMonth(false);
    }
    this._warming = false;
    this.index.level = 100; this.index.totalReturnLevel = 100;
    this.index.history = [{ year: this.year, month: this.month, level: 100, totalReturnLevel: 100 }];
    this.startYear = startYear;
    this._initialPrices = {};
    var self = this;
    this._companies.forEach(function (c) { self._initialPrices[c.id] = c.price; });
  }

  // New companies float each January: one replaces each failure, and now and
  // then a brand-new one arrives. Floats tend to be priced optimistically.
  Market.prototype._listings = function () {
    var rng = this.rng, self = this, events = [];
    var dead = this._companies.filter(function (c) { return c.status !== 'listed' && !c.replaced; });
    var n = dead.length + (rng.chance(0.3) ? 1 : 0);
    dead.forEach(function (c) { c.replaced = true; });
    var used = {};
    this._companies.forEach(function (c) { used[c.name.split(' ')[0]] = true; });
    for (var i = 0; i < n; i++) {
      var c = newCompany(rng, 'c' + (this._companies.length + 1), used);
      var t = c.ticker, k = 2;
      while (this._get(t)) t = c.ticker.slice(0, 3) + k++;
      c.ticker = t;
      var calm = { growth: 0.022, inflation: this.econ.inflation, giltYield: this.econ.giltYield, coc: this.econ.coc };
      for (var y = 3; y >= 1; y--) companyYear(c, calm, rng, this.year - y, true);
      c.h.history = [];
      c.mispricing = rng.uniform(0.05, 0.2);
      c.monthsSinceReport = (12 + this.month - c.reportMonth) % 12;
      c.price = computePrice(c, this.econ.sentiment);
      c.priceHistory.push({ year: this.year, month: this.month, price: round(c.price, 2) });
      c.listedYear = this.year;
      this._companies.push(c);
      events.push({ type: 'ipo', companyId: c.id, headline: c.name + ' floats on the stock market at ' + Math.round(c.price) + 'p a share.' });
    }
    return events;
  };

  Market.prototype._newYear = function () {
    economyNewYear(this.econ, this.rng, this.year);
  };

  Market.prototype._stepMonth = function (silent) {
    var rng = this.rng, e = this.econ, self = this;
    var events = [], dividends = [];
    if (this.month === 0 && !silent && e.recession) {
      events.push({ type: 'recession', headline: 'Recession: the British economy is shrinking. Shares in cyclical companies are falling hard.' });
    }
    // Market mood: mean-reverting, pushed down in recessions.
    e.sentiment += -e.sentiment / 24 + e.sentimentDrift * (this.month < 8 ? 1 : -0.6) + rng.normal(0, 0.03);
    var prevCaps = 0, weightedReturn = 0, priceOnlyReturn = 0;
    this._companies.forEach(function (c) {
      if (c.status !== 'listed') return;
      var before = c.price, cap = before * c.shares, divPaid = 0;
      if (self.month === c.reportMonth) {
        var lastShares = c.shares;
        companyYear(c, e, rng, self.year - (c.reportMonth < 3 ? 1 : 0), self._warming).forEach(function (x) { events.push(x); });
        if (c.status !== 'listed') {
          if (before > 0) { prevCaps += cap; weightedReturn += -cap; priceOnlyReturn += -cap; }
          c.priceHistory.push({ year: self.year, month: self.month, price: 0 });
          return;
        }
        var r = c.reports[c.reports.length - 1];
        divPaid = r.dps * 2 / 3; // final dividend
        c._interim = r.dps / 3;
        if (!silent) events.push({ type: 'results', companyId: c.id, headline: c.name + ' reports ' + r.year + ' results: EPS ' + r.eps.toFixed(1) + 'p, dividend ' + r.dps.toFixed(1) + 'p.' });
        cap = before * lastShares;
      } else if ((self.month + 12 - c.reportMonth) % 12 === 6 && c._interim) {
        divPaid = c._interim;
      }
      c.monthsSinceReport++;
      c.mispricing += -c.mispricing / 36 + rng.normal(0, 0.035 + 0.015 * c.h.cyc);
      c.price = computePrice(c, e.sentiment);
      if (divPaid > 0) { dividends.push({ companyId: c.id, perShare: round(divPaid, 2) }); }
      if (before > 0) {
        prevCaps += cap;
        priceOnlyReturn += cap * (c.price / before - 1);
        weightedReturn += cap * ((c.price + divPaid) / before - 1);
      }
      c.priceHistory.push({ year: self.year, month: self.month, price: round(c.price, 2) });
      if (c.priceHistory.length > 600) c.priceHistory.shift();
    });
    if (prevCaps > 0) {
      this.index.level *= 1 + priceOnlyReturn / prevCaps;
      this.index.totalReturnLevel *= 1 + weightedReturn / prevCaps;
    }
    this.month++;
    if (this.month === 12) {
      this.month = 0; this.year++; this._newYear();
      if (!silent && !this._warming) this._listings().forEach(function (x) { events.push(x); });
    }
    this.monthCount++;
    this.index.history.push({ year: this.year, month: this.month, level: round(this.index.level, 3), totalReturnLevel: round(this.index.totalReturnLevel, 3) });
    if (this.index.history.length > 1200) this.index.history.shift();
    return { events: silent ? [] : events, dividends: dividends };
  };

  /** Advance one month. Returns { date, events, dividends }. */
  Market.prototype.step = function () {
    var out = this._stepMonth(false);
    out.date = this.date();
    return out;
  };

  /** Advance twelve months. Returns { date, events, dividends } for the whole year. */
  Market.prototype.stepYear = function () {
    var events = [], dividends = [];
    for (var i = 0; i < 12; i++) {
      var o = this._stepMonth(false);
      events = events.concat(o.events);
      dividends = dividends.concat(o.dividends.map(function (d) { d.month = i; return d; }));
    }
    return { date: this.date(), events: events, dividends: dividends };
  };

  Market.prototype.date = function () {
    return { year: this.year, month: this.month, label: MONTHS[this.month] + ' ' + this.year };
  };

  /** What the player can see about a company (no hidden traits). */
  Market.prototype.view = function (idOrCompany) {
    var c = typeof idOrCompany === 'string' ? this._get(idOrCompany) : idOrCompany;
    if (!c) return null;
    var last = c.reports[c.reports.length - 1] || {};
    return {
      id: c.id, name: c.name, ticker: c.ticker, sector: c.sector, sectorName: c.sectorName,
      description: c.description, status: c.status,
      price: round(c.price, 2),
      marketCap: round(c.price * c.shares / 100, 1),
      pe: last.eps > 0 ? round(c.price / last.eps, 1) : null,
      dividendYield: c.price > 0 ? round((last.dps || 0) / c.price, 4) : 0,
      priceToBook: last.bookValuePerShare > 0 ? round(c.price / last.bookValuePerShare, 2) : null,
      earningsYield: c.price > 0 && last.eps ? round(last.eps / c.price, 4) : 0,
      reportMonth: MONTHS[c.reportMonth],
      reports: c.reports.slice(),
      priceHistory: c.priceHistory.slice(),
      managementLetter: c.lastLetter.slice()
    };
  };

  Market.prototype.list = function () {
    var self = this;
    return this._companies.map(function (c) { return self.view(c); });
  };

  Market.prototype._get = function (id) {
    for (var i = 0; i < this._companies.length; i++) if (this._companies[i].id === id || this._companies[i].ticker === id) return this._companies[i];
    return null;
  };

  /** Economy as the player sees it this year. */
  Market.prototype.economy = function () {
    var e = this.econ;
    return { year: e.year, recession: e.recession, gdpGrowth: round(e.growth, 4), inflation: round(e.inflation, 4), giltYield: round(e.giltYield, 4), costOfCapital: e.coc };
  };

  /**
   * End-of-game debrief: reveals the hidden traits and splits the return
   * since `fromYear` (default: sandbox start) into earnings growth,
   * dividends and change in valuation.
   */
  Market.prototype.explain = function (id, fromYear) {
    var c = this._get(id);
    if (!c) return null;
    var h = c.h;
    fromYear = fromYear || this.startYear;
    var startPrice = null;
    for (var i = 0; i < c.priceHistory.length; i++) if (c.priceHistory[i].year >= fromYear) { startPrice = c.priceHistory[i].price; break; }
    var startRep = null, endRep = c.reports[c.reports.length - 1];
    for (var j = 0; j < c.reports.length; j++) if (c.reports[j].year >= fromYear - 1) { startRep = c.reports[j]; break; }
    var divs = 0;
    c.reports.forEach(function (r) { if (r.year >= fromYear) divs += r.dps; });
    var out = {
      name: c.name,
      hidden: {
        moat: round(h.moat, 2), moatLabel: h.moat > 0.65 ? 'wide' : h.moat > 0.35 ? 'narrow' : 'none',
        managementSkill: round(h.skill, 2), managementIntegrity: round(h.integrity, 2),
        cyclicality: round(h.cyc, 2), underlyingRoic: round(h.roicTarget, 3), growthRunway: round(h.runway, 3)
      },
      events: h.history.slice(),
      lessons: []
    };
    if (startPrice && endRep && startRep && startRep.eps > 0) {
      var endPrice = c.price;
      var years = Math.max((this.year - fromYear) + this.month / 12, 0.5);
      var epsGrowth = endRep.eps > 0 ? Math.pow(endRep.eps / startRep.eps, 1 / years) - 1 : -1;
      var peStart = startPrice / startRep.eps, peEnd = endRep.eps > 0 ? endPrice / endRep.eps : null;
      out.returnBreakdown = {
        years: round(years, 1),
        priceCagr: endPrice > 0 ? round(Math.pow(endPrice / startPrice, 1 / years) - 1, 4) : -1,
        epsCagr: round(epsGrowth, 4),
        dividendYieldAvg: round(divs / startPrice / years, 4),
        peStart: round(peStart, 1), peEnd: peEnd === null ? null : round(peEnd, 1)
      };
    }
    if (h.moat > 0.65) out.lessons.push('A wide moat kept returns on capital high for years. That is what lets profits compound.');
    if (h.moat < 0.35) out.lessons.push('With no moat, competitors copied anything profitable and returns sank towards average.');
    if (h.skill > 0.6) out.lessons.push('Management spent spare cash wisely: buying back shares only when they were cheap.');
    if (h.skill < 0.4) out.lessons.push('Management chased size with expensive acquisitions that earned poor returns.');
    if (h.history.some(function (x) { return x.type === 'scandal'; })) out.lessons.push('Profits ran ahead of cash for years before the scandal. Low cash conversion was the warning sign.');
    if (h.history.some(function (x) { return x.type === 'rights_issue' || x.type === 'bankruptcy'; })) out.lessons.push('Heavy debt turned a bad year into a disaster. Strong balance sheets survive recessions.');
    if (h.cyc > 0.7) out.lessons.push('Profits swung with the economy. Buying cyclicals on peak earnings looks cheap but often is not.');
    return out;
  };

  Market.prototype.serialize = function () {
    return JSON.stringify({
      v: 1, seed: this.seed, rngState: this.rng.state, econ: this.econ, year: this.year, month: this.month,
      startYear: this.startYear, monthCount: this.monthCount, index: this.index, companies: this._companies,
      initialPrices: this._initialPrices
    });
  };

  function loadMarket(json) {
    var d = typeof json === 'string' ? JSON.parse(json) : json;
    var m = Object.create(Market.prototype);
    m.seed = d.seed; m.rng = new Rng(d.seed); m.rng.state = d.rngState; m.econ = d.econ;
    m.year = d.year; m.month = d.month; m.startYear = d.startYear; m.monthCount = d.monthCount;
    m.index = d.index; m._companies = d.companies; m._initialPrices = d.initialPrices;
    return m;
  }

  // ---------------------------------------------------------------- analysis
  /**
   * Buffett-style checklist built ONLY from what the player can see
   * (a view from market.view()). Used for teaching hints, not as an oracle.
   */
  function analyse(v, econ) {
    var reps = v.reports || [];
    var giltYield = econ && econ.giltYield !== undefined ? econ.giltYield : 0.015;
    var r = econ && econ.costOfCapital ? econ.costOfCapital : COST_OF_CAPITAL;
    var checks = [];
    function add(id, label, pass, value, explain) { checks.push({ id: id, label: label, pass: pass, value: value, explain: explain }); }
    if (reps.length < 3 || v.status !== 'listed') {
      return { checks: [], qualityScore: 0, valueScore: 0, intrinsicValue: null, marginOfSafety: null, note: 'Not enough history to judge.' };
    }
    var roics = reps.map(function (r) { return r.roic; });
    var avgRoic = avg(roics), minRoic = Math.min.apply(null, roics);
    var half = Math.floor(roics.length / 2);
    var first3 = avg(roics.slice(0, half)), last3 = avg(roics.slice(-half));
    var margins = reps.map(function (r) { return r.operatingMargin; });
    var conv = avg(reps.map(function (r) { return r.cashConversion; }).filter(function (x) { return x !== 0; }));
    var last = reps[reps.length - 1], first = reps[0];
    var yrs = reps.length - 1;
    var ebitNorm = avg(reps.slice(-3).map(function (r) { return r.operatingProfit; }));
    var debtToEbit = last.netDebt / Math.max(ebitNorm, 1);
    var epsDown = 0;
    for (var i = 1; i < reps.length; i++) if (reps[i].eps < reps[i - 1].eps) epsDown++;
    var epsCagr = first.eps > 0 && last.eps > 0 ? Math.pow(last.eps / first.eps, 1 / yrs) - 1 : null;
    var shareChange = last.sharesOutstanding / first.sharesOutstanding - 1;
    var acq = reps.reduce(function (s, r) { return s + r.acquisitions; }, 0);
    var earned = reps.reduce(function (s, r) { return s + Math.max(r.netIncome, 0); }, 0);
    var marginVar = avg(margins) !== 0 ? stdev(margins) / Math.abs(avg(margins)) : 9;

    add('roic', 'High returns on capital', avgRoic >= 0.15, round(avgRoic, 3), 'Average return on capital of ' + (avgRoic * 100).toFixed(1) + '%. Above 15% year after year usually means a moat.');
    add('roic_floor', 'Returns stayed decent even in bad years', minRoic >= 0.09, round(minRoic, 3), 'Worst year: ' + (minRoic * 100).toFixed(1) + '%.');
    add('roic_trend', 'Returns are not fading', last3 >= first3 * 0.8, round(last3 - first3, 3), 'Returns in the second half of the record ' + (last3 * 100).toFixed(1) + '% vs ' + (first3 * 100).toFixed(1) + '% in the first half.');
    add('margins', 'Steady profit margins', marginVar < 0.25, round(marginVar, 2), 'Wildly swinging margins suggest a cyclical or commodity business.');
    add('cash', 'Profits turn into cash', conv >= 0.9, round(conv, 2), 'Cash conversion of ' + conv.toFixed(2) + '. Well below 1 for years means reported profits may not be real.');
    add('debt', 'Modest debt', debtToEbit <= 2.5, round(debtToEbit, 1), 'Net debt is ' + debtToEbit.toFixed(1) + 'x operating profit.');
    add('cover', 'Interest easily covered', last.interestCover >= 5, last.interestCover, 'Operating profit covers interest ' + last.interestCover + ' times.');
    add('eps_growth', 'Earnings per share have grown', epsCagr !== null && epsCagr > 0.03, epsCagr === null ? null : round(epsCagr, 3), epsCagr === null ? 'Losses in the record.' : 'EPS grew ' + (epsCagr * 100).toFixed(1) + '% a year.');
    add('consistency', 'Earnings rarely fell', epsDown <= Math.floor(yrs / 3), epsDown, 'EPS fell in ' + epsDown + ' of ' + yrs + ' years.');
    add('dilution', 'No big share issues', shareChange <= 0.05, round(shareChange, 3), shareChange < 0 ? 'Share count fell ' + (-shareChange * 100).toFixed(0) + '%: buybacks.' : 'Share count rose ' + (shareChange * 100).toFixed(0) + '%.');
    add('acquisitive', 'Not an empire builder', acq <= earned * 0.3, round(acq / Math.max(earned, 1), 2), 'Spent ' + (acq / Math.max(earned, 1) * 100).toFixed(0) + '% of profits on acquisitions.');

    // Weights favour the signs of a durable moat, honest books and sensible
    // capital allocation over recent growth, which the crowd already prices in.
    var W = { roic: 2, roic_floor: 2, margins: 1, cash: 2, debt: 1.5, acquisitive: 1.5, dilution: 1, cover: 0.5, roic_trend: 0.5, eps_growth: 0.5, consistency: 0.5 };
    var wTot = 0, wPass = 0;
    checks.forEach(function (c) { if (W[c.id]) { wTot += W[c.id]; if (c.pass) wPass += W[c.id]; c.weight = W[c.id]; } });
    var qualityScore = Math.round(100 * wPass / wTot);

    // Conservative intrinsic value: normalised EPS, believable growth, and a
    // haircut on returns if they have been fading.
    var normEps = avg(reps.slice(-3).map(function (r) { return r.eps; }));
    var conservRoic = Math.min(avgRoic, last3);
    var revCagr = first.revenue > 0 ? Math.pow(last.revenue / first.revenue, 1 / yrs) - 1 : 0;
    var g = clamp(Math.min(revCagr, r - 0.035) * (last3 >= first3 * 0.8 ? 1 : 0.5), -0.03, r - 0.035);
    var cashHaircut = conv < 0.8 ? 0.6 : 1;
    var intrinsic = normEps > 0 ? normEps * fairPE(conservRoic, g, r) * cashHaircut : null;
    var mos = intrinsic ? 1 - v.price / intrinsic : null;
    var ey = v.price > 0 ? normEps / v.price : 0;
    add('value', 'Price below a conservative value estimate', mos !== null && mos >= 0.25, mos === null ? null : round(mos, 2),
      intrinsic ? 'Estimated value ' + Math.round(intrinsic) + 'p vs price ' + Math.round(v.price) + 'p: ' + (mos >= 0 ? 'a margin of safety of ' + Math.round(mos * 100) + '%.' : 'priced ' + Math.round(-mos * 100) + '% above value.') : 'No estimate: the business has not been reliably profitable.');
    add('vs_gilts', 'Earnings yield beats gilts', ey > giltYield + 0.02, round(ey, 3), 'Earnings yield ' + (ey * 100).toFixed(1) + '% vs gilt yield ' + (giltYield * 100).toFixed(1) + '%.');
    var valueScore = mos === null ? 0 : Math.round(clamp(50 + mos * 100, 0, 100));
    // Buffett: a wonderful company at a fair price beats a fair company at a wonderful price.
    var buffettScore = Math.round(0.6 * qualityScore + 0.4 * valueScore);

    return { checks: checks, qualityScore: qualityScore, valueScore: valueScore, buffettScore: buffettScore, intrinsicValue: intrinsic === null ? null : round(intrinsic, 1), marginOfSafety: mos === null ? null : round(mos, 3) };
  }

  return {
    createMarket: function (opts) { return new Market(opts); },
    loadMarket: loadMarket,
    analyse: analyse,
    fairPE: fairPE,
    SECTORS: SECTORS.map(function (s) { return { id: s.id, name: s.name }; }),
    _internal: { Rng: Rng }
  };
});
