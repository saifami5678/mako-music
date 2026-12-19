/* Mako Music - painter.js
   Nine painted backdrops drawn in code, with gentle motion that follows the music. */
(function (root) {
  const M = (root.Mako = root.Mako || {});
  const LOOK = {
    sky: { top: '#1f78cf', mid: '#63b4ec', low: '#d5f0f5', puff: ['#ffffff', '#d6e8f7', '#9dbfe3'], far: '#86b4d2', hill: ['#a5cf7c', '#6fb262', '#3f8a50'], ground: '#1d5a40', accent: '#ffd348', cloudY: 0.56, clouds: 1.15 },
    rain: { top: '#48697a', mid: '#7c9ba0', low: '#b9ccc4', puff: ['#c9d6d3', '#9fb4b5', '#728d93'], far: '#7d9a9a', hill: ['#6f9480', '#4c7765', '#2f5a4e'], ground: '#1c423d', accent: '#ffc23d', cloudY: 0.3, clouds: 0.8 },
    meadow: { top: '#2789dc', mid: '#7cc6ee', low: '#fbf4d2', puff: ['#ffffff', '#e3eef6', '#afcbe4'], far: '#91bfcf', hill: ['#c0d96e', '#86bf52', '#4f9a45'], ground: '#25623a', accent: '#ffb02e', cloudY: 0.55, clouds: 1.25 },
    forest: { top: '#0d3a3c', mid: '#2c6f5e', low: '#a6cf98', puff: ['#7fb08c', '#5b9377', '#3d7463'], far: '#4f8a72', hill: ['#3f7d5c', '#245c48', '#154338'], ground: '#0c2e2a', accent: '#d3f58a', cloudY: 0, clouds: 0 },
    waltz: { top: '#4b3f94', mid: '#b373a8', low: '#ffc79a', puff: ['#ffe3cf', '#eeb0b0', '#b481b0'], far: '#9a78ae', hill: ['#a97f9b', '#7a5a88', '#543f70'], ground: '#35274f', accent: '#ffd264', cloudY: 0.52, clouds: 0.9 },
    sea: { top: '#3467b4', mid: '#8fa9d6', low: '#ffd5b0', puff: ['#fff2e2', '#f6c4b0', '#a99bc6'], far: '#8e97c4', hill: ['#6c8fc0', '#4a73ab', '#2d5590'], ground: '#1a3d6d', accent: '#ffae73', cloudY: 0.56, clouds: 1.1 },
    town: { top: '#2d93d4', mid: '#83cbe9', low: '#eef8ea', puff: ['#ffffff', '#dfecf4', '#acc9df'], far: '#8dbdc8', hill: ['#9fc77d', '#6dab66', '#458a57'], ground: '#8c3526', accent: '#ffe18a', cloudY: 0.46, clouds: 0.9 },
    dusk: { top: '#3d3478', mid: '#b5598a', low: '#ffb061', puff: ['#ffd9a4', '#ee8f83', '#90508c'], far: '#84508a', hill: ['#6f3f78', '#4c2e65', '#37234f'], ground: '#281c42', accent: '#ffbd55', cloudY: 0.5, clouds: 0.9 },
    lantern: { top: '#081736', mid: '#1b3767', low: '#4d6c9c', puff: ['#3b5788', '#2d4675', '#213862'], far: '#233f6e', hill: ['#1d3660', '#14294d', '#0f2040'], ground: '#0a1730', accent: '#ff9a45', cloudY: 0.4, clouds: 0.5 },
  };
  const TAU = Math.PI * 2;

  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const grad = (g, x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const glow = (g, x, y, r, color, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, color); q.addColorStop(0.45, color + '66'); q.addColorStop(1, color + '00'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
  const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const poly = (g, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  const line = (g, pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };

  // a heap of round puffs: shadow, body, then light from the upper left
  function puffs(g, list, cols, light) {
    for (const [x, y, r] of list) disc(g, x + r * 0.1, y + r * 0.16, r, cols[2]);
    for (const [x, y, r] of list) disc(g, x - r * 0.02, y - r * 0.02, r * 0.95, cols[1]);
    for (const [x, y, r] of list) disc(g, x - r * 0.16 * light, y - r * 0.2, r * 0.76, cols[0]);
  }
  function cumulus(g, x, y, s, cols, r) {
    const list = [], n = 30, ph = r() * 6;
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1, tall = Math.pow(Math.cos(u * 1.35), 1.5) * (0.65 + 0.35 * Math.sin(u * 5 + ph));
      const k = r(); list.push([x + u * s * 0.95 + (r() - 0.5) * s * 0.1, y - tall * s * 0.62 * k, s * (0.12 + 0.13 * (1 - k * 0.5) * (0.5 + tall * 0.6))]);
    }
    list.sort((a, b) => a[1] - b[1]);
    g.save(); g.beginPath(); g.rect(x - s * 2, y - s * 2, s * 4, s * 2.06); g.clip(); puffs(g, list, cols, 1);
    g.globalAlpha = 0.5; g.fillStyle = grad(g, 0, y - s * 0.24, 0, y + s * 0.05, [[0, 'rgba(255,255,255,0)'], [1, cols[2]]]); g.globalCompositeOperation = 'source-atop'; g.fillRect(x - s * 1.4, y - s * 0.24, s * 2.8, s * 0.32); g.restore();
  }
  function ridge(g, w, h, base, amp, seed, color, light) {
    const f = (x) => base + amp * (Math.sin(x * 2.1 + seed) * 0.55 + Math.sin(x * 4.7 + seed * 2.3) * 0.28 + Math.sin(x * 9.1 + seed * 0.7) * 0.08);
    g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 80; i++) g.lineTo((i / 80) * w, h * f((i / 80) * (w / h) * 0.62)); g.lineTo(w, h); g.closePath();
    g.fillStyle = light ? grad(g, 0, h * (base - amp), 0, h * (base + amp * 2.2), [[0, light], [1, color]]) : color; g.fill();
    return (x) => h * f((x / w) * (w / h) * 0.62);
  }
  function tree(g, x, y, s, cols, r) {
    line(g, [[x, y], [x + s * 0.03, y - s * 0.6]], '#5a4632', s * 0.09); const l = [];
    for (let i = 0; i < 13; i++) { const a = r() * TAU, d = Math.sqrt(r()) * s * 0.34; l.push([x + Math.cos(a) * d * 1.1, y - s * 0.85 + Math.sin(a) * d * 0.85, s * (0.15 + 0.09 * r())]); }
    l.sort((a, b) => b[1] - a[1]); puffs(g, l, cols, 1);
  }
  function grass(g, w, h, y, color, r, n, tall) {
    g.strokeStyle = color; g.lineCap = 'round';
    for (let i = 0; i < n; i++) { const x = r() * w, b = y(x) + h * 0.01, t = tall * (0.5 + r()); g.lineWidth = Math.max(1, h * 0.0035); g.beginPath(); g.moveTo(x, b); g.quadraticCurveTo(x + t * 0.1, b - t * 0.6, x + t * (r() - 0.3) * 0.7, b - t); g.stroke(); }
  }
  function house(g, x, y, s, wall, roof, o = {}) {
    const w = s * (o.w || 1), hh = s * (o.h || 0.62);
    poly(g, [[x, y], [x, y - hh], [x + w, y - hh], [x + w, y]], wall); g.fillStyle = 'rgba(60,40,70,.2)'; g.fillRect(x + w * 0.68, y - hh, w * 0.32, hh); g.fillRect(x, y - hh, w, hh * 0.1);
    poly(g, [[x - s * 0.1, y - hh], [x + w * 0.5, y - hh - s * 0.42], [x + w + s * 0.1, y - hh]], roof); poly(g, [[x + w * 0.5, y - hh - s * 0.42], [x + w + s * 0.1, y - hh], [x + w * 0.68, y - hh]], 'rgba(50,20,50,.22)');
    g.fillStyle = o.lit || '#4d6a80'; const n = o.n || 2; for (let i = 0; i < n; i++) { const a = x + w * (0.14 + (i * 0.78) / n); g.fillRect(a, y - hh * 0.72, s * 0.15, s * 0.19); }
    g.fillStyle = '#6d452f'; g.fillRect(x + w * 0.44, y - s * 0.28, s * 0.16, s * 0.28); if (o.chimney) { g.fillStyle = '#a35e46'; g.fillRect(x + w * 0.72, y - hh - s * 0.42, s * 0.11, s * 0.3); }
  }
  function child(g, x, y, s, shirt, o = {}) {
    line(g, [[x - s * 0.06, y], [x - s * 0.05, y - s * 0.3]], '#e7b48e', s * 0.075); line(g, [[x + s * 0.07, y], [x + s * 0.05, y - s * 0.3]], '#e7b48e', s * 0.075);
    poly(g, [[x - s * 0.15, y - s * 0.24], [x - s * 0.1, y - s * 0.66], [x + s * 0.1, y - s * 0.66], [x + s * 0.16, y - s * 0.24]], shirt);
    if (o.wave) line(g, [[x + s * 0.07, y - s * 0.6], [x + s * 0.24, y - s * 0.76], [x + s * 0.27, y - s * 0.98]], o.skin || '#e7b48e', s * 0.065);
    disc(g, x, y - s * 0.79, s * 0.145, o.skin || '#efc29f'); g.fillStyle = o.hair || '#4a3128'; g.beginPath(); g.arc(x, y - s * 0.81, s * 0.16, Math.PI * 0.92, TAU * 1.04); g.fill();
    if (o.hat) { g.fillStyle = o.hat; g.beginPath(); g.ellipse(x, y - s * 0.87, s * 0.27, s * 0.055, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(x, y - s * 0.88, s * 0.14, Math.PI, TAU); g.fill(); }
  }

  // ---------- the painting itself ----------
  function paint(id, w, h) {
    const P = LOOK[id] || LOOK.sky, r = M.rng('paint' + id), u = Math.min(h, w * 0.75);
    const sky = canvas(w, h), drift = canvas(w * 1.6, h), land = canvas(w, h);
    let g = sky.getContext('2d');
    g.fillStyle = grad(g, 0, 0, 0, h * 0.8, [[0, P.top], [0.55, P.mid], [1, P.low]]); g.fillRect(0, 0, w, h);
    if (id === 'sky' || id === 'meadow' || id === 'town') { glow(g, w * 0.1, h * 0.08, u * 0.9, '#ffffff', 0.5); }
    if (id === 'sea' || id === 'dusk') { const x = w * (id === 'sea' ? 0.7 : 0.66), y = h * (id === 'sea' ? 0.55 : 0.57); glow(g, x, y, u * 0.85, '#ffe2a6', 0.85); disc(g, x, y, u * 0.075, '#fff6d8'); }
    if (id === 'waltz') { glow(g, w * 0.25, h * 0.7, u, '#ffdcae', 0.7); for (let i = 0; i < 40; i++) disc(g, r() * w, r() * h * 0.28, 0.6 + r(), 'rgba(255,255,255,.75)'); }
    if (id === 'lantern') {
      for (let i = 0; i < 190; i++) { const y = r() * h * 0.6; disc(g, r() * w, y, (0.4 + r() * 1.2) * Math.max(0.7, h / 600), `rgba(255,255,245,${0.3 + 0.6 * r()})`); }
      glow(g, w * 0.78, h * 0.2, u * 0.45, '#cfe2ff', 0.5); disc(g, w * 0.78, h * 0.2, u * 0.065, '#fdf8e4'); disc(g, w * 0.775, h * 0.21, u * 0.012, '#e9e2c8');
    }
    // clouds live on a wide strip so they can drift
    g = drift.getContext('2d');
    if (P.clouds) {
      const W = w * 1.6; const spots = [[0.1, 0.9], [0.3, 0.5], [0.46, 1.15], [0.68, 0.62], [0.86, 1]];
      spots.forEach(([x, s], i) => { const y = h * (P.cloudY + 0.05 * (r() - 0.5)), size = u * 0.34 * s * P.clouds; for (const o of [-W, 0, W]) if (x * W + o > -size * 2 && x * W + o < W + size * 2) cumulus(g, x * W + o, y, size, P.puff, M.rng(id + 'cloud' + i)); });     // repeated at the edges so the strip has no seam
      g.globalAlpha = 0.5; g.fillStyle = P.puff[0];                       // high brushed streaks
      for (let i = 0; i < 7; i++) { const s = u * (0.1 + 0.14 * r()), x = s + r() * (W - 2 * s), y = h * (0.06 + 0.2 * r()); g.beginPath(); for (let k = 0; k < 4; k++) { const dx = (r() - 0.5) * s * 1.1, dy = (k - 1.5) * s * 0.055, l = s * (0.35 + 0.5 * r()); g.moveTo(x + dx - l, y + dy); g.quadraticCurveTo(x + dx, y + dy - s * 0.06, x + dx + l, y + dy - s * 0.02); g.quadraticCurveTo(x + dx, y + dy + s * 0.03, x + dx - l, y + dy); } g.fill('nonzero'); } g.globalAlpha = 1;
    }
    const T = { P, sky, drift, land, w, h, u, id, horizon: h * 0.66 };
    g = land.getContext('2d'); DRAW[id](g, w, h, u, P, r, T);
    return T;
  }

  const front = (g, w, h, P, r, opt = {}) => { const y = ridge(g, w, h, opt.y || 0.95, opt.amp ?? 0.02, opt.seed || 3, P.ground, opt.light); grass(g, w, h, y, P.ground, r, Math.round(w / 5), h * 0.045); return y; };
  const water = (g, w, h, y0, a, b, shine, r) => { g.fillStyle = grad(g, 0, y0, 0, h, [[0, a], [1, b]]); g.fillRect(0, y0, w, h - y0); for (let i = 0; i < 90; i++) { const k = r(), y = y0 + (h - y0) * k * k * 0.95, len = (6 + 70 * k) * (w / 900); g.globalAlpha = 0.16 + 0.3 * r(); g.fillStyle = shine; g.fillRect(r() * w, y, len, 0.8 + 2 * k); } g.globalAlpha = 1; };

  const DRAW = {
    sky(g, w, h, u, P, r) {
      ridge(g, w, h, 0.64, 0.035, 1, P.far, '#a9cede'); ridge(g, w, h, 0.69, 0.03, 4, '#7fb7a0', '#a8d3b4'); ridge(g, w, h, 0.75, 0.02, 2, P.hill[1], P.hill[0]);
      for (let i = 0; i < 16; i++) { const x = r() * w, y = h * (0.79 + 0.1 * r()), s = u * (0.05 + 0.07 * r()); g.save(); g.translate(x, y); g.transform(1, 0, -0.5, 0.34, 0, 0); g.fillStyle = r.pick(['#d9dd7c', '#b9d56b', '#8dc467', '#e8d98b', '#7bb85f']); g.fillRect(-s, -s * 0.6, s * 2, s * 1.2); g.strokeStyle = 'rgba(60,110,60,.35)'; g.lineWidth = 1.2; for (let k = -3; k < 4; k++) { g.beginPath(); g.moveTo(k * s * 0.28, -s * 0.6); g.lineTo(k * s * 0.28, s * 0.6); g.stroke(); } g.restore(); }
      g.strokeStyle = '#d7f1f4'; g.lineCap = 'round'; for (const [a, b] of [[u * 0.02, '#9fd5e6'], [u * 0.012, '#e3f7f6']]) { g.lineWidth = a; g.strokeStyle = b; g.beginPath(); g.moveTo(w * 0.62, h * 0.755); g.bezierCurveTo(w * 0.5, h * 0.8, w * 0.72, h * 0.84, w * 0.55, h * 0.97); g.stroke(); }
      for (let i = 0; i < 7; i++) house(g, w * (0.16 + i * 0.038), h * (0.83 + 0.012 * (i % 3)), u * 0.034, '#fff3df', i % 2 ? '#d9604a' : '#c9784a', { n: 1 });
      for (let i = 0; i < 18; i++) tree(g, w * r(), h * (0.86 + 0.07 * r()), u * (0.04 + 0.03 * r()), ['#8dca68', '#5fa854', '#357a48'], r);
      ridge(g, w, h, 0.91, 0.025, 6, '#2f7a4a', '#4f9e55'); front(g, w, h, P, r, { y: 0.965 });
    },
    rain(g, w, h, u, P, r) {
      ridge(g, w, h, 0.5, 0.05, 2, P.far, '#9db5b0'); ridge(g, w, h, 0.6, 0.04, 5, P.hill[1], P.hill[0]);
      for (let i = 0; i < 26; i++) { const x = (i / 25) * w + (r() - 0.5) * u * 0.06, b = h * 0.8, s = u * (0.32 + 0.22 * r()), c = r() < 0.5 ? '#2f5d51' : '#264f47'; poly(g, [[x - s * 0.02, b], [x + s * 0.02, b], [x, b - s]], '#3d3a31'); for (let k = 0; k < 6; k++) { const y = b - s * (0.14 + k * 0.145), q = s * (0.21 - k * 0.029); poly(g, [[x - q, y], [x - q * 0.2, y - s * 0.05], [x, y - s * 0.22], [x + q * 0.25, y - s * 0.05], [x + q, y]], c); poly(g, [[x - q, y], [x - q * 0.35, y - s * 0.06], [x, y - s * 0.22]], 'rgba(150,190,170,.2)'); } }
      g.fillStyle = grad(g, 0, h * 0.79, 0, h, [[0, '#8a9c98'], [1, '#5d7673']]); g.fillRect(0, h * 0.79, w, h * 0.21);
      for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(215,232,228,${0.1 + 0.18 * r()})`; g.beginPath(); g.ellipse(r() * w, h * (0.82 + 0.13 * r()), u * (0.03 + 0.07 * r()), u * 0.008, 0, 0, TAU); g.fill(); }
      const x = w * 0.63, y = h * 0.875; glow(g, x - u * 0.2, y - u * 0.47, u * 0.36, '#ffe9a8', 0.75);
      line(g, [[x - u * 0.2, y], [x - u * 0.2, y - u * 0.5], [x - u * 0.15, y - u * 0.53]], '#39443f', u * 0.011); disc(g, x - u * 0.145, y - u * 0.515, u * 0.02, '#fff3c4');
      line(g, [[x, y], [x, y - u * 0.32]], '#e8e4d6', u * 0.012); disc(g, x, y - u * 0.34, u * 0.052, '#f3efe2'); g.strokeStyle = '#c94a3d'; g.lineWidth = u * 0.011; g.beginPath(); g.arc(x, y - u * 0.34, u * 0.045, 0, TAU); g.stroke(); g.fillStyle = '#35586a'; g.fillRect(x - u * 0.033, y - u * 0.346, u * 0.066, u * 0.013); g.fillStyle = '#f3efe2'; g.fillRect(x - u * 0.036, y - u * 0.25, u * 0.072, u * 0.09); g.fillStyle = '#8aa19b'; for (let k = 0; k < 4; k++) g.fillRect(x - u * 0.026, y - u * (0.235 - k * 0.018), u * 0.052, u * 0.004);
      const c = x + u * 0.17; g.fillStyle = 'rgba(30,50,50,.28)'; g.beginPath(); g.ellipse(c + u * 0.03, y + u * 0.005, u * 0.13, u * 0.013, 0, 0, TAU); g.fill();
      child(g, c, y, u * 0.2, '#e2634c'); line(g, [[c - u * 0.018, y - u * 0.1], [c + u * 0.035, y - u * 0.12], [c + u * 0.04, y - u * 0.3]], '#6b4a33', u * 0.007);
      const ux = c + u * 0.04, uy = y - u * 0.23; g.fillStyle = '#ffc23d'; g.beginPath(); g.arc(ux, uy, u * 0.125, Math.PI, TAU); for (let k = 4; k > 0; k--) g.quadraticCurveTo(ux - u * 0.125 + (k - 0.5) * u * 0.0625, uy - u * 0.022, ux - u * 0.125 + (k - 1) * u * 0.0625, uy); g.fill(); g.fillStyle = 'rgba(190,90,20,.28)'; g.beginPath(); g.arc(ux, uy, u * 0.125, -Math.PI * 0.42, 0); g.lineTo(ux + u * 0.02, uy); g.fill();
      const f = c + u * 0.115; poly(g, [[f - u * 0.03, y], [f - u * 0.02, y - u * 0.075], [f + u * 0.025, y - u * 0.075], [f + u * 0.04, y]], '#d97b3f'); disc(g, f - u * 0.002, y - u * 0.092, u * 0.029, '#e48a4a'); poly(g, [[f - u * 0.027, y - u * 0.105], [f - u * 0.024, y - u * 0.145], [f - u * 0.004, y - u * 0.117]], '#d97b3f'); poly(g, [[f + u * 0.004, y - u * 0.117], [f + u * 0.023, y - u * 0.145], [f + u * 0.027, y - u * 0.105]], '#d97b3f'); disc(g, f - u * 0.012, y - u * 0.083, u * 0.013, '#fbe7cf'); disc(g, f - u * 0.012, y - u * 0.095, u * 0.0035, '#2d2320'); line(g, [[f + u * 0.04, y - u * 0.01], [f + u * 0.075, y - u * 0.022], [f + u * 0.085, y - u * 0.06]], '#d97b3f', u * 0.024); disc(g, f + u * 0.085, y - u * 0.063, u * 0.012, '#fbe7cf');
      front(g, w, h, P, r, { y: 0.965, seed: 8 });
    },
    meadow(g, w, h, u, P, r) {
      ridge(g, w, h, 0.63, 0.04, 7, P.far, '#b8d9d8'); ridge(g, w, h, 0.69, 0.035, 2, '#6fae73', '#a3cf86'); ridge(g, w, h, 0.76, 0.03, 4.4, P.hill[1], P.hill[0]);
      for (let i = 0; i < 12; i++) tree(g, w * (0.02 + 0.96 * r()), h * (0.74 + 0.03 * r()), u * (0.08 + 0.06 * r()), ['#8cc95c', '#5dab4e', '#38803f'], r);
      const y = ridge(g, w, h, 0.83, 0.03, 1.2, P.hill[2], '#93cb57'); const x = w * 0.62, b = y(x) + u * 0.03;
      tree(g, x + u * 0.5, b, u * 0.44, ['#93ce5c', '#5caa4b', '#33793d'], r); house(g, x, b, u * 0.2, '#fff4dd', '#d8553f', { w: 1.35, n: 2, chimney: 1 }); house(g, x - u * 0.1, b + u * 0.01, u * 0.11, '#f5e3c2', '#c77b46', { n: 1 });
      const lx = x - u * 0.52, ly = b + u * 0.01; line(g, [[lx, ly], [lx, ly - u * 0.17]], '#7a5a3c', u * 0.009); line(g, [[lx + u * 0.36, ly], [lx + u * 0.36, ly - u * 0.17]], '#7a5a3c', u * 0.009); g.strokeStyle = '#f7f3e6'; g.lineWidth = u * 0.003; g.beginPath(); g.moveTo(lx, ly - u * 0.16); g.quadraticCurveTo(lx + u * 0.18, ly - u * 0.14, lx + u * 0.36, ly - u * 0.16); g.stroke();
      [['#ffffff', 0.03, 0.08], ['#f7c7b9', 0.12, 0.05], ['#ffffff', 0.18, 0.09], ['#9fc9e8', 0.28, 0.05]].forEach(([c, dx, ww]) => { const a = lx + u * dx, t = ly - u * 0.151; g.fillStyle = c; g.beginPath(); g.moveTo(a, t); g.lineTo(a + u * ww, t + u * 0.003); g.quadraticCurveTo(a + u * (ww + 0.016), t + u * 0.06, a + u * (ww + 0.005), t + u * 0.1); g.quadraticCurveTo(a + u * ww * 0.5, t + u * 0.09, a + u * 0.014, t + u * 0.104); g.closePath(); g.fill(); });
      child(g, lx - u * 0.09, ly + u * 0.02, u * 0.15, '#4d8fd1', { hat: '#f3d07a' });
      for (let i = 0; i < 150; i++) { const fx = r() * w, fy = y(fx) + h * (0.03 + 0.1 * r()); disc(g, fx, fy, u * (0.003 + 0.004 * r()), r.pick(['#fff8dc', '#ffd75e', '#ff9d7a', '#ffffff'])); }
      front(g, w, h, P, r, { y: 0.96, seed: 5 });
    },
    forest(g, w, h, u, P, r) {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, 'rgba(13,58,60,.2)'], [0.65, 'rgba(190,225,160,.35)'], [1, 'rgba(12,46,42,.4)']]); g.fillRect(0, 0, w, h);
      for (let layer = 0; layer < 3; layer++) { const c = ['#4f8a72', '#2f6a56', '#1a4a40'][layer], n = [13, 9, 5][layer]; for (let i = 0; i < n; i++) { const x = ((i + 0.2 + r() * 0.6) / n) * w, t = u * (0.03 + layer * 0.035) * (0.7 + 0.6 * r()), b = h * (0.74 + layer * 0.08); g.fillStyle = c; g.beginPath(); g.moveTo(x - t * 2.2, b); g.quadraticCurveTo(x - t * 0.7, b - h * 0.12, x - t * 0.6, 0); g.lineTo(x + t * 0.6, 0); g.quadraticCurveTo(x + t * 0.75, b - h * 0.14, x + t * 2.4, b); g.fill(); g.fillStyle = 'rgba(200,235,160,.13)'; g.beginPath(); g.moveTo(x - t * 2.2, b); g.quadraticCurveTo(x - t * 0.7, b - h * 0.12, x - t * 0.6, 0); g.lineTo(x - t * 0.25, 0); g.quadraticCurveTo(x - t * 0.3, b - h * 0.1, x - t * 1.2, b); g.fill(); }
        const l = []; for (let i = 0; i < 30; i++) l.push([r() * w, h * (0.02 + 0.1 * r()) - layer * h * 0.02, u * (0.06 + 0.07 * r())]); puffs(g, l, [['#8fc08d', '#6ba37d', '#4f8a72'], ['#5b9a72', '#3f7d62', '#2f6a56'], ['#3b7a5c', '#245c48', '#154338']][layer], 1); ridge(g, w, h, 0.73 + layer * 0.075, 0.018, 3 + layer * 2, c, ['#86b98a', '#4f8f6b', '#2c6450'][layer]); }
      g.globalCompositeOperation = 'screen'; for (let i = 0; i < 5; i++) { const x = w * (0.18 + i * 0.16), k = u * (0.05 + 0.05 * r()); poly(g, [[x, 0], [x + k, 0], [x - u * 0.28 + k * 2.6, h * 0.86], [x - u * 0.28 - k, h * 0.86]], 'rgba(226,245,170,.11)'); } g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#9fd0b4'; g.beginPath(); g.ellipse(w * 0.6, h * 0.9, u * 0.36, u * 0.04, 0, 0, TAU); g.fill(); g.fillStyle = '#d7f0cf'; g.beginPath(); g.ellipse(w * 0.57, h * 0.893, u * 0.22, u * 0.014, 0, 0, TAU); g.fill();
      for (const [dx, s] of [[0.36, 1], [0.415, 0.7], [0.77, 0.85], [0.73, 0.55]]) { const x = w * dx, y = h * 0.905, k = u * 0.05 * s; glow(g, x, y - k, k * 3.6, '#eaffb8', 0.55); g.fillStyle = '#c9e694'; g.beginPath(); g.ellipse(x, y - k * 0.8, k * 0.72, k * 0.86, 0, 0, TAU); g.fill(); g.fillStyle = '#5f9c4c'; g.beginPath(); g.ellipse(x - k * 0.2, y - k * 1.8, k * 0.34, k * 0.14, -0.6, 0, TAU); g.ellipse(x + k * 0.22, y - k * 1.84, k * 0.34, k * 0.14, 0.6, 0, TAU); g.fill(); disc(g, x - k * 0.24, y - k * 0.95, k * 0.075, '#24443a'); disc(g, x + k * 0.22, y - k * 0.95, k * 0.075, '#24443a'); }
      for (let i = 0; i < 26; i++) { const x = r() * w, y = h * (0.9 + 0.07 * r()), k = u * 0.07 * (0.5 + r()); for (let j = -3; j <= 3; j++) { g.strokeStyle = '#1c5344'; g.lineWidth = u * 0.005; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + j * k * 0.2, y - k * 0.9, x + j * k * 0.42, y - k * (0.75 - Math.abs(j) * 0.12)); g.stroke(); } }
      front(g, w, h, P, r, { y: 0.962, seed: 2 });
    },
    waltz(g, w, h, u, P, r) {
      ridge(g, w, h, 0.62, 0.05, 1.5, P.far, '#d9a1b4'); ridge(g, w, h, 0.72, 0.03, 6, P.hill[1], P.hill[0]); const y = ridge(g, w, h, 0.84, 0.035, 3.3, P.hill[2], '#9b739b');
      const x = w * 0.66, b = y(x) - u * 0.02, s = u * 0.2; const box = (dx, dy, ww, hh, rot, wall, roof) => { g.save(); g.translate(x + dx * s, b + dy * s); g.rotate(rot); house(g, (-ww / 2) * s, 0, s * 0.62, wall, roof, { w: ww / 0.62, h: hh / 0.62, n: 2, lit: '#ffdf8e' }); g.restore(); };
      for (const [dx, k] of [[-0.62, 0.3], [0.66, 0.34], [0.05, 0.22]]) { g.save(); g.translate(x + dx * s, b + s * 0.02); disc(g, 0, 0, s * k, '#3b2b45'); disc(g, 0, 0, s * k * 0.78, '#8a5f58'); g.strokeStyle = '#3b2b45'; g.lineWidth = s * 0.05; for (let a = 0; a < 4; a++) { g.beginPath(); g.moveTo(-Math.cos(a * 0.785) * s * k, -Math.sin(a * 0.785) * s * k); g.lineTo(Math.cos(a * 0.785) * s * k, Math.sin(a * 0.785) * s * k); g.stroke(); } g.restore(); }
      box(0.55, -0.25, 0.8, 0.7, 0.05, '#e9c9a8', '#4f6f92'); box(-0.55, -0.22, 0.9, 0.8, -0.06, '#f2d7b4', '#b5504e'); box(0.05, -0.95, 1.05, 0.85, 0.03, '#e6b99a', '#6b4b86'); box(0.28, -2.0, 0.55, 0.6, 0.1, '#f4dfbf', '#c7774a');
      const cx = x - s * 0.02, cy = b - s * 1.42; disc(g, cx, cy, s * 0.23, '#4a3550'); disc(g, cx, cy, s * 0.185, '#fff3d4'); line(g, [[cx, cy], [cx, cy - s * 0.13]], '#4a3550', s * 0.026); line(g, [[cx, cy], [cx + s * 0.09, cy + s * 0.04]], '#4a3550', s * 0.026);
      for (const [dx, dy, q] of [[-0.85, -1.4, 0.5], [0.82, -1.15, 0.42]]) { line(g, [[x + dx * s, b + dy * s], [x + dx * s, b + (dy - q) * s]], '#5b4058', s * 0.1); }
      line(g, [[x + s * 0.35, b - s * 2.95], [x + s * 0.35, b - s * 3.25]], '#4a3550', s * 0.03); poly(g, [[x + s * 0.2, b - s * 3.2], [x + s * 0.52, b - s * 3.28], [x + s * 0.35, b - s * 3.12]], '#4a3550');
      for (let i = 0; i < 130; i++) { const fx = r() * w, fy = y(fx) + h * (0.02 + 0.1 * r()); disc(g, fx, fy, u * (0.003 + 0.004 * r()), r.pick(['#ffd9c2', '#ffb7b2', '#ffe9a8', '#d9a7e0'])); }
      for (let i = 0; i < 9; i++) tree(g, w * r() * 0.46, y(w * 0.2) + h * 0.02 * r(), u * (0.06 + 0.05 * r()), ['#a678a4', '#7d5a8c', '#55406f'], r); front(g, w, h, P, r, { y: 0.962, seed: 4 });
    },
    sea(g, w, h, u, P, r, T) {
      const y = (T.horizon = h * 0.62); for (const [X, H, c] of [[0.42, 0.034, '#a3a6cc'], [0.27, 0.052, '#8b90bd']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, y + 2); for (let i = 0; i <= 48; i++) { const k = i / 48; g.lineTo(k * w * X, y + 1 - u * H * Math.pow(1 - k, 0.7) * (0.86 + 0.1 * Math.sin(k * 9 + X * 20) + 0.05 * Math.sin(k * 23))); } g.lineTo(w * X, y + 2); g.fill(); }
      water(g, w, h, y, '#f3bda6', P.ground, '#fff0d4', r);
      g.globalAlpha = 0.55; for (let i = 0; i < 26; i++) { const k = i / 26, ww = u * (0.05 + 0.13 * k) * (0.6 + 0.8 * r()); g.fillStyle = '#fff1cf'; g.fillRect(w * 0.7 - ww / 2 + (r() - 0.5) * u * 0.04, y + (h - y) * k * 0.8, ww, 1 + 2.6 * k); } g.globalAlpha = 1;
      const ty = h * 0.765; T.rail = ty; line(g, [[0, ty + u * 0.006], [w, ty + u * 0.006]], 'rgba(40,50,95,.65)', u * 0.006); line(g, [[0, ty + u * 0.018], [w, ty + u * 0.018]], 'rgba(40,50,95,.35)', u * 0.004);
      for (let i = 0; i < 7; i++) { const x = w * (0.04 + i * 0.155), t = u * 0.23; line(g, [[x, ty + u * 0.03], [x, ty - t]], '#4b4a78', u * 0.007); line(g, [[x - u * 0.03, ty - t * 0.9], [x + u * 0.03, ty - t * 0.9]], '#4b4a78', u * 0.005); g.strokeStyle = 'rgba(75,74,120,.6)'; g.lineWidth = Math.max(0.7, u * 0.0018); g.beginPath(); g.moveTo(x, ty - t * 0.9); g.quadraticCurveTo(x + w * 0.078, ty - t * 0.74, x + w * 0.155, ty - t * 0.9); g.stroke(); g.globalAlpha = 0.25; line(g, [[x, ty + u * 0.04], [x + u * 0.004, ty + u * 0.2]], '#2d335f', u * 0.007); g.globalAlpha = 1; }
      g.fillStyle = P.ground; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 40; i++) g.lineTo((i / 40) * w, h * (0.968 + 0.006 * Math.sin(i * 1.1))); g.lineTo(w, h); g.fill();
    },
    town(g, w, h, u, P, r, T) {
      const y = (T.horizon = h * 0.6); ridge(g, w, h, 0.585, 0.02, 4, P.far, '#b9d9da'); water(g, w, h, y, '#8fd3e2', '#2f86ad', '#ffffff', r);
      const hill = (x) => h * (0.9 - 0.42 * Math.pow(Math.max(0, (x / w - 0.34) / 0.66), 0.8)); g.fillStyle = grad(g, 0, h * 0.5, 0, h, [[0, '#86bd6e'], [1, '#4f9558']]); g.beginPath(); g.moveTo(w * 0.3, h); for (let i = 0; i <= 40; i++) { const x = w * (0.3 + (0.7 * i) / 40); g.lineTo(x, hill(x)); } g.lineTo(w, h); g.fill();
      const list = []; for (let i = 0; i < 46; i++) { const x = w * (0.4 + 0.58 * r()), k = r(); list.push([x, hill(x) + (h * 0.95 - hill(x)) * k * 0.9 + u * 0.03, u * (0.06 + 0.05 * k)]); } list.sort((a, b) => a[1] - b[1]);
      let tower = false; for (const [x, yy, s] of list) { if (!tower && yy > h * 0.7 && x > w * 0.62 && x < w * 0.8) { tower = true; const t = u * 0.085; g.fillStyle = '#f6e6c8'; g.fillRect(x, yy - t * 4, t, t * 4); g.fillStyle = 'rgba(90,50,60,.2)'; g.fillRect(x + t * 0.65, yy - t * 4, t * 0.35, t * 4); poly(g, [[x - t * 0.15, yy - t * 4], [x + t / 2, yy - t * 5.3], [x + t * 1.15, yy - t * 4]], '#3f7f8c'); disc(g, x + t / 2, yy - t * 3.4, t * 0.33, '#fffdf2'); line(g, [[x + t / 2, yy - t * 3.4], [x + t / 2, yy - t * 3.62]], '#5a4038', t * 0.05); line(g, [[x + t / 2, yy - t * 3.4], [x + t * 0.66, yy - t * 3.36]], '#5a4038', t * 0.05); } house(g, x, yy, s, r.pick(['#fff3dc', '#fbe3c0', '#f9d9c8', '#eef0e2']), r.pick(['#d9553b', '#c9472f', '#e0704a', '#b8452f']), { w: 0.9 + 0.5 * r(), h: 0.6 + 0.35 * r(), n: 2, chimney: r() < 0.4 }); if (r() < 0.35) tree(g, x - s * 0.2, yy + s * 0.05, s * 0.7, ['#8ccb6a', '#58a655', '#357f47'], r); }
      const bx = w * 0.2, by = h * 0.72; poly(g, [[bx - u * 0.05, by], [bx + u * 0.07, by], [bx + u * 0.05, by + u * 0.024], [bx - u * 0.035, by + u * 0.024]], '#b4503c'); poly(g, [[bx, by - u * 0.005], [bx, by - u * 0.15], [bx + u * 0.07, by - u * 0.02]], '#fffaf0'); poly(g, [[bx - u * 0.008, by - u * 0.005], [bx - u * 0.008, by - u * 0.12], [bx - u * 0.045, by - u * 0.012]], '#f2e2c8');
      const wy = h * 0.93; g.fillStyle = '#b0492f'; g.fillRect(0, wy, w, h - wy); g.fillStyle = '#e8d3ae'; g.fillRect(0, wy - u * 0.016, w, u * 0.022); g.strokeStyle = 'rgba(90,25,20,.35)'; g.lineWidth = 1.2; for (let k = 0; k < 3; k++) { const yy = wy + u * (0.02 + k * 0.022); g.beginPath(); g.moveTo(0, yy); g.lineTo(w, yy); g.stroke(); for (let x = (k % 2) * u * 0.03; x < w; x += u * 0.06) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x, yy - u * 0.022); g.stroke(); } }
      const c = w * 0.33, cy = wy - u * 0.014, s = u * 0.15; g.fillStyle = '#35303f'; g.beginPath(); g.ellipse(c, cy - s * 0.3, s * 0.2, s * 0.32, 0, 0, TAU); g.fill(); disc(g, c - s * 0.04, cy - s * 0.68, s * 0.17, '#35303f'); poly(g, [[c - s * 0.2, cy - s * 0.74], [c - s * 0.2, cy - s * 0.98], [c - s * 0.06, cy - s * 0.84]], '#35303f'); poly(g, [[c, cy - s * 0.84], [c + s * 0.12, cy - s * 0.98], [c + s * 0.12, cy - s * 0.74]], '#35303f'); g.strokeStyle = '#35303f'; g.lineWidth = s * 0.08; g.lineCap = 'round'; g.beginPath(); g.moveTo(c + s * 0.15, cy - s * 0.04); g.bezierCurveTo(c + s * 0.6, cy + s * 0.02, c + s * 0.4, cy - s * 0.45, c + s * 0.62, cy - s * 0.5); g.stroke(); line(g, [[c - s * 0.16, cy - s * 0.54], [c + s * 0.1, cy - s * 0.54]], '#e2553c', s * 0.06);
      g.fillStyle = P.ground; g.fillRect(0, h * 0.972, w, h);
    },
    dusk(g, w, h, u, P, r) {
      ridge(g, w, h, 0.6, 0.04, 3, P.far, '#d9748b'); ridge(g, w, h, 0.68, 0.03, 8, P.hill[0], '#a3577f'); for (let i = 0; i < 22; i++) { const x = w * (0.02 + 0.45 * r()), y = h * (0.73 + 0.05 * r()); g.fillStyle = '#3a2755'; g.fillRect(x, y - u * 0.02, u * 0.03, u * 0.03); poly(g, [[x - u * 0.005, y - u * 0.02], [x + u * 0.015, y - u * 0.038], [x + u * 0.035, y - u * 0.02]], '#2f1f49'); g.fillStyle = '#ffd98a'; g.fillRect(x + u * 0.008, y - u * 0.012, u * 0.007, u * 0.009); }
      ridge(g, w, h, 0.78, 0.02, 1, P.hill[1]); const top = (x) => h * (0.94 - 0.2 * Math.exp(-Math.pow((x / w - 0.74) / 0.21, 2))); g.fillStyle = grad(g, 0, h * 0.72, 0, h, [[0, '#4d2d62'], [1, P.ground]]); g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 80; i++) g.lineTo((i / 80) * w, top((i / 80) * w)); g.lineTo(w, h); g.fill();
      const tx = w * 0.82, ty = top(tx) + u * 0.01; line(g, [[tx, ty], [tx - u * 0.01, ty - u * 0.17]], '#23173a', u * 0.026); line(g, [[tx - u * 0.006, ty - u * 0.12], [tx - u * 0.08, ty - u * 0.22]], '#23173a', u * 0.012); line(g, [[tx - u * 0.01, ty - u * 0.14], [tx + u * 0.07, ty - u * 0.24]], '#23173a', u * 0.012); const l = []; for (let i = 0; i < 34; i++) { const a = i * 2.4, d = Math.sqrt(i / 34) * u * 0.15; l.push([tx - u * 0.01 + Math.cos(a) * d * 1.2, ty - u * 0.28 + Math.sin(a) * d * 0.75, u * (0.048 + 0.028 * r())]); } puffs(g, l, ['#8a4670', '#5a3163', '#2e1d48'], 1);
      const cx = w * 0.665; child(g, cx, top(cx) + u * 0.005, u * 0.15, '#2a1b40', { wave: 1, skin: '#3b2650', hair: '#20142f', hat: '#2a1b40' }); g.globalAlpha = 0.8; line(g, [[cx - u * 0.022, top(cx) - u * 0.1], [cx - u * 0.028, top(cx) - u * 0.04]], '#ffb873', u * 0.004); g.globalAlpha = 1;
      for (let i = 0; i < w / 3; i++) { const x = r() * w, b = top(x) + u * 0.004, t = u * 0.03 * (0.4 + r()); line(g, [[x, b], [x + t * 0.35, b - t]], '#3a2353', Math.max(1, u * 0.0028)); } front(g, w, h, P, r, { y: 0.968, seed: 2 });
    },
    lantern(g, w, h, u, P, r, T) {
      ridge(g, w, h, 0.56, 0.05, 2, P.far); ridge(g, w, h, 0.62, 0.03, 6, P.hill[0]); const y = (T.horizon = h * 0.69);
      for (let i = 0; i < 24; i++) { const x = w * (i / 24 + 0.02 * r()), s = u * (0.06 + 0.035 * r()); house(g, x, y, s, '#2b3c62', '#162848', { w: 1.2, h: 0.5 + 0.3 * r(), n: 2, lit: r() < 0.75 ? '#ffc672' : '#3a4c74' }); }
      water(g, w, h, y, '#28497c', '#0c1b38', '#ffc27a', r);
      const bx = w * 0.64, bw = u * 0.36, by = h * 0.755; const arc = (dy, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(bx - bw, by + dy); g.quadraticCurveTo(bx, by - u * 0.19 + dy, bx + bw, by + dy); g.stroke(); }; for (let k = -4; k <= 4; k++) { const x = bx + (k / 4.4) * bw, t = 1 - Math.pow(k / 4.4, 2), yy = by - u * 0.095 * t; line(g, [[x, yy], [x, y + u * 0.11]], '#7c2a2c', u * 0.009); line(g, [[x, yy], [x, yy - u * 0.052]], '#d9503f', u * 0.009); } arc(0, '#a8372f', u * 0.022); arc(-u * 0.045, '#e2604a', u * 0.009); arc(-u * 0.025, '#c94a3d', u * 0.005);
      for (const [a, b, c] of [[0, 0.46, 0.3], [0.5, 1, 0.26]]) { const x0 = a * w, x1 = b * w, y0 = h * c; g.strokeStyle = '#16264a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, y0 + h * 0.16, x1, y0); g.stroke(); for (let k = 1; k < 8; k++) { const t = k / 8, x = x0 + (x1 - x0) * t, yy = y0 + h * 0.16 * 2 * t * (1 - t), s = u * 0.021; glow(g, x, yy + s * 1.3, s * 4.5, '#ffb35c', 0.55); g.fillStyle = k % 3 ? '#ff9f4d' : '#f2603f'; g.beginPath(); g.ellipse(x, yy + s * 1.2, s * 0.85, s, 0, 0, TAU); g.fill(); g.fillStyle = '#ffe3a3'; g.beginPath(); g.ellipse(x - s * 0.1, yy + s * 1.2, s * 0.4, s * 0.62, 0, 0, TAU); g.fill(); } }
      front(g, w, h, P, r, { y: 0.965, seed: 3 });
    },
  };

  // ---------- motion ----------
  function glider(g, x, y, s, tilt) {
    g.save(); g.translate(x, y); g.rotate(tilt); poly(g, [[-s, -s * 0.12], [-s * 0.1, -s * 0.2], [s * 0.3, 0], [-s * 0.05, s * 0.1], [-s * 0.5, s * 0.05]], '#ffffff'); poly(g, [[-s * 0.1, -s * 0.2], [s * 0.95, -s * 0.42], [s * 0.3, 0], [-s * 0.05, s * 0.06]], '#e4eef7'); poly(g, [[-s, -s * 0.12], [-s * 0.5, s * 0.05], [-s * 0.05, s * 0.1], [-s * 0.2, -s * 0.02]], '#b8cfe6'); poly(g, [[-s * 0.22, s * 0.02], [s * 0.42, -s * 0.03], [s * 0.2, s * 0.13], [-s * 0.18, s * 0.12]], '#d9604a'); disc(g, s * 0.1, -s * 0.06, s * 0.075, '#efc29f'); g.fillStyle = '#4a3128'; g.beginPath(); g.arc(s * 0.1, -s * 0.075, s * 0.08, Math.PI * 0.8, TAU); g.fill(); line(g, [[s * 0.03, -s * 0.02], [-s * 0.2, -s * 0.07]], '#ffd348', s * 0.035); g.restore();
  }
  function train(g, x, y, u, t) {
    const L = u * 0.27, H = u * 0.085; for (let k = 0; k < 2; k++) { const a = x - k * (L + u * 0.012); g.fillStyle = '#f2e3c6'; g.beginPath(); g.roundRect(a - L, y - H, L, H * 0.92, u * 0.012); g.fill(); g.fillStyle = '#c4553f'; g.fillRect(a - L, y - H * 0.42, L, H * 0.34); g.fillStyle = '#5b5f86'; g.fillRect(a - L + u * 0.01, y - H * 1.07, L - u * 0.02, H * 0.09); for (let i = 0; i < 7; i++) { g.fillStyle = '#ffe9a6'; g.fillRect(a - L + u * 0.016 + i * u * 0.036, y - H * 0.82, u * 0.025, H * 0.32); } }
    g.save(); g.globalAlpha = 0.28; g.translate(0, y * 2 + u * 0.03); g.scale(1, -1); for (let k = 0; k < 2; k++) { const a = x - k * (L + u * 0.012); g.fillStyle = '#7a4a5e'; g.fillRect(a - L + Math.sin(t * 2 + k) * 2, y - H, L, H); g.fillStyle = '#ffe9a6'; for (let i = 0; i < 7; i++) g.fillRect(a - L + u * 0.016 + i * u * 0.036, y - H * 0.82, u * 0.025, H * 0.32); } g.restore();
  }

  class Stage {
    constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.parts = []; this.sparks = []; this.t = 0; this.level = 0; this.id = null; }
    set(id) { if (id !== this.id) { this.id = id; this.make(); } }
    resize() { const b = this.cv.getBoundingClientRect(), d = Math.min(1.5, window.devicePixelRatio || 1), w = Math.round(b.width * d), h = Math.round(b.height * d); if (!w || !h || (w === this.cv.width && h === this.cv.height && this.T)) return; this.cv.width = w; this.cv.height = h; this.make(); }
    make() {
      if (!this.id || !this.cv.width) return; this.T = paint(this.id, this.cv.width, this.cv.height); this.parts = []; this.sparks = [];
      const n = { rain: 170, forest: 46, lantern: 22, dusk: 26, sky: 14, meadow: 34, waltz: 34, sea: 10, town: 8 }[this.id]; for (let i = 0; i < n; i++) this.parts.push({ x: Math.random(), y: Math.random(), z: 0.4 + 0.6 * Math.random(), p: Math.random() * TAU }); this.draw();
    }
    // a melody note sends up a small light
    note(x, strength) { if (this.sparks.length < 40) this.sparks.push({ x, y: 0.9, v: 0.1 + 0.08 * strength, a: 1, s: 0.5 + strength, p: Math.random() * TAU }); }
    step(dt, playing, level) { this.t += dt * (playing ? 1 : 0.35); this.level += ((playing ? level : 0) - this.level) * Math.min(1, dt * 5); for (const s of this.sparks) { s.y -= s.v * dt; s.a -= dt * 0.36; s.x += Math.sin(this.t * 2 + s.p) * dt * 0.012; } this.sparks = this.sparks.filter((s) => s.a > 0); this.draw(); }
    draw() {
      const { g, T, t, id } = this; if (!T) return; const { w, h, u, P } = T; g.drawImage(T.sky, 0, 0);
      if (P.clouds) { const W = T.drift.width, o = (t * w * 0.0035) % W; g.drawImage(T.drift, -o, 0); if (W - o < w) g.drawImage(T.drift, W - o, 0); }
      g.drawImage(T.land, 0, 0);
      if (id === 'sky') { const x = w * (0.66 + 0.13 * Math.sin(t * 0.13)), y = h * (0.36 + 0.05 * Math.sin(t * 0.31)); glider(g, x, y, u * 0.12, -0.12 + 0.1 * Math.sin(t * 0.31 + 1.4)); }
      if (id === 'sea') { const span = w + u * 1.2; train(g, ((t * u * 0.028 + w * 0.8) % span), T.rail, u, t); }
      for (const q of this.parts) {
        if (id === 'rain') { const y = ((q.y + t * (0.9 + q.z * 0.5)) % 1) * h, x = ((q.x + t * 0.03) % 1) * w; g.strokeStyle = `rgba(226,238,236,${0.16 + 0.26 * q.z})`; g.lineWidth = Math.max(1, u * 0.0022 * q.z); g.beginPath(); g.moveTo(x, y); g.lineTo(x - u * 0.008, y + u * 0.045 * q.z); g.stroke(); }
        else if (id === 'lantern') { const x = ((q.x + t * 0.006 * q.z) % 1) * w, k = q.y * q.y, y = T.horizon + (h * 0.95 - T.horizon) * (0.12 + 0.8 * k), s = u * (0.011 + 0.024 * k), b = Math.sin(t * 0.9 + q.p) * s * 0.12; glow(g, x, y - s, s * 3.6, '#ffb35c', 0.5 + 0.35 * this.level); g.fillStyle = '#ffae57'; g.fillRect(x - s * 0.6, y - s * 1.7 + b, s * 1.2, s * 1.6); g.fillStyle = '#ffe7ad'; g.fillRect(x - s * 0.32, y - s * 1.4 + b, s * 0.64, s * 1.2); g.globalAlpha = 0.28; g.fillStyle = '#ffae57'; g.fillRect(x - s * 0.5, y + s * 0.1, s, s * 1.5); g.globalAlpha = 1; }
        else if (id === 'forest' || id === 'dusk') { const x = (q.x + 0.02 * Math.sin(t * 0.5 + q.p)) * w, y = h * (0.35 + 0.55 * q.y + 0.02 * Math.sin(t * 0.7 + q.p * 2)), a = 0.5 + 0.5 * Math.sin(t * 1.3 + q.p); if (id === 'dusk' && q.y < 0.4) { const bx = ((q.x + t * 0.011 * q.z) % 1.1) * w, by = h * (0.14 + 0.5 * q.y), s = u * 0.016 * q.z, f = Math.sin(t * 7 + q.p) * 0.5; g.strokeStyle = '#2c1d45'; g.lineWidth = Math.max(1.2, s * 0.16); g.beginPath(); g.moveTo(bx - s, by - s * f); g.quadraticCurveTo(bx - s * 0.3, by - s * 0.3, bx, by); g.quadraticCurveTo(bx + s * 0.3, by - s * 0.3, bx + s, by - s * f); g.stroke(); } else { glow(g, x, y, u * 0.022 * q.z, id === 'forest' ? '#eaffb0' : '#ffe39a', a * 0.8); disc(g, x, y, u * 0.0028 * q.z, 'rgba(255,255,235,' + a + ')'); } }
        else if (id === 'sea' || id === 'town') { const x = ((q.x + t * 0.008 * q.z) % 1.05) * w, y = h * (0.16 + 0.3 * q.y), s = u * 0.02 * q.z, f = 0.35 + 0.3 * Math.sin(t * 4 + q.p); g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1.2, s * 0.15); g.beginPath(); g.moveTo(x - s, y - s * f); g.quadraticCurveTo(x - s * 0.35, y - s * 0.35, x, y); g.quadraticCurveTo(x + s * 0.35, y - s * 0.35, x + s, y - s * f); g.stroke(); }
        else { const x = ((q.x + t * 0.018 * q.z) % 1) * w, y = ((q.y + t * 0.007 * q.z) % 1) * h * 0.95 + Math.sin(t + q.p) * u * 0.02, s = u * 0.0055 * q.z; g.save(); g.translate(x, y); g.rotate(t * 0.6 + q.p); g.globalAlpha = 0.85; g.fillStyle = id === 'waltz' ? '#ffd3cf' : '#ffffff'; g.beginPath(); g.ellipse(0, 0, s * 1.5, s * 0.7, 0, 0, TAU); g.fill(); g.restore(); }
      }
      for (const s of this.sparks) { const x = s.x * w, y = s.y * h, k = u * 0.013 * s.s; glow(g, x, y, k * 3.4, P.accent, s.a * 0.9); disc(g, x, y, k * 0.42, `rgba(255,255,250,${s.a})`); }
    }
  }
  function thumb(cv, id) { const T = paint(id, cv.width, cv.height), g = cv.getContext('2d'); g.drawImage(T.sky, 0, 0); if (T.P.clouds) g.drawImage(T.drift, 0, 0); g.drawImage(T.land, 0, 0); if (id === 'sky') glider(g, cv.width * 0.6, cv.height * 0.34, T.u * 0.16, -0.1); if (id === 'sea') train(g, cv.width * 0.8, T.rail, T.u, 0); }

  Object.assign(M, { LOOK, Stage, thumb });
})(typeof globalThis !== 'undefined' ? globalThis : this);
