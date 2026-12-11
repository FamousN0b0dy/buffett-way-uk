// Plays the whole game with simple strategies and checks the engine behaves.
// Run: node tests/sim.test.js
const E = require('../js/engine.js');
const assert = require('assert');

function play(strategy, seed) {
  const s = E.newGame({ seed });
  strategy.setup && strategy.setup(s);
  let guard = 0;
  while (!s.over && guard++ < 500) {
    while (s.queue.length && !s.over) {
      const ev = E.currentEvent(s);
      const pick = strategy.choose(s, s.queue[0], ev);
      E.choose(s, pick);
    }
    if (s.over) break;
    E.playYear(s);
  }
  return s;
}

// Everything identical except how the player reacts to crashes.
const base = (q, ev) => q.id === 'path' ? 0 : q.id === 'retireAge' ? 1 : q.id === 'glide' ? 0 : q.id === 'pledge' ? 2 : q.id === 'history' ? ev.choices.length - 1 : 0;
const choosers = {
  patient: (s, q, ev) => q.id === 'crash' ? 1 : base(q, ev),
  panicky: (s, q, ev) => q.id === 'crash' ? 0 : q.id === 'rebound' ? (s.age % 3 === 0 ? 0 : 1) : base(q, ev)
};

const strategies = {
  patientIndexer: { setup: (s) => { s.plan.saveRate = 0.15; }, choose: choosers.patient },
  feePayer: { setup: (s) => { s.plan.saveRate = 0.15; s.plan.mix = { tracker: 0, active: 100, bonds: 0, cash: 0 }; s.plan.pensionMix = { ...s.plan.mix }; }, choose: choosers.patient },
  panicSeller: { setup: (s) => { s.plan.saveRate = 0.15; }, choose: choosers.panicky },
  cashHoarder: { setup: (s) => { s.plan.saveRate = 0.15; s.plan.mix = { tracker: 0, active: 0, bonds: 0, cash: 100 }; s.plan.pensionMix = { ...s.plan.mix }; }, choose: choosers.patient }
};

const results = {};
for (const [name, st] of Object.entries(strategies)) {
  const nws = [], at67 = [];
  for (let seed = 1; seed <= 40; seed++) {
    const s = play(st, seed);
    assert.ok(s.over, name + ' game should finish');
    assert.ok(Number.isFinite(E.netWorth(s)), 'net worth finite');
    const y = s.yearly.find((r) => r.age === 66);
    nws.push(E.netWorth(s)); at67.push(y ? y.nw : 0);
  }
  const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
  results[name] = { median67: Math.round(med(at67)), medianEnd: Math.round(med(nws)) };
}
console.table(results);
assert.ok(results.patientIndexer.median67 > results.feePayer.median67, 'index beats fees');
assert.ok(results.patientIndexer.median67 > results.panicSeller.median67, 'patience beats panic');
assert.ok(results.patientIndexer.median67 > results.cashHoarder.median67 * 2, 'shares beat cash');
// Tax sanity
assert.strictEqual(Math.round(E.api.payslip({ working: true, salary: 30000, monthsOut: 0, plan: { pensionExtra: 0 }, studentLoan: false }).tax), Math.round((30000 * 0.95 - 12570) * 0.2));
console.log('All simulation checks passed.');
