/*
 * Achievements for the Buffett-way UK investing game.
 *
 * Plain browser script, no build step. Load it with
 *   <script src="js/achievements.js"></script>
 * and it defines:
 *   window.BUFFETT_ACHIEVEMENTS   the list of achievements (data below)
 *   window.BuffettAchievements    helpers: evaluate(), progress(), iconSVG(), byId(), categories, tiers
 *
 * Each game month the engine builds a plain "stats" object (every key is
 * documented in docs/ACHIEVEMENTS.md) and calls
 *   const fresh = BuffettAchievements.evaluate(stats, unlockedIds);
 * which returns the achievements that have just been earned. Any stat the
 * engine does not supply simply keeps the achievements that need it locked.
 *
 * Money is in pounds. Where it says "real", amounts are in today's pounds
 * (inflation-adjusted), so a 1960s millionaire and a 2020s one are compared fairly.
 */
(function (root) {
  'use strict';

  // ---------- small helpers for writing checks ----------

  // A number or NaN. Any comparison with NaN is false, so a missing stat never unlocks anything.
  function num(x) {
    return typeof x === 'number' && isFinite(x) ? x : NaN;
  }
  function flag(s, name) {
    return !!(s && s.flags && s.flags[name]);
  }
  function inList(list, value) {
    return Array.isArray(list) && list.indexOf(value) !== -1;
  }
  // Net worth in today's pounds when the engine supplies it, otherwise nominal.
  function realNW(s) {
    return isFinite(num(s.realNetWorth)) ? num(s.realNetWorth) : num(s.netWorth);
  }
  function clamp01(x) {
    return isFinite(x) ? Math.max(0, Math.min(1, x)) : 0;
  }
  // Builds "stat >= target" achievements with a progress bar.
  function atLeast(get, target) {
    return {
      check: function (s) { return get(s) >= target; },
      progress: function (s) { return clamp01(get(s) / target); }
    };
  }
  function stat(key) {
    return function (s) { return num(s[key]); };
  }

  // ---------- tiers and categories ----------

  var TIERS = {
    bronze: { label: 'Bronze', colour: '#b0743c', points: 10 },
    silver: { label: 'Silver', colour: '#8f9ba6', points: 25 },
    gold: { label: 'Gold', colour: '#d1a21a', points: 50 },
    legend: { label: 'Legend', colour: '#6a4bb5', points: 100 },
    // Light-hearted "you learned the hard way" badges. They teach by example and are worth 0 points.
    lesson: { label: 'Lesson', colour: '#c2554a', points: 0 }
  };

  var CATEGORIES = {
    start: 'First Steps',
    patience: 'Patience',
    crashes: 'Crashes & Courage',
    index: 'Index & Returns',
    costs: 'Fees & Tax',
    spread: 'Diversification',
    wealth: 'Net Worth',
    habits: 'Buffett Habits',
    history: 'History',
    giving: 'Giving Back',
    fun: 'Just for Fun'
  };

  // ---------- icons ----------
  // Original line-art glyphs on a 64x64 grid, drawn in currentColor.
  // iconSVG() wraps a glyph in a round badge coloured by tier.

  var G = {
    seedling: '<path d="M32 50V30"/><path d="M32 34c0-8-6-13-14-13 0 8 6 13 14 13z"/><path d="M32 30c0-8 6-13 14-13 0 8-6 13-14 13z"/><path d="M22 50h20"/>',
    coin: '<circle cx="32" cy="32" r="16"/><path d="M37 25c-1-2-3-3-5-3-3 0-5 2-5 5v12"/><path d="M24 33h9M24 40h14"/>',
    coins: '<ellipse cx="26" cy="40" rx="10" ry="4"/><path d="M16 40v-6c0 2.2 4.5 4 10 4s10-1.8 10-4v6"/><ellipse cx="38" cy="26" rx="10" ry="4"/><path d="M28 26v6c0 2.2 4.5 4 10 4s10-1.8 10-4v-6"/>',
    piggy: '<path d="M18 34c0-7 6.5-12 15-12 7.5 0 13 4 14.5 9H50v6h-3c-1 2.5-3 4.5-5 5.7V48h-5v-3.2c-1.3.2-2.6.2-4 .2s-2.7 0-4-.2V48h-5v-4.3C20 41.5 18 38 18 34z"/><path d="M30 22l4-5"/><circle cx="41" cy="30" r="1.2" fill="currentColor"/>',
    umbrella: '<path d="M14 32a18 18 0 0 1 36 0z"/><path d="M32 32v12a4 4 0 0 1-8 0"/><path d="M32 14v-2"/>',
    chain_break: '<path d="M27 37l-5 5a6 6 0 0 1-8.5-8.5l5-5a6 6 0 0 1 8.5 0"/><path d="M37 27l5-5a6 6 0 0 1 8.5 8.5l-5 5a6 6 0 0 1-8.5 0"/><path d="M24 20l2 4M20 24l4 2M40 44l-2-4M44 40l-4-2"/>',
    book: '<path d="M32 20c-4-3-9-4-16-4v28c7 0 12 1 16 4 4-3 9-4 16-4V16c-7 0-12 1-16 4z"/><path d="M32 20v28"/>',
    books: '<rect x="14" y="18" width="8" height="30" rx="1"/><rect x="24" y="22" width="8" height="26" rx="1"/><path d="M36 22.5l7.5-2 7 26.5-7.5 2z"/><path d="M14 26h8M24 30h8"/>',
    magnifier: '<circle cx="28" cy="28" r="11"/><path d="M36 36l12 12"/><path d="M23 30l4-4 3 3 4-5"/>',
    cap: '<path d="M10 28l22-10 22 10-22 10z"/><path d="M20 33v8c0 3 5.5 6 12 6s12-3 12-6v-8"/><path d="M50 30v10"/>',
    hourglass: '<path d="M20 14h24M20 50h24"/><path d="M22 14c0 10 10 12 10 18s-10 8-10 18"/><path d="M42 14c0 10-10 12-10 18s10 8 10 18"/><path d="M27 46h10"/>',
    calendar: '<rect x="14" y="18" width="36" height="30" rx="3"/><path d="M14 26h36M22 14v8M42 14v8"/><path d="M24 37l5 5 11-11"/>',
    tree: '<path d="M32 52V36"/><circle cx="32" cy="26" r="12"/><path d="M26 52h12"/><path d="M32 36l-6-6M32 32l5-5"/>',
    sloth: '<path d="M12 16h40"/><path d="M22 16v8M42 16v8"/><ellipse cx="32" cy="34" rx="13" ry="11"/><path d="M26 33c1-1 3-1 4 0M34 33c1-1 3-1 4 0"/><path d="M29 39c2 1.5 4 1.5 6 0"/>',
    zzz: '<path d="M18 22h10L18 34h10"/><path d="M32 32h8l-8 10h8"/><path d="M42 16h6l-6 8h6"/>',
    diamond: '<path d="M20 22h24l8 9-20 21-20-21z"/><path d="M12 31h40M26 22l-4 9 10 21 10-21-4-9"/>',
    storm: '<path d="M20 36a8 8 0 0 1 1-16 11 11 0 0 1 21 2 7 7 0 0 1 2 14z"/><path d="M33 36l-5 8h7l-4 8"/>',
    lighthouse: '<path d="M26 52l3-30h6l3 30z"/><path d="M27 22h10l-2-6h-6z"/><path d="M20 18l-7-2M44 18l7-2M20 22h-6M44 22h6"/><path d="M22 52h20"/><path d="M27.5 36h9"/>',
    dip: '<path d="M12 18l12 18 8-8 8 14 12-4"/><path d="M40 42v-12"/><path d="M35 35l5-5 5 5"/>',
    fire_bucket: '<path d="M20 26h24l-3 22H23z"/><path d="M22 26c0-6 4-10 10-10s10 4 10 10"/><path d="M30 34h4M28 40h8"/>',
    paper: '<path d="M20 12h18l8 8v32H20z"/><path d="M38 12v8h8"/><path d="M25 40l4-6 4 3 6-9"/><path d="M14 46l6-4M14 38l6 2"/>',
    chart_up: '<path d="M14 50h38"/><path d="M14 50V14"/><path d="M18 42l9-9 7 5 14-16"/><path d="M41 22h7v7"/>',
    balance: '<path d="M32 14v34M22 48h20"/><path d="M16 22h32"/><path d="M16 22l-6 12h12zM48 22l-6 12h12z"/><circle cx="32" cy="14" r="2"/>',
    trophy: '<path d="M22 14h20v10a10 10 0 0 1-20 0z"/><path d="M22 18h-6c0 6 3 9 7 10M42 18h6c0 6-3 9-7 10"/><path d="M32 34v8M24 48h16l-2-6H26z"/>',
    pyramid: '<path d="M32 12L12 50h40z"/><path d="M32 12v38"/><circle cx="32" cy="27" r="3"/>',
    handshake: '<path d="M10 30l8-8 8 3 6-3 6 3 8-3 8 8"/><path d="M18 34l10 10c1.5 1.5 3.5 1.5 5 0l11-11"/><path d="M26 25l-4 6c-1 2 1 4 3 3l6-4"/>',
    snowball: '<circle cx="36" cy="38" r="12"/><circle cx="18" cy="44" r="5"/><path d="M8 50h48"/><path d="M31 32l2 2M40 40l2 1M36 46l-1 1"/>',
    rocket: '<path d="M32 12c8 6 10 16 8 26H24c-2-10 0-20 8-26z"/><circle cx="32" cy="26" r="4"/><path d="M24 38l-6 6v4l7-4M40 38l6 6v4l-7-4"/><path d="M29 44h6l-3 7z"/>',
    scissors: '<circle cx="20" cy="42" r="6"/><circle cx="20" cy="22" r="6"/><path d="M25 25l25 15M25 39l25-15"/>',
    ninja: '<circle cx="32" cy="32" r="16"/><path d="M16 30h32v6H16z"/><circle cx="26" cy="33" r="1.5" fill="currentColor"/><circle cx="38" cy="33" r="1.5" fill="currentColor"/><path d="M48 32l8-4M48 34l8 4"/>',
    croupier: '<circle cx="32" cy="34" r="14"/><circle cx="32" cy="34" r="5"/><path d="M32 20v5M32 43v5M18 34h5M41 34h5"/><path d="M24 14h16"/>',
    shield: '<path d="M32 12l16 6v12c0 11-7 18-16 22-9-4-16-11-16-22V18z"/><path d="M25 32l5 5 10-10"/>',
    key: '<circle cx="22" cy="32" r="8"/><path d="M30 32h22M44 32v7M50 32v5"/>',
    jar: '<path d="M22 20h20M24 14h16v6H24z"/><path d="M22 20c-4 4-4 8-4 14v10a6 6 0 0 0 6 6h16a6 6 0 0 0 6-6V34c0-6 0-10-4-14"/><path d="M26 38h12M32 32v12"/>',
    crown: '<path d="M14 44l-2-22 11 9 9-15 9 15 11-9-2 22z"/><path d="M14 50h36"/>',
    nest: '<path d="M12 36c4 10 36 10 40 0"/><path d="M14 36h36"/><ellipse cx="26" cy="31" rx="5" ry="6"/><ellipse cx="38" cy="31" rx="5" ry="6"/><path d="M14 42c8 2 28 2 36 0"/>',
    harvest: '<path d="M32 52V24"/><path d="M32 24c-5-2-7-7-6-12 5 1 8 6 6 12z"/><path d="M32 34c-6 0-10-4-11-9 6 0 10 4 11 9zM32 34c6 0 10-4 11-9-6 0-10 4-11 9z"/><path d="M32 44c-6 0-10-4-11-9 6 0 10 4 11 9zM32 44c6 0 10-4 11-9-6 0-10 4-11 9z"/>',
    pie: '<circle cx="32" cy="32" r="18"/><path d="M32 14v18l15 10M32 32L16 41M32 32l-12-13"/>',
    globe: '<circle cx="32" cy="32" r="18"/><path d="M14 32h36M32 14c-6 5-8 11-8 18s2 13 8 18M32 14c6 5 8 11 8 18s-2 13-8 18"/>',
    basket: '<path d="M12 28h40l-5 22H17z"/><path d="M22 28l6-12M42 28l-6-12"/><path d="M24 34v10M32 34v10M40 34v10"/>',
    eggs: '<path d="M14 44h36l-3 6H17z"/><ellipse cx="22" cy="36" rx="6" ry="8"/><ellipse cx="32" cy="34" rx="6" ry="9"/><ellipse cx="42" cy="36" rx="6" ry="8"/>',
    grid: '<rect x="14" y="14" width="10" height="10" rx="1"/><rect x="27" y="14" width="10" height="10" rx="1"/><rect x="40" y="14" width="10" height="10" rx="1"/><rect x="14" y="27" width="10" height="10" rx="1"/><rect x="27" y="27" width="10" height="10" rx="1"/><rect x="40" y="27" width="10" height="10" rx="1"/><rect x="14" y="40" width="10" height="10" rx="1"/><rect x="27" y="40" width="10" height="10" rx="1"/><rect x="40" y="40" width="10" height="10" rx="1"/>',
    pound: '<path d="M40 20c-1.5-3-4.5-5-8-5-5 0-8 3.5-8 8.5V44"/><path d="M18 32h16"/><path d="M18 46c4 0 6-2 6-6M18 46h26"/>',
    house: '<path d="M14 30l18-15 18 15"/><path d="M19 26v24h26V26"/><path d="M28 50V38h8v12"/>',
    clock: '<circle cx="32" cy="32" r="17"/><path d="M32 22v10l7 5"/>',
    sun: '<circle cx="32" cy="32" r="9"/><path d="M32 12v5M32 47v5M12 32h5M47 32h5M18 18l3.5 3.5M42.5 42.5L46 46M18 46l3.5-3.5M42.5 21.5L46 18"/>',
    anchor: '<circle cx="32" cy="16" r="4"/><path d="M32 20v30"/><path d="M16 36c0 8 7 14 16 14s16-6 16-14"/><path d="M12 38l4-4 4 4M44 38l4-4 4 4M24 26h16"/>',
    circle_target: '<circle cx="32" cy="32" r="18"/><circle cx="32" cy="32" r="10"/><circle cx="32" cy="32" r="3" fill="currentColor"/>',
    earmuffs: '<path d="M18 34a14 14 0 0 1 28 0"/><rect x="12" y="32" width="10" height="14" rx="5"/><rect x="42" y="32" width="10" height="14" rx="5"/><path d="M8 20l4 4M56 20l-4 4M6 28h4M58 28h-4"/>',
    bubble: '<circle cx="30" cy="34" r="14"/><circle cx="46" cy="18" r="5"/><path d="M23 28a8 8 0 0 1 7-6"/><path d="M50 44l4 4M54 40l2 1M46 50l1 3"/>',
    castle: '<path d="M18 50V24h6v4h5v-4h6v4h5v-4h6v26"/><path d="M28 50v-9a4 4 0 0 1 8 0v9"/><path d="M8 54c6-3 12 3 18 0s12-3 18 0 12 3 18 0"/>',
    tag: '<path d="M14 32V16h16l20 20-16 16z"/><circle cx="22" cy="24" r="3"/><path d="M28 38l12-12"/>',
    butt: '<rect x="12" y="30" width="30" height="8" rx="2"/><path d="M42 30h6v8h-6"/><path d="M50 26c2-3 0-5 2-8M54 27c2-3 0-5 2-8"/>',
    heart: '<path d="M32 48S14 37 14 25a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 12-18 23-18 23z"/>',
    gift: '<rect x="14" y="26" width="36" height="24" rx="2"/><path d="M12 20h40v6H12zM32 20v30"/><path d="M32 20c-4-6-12-6-12-1s8 1 12 1c4 0 12 4 12-1s-8-5-12 1"/>',
    cake: '<path d="M14 50h36"/><rect x="16" y="34" width="32" height="16" rx="2"/><path d="M16 40c4 3 8-3 12 0s8-3 12 0 8 3 8 0"/><path d="M26 34v-6M38 34v-6"/><path d="M26 24c-1.5-2 0-4 0-4s1.5 2 0 4zM38 24c-1.5-2 0-4 0-4s1.5 2 0 4z"/>',
    cane: '<path d="M30 52V22a8 8 0 0 1 16 0v3"/><path d="M24 52h12"/>',
    phoenix: '<path d="M12 46l10-10 8 6 8-14 8 4 6-12"/><path d="M46 20l6-2-1 6"/><path d="M12 30l8-6 6 4"/>',
    microphone: '<rect x="26" y="12" width="12" height="22" rx="6"/><path d="M20 30a12 12 0 0 0 24 0"/><path d="M32 42v8M24 50h16"/>',
    clapper: '<rect x="14" y="26" width="36" height="24" rx="2"/><path d="M14 26l3-10 34 6-1 4"/><path d="M24 18l4 6M34 20l4 6"/>',
    dice: '<rect x="14" y="14" width="22" height="22" rx="4"/><rect x="28" y="28" width="22" height="22" rx="4"/><circle cx="21" cy="21" r="1.5" fill="currentColor"/><circle cx="29" cy="29" r="1.5" fill="currentColor"/><circle cx="35" cy="35" r="1.5" fill="currentColor"/><circle cx="43" cy="43" r="1.5" fill="currentColor"/><circle cx="43" cy="35" r="1.5" fill="currentColor"/><circle cx="35" cy="43" r="1.5" fill="currentColor"/>',
    hands: '<path d="M22 50V30l-4-8a2.5 2.5 0 0 1 4-2l6 8"/><path d="M42 50V30l4-8a2.5 2.5 0 0 0-4-2l-6 8"/><path d="M28 28v-12M36 28v-12M28 16a4 4 0 0 1 8 0"/>',
    torch: '<path d="M26 30h12l-3 22h-6z"/><path d="M32 30c-6-4-6-10-2-16 1 4 4 4 4 8 2-2 2-4 2-6 4 6 2 11-4 14z"/>',
    newspaper: '<rect x="12" y="16" width="34" height="34" rx="2"/><path d="M46 24h6v22a4 4 0 0 1-8 0"/><path d="M18 24h22M18 32h10M18 38h10M18 44h10M32 32h8v12h-8z"/>',
    bike: '<circle cx="18" cy="42" r="8"/><circle cx="46" cy="42" r="8"/><path d="M18 42l8-14h14l6 14M26 28l6 14h-6M30 22h6"/>'
  };

  function iconSVG(achievementOrId, opts) {
    var a = typeof achievementOrId === 'string' ? byId(achievementOrId) : achievementOrId;
    if (!a) return '';
    var size = (opts && opts.size) || 64;
    var locked = opts && opts.locked;
    var tier = TIERS[a.tier] || TIERS.bronze;
    var ring = locked ? '#b9b5ac' : tier.colour;
    var face = locked ? '#ebe8e1' : '#fffaf0';
    var ink = locked ? '#9a958b' : '#2b2a28';
    var glyph = locked && a.secret
      ? '<path d="M26 26a6 6 0 1 1 9 5c-2 1-3 2-3 5"/><circle cx="32" cy="43" r="1.5" fill="currentColor"/>'
      : (G[a.icon] || G.coin);
    return '<svg class="ach-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="' + size + '" height="' + size +
      '" role="img" aria-label="' + escapeAttr(a.secret && locked ? 'Secret achievement' : a.name) + '">' +
      '<circle cx="32" cy="32" r="31" fill="' + ring + '"/>' +
      '<circle cx="32" cy="32" r="26" fill="' + face + '"/>' +
      '<g transform="translate(32 32) scale(0.72) translate(-32 -32)" fill="none" stroke="' + ink +
      '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" color="' + ink + '">' + glyph + '</g>' +
      '</svg>';
  }

  function escapeAttr(s) {
    return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  // ---------- the achievements ----------
  // fields: id, name, category, tier, icon, description (shown once earned),
  //   hint (shown while locked), lesson (the idea it teaches), secret (hide until earned),
  //   modes (omit = every mode, or ['sandbox']), needs (stat keys beyond the core set, see docs),
  //   check(view), optional progress(view) 0..1
  // "view" is the engine's stats plus the derived keys that evaluate() keeps in the memo.

  var A = [];
  function add(a, extra) {
    if (extra) for (var k in extra) a[k] = extra[k];
    A.push(a);
  }
  function abs(x) { return Math.abs(num(x)); }

  // First Steps
  add({ id: 'first_investment', name: 'First Investment', category: 'start', tier: 'bronze', icon: 'seedling',
    description: 'You put your first pound to work. Every fortune starts small.',
    hint: 'Invest any amount in an ISA, pension or general account.',
    lesson: 'Owning a fund or a share means owning a piece of real businesses.',
    check: function (v) { return v.investedValue > 0; } });

  add({ id: 'early_bird', name: 'Early Bird', category: 'start', tier: 'bronze', icon: 'clock',
    description: 'You were investing before your 21st birthday. The guide bought his first shares at 11.',
    hint: 'Start investing before age 21.',
    lesson: 'Time in the market is the biggest ingredient in compounding. Starting young is a superpower.',
    check: function (v) { return v.firstInvestAge < 21; } });

  add({ id: 'rainy_day', name: 'Rainy Day Fund', category: 'start', tier: 'bronze', icon: 'umbrella',
    description: 'You hold six months of spending in cash, so a surprise bill never forces you to sell.',
    hint: 'Keep 6 months of expenses in cash.',
    lesson: 'Cash on hand means you are never a forced seller at the worst moment.',
    check: function (v) { return num(v.emergencyMonths) >= 6; },
    progress: function (v) { return clamp01(num(v.emergencyMonths) / 6); } });

  add({ id: 'debt_free', name: 'Debt Free', category: 'start', tier: 'silver', icon: 'chain_break',
    description: 'You paid off every penny of debt. That is a guaranteed return no share can promise.',
    hint: 'Get into debt, then clear it completely. (Or better, skip the first part.)',
    lesson: 'Paying off a 23% credit card is like earning 23% risk-free.',
    check: function (v) { return v.hadDebt && num(v.debt) === 0; } });

  add({ id: 'bookworm', name: 'Bookworm', category: 'start', tier: 'bronze', icon: 'book',
    description: 'You learned ten lessons from the fundamentals course.',
    hint: 'Learn 10 lessons.',
    lesson: 'The guide reads for hours every day. Knowledge compounds too.',
    check: function (v) { return v.lessonsCount >= 10; },
    progress: function (v) { return clamp01(v.lessonsCount / 10); } });

  add({ id: 'graduate', name: 'Graduate', category: 'start', tier: 'gold', icon: 'cap',
    description: 'You learned every lesson in the fundamentals course.',
    hint: 'Learn every lesson in the course.',
    lesson: 'Learning is the investment that compounds fastest.',
    check: function (v) { return v.lessonsTotal > 0 && v.lessonsCount >= v.lessonsTotal; },
    progress: function (v) { return clamp01(v.lessonsCount / v.lessonsTotal); } });

  add({ id: 'top_of_class', name: 'Top of the Class', category: 'start', tier: 'silver', icon: 'books',
    description: 'At least 90% right across 10 or more lesson questions.',
    hint: 'Answer 10+ lesson questions with 90% right.',
    lesson: 'Understanding why something works keeps you calm when it seems not to.',
    check: function (v) { return num(v.quizTotal) >= 10 && num(v.quizRight) / num(v.quizTotal) >= 0.9; },
    progress: function (v) { return clamp01(num(v.quizTotal) / 10); } });

  // Patience
  function years(id, name, tier, icon, n, desc, lesson) {
    add({ id: id, name: name, category: 'patience', tier: tier, icon: icon, description: desc,
      hint: 'Stay invested for ' + n + ' years.', lesson: lesson,
      check: function (v) { return v.yearsInvested >= n; },
      progress: function (v) { return clamp01(v.yearsInvested / n); } });
  }
  years('five_year_plan', 'Five-Year Plan', 'bronze', 'hourglass', 5,
    'Five years invested without giving up.',
    'If you would not own it for five years, think twice about owning it for five minutes.');
  years('decade_club', 'Decade Club', 'silver', 'calendar', 10,
    'Ten years invested. The snowball is rolling.',
    'Over any ten-year stretch, the stock market has usually beaten cash.');
  years('quarter_century', 'Quarter Century', 'gold', 'tree', 25,
    'Twenty-five years invested. Some people plant trees they will sit under.',
    'The longer you stay invested, the more the bad years are outweighed by the good.');
  years('half_century', 'Half-Century Holder', 'legend', 'sloth', 50,
    'Fifty years invested. This is what forever looks like.',
    'The ideal holding period for a wonderful business can be forever.');

  // Crashes & Courage
  add({ id: 'diamond_grip', name: 'Diamond Grip', category: 'crashes', tier: 'silver', icon: 'diamond',
    description: 'The market crashed and you did not sell. It recovered, and so did you.',
    hint: 'Hold on through a market crash without selling.',
    lesson: 'A falling price does not mean a worse business. Volatility is not the same as risk.',
    check: function (v) { return num(v.heldCrashes) >= 1; } });

  add({ id: 'storm_chaser', name: 'Storm Chaser', category: 'crashes', tier: 'gold', icon: 'lighthouse',
    description: 'You held steady through three separate crashes.',
    hint: 'Hold on through 3 crashes.',
    lesson: 'Crashes come every decade or so. Long-term investors expect them and plan for them.',
  }, atLeast(stat('heldCrashes'), 3));

  add({ id: 'iron_nerves', name: 'Nerves of Steel', category: 'crashes', tier: 'legend', icon: 'anchor',
    description: 'Five crashes held through, and not one panic sale in your whole life.',
    hint: 'Hold through 5 crashes without ever panic selling.',
    lesson: 'Temperament matters more than intellect in investing.',
    check: function (v) { return num(v.heldCrashes) >= 5 && num(v.panicSells) === 0; },
    progress: function (v) { return num(v.panicSells) > 0 ? 0 : clamp01(num(v.heldCrashes) / 5); } });

  add({ id: 'fearless', name: 'Fearful? Not Me', category: 'crashes', tier: 'silver', icon: 'dip',
    description: 'You bought more while prices were down and the headlines were grim.',
    hint: 'Buy more during a crash.',
    lesson: 'Be greedy when others are fearful: bad news often brings the best prices.',
    check: function (v) { return num(v.boughtDips) >= 1; } });

  add({ id: 'crisis_buyer', name: 'Crisis Buyer', category: 'crashes', tier: 'gold', icon: 'fire_bucket',
    description: 'You bought into three different crashes. Panics became your opportunities.',
    hint: 'Buy more during 3 crashes.',
    lesson: 'Keep some cash ready, so a panic becomes an opportunity instead of a disaster.',
  }, atLeast(stat('boughtDips'), 3));

  add({ id: 'paper_hands', name: 'Paper Hands', category: 'crashes', tier: 'lesson', icon: 'paper', secret: true,
    description: 'You sold in a panic. History says prices recovered without you. Next time, hold on.',
    hint: 'Some lessons are learned the hard way.',
    lesson: 'Selling in a panic locks in the loss and misses the recovery.',
    check: function (v) { return num(v.panicSells) >= 1; } });

  add({ id: 'comeback_kid', name: 'Comeback Kid', category: 'crashes', tier: 'gold', icon: 'phoenix',
    description: 'Your net worth fell by a third and then climbed back to a new high.',
    hint: 'Recover to a new high after your net worth falls by a third.',
    lesson: 'Recoveries are only possible for those still invested.',
    check: function (v) { return v.comebacks >= 1; } });

  // History: derived by evaluate() from the year and panic sales (no extra stats needed)
  var ERAS = [
    { id: 'era_1973', era: 'crash1973', from: 1973, to: 1975, name: 'Survived the 1973-74 Crash', icon: 'storm',
      desc: 'You stayed invested through the oil shock and the 1973-74 bear market, one of the worst of the century.',
      lesson: 'Even the deepest bear market of the post-war era was followed by a strong recovery.' },
    { id: 'era_1987', era: 'crash1987', from: 1987, to: 1988, name: 'Survived Black Monday', icon: 'newspaper',
      desc: 'You stayed invested through Black Monday in October 1987, when shares fell over 20% in a single day.',
      lesson: 'One-day panics feel enormous and look tiny on a 30-year chart.' },
    { id: 'era_2000', era: 'dotcom2000', from: 2000, to: 2003, name: 'Survived the Dot-com Bust', icon: 'bubble',
      desc: 'You stayed invested through the 2000 to 2002 dot-com bust.',
      lesson: 'Bubbles burst. Diversified, sensibly priced portfolios recover.' },
    { id: 'era_2008', era: 'gfc2008', from: 2008, to: 2010, name: 'Survived the Financial Crisis', icon: 'storm',
      desc: 'You stayed invested through the 2008 financial crisis, when banks failed and markets roughly halved.',
      lesson: 'Panics create the bargains that build the next decade\'s fortunes.' },
    { id: 'era_2020', era: 'covid2020', from: 2020, to: 2021, name: 'Survived the Pandemic Crash', icon: 'lighthouse',
      desc: 'You stayed invested through the 2020 pandemic crash and its rapid rebound.',
      lesson: 'Some of the best days in the market come right after the worst ones.' }
  ];
  ERAS.forEach(function (e) {
    add({ id: e.id, name: e.name, category: 'history', tier: 'silver', icon: e.icon, modes: ['story'],
      description: e.desc, hint: 'Stay invested from ' + e.from + ' to ' + e.to + ' without panic selling.', lesson: e.lesson,
      check: function (v) { return inList(v.erasHeldThrough, e.era); } });
  });

  add({ id: 'present_day', name: 'Back to the Present', category: 'history', tier: 'gold', icon: 'clapper', modes: ['story'],
    description: 'You played all the way to the present day.',
    hint: 'Reach the present day.',
    lesson: 'Nearly eighty years of crashes, wars and panics, and the long-term direction was up.',
    check: function (v) { return num(v.year) >= LAST_YEAR; } });

  add({ id: 'never_flinched', name: 'Never Flinched', category: 'history', tier: 'legend', icon: 'shield', modes: ['story'],
    description: 'You reached the present day without a single panic sale.',
    hint: 'Reach the present day with no panic sales.',
    lesson: 'The investor\'s chief problem, and even his worst enemy, is likely to be himself.',
    check: function (v) { return num(v.year) >= LAST_YEAR && num(v.panicSells) === 0 && v.investedValue > 0; } });

  // Index & Returns
  add({ id: 'keeping_pace', name: 'Keeping Pace', category: 'index', tier: 'silver', icon: 'balance',
    description: 'After ten years your money has done at least 95% as well as a plain tracker would have.',
    hint: 'Stay within touching distance of the tracker for 10+ years.',
    lesson: 'Simply matching the market beats most professional fund managers after fees.',
    check: function (v) {
      return v.yearsInvested >= 10 && (1 + num(v.portfolioReturnSinceStart)) >= 0.95 * (1 + num(v.indexReturnSinceStart));
    },
    progress: function (v) { return clamp01(v.yearsInvested / 10); } });

  add({ id: 'beat_market', name: 'Beat the Market', category: 'index', tier: 'gold', icon: 'trophy',
    description: 'After ten years you are ahead of what a plain tracker would have made. Most professionals cannot do that.',
    hint: 'Beat the tracker over 10+ years.',
    lesson: 'Beating the market takes patience, research and very few mistakes.',
    check: function (v) { return v.yearsInvested >= 10 && num(v.portfolioReturnSinceStart) > num(v.indexReturnSinceStart); } });

  add({ id: 'oracle', name: 'Oracle in the Making', category: 'index', tier: 'legend', icon: 'pyramid',
    description: 'After 25 years your money is worth at least half as much again as the tracker would be. Legendary.',
    hint: 'Beat the tracker by 50% over 25+ years.',
    lesson: 'A small edge, kept for decades, becomes an enormous difference.',
    check: function (v) {
      return v.yearsInvested >= 25 && (1 + num(v.portfolioReturnSinceStart)) >= 1.5 * (1 + num(v.indexReturnSinceStart));
    },
    progress: function (v) { return clamp01(v.yearsInvested / 25); } });

  add({ id: 'rule_of_72', name: 'Rule of 72', category: 'index', tier: 'silver', icon: 'chart_up',
    description: 'Your money has doubled. Growth now outweighs everything you paid in.',
    hint: 'Make a 100% return on what you put in.',
    lesson: 'Divide 72 by your yearly return to see how many years it takes to double. At 8%, it is 9 years.',
  }, atLeast(stat('portfolioReturnSinceStart'), 1));

  add({ id: 'snowball', name: 'Snowball', category: 'index', tier: 'legend', icon: 'snowball',
    description: 'Your investments are worth ten times what you put in.',
    hint: 'Make a 900% return on what you put in (10x).',
    lesson: 'Life is like a snowball. Find wet snow and a really long hill.',
  }, atLeast(stat('portfolioReturnSinceStart'), 9));

  add({ id: 'rule_one', name: 'Rule Number One', category: 'index', tier: 'gold', icon: 'shield',
    description: 'Twenty years invested and your portfolio never fell more than 25% from a high.',
    hint: 'Invest for 20 years without a fall bigger than 25%.',
    lesson: 'Rule one: don\'t lose money. Rule two: don\'t forget rule one. A sensible mix limits the big falls.',
    check: function (v) { return v.yearsInvested >= 20 && abs(v.maxDrawdownHeld) < 0.25; } });

  add({ id: 'index_fan', name: 'Index Fan', category: 'index', tier: 'bronze', icon: 'grid', needs: ['trackerValue'],
    description: 'You own a low-cost tracker, and with it a slice of every big company in the market.',
    hint: 'Own a low-cost index tracker.',
    lesson: 'For most people, a cheap index fund held for life is the best investment there is.',
    check: function (v) { return num(v.trackerValue) > 0; } });

  // Fees & Tax
  add({ id: 'penny_pincher', name: 'Penny Pincher', category: 'costs', tier: 'bronze', icon: 'scissors',
    description: 'Your average yearly fee is 0.25% or less on £10,000 or more.',
    hint: 'Keep average fees at or under 0.25% with £10k+ invested.',
    lesson: 'Every 1% in fees can cost a quarter of your final pot over 30 years.',
    check: function (v) { return v.investedValue >= 10000 && num(v.avgFeePct) <= 0.0025; } });

  add({ id: 'fee_ninja', name: 'Fee Ninja', category: 'costs', tier: 'silver', icon: 'ninja',
    description: 'Ten years in a row with average fees around 0.1%, the cost of a plain tracker.',
    hint: 'Keep fees at about 0.1% for 10 years running.',
    lesson: 'Costs are certain, returns are not. Cut what you can control.',
    check: function (v) { return v.lowFeeStreak >= 10; },
    progress: function (v) { return clamp01(v.lowFeeStreak / 10); } });

  add({ id: 'croupier', name: 'The Croupier\'s Friend', category: 'costs', tier: 'lesson', icon: 'croupier', secret: true,
    description: 'You have paid over £50,000 in fund fees. The house always wins.',
    hint: 'Some lessons are learned the hard way.',
    lesson: 'Expensive funds quietly transfer your wealth to someone else.',
    check: function (v) { return num(v.feesPaidTotal) >= 50000; } });

  add({ id: 'tax_shelter', name: 'Tax Shelter', category: 'costs', tier: 'bronze', icon: 'key',
    description: 'You opened an ISA. Gains and dividends inside it are tax-free for life.',
    hint: 'Put money into a Stocks and Shares ISA.',
    lesson: 'Use your tax wrappers before investing anywhere else.',
    check: function (v) { return num(v.isaValue) > 0; } });

  add({ id: 'full_allowance', name: 'Full Allowance', category: 'costs', tier: 'silver', icon: 'jar',
    description: 'You used your whole £20,000 ISA allowance in a single tax year.',
    hint: 'Max out your ISA allowance in one year.',
    lesson: 'Unused ISA allowance is lost forever at the end of each tax year (5 April).',
    check: function (v) { return v.isaMaxedYears >= 1; } });

  add({ id: 'allowance_habit', name: 'Allowance Habit', category: 'costs', tier: 'gold', icon: 'calendar',
    description: 'You maxed your ISA five years in a row.',
    hint: 'Max your ISA 5 years running.',
    lesson: 'Habits beat willpower. Automate the contribution and forget about it.',
    check: function (v) { return v.isaMaxedStreak >= 5; },
    progress: function (v) { return clamp01(v.isaMaxedStreak / 5); } });

  add({ id: 'isa_millionaire', name: 'ISA Millionaire', category: 'costs', tier: 'legend', icon: 'crown',
    description: 'Your ISA alone is worth £1 million, every penny of it free from UK tax.',
    hint: 'Grow your ISA to £1,000,000.',
    lesson: 'Steady contributions plus decades of compounding, sheltered from tax, can build a fortune.',
  }, atLeast(stat('isaValue'), 1e6));

  add({ id: 'future_you', name: 'Future You Says Thanks', category: 'costs', tier: 'silver', icon: 'nest',
    description: 'Your pension pot passed £100,000. Tax relief helped you get there.',
    hint: 'Grow your pension to £100,000.',
    lesson: 'Pension tax relief is free money, especially with an employer match.',
  }, atLeast(stat('pensionValue'), 1e5));

  add({ id: 'pension_millionaire', name: 'Pension Millionaire', category: 'costs', tier: 'gold', icon: 'cane',
    description: 'Your pension pot passed £1 million.',
    hint: 'Grow your pension to £1,000,000.',
    lesson: 'Small monthly contributions from your twenties can become a seven-figure pension.',
  }, atLeast(stat('pensionValue'), 1e6));

  add({ id: 'wrapper_wise', name: 'Wrapper Wise', category: 'costs', tier: 'silver', icon: 'umbrella',
    description: 'With £50,000+ invested, at least 90% of it sits inside an ISA or pension.',
    hint: 'Keep 90% of £50k+ inside ISAs and pensions.',
    lesson: 'Tax wrappers stop the taxman taking a slice of your compounding every year.',
    check: function (v) {
      return v.investedValue >= 50000 && (num(v.isaValue) + num(v.pensionValue)) >= 0.9 * v.investedValue;
    } });

  // Diversification
  add({ id: 'basket_case', name: 'Basket Case', category: 'spread', tier: 'bronze', icon: 'basket',
    description: 'You own 10 holdings across at least 5 sectors.',
    hint: 'Own 10+ holdings in 5+ sectors.',
    lesson: 'Spreading money across businesses means one failure cannot sink you.',
    check: function (v) { return num(v.holdingsCount) >= 10 && num(v.sectorsCount) >= 5; } });

  add({ id: 'well_spread', name: 'Spread Thin, Sleep Well', category: 'spread', tier: 'silver', icon: 'pie',
    description: 'You own 20 holdings across 8 or more sectors.',
    hint: 'Own 20+ holdings in 8+ sectors.',
    lesson: 'Diversification protects you from the mistakes you will inevitably make.',
    check: function (v) { return num(v.holdingsCount) >= 20 && num(v.sectorsCount) >= 8; } });

  add({ id: 'all_eggs', name: 'All Eggs, One Basket', category: 'spread', tier: 'lesson', icon: 'eggs', secret: true,
    needs: ['largestHoldingPct'],
    description: 'Over 80% of a £10,000+ portfolio sits in one company. Bold. Possibly too bold.',
    hint: 'Some lessons are learned the hard way.',
    lesson: 'Concentration only works if you truly understand the business. Most people are better off spread out.',
    check: function (v) { return v.investedValue >= 10000 && num(v.largestHoldingPct) >= 0.8; } });

  // Net Worth (today's pounds)
  function worth(id, name, tier, icon, amount, label, desc, lesson) {
    add({ id: id, name: name, category: 'wealth', tier: tier, icon: icon,
      description: desc, hint: 'Reach a net worth of ' + label + '.', lesson: lesson,
      check: function (v) { return num(v.netWorth) >= amount; },
      progress: function (v) { return clamp01(num(v.netWorth) / amount); } });
  }
  worth('nw_10k', 'Five Figures', 'bronze', 'piggy', 1e4, '£10,000',
    'Your net worth passed £10,000.', 'The first £10k is the hardest. After that, growth starts to help.');
  worth('nw_100k', 'Six Figures', 'silver', 'coins', 1e5, '£100,000',
    'Your net worth passed £100,000.', 'At £100k, a 7% year earns you £7,000 without lifting a finger.');
  worth('nw_250k', 'Comfortable', 'silver', 'house', 2.5e5, '£250,000',
    'Your net worth passed £250,000, where UK rules start to treat you as a high net worth investor.',
    'Wealth gives you choices. Use them to avoid being forced into bad decisions.');
  worth('nw_1m', 'Millionaire', 'gold', 'pound', 1e6, '£1 million',
    'You are a millionaire in today\'s money.', 'Most millionaires got there slowly, through saving and compounding.');
  worth('nw_5m', 'Very High Net Worth', 'gold', 'castle', 5e6, '£5 million',
    'Your net worth passed £5 million.', 'Protect what you have built: avoid leverage and permanent losses.');
  worth('nw_25m', 'Ultra High Net Worth', 'legend', 'crown', 2.5e7, '£25 million',
    'Your net worth passed £25 million. You are in rare company.', 'At this scale, temperament matters more than cleverness.');
  worth('nw_100m', 'Centimillionaire', 'legend', 'rocket', 1e8, '£100 million',
    'Your net worth passed £100 million. Very few investors in history get here.',
    'The last decades of compounding create most of the wealth. The guide made most of his after 60.');

  add({ id: 'millionaire_40', name: 'Ahead of Schedule', category: 'wealth', tier: 'legend', icon: 'rocket',
    description: 'You became a millionaire by 40. The guide did it at 32.',
    hint: 'Reach £1 million by age 40.',
    lesson: 'An early start and a high savings rate are the fastest route to seven figures.',
    check: function (v) { return num(v.age) <= 40 && num(v.netWorth) >= 1e6; } });

  add({ id: 'millionaire_55', name: 'Millionaire Before Retirement', category: 'wealth', tier: 'gold', icon: 'cake',
    description: 'You reached £1 million before your 55th birthday.',
    hint: 'Reach £1 million by age 55.',
    lesson: 'Steady saving into index funds from your twenties can get an ordinary earner here.',
    check: function (v) { return num(v.age) <= 55 && num(v.netWorth) >= 1e6; } });

  add({ id: 'retired_early', name: 'Work Optional', category: 'wealth', tier: 'gold', icon: 'sun',
    description: 'You retired before 60 because your investments could pay the bills.',
    hint: 'Retire before age 60.',
    lesson: 'Financial independence is about the gap between what you earn and what you spend.',
    check: function (v) { return !!v.retired && num(v.age) < 60; } });

  add({ id: 'debt_free_millionaire', name: 'No Borrowed Money', category: 'wealth', tier: 'gold', icon: 'anchor',
    description: 'You are a millionaire with no debt at all.',
    hint: 'Reach £1 million with zero debt.',
    lesson: 'Leverage can wipe you out in one bad year. Smart people do not need it to get rich.',
    check: function (v) { return num(v.netWorth) >= 1e6 && num(v.debt) === 0; } });

  // Buffett Habits
  add({ id: 'tune_out', name: 'Tune Out the Noise', category: 'habits', tier: 'silver', icon: 'earmuffs',
    description: 'You reached 50 without ever chasing a hot tip.',
    hint: 'Reach age 50 without buying on hype.',
    lesson: 'A tip from a stranger is not research.',
    check: function (v) { return num(v.age) >= 50 && num(v.hypeBuys) === 0; } });

  add({ id: 'hype_lesson', name: 'Caught the Hype', category: 'habits', tier: 'lesson', icon: 'bubble', secret: true,
    description: 'You bought something because everyone was talking about it. Exciting stories make expensive shares.',
    hint: 'Some lessons are learned the hard way.',
    lesson: 'Price is what you pay, value is what you get.',
    check: function (v) { return num(v.hypeBuys) >= 1; } });

  add({ id: 'scam_lesson', name: 'Too Good to Be True', category: 'habits', tier: 'lesson', icon: 'dice', secret: true,
    description: 'You fell for a scam. Guaranteed high returns never are.',
    hint: 'Some lessons are learned the hard way.',
    lesson: 'If you do not understand how it makes money, do not hand it yours. Check the FCA register first.',
    check: function (v) { return num(v.scammed) >= 1; } });

  add({ id: 'scam_proof', name: 'Scam-Proof', category: 'habits', tier: 'silver', icon: 'shield',
    description: 'You reached 70 without ever falling for a scam.',
    hint: 'Reach age 70 without being scammed.',
    lesson: 'The best defence against fraud is refusing what you do not understand.',
    check: function (v) { return num(v.age) >= 70 && num(v.scammed) === 0; } });

  // Sandbox mode: picking individual (fictional) companies
  add({ id: 'homework', name: 'Homework Done', category: 'habits', tier: 'bronze', icon: 'magnifier', modes: ['sandbox'],
    needs: ['companiesResearched'],
    description: 'You researched 10 different companies before deciding what to own.',
    hint: 'Open the research page for 10 companies.',
    lesson: 'Know what you own and why you own it.',
  }, atLeast(stat('companiesResearched'), 10));

  add({ id: 'moat_spotter', name: 'Moat Spotter', category: 'habits', tier: 'silver', icon: 'castle', modes: ['sandbox'],
    needs: ['wideMoatHoldings'],
    description: 'You own five companies with a wide moat: brands, networks or costs rivals cannot copy.',
    hint: 'Own 5 wide-moat companies at once.',
    lesson: 'A durable competitive advantage protects profits the way a moat protects a castle.',
  }, atLeast(stat('wideMoatHoldings'), 5));

  add({ id: 'margin_of_safety', name: 'Margin of Safety', category: 'habits', tier: 'silver', icon: 'tag', modes: ['sandbox'],
    needs: ['marginOfSafetyBuys'],
    description: 'You bought a company at least 30% below your estimate of its true value.',
    hint: 'Buy a company 30%+ below its estimated value.',
    lesson: 'Buying well below value leaves room for your estimates to be wrong.',
    check: function (v) { return num(v.marginOfSafetyBuys) >= 1; } });

  add({ id: 'cigar_butts', name: 'Cigar Butts', category: 'habits', tier: 'bronze', icon: 'butt', modes: ['sandbox'],
    needs: ['belowBookBuys'],
    description: 'You bought three companies trading below their book value. One last free puff in each.',
    hint: 'Buy 3 companies priced below book value.',
    lesson: 'Cheap can work, but a wonderful company at a fair price usually beats a fair company at a wonderful price.',
  }, atLeast(stat('belowBookBuys'), 3));

  add({ id: 'circle', name: 'Circle of Competence', category: 'habits', tier: 'silver', icon: 'circle_target', modes: ['sandbox'],
    needs: ['totalBuys', 'buysWithoutResearch'],
    description: 'Twenty purchases, and you researched every one before buying.',
    hint: 'Make 20 buys, each after researching the company.',
    lesson: 'Stick to businesses you understand. Knowing the edges of your circle matters more than its size.',
    check: function (v) { return num(v.totalBuys) >= 20 && num(v.buysWithoutResearch) === 0; },
    progress: function (v) { return num(v.buysWithoutResearch) > 0 ? 0 : clamp01(num(v.totalBuys) / 20); } });

  // Giving Back
  add({ id: 'give_forward', name: 'Give It Forward', category: 'giving', tier: 'bronze', icon: 'heart',
    description: 'You made your first gift to charity.',
    hint: 'Give to charity.',
    lesson: 'Wealth is a tool. Deciding what it is for matters.',
    check: function (v) { return num(v.givenToCharity) > 0; } });

  add({ id: 'gift_aid', name: 'Gift Aid Pro', category: 'giving', tier: 'silver', icon: 'gift',
    description: 'You have given £100,000 to charity, with Gift Aid adding 25p to every pound.',
    hint: 'Give £100,000 to charity.',
    lesson: 'In the UK, Gift Aid adds 25p to every £1 you give.',
  }, atLeast(stat('givenToCharity'), 1e5));

  add({ id: 'the_pledge', name: 'The Pledge', category: 'giving', tier: 'legend', icon: 'hands',
    description: 'You have given away more than half of the most you were ever worth. A true legacy.',
    hint: 'Give away over half of your peak net worth.',
    lesson: 'The greatest investors often end as the greatest givers.',
    check: function (v) { return v.peakNetWorth > 0 && num(v.givenToCharity) > 0.5 * v.peakNetWorth; },
    progress: function (v) { return clamp01(num(v.givenToCharity) / (0.5 * v.peakNetWorth)); } });

  // Just for Fun
  add({ id: 'quiz_whizz', name: 'Quiz Whizz', category: 'fun', tier: 'bronze', icon: 'microphone',
    description: 'Twenty lesson questions answered correctly.',
    hint: 'Get 20 lesson questions right.',
    lesson: 'Every right answer is a mistake you will not make with real money.',
  }, atLeast(stat('quizRight'), 20));

  add({ id: 'happy_retirement', name: 'Gone Fishing', category: 'fun', tier: 'bronze', icon: 'sun',
    description: 'You retired. Your investments are paying you now.',
    hint: 'Retire.',
    lesson: 'Retirement is when compounding pays you back for all those years of patience.',
    check: function (v) { return !!v.retired; } });

  add({ id: 'ninety', name: 'Still Going Strong', category: 'fun', tier: 'gold', icon: 'cane',
    description: 'You are 90 and still investing. The last decades are when compounding really shows off.',
    hint: 'Keep playing to age 90.',
    lesson: 'Most of a lifetime fortune is made late, so staying invested pays.',
    check: function (v) { return num(v.age) >= 90; } });

  add({ id: 'modest_millionaire', name: 'Burgers and Fizzy Pop', category: 'fun', tier: 'bronze', icon: 'coin', secret: true,
    description: 'A millionaire still living on modest means, with no debt and six months of cash. The guide would approve.',
    hint: 'Live modestly as a millionaire.',
    lesson: 'Spending less than you earn, for life, is the quiet engine of every fortune.',
    check: function (v) { return num(v.netWorth) >= 1e6 && num(v.debt) === 0 && num(v.emergencyMonths) >= 6 && !v.retired; } });

  // ---------- derived stats ----------
  // evaluate() keeps a small memo between calls (save it with the game) so streaks,
  // peaks and eras can be worked out from one snapshot a year.

  function newMemo() {
    return { lastYear: null, firstInvestAge: null, yearsInvested: 0, isaMaxedYears: 0, isaMaxedStreak: 0,
      lowFeeStreak: 0, hadDebt: false, peakNetWorth: 0, troughSincePeak: Infinity, comebacks: 0,
      eraStart: {}, erasHeldThrough: [] };
  }

  function derive(s, memo, update) {
    var invested = num(s.isaValue) + num(s.pensionValue) + num(s.giaValue);
    if (!isFinite(invested)) invested = [s.isaValue, s.pensionValue, s.giaValue]
      .reduce(function (t, x) { return t + (isFinite(num(x)) ? num(x) : 0); }, 0);
    var y = num(s.year), nw = num(s.netWorth);

    if (memo && update && isFinite(y) && memo.lastYear !== y) {
      memo.lastYear = y;
      if (invested > 0) {
        if (memo.firstInvestAge === null && isFinite(num(s.age))) memo.firstInvestAge = num(s.age);
        memo.yearsInvested++;
      }
      var maxed = num(s.isaUsedThisYear) >= num(s.isaAllowance) && num(s.isaAllowance) > 0;
      if (maxed) { memo.isaMaxedYears++; memo.isaMaxedStreak++; } else memo.isaMaxedStreak = 0;
      if (invested >= 1000 && num(s.avgFeePct) <= 0.0011) memo.lowFeeStreak++; else memo.lowFeeStreak = 0;
      if (num(s.debt) > 0) memo.hadDebt = true;
      if (isFinite(nw)) {
        if (nw > memo.peakNetWorth) {
          if (memo.peakNetWorth > 0 && memo.troughSincePeak <= memo.peakNetWorth * (2 / 3)) memo.comebacks++;
          memo.peakNetWorth = nw; memo.troughSincePeak = nw;
        } else if (nw < memo.troughSincePeak) memo.troughSincePeak = nw;
      }
      ERAS.forEach(function (e) {
        if (y === e.from && invested > 0) memo.eraStart[e.era] = num(s.panicSells) || 0;
        if (y >= e.to && memo.eraStart.hasOwnProperty(e.era) && !inList(memo.erasHeldThrough, e.era)) {
          if ((num(s.panicSells) || 0) === memo.eraStart[e.era] && invested > 0) memo.erasHeldThrough.push(e.era);
          delete memo.eraStart[e.era];
        }
      });
    }

    var lessons = Array.isArray(s.lessonsLearned) ? s.lessonsLearned.length : 0;
    var content = root.BW_CONTENT;
    var lessonsTotal = content && content.LESSONS ? Object.keys(content.LESSONS).length : NaN;
    var m = memo || newMemo();
    var v = {};
    for (var k in s) v[k] = s[k];
    v.investedValue = invested;
    v.lessonsCount = lessons;
    v.lessonsTotal = lessonsTotal;
    v.firstInvestAge = m.firstInvestAge === null ? NaN : m.firstInvestAge;
    v.yearsInvested = m.yearsInvested;
    v.isaMaxedYears = m.isaMaxedYears;
    v.isaMaxedStreak = m.isaMaxedStreak;
    v.lowFeeStreak = m.lowFeeStreak;
    v.hadDebt = m.hadDebt || num(s.debt) > 0;
    v.peakNetWorth = Math.max(m.peakNetWorth, isFinite(nw) ? nw : 0);
    v.comebacks = m.comebacks;
    v.erasHeldThrough = m.erasHeldThrough;
    return v;
  }

  var LAST_YEAR = (function () {
    var M = root.BW_MARKET;
    if (M && M.months && M.months.length) return Number(String(M.months[M.months.length - 1]).slice(0, 4));
    return 2026;
  })();

  // ---------- engine helpers ----------

  var INDEX = {};
  A.forEach(function (a) {
    if (INDEX[a.id]) throw new Error('Duplicate achievement id: ' + a.id);
    if (!TIERS[a.tier]) throw new Error('Unknown tier on ' + a.id);
    if (!CATEGORIES[a.category]) throw new Error('Unknown category on ' + a.id);
    if (!G[a.icon]) throw new Error('Unknown icon on ' + a.id);
    a.points = TIERS[a.tier].points;
    INDEX[a.id] = a;
  });

  function byId(id) { return INDEX[id] || null; }

  function availableIn(a, mode) {
    return !a.modes || !mode || a.modes.indexOf(mode) !== -1;
  }

  // Call once per game year (calling again in the same year is harmless).
  // Returns the achievements newly earned with this stats snapshot.
  //   stats       the engine's stats object (see docs/ACHIEVEMENTS.md)
  //   unlockedIds array, Set, or object keyed by id, of achievements already earned
  //   memo        a plain object saved with the game; start with {} or BuffettAchievements.newMemo()
  function evaluate(stats, unlockedIds, memo) {
    stats = stats || {};
    if (memo && memo.yearsInvested === undefined) { var fresh0 = newMemo(); for (var k in fresh0) memo[k] = fresh0[k]; }
    var v = derive(stats, memo, true);
    var have = toSet(unlockedIds);
    var fresh = [];
    for (var i = 0; i < A.length; i++) {
      var a = A[i];
      if (have[a.id] || !availableIn(a, stats.mode)) continue;
      var ok = false;
      try { ok = !!a.check(v); } catch (e) { ok = false; }
      if (ok) fresh.push(a);
    }
    return fresh;
  }

  // 0..1 progress for a locked achievement, or null if it has no progress bar. Does not change the memo.
  function progress(id, stats, memo) {
    var a = byId(id);
    if (!a || !a.progress) return null;
    try { return clamp01(a.progress(derive(stats || {}, memo, false))); } catch (e) { return 0; }
  }

  // The achievements to show in the gallery for a mode ('story' or 'sandbox').
  function forMode(mode) {
    return A.filter(function (a) { return availableIn(a, mode); });
  }

  function totalPoints(unlockedIds) {
    var have = toSet(unlockedIds), sum = 0;
    A.forEach(function (a) { if (have[a.id]) sum += a.points; });
    return sum;
  }

  function toSet(x) {
    var o = {};
    if (!x) return o;
    if (Array.isArray(x)) x.forEach(function (id) { o[id] = true; });
    else if (typeof x.forEach === 'function') x.forEach(function (id) { o[id] = true; });
    else for (var k in x) if (x[k]) o[k] = true;
    return o;
  }

  root.BUFFETT_ACHIEVEMENTS = A;
  root.BuffettAchievements = {
    list: A,
    tiers: TIERS,
    categories: CATEGORIES,
    icons: G,
    byId: byId,
    evaluate: evaluate,
    newMemo: newMemo,
    forMode: forMode,
    progress: progress,
    totalPoints: totalPoints,
    iconSVG: iconSVG
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.BuffettAchievements;
})(typeof window !== 'undefined' ? window : globalThis);
