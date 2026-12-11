/*
 * Mr Moat: the game's guide. An original cartoon investor in a navy suit,
 * red tie and round glasses. Moods change his brows and mouth.
 */
(function (root) {
  'use strict';

  const MOODS = {
    pleased: { brows: 'M96 104 Q118 88 140 102 M160 102 Q182 88 204 104', mouth: 'M122 188 Q150 214 178 188' },
    warning: { brows: 'M98 98 Q120 104 140 96 M160 96 Q180 104 202 98', mouth: 'M128 198 Q150 186 172 198' },
    thinking: { brows: 'M96 100 Q118 90 140 100 M160 92 Q182 80 204 96', mouth: 'M132 194 L168 190' },
    delighted: { brows: 'M96 98 Q118 80 140 96 M160 96 Q182 80 204 98', mouth: 'M120 184 Q150 226 180 184 Z' }
  };

  function head(mood) {
    const m = MOODS[mood] || MOODS.pleased;
    const mouthFill = mood === 'delighted' ? '#7A2A1A' : 'none';
    return `
      <ellipse cx="70" cy="142" rx="16" ry="22" fill="#EDB993"/><ellipse cx="230" cy="142" rx="16" ry="22" fill="#EDB993"/>
      <ellipse cx="150" cy="138" rx="80" ry="86" fill="#F4CCA8"/>
      <path d="M74 118 Q60 80 92 70 Q86 96 96 112 Z" fill="#F1EDE4" stroke="#CFC6B4" stroke-width="2"/>
      <path d="M226 118 Q240 80 208 70 Q214 96 204 112 Z" fill="#F1EDE4" stroke="#CFC6B4" stroke-width="2"/>
      <path d="M118 58 Q140 44 150 58 Q160 42 184 56" fill="none" stroke="#F1EDE4" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="104" cy="168" rx="14" ry="9" fill="#EE9F8F" opacity=".7"/><ellipse cx="196" cy="168" rx="14" ry="9" fill="#EE9F8F" opacity=".7"/>
      <path d="${m.brows}" fill="none" stroke="#E9E4D8" stroke-width="10" stroke-linecap="round"/>
      <g class="eyes">
        <circle cx="120" cy="136" r="7" fill="#1F1A14"/><circle cx="184" cy="136" r="7" fill="#1F1A14"/>
        <circle cx="123" cy="133" r="2.5" fill="#FFFFFF"/><circle cx="187" cy="133" r="2.5" fill="#FFFFFF"/>
      </g>
      <circle cx="118" cy="134" r="27" fill="#FFFFFF" fill-opacity=".3" stroke="#1F1A14" stroke-width="6"/>
      <circle cx="182" cy="134" r="27" fill="#FFFFFF" fill-opacity=".3" stroke="#1F1A14" stroke-width="6"/>
      <path d="M145 132 Q150 126 155 132" fill="none" stroke="#1F1A14" stroke-width="5"/>
      <path d="M91 130 L74 124 M209 130 L226 124" stroke="#1F1A14" stroke-width="5"/>
      <ellipse cx="150" cy="166" rx="15" ry="13" fill="#EDB08C"/>
      <g class="mouth-open" style="transform-origin:150px 192px"><path d="${m.mouth}" fill="${mouthFill}" stroke="#5A2A1A" stroke-width="5" stroke-linecap="round"/></g>`;
  }

  // Full figure. mood: pleased | warning | thinking | delighted
  function svg(mood, opts) {
    opts = opts || {};
    const label = opts.label || 'Mr Moat, a cartoon investor in a navy suit, red tie and round glasses';
    return `<svg class="moat${opts.className ? ' ' + opts.className : ''}" viewBox="0 0 300 400" role="img" aria-label="${label}">
      <g class="bob">
        <path d="M54 400 Q58 262 150 238 Q242 262 246 400 Z" fill="#23395B"/>
        <path d="M120 244 L150 300 L180 244 Q150 236 120 244 Z" fill="#FFFFFF"/>
        <path d="M142 252 L158 252 L162 262 L156 330 L150 340 L144 330 L138 262 Z" fill="#9E2A1E"/>
        <path d="M142 252 L158 252 L154 264 L146 264 Z" fill="#7A1F16"/>
        <path d="M120 244 L150 300 L132 400 L100 268 Z" fill="#2E4A73"/><path d="M180 244 L150 300 L168 400 L200 268 Z" fill="#2E4A73"/>
        <rect x="104" y="312" width="22" height="6" fill="#F1EDE4"/>
        <g class="arm">
          <path d="M236 330 Q262 292 262 250" fill="none" stroke="#23395B" stroke-width="30" stroke-linecap="round"/>
          <circle cx="262" cy="240" r="17" fill="#F4CCA8"/><rect x="256" y="200" width="11" height="34" rx="5.5" fill="#F4CCA8"/>
        </g>
        ${head(mood)}
      </g>
    </svg>`;
  }

  function face(mood) {
    return `<svg class="moat face" viewBox="50 40 200 200" role="img" aria-label="Mr Moat looking ${mood}">${head(mood)}</svg>`;
  }

  // Trigger the talking and waving animations on any figure inside el.
  function animate(el, kind) {
    const fig = el && el.querySelector('svg.moat');
    if (!fig) return;
    fig.classList.remove('talking', 'waving');
    void fig.getBoundingClientRect();
    fig.classList.add(kind || 'talking');
  }

  // Player avatar for sandbox mode.
  const SKIN = ['#F6D3B3', '#E8B48F', '#C68B62', '#8D5A3B', '#5C3A24'];
  const HAIR = ['#2B1D14', '#6B4226', '#C48A3F', '#E7D3A1', '#B8B8B8', '#A23B2A'];
  const SUIT = ['#23395B', '#2F5D3A', '#5E5242', '#7A3B12', '#1F1A14', '#6B2F5B'];
  function avatar(o) {
    o = Object.assign({ skin: 1, hair: 0, style: 'short', suit: 0, glasses: false, tie: true }, o || {});
    const sk = SKIN[o.skin] || SKIN[1], hr = HAIR[o.hair] || HAIR[0], su = SUIT[o.suit] || SUIT[0];
    const hairShapes = {
      short: `<path d="M72 120 Q66 54 150 48 Q234 54 228 120 Q214 82 150 80 Q86 82 72 120 Z" fill="${hr}"/>`,
      long: `<path d="M66 190 Q52 60 150 46 Q248 60 234 190 L214 190 Q220 96 150 84 Q80 96 86 190 Z" fill="${hr}"/>`,
      curly: `<g fill="${hr}">${[80, 104, 128, 152, 176, 200, 222].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 66 : 76}" r="24"/>`).join('')}<circle cx="72" cy="110" r="18"/><circle cx="228" cy="110" r="18"/></g>`,
      bun: `<path d="M72 120 Q66 58 150 52 Q234 58 228 120 Q214 86 150 84 Q86 86 72 120 Z" fill="${hr}"/><circle cx="150" cy="40" r="26" fill="${hr}"/>`,
      bald: `<path d="M74 118 Q60 84 90 76 Q86 98 96 112 Z M226 118 Q240 84 210 76 Q214 98 204 112 Z" fill="${hr}"/>`
    };
    return `<svg class="moat avatar" viewBox="0 0 300 400" role="img" aria-label="Your character">
      <g class="bob">
        <path d="M54 400 Q58 262 150 238 Q242 262 246 400 Z" fill="${su}"/>
        <path d="M120 244 L150 300 L180 244 Q150 236 120 244 Z" fill="#FFFFFF"/>
        ${o.tie ? '<path d="M142 252 L158 252 L162 262 L156 330 L150 340 L144 330 L138 262 Z" fill="#9E2A1E"/>' : ''}
        <ellipse cx="72" cy="142" rx="14" ry="20" fill="${sk}"/><ellipse cx="228" cy="142" rx="14" ry="20" fill="${sk}"/>
        <ellipse cx="150" cy="140" rx="78" ry="84" fill="${sk}"/>
        ${hairShapes[o.style] || hairShapes.short}
        <path d="M102 108 Q120 100 138 106 M162 106 Q180 100 198 108" fill="none" stroke="${hr}" stroke-width="7" stroke-linecap="round"/>
        <g class="eyes"><circle cx="120" cy="138" r="7" fill="#1F1A14"/><circle cx="180" cy="138" r="7" fill="#1F1A14"/><circle cx="123" cy="135" r="2.5" fill="#fff"/><circle cx="183" cy="135" r="2.5" fill="#fff"/></g>
        ${o.glasses ? '<circle cx="120" cy="138" r="24" fill="none" stroke="#1F1A14" stroke-width="5"/><circle cx="180" cy="138" r="24" fill="none" stroke="#1F1A14" stroke-width="5"/><path d="M144 136 Q150 130 156 136" fill="none" stroke="#1F1A14" stroke-width="4"/>' : ''}
        <ellipse cx="106" cy="170" rx="12" ry="8" fill="#EE9F8F" opacity=".55"/><ellipse cx="194" cy="170" rx="12" ry="8" fill="#EE9F8F" opacity=".55"/>
        <path d="M126 186 Q150 206 174 186" fill="none" stroke="#5A2A1A" stroke-width="5" stroke-linecap="round"/>
      </g></svg>`;
  }

  root.MrMoat = { svg, face, animate, avatar, MOODS, SKIN, HAIR, SUIT };
})(typeof window !== 'undefined' ? window : globalThis);
