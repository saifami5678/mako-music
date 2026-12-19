/* Mako Music - engine.js
   Sampler, generated instruments, ambience, hall reverb, mixer, player and file renderer.

   How playback works: the piece is performed ahead of time in short sections, on the browser's own
   audio thread, with one stereo pair per mixer group. The live part only plays those sections through
   the faders and the hall. That keeps slow computers from crackling and lets the mixer react at once. */
(function (root) {
  const M = (root.Mako = root.Mako || {});
  const SR = 48000, mod = (a, n) => ((a % n) + n) % n;

  // ---------- instruments ----------
  /* group: mixer fader. trim: dB. pan. send: reverb. curve: velocity response. rel: release seconds. */
  const INST = {
    piano: { pack: 'piano', group: 'piano', trim: 0, pan: -0.04, send: 0.2, curve: 1.55, rel: 0.16, ring: 0.12, layers: [0.36, 0.62], soft: 1 },
    violins: { pack: 'violins', group: 'strings', trim: 0, pan: -0.34, send: 0.42, curve: 1.45, rel: 0.2, sus: 1, layers: [0.62] },
    violas: { pack: 'violas', group: 'strings', trim: -1, pan: 0.16, send: 0.42, curve: 1.45, rel: 0.24, sus: 1, layers: [0.64] },
    celli: { pack: 'celli', group: 'strings', trim: -1, pan: 0.32, send: 0.36, curve: 1.45, rel: 0.24, sus: 1, layers: [0.64] },
    celliLead: { pack: 'celli', group: 'strings', trim: 1.5, pan: 0.2, send: 0.38, curve: 1.4, rel: 0.18, sus: 1, layers: [0.5] },
    bass: { pack: 'bass', group: 'strings', trim: -1, pan: 0.4, send: 0.26, curve: 1.4, rel: 0.22, sus: 1 },
    vtrem: { pack: 'vtrem', group: 'strings', trim: -4, pan: -0.3, send: 0.5, curve: 1.4, rel: 0.4, sus: 1 },
    solovln: { pack: 'solovln', group: 'strings', trim: -1, pan: -0.12, send: 0.42, curve: 1.35, rel: 0.14, sus: 1 },
    flute: { pack: 'flute', group: 'winds', trim: 0, pan: -0.14, send: 0.44, curve: 1.35, rel: 0.11, sus: 1 },
    oboe: { pack: 'oboe', group: 'winds', trim: -2, pan: 0.12, send: 0.42, curve: 1.35, rel: 0.1, sus: 1 },
    clarinet: { pack: 'clarinet', group: 'winds', trim: -1, pan: 0.2, send: 0.42, curve: 1.35, rel: 0.11, sus: 1 },
    horn: { pack: 'horn', group: 'winds', trim: -1, pan: -0.28, send: 0.52, curve: 1.4, rel: 0.18, sus: 1, layers: [0.66] },
    accordion: { synth: 'accordion', group: 'winds', trim: -6, pan: 0.1, send: 0.3, curve: 1.2, rel: 0.08 },
    harp: { pack: 'harp', group: 'bells', trim: -2, pan: -0.42, send: 0.4, curve: 1.45, rel: 0.5, ring: 0.6 },
    celesta: { synth: 'celesta', group: 'bells', trim: -6, pan: 0.3, send: 0.45, curve: 1.3, rel: 0.5, ring: 1.2 },
    glock: { pack: 'glock', group: 'bells', trim: -6, pan: 0.36, send: 0.45, curve: 1.3, rel: 0.6, ring: 1.5 },
    marimba: { pack: 'marimba', group: 'bells', trim: -4, pan: 0.34, send: 0.3, curve: 1.4, rel: 0.3, ring: 0.5 },
    marimbaLead: { pack: 'marimba', group: 'bells', trim: -3, pan: 0.25, send: 0.3, curve: 1.4, rel: 0.3, ring: 0.5 },
    vlnpizz: { pack: 'vlnpizz', group: 'strings', trim: -4, pan: -0.34, send: 0.36, curve: 1.4, rel: 0.2, ring: 0.5 },
    vlapizz: { pack: 'vlapizz', group: 'strings', trim: -4, pan: 0.14, send: 0.34, curve: 1.4, rel: 0.2, ring: 0.5 },
    vcpizz: { pack: 'vcpizz', group: 'strings', trim: -2, pan: 0.32, send: 0.32, curve: 1.4, rel: 0.25, ring: 0.6 },
    bspizz: { pack: 'bspizz', group: 'strings', trim: -2, pan: 0.38, send: 0.26, curve: 1.4, rel: 0.3, ring: 0.8 },
    vlnspic: { pack: 'vlnspic', group: 'strings', trim: -5, pan: -0.36, send: 0.34, curve: 1.45, rel: 0.12, ring: 0.1 },
    vlaspic: { pack: 'vlaspic', group: 'strings', trim: -5, pan: 0.14, send: 0.34, curve: 1.45, rel: 0.12, ring: 0.1 },
    vcspic: { pack: 'vcspic', group: 'strings', trim: -4, pan: 0.34, send: 0.32, curve: 1.45, rel: 0.12, ring: 0.1 },
    timp: { pack: 'timp', group: 'perc', trim: -3, pan: 0.08, send: 0.42, curve: 1.5, rel: 0.5, ring: 0.8, layers: [0.6] },
    perc: { pack: 'perc', group: 'perc', trim: -6, pan: -0.1, send: 0.4, curve: 1.5, rel: 0.6, ring: 4 },
  };
  const HIT = {
    crash: [-9, -0.1], swell: [-8, 0.1], cymbal: [-10, 0.12], triangle: [-9, 0.4], tamb: [-9, 0.35], shake: [-10, 0.3], bassdrum: [-1, 0], bells: [-10, -0.35], snareTap: [-10, -0.2], wood: [-10, 0.3],
  };
  const GROUPS = [['piano', 'Piano'], ['strings', 'Strings'], ['winds', 'Winds and horn'], ['bells', 'Harp and bells'], ['perc', 'Percussion'], ['ambience', 'Ambience']];
  const db = (x) => Math.pow(10, x / 20);
  // balance by musical role in dB, set from loudness measurements: the melody should sit 1 to 4 dB above everything else
  const BALANCE = { lead: 2.5, double: 0.5, counter: 1.5, pad: -5, bass: -3, comp: -2, inner: -2, rhythm: -1.5, perc: 7, sparkle: 1, gliss: 1 }, SOLO = { flute: 1.5, oboe: 3, clarinet: 2.5, solovln: 3.5, horn: 2, celliLead: 1, celesta: -3.5, accordion: 0 };

  // ---------- sample packs: plain scripts, so they load from GitHub Pages and from a folder ----------
  const packs = {}, waiting = {}; let packBase = 'sounds/';
  M.pack = (name, zones) => { packs[name] = zones; };
  const PACK_MB = {};
  function loadPack(name) {
    if (packs[name]) return Promise.resolve();
    return (waiting[name] = waiting[name] || new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = packBase + name + '.js'; s.async = true;
      s.onload = () => (packs[name] ? ok() : no(new Error('The ' + name + ' sounds are damaged.')));
      s.onerror = () => { delete waiting[name]; s.remove(); no(new Error('Could not load the ' + name + ' sounds. Check that the sounds folder is next to index.html.')); };
      document.head.append(s);
    }));
  }
  const bytes = (b64) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  let decoder = null;
  async function decodeZone(z) {
    if (z.buf) return z.buf;
    decoder = decoder || new OfflineAudioContext(2, 1, SR);
    return (z.job = z.job || decoder.decodeAudioData(bytes(z.o)).then((b) => { z.buf = b; z.job = null; return b; }, () => { z.job = null; throw new Error('This browser cannot play the instrument files. Try a current version of Chrome, Edge or Firefox.'); }));
  }

  // when each note must be started: a cymbal swell begins seconds before its peak
  function queue(score) { if (!score.queue) { for (const n of score.notes) n.q = n.time - (n.hit === 'swell' ? 4 : 0.35); score.queue = score.notes.slice().sort((a, b) => a.q - b.q); } return score.queue; }
  function layerOf(I, v) { let k = 0; for (const t of I.layers || []) if (v >= t) k++; return k; }
  const turn = {};
  function zoneFor(n) {
    const I = INST[n.inst], zs = packs[I.pack]; if (!zs) return null;
    if (n.inst === 'perc') {
      const c = zs.filter((z) => z.n === n.hit); if (!c.length) return null;
      const want = n.v > 0.6 ? 1 : 0, l = c.filter((z) => (z.v || 0) === want), use = l.length ? l : c;
      return use[(turn[n.hit] = (turn[n.hit] || 0) + 1) % use.length];
    }
    const L = layerOf(I, n.v); let best = null, d = 1e9; const same = [];
    for (const z of zs) { const x = Math.abs(z.r - n.p) + Math.abs((z.v || 0) - L) * 40; if (x < d - 0.4) { d = x; best = z; same.length = 0; same.push(z); } else if (x < d + 0.4) same.push(z); }
    if (same.length > 1) { const k = n.inst + best.r; turn[k] = (turn[k] || 0) + 1; return same[turn[k] % same.length]; }
    return best;
  }

  /* Choose recordings instrument by instrument, always in score order, so a piece sounds the same every time */
  function assign(score, inst) {
    score.cast = score.cast || {}; if (score.cast[inst]) return; score.cast[inst] = true; for (const k in turn) if (inst === 'perc' ? M_HIT(k) : k.startsWith(inst)) delete turn[k];
    for (const n of score.notes) if (n.inst === inst) n.zone = zoneFor(n);
  }
  const M_HIT = (k) => k in HIT;
  let era = 0;
  // returns the recordings themselves: the caller keeps them even if a newer piece clears the shared copies meanwhile
  async function ensure(score, notes) {
    const insts = [...new Set(notes.map((n) => n.inst))]; await Promise.all(insts.map((i) => INST[i].pack && loadPack(INST[i].pack))); insts.forEach((i) => INST[i].pack && assign(score, i));
    const hold = new Map(); for (const n of notes) { if (INST[n.inst].synth === 'celesta') celesta(n.p); else if (n.hit === 'wood') wood(); else if (n.zone) { n.zone.era = era; hold.set(n.zone, n.zone.buf); } }
    await Promise.all([...hold].map(async ([z, b]) => { if (!b) hold.set(z, await decodeZone(z)); })); return hold;
  }
  /* Load and unpack every recording a piece needs in the background, in order of first use, and forget
     recordings that the last two pieces did not touch. */
  let current = null;
  async function warm(score) {
    if (current === score) return; current = score; era++;
    for (const p in packs) for (const z of packs[p]) if (z.buf && (z.era || 0) < era - 1) z.buf = null;
    const list = queue(score), insts = [...new Set(list.map((n) => n.inst))];
    for (const i of insts) { if (INST[i].pack) try { await loadPack(INST[i].pack); } catch (e) { continue; } if (current !== score) return; if (INST[i].pack) assign(score, i); }
    const seen = new Set();
    for (const n of list) {
      if (INST[n.inst].synth === 'celesta' || n.hit === 'wood') { const k = n.hit || n.p; if (!seen.has(k)) { seen.add(k); n.hit ? wood() : celesta(n.p); await rest(); } continue; }
      const z = n.zone; if (!z || seen.has(z)) continue; seen.add(z); z.era = era; if (!z.buf) { try { await decodeZone(z); } catch (e) { return; } await rest(); } if (current !== score) return;
    }
  }
  const rest = () => new Promise((r) => setTimeout(r, 0));

  // ---------- generated instruments ----------
  const cache = {};
  function modal(key, seconds, partials, click) {            // decaying partials with a soft hammer
    if (cache[key]) return cache[key];
    const n = Math.floor(seconds * SR), b = new AudioBuffer({ length: n, numberOfChannels: 1, sampleRate: SR }), d = b.getChannelData(0);
    for (const [f, a, tau] of partials) {
      if (f > 16000) continue; const w = (2 * Math.PI * f) / SR, c = 2 * Math.cos(w), k = Math.exp(-1 / (tau * SR)); let s0 = 0, s1 = Math.sin(w), g = a;
      for (let i = 0; i < n; i++) { d[i] += s0 * g; const t = c * s1 - s0; s0 = s1; s1 = t; g *= k; }
    }
    const r = M.rng(key); let lp = 0; for (let i = 0; i < 700; i++) { lp += 0.35 * (r() * 2 - 1 - lp); d[i] += lp * click * Math.exp(-i / 110); }
    for (let i = 0; i < 40; i++) d[i] *= i / 40; for (let i = 0; i < 4000; i++) d[n - 1 - i] *= i / 4000;
    return (cache[key] = b);
  }
  const celesta = (p) => {
    const f = 440 * Math.pow(2, (p - 69) / 12), t = 1.1 * Math.pow(2, (84 - p) / 24);
    return modal('cel' + p, 2.6, [[f, 0.42, t], [f * 1.0015, 0.16, t * 0.9], [f * 2.002, 0.05, t * 0.5], [f * 4.01, 0.11, t * 0.22], [f * 6.8, 0.03, t * 0.1], [f * 10.1, 0.02, 0.05]], 0.12);
  };
  const wood = () => modal('wood', 0.25, [[880, 0.5, 0.03], [1420, 0.3, 0.02], [2350, 0.15, 0.012]], 0.4);

  // ---------- ambience, made from noise and small chirps ----------
  function ambience(kind) {
    if (kind === 'none') return null;
    const key = 'amb' + kind; if (cache[key]) return cache[key];
    const sr = 24000, N = sr * 14, X = sr * 2, r = M.rng(key), L = new Float32Array(N + X), R = new Float32Array(N + X), n = N + X;
    const noise = (gain, lpf, hpf, env) => { for (const c of [L, R]) { let a = 0, b = 0, h = 0; for (let i = 0; i < n; i++) { const t = i / sr, e = env ? env(t, c === R) : [1, 1], k = Math.min(0.95, lpf * e[1]); a += k * (r() * 2 - 1 - a); b += k * (a - b); h += hpf * (b - h); c[i] += (b - h) * gain * e[0]; } } };
    const tone = (t, d, f0, f1, g, pan, am) => { let ph = 0; const s = Math.floor(t * sr), m = Math.floor(d * sr); for (let i = 0; i < m && s + i < n; i++) { const x = i / m; ph += (2 * Math.PI * (f0 + (f1 - f0) * x)) / sr; let v = Math.sin(ph) * g * Math.sin(Math.PI * Math.min(1, x * 1.02)); if (am) v *= 0.5 + 0.5 * Math.sin((2 * Math.PI * am * i) / sr); L[s + i] += v * (1 - pan); R[s + i] += v * pan; } };
    const birds = (count, g) => { for (let k = 0; k < count; k++) { const t = r() * 15, f = 2600 + r() * 2600, pan = 0.1 + 0.8 * r(), q = 1 + Math.floor(r() * 5), up = r() < 0.5 ? 1.22 : 0.82, gg = g * (0.3 + 0.7 * r()); for (let j = 0; j < q; j++) tone(t + j * (0.11 + 0.03 * r()), 0.07 + 0.05 * r(), f, f * up, gg, pan); } };
    const wave = (t, right) => { const a = 0.5 - 0.5 * Math.cos((2 * Math.PI * (t + (right ? 0.4 : 0))) / 7); return [0.25 + 1.1 * a * a, 0.35 + 0.9 * a]; };
    const gust = (t, right) => { const a = 0.5 + 0.28 * Math.sin((2 * Math.PI * t) / 7 + (right ? 0.7 : 0)) + 0.2 * Math.sin((2 * Math.PI * t) / 3.5 + 2); return [0.3 + a, 0.5 + a]; };
    if (kind === 'rain') {
      noise(0.16, 0.55, 0.1); noise(0.25, 0.04, 0.004);
      for (let k = 0; k < 2600; k++) { const f = 900 + 3800 * r() * r(); tone(r() * 15.9, 0.008 + 0.02 * r(), f, f * 1.4, 0.16 * r() * r(), r()); }
    } else if (kind === 'waves') noise(1.1, 0.07, 0.006, wave);
    else if (kind === 'wind') { noise(1.0, 0.05, 0.012, gust); birds(5, 0.02); }
    else if (kind === 'birds') { noise(0.3, 0.05, 0.01, gust); birds(26, 0.07); for (let k = 0; k < 3; k++) tone(1 + k * 5, 3.4, 5200, 5100, 0.018, 0.2 + 0.3 * k, 38); }
    else if (kind === 'town') { noise(0.6, 0.06, 0.006, wave); birds(9, 0.05); }
    else if (kind === 'crickets' || kind === 'night') {
      noise(kind === 'night' ? 0.5 : 0.2, 0.04, 0.008, gust);
      for (const [f, pan, rate, g] of [[4350, 0.2, 0.62, 0.05], [4720, 0.8, 0.83, 0.035], [3900, 0.55, 1.37, 0.025]]) for (let t = r() * 0.4; t < 15.5; t += rate * (0.95 + 0.1 * r())) for (let j = 0; j < 3; j++) tone(t + j * 0.045, 0.03, f, f, g * (0.7 + 0.3 * r()), pan);
      if (kind === 'night') for (const t of [3.2, 9.6]) { tone(t, 0.5, 410, 395, 0.06, 0.25); tone(t + 0.75, 0.22, 430, 410, 0.04, 0.25); }
    }
    const b = new AudioBuffer({ length: N, numberOfChannels: 2, sampleRate: sr });
    [L, R].forEach((c, k) => { const d = b.getChannelData(k); d.set(c.subarray(0, N)); for (let i = 0; i < X; i++) { const f = i / X; d[i] = c[i] * Math.sqrt(f) + c[N + i] * Math.sqrt(1 - f); } });
    return (cache[key] = b);
  }

  // ---------- concert hall impulse response ----------
  function hall() {
    if (cache.hall) return cache.hall;
    const secs = 2.9, n = Math.floor(secs * SR), b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: SR }), r = M.rng('hall');
    const bands = [[0.02, 2.5, 0.8], [0.1, 2.3, 0.85], [0.35, 1.75, 0.75], [1, 0.95, 0.4]];       // one-pole edge, decay time, level
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c), lp = [0, 0, 0], pre = Math.floor(0.021 * SR);
      const decay = bands.map((x) => Math.exp(-6.9078 / (x[1] * SR))), g = bands.map((x) => x[2]);
      for (let i = 0; i < n - pre; i++) {
        const w = r() * 2 - 1; let prev = 0, s = 0;
        for (let k = 0; k < 3; k++) { lp[k] += bands[k][0] * (w - lp[k]); s += (lp[k] - prev) * g[k] * (k === 0 ? 2.6 : k === 1 ? 1.5 : 1); prev = lp[k]; }
        s += (w - prev) * g[3]; for (let k = 0; k < 4; k++) g[k] *= decay[k];
        d[pre + i] = s * Math.min(1, i / (0.045 * SR) + 0.12);
      }
      for (let k = 0; k < 14; k++) { const t = Math.floor((0.009 + 0.075 * Math.pow(r(), 0.8)) * SR); d[t] += (r() < 0.5 ? -1 : 1) * 2.2 * Math.exp(-t / (0.05 * SR)); }
      for (let i = 0; i < 2000; i++) d[n - 1 - i] *= i / 2000;
    }
    return (cache.hall = b);
  }

  // ---------- mixing desk ----------
  const GROUP = ['piano', 'strings', 'winds', 'bells', 'perc'], SEND = { piano: 0.2, strings: 0.4, winds: 0.44, bells: 0.42, perc: 0.4 };
  const make = (ctx) => (t, p) => { const n = ctx['create' + t](); for (const k in p) if (n[k] instanceof AudioParam) n[k].value = p[k]; else n[k] = p[k]; return n; };
  function desk(ctx, mix, score, offline) {
    const N = make(ctx), g = { ctx, fader: {} };
    const sum = (g.dry = N('Gain', { gain: 1 })), verbIn = (g.send = N('BiquadFilter', { type: 'highpass', frequency: 170, Q: 0.5 })), conv = N('Convolver', {}); g.ret = N('Gain', { gain: mix.space ?? 1 });
    conv.buffer = hall(); verbIn.connect(conv).connect(g.ret).connect(sum);
    const rumble = N('BiquadFilter', { type: 'highpass', frequency: 28, Q: 0.6 }), mud = N('BiquadFilter', { type: 'peaking', frequency: 290, Q: 0.8, gain: -1.8 }), air = N('BiquadFilter', { type: 'highshelf', frequency: 7500, gain: 2 });
    const glue = N('DynamicsCompressor', { threshold: -22, knee: 22, ratio: 1.8, attack: 0.03, release: 0.28 }); g.out = N('Gain', { gain: 1 });
    sum.connect(rumble).connect(mud).connect(air).connect(glue).connect(g.out);
    if (offline) g.out.connect(ctx.destination);
    else {
      const push = N('Gain', { gain: db(mix.live ?? 0) }), lim = N('DynamicsCompressor', { threshold: -3, knee: 2, ratio: 20, attack: 0.002, release: 0.12 }); g.vol = N('Gain', { gain: mix.volume ?? 1 }); g.analyser = N('Analyser', { fftSize: 1024 });
      g.out.connect(push).connect(lim).connect(g.vol).connect(ctx.destination); g.vol.connect(g.analyser);
      const C = GROUP.length * 2; g.input = ctx.createChannelSplitter(C); GROUP.forEach((id, k) => { const m = ctx.createChannelMerger(2), f = (g.fader[id] = N('Gain', { gain: groupGain(mix, id) })), q = N('Gain', { gain: SEND[id] }); g.input.connect(m, k * 2, 0); g.input.connect(m, k * 2 + 1, 1); m.connect(f).connect(sum); f.connect(q).connect(verbIn); });
    }
    const amb = ambience(M.scene(score.scene).ambience);
    if (amb) { const src = N('BufferSource', { buffer: amb, loop: true }), env = N('Gain', { gain: 0 }), f = (g.fader.ambience = N('Gain', { gain: groupGain(mix, 'ambience') })); src.connect(env).connect(f).connect(sum); g.amb = { src, env }; }
    return g;
  }
  const groupGain = (mix, grp) => { const m = mix.groups && mix.groups[grp]; if (!m) return 1; const solo = Object.values(mix.groups).some((x) => x.solo); return m.mute || (solo && !m.solo) ? 0 : m.vol ?? 1; };
  function applyMix(g, mix) { const t = g.ctx.currentTime; for (const k in g.fader) g.fader[k].gain.setTargetAtTime(groupGain(mix, k), t, 0.03); g.ret.gain.setTargetAtTime(mix.space ?? 1, t, 0.05); g.vol.gain.setTargetAtTime(mix.volume ?? 1, t, 0.03); }
  function startAmbience(g, score, t0, from) {
    if (!g.amb) return; const e = g.amb.env.gain, end = t0 + score.duration - from, now = Math.max(t0, 0);
    e.setValueAtTime(0, now); e.linearRampToValueAtTime(0.075, now + 2.5); e.setValueAtTime(0.075, Math.max(now + 2.5, end - 5)); e.linearRampToValueAtTime(0, Math.max(now + 2.6, end - 0.2));
    g.amb.src.start(now, from % g.amb.src.buffer.duration); g.amb.src.stop(end + 0.2);
  }

  // ---------- one note ----------
  function playNote(g, n, t0, from) {
    const I = INST[n.inst], T = { input: g.bus(I), trim: db(I.trim) }, ctx = g.ctx;
    let on = t0 + n.time - from; const off = on + n.dur;
    const amp = Math.pow(n.v, I.curve) * T.trim * db(BALANCE[n.role] + (n.role === 'lead' ? SOLO[n.inst] || 0 : n.role === 'counter' && n.inst === 'celliLead' ? -3 : 0));
    if (I.synth === 'accordion') return accordion(g, n, on, off, amp, T);
    let buf, rate = 1, z = n.zone;
    if (I.synth === 'celesta') buf = celesta(n.p); else if (n.hit === 'wood') buf = wood(); else { buf = g.hold.get(z); if (!buf) return; if (n.inst !== 'perc') rate = Math.pow(2, (n.p - z.r) / 12); }
    const src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate;
    const env = ctx.createGain(), G = env.gain; let tail = src, level = amp * ((z && z.g) || 1), begin = on, offset = 0, stop;
    if (n.hit) {
      const [d, p] = HIT[n.hit]; level *= db(d); const pn = ctx.createStereoPanner(); pn.pan.value = p; tail.connect(pn); tail = pn;
      if (n.hit === 'swell') begin = on - z.pk;
    }
    // soft playing is darker
    // (the louder recordings are already bright, so only gentle notes need it)
    const cut = I.soft ? (n.v < 0.34 ? 1500 + 15000 * Math.pow(n.v, 1.25) + (n.p - 60) * 40 : 0) : I.sus && n.v < (I.layers ? 0.42 : 0.6) ? 2600 + 14500 * Math.pow(n.v, 1.1) + (n.p - 60) * 45 : 0;
    if (cut && cut < 13000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(700, cut); f.Q.value = 0.4; tail.connect(f); tail = f; }
    tail.connect(env); env.connect(T.input);

    if (I.sus) {
      // some soft recordings bloom slowly: skip into the bloom, and start a little early
      const lag = z.lag || 0.06, leg = n.legato; let rise;
      if (leg) { offset = Math.min(lag * 0.8, 0.6); begin = on - 0.035; rise = n.role === 'pad' || n.role === 'bass' ? 0.16 : 0.075; } else { offset = Math.max(0, lag - 0.2); begin = on - (Math.min(lag, 0.2) * 0.7) / rate; rise = offset ? 0.06 : 0.02; }
      src.loop = true; src.loopStart = z.ls; src.loopEnd = z.le;
      const len = off - begin, late = Math.max(0, t0 - begin); if (late > 0) { if (off - t0 < 0.15) return; offset += late * rate; if (offset > z.le) offset = z.ls + ((offset - z.ls) % (z.le - z.ls)); begin = t0; rise = 0.05; }
      G.setValueAtTime(0, begin);
      if (n.swell && len > 1.1) { G.linearRampToValueAtTime(level * 0.7, begin + rise); G.linearRampToValueAtTime(level * 1.08, begin + len * 0.5); G.linearRampToValueAtTime(level * 0.78, off); }
      else if (n.role === 'lead' && len > 0.9) { G.linearRampToValueAtTime(level * 0.88, begin + rise); G.linearRampToValueAtTime(level * 1.06, begin + Math.min(len * 0.45, 1.1)); G.linearRampToValueAtTime(level * 0.82, off); }
      else { G.linearRampToValueAtTime(level, begin + rise); G.setValueAtTime(level, Math.max(begin + rise, off)); }
      const rel = n.role === 'pad' ? I.rel * 1.5 : I.rel; G.setTargetAtTime(0, Math.max(begin + rise, off), rel / 2.5); stop = off + rel * 2.6;
    } else {
      const late = t0 - begin; if (late > 0) { if (late > 1.2 && n.hit !== 'swell' && !(n.inst === 'piano' && n.dur > late)) return; offset = late * rate; if (offset > buf.duration - 0.05) return; begin = t0; G.setValueAtTime(0, begin); G.linearRampToValueAtTime(level, begin + 0.02); } else G.setValueAtTime(level, begin);
      const ring = off + (I.ring || 0); stop = Math.min(begin + (buf.duration - offset) / rate, ring + I.rel * 5); if (ring < stop) G.setTargetAtTime(0, Math.max(begin + 0.03, ring), I.rel);
    }
    src.start(Math.max(0, begin), offset); src.stop(Math.max(begin + 0.03, stop));
    g.voices.push({ end: stop + 0.1, env, src });
  }
  function accordion(g, n, on, off, amp, T) {
    const ctx = g.ctx; on = Math.max(on, 0.001); if (off < on + 0.03) return;
    if (!g.reed) { const h = [0, 1, 0.72, 0.5, 0.42, 0.26, 0.22, 0.14, 0.11, 0.08, 0.06, 0.04, 0.03]; g.reed = ctx.createPeriodicWave(new Float32Array(h.length), new Float32Array(h)); }
    const env = ctx.createGain(), f = ctx.createBiquadFilter(), G = env.gain; f.type = 'lowpass'; f.frequency.value = 1700 + 3600 * n.v; f.Q.value = 0.5; f.connect(env); env.connect(T.input);
    let last; for (const [c, a] of [[-7, 0.34], [6, 0.34], [1200, 0.06]]) { const o = ctx.createOscillator(), q = ctx.createGain(); o.setPeriodicWave(g.reed); o.frequency.value = 440 * Math.pow(2, (n.p - 69) / 12); o.detune.value = c; q.gain.value = a; o.connect(q).connect(f); o.start(on); o.stop(off + 0.3); last = o; }
    const len = off - on; G.setValueAtTime(0, on); G.linearRampToValueAtTime(amp * 0.85, on + Math.min(0.045, len * 0.4)); if (len > 0.5) G.linearRampToValueAtTime(amp, on + len * 0.5); G.setTargetAtTime(0, Math.max(on + 0.05, off - 0.02), 0.035);
    g.voices.push({ end: off + 0.4, env, src: last });
  }
  function sweep(g, now) { let k = 0; for (const v of g.voices) { if (v.end < now) { try { v.env.disconnect(); v.src.disconnect(); } catch (e) { /* already gone */ } } else g.voices[k++] = v; } g.voices.length = k; }

  // how long a note is heard, release included
  function endOf(n, hold) {
    const I = INST[n.inst], off = n.time + n.dur; if (I.synth === 'accordion') return off + 0.35; if (I.sus) return off + I.rel * (n.role === 'pad' ? 3.9 : 2.6) + 0.05;
    const z = n.zone, len = n.hit === 'wood' ? 0.25 : I.synth ? 2.6 : z ? hold.get(z).duration / (n.inst === 'perc' ? 1 : Math.pow(2, (n.p - z.r) / 12)) : 0; return Math.min(n.time - (n.hit === 'swell' && z ? z.pk : 0) + len, off + (I.ring || 0) + I.rel * 5) + 0.02;
  }

  /* Perform the notes that start within [T, T + len). Their tails run past the end and overlap the next section. */
  async function section(score, T, len, resume) {
    const list = queue(score), notes = []; for (const n of list) { if (n.q >= T + len) break; if (n.q >= T || (resume && n.time + n.dur + 2 > T)) notes.push(n); }
    if (!notes.length) return null; const hold = await ensure(score, notes);
    let end = T + 0.1; for (const n of notes) end = Math.max(end, endOf(n, hold)); const dur = end - T, C = GROUP.length * 2, ctx = new OfflineAudioContext(C, Math.ceil(dur * SR), SR); ctx.destination.channelInterpretation = 'discrete';
    const merge = ctx.createChannelMerger(C), pair = {}, buses = {}; merge.connect(ctx.destination);
    const g = { ctx, voices: [], hold, bus(I) {
      const key = I.group + Math.round(I.pan * 10); if (buses[key]) return buses[key];
      if (!pair[I.group]) { const q = ctx.createChannelSplitter(2), k = GROUP.indexOf(I.group) * 2; q.connect(merge, 0, k); q.connect(merge, 1, k + 1); pair[I.group] = q; }
      const p = ctx.createStereoPanner(); p.pan.value = I.pan; p.connect(pair[I.group]); return (buses[key] = p);
    } };
    // a waiting note costs as much as a sounding one, so hand notes over just before they begin
    let k = 0; const fill = (until) => { while (k < notes.length && notes[k].q - T < until) playNote(g, notes[k++], 0, T); };
    if (typeof ctx.suspend === 'function') { const step = 0.25; fill(step * 1.2); for (let t = step; t < dur - 0.05 && t <= len + step; t += step) ctx.suspend(t).then(() => { sweep(g, t); fill(t + step * 1.2); ctx.resume(); }); for (let t = Math.ceil(len) + 1; t < dur - 0.1; t++) ctx.suspend(t).then(() => { sweep(g, t); ctx.resume(); }); } else fill(Infinity);
    return ctx.startRendering();
  }
  const lastStart = (score) => { const q = queue(score); return q[q.length - 1].q + 0.01; };
  const CHUNK = typeof OfflineAudioContext !== 'undefined' && OfflineAudioContext.prototype.suspend ? 8 : 3;

  // ---------- player ----------
  const HEAD = [3, 5];                                       // seconds in the first two sections, short so that music starts quickly
  class Player {
    constructor() { this.mix = { groups: {}, space: 1, volume: 0.9, live: 0 }; this.state = 'stopped'; this.pos = 0; this.ticket = 0; this.onchange = null; this.ahead = 22; }
    context() { if (!this.ctx) this.ctx = new AudioContext({ sampleRate: SR, latencyHint: 'playback' }); return this.ctx; }
    set(state, note) { this.state = state; if (this.onchange) this.onchange(state, note); }
    load(score) { this.halt(); this.score = score; this.pos = 0; this.state = 'stopped'; }
    time() { return this.g && this.t0 !== null ? Math.max(0, Math.min(this.score.duration, this.ctx.currentTime - this.t0 + this.from)) : this.pos; }
    // perform the opening before anyone presses play, so the music starts at once
    prepare() { const s = this.score; if (!s || s.head || this.state !== 'stopped') return; warm(s); s.head = HEAD.map((len, k) => { const p = section(s, k ? HEAD[0] : 0, len, !k); p.catch(() => { s.head = null; }); return p; }); }
    async play(from) {
      if (!this.score) return; const ctx = this.context();
      if (this.state === 'paused' && from === undefined && this.g) { this.set('playing'); if (!this.starved) await ctx.resume(); return; }
      from = from ?? this.pos; if (from >= this.score.duration - 0.5) from = 0; this.halt(); const ticket = this.ticket, score = this.score, stale = () => ticket !== this.ticket; ctx.resume();
      this.pos = this.from = from; this.t0 = null; this.starved = false; this.full = false; this.set('loading', 'Tuning up…'); warm(score);
      try {
        const last = lastStart(score), asked = performance.now(), head = from === 0 && score.head, held = []; let T = from, n = 0, horizon = from;
        const next = () => { const len = HEAD[n] || CHUNK, j = { T, len }; j.p = (head && head[n]) || section(score, T, len, T === from); j.p.catch(() => {}); T += len; n++; return j; };
        const put = (j, buf) => { const g = this.g, s = ctx.createBufferSource(), when = this.t0 + j.T - from, late = Math.max(0, ctx.currentTime + 0.02 - when); s.buffer = buf; s.connect(g.input); if (late < buf.duration) { s.start(when + late, late); g.live.add(s); s.onended = () => { s.disconnect(); s.buffer = null; g.live.delete(s); }; } };
        const jobs = [next()]; if (T < last) jobs.push(next());
        while (jobs.length) {
          const j = jobs.shift(), buf = await j.p; if (stale()) return;
          if (!this.g) {
            // a slow computer gets a longer head start: wait for enough music to cover the next stretch
            held.push([j, buf]); const took = (performance.now() - asked) / 1000, done = j.T + j.len - from; if (jobs.length && done < Math.min(16, took * 1.6)) { if (T < last) jobs.push(next()); continue; }
            this.g = desk(ctx, this.mix, score, false); this.g.live = new Set(); await ctx.resume(); if (stale()) return; this.t0 = ctx.currentTime + 0.15; startAmbience(this.g, score, this.t0, from); this.set('playing'); this.timer = setInterval(() => this.watch(), 100);
            for (const [h, b] of held) if (b) put(h, b); held.length = 0;
          } else if (buf) put(j, buf);
          this.horizon = horizon = j.T + j.len; if (T < last) jobs.push(next()); else if (!jobs.length) this.full = true;
          if (this.starved) { this.starved = false; if (this.state === 'playing') { ctx.resume(); this.set('playing', ''); } }
          while (!stale() && horizon - this.time() > this.ahead) await new Promise((r) => setTimeout(r, 200)); if (stale()) return;
        }
      } catch (e) { if (stale()) return; console.error(e); this.halt(); this.set('stopped', e.message || 'Playback failed.'); }
    }
    watch() {                                                // if a very slow computer falls behind, wait instead of stuttering
      const t = this.time(); if (t >= this.score.duration - 0.02) { this.halt(); this.pos = 0; this.set('stopped'); return; }
      if (!this.full && !this.starved && this.state === 'playing' && this.horizon - t < (document.hidden ? 1.4 : 0.3)) { this.starved = true; this.ctx.suspend(); this.set('playing', 'One moment, the players are catching up…'); }
    }
    // enough music ready that other work can have the computer for a moment
    get calm() { return this.state === 'playing' ? !this.starved && (this.full || this.horizon - this.time() > 12) : this.state !== 'loading'; }
    halt() {
      this.ticket++; clearInterval(this.timer); const g = this.g, ctx = this.ctx; if (!g) return; this.g = null; const end = () => { for (const s of g.live) try { s.stop(); s.disconnect(); } catch (e) { /* ended */ } if (g.amb) try { g.amb.src.stop(); } catch (e) { /* ended */ } g.vol.disconnect(); g.input.disconnect(); };
      if (ctx.state !== 'running') return end(); const t = ctx.currentTime; g.out.gain.setTargetAtTime(0, t, 0.02); setTimeout(end, 150);
    }
    pause() { if (this.state !== 'playing') return; this.ctx.suspend(); this.set('paused'); }
    stop() { this.halt(); this.pos = 0; this.set('stopped'); }
    seek(t) { t = Math.max(0, Math.min(this.score.duration - 1, t)); if (this.state === 'playing' || this.state === 'loading') return this.play(t); this.halt(); this.pos = t; this.state = 'stopped'; }
    setMix() { if (this.g) applyMix(this.g, this.mix); }
  }

  // ---------- file renderer: the same sections through the same desk, faster than real time where possible ----------
  async function render(whole, mix, onProgress, seconds, turn) {    // turn(): waits while something more urgent, such as playback, needs the computer
    // silent groups are left out, which makes stems quick
    const live = GROUP.filter((id) => groupGain(mix, id) > 0), score = live.length === GROUP.length ? whole : { ...whole, queue: null, notes: whole.notes.filter((n) => live.includes(INST[n.inst].group)) }, any = score.notes.length > 0;
    const dur = seconds || score.duration, n = Math.ceil(dur * SR), dry = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: SR }), wet = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: SR }), last = any ? Math.min(dur, lastStart(score)) : 0, from = any ? Math.min(0, queue(score)[0].q) : 0;
    const out = [0, 1].map((c) => [dry.getChannelData(c), wet.getChannelData(c)]), jobs = []; for (let T = from; T < last; T += CHUNK) jobs.push(T); let i = 0, done = 0; warm(whole);
    const work = async (second) => { while (i < jobs.length) {
      if (turn) { await turn(second); if (i >= jobs.length) break; }
      const T = jobs[i++], b = await section(score, T, CHUNK, false); done++; onProgress && onProgress((0.85 * done) / jobs.length); if (!b) continue; const o = Math.round(T * SR);
      GROUP.forEach((id, k) => { const g = groupGain(mix, id), w = g * SEND[id]; if (!g) return; for (let c = 0; c < 2; c++) { const d = b.getChannelData(k * 2 + c), [a, v] = out[c], s = Math.max(0, -o), e = Math.min(d.length, n - o); for (let x = s; x < e; x++) { const y = d[x]; a[o + x] += y * g; v[o + x] += y * w; } } });
    } };
    const stop = (e) => { i = jobs.length; throw e; }; await Promise.all([work(false).catch(stop), work(true).catch(stop)]); if (turn) await turn(false);
    const ctx = new OfflineAudioContext(2, n, SR), g = desk(ctx, mix, score, true); for (const [b, to] of [[dry, g.dry], [wet, g.send]]) { const s = ctx.createBufferSource(); s.buffer = b; s.connect(to); s.start(); } startAmbience(g, score, 0, 0);
    const r = await ctx.startRendering(); onProgress && onProgress(1); return [r.getChannelData(0), r.getChannelData(1)];
  }

  Object.assign(M, { INST, GROUPS, Player, engine: { render, section, desk, loadPack, packs, ambience, hall, setBase: (b) => { packBase = b; } } });
})(typeof globalThis !== 'undefined' ? globalThis : this);
