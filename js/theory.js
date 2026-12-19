/* Mako Music - theory.js
   Random numbers, chords, scales and voice leading. No dependencies. */
(function (root) {
  const M = (root.Mako = root.Mako || {});

  // ---------- seeded randomness: the same seed always gives the same piece ----------
  function hash(str) {
    let h = 2166136261;
    for (const c of String(str)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let a = hash(seed);
    const r = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.pick = (arr) => arr[Math.floor(r() * arr.length)];
    r.range = (lo, hi) => lo + (hi - lo) * r();
    r.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * r());
    r.chance = (p) => r() < p;
    r.gauss = () => {
      const u = Math.max(1e-9, r()), v = r();
      return Math.max(-2.5, Math.min(2.5, Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * v)));
    };
    return r;
  }

  // ---------- chords ----------
  const DEG = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11 };
  const QUAL = {
    '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10],
    add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], M9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14],
    sus: [0, 5, 7], sus2: [0, 2, 7], '7sus': [0, 5, 7, 10], '9sus': [0, 5, 7, 10, 14],
    m7b5: [0, 3, 6, 10], dim7: [0, 3, 6, 9], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 9: [0, 4, 7, 10, 14],
  };
  const QNAME = {
    '': '', m: 'm', 7: '7', M7: 'maj7', m7: 'm7', add9: 'add9', madd9: 'm(add9)', M9: 'maj9', m9: 'm9',
    sus: 'sus4', sus2: 'sus2', '7sus': '7sus4', '9sus': '9sus4', m7b5: 'm7♭5', dim7: 'dim7', 6: '6', m6: 'm6', 9: '9',
  };
  const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const mod = (a, n) => ((a % n) + n) % n;

  function degree(s) {
    const m = /^([b#]?)([1-7])$/.exec(s);
    if (!m) throw new Error('Bad scale degree: ' + s);
    return DEG[m[2]] + (m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0);
  }
  const SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    yonanuki: [0, 2, 4, 7, 9],          // major without the 4th and 7th
    minorPent: [0, 3, 5, 7, 10],
  };

  function flatKey(pc, mode) {
    const major = mode === 'major' || mode === 'yonanuki' ? pc : mod(pc + 3, 12);
    return [1, 3, 5, 6, 8, 10].includes(major);
  }
  const noteName = (pc, flat) => (flat ? FLAT : SHARP)[mod(pc, 12)];
  const THIRD = { C: 'E', D: 'F♯', E: 'G♯', F: 'A', G: 'B', A: 'C♯', B: 'D♯', 'D♭': 'F', 'E♭': 'G', 'G♭': 'B♭', 'A♭': 'C', 'B♭': 'D', 'C♯': 'E♯', 'F♯': 'A♯', 'G♯': 'B♯' };

  /* "4:M7", "5:7sus", "1:/3", "b6:M7/1" relative to the tonic pitch class */
  function chord(sym, tonic, mode) {
    const m = /^([b#]?[1-7])(?::([A-Za-z0-9]*))?(?:\/([b#]?[1-7]))?$/.exec(sym);
    if (!m || !(QUAL[m[2] || ''])) throw new Error('Bad chord symbol: ' + sym);
    const q = m[2] || '', rootPc = mod(tonic + degree(m[1]), 12);
    const bassPc = m[3] ? mod(tonic + degree(m[3]), 12) : rootPc;
    const iv = QUAL[q], pcs = iv.map((i) => mod(rootPc + i, 12));
    const flat = flatKey(tonic, mode) || m[1][0] === 'b';
    const gb = mod(tonic + (mode === 'major' || mode === 'yonanuki' ? 0 : 3), 12) === 6, name = (pc) => (gb && pc === 11 ? 'C♭' : noteName(pc, flat));    // G flat major writes C flat, not B
    const c = {
      sym, q, root: rootPc, bass: bassPc, iv, pcs, minor: iv.includes(3), sus: q.includes('sus'),
      name: name(rootPc) + QNAME[q] + (bassPc !== rootPc ? '/' + ((bassPc === mod(rootPc + 4, 12) && THIRD[name(rootPc)]) || name(bassPc)) : ''),
    };
    c.scale = chordScale(c, tonic, mode);
    return c;
  }

  /* The key's scale, bent so that it contains the chord. */
  function chordScale(c, tonic, mode) {
    const base = (SCALES[mode === 'yonanuki' ? 'major' : mode === 'minorPent' ? 'minor' : mode]).map((s) => mod(s + tonic, 12));
    const out = new Set(base);
    for (const pc of c.pcs) {
      if (out.has(pc)) continue;
      for (const nb of [mod(pc + 1, 12), mod(pc - 1, 12)])
        if (out.has(nb) && !c.pcs.includes(nb)) { out.delete(nb); break; }
      out.add(pc);
    }
    return out;
  }

  /* 8 bars of "a | b c | d" into timed chords */
  function progression(text, tonic, mode, barLen, startBeat) {
    const out = [];
    text.split('|').forEach((bar, i) => {
      const syms = bar.trim().split(/\s+/);
      const parts = barLen === 3 && syms.length === 2 ? [2, 1] : syms.map(() => barLen / syms.length);
      let t = startBeat + i * barLen;
      syms.forEach((s, k) => { out.push({ ...chord(s, tonic, mode), t, d: parts[k] }); t += parts[k]; });
    });
    return out;
  }
  const chordAt = (chords, t) => {
    let lo = 0, hi = chords.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (chords[m].t <= t + 1e-6) lo = m; else hi = m - 1; }
    return chords[lo];
  };

  // ---------- voicing ----------
  const nearest = (pc, around) => { const d = mod(pc - around, 12); return around + (d > 6 ? d - 12 : d); };
  const lowest = (pc, floor) => floor + mod(pc - floor, 12);

  /* Open left-hand ladder: bass, then a fifth or more, then every chord tone upward */
  function ladder(c, bassFloor, top) {
    const bass = lowest(c.bass, bassFloor), out = [bass];
    const tones = [];
    for (let p = bass + 5; p <= top; p++) if (c.pcs.includes(mod(p, 12))) tones.push(p);
    const gap = bass < 43 ? 7 : 5;
    let p = tones.find((x) => x >= bass + gap && x - bass !== 11) ?? tones[0];
    if (p !== undefined) out.push(p);
    for (const x of tones) {
      const last = out[out.length - 1];
      if (x > last && x - last >= (last < 52 ? 4 : 2)) out.push(x);
    }
    return out;
  }

  /* Smooth pad voicing: search every n-note shape and keep the one that moves least */
  function voicing(c, n, lo, hi, prev) {
    const pool = [];
    for (let p = lo; p <= hi; p++) if (c.pcs.includes(mod(p, 12))) pool.push(p);
    const guide = mod(c.root + c.iv[1], 12), color = c.iv.length > 3 ? mod(c.root + c.iv[3], 12) : -1;
    const mid = (lo + hi) / 2;
    let best = null, bestCost = 1e9;
    const pick = new Array(n);
    (function rec(k, from) {
      if (k === n) {
        const pcs = pick.map((p) => mod(p, 12)); let cost = 0;
        if (!pcs.includes(guide)) cost += 4;
        if (color >= 0 && !pcs.includes(color)) cost += 1.4;
        cost += (n - new Set(pcs).size) * 1.6;
        for (let i = 0; i < n; i++) {
          if (prev) { const m = Math.abs(pick[i] - prev[i]); cost += m * 0.3 + (m > 5 ? 1.5 : 0); }
          cost += Math.abs(pick[i] - mid) * 0.035;
          if (i) { const g = pick[i] - pick[i - 1]; if (g === 1) cost += 2.5; if (g > 9) cost += 1; if (pick[i - 1] < 52 && g < 4) cost += 1.5; }
        }
        if (cost < bestCost) { bestCost = cost; best = pick.slice(); }
        return;
      }
      for (let i = from; i < pool.length; i++) { pick[k] = pool[i]; rec(k + 1, i + 1); }
    })(0, 0);
    return best || pool.slice(0, n);
  }

  Object.assign(M, { hash, rng, mod, chord, progression, chordAt, ladder, voicing, lowest, nearest, SCALES, QUAL, noteName, flatKey });
  if (typeof module !== 'undefined') module.exports = M;
})(typeof globalThis !== 'undefined' ? globalThis : this);
