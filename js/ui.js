/*
 * The Long Game: screens and interaction.
 */
(function () {
  'use strict';
  const E = window.BW_ENGINE, C = window.BW_CONTENT, CH = window.BW_CHART, G = window.MrMoat;
  const SAVE_KEY = 'longgame.save.v2';
  const money = E.money, pct = E.pct;
  const app = document.getElementById('app');

  let s = null;
  let tab = 'ledger';
  const market = { q: '', sector: '', region: '', sort: 'r5', dir: -1, limit: 60 };
  let pendingOutcome = null;

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function signed(x, dp) { return x == null ? '–' : (x >= 0 ? '+' : '−') + (Math.abs(x) * 100).toFixed(dp == null ? 1 : dp) + '%'; }
  function cls(x) { return x == null ? '' : x >= 0 ? 'gain' : 'loss'; }
  function quote() { return C.QUOTES[Math.floor(Math.random() * C.QUOTES.length)]; }
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

  // ---------------------------------------------------------------------------
  // Save and load
  // ---------------------------------------------------------------------------
  function save() { try { localStorage.setItem(SAVE_KEY, E.serialise(s)); } catch (e) { /* storage full or blocked */ } }
  function load() { try { const j = localStorage.getItem(SAVE_KEY); return j ? E.restore(j) : null; } catch (e) { return null; } }

  // ---------------------------------------------------------------------------
  // Cover page
  // ---------------------------------------------------------------------------
  function cover() {
    document.body.dataset.decade = '1940';
    const saved = load();
    const sandboxReady = E.hasSandbox();
    app.innerHTML = `
      <div class="cover">
        <header class="mast">
          <div class="dateline">Omaha and London · Est. 1930 · Price: your patience</div>
          <h1>The Long Game</h1>
          <div class="dateline">An investing life in eleven chapters, played on the real calendar</div>
        </header>
        <div class="cols">
          <div>
            <p class="lede">You were born in 1930, the same year as Warren Buffett. Live through the same 78 years of real stock market history he did, from 1948 to this month, and try to reach high net worth the patient way: spending less than you earn, using your ISA and pension, owning wonderful businesses and low-cost index funds, and keeping your nerve.</p>
            <p>Every price is real: the whole US market since 1948 and ${E.hasStocks() ? E.STOCK_COUNT || 'over 200' : 'hundreds of'} real US and UK companies under made-up names. Every rule is today’s UK rules. Every decision is yours.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin:18px 0">
              ${saved && !saved.over ? `<button class="btn primary" id="continue">Continue: ${saved.year}, age ${saved.age}</button>` : ''}
              <button class="btn ${saved && !saved.over ? '' : 'primary'}" id="newgame">Start a new life in 1948</button>
              <button class="btn" id="sandbox" ${sandboxReady ? '' : 'disabled'}>Sandbox: design your investor, 2027 to 2066</button>
            </div>
            ${E.hasStocks() ? '' : '<p class="note">The share price file (data/stocks.js) is not loaded, so the stock market is closed in this copy. Index funds still work. Run <span class="mono">node tools/fetch-stocks.mjs</span> to build it.</p>'}
            <h2 style="margin-top:20px">The chapters</h2>
            <ul class="chapters-list">
              ${C.CHAPTERS.map((ch) => `<li><span class="mono">${ch.from}–${ch.to}</span><span><b>${esc(ch.name)}.</b> ${esc(ch.lesson)}</span></li>`).join('')}
            </ul>
          </div>
          <div class="guide-panel">
            <div class="bubble">Hello! I’m Mr Moat. I’ll walk with you through Buffett’s life and teach you the fundamentals as we go. First lesson: the stock market is a device for transferring money from the impatient to the patient.<br><small class="muted">(That last bit is Buffett’s.)</small></div>
            <div style="height:16px"></div>
            ${G.svg('pleased', { className: 'waving' })}
            <b style="font:700 22px var(--display)">Mr Moat</b>
            <span class="label">your guide for life</span>
          </div>
        </div>
        <p class="disclaimer">An educational game, not financial advice. Returns shown are past returns, which do not predict the future; the value of investments can fall as well as rise. Tax rules are simplified from the UK’s 2026/27 rules and can change. Company names are invented; prices are real historical prices. Mr Moat is an original character, and the game is not affiliated with or endorsed by Warren Buffett or Berkshire Hathaway.</p>
      </div>`;
    const c = document.getElementById('continue');
    if (c) c.onclick = () => { s = saved; render(); };
    document.getElementById('newgame').onclick = () => {
      if (saved && !saved.over && !confirmInline('newgame')) return;
      s = E.newGame({}); s.achievements = []; s.achMemo = {}; tab = 'ledger'; save(); render();
    };
    const sb = document.getElementById('sandbox');
    if (sb && sandboxReady) sb.onclick = () => avatarDesigner(saved);
  }

  // Sandbox: design your own investor.
  function avatarDesigner(saved) {
    const av = { skin: 1, hair: 0, style: 'short', suit: 0, glasses: false, tie: true };
    const swatches = (name, list) => list.map((c, i) => `<button class="swatch" data-k="${name}" data-v="${i}" style="background:${c}" aria-label="${name} ${i + 1}"></button>`).join('');
    const back = modal(`
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="avTitle">
        <div class="guide-col" id="avPreview">${G.avatar(av)}</div>
        <div>
          <div class="kicker">Sandbox mode</div>
          <h2 id="avTitle">Design your investor</h2>
          <p>You start in 2027, aged 25, with a £32,000 job and £5,000 saved. The 40 companies on this stock market are invented, and their share prices follow their real business results. Read the annual reports and see if you can beat the index.</p>
          <div class="form-grid" style="grid-template-columns:1fr 1fr">
            <div class="field"><label for="avName">Name</label><input type="text" id="avName" maxlength="24" placeholder="Your name"></div>
            <div class="field"><label for="avStyle">Hair</label><select id="avStyle">${['short', 'long', 'curly', 'bun', 'bald'].map((x) => `<option>${x}</option>`).join('')}</select></div>
            <div class="field"><span class="label">Skin</span><div class="swatches">${swatches('skin', G.SKIN)}</div></div>
            <div class="field"><span class="label">Hair colour</span><div class="swatches">${swatches('hair', G.HAIR)}</div></div>
            <div class="field"><span class="label">Suit</span><div class="swatches">${swatches('suit', G.SUIT)}</div></div>
            <div class="field"><label><input type="checkbox" id="avGlasses"> Glasses</label><label><input type="checkbox" id="avTie" checked> Tie</label></div>
          </div>
          <div class="choices" style="flex-direction:row;flex-wrap:wrap"><button class="btn primary" id="avGo">Start in 2027</button><button class="btn" id="close">Back</button></div>
        </div>
      </div>`);
    const redraw = () => { back.querySelector('#avPreview').innerHTML = G.avatar(av); };
    back.querySelectorAll('.swatch').forEach((b) => (b.onclick = () => { av[b.dataset.k] = Number(b.dataset.v); redraw(); }));
    back.querySelector('#avStyle').onchange = (e) => { av.style = e.target.value; redraw(); };
    back.querySelector('#avGlasses').onchange = (e) => { av.glasses = e.target.checked; redraw(); };
    back.querySelector('#avTie').onchange = (e) => { av.tie = e.target.checked; redraw(); };
    back.querySelector('#close').onclick = () => closeModal(back);
    back.querySelector('#avGo').onclick = () => {
      if (saved && !saved.over && !confirmInline('avGo')) return;
      const name = back.querySelector('#avName').value.trim() || 'You';
      closeModal(back);
      s = E.newGame({ mode: 'sandbox', avatar: av, name }); s.achievements = []; s.achMemo = {}; tab = 'ledger'; save(); render();
    };
  }

  // Two-click confirmation without a browser dialog.
  const confirmState = {};
  function confirmInline(id) {
    if (confirmState[id]) { delete confirmState[id]; return true; }
    confirmState[id] = true;
    const b = document.getElementById(id);
    if (b) b.textContent = 'Click again to replace your saved game';
    return false;
  }

  // ---------------------------------------------------------------------------
  // Game shell
  // ---------------------------------------------------------------------------
  function render() {
    if (!s) return cover();
    document.body.dataset.decade = String(Math.floor(s.year / 10) * 10);
    const ch = E.chapterFor(s.year);
    const nw = E.netWorth(s);
    const prevYear = s.yearly[s.yearly.length - 2];
    const lastNw = s.yearly.length ? s.yearly[s.yearly.length - 1].nw : nw;
    const change = s.yearly.length > 1 ? lastNw - prevYear.nw : 0;
    const vi = E.versusIndex(s);
    const tabs = [['ledger', 'Ledger'], ['plan', 'Plan'], ['market', 'Market'], ['learn', 'Ask Mr Moat'], ['honours', 'Honours'], ['journal', 'Journal']];
    app.innerHTML = `
      <div class="page">
        <header class="masthead">
          <div class="title">${s.avatar ? `<span style="width:40px;display:inline-block;align-self:center">${G.avatar(s.avatar)}</span>` : ''}<b>The Long Game</b><span class="dateline">January ${s.year} · ${s.mode === 'sandbox' ? esc(s.name) + ', age ' + s.age + ' · Sandbox, year ' + (s.year - E.START_YEAR + 1) + ' of 40' : 'Age ' + s.age + ' · Chapter ' + ROMAN[ch.id] + ': ' + esc(ch.name)}</span></div>
          <nav class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${tab === k}">${l}</button>`).join('')}</nav>
        </header>
        <section class="headline">
          <div>
            <div class="label">Net worth, today’s money</div>
            <div class="big-number">${money(nw)}</div>
            <div class="mono ${cls(change)}" style="font-size:13px">${s.yearly.length > 1 ? (change >= 0 ? '▲ ' : '▼ ') + money(Math.abs(change)) + ' last year' : 'Your first year'}</div>
          </div>
          ${milestoneTrack(nw)}
          <div class="vs-badge" title="Same money paid in, all in a low-cost index tracker">
            <span class="label">You vs an index fund</span>
            <b class="${cls(vi.diff)}">${vi.contributed > 0 ? (vi.diff >= 0 ? 'Ahead by ' : 'Behind by ') + money(Math.abs(vi.diff)) : 'Not invested yet'}</b>
            <span class="mono" style="font-size:12px">${vi.contributed > 0 ? `Yours ${money(vi.mine)} · Index ${money(vi.twin)}` : 'Play a year to start'}</span>
          </div>
        </section>
        <main id="tab"></main>
      </div>
      <div class="actionbar"><div class="inner">
        <span class="muted" style="font-size:14px">${s.over ? 'Your life story is complete.' : esc(nextHint())}</span>
        <span style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn small" id="menu">Main menu</button>
          ${s.over ? '<button class="btn primary" id="end">See your life in money</button>' : `
          <button class="btn" id="ff" ${s.queue.length ? 'disabled' : ''}>Play until something happens</button>
          <button class="btn primary" id="play" ${s.queue.length ? 'disabled' : ''}>Play ${s.year}</button>`}
        </span>
      </div></div>`;
    app.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { tab = b.dataset.tab; render(); }));
    document.getElementById('menu').onclick = () => { save(); s = null; cover(); };
    const play = document.getElementById('play'); if (play) play.onclick = () => playYears(1);
    const ff = document.getElementById('ff'); if (ff) ff.onclick = () => playYears(15);
    const end = document.getElementById('end'); if (end) end.onclick = showEnd;
    renderTab();
    if (s.queue.length && !s.over) showEvent();
    else if (s.over && !document.querySelector('.modal-back') && !s.endSeen) { s.endSeen = true; save(); showEnd(); }
  }

  function nextHint() {
    if (s.queue.length) return 'Mr Moat has something for you.';
    const slip = E.payslip(s);
    return s.retired ? `Retired. Spending ${money(s.retireSpend)} a year.` : `Next year you save ${Math.round(s.plan.saveRate * 100)}% of ${money(slip.takeHome)} take-home pay.`;
  }

  function milestoneTrack(nw) {
    const stops = [[1e3, '£1k'], [1e4, '£10k'], [1e5, '£100k'], [2.5e5, '£250k'], [1e6, '£1m goal'], [5e6, '£5m'], [1e7, '£10m']];
    const pos = (v) => Math.max(0, Math.min(1, Math.log10(Math.max(v, 1e3) / 1e3) / 4));
    // Stops are evenly spaced; interpolate between them.
    let frac = 0;
    for (let i = 0; i < stops.length - 1; i++) {
      if (nw >= stops[i + 1][0]) frac = (i + 1) / (stops.length - 1);
      else if (nw >= stops[i][0]) { frac = (i + Math.log(nw / stops[i][0]) / Math.log(stops[i + 1][0] / stops[i][0])) / (stops.length - 1); break; }
    }
    void pos;
    return `<div><div class="label" style="display:flex;justify-content:space-between"><span>Milestones</span><span>Goal: £1m in today’s money</span></div>
      <div class="track" aria-label="Progress to milestones"><div class="rail"></div><div class="fill" style="width:calc(${frac * 100}% - ${frac * 18}px)"></div>
      <div class="stops">${stops.map(([v, l]) => `<span class="stop ${nw >= v ? 'done' : ''} ${v === 1e6 ? 'goal' : ''}"><i class="dot"></i>${l}</span>`).join('')}</div></div></div>`;
  }

  function renderTab() {
    const el = document.getElementById('tab');
    ({ ledger, plan, market: marketTab, learn, honours, journal })[tab](el);
  }

  // ---------------------------------------------------------------------------
  // Ledger: the you-vs-index chart, accounts and holdings
  // ---------------------------------------------------------------------------
  function ledger(el) {
    const vi = E.versusIndex(s);
    const years = Math.max(1, s.yearly.length);
    const best = s.yearly.reduce((a, y) => (y.mkt > (a ? a.mkt : -9) ? y : a), null);
    const worst = s.yearly.reduce((a, y) => (y.mkt < (a ? a.mkt : 9) ? y : a), null);
    const isa = E.wrapperValue(s, 'isa'), sipp = E.wrapperValue(s, 'sipp'), gia = E.wrapperValue(s, 'gia');
    const verdict = vi.contributed <= 0 ? 'Once you start investing, your line and the index fund line appear here.'
      : vi.diff >= 0 ? `You are ${money(vi.diff)} ahead of a plain index fund. Most professional fund managers fall behind it over long periods, so keep checking.`
        : `You are ${money(-vi.diff)} behind a plain index fund that got exactly the same money. Fees, cash drag, panic selling and stock picks that went wrong all show up here.`;
    el.innerHTML = `
      <div class="grid-main">
        <div class="card">
          <div class="head"><h2>You versus the index fund, ${E.START_YEAR} to ${s.mode === 'sandbox' ? E.LAST_YEAR : 'today'}</h2><span class="label">log scale · same money paid in</span></div>
          <div class="legend">
            <span><i class="me"></i><b>Your investments</b> ${money(vi.mine)}</span>
            <span><i class="ix"></i><b>Same money in an index tracker</b> ${money(vi.twin)}</span>
          </div>
          <div class="chart-wrap">${CH.lifeChart(s)}</div>
          <p class="note">${esc(verdict)}</p>
          <div class="stat-row">
            <div class="stat"><span class="label">Paid in so far</span><b>${money(vi.contributed)}</b></div>
            <div class="stat"><span class="label">Fund fees paid</span><b>${money(s.stats.feesPaid)}</b></div>
            <div class="stat"><span class="label">Best market year</span><b>${best ? best.year + ' · ' + signed(best.mkt, 0) : '–'}</b></div>
            <div class="stat"><span class="label">Worst market year</span><b>${worst ? worst.year + ' · ' + signed(worst.mkt, 0) : '–'}</b></div>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px">
          <h2 style="font-size:20px">Your accounts · ${s.year}/${String((s.year + 1) % 100).padStart(2, '0')}</h2>
          <div class="card acct">
            <div class="row"><b>Stocks &amp; Shares ISA</b><span class="mono">${money(isa)}</span></div>
            <div class="bar"><i style="width:${Math.min(100, s.isaUsed / E.UK.isaAllowance * 100)}%"></i></div>
            <span class="label">${money(s.isaUsed)} of £20,000 allowance used last year · tax-free</span>
          </div>
          <div class="card acct">
            <div class="row"><b>Pension (SIPP)</b><span class="mono">${money(sipp)}</span></div>
            <span class="label">${s.age < E.UK.pensionAccessAge ? `Locked until 57 (${E.BIRTH_YEAR + 57}) · tax relief on the way in` : 'Unlocked · 25% tax-free, the rest taxed as income'}</span>
          </div>
          <div class="card acct">
            <div class="row"><b>Taxable account (GIA)</b><span class="mono">${money(gia)}</span></div>
            <span class="label">Dividends over £500 and gains over £3,000 a year are taxed</span>
          </div>
          <div class="card acct">
            <div class="row"><b>Cash savings</b><span class="mono">${money(s.cash)}</span></div>
            <span class="label">Emergency fund target ${money(E.emergencyTarget(s))} (${s.plan.emergencyMonths} months)</span>
            ${s.debt > 1 ? `<div class="row loss"><b>Credit card debt</b><span class="mono">${money(s.debt)}</span></div><span class="label loss">Costing ${pct(E.UK.cardApr)} a year</span>` : ''}
          </div>
          <div class="guide-panel" style="flex-direction:row;align-items:flex-start;gap:6px">
            <div style="width:90px;flex-shrink:0">${G.face(vi.diff < 0 && vi.contributed > 0 ? 'thinking' : 'pleased')}</div>
            <div class="bubble" style="font-size:14px">${esc(tip())}</div>
          </div>
        </div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="head"><h2>What you own</h2><span class="label">sell here; buy funds on the Plan tab and shares on the Market tab</span></div>
        ${holdingsTable()}
      </div>`;
    el.querySelectorAll('[data-sell]').forEach((b) => (b.onclick = () => {
      const [w, k, frac] = b.dataset.sell.split('|');
      const v = E.holdingValue(s, k, s.accounts[w][k]);
      const r = E.trade(s, w, k, v * Number(frac), 'sell');
      toast(r.msg); save(); render();
    }));
  }

  function tip() {
    if (s.debt > 100) return 'Clear that credit card before investing another penny. Nothing beats a guaranteed 22.9%.';
    if (s.cash < E.emergencyTarget(s) * 0.5) return 'Build your emergency fund first, so a surprise bill never forces you to sell shares at a bad moment.';
    if (s.plan.pensionExtra < 0.02 && s.working) return 'Your employer matches up to 2% more in your pension. That is an instant 100% return. See the Plan tab.';
    if (s.plan.saveRate < 0.1 && s.working) return 'Saving 5% is a start. Most people who build real wealth save 15% or more of their take-home pay.';
    if (s.plan.mix.active > 0) return 'Managed funds charge around 1.5% a year. Over a lifetime that adds up to a fortune. Compare your line with the index line.';
    return quote() + ' (Warren Buffett)';
  }

  function holdingsTable() {
    const rows = [];
    for (const w of ['isa', 'sipp', 'gia']) {
      for (const k of Object.keys(s.accounts[w])) {
        const h = s.accounts[w][k];
        const v = E.holdingValue(s, k, h);
        if (v < 1) continue;
        const gain = h.c > 0 ? v / h.c - 1 : 0;
        const research = k.startsWith('stk:') ? ` <button class="btn small" data-research="${k.slice(4)}">Research</button>` : '';
        rows.push(`<tr><td>${esc(E.displayName(k))}${research}</td><td>${w.toUpperCase()}</td><td>${money(v)}</td><td>${money(h.c)}</td><td class="${cls(gain)}">${signed(gain, 0)}</td>
          <td>${w === 'sipp' && s.age < 57 && k !== 'cash' ? '' : ''}<button class="btn small" data-sell="${w}|${k}|0.5">Sell half</button> <button class="btn small" data-sell="${w}|${k}|1">Sell all</button></td></tr>`);
      }
    }
    if (!rows.length) return '<p class="note">Nothing yet. Play your first year and your savings will start flowing into your ISA and pension.</p>';
    setTimeout(() => document.querySelectorAll('[data-research]').forEach((b) => (b.onclick = () => research(b.dataset.research))), 0);
    return `<div style="overflow-x:auto"><table class="holdings"><thead><tr><th>Holding</th><th>Account</th><th>Value</th><th>Paid in</th><th>Gain</th><th></th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  }

  // ---------------------------------------------------------------------------
  // Plan: saving, pension, mix and payslip
  // ---------------------------------------------------------------------------
  function plan(el) {
    const p = s.plan;
    const slip = E.payslip(s);
    const mixRows = (name, mix) => ['tracker', 'active', 'bonds', 'cash'].map((k) => `
      <label for="${name}-${k}" title="${esc(E.ASSETS[k].about)}">${esc(E.ASSETS[k].name)} <small class="muted">${k === 'cash' ? '' : (E.ASSETS[k].fee * 100).toFixed(1) + '% a year'}</small></label>
      <input type="number" min="0" max="100" step="5" id="${name}-${k}" data-mix="${name}" data-k="${k}" value="${mix[k] || 0}">`).join('');
    el.innerHTML = `
      <div class="grid-main">
        <div class="card">
          <h2>Your plan for ${s.year}</h2>
          <div class="form-grid">
            <div class="field"><label for="save">Save ${Math.round(p.saveRate * 100)}% of take-home pay</label>
              <input type="range" id="save" min="0" max="60" step="1" value="${Math.round(p.saveRate * 100)}">
              <span class="hint">That is ${money(slip.takeHome * p.saveRate)} a year. It goes to debt first, then your emergency fund, then your ISA, then your taxable account.</span></div>
            <div class="field"><label for="pens">Extra pension: ${Math.round(p.pensionExtra * 100)}% of salary</label>
              <input type="range" id="pens" min="0" max="15" step="1" value="${Math.round(p.pensionExtra * 100)}">
              <span class="hint">On top of the standard 5%. Your employer matches the first 2% extra. Paid before tax.</span></div>
            <div class="field"><label for="emerg">Emergency fund: ${p.emergencyMonths} months of spending</label>
              <input type="range" id="emerg" min="0" max="12" step="1" value="${p.emergencyMonths}">
              <span class="hint">Kept in cash. Cash above twice this is invested automatically.</span></div>
            <div class="field"><label><input type="checkbox" id="debtfirst" ${p.payDebtFirst ? 'checked' : ''}> Pay off credit cards before investing</label>
              <span class="hint">Strongly recommended.</span></div>
          </div>
        </div>
        <div class="card">
          <h2>Payslip</h2>
          ${slip.note ? `<p class="note">${esc(slip.note)}</p>` : ''}
          <table class="payslip" style="width:100%"><tbody>
            <tr><td>Gross pay</td><td>${money(slip.gross)}</td></tr>
            <tr><td>Your pension contribution</td><td>−${money(slip.pension)}</td></tr>
            <tr><td>Income tax</td><td>−${money(slip.tax)}</td></tr>
            <tr><td>National Insurance</td><td>−${money(slip.ni)}</td></tr>
            ${slip.loan ? `<tr><td>Student loan</td><td>−${money(slip.loan)}</td></tr>` : ''}
            <tr class="total"><td>Take-home pay</td><td>${money(slip.takeHome)}</td></tr>
            <tr><td>Employer adds to your pension</td><td class="gain">+${money(slip.employer)}</td></tr>
          </tbody></table>
        </div>
      </div>
      <div class="grid-main" style="margin-top:16px">
        <div class="card">
          <div class="head"><h2>Where new money goes</h2><span class="label">percentages are scaled to add up to 100</span></div>
          <div class="form-grid">
            <div><h3>ISA and taxable account</h3><div class="mix">${mixRows('mix', p.mix)}</div></div>
            <div><h3>Pension</h3><div class="mix">${mixRows('pensionMix', p.pensionMix)}</div></div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
            <button class="btn" id="rebalance">Rebalance everything to this mix now</button>
            <span class="hint muted" style="font-size:13px">Sells and rebuys funds (not individual shares). Sales in the taxable account can trigger capital gains tax.</span>
          </div>
        </div>
        <div class="card">
          <h2>What the funds are</h2>
          ${['tracker', 'active', 'bonds', 'cash'].map((k) => `<p style="margin:0"><b>${esc(E.ASSETS[k].name)}.</b> ${esc(E.ASSETS[k].about)}</p>`).join('')}
        </div>
      </div>`;
    const upd = (fn) => (e) => { fn(e.target); save(); renderPlanSoft(); };
    el.querySelector('#save').oninput = upd((t) => (p.saveRate = t.value / 100));
    el.querySelector('#pens').oninput = upd((t) => (p.pensionExtra = t.value / 100));
    el.querySelector('#emerg').oninput = upd((t) => (p.emergencyMonths = Number(t.value)));
    el.querySelector('#debtfirst').onchange = upd((t) => (p.payDebtFirst = t.checked));
    el.querySelectorAll('[data-mix]').forEach((inp) => (inp.onchange = () => {
      const m = p[inp.dataset.mix];
      m[inp.dataset.k] = Math.max(0, Math.min(100, Number(inp.value) || 0));
      if (Object.values(m).every((v) => v === 0)) m.tracker = 100;
      save(); toast('Saved. New money follows this mix from next year.');
    }));
    el.querySelector('#rebalance').onclick = () => { E.rebalance(s); save(); toast('Rebalanced to your chosen mix.'); render(); };
  }
  // Re-render the plan tab without losing slider focus too often.
  let planTimer = null;
  function renderPlanSoft() { clearTimeout(planTimer); planTimer = setTimeout(() => { const f = document.activeElement && document.activeElement.id; render(); const n = f && document.getElementById(f); if (n) n.focus(); }, 250); }

  // ---------------------------------------------------------------------------
  // Market: the whole market's numbers and the share pages
  // ---------------------------------------------------------------------------
  function marketTab(el) {
    const ms = E.marketStats(s.year);
    const listed = E.listedStocks(s);
    const stats = listed.map((st) => E.stockStats(st.id, s.mi)).filter(Boolean);
    const sectors = [...new Set(stats.map((x) => x.sector))].sort();
    let rows = stats.filter((x) => (!market.sector || x.sector === market.sector) && (!market.region || x.region === market.region) &&
      (!market.q || (x.name + ' ' + x.desc + ' ' + x.sector).toLowerCase().includes(market.q.toLowerCase())));
    const key = market.sort;
    rows.sort((a, b) => {
      const va = a[key], vb = b[key];
      if (typeof va === 'string') return market.dir * va.localeCompare(vb);
      return market.dir * ((va == null ? -1e9 : va) - (vb == null ? -1e9 : vb));
    });
    const shown = rows.slice(0, market.limit);
    const th = (k, label, title) => `<th data-sort="${k}" title="${esc(title || '')}" class="${k === 'name' ? 'name' : ''}" aria-sort="${market.sort === k ? (market.dir > 0 ? 'ascending' : 'descending') : 'none'}">${label}${market.sort === k ? (market.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`;
    el.innerHTML = `
      <div class="card" style="margin-top:8px">
        <div class="head"><h2>The whole market, January ${s.year}</h2><span class="label">${s.mode === 'sandbox' ? 'fictional market' + (ms.recession ? ' · in recession' : '') : 'real data from Robert Shiller'}</span></div>
        <div class="mkt-stats">
          <div class="stat"><span class="label">Price / earnings</span><b>${ms.pe ? ms.pe.toFixed(1) : '–'}</b><span class="hint muted" style="font-size:12px">Years of profit you pay for</span></div>
          <div class="stat"><span class="label">Cyclically adjusted P/E</span><b>${ms.cape ? ms.cape.toFixed(1) : '–'}</b><span class="hint muted" style="font-size:12px">Long-run average about 17</span></div>
          <div class="stat"><span class="label">Dividend yield</span><b>${pct(ms.dividendYield)}</b></div>
          <div class="stat"><span class="label">Government bond yield</span><b>${pct(ms.bondYield)}</b></div>
          <div class="stat"><span class="label">Inflation, last 12 months</span><b>${pct(ms.inflation)}</b></div>
        </div>
        <p class="note">A high P/E means shares are expensive compared with profits, and future returns have tended to be lower. It is a poor timing tool: markets can stay expensive for years. Buffett’s answer is to keep buying steadily and never borrow to invest.</p>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="head"><h2>Share pages</h2><span class="label">${stats.length} companies listed in ${s.year}${E.hasStocks() ? '' : ' (share data not loaded)'}</span></div>
        ${stats.length ? `
        <div class="toolbar">
          <div class="field"><label for="q">Search</label><input type="search" id="q" value="${esc(market.q)}" placeholder="fudge, railway, bank..."></div>
          <div class="field"><label for="sector">Sector</label><select id="sector"><option value="">All sectors</option>${sectors.map((x) => `<option ${x === market.sector ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
          <div class="field"><label for="region">Market</label><select id="region"><option value="">US and UK</option><option ${market.region === 'US' ? 'selected' : ''} value="US">US</option><option ${market.region === 'UK' ? 'selected' : ''} value="UK">UK</option></select></div>
        </div>
        <p class="note">${s.mode === 'sandbox' ? 'Invented companies. Their prices follow their profits, cash and debt over time, so open each share page and read the annual reports.' : 'Prices are the real history of real companies, renamed so you judge the business, not the brand. You only ever see the past, never the future. All returns include dividends and are after inflation.'}</p>
        <div class="table-box"><table class="market">
          <thead><tr>${th('name', 'Company')}${th('sector', 'Sector')}${th('r1', '1 year', 'Real total return over the last 12 months')}${th('r5', '5 yrs a year', 'Annualised real total return over 5 years')}${th('r10', '10 yrs a year')}${th('dividendYield', 'Yield', 'Dividend yield last year')}${th('vol', 'Volatility', 'How much the price swings, per year')}${th('maxDrawdown', 'Worst fall', 'Largest fall from a peak since listing')}</tr></thead>
          <tbody>${shown.map((x) => `<tr>
            <td class="name"><button class="link" data-research="${x.id}">${esc(x.name)}</button><br><small class="muted">${x.region} · listed ${x.listed.slice(0, 4)}</small></td>
            <td class="name" style="font-size:13px">${esc(x.sector)}</td>
            <td class="${cls(x.r1)}">${signed(x.r1, 0)}</td><td class="${cls(x.r5)}">${signed(x.r5)}</td><td class="${cls(x.r10)}">${signed(x.r10)}</td>
            <td>${x.dividendYield != null ? pct(x.dividendYield) : '–'}</td><td>${x.vol != null ? pct(x.vol, 0) : '–'}</td><td class="loss">${pct(x.maxDrawdown, 0)}</td></tr>`).join('')}</tbody>
        </table></div>
        ${rows.length > shown.length ? `<button class="btn" id="more" style="align-self:flex-start">Show more (${rows.length - shown.length} hidden)</button>` : ''}`
        : `<p class="note">${s.year < 1962 ? 'Detailed share price records in this game start in 1962. Until then, you invest through the stock market tracker, which follows the real market. Buffett spent these years reading every annual report he could find.' : 'No share data is loaded in this copy of the game.'}</p>`}
      </div>`;
    const q = el.querySelector('#q');
    if (q) {
      q.oninput = () => { market.q = q.value; market.limit = 60; debounceRender('q'); };
      el.querySelector('#sector').onchange = (e) => { market.sector = e.target.value; render(); };
      el.querySelector('#region').onchange = (e) => { market.region = e.target.value; render(); };
      el.querySelectorAll('th[data-sort]').forEach((t) => (t.onclick = () => { const k = t.dataset.sort; market.dir = market.sort === k ? -market.dir : (k === 'name' || k === 'sector' ? 1 : -1); market.sort = k; render(); }));
      const more = el.querySelector('#more'); if (more) more.onclick = () => { market.limit += 60; render(); };
      el.querySelectorAll('[data-research]').forEach((b) => (b.onclick = () => research(b.dataset.research)));
    }
  }
  let dTimer = null;
  function debounceRender(focusId) { clearTimeout(dTimer); dTimer = setTimeout(() => { render(); const n = document.getElementById(focusId); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 300); }

  // Research page for one company, with buying.
  function research(id) {
    const x = E.stockStats(id, s.mi);
    if (!x) { toast('That company is not listed right now.'); return; }
    const series = E.stockSeries(id, s.mi, Math.max(0, s.mi - 240));
    const owned = ['isa', 'gia', 'sipp'].map((w) => ({ w, h: s.accounts[w]['stk:' + id] })).filter((o) => o.h);
    const isaCash = s.accounts.isa.cash ? E.holdingValue(s, 'cash', s.accounts.isa.cash) : 0;
    const giaCash = s.accounts.gia.cash ? E.holdingValue(s, 'cash', s.accounts.gia.cash) : 0;
    const sippCash = s.accounts.sipp.cash ? E.holdingValue(s, 'cash', s.accounts.sipp.cash) : 0;
    const spare = Math.max(0, s.cash - E.emergencyTarget(s));
    const isaRoom = Math.max(0, E.UK.isaAllowance - s.isaUsed);
    const back = modal(`
      <div class="modal wide">
        <div>
          <div class="kicker">Share page · ${esc(x.sector)} · ${x.region} · listed since ${x.listed.slice(0, 4)}</div>
          <h2>${esc(x.name)}</h2>
          <p style="font-size:18px">${esc(x.desc)}</p>
          <div class="grid-main" style="grid-template-columns:minmax(0,1fr) 300px">
            <div>
              <div class="legend"><span><i class="me"></i>£100 in ${esc(x.name)}</span><span><i class="ix"></i>£100 in the whole market</span></div>
              <div class="chart-wrap">${CH.stockChart(series, x.name)}</div>
              <p class="note">Last ${Math.round(series.length / 12)} years, after inflation, dividends reinvested.</p>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              <div class="stat"><span class="label">Last 12 months</span><b class="${cls(x.r1)}">${signed(x.r1)}</b></div>
              <div class="stat"><span class="label">Per year, last 5 years</span><b class="${cls(x.r5)}">${signed(x.r5)}</b></div>
              <div class="stat"><span class="label">Per year, last 10 years</span><b class="${cls(x.r10)}">${signed(x.r10)}</b></div>
              <div class="stat"><span class="label">5 years vs the market</span><b class="${cls(x.vsMarket5)}">${signed(x.vsMarket5)}</b></div>
              <div class="stat"><span class="label">Dividend yield · years paid in a row</span><b>${x.dividendYield != null ? pct(x.dividendYield) : 'None'} · ${x.divStreak}</b></div>
              <div class="stat"><span class="label">Volatility · beta</span><b>${x.vol != null ? pct(x.vol, 0) : '–'} · ${x.beta != null ? x.beta.toFixed(2) : '–'}</b></div>
              <div class="stat"><span class="label">Worst fall from a peak</span><b class="loss">${pct(x.maxDrawdown, 0)}</b></div>
            </div>
          </div>
          ${s.mode === 'sandbox' ? sandboxReports(id) : ''}
          <div class="grid-main" style="grid-template-columns:1fr 1fr;margin-top:12px">
            <div class="card">
              <h3>Buffett’s four questions</h3>
              <ol style="margin:0;padding-left:20px">
                <li>Can you explain how it makes money in one sentence?</li>
                <li>Does it have a moat: a brand, a network, low costs or a licence rivals cannot copy?</li>
                <li>Has it kept paying and growing its dividend through bad years? (${x.divStreak} years in a row so far.)</li>
                <li>Is the price sensible? A share that has soared may already price in years of success.</li>
              </ol>
              <p class="note">Owning one company is far riskier than owning the market. Keep any single share to a small part of your money.</p>
            </div>
            <div class="card">
              <h3>Buy or sell</h3>
              <div class="field"><label for="acct">Account</label>
                <select id="acct">
                  <option value="isa">ISA: ${money(isaCash)} cash inside, ${money(Math.min(isaRoom, spare))} new money allowed</option>
                  <option value="gia">Taxable account: ${money(giaCash)} cash inside, ${money(spare)} new money allowed</option>
                  <option value="sipp">Pension: ${money(sippCash)} cash inside</option>
                </select></div>
              <div class="field"><label for="amt">Amount (£)</label><input type="number" id="amt" min="0" step="100" value="1000"></div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button class="btn primary" id="buy">Buy</button>
                ${owned.map((o) => `<button class="btn" data-sellall="${o.w}">Sell all in ${o.w.toUpperCase()} (${money(E.holdingValue(s, 'stk:' + id, o.h))})</button>`).join('')}
                <button class="btn" id="close">Close</button>
              </div>
              <p class="hint muted" style="font-size:13px;margin:0">New money comes from your cash savings above your emergency fund. In the pension, sell funds to cash first.</p>
              <div id="tradeMsg" role="status"></div>
            </div>
          </div>
        </div>
      </div>`);
    back.querySelector('#close').onclick = () => closeModal(back);
    back.querySelector('#buy').onclick = () => {
      const r = E.trade(s, back.querySelector('#acct').value, 'stk:' + id, Number(back.querySelector('#amt').value) || 0, 'buy');
      back.querySelector('#tradeMsg').innerHTML = `<p class="${r.ok ? 'gain' : 'loss'}" style="margin:6px 0 0">${esc(r.msg)}</p>`;
      if (r.ok) { save(); setTimeout(() => { closeModal(back); render(); }, 700); }
    };
    back.querySelectorAll('[data-sellall]').forEach((b) => (b.onclick = () => {
      const w = b.dataset.sellall, k = 'stk:' + id;
      const r = E.trade(s, w, k, E.holdingValue(s, k, s.accounts[w][k]), 'sell');
      toast(r.msg); save(); closeModal(back); render();
    }));
  }

  function sandboxReports(id) {
    const v = E.sandboxView(id);
    if (!v) return '';
    const reps = (v.reports || []).slice(-6);
    const a = E.sandboxAnalyse(id);
    const row = (label, f) => `<tr><td>${label}</td>${reps.map((r) => `<td>${f(r)}</td>`).join('')}</tr>`;
    const m = (x) => x == null ? '–' : '£' + Math.round(x).toLocaleString('en-GB') + 'm';
    const p = (x) => x == null ? '–' : (x * 100).toFixed(1) + '%';
    return `<div class="grid-main" style="grid-template-columns:minmax(0,1fr) 340px;margin-top:12px">
      <div class="card"><div class="head"><h3>Annual reports</h3><span class="label">P/E ${v.pe ? v.pe.toFixed(1) : '–'} · price/book ${v.priceToBook ? v.priceToBook.toFixed(2) : '–'} · yield ${p(v.dividendYield)}</span></div>
        <div style="overflow-x:auto"><table class="holdings"><thead><tr><th>Year</th>${reps.map((r) => `<th>${r.year}</th>`).join('')}</tr></thead><tbody>
          ${row('Revenue', (r) => m(r.revenue))}${row('Operating margin', (r) => p(r.operatingMargin))}${row('Net income', (r) => m(r.netIncome))}
          ${row('Free cash flow', (r) => m(r.freeCashFlow))}${row('Return on capital', (r) => p(r.roic))}${row('Return on equity', (r) => p(r.roe))}
          ${row('Net debt', (r) => m(r.netDebt))}${row('Dividend per share', (r) => r.dps == null ? '–' : r.dps.toFixed(1) + 'p')}${row('Shares in issue (m)', (r) => r.sharesOutstanding ? Math.round(r.sharesOutstanding) : '–')}
        </tbody></table></div>
        ${v.managementLetter && v.managementLetter.length ? `<h3>From the chief executive’s letter</h3>${v.managementLetter.map((l) => `<p class="note">“${esc(l)}”</p>`).join('')}` : ''}
      </div>
      ${a && a.checks ? `<div class="card"><h3>Mr Moat’s checklist · score ${a.buffettScore}/100</h3>${a.checks.map((c) => `<p style="margin:0"><b class="${c.pass ? 'gain' : 'loss'}">${c.pass ? '✓' : '✗'} ${esc(c.label)}.</b> <small>${esc(c.explain)}</small></p>`).join('')}</div>` : ''}
    </div>`;
  }

  // ---------------------------------------------------------------------------
  // Ask Mr Moat: lessons, quiz practice and glossary
  // ---------------------------------------------------------------------------
  function learn(el) {
    const course = C.COURSE.filter((c) => c.year + (s.mode === 'sandbox' ? E.START_YEAR - 1948 : 0) <= s.year);
    const bank = window.QUIZ_BANK;
    el.innerHTML = `
      <div class="grid-main" style="grid-template-columns:260px minmax(0,1fr)">
        <div class="guide-panel"><div class="bubble">${esc(s.mode === 'sandbox' ? 'Read the annual reports. Look for high returns on capital, steady margins, cash that matches profits and modest debt. Then ask whether the price is sensible.' : C.CHAPTERS.find((c) => c.id === E.chapterFor(s.year).id).guide)}</div><div style="height:18px"></div>${G.svg('thinking')}<b style="font:700 20px var(--display)">Mr Moat</b></div>
        <div style="display:flex;flex-direction:column;gap:16px">
          <div class="card"><h2>Lessons you have learned (${s.lessons.length} of ${Object.keys(C.LESSONS).length})</h2>
            ${s.lessons.length ? s.lessons.map((k) => `<p style="margin:0"><b>${esc(C.LESSONS[k].title)}.</b> ${esc(C.LESSONS[k].text)}</p>`).join('') : '<p class="note">Lessons appear as life teaches them.</p>'}</div>
          <div class="card"><h2>The fundamentals course</h2>
            ${course.map((c) => `<details><summary><b>${esc(c.title)}</b> <small class="muted">${c.year}</small></summary>${c.body.map((p) => `<p>${esc(p)}</p>`).join('')}</details>`).join('')}
            ${C.COURSE.length > course.length ? `<p class="note">${C.COURSE.length - course.length} more lessons unlock as the years go by.</p>` : ''}</div>
          ${bank ? quizCard(bank) : ''}
          <div class="card"><h2>Words worth knowing</h2>${glossary()}</div>
        </div>
      </div>`;
    const qb = el.querySelector('#quizBox');
    if (qb) wireQuiz(qb, bank);
  }

  function quizCard() { return '<div class="card"><h2>Test yourself</h2><div id="quizBox"></div></div>'; }
  function wireQuiz(box, bank) {
    const chapters = (bank.chapters || []).filter((c) => s.mode === 'sandbox' || !c.years || c.years[0] <= s.year);
    const qs = chapters.flatMap((c) => c.questions.map((q) => ({ ...q, chapter: c.title })));
    if (!qs.length) { box.innerHTML = '<p class="note">Questions unlock as you reach each chapter.</p>'; return; }
    const q = qs[Math.floor(Math.random() * qs.length)];
    box.innerHTML = `<p class="label">${esc(q.chapter)}</p><p style="font-weight:600">${esc(q.question)}</p>
      <div style="display:flex;flex-direction:column;gap:6px">${q.choices.map((c, i) => `<button class="btn small" style="justify-content:flex-start;text-align:left" data-a="${i}">${esc(c)}</button>`).join('')}</div><div id="qres" role="status"></div>`;
    box.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => {
      const right = Number(b.dataset.a) === q.answer;
      s.stats.quizTotal++; if (right) s.stats.quizRight++;
      save();
      box.querySelector('#qres').innerHTML = `<p class="${right ? 'gain' : 'loss'}"><b>${right ? 'Correct.' : 'Not quite.'}</b> ${esc(q.explanation)}</p><button class="btn small" id="qnext">Another question</button>`;
      box.querySelectorAll('[data-a]').forEach((x) => (x.disabled = true));
      box.querySelector('#qnext').onclick = () => wireQuiz(box, bank);
    }));
  }

  function glossary() {
    const g = [
      ['Index fund (tracker)', 'A fund that owns every company in a market in proportion to its size, for a tiny fee.'],
      ['ISA', 'A tax-free account. Up to £20,000 a year in, nothing taxed inside or on the way out.'],
      ['SIPP', 'A self-invested personal pension. Tax relief on the way in, locked until 57, 25% tax-free on the way out.'],
      ['GIA', 'General investment account: no limits, but dividends and gains above small allowances are taxed.'],
      ['P/E ratio', 'Share price divided by yearly profit per share. How many years of today’s profit you are paying for.'],
      ['CAPE', 'P/E using the average of ten years of inflation-adjusted profits, to smooth out booms and busts.'],
      ['Dividend yield', 'Yearly dividends divided by the share price.'],
      ['Moat', 'A lasting advantage that protects a business from competitors.'],
      ['Margin of safety', 'Buying well below what you think something is worth, so mistakes do not sink you.'],
      ['Volatility', 'How much a price swings around. Not the same thing as risk of permanent loss.'],
      ['Real return', 'Return after inflation. Everything in this game is shown in real terms.'],
      ['Drawdown', 'A fall from a previous peak.']
    ];
    return g.map(([t, d]) => `<p style="margin:0"><b>${esc(t)}.</b> ${esc(d)}</p>`).join('');
  }

  // ---------------------------------------------------------------------------
  // Honours (achievements) and journal
  // ---------------------------------------------------------------------------
  function honours(el) {
    const A = window.BUFFETT_ACHIEVEMENTS;
    const ms = E.MILESTONES.map((m) => ({ m, at: s.milestones[m.key] }));
    el.innerHTML = `
      <div class="card" style="margin-top:8px"><h2>Milestones</h2>
        <div class="honours">${ms.map(({ m, at }) => `<div class="honour ${at ? '' : 'locked'}"><div><b>${esc(m.label)}</b><br><small class="muted">${at ? `Reached at ${at.age}, in ${at.year}` : 'Not yet'}</small></div></div>`).join('')}</div>
      </div>
      <div class="card" style="margin-top:16px"><h2>Honours</h2>
        ${A ? `<div class="honours">${(window.BuffettAchievements.forMode ? window.BuffettAchievements.forMode(s.mode || 'story') : A).map((a) => {
          const got = (s.achievements || []).includes(a.id);
          if (a.secret && !got) return `<div class="honour locked"><div><b>Secret honour</b><br><small class="muted">Keep playing.</small></div></div>`;
          const icon = window.BuffettAchievements && window.BuffettAchievements.iconSVG ? window.BuffettAchievements.iconSVG(a) : '';
          return `<div class="honour ${got ? '' : 'locked'}">${icon}<div><b>${esc(a.name)}</b> <small class="muted">${esc(a.tier || '')}</small><br><small>${esc(got ? a.description : a.hint || a.description)}</small></div></div>`;
        }).join('')}</div>` : '<p class="note">Honours are not loaded in this copy.</p>'}
      </div>`;
  }

  function journal(el) {
    el.innerHTML = `<div class="card" style="margin-top:8px"><h2>Your journal</h2>
      <ul class="journal">${s.log.slice(0, 200).map((l) => `<li class="${esc(l.kind)}"><span class="mono">${l.year}</span><span>${esc(l.text)}</span></li>`).join('') || '<li>Nothing yet.</li>'}</ul></div>`;
  }

  // ---------------------------------------------------------------------------
  // Playing years
  // ---------------------------------------------------------------------------
  function playYears(max) {
    let n = 0;
    while (n < max && !s.over && !s.queue.length) {
      E.playYear(s); n++;
      checkAchievements();
    }
    save();
    if (n > 1) toast(`Played ${n} years.`);
    render();
  }

  function checkAchievements() {
    const A = window.BuffettAchievements;
    if (!A || !A.evaluate) return;
    s.achievements = s.achievements || []; s.achMemo = s.achMemo || {};
    try {
      const got = A.evaluate(E.achievementStats(s), s.achievements, s.achMemo) || [];
      for (const a of got) {
        if (!s.achievements.includes(a.id)) s.achievements.push(a.id);
        s.log.unshift({ year: s.year, text: 'Honour earned: ' + a.name, kind: 'milestone' });
        toast('Honour earned: ' + a.name);
      }
    } catch (e) { console.warn('achievements', e); }
  }

  // ---------------------------------------------------------------------------
  // Event cards
  // ---------------------------------------------------------------------------
  function showEvent() {
    if (document.querySelector('.modal-back')) return;
    const ev = E.currentEvent(s);
    if (!ev) return;
    if (ev.kind === 'end') { s.queue = []; save(); showEnd(); return; }
    const mood = ev.kind === 'crash' ? 'warning' : ev.kind === 'milestone' ? 'delighted' : ev.kind === 'course' || ev.kind === 'news' || ev.kind === 'story' ? 'thinking' : 'pleased';
    const kicker = ev.kind === 'chapter' || ev.kind === 'story' ? ev.sub : ev.kind === 'news' ? 'From the archive · ' + ev.sub : ev.kind === 'course' ? ev.sub : ev.kind === 'crash' ? 'Market alert · ' + s.year : ev.kind === 'milestone' ? 'Milestone' : String(s.year);
    const say = ev.guide || (ev.kind === 'life' ? 'Think about the next 40 years, not the next 40 days.' : quote());
    const stats = ev.stats ? `<p class="mono muted" style="font-size:12px">Market now: P/E ${ev.stats.pe ? ev.stats.pe.toFixed(1) : '–'} · CAPE ${ev.stats.cape ? ev.stats.cape.toFixed(1) : '–'} · dividend yield ${pct(ev.stats.dividendYield)} · inflation ${pct(ev.stats.inflation)}</p>` : '';
    const back = modal(`
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="evTitle">
        <div class="guide-col">${G.svg(mood, { className: 'talking' })}<div class="bubble" style="font-size:13px">${esc(say)}</div></div>
        <div>
          <div class="kicker">${esc(kicker)}</div>
          <h2 id="evTitle">${esc(ev.title)}</h2>
          ${(ev.body || []).map((p) => `<p>${esc(p)}</p>`).join('')}
          ${stats}
          ${ev.lesson ? `<p class="lesson">${esc(ev.lesson)}</p>` : ''}
          ${ev.quote && ev.quote !== ev.guide ? `<p class="note">${esc(ev.quote)}</p>` : ''}
          ${ev.quiz ? `<p style="font-weight:700">${esc(ev.quiz.q)}</p>` : ''}
          <div class="choices" id="choices">${ev.choices.map((c, i) => `<button class="btn ${i === 0 && ev.choices.length === 1 ? 'primary' : ''}" data-choice="${i}">${esc(c.label)}${c.hint ? `<small>${esc(c.hint)}</small>` : ''}</button>`).join('')}</div>
          <div id="outcome"></div>
        </div>
      </div>`);
    const first = back.querySelector('[data-choice]');
    if (first) first.focus();
    back.querySelectorAll('[data-choice]').forEach((b) => (b.onclick = () => {
      const out = E.choose(s, Number(b.dataset.choice));
      save();
      if (!out) { closeModal(back); render(); return; }
      back.querySelector('#choices').innerHTML = '';
      back.querySelector('#outcome').innerHTML = `<div class="outcome">${esc(out)}</div><div class="choices"><button class="btn primary" id="next">Continue</button></div>`;
      const nx = back.querySelector('#next'); nx.focus();
      nx.onclick = () => { closeModal(back); render(); };
    }));
  }

  function modal(html) {
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = html;
    document.body.appendChild(back);
    back.addEventListener('keydown', (e) => { if (e.key === 'Escape' && back.querySelector('#close')) closeModal(back); });
    return back;
  }
  function closeModal(back) { back.remove(); }

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3200);
  }

  // ---------------------------------------------------------------------------
  // The end: your life in money
  // ---------------------------------------------------------------------------
  function showEnd() {
    const sc = E.scorecard(s);
    const vi = E.versusIndex(s);
    const owned = Object.keys(s.everOwned || {}).map((id) => E.STOCK_INDEX[id]).filter(Boolean);
    const reveal = owned.map((st) => {
      if (s.mode === 'sandbox') { const x = E.sandboxExplain(st.id); const l = x && (x.summary || (x.lessons && x.lessons[0])); return `<li><b>${esc(st.name)}</b>${l ? ': ' + esc(typeof l === 'string' ? l : JSON.stringify(l)) : ''}</li>`; }
      return st.t ? `<li><b>${esc(st.name)}</b> was really <b>${esc(atob(st.t))}</b></li>` : '';
    }).join('');
    const back = modal(`
      <div class="modal wide">
        <div>
          <div class="kicker">The Long Game · ${E.START_YEAR} to ${E.LAST_YEAR}</div>
          <h2>Your life in money: ${esc(sc.tier)}</h2>
          <div class="stat-row">
            <div class="stat"><span class="label">Net worth today</span><b>${money(sc.netWorth)}</b></div>
            <div class="stat"><span class="label">At 67</span><b>${sc.at67 != null ? money(sc.at67) : '–'}</b></div>
            <div class="stat"><span class="label">Given to charity</span><b>${money(sc.given)}</b></div>
            <div class="stat"><span class="label">vs index fund</span><b class="${cls(vi.diff)}">${vi.diff >= 0 ? '+' : '−'}${money(Math.abs(vi.diff))}</b></div>
          </div>
          <div class="chart-wrap" style="margin-top:12px">${CH.lifeChart(s)}</div>
          <h3 style="margin-top:12px">Report card</h3>
          <table class="holdings"><tbody>${sc.grades.map((g) => `<tr><td><b>${esc(g.key)}</b></td><td class="mono" style="font-size:20px">${g.grade}</td><td style="text-align:left">${esc(g.note)}</td></tr>`).join('')}</tbody></table>
          ${reveal ? `<h3 style="margin-top:12px">${s.mode === 'sandbox' ? 'What was really going on inside your companies' : 'The real companies behind the names'}</h3><ul>${reveal}</ul>` : ''}
          <p class="note" style="margin-top:12px" ${s.mode === 'sandbox' ? 'hidden' : ''}>Being born in 1930 was lucky. Buffett calls it winning the "ovarian lottery": the US and UK markets of 1948 to today were some of the best in history. Future returns may be lower, which makes low costs and good habits matter even more.</p>
          <div class="choices" style="flex-direction:row;flex-wrap:wrap"><button class="btn primary" id="again">Play another life</button><button class="btn" id="close">Close</button></div>
        </div>
      </div>`);
    back.querySelector('#close').onclick = () => closeModal(back);
    back.querySelector('#again').onclick = () => { closeModal(back); save(); s = null; cover(); };
  }

  // Expose a tiny hook for tests and the console.
  window.LongGame = { get state() { return s; }, render, research };
  cover();
})();
