/* node tests/composer.test.js [firstSeed] [lastSeed] [scene,scene] - musical sanity checks on every scene */
const M = require('../js/theory.js'); require('../js/scenes.js'); require('../js/composer.js');
const a = +(process.argv[2] || 1), b = +(process.argv[3] || 8), only = process.argv[4] && process.argv[4].split(",");
const mod = (x, n) => ((x % n) + n) % n;
let pieces = 0, bad = 0; const stat = {};
const fail = (w, m) => { bad++; if (bad < 25) console.log('FAIL', w, m); };
for (const s of M.SCENES) {
  if (only && !only.includes(s.id)) continue;
  const st = (stat[s.id] = { ms: 0, dur: [], notes: 0, poly: 0, strongTone: [0, 0], clash: [0, 0], step: [0, 0], span: 0, score: 0, n: 0 });
  for (let seed = a; seed <= b; seed++) {
    const seconds = [60, 120, 180, 240][seed % 4], fullness = seed % 3, w = `${s.id}#${seed}`;
    const t0 = Date.now(); let r;
    try { r = M.compose({ scene: s.id, seed, seconds, fullness }); } catch (e) { fail(w, e.stack.split('\n').slice(0, 3).join(' ')); continue; }
    st.ms += Date.now() - t0; pieces++; st.n++; st.score += r.themeScore; st.notes += r.notes.length; st.dur.push(Math.round(r.duration) + '/' + seconds);
    if (Math.abs(r.duration - seconds) > Math.max(22, seconds * 0.25)) fail(w, `length ${r.duration.toFixed(0)}s for ${seconds}s`);
    for (const n of r.notes) {
      if (!Number.isFinite(n.time + n.dur + n.v + n.p)) { fail(w, 'bad number ' + JSON.stringify(n)); break; }
      const R = M.RANGE[n.inst]; if (R && (n.p < R[0] || n.p > R[1]) && n.role !== 'pad' && n.role !== 'comp' && n.role !== 'bass' && n.role !== 'sparkle' && n.role !== 'inner' && n.role !== 'gliss') fail(w, `${n.inst} ${n.role} out of range ${n.p}`);
    }
    const lead = r.notes.filter((n) => n.role === 'lead').sort((x, y) => x.t - y.t), acc = r.notes.filter((n) => ['pad', 'comp', 'bass', 'counter'].includes(n.role));
    let lo = 999, hi = 0;
    lead.forEach((n, i) => {
      lo = Math.min(lo, n.p); hi = Math.max(hi, n.p);
      if (i) { const d = Math.abs(n.p - lead[i - 1].p); st.step[1]++; if (d > 0 && d <= 2) st.step[0]++; }
      if (n.t >= 0 && mod(n.t, s.meter) === 0 && n.d >= 1) { const c = r.chords.find((c) => c.t <= n.t + 1e-6 && c.t + c.d > n.t + 1e-6); st.strongTone[1]++; const C = c; if (C) { const pcs = acc.filter((m) => m.t <= n.t + 1e-6 && m.t + m.d > n.t + 0.4).map((m) => mod(m.p, 12)); if (pcs.includes(mod(n.p, 12))) st.strongTone[0]++; } }
      if (n.d >= 1) { st.clash[1]++; if (acc.some((m) => m.t < n.t + n.d * 0.6 && m.t + m.d > n.t + 0.25 && m.p !== n.p && (Math.abs(m.p - n.p) === 1 || m.p - n.p === 13))) st.clash[0]++; }
    });
    st.span += hi - lo;
    const ev = []; r.notes.forEach((n) => { ev.push([n.time, 1], [n.time + n.dur + 0.5, -1]); }); ev.sort((x, y) => x[0] - y[0]); let c = 0; for (const e of ev) { c += e[1]; st.poly = Math.max(st.poly, c); }
    const again = seed === a ? M.compose({ scene: s.id, seed, seconds, fullness }) : null;
    if (again && JSON.stringify(again.notes) !== JSON.stringify(r.notes)) fail(w, 'same seed gave a different piece');
  }
}
console.log('scene     ms/piece  notes  poly  steps%  strong-in-chord%  semitone-clash%  span  score  lengths');
for (const k in stat) { const s = stat[k], p = (x) => Math.round((100 * x[0]) / Math.max(1, x[1])); console.log(k.padEnd(9), String(Math.round(s.ms / s.n)).padStart(7), String(Math.round(s.notes / s.n)).padStart(7), String(s.poly).padStart(5), String(p(s.step)).padStart(6), String(p(s.strongTone)).padStart(12), String(p(s.clash)).padStart(16), String(Math.round(s.span / s.n)).padStart(8), (s.score / s.n).toFixed(1).padStart(6), ' ' + s.dur.slice(0, 4).join(' ')); }
console.log(`${pieces} pieces, ${bad} failures`); process.exitCode = bad ? 1 : 0;
