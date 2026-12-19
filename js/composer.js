/* Mako Music - composer.js
   Writes an original piece: form, harmony, themes, countermelody, orchestration, performance.
   compose(options) -> { title, sections, chords, notes, tempo, duration, ... }  (pure and deterministic) */
(function (root) {
  const M = (root.Mako = root.Mako || {});
  if (typeof require !== 'undefined' && !M.PROG) { require('./theory.js'); require('./scenes.js'); }
  const { mod } = M;

  // sounding ranges (MIDI) and the pitch where each instrument sings best
  const RANGE = {
    violins: [55, 91, 77], solovln: [57, 93, 77], flute: [60, 93, 80], oboe: [58, 84, 73], clarinet: [52, 84, 69],
    horn: [43, 70, 60], celliLead: [43, 69, 59], celli: [36, 67, 54], piano: [55, 96, 74], celesta: [67, 100, 85],
    accordion: [55, 84, 72], marimbaLead: [55, 89, 73], glock: [79, 105, 92],
  };

  // ======================================================================
  // Melody: a beam search that weighs harmony, line, contour and memory of the motif
  // ======================================================================
  function strength(t, meter) {
    const b = mod(t, meter);
    if (b < 1e-6) return 1;
    if (Math.abs(b - Math.round(b)) > 1e-6) return 0.08;
    return meter === 4 ? (b === 2 ? 0.7 : 0.4) : 0.35;
  }
  function harmonicCost(p, c, w, long) {
    const r = mod(p - c.root, 12);
    if (c.pcs.includes(r === 0 ? c.root : mod(p, 12))) {
      const third = r === 3 || r === 4, fifth = r === 7;
      return w * (third ? 0 : fifth ? 0.1 : r === 0 ? 0.22 : 0.08);
    }
    if (!c.scale.has(mod(p, 12))) return 6;
    let x;
    if (r === 2) x = long ? 0.35 : 0.5;
    else if (r === 9 && !c.minor) x = long ? 0.5 : 0.55;
    else if (r === 5 && c.minor) x = 0.6;
    else if (r === 11 && !c.minor) x = long ? 0.55 : 0.8;
    else if (r === 10 && c.minor) x = 0.4;
    else if (r === 5) x = 2.2;
    else x = 2;
    return w * x * (long ? 1.6 : 1);
  }
  const STEP = [0.75, 0.18, 0, 0.32, 0.36, 0.42, 2.6, 0.55, 1.1, 0.85, 2.4, 4, 0.8];

  function searchLine(slots, o, rnd) {
    const W = o.beam || 26, steps = o.steps;
    let beams = [{ p: -1, i1: 0, i2: 0, unres: false, cost: 0, prev: null }];
    for (let k = 0; k < slots.length; k++) {
      const s = slots[k], cands = [];
      if (s.force != null) cands.push([s.force, 0, false]);
      else for (let p = o.lo; p <= o.hi; p++) {
        const pc = mod(p, 12);
        if (o.only && !o.only.has(pc) && !s.chords[0].c.pcs.includes(pc)) continue;
        if (!s.chords[0].c.scale.has(pc)) continue;
        let hc = 0;
        for (const { c, part } of s.chords) hc += part * harmonicCost(p, c, 0.35 + 0.95 * s.strong + 0.35 * Math.min(s.d, 3), s.d >= 2);
        const dt = (p - s.target) / 5; hc += dt * dt * o.contour;
        if (o.avoid && o.avoid.has(pc)) hc += 0.16;
        if (p > o.hi - 3) hc += 0.5;
        if (s.end) { const e = s.end[mod(p - o.tonic, 12)]; hc += e === undefined ? 4 : e; }
        if (s.against) hc += verticalCost(p, s.against);
        hc += rnd() * o.noise;
        cands.push([p, hc, !s.chords[0].c.pcs.includes(pc)]);
      }
      const next = []; let cut = Infinity;
      for (const b of beams) for (const [p, hc, tension] of cands) {
        let cost = b.cost + hc, iv = 0;
        if (b.p >= 0) {
          iv = p - b.p; const a = Math.abs(iv);
          if (a > 12 && s.force == null) continue;
          cost += (STEP[Math.min(a, 12)] + (a > 4 && s.short ? 0.5 : 0)) * o.smooth;
          if (a === 0 && b.i1 === 0 && k > 1) cost += 0.9;
          if (b.unres) cost += a > 0 && a <= 2 ? -0.1 : a === 0 ? 0.5 : 1.5;
          if (tension && s.strong < 0.5 && a > 2) cost += 0.7;
          const pa = Math.abs(b.i1);
          if (pa >= 5) { if (Math.sign(iv) === Math.sign(b.i1) && a > 2) cost += 1.5; else if (a <= 2 && a > 0 && Math.sign(iv) !== Math.sign(b.i1)) cost -= 0.25; }
          if (pa >= 3 && a >= 3 && Math.sign(iv) === Math.sign(b.i1) && pa + a > 9) cost += 0.9;
          if (b.i2 && iv === b.i2 && b.i1 === -iv) cost += 0.45;             // no see-sawing
          if (s.ref != null) {
            const di = steps(p) - steps(b.p); const dev = Math.abs(di - s.ref);
            cost += Math.min(dev, 3) * o.memory;
          }
          if (s.against && s.againstPrev && a) {
            const v1 = mod(b.p - s.againstPrev, 12), v2 = mod(p - s.against, 12);
            if (v1 === v2 && (v2 === 0 || v2 === 7)) cost += 2;
            if (Math.sign(iv) === -Math.sign(s.against - s.againstPrev)) cost -= 0.25;
          }
        }
        if (cost > cut) continue;
        next.push({ p, i1: iv, i2: b.i1, unres: tension, cost, prev: b });
        if (next.length >= W * 6) { next.sort((x, y) => x.cost - y.cost); next.length = W * 3; cut = next[next.length - 1].cost; }
      }
      next.sort((x, y) => x.cost - y.cost);
      const seen = new Set(); beams = [];
      for (const n of next) {
        const key = n.p * 1000 + (n.i1 + 20); if (seen.has(key)) continue; seen.add(key);
        beams.push(n); if (beams.length >= W) break;
      }
      if (!beams.length) throw new Error('Melody search found no path');
    }
    const out = []; for (let b = beams[0]; b.prev; b = b.prev) out.push(b.p);
    return { pitches: out.reverse(), cost: beams[0].cost };
  }
  function verticalCost(p, q) {
    const v = mod(p - q, 12);
    return [0.7, 2.6, 0.9, 0, 0, 0.5, 1.8, 0.35, 0, 0, 0.8, 2.2][v];
  }

  // scale position of a pitch, so motifs can be compared in steps rather than semitones
  function stepper(tonic, mode) {
    const sc = M.SCALES[mode === 'yonanuki' ? 'major' : mode === 'minorPent' ? 'minor' : mode];
    const tab = []; for (let s = 0; s < 12; s++) { let best = 0; sc.forEach((x, i) => { if (x <= s) best = i; }); tab[s] = best; }
    return (p) => { const r = p - tonic; return Math.floor(r / 12) * sc.length + tab[mod(r, 12)]; };
  }

  // ---------- rhythm plan for an eight-bar phrase ----------
  function phraseRhythm(rnd, meter, famA, pickups) {
    const cells = famA.flatMap((f) => M.CELLS[f]), cad = M.CELLS['cad' + meter];
    const r1 = rnd.pick(cells); let r2 = rnd.pick(cells), guard = 0;
    while (r2 === r1 && guard++ < 8) r2 = rnd.pick(cells);
    const form = rnd.pick([[0, 0, 1, 2], [0, 1, 0, 2], [0, 0, 1, 2], [0, 1, 0, 2], [0, 0, 0, 2]]);
    const pk = pickups ? rnd.pick(M.PICKUP[meter]) : [];
    return { cells: [r1, r2, rnd.pick(cad)], form, pickup: pk };
  }
  function layout(plan, meter) {
    const notes = [], two = meter * 2, plen = plan.pickup.reduce((a, b) => a + b, 0);
    plan.form.forEach((id, block) => {
      const start = block * two;
      const withPickup = plen && (block === 0 || id === plan.form[0]) && id !== 2;
      if (withPickup) {
        let t = start - plen;
        while (notes.length && notes[notes.length - 1].t >= t - 1e-6) notes.pop();
        const last = notes[notes.length - 1]; if (last && last.t + last.d > t) last.d = t - last.t;
        plan.pickup.forEach((d, i) => { notes.push({ t, d, block, idx: -plan.pickup.length + i, id }); t += d; });
      }
      let t = start, idx = 0;
      for (const d of plan.cells[id]) { if (d > 0) notes.push({ t, d, block, idx: idx++, id }); t += Math.abs(d); }
    });
    return notes;
  }

  // ---------- one eight-bar theme ----------
  function makeTheme(ctx, o) {
    const { meter, tonic, mode } = ctx, len = meter * 8;
    const steps = stepper(tonic, mode);
    const notes = o.reuse ? o.reuse.map((n) => ({ ...n })) : layout(o.plan, meter);
    const firstOf = {};                                   // block id -> first block that used it
    o.plan.form.forEach((id, b) => { if (!(id in firstOf)) firstOf[id] = b; });
    const minorish = mode === 'minor' || mode === 'dorian' || mode === 'minorPent';
    const endClosed = minorish ? { 0: 0, 3: 0.35, 7: 0.7 } : { 0: 0, 4: 0.3, 7: 0.7 };
    const endOpen = { 7: 0, 2: 0, 11: 0.25, 5: 0.6, 9: 0.5, 4: 0.6, 10: 0.4, 8: 0.8 };
    const arch = o.arch;
    const only = mode === 'yonanuki' ? new Set(M.SCALES.yonanuki.map((s) => mod(s + tonic, 12))) : null;
    const avoid = new Set((minorish ? [2, 8] : [5, 11]).map((s) => mod(s + tonic, 12)));

    const slots = notes.map((n, k) => {
      const t = Math.max(0, n.t), end = n.t + n.d;
      const cs = []; let covered = 0;
      for (const c of o.chords) {
        const ov = Math.min(end, c.t - o.t0 + c.d) - Math.max(n.t, c.t - o.t0);
        if (ov > 1e-6) { cs.push({ c, part: ov / n.d }); covered += ov; }
      }
      if (!cs.length) cs.push({ c: o.pickupChord || o.chords[0], part: 1 });
      const x = t / len;
      const target = o.centre + arch.amp * Math.sin(Math.PI * Math.pow(x, arch.skew)) - arch.amp * 0.35 + arch.wave * Math.sin(2 * Math.PI * (t / (meter * 2)) + arch.phase);
      return { t: n.t, d: n.d, strong: strength(n.t, meter), short: n.d <= 0.5, chords: cs, target, force: n.force, end: k === notes.length - 1 ? (o.closed ? endClosed : endOpen) : null };
    });
    if (o.motif) o.motif.slice(0, notes.length).forEach((p, i) => { slots[i].force = p; });

    const params = { lo: o.centre - 11, hi: o.centre + 12, contour: 0.3, smooth: o.smooth || 1, memory: 0.75, noise: 0.55, tonic, steps, only, avoid };
    // first pass fixes the motif, later blocks then remember its shape
    const blockOf = (k) => notes[k].block;
    let done = [];
    for (let b = 0; b < o.plan.form.length; b++) {
      const id = o.plan.form[b], src = firstOf[id];
      const ks = notes.map((_, k) => k).filter((k) => blockOf(k) === b);
      if (src < b) {
        const srcK = notes.map((_, k) => k).filter((k) => blockOf(k) === src);
        ks.forEach((k) => {
          const j = srcK.find((q) => notes[q].idx === notes[k].idx); const jp = srcK.find((q) => notes[q].idx === notes[k].idx - 1);
          if (j != null && jp != null && slots[k].force == null) slots[k].ref = steps(done[j]) - steps(done[jp]);
        });
      }
      const upto = ks[ks.length - 1] + 1;
      const trial = slots.slice(0, upto).map((s, k) => (k < done.length ? { ...s, force: done[k] } : s));
      done = searchLine(trial, params, rnd(ctx, o)).pitches;
    }
    notes.forEach((n, k) => { n.p = done[k]; });
    return notes;
  }
  const rnd = (ctx, o) => o.rnd;

  // ---------- the critic ----------
  function judge(notes, o) {
    const ps = notes.map((n) => n.p), hi = Math.max(...ps), lo = Math.min(...ps), span = hi - lo;
    let score = 0;
    score -= Math.abs(span - 14) * 0.35;
    const peaks = notes.filter((n) => n.p === hi); const pos = peaks[0].t / (o.meter * 8);
    score -= (peaks.length - 1) * 0.6; score += pos > 0.35 && pos < 0.9 ? 1.2 : 0;
    score += peaks.some((n) => n.d >= 1 && strength(n.t, o.meter) >= 0.35) ? 0.8 : 0;
    let steps = 0, leaps = 0, rep = 0, turns = 0;
    for (let i = 1; i < ps.length; i++) {
      const a = Math.abs(ps[i] - ps[i - 1]);
      if (a === 0) rep++; else if (a <= 2) steps++; if (a >= 5) leaps++;
      if (i > 1 && Math.sign(ps[i] - ps[i - 1]) !== Math.sign(ps[i - 1] - ps[i - 2])) turns++;
    }
    const n = ps.length - 1;
    score -= Math.abs(steps / n - 0.6) * 5; score -= (rep / n) * 5;
    score += leaps >= 2 && leaps <= 5 ? 1 : leaps > 6 ? -1.2 : -0.6;
    score -= Math.abs(turns / n - 0.45) * 2;
    for (const x of notes) if (x.d >= 2) {                 // long notes carry the colour
      const c = M.chordAt(o.chords, Math.max(o.t0, x.t + o.t0)); const r = mod(x.p - c.root, 12);
      score += r === 4 || r === 3 ? 0.45 : r === 2 || r === 11 ? 0.5 : r === 7 ? 0.25 : r === 0 ? 0.05 : 0;
    }
    score -= Math.max(0, notes.length - 30) * 0.15;
    score -= new Set(ps).size < 6 ? 1.5 : 0;
    return score;
  }

  function bestTheme(ctx, o, tries) {
    let best = null, top = -1e9;
    for (let i = 0; i < tries; i++) {
      const r = M.rng(o.seed + ':' + i);
      const plan = phraseRhythm(r, ctx.meter, o.cells, true);
      if (o.motif) plan.pickup = [];
      const arch = { amp: r.range(5, 8.5), skew: r.range(0.9, 1.7), wave: r.range(0.6, 2), phase: r.range(0, 6.28) };
      let notes; try { notes = makeTheme(ctx, { ...o, plan, arch, rnd: r }); } catch (e) { continue; }
      const s = judge(notes, { meter: ctx.meter, chords: o.chords, t0: o.t0 });
      if (s > top) { top = s; best = { notes, plan, arch, score: s }; }
    }
    return best;
  }

  // ======================================================================
  // Form
  // ======================================================================
  const FORMS = [
    'A*c', 'Ao A*c', 'Ao B+b A*c', 'Ao Ac A*o A*c', 'Ao Ac B+b A*o A*c', 'Ao Ac Bo B+b A*o A*c', 'Ao Ac A+o A+c B+b A*o A*c',
    'Ao Ac A+o A+c Bo B+b A*o A*c', 'Ao Ac A+o A+c Bo Ic B+b A*o A*c', 'Ao Ac A+o A+c Bo B+b A+c Ic A*o A*c',
    'Ao Ac A+o A+c Bo Bo A+c Ic B+b A*o A*c', 'Ao Ac A+o A+c Bo Bo Co Ic Bo B+b A*o A*c', 'Ao Ac A+o A+c Bo Bo A+o A+c Co Ic B+b A*o A*c',
    'Ao Ac A+o A+c Bo Bo A+o A+c Co Co Ic B+b A*o A*c', 'Ao Ac A+o A+c Bo Bo A+o A+c Co Co Ic B+b A*o A*c A*o A*c',
    'Ao Ac A+o A+c Bo Bo A+o A+c Co Co Ic Ac Bo B+b A*o A*c A*o A*c', 'Ao Ac A+o A+c Bo Bo A+o A+c Co Co Ic Ac A+o A+c Bo B+b A*o A*c A*o A*c',
    'Ao Ac A+o A+c Bo Bo A+o A+c Co Co Ao Ac Bo Bo A+o A+c Ic B+b A*o A*c A*o A*c', 'Ao Ac A+o A+c Bo Bo A+o A+c Co Co Ao Ac Bo Bo A+o A+c Co Ic Bo B+b A*o A*c A*o A*c',
  ].map((f) => f.split(' '));
  const buildForm = (n) => FORMS.reduce((b, f) => (Math.abs(f.length - n) < Math.abs(b.length - n) ? f : b));
  const LABEL = { A: 'Theme', 'A+': 'Theme, fuller', B: 'Second theme', 'B+': 'Rising', I: 'Quiet moment', C: 'New colour', 'A*': 'Climax', intro: 'Opening', outro: 'Farewell' };

  // ======================================================================
  // compose
  // ======================================================================
  function compose(opt) {
    const scene = M.scene(opt.scene), seed = String(opt.seed ?? 1);
    const sMel = opt.seedMelody ?? seed, sHar = opt.seedHarmony ?? seed, sArr = opt.seedArrange ?? seed;
    const rH = M.rng('har' + scene.id + sHar), rA = M.rng('arr' + scene.id + sArr), rS = M.rng('set' + scene.id + seed);
    const meter = scene.meter, mode = scene.mode, full = opt.fullness ?? 1;      // 0 intimate, 1 chamber, 2 orchestra
    const autoKey = rS.pick(scene.keys), autoBpm = Math.round(rS.range(...scene.bpm));
    let tonic = opt.key ?? autoKey;
    const motifIn = opt.motif && opt.motif.length >= 2 ? opt.motif.slice(0, 8) : null;
    if (motifIn && opt.key == null) tonic = bestKey(motifIn, mode, scene.keys);
    const bpm = opt.bpm || autoBpm;

    // --- form ---
    const unitSec = (meter * 8 * 60) / bpm, introBars = meter === 3 ? 8 : 4, outroBars = meter === 3 ? 8 : 4;
    const target = opt.seconds || 120;
    const edge = ((introBars + outroBars) * meter * 60) / bpm + 5;
    const form = buildForm(Math.max(1, Math.round((target - edge) / unitSec)));
    const lift = opt.lift === false ? 0 : rA.pick(scene.lift);

    // --- harmony ---
    const isMinor = mode === 'minor' || mode === 'dorian';
    const closeSet = M.CLOSE[mode === 'minor' ? 'minor' : mode === 'dorian' ? 'dorian' : 'major'];
    const progA = rH.pick(M.PROG[scene.A]), pB = M.PROG[scene.B].filter((p) => p !== progA), progB = rH.pick(pB), progC = rH.pick(pB.filter((p) => p !== progB).concat(progB));
    const closeBars = rH.pick(closeSet);
    const close = (p) => p.split('|').slice(0, 6).map((x) => x.trim()).concat(closeBars.split('|').map((x) => x.trim())).join(' | ');
    const closeA = mode === 'yonanuki' ? progA.split('|').slice(0, 6).concat(['4:add9 5', '1:add9']).map((x) => x.trim()).join(' | ') : close(progA);

    const ctx = { meter, tonic, mode, scene, full };
    const u8 = meter * 8;

    // --- themes, written once in the home key ---
    const homeA = M.progression(progA, tonic, mode, meter, 0), homeAc = M.progression(closeA, tonic, mode, meter, 0);
    const homeB = M.progression(progB, tonic, mode, meter, 0), homeC = M.progression(progC, tonic, mode, meter, 0);
    const centreA = M.nearest(tonic, scene.centre - 3) + (isMinor ? 3 : 4);
    const motif = motifIn ? fitMotif(motifIn, tonic, mode, centreA) : null;
    const themeA = bestTheme(ctx, { seed: 'A' + scene.id + sMel, cells: scene.cells, chords: homeA, t0: 0, centre: centreA, closed: false, motif }, opt.tries || 36);
    const reuse = themeA.notes.map((n) => ({ ...n, force: n.block < 3 ? n.p : undefined, p: undefined }));
    const themeAc = { notes: makeTheme(ctx, { reuse, plan: themeA.plan, arch: themeA.arch, chords: homeAc, t0: 0, centre: centreA, closed: true, rnd: M.rng('Ac' + sMel) }) };
    const themeB = bestTheme(ctx, { seed: 'B' + scene.id + sMel, cells: scene.cellsB, chords: homeB, t0: 0, centre: centreA + 3, closed: false, smooth: 0.85 }, opt.tries ? opt.tries >> 1 : 22);
    const themeC = form.some((f) => f[0] === 'C') ? bestTheme(ctx, { seed: 'C' + scene.id + sMel, cells: scene.cellsB, chords: homeC, t0: 0, centre: centreA + 1, closed: false }, 14) : null;
    const themeCc = themeC && themeC;

    // --- lay the form out in time ---
    const sections = [], chords = [], notes = [];
    const push = (inst, role, t, d, p, v, x) => { if (d > 0.02 && p >= 21 && p <= 108) notes.push({ inst, role, t, d, p, v, ...x }); };
    let t = 0;
    const introChords = M.progression(introText(progA, introBars, mode), tonic, mode, meter, 0);
    chords.push(...introChords);
    sections.push({ id: 'intro', label: LABEL.intro, t: 0, bars: introBars, e: scene.parts.intro.e, key: tonic, chords: introChords, part: scene.parts.intro, theme: null });
    t = introBars * meter;

    const leadOf = {};                                   // keep the same soloist when a section type returns
    form.forEach((f, i) => {
      const kind = f.slice(0, -1), end = f.slice(-1);
      const climax = kind === 'A*', shift = climax ? lift : 0, key = mod(tonic + shift, 12);
      const isB = kind[0] === 'B', isC = kind === 'C';
      let text = isB ? progB : isC ? progC : end === 'c' ? closeA : progA;
      const theme = isB ? themeB : isC ? themeC : end === 'c' ? themeAc : themeA;
      let cs = M.progression(text, key, mode, meter, t);
      const next = form[i + 1];
      if (next && next.startsWith('A*') && !climax) {       // last bar prepares the new key
        const pivot = M.progression(meter === 3 ? '5:7sus 5:7' : '5:7sus 5:7', mod(tonic + lift, 12), mode === 'dorian' ? 'minor' : mode, meter, t + meter * 7);
        cs = cs.filter((c) => c.t < t + meter * 7 - 1e-6).concat(pivot);
      }
      const part = { ...scene.parts[kind] };
      const pool = part.lead.filter((x) => full > 0 || x !== 'horn' || part.lead.length === 1);
      leadOf[kind] = leadOf[kind] || rA.pick(pool);
      part.lead = opt.lead && (kind === 'A' || kind === 'A+') ? opt.lead : leadOf[kind];
      chords.push(...cs);
      sections.push({ id: kind, label: LABEL[kind], t, bars: 8, e: part.e, key, shift, chords: cs, part, theme: theme.notes, build: !!part.build && !!next && next.startsWith('A*'), second: i > 0 && form[i - 1].slice(0, -1) === kind });
      t += u8;
    });
    const endKey = sections[sections.length - 1].key;
    const outroChords = M.progression(outroText(mode, outroBars, rH), endKey, mode, meter, t);
    chords.push(...outroChords);
    const outPart = { ...scene.parts.outro, lead: scene.parts.outro.lead[0] };
    sections.push({ id: 'outro', label: LABEL.outro, t, bars: outroBars, e: outPart.e, key: endKey, shift: mod(endKey - tonic, 12), chords: outroChords, part: outPart, theme: outroTheme(themeAc.notes, themeA, outroChords, t, meter, endKey, tonic, mode, ctx), outro: true });
    t += outroBars * meter;
    const beats = t;

    // --- orchestrate ---
    const state = { pad: null };
    sections.forEach((s, i) => arrange(ctx, s, sections[i + 1], rA, push, state));

    // --- perform ---
    const tempo = tempoMap(sections, beats, bpm, meter, (opt.rubato ?? 1) * scene.rubato);
    perform(notes, sections, tempo, M.rng('human' + seed), bpm);
    notes.sort((a, b) => a.time - b.time);
    const flat = M.flatKey(tonic, mode);
    const rT = M.rng('title' + scene.id + sMel);
    return {
      title: 'The ' + rT.pick(scene.words[0]) + ' ' + rT.pick(scene.words[1]), scene: scene.id, seed, key: tonic, mode, meter, bpm, beats, lift,
      keyName: M.noteName(tonic, flat) + ' ' + ({ major: 'major', minor: 'minor', dorian: 'dorian', yonanuki: 'yonanuki' }[mode]),
      sections: sections.map((s) => ({ id: s.id, label: s.label, t: s.t, bars: s.bars, e: s.e, lead: s.part.lead || null, time: tempo.at(s.t), key: s.key })),
      chords: chords.map((c) => ({ t: c.t, d: c.d, name: c.name, time: tempo.at(c.t) })),
      notes, tempo, duration: tempo.at(beats) + 4.5, themeScore: themeA.score,
      themes: { A: themeA.notes, Ac: themeAc.notes, B: themeB.notes },
    };
  }

  function introText(prog, bars, mode) {
    const b = prog.split('|').map((x) => x.trim());
    if (bars === 4) return [b[0], b[1], b[0], mode === 'minor' ? '5:7sus 5:7' : b[7]].join(' | ');
    return [b[0], b[0], b[1], b[1], b[0], b[0], b[7], b[7].split(' ').pop()].join(' | ');
  }
  function outroText(mode, bars, r) {
    const opts = mode === 'minor' ? ['b6:M7 | 4:m7 | 1:madd9 | 1:madd9', 'b6:M7 | b7 | 1:add9 | 1:add9']
      : mode === 'dorian' ? ['b6:M7 | b7 | 1:madd9 | 1:madd9', '4:add9/1 | b6:M7 | 1:m9 | 1:madd9']
        : mode === 'yonanuki' ? ['4:add9 | 1:/3 | 1:add9 | 1'] : ['4:M7 | 4:m6 | 1:add9 | 1:add9', '4:M7 | 1:/3 | 4:m6 | 1:add9', 'b6:M7 | b7 | 1:add9 | 1:add9'];
    const o = r.pick(opts).split('|').map((x) => x.trim());
    return bars === 4 ? o.join(' | ') : o.flatMap((x) => [x, x]).join(' | ');
  }
  function outroTheme(closed, themeA, cs, t0, meter, key, tonic, mode, ctx) {
    // echo of the first motif, then one long note home
    const two = meter * 2, shift = ((mod(key - tonic, 12) + 6) % 12) - 6;
    const src = closed.filter((n) => n.block === 0 && n.t >= 0 && n.t < two).map((n) => ({ ...n }));
    const last = mod(key + (mode === 'major' || mode === 'yonanuki' ? (ctx.full === 0 ? 7 : 4) : 7), 12);
    const slots = src.map((n, i) => {
      const c = M.chordAt(cs, t0 + n.t); let p = n.p + shift;
      if (!c.scale.has(mod(p, 12)) || (n.d >= 1 && !c.pcs.includes(mod(p, 12)) && [1, 6, 11].includes(mod(p - c.root, 12)))) {
        let best = p, bd = 99; for (let q = p - 4; q <= p + 4; q++) if (c.pcs.includes(mod(q, 12)) && Math.abs(q - p) < bd) { bd = Math.abs(q - p); best = q; }
        p = best;
      }
      return { t: n.t, d: n.d, p, block: 0, idx: i };
    });
    const tail = slots[slots.length - 1], endT = cs[cs.length - 1].t - t0 - (cs.length >= 4 ? meter * (cs.length === 8 ? 3 : 1) : 0);
    const around = tail ? tail.p : 72; let home = M.nearest(last, around - 2);
    slots.push({ t: Math.max(two, endT), d: meter * 1.75, p: home, block: 3, idx: 0 });
    if (tail) tail.d = Math.min(tail.d + meter, slots[slots.length - 1].t - tail.t);
    return slots;
  }
  function bestKey(m, mode, prefer) {
    const sc = M.SCALES[mode === 'yonanuki' ? 'major' : mode];
    let best = prefer[0], top = -1e9;
    for (let k = 0; k < 12; k++) {
      let s = prefer.includes(k) ? 0.3 : 0;
      m.forEach((p, i) => { const r = mod(p - k, 12); s += sc.includes(r) ? 1 : -2; if (r === 0 || r === 7 || r === 4) s += i === 0 || i === m.length - 1 ? 0.5 : 0.1; });
      if (s > top) { top = s; best = k; }
    }
    return best;
  }
  function fitMotif(m, tonic, mode, centre) {
    const sc = M.SCALES[mode === 'yonanuki' ? 'major' : mode].map((s) => mod(s + tonic, 12));
    const mean = m.reduce((a, b) => a + b, 0) / m.length, oct = 12 * Math.round((centre - mean) / 12);
    return m.map((p) => { const q = p + oct; if (sc.includes(mod(q, 12))) return q; return sc.includes(mod(q - 1, 12)) ? q - 1 : q + 1; });
  }

  // ======================================================================
  // Orchestration
  // ======================================================================
  function octaveFor(notes, inst) {
    const [lo, hi, sweet] = RANGE[inst]; let best = 0, cost = 1e9;
    const mean = notes.reduce((a, n) => a + n.p, 0) / notes.length;
    for (const o of [-24, -12, 0, 12, 24]) {
      let c = Math.abs(mean + o - sweet) * 0.4;
      for (const n of notes) { if (n.p + o < lo) c += lo - n.p - o; if (n.p + o > hi) c += n.p + o - hi; }
      if (c < cost) { cost = c; best = o; }
    }
    return best;
  }
  const clampTo = (p, inst) => { const [lo, hi] = RANGE[inst]; while (p < lo) p += 12; while (p > hi) p -= 12; return p; };

  // fills thirds under long notes with a passing tone, only when the theme comes back
  function ornament(line, chords, t0, rnd) {
    const out = [];
    line.forEach((n, i) => {
      const nx = line[i + 1]; const gap = nx ? nx.p - n.p : 0;
      if (nx && n.d >= 1.5 && Math.abs(gap) >= 3 && Math.abs(gap) <= 4 && Math.abs(nx.t - n.t - n.d) < 0.01 && rnd.chance(0.55)) {
        const sc = M.chordAt(chords, t0 + n.t + n.d - 0.5).scale; const s = Math.sign(gap);
        const mid = [n.p + 2 * s, n.p + s].find((p) => sc.has(mod(p, 12)) && p !== nx.p);
        if (mid !== undefined) { out.push({ ...n, d: n.d - 0.5 }, { ...n, t: n.t + n.d - 0.5, d: 0.5, p: mid, orn: 1 }); return; }
      }
      out.push(n);
    });
    return out;
  }

  function arrange(ctx, s, next, rnd, push, state) {
    const { meter, full } = ctx, p = s.part, t0 = s.t, t1 = s.t + s.bars * meter, cs = s.chords, e = s.e;
    const has = { strings: full > 0 || ['violins', 'solovln', 'celliLead'].includes(p.lead), perc: full > 0, grand: full > 1 };
    let line = s.theme ? s.theme.map((n) => ({ ...n, t: n.t, p: n.p + (s.outro ? 0 : s.shift || 0) })) : null;
    if (line && (s.id === 'A+' || s.id === 'A*')) line = ornament(line, cs, t0, rnd);
    // the phrase pickup belongs to this section but sounds in the previous bar
    let leadPitches = null;

    if (line) {
      const lead = p.lead, oct = octaveFor(line, lead);
      leadPitches = line.map((n) => ({ t: t0 + n.t, d: n.d, p: n.p + oct }));
      line.forEach((n, i) => {
        const nx = line[i + 1], joined = nx && Math.abs(nx.t - n.t - n.d) < 0.01;
        push(lead, 'lead', t0 + n.t, n.d, clampTo(n.p + oct, lead), 0, { e, strong: strength(n.t, meter), first: !i, legato: i > 0 && Math.abs(line[i - 1].t + line[i - 1].d - n.t) < 0.01, last: !joined, orn: n.orn });
        // piano melody: add a soft inner voice under long notes
        if (lead === 'piano' && n.d >= 2 && e >= 1) {
          const c = M.chordAt(cs, t0 + n.t); let q = n.p + oct - 3; while (q > n.p + oct - 10 && !c.pcs.includes(mod(q, 12))) q--;
          if (c.pcs.includes(mod(q, 12)) && q >= 60) push('piano', 'inner', t0 + n.t, n.d, q, 0, { e: e - 0.6 });
        }
      });
      for (const d of p.double || []) {
        if (full === 0 && !['celesta', 'pianoOct'].includes(d)) continue;
        const inst = d === 'pianoOct' ? 'piano' : d, oc = octaveFor(line, inst);
        line.forEach((n, i) => {
          if ((d === 'glock' || d === 'celesta') && (n.d < 1 || strength(n.t, meter) < 0.35)) return;
          const P = clampTo(n.p + oc, inst);
          push(inst, 'double', t0 + n.t, n.d, P, 0, { e: e - 0.7, legato: i > 0 });
          if (d === 'pianoOct') push(inst, 'double', t0 + n.t, n.d, P - 12 >= 55 ? P - 12 : P + 12, 0, { e: e - 1 });
        });
      }
    }
    const floorOfLead = leadPitches ? Math.min(...leadPitches.map((n) => n.p)) : 84;

    // ---- piano ----
    const pianoTop = p.lead === 'piano' ? Math.max(57, Math.min(67, floorOfLead - 2)) : 74;
    if (p.piano) cs.forEach((c, ci) => pianoPattern(p.piano, c, { meter, top: pianoTop, e, push, rnd, bar: Math.round((c.t - t0) / meter), outro: s.outro, lastChord: s.outro && ci === cs.length - 1, t1 }));

    // ---- harp ----
    if (p.harp) cs.forEach((c, ci) => {
      const lad = M.ladder(c, 43, 91);
      if (p.harp === 'arp') {
        const pat = meter === 4 ? [0, 1, 2, 3, 4, 3, 2, 1] : [0, 1, 2, 3, 2, 1];
        for (let k = 0; k * 0.5 < c.d - 1e-6; k++) push('harp', 'comp', c.t + k * 0.5, Math.max(1, c.d - k * 0.5), lad[Math.min(pat[k % pat.length], lad.length - 1)], 0, { e: e + (k === 0 ? 0.4 : -0.3) });
      } else if (ci % 2 === 0 && c.d >= 2) {
        const run = lad.slice(1, 8), step = meter === 3 ? 0.33 : 0.25;
        run.forEach((q, k) => push('harp', 'comp', c.t + k * step, c.d - k * step + 1, q, 0, { e: e - 0.6 + k * 0.08 }));
      }
    });
    if (s.build && full > 0) harpGliss(cs[cs.length - 1], t1, meter, push);

    // ---- strings ----
    const bassOn = p.bass && (has.strings || p.bass === 'pizz');
    if (p.pad && has.strings) {
      const violinsFree = p.lead !== 'violins' && !(p.double || []).includes('violins');
      const n = violinsFree ? 4 : 3, hi = Math.min(violinsFree ? 79 : 71, Math.max(64, Math.round(floorOfLead + (violinsFree ? 4 : 0))));
      const lo = 50; const held = [];
      cs.forEach((c) => {
        const v = M.voicing(c, n, lo, hi, state.pad && state.pad.length === n ? state.pad : null); state.pad = v;
        v.forEach((q, k) => {
          const inst = k === n - 1 && violinsFree ? 'violins' : k === 0 ? 'celli' : 'violas';
          const h = held[k];
          if (h && h.p === q && h.inst === inst && h.t + h.d >= c.t - 1e-6 && h.d < meter * 2 && e < 5) h.d += c.d;
          else { held[k] = { inst: inst, p: q, t: c.t, d: c.d }; held.all = held.all || []; held.all.push(held[k]); }
        });
      });
      (held.all || []).forEach((h) => {
        const trem = p.pad === 'trem' && h.inst === 'violins';
        push(trem ? 'vtrem' : h.inst, 'pad', h.t, h.d, h.inst === 'celli' ? clampTo(h.p, 'celli') : h.p, 0, { e: e - (p.pad === 'soft' || p.pad === 'trem' ? 0.6 : p.pad === 'mid' ? 0.3 : 0), swell: 1, legato: 1 });
      });
    }
    if (bassOn) cs.forEach((c, ci) => {
      const q = M.lowest(c.bass, 31), up = q + 12, f = { e: e - 0.3, swell: p.bass === 'long' ? 1 : 0, legato: 1 };
      if (p.bass === 'pizz') {
        push('bspizz', 'bass', c.t, 1, q, 0, { e }); if (c.d >= 3) push('bspizz', 'bass', c.t + (meter === 4 ? 2 : 2), 1, M.lowest(mod(c.root + 7, 12), 31), 0, { e: e - 0.5 });
        return;
      }
      if (p.bass === 'long' || c.d < 3) { push('bass', 'bass', c.t, c.d, q, 0, f); if (e >= 3) push('celli', 'bass', c.t, c.d, up, 0, f); return; }
      const nx = cs[ci + 1], fifth = M.lowest(mod(c.root + c.iv[2], 12), 33);
      const half = meter === 4 ? 2 : 2;
      push('bass', 'bass', c.t, half, q, 0, f); push('celli', 'bass', c.t, half, up, 0, f);
      let w = c.bass === c.root ? fifth : q;
      if (p.bass === 'drive' && nx && meter === 4) {
        const target = M.lowest(nx.bass, 31), walk = [target - 2, target + 2, target - 1, target + 1].find((x) => c.scale.has(mod(x, 12)) && x >= 28);
        push('bass', 'bass', c.t + 2, 1, w, 0, f); push('celli', 'bass', c.t + 2, 1, w + 12, 0, f);
        push('bass', 'bass', c.t + 3, 1, walk ?? w, 0, f); push('celli', 'bass', c.t + 3, 1, (walk ?? w) + 12, 0, f);
      } else { push('bass', 'bass', c.t + half, c.d - half, w, 0, f); push('celli', 'bass', c.t + half, c.d - half, w + 12, 0, f); }
    });

    // ---- countermelody ----
    if (p.counter && has.strings && leadPitches && (full > 0)) counter(ctx, s, p.counter, leadPitches, rnd, push);

    // ---- rhythm section ----
    if (p.rhythm) rhythm(p.rhythm, ctx, s, rnd, push);
    if (p.accordion) cs.forEach((c) => M.voicing(c, 3, 60, 74, null).forEach((q) => { push('accordion', 'comp', c.t + 1, 0.6, q, 0, { e: e - 0.6 }); push('accordion', 'comp', c.t + 2, 0.6, q, 0, { e: e - 0.8 }); }));
    if (p.perc && has.perc) percussion(p.perc, ctx, s, next, rnd, push, has.grand);
    if (p.glock && has.grand) cs.forEach((c) => { const q = M.lowest(mod(c.root + c.iv[1], 12), 84); push('glock', 'sparkle', c.t, 1, q, 0, { e: e - 1.6 }); });

    // ---- last chord of all ----
    if (s.outro) {
      const c = cs[cs.length - 1], t = t1 - meter * 0.9;
      const lad = M.ladder(c, 48, 93);
      lad.slice(0, 9).forEach((q, k) => push(k % 2 && full ? 'celesta' : full ? 'harp' : 'piano', 'sparkle', t + k * 0.22, 4, k % 2 && full ? q + (q < 72 ? 12 : 0) : q, 0, { e: 0.9 }));
    }
  }

  function harpGliss(c, t1, meter, push) {
    const tones = []; for (let q = 48; q <= 91; q++) if (c.scale.has(mod(q, 12))) tones.push(q);
    const len = meter === 3 ? 1.6 : 1.3;
    tones.forEach((q, k) => push('harp', 'gliss', t1 - len + (len * k) / tones.length, 1.2, q, 0, { e: 2 + 1.8 * (k / tones.length) }));
  }

  function pianoPattern(kind, c, o) {
    const { meter, e, push, rnd, top } = o, end = c.t + c.d;
    const lad = M.ladder(c, 36, Math.max(60, top)); const at = (k) => lad[Math.min(k, lad.length - 1)];
    const hit = (t, q, x, d) => push('piano', 'comp', t, d ?? Math.max(0.5, end - t), q, 0, { e: e + x, strong: strength(t, meter) });
    const upper = M.voicing(c, 3, Math.max(50, top - 17), Math.max(62, top), null);
    if (o.lastChord) { lad.slice(0, 7).forEach((q, k) => hit(c.t + k * 0.28, q, -0.2 - k * 0.04)); return; }
    if (kind === 'arp8') {
      const pats = { 4: [[0, 1, 2, 3, 4, 3, 2, 3], [0, 1, 2, 4, 3, 4, 2, 1], [0, 1, 2, 3, 4, 5, 4, 3]], 3: [[0, 1, 2, 3, 2, 1]] }[meter];
      const pat = pats[c.root % pats.length];
      for (let k = 0; k * 0.5 < c.d - 1e-6; k++) hit(c.t + k * 0.5, at(pat[k % pat.length]), k === 0 ? 0.1 : -0.45);
      if (e >= 5) hit(c.t, lad[0] - 12 >= 24 ? lad[0] - 12 : lad[0], 0);
    } else if (kind === 'rise') {                         // rises, then lets the pedal ring
      const seq = c.d >= 4 ? [[0, 0], [0.5, 1], [1, 2], [1.5, 3], [2, 4], [3, 3]] : c.d >= 2 ? [[0, 0], [0.5, 1], [1, 2], [1.5, 3]] : [[0, 0], [0.5, 2]];
      seq.forEach(([t, k]) => { if (t < c.d) hit(c.t + t, at(k), t === 0 ? 0 : -0.4); });
    } else if (kind === 'pulse') {                        // low bell and slow off-beat chords
      hit(c.t, lad[0], 0); if (c.d >= 2) hit(c.t + 0.02, at(1), -0.5);
      const ts = c.d >= 4 ? [1, 2.5] : c.d >= 2 ? [1] : [];
      ts.forEach((t, i) => upper.forEach((q, k) => hit(c.t + t, q, -0.55 - i * 0.1 + k * 0.05)));
    } else if (kind === 'offbeat') {
      hit(c.t, lad[0], -0.1, 0.8);
      for (let b = 0.5; b < c.d; b += 1) upper.forEach((q) => hit(c.t + b, q, -0.8, 0.35));
    } else if (kind === 'waltz' || kind === 'waltzLite') {
      const lite = kind === 'waltzLite';
      if (c.d >= 3) { hit(c.t, o.bar % 2 && c.bass === c.root ? at(1) - (at(1) > 50 ? 12 : 0) : lad[0], lite ? -0.4 : 0.1, 1); [1, 2].forEach((b) => upper.forEach((q) => hit(c.t + b, q, lite ? -1 : -0.6 - (b - 1) * 0.1, 0.6))); }
      else { hit(c.t, lad[0], 0, c.d); if (c.d >= 2) upper.forEach((q) => hit(c.t + 1, q, -0.6, 0.6)); else upper.forEach((q) => hit(c.t, q, -0.6, 0.6)); }
    } else if (kind === 'arp3') {
      const pat = [0, 1, 2, 3, 2, 1];
      for (let k = 0; k * 0.5 < c.d - 1e-6; k++) hit(c.t + k * 0.5, at(pat[k % 6]), k === 0 ? 0 : -0.45);
    }
  }

  function rhythm(kind, ctx, s, rnd, push) {
    const { meter } = ctx, e = s.e;
    s.chords.forEach((c) => {
      const v = M.voicing(c, 3, 55, 72, null), low = M.lowest(c.bass, 38), fifth = M.lowest(mod(c.root + 7, 12), 38);
      if (kind === 'pizz') {                               // oom-pah with a little skip
        for (let b = 0; b < c.d; b += 1) {
          if (b % 2 === 0) push('vcpizz', 'rhythm', c.t + b, 0.6, b % 4 === 0 ? low : fifth, 0, { e });
          else { push('vlapizz', 'rhythm', c.t + b, 0.5, v[0], 0, { e: e - 0.4 }); push('vlnpizz', 'rhythm', c.t + b, 0.5, v[2], 0, { e: e - 0.3 }); }
          if (b === c.d - 1 && rnd.chance(0.35)) push('vlnpizz', 'rhythm', c.t + b + 0.5, 0.4, v[1] + (v[1] < 62 ? 12 : 0), 0, { e: e - 0.7 });
        }
      } else if (kind === 'pizzWaltz') {
        push('vcpizz', 'rhythm', c.t, 0.8, Math.round(c.t / meter) % 2 && c.bass === c.root ? fifth : low, 0, { e }); push('bspizz', 'rhythm', c.t, 0.8, M.lowest(c.bass, 31), 0, { e: e - 0.3 });
        for (let b = 1; b < c.d; b++) { push('vlapizz', 'rhythm', c.t + b, 0.5, v[0], 0, { e: e - 0.6 }); push('vlnpizz', 'rhythm', c.t + b, 0.5, v[1], 0, { e: e - 0.6 }); push('vlnpizz', 'rhythm', c.t + b, 0.5, v[2], 0, { e: e - 0.7 }); }
      } else if (kind === 'spic' || kind === 'spicSoft') {  // 3+3+2 heartbeat
        const x = kind === 'spicSoft' ? -0.9 : -0.3, acc = [0, 3, 6];
        for (let k = 0; k * 0.5 < c.d - 1e-6; k++) {
          const a = acc.includes(k % 8);
          push('vlaspic', 'rhythm', c.t + k * 0.5, 0.4, v[a ? 1 : 0], 0, { e: e + x + (a ? 0.4 : -0.3) });
          if (kind === 'spic') push(a ? 'vcspic' : 'vlnspic', 'rhythm', c.t + k * 0.5, 0.4, a ? low : v[2], 0, { e: e + x + (a ? 0.2 : -0.5) });
        }
      } else if (kind === 'drops') {                       // single plucks like rain off the roof
        for (let b = 0; b < c.d; b += 0.5) if (rnd.chance(b % 1 ? 0.3 : 0.18)) push('vlnpizz', 'rhythm', c.t + b, 0.5, rnd.pick(v) + 12, 0, { e: e - 0.5 });
      } else if (kind === 'mallet') {
        const pat = [0, 2, 1, 2, 0, 2, 1, 2];
        for (let k = 0; k * 0.5 < c.d - 1e-6; k++) if (k % 8 !== 3) push('marimba', 'rhythm', c.t + k * 0.5, 0.5, v[pat[k % 8]], 0, { e: e + (k % 4 ? -0.8 : -0.1) });
      }
    });
  }

  function percussion(kind, ctx, s, next, rnd, push, grand) {
    const { meter } = ctx, e = s.e, t0 = s.t, bars = s.bars, t1 = t0 + bars * meter;
    const hit = (name, t, x) => push('perc', 'perc', t, 1, 60, 0, { e: e + x, hit: name });
    const timp = (t, c, x, d) => push('timp', 'perc', t, d || 2, M.lowest(c.bass, 38), 0, { e: e + x });
    const roll = (t, d, c, from, to) => { const n = Math.round(d * 7); for (let k = 0; k < n; k++) timp(t + (d * k) / n, c, from + ((to - from) * k) / n, 0.6); };
    const barChord = (b) => M.chordAt(s.chords, t0 + b * meter);
    if (s.build) {
      hit('swell', t1, -0.4);                              // placed so that its peak lands on the climax
      roll(t1 - meter, meter, s.chords[s.chords.length - 1], -2.6, 0.2);
    }
    const open = !s.second;
    for (let b = 0; b < bars; b++) {
      const t = t0 + b * meter, c = barChord(b);
      switch (kind) {
        case 'light': if (b % 2 === 0) hit('triangle', t, -1); if (meter === 4 && e >= 4) { hit('snareTap', t + 1, -1.6); hit('snareTap', t + 3, -1.5); hit('snareTap', t + 3.5, -2); } break;
        case 'full':
          if (b === 0 && open) { hit('crash', t, -0.6); hit('bassdrum', t, -0.2); } else if (b === 4) hit('cymbal', t, -1.2);
          timp(t, c, b % 4 === 0 ? -0.2 : -1.1); if (b % 2) timp(t + 3, c, -1.4, 1);
          if (grand) { [0, 1.5, 2, 3, 3.5].forEach((x, k) => hit('snareTap', t + x, -1.5 - (k % 2) * 0.4)); if (b % 4 === 0) hit('bassdrum', t, -1); }
          hit('triangle', t + 2, -1.7); break;
        case 'shake': for (let k = 0; k < 8; k++) hit('shake', t + k * 0.5, k % 4 === 2 ? -0.9 : -1.9); if (b % 4 === 0) hit('triangle', t, -1.2); break;
        case 'bright': for (let k = 0; k < 8; k++) hit(k % 4 === 2 ? 'tamb' : 'shake', t + k * 0.5, k % 4 === 2 ? -1.4 : -2);
          if (b === 0 && open) hit('crash', t, -1.2); if (b % 2 === 0) timp(t, c, -1); hit('triangle', t + 1, -1.8); break;
        case 'tri': if (b % 2 === 0) hit('triangle', t, -1.3); hit('tamb', t + 2, -2); break;
        case 'waltz': if (b % 2 === 0) hit('triangle', t, -1.2); hit('shake', t + 1, -1.8); hit('shake', t + 2, -1.6); break;
        case 'waltzFull': if (b === 0 && open) { hit('crash', t, -0.8); hit('bassdrum', t, -0.4); } if (b % 2 === 0) timp(t, c, -0.8); else timp(t + 2, c, -1.5, 1);
          hit('tamb', t + 1, -1.8); hit('tamb', t + 2, -1.6); if (b % 4 === 0) hit('cymbal', t, -1.6); break;
        case 'deep': if (b % 2 === 0) { timp(t, c, -1); hit('bassdrum', t, -0.8); } if (b % 4 === 3) timp(t + 3, c, -1.8, 1); if (b === 0 && open && e >= 5) hit('crash', t, -1.2); break;
        case 'swell': if (b === 0 && open) { hit('cymbal', t, -0.8); timp(t, c, -0.6); } if (b === 4) timp(t, c, -1.2); break;
        case 'grand': if (b === 0 && open) { hit('crash', t, -0.8); hit('bassdrum', t, -0.5); } if (b % 2 === 0) timp(t, c, b % 4 ? -1.3 : -0.6); if (b === 6) hit('cymbal', t, -1.4); break;
        case 'taiko': case 'taikoFull': {
          const f = kind === 'taikoFull' ? 0 : -0.6;
          [[0, 0], [1.5, -0.7], [2, -0.4], [3, -0.5], [3.5, -0.9]].forEach(([x, v]) => hit('bassdrum', t + x, v + f - 0.3));
          [[1, -1], [2.5, -1.4]].forEach(([x, v]) => hit('wood', t + x, v)); if (b % 2) hit('bells', t + 2, -1.2);
          if (kind === 'taikoFull' && b === 0 && open) hit('crash', t, -1); if (b % 4 === 3) hit('bassdrum', t + 2.5, -0.8 + f); break;
        }
      }
    }
  }

  function counter(ctx, s, inst, lead, rnd, push) {
    const { meter } = ctx, key = inst === 'celli' ? 'celliLead' : inst; const [lo, hi, mid] = RANGE[key];
    const slots = [], t0 = s.t; const half = meter === 4 ? 2 : 3;
    const onsets = (a, b) => lead.filter((n) => n.t >= a - 1e-6 && n.t < b - 1e-6).length;
    for (let t = t0; t < t0 + s.bars * meter - 1e-6; t += half) {
      const parts = onsets(t, t + half) <= 1 ? (meter === 4 ? rnd.pick([[1, 1], [1, 1], [2], [1.5, 0.5]]) : rnd.pick([[1, 1, 1], [2, 1]])) : [half];
      let x = t; for (const d of parts) { slots.push({ t: x, d }); x += d; }
    }
    const leadAt = (t) => { let r = null; for (const n of lead) if (n.t <= t + 1e-6 && n.t + n.d > t + 1e-6) r = n; return r && r.p; };
    const above = mid > 74, centre = above ? mid + 2 : mid;
    let prevL = null;
    const full = slots.map((x, i) => {
      const c = M.chordAt(s.chords, x.t), L = leadAt(x.t);
      const o = { t: x.t, d: x.d, strong: strength(x.t - t0, meter) * 0.9 + 0.1, short: x.d < 1, chords: [{ c, part: 1 }], target: centre + 3 * Math.sin((i / slots.length) * Math.PI * 2 + 1), against: L, againstPrev: prevL };
      prevL = L; return o;
    });
    const steps = stepper(s.key, ctx.mode);
    let ps; try { ps = searchLine(full, { lo: Math.max(lo, centre - 9), hi: Math.min(hi, centre + 9), contour: 0.25, smooth: 1.2, memory: 0, noise: 0.4, tonic: s.key, steps, beam: 30 }, rnd).pitches; } catch (e) { return; }
    let last = null; const out = [];
    slots.forEach((x, i) => { if (last && last.p === ps[i] && last.d + x.d <= meter) last.d += x.d; else { last = { ...x, p: ps[i] }; out.push(last); } });
    out.forEach((n, i) => push(key === 'celliLead' ? 'celliLead' : inst, 'counter', n.t, n.d, n.p, 0, { e: s.e - 0.7, legato: i > 0, swell: n.d >= 2 ? 1 : 0 }));
  }

  // ======================================================================
  // Performance: tempo breathing, dynamics, human timing
  // ======================================================================
  function tempoMap(sections, beats, bpm, meter, amount) {
    const grid = 0.5, n = Math.ceil(beats / grid), cum = new Float64Array(n + 1), rate = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const t = i * grid; let s = sections[0]; for (const x of sections) if (x.t <= t + 1e-6) s = x;
      const len = s.bars * meter, x = (t - s.t) / len, half = (x * 2) % 1;
      let f = 1 + 0.018 * Math.sin(Math.PI * half) * amount;            // lean forward mid-phrase
      if (half > 0.82) f -= 0.05 * amount * ((half - 0.82) / 0.18);       // and breathe at its end
      if (s.build && x > 0.8) f -= 0.1 * amount * ((x - 0.8) / 0.2);
      if (s.id === 'A*') f += 0.015;
      if (s.id === 'I') f -= 0.03 * amount;
      if (s.outro) f -= (0.04 + 0.34 * Math.pow(x, 1.8)) * Math.min(1.2, 0.55 + 0.45 * amount);
      rate[i] = Math.max(0.45, f) * bpm; cum[i + 1] = cum[i] + (grid * 60) / rate[i];
    }
    const lead = 0.35;                                                    // room for pickups and slow attacks
    return {
      bpm, grid, rate: Array.from(rate),
      at(b) { if (b <= 0) return lead + (b * 60) / bpm; const k = Math.min(n - 1, Math.floor(b / grid)); return lead + cum[k] + ((b - k * grid) * 60) / rate[k]; },
    };
  }

  const ROLE = { lead: 0.13, double: -0.04, comp: -0.1, inner: -0.06, pad: -0.06, bass: 0, counter: 0.03, rhythm: -0.03, perc: 0, sparkle: -0.05, gliss: -0.02 };
  function perform(notes, sections, tempo, rnd, bpm) {
    const secAt = (t) => { let s = sections[0]; for (const x of sections) if (x.t <= t + 1e-6) s = x; return s; };
    const drift = {}; const beat = 60 / bpm;
    let chordT = -1;
    notes.sort((a, b) => a.t - b.t || a.p - b.p);
    for (const n of notes) {
      const s = secAt(Math.max(0, n.t)), x = Math.max(0, Math.min(1, (n.t - s.t) / (s.bars * (s.bars ? (sections[1].t / sections[0].bars) : 4))));
      const half = (x * 2) % 1;
      let v = 0.27 + 0.098 * n.e + (ROLE[n.role] || 0);
      v += 0.05 * Math.sin(Math.PI * Math.pow(half, 0.9)) - 0.02;                        // every four bars swells and settles
      if (s.build) v += -0.05 + 0.16 * x;
      if (s.outro) v -= 0.14 * x;
      if (n.role === 'lead' || n.role === 'counter') { v += 0.035 * (n.strong || 0); v += (n.p - (RANGE[n.inst] ? RANGE[n.inst][2] : 72)) * 0.004; if (n.orn) v -= 0.06; if (n.last) v -= 0.03; }
      else if (n.strong) v += 0.03 * n.strong;
      v += rnd.gauss() * (n.inst === 'piano' || n.inst === 'harp' ? 0.028 : 0.018);
      n.v = Math.max(0.06, Math.min(1, v));
      // timing
      drift[n.inst] = (drift[n.inst] || 0) * 0.8 + rnd.gauss() * 0.003;
      let off = drift[n.inst] + rnd.gauss() * (n.role === 'perc' ? 0.002 : 0.005);
      if (n.role === 'lead') off += n.inst === 'piano' ? -0.008 : 0.004;
      if (n.role === 'comp' && n.inst === 'piano') off += 0.004 + (n.t === chordT ? 0.006 : 0);
      chordT = n.t;
      if (n.role === 'gliss' || n.role === 'sparkle') off *= 0.5;
      n.time = Math.max(0.02, tempo.at(n.t) + off);
      n.dur = Math.max(0.06, tempo.at(n.t + n.d) - tempo.at(n.t));
    }
  }

  Object.assign(M, { compose, RANGE, _test: { searchLine, strength, buildForm, judge } });
  if (typeof module !== 'undefined') module.exports = M;
})(typeof globalThis !== 'undefined' ? globalThis : this);
