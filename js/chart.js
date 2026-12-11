/*
 * Hand-drawn SVG charts in the newspaper style.
 */
(function (root) {
  'use strict';
  const E = () => root.BW_ENGINE;

  function esc(t) { return String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function short(n) {
    if (n >= 1e6) return '£' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'm';
    if (n >= 1e3) return '£' + Math.round(n / 1e3) + 'k';
    return '£' + Math.round(n);
  }

  // Life chart: your investments vs the index twin, log scale, whole lifetime on the x axis.
  function lifeChart(s, opts) {
    opts = opts || {};
    const W = 760, H = 330, L = 48, R = 12, T = 16, B = 26;
    const months = E().months;
    const m0 = E().monthIndex(E().START_YEAR, 0), m1 = E().monthIndex(E().LAST_YEAR, 11);
    const x = (m) => L + (m - m0) / (m1 - m0) * (W - L - R);
    const lo = 1e3, hi = Math.max(1e7, ...s.history.map((h) => Math.max(h.inv, h.twin, h.nw))) * 1.2;
    const y = (v) => { const c = Math.max(lo, v); return T + (1 - (Math.log10(c) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo))) * (H - T - B); };
    let g = '';
    for (let v = 1e3; v <= hi; v *= 10) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#D8CBAE"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${short(v)}</text>`;
    let xl = '';
    const y0 = E().START_YEAR, y1 = E().LAST_YEAR;
    for (let yr = Math.ceil(y0 / 10) * 10; yr <= y1; yr += 10) { const m = E().monthIndex(yr, 0); xl += `<text x="${x(m)}" y="${H - 8}" text-anchor="middle">${yr}</text>`; }
    // Crash markers that have already happened.
    let marks = '';
    for (const yr of (E().isSandbox() ? [] : E().HISTORY_MARKERS)) {
      const m = E().monthIndex(yr, 0);
      if (m > s.mi) continue;
      marks += `<line x1="${x(m)}" x2="${x(m)}" y1="${T}" y2="${H - B}" stroke="#9E2A1E" stroke-dasharray="2 3" opacity=".6"/><text x="${x(m) + 3}" y="${T + 10}" fill="#9E2A1E">${yr}</text>`;
    }
    // Milestone goal line at £1m.
    const goal = `<line x1="${L}" x2="${W - R}" y1="${y(1e6)}" y2="${y(1e6)}" stroke="#B98B2E" stroke-width="2"/><text x="${W - R - 4}" y="${y(1e6) - 5}" text-anchor="end" fill="#8A6A1F">£1m high net worth</text>`;
    const pts = (key) => s.history.filter((h, i) => i % 2 === 0 || i === s.history.length - 1).map((h) => `${x(h.m).toFixed(1)},${y(h[key]).toFixed(1)}`).join(' ');
    const last = s.history[s.history.length - 1];
    const futureShade = `<rect x="${x(s.mi)}" y="${T}" width="${Math.max(0, W - R - x(s.mi))}" height="${H - T - B}" fill="#EFE5CB" opacity=".55"/>`;
    const label = opts.label || 'Line chart of your investments against the same money in an index fund';
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
      <g font-family="IBM Plex Mono, monospace" font-size="10" fill="#5E5242">${g}${xl}</g>
      ${futureShade}
      <g font-family="IBM Plex Mono, monospace" font-size="10">${marks}</g>
      <g font-family="IBM Plex Mono, monospace" font-size="10">${goal}</g>
      <line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" stroke="#1F1A14"/>
      <polyline fill="none" stroke="#9A4515" stroke-width="2" stroke-dasharray="5 4" points="${pts('twin')}"/>
      <polyline fill="none" stroke="#23395B" stroke-width="3" points="${pts('inv')}"/>
      <circle cx="${x(last.m)}" cy="${y(last.inv)}" r="5" fill="#23395B"/>
    </svg>`;
  }

  // Simple two-line chart for a share against the market (both start at 100).
  function stockChart(series, name) {
    if (!series.length) return '';
    const W = 640, H = 240, L = 44, R = 10, T = 12, B = 24;
    const vals = series.flatMap((p) => [p.v, p.mkt]);
    const lo = Math.min(...vals) * 0.9, hi = Math.max(...vals) * 1.1;
    const logScale = hi / lo > 8;
    const f = logScale ? Math.log10 : (v) => v;
    const y = (v) => T + (1 - (f(v) - f(lo)) / (f(hi) - f(lo))) * (H - T - B);
    const x = (i) => L + i / Math.max(1, series.length - 1) * (W - L - R);
    const line = (k) => series.map((p, i) => `${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`).join(' ');
    let grid = '';
    const ticks = logScale ? [0.25, 0.5, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512] : [0.5, 0.75, 1, 1.5, 2, 3];
    for (const t of ticks) if (t >= lo && t <= hi) grid += `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" stroke="#D8CBAE"/><text x="${L - 6}" y="${y(t) + 4}" text-anchor="end">£${Math.round(t * 100)}</text>`;
    const months = E().months;
    const first = months[series[0].m].slice(0, 4), lastY = months[series[series.length - 1].m].slice(0, 4);
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(name)}: value of £100 invested since ${first}, against the whole market">
      <g font-family="IBM Plex Mono, monospace" font-size="10" fill="#5E5242">${grid}
        <text x="${L}" y="${H - 6}">${first}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${lastY}</text></g>
      <polyline fill="none" stroke="#9A4515" stroke-width="2" stroke-dasharray="5 4" points="${line('mkt')}"/>
      <polyline fill="none" stroke="#23395B" stroke-width="2.5" points="${line('v')}"/>
    </svg>`;
  }

  root.BW_CHART = { lifeChart, stockChart, short };
})(typeof window !== 'undefined' ? window : globalThis);
