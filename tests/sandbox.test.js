// Checks the sandbox market of fictional companies.
// Run: node tests/sandbox.test.js
const S = require('../js/sandbox/market.js');
const assert = require('assert');

const avg = a => a.reduce((s, x) => s + x, 0) / a.length;
let failures = 0;
function test(name, fn) {
  try { fn(); console.log('ok   ' + name); }
  catch (e) { failures++; console.log('FAIL ' + name + '\n     ' + e.message); }
}

test('same seed gives the same market', () => {
  const a = S.createMarket({ seed: 42 }), b = S.createMarket({ seed: 42 });
  for (let i = 0; i < 36; i++) { a.step(); b.step(); }
  assert.strictEqual(a.serialize(), b.serialize());
});

test('save and load continue identically', () => {
  const a = S.createMarket({ seed: 5 });
  for (let i = 0; i < 20; i++) a.step();
  const b = S.loadMarket(a.serialize());
  for (let i = 0; i < 40; i++) { a.step(); b.step(); }
  assert.strictEqual(a.serialize(), b.serialize());
});

test('every company starts listed with ten years of reports and prices', () => {
  const m = S.createMarket({ seed: 1, numCompanies: 40 });
  const list = m.list();
  assert.strictEqual(list.length, 40);
  for (const v of list) {
    assert.strictEqual(v.status, 'listed', v.name);
    assert.ok(v.price > 0 && isFinite(v.price), v.name + ' price');
    assert.ok(v.reports.length >= 9, v.name + ' reports');
    assert.ok(v.priceHistory.length >= 100, v.name + ' price history');
    assert.ok(v.managementLetter.length >= 3);
    assert.strictEqual(v.h, undefined, 'hidden traits must not leak into the view');
  }
  assert.strictEqual(new Set(list.map(v => v.ticker)).size, 40, 'tickers unique');
});

test('prices, reports and the index stay finite over 50 years', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const m = S.createMarket({ seed });
    for (let y = 0; y < 50; y++) m.stepYear();
    assert.ok(isFinite(m.index.totalReturnLevel) && m.index.totalReturnLevel > 0);
    for (const v of m.list()) {
      assert.ok(isFinite(v.price) && v.price >= 0, v.name);
      for (const r of v.reports) for (const k in r) assert.ok(isFinite(r[k]), v.name + ' ' + k);
    }
  }
});

test('analysis uses only visible data and returns a scorecard', () => {
  const m = S.createMarket({ seed: 3 });
  const a = S.analyse(m.view(m.list()[0].id), m.economy());
  assert.ok(a.checks.length >= 12);
  for (const k of ['qualityScore', 'valueScore', 'buffettScore']) assert.ok(a[k] >= 0 && a[k] <= 100, k);
});

// The core promise: real analysis is rewarded, but not guaranteed.
test('high Buffett scores beat low ones and the index over 20 years', () => {
  const YEARS = 20, top = [], bottom = [], index = [];
  for (let seed = 1; seed <= 30; seed++) {
    const m = S.createMarket({ seed });
    const scored = m.list().map(v => ({ id: v.id, p0: v.price, score: S.analyse(v, m.economy()).buffettScore, units: 1 }));
    const byId = Object.fromEntries(scored.map(x => [x.id, x]));
    const i0 = m.index.totalReturnLevel;
    for (let i = 0; i < YEARS * 12; i++) {
      for (const d of m.step().dividends) {
        const x = byId[d.companyId], c = m.view(d.companyId);
        if (x && c.price > 0) x.units *= 1 + d.perShare / c.price;   // reinvest dividends
      }
    }
    const wealth = x => x.units * m.view(x.id).price / x.p0;
    const cagr = xs => Math.pow(avg(xs.map(wealth)), 1 / YEARS) - 1;
    scored.sort((a, b) => b.score - a.score);
    top.push(cagr(scored.slice(0, 8)));
    bottom.push(cagr(scored.slice(-8)));
    index.push(Math.pow(m.index.totalReturnLevel / i0, 1 / YEARS) - 1);
  }
  const t = avg(top), b = avg(bottom), ix = avg(index);
  console.log(`     real returns a year: top 8 ${(t * 100).toFixed(1)}%, index ${(ix * 100).toFixed(1)}%, bottom 8 ${(b * 100).toFixed(1)}%`);
  assert.ok(ix > 0.03 && ix < 0.09, 'index return should look like real-world shares');
  assert.ok(t - b > 0.02, 'top should beat bottom by 2%+ a year');
  assert.ok(t > ix + 0.01, 'top should beat the index');
  const beat = top.filter((x, i) => x > index[i]).length;
  assert.ok(beat < 30, 'it should not be a sure thing');
});

test('debrief reveals traits and lessons', () => {
  const m = S.createMarket({ seed: 9 });
  for (let y = 0; y < 15; y++) m.stepYear();
  const e = m.explain(m.list()[2].id);
  assert.ok(['wide', 'narrow', 'none'].includes(e.hidden.moatLabel));
  assert.ok(Array.isArray(e.lessons));
});

if (failures) { console.log(failures + ' failed'); process.exit(1); }
console.log('all sandbox tests passed');
