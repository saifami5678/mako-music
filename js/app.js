/* Mako Music - app.js : the studio itself */
(function () {
  const M = window.Mako, $ = (id) => document.getElementById(id);
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('mako.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('mako.' + k, JSON.stringify(v)); } catch { /* private window */ } } };
  const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const LEADS = [['', 'Automatic'], ['piano', 'Piano'], ['flute', 'Flute'], ['oboe', 'Oboe'], ['clarinet', 'Clarinet'], ['solovln', 'Solo violin'], ['violins', 'Violins'], ['celliLead', 'Cellos'], ['horn', 'French horn'], ['accordion', 'Accordion'], ['celesta', 'Celesta']];
  const LEADNAME = Object.fromEntries(LEADS);

  // ---------- a piece is only a few numbers, so saving and sharing is tiny ----------
  const START = { scene: 'sky', seed: 3, mel: null, har: null, arr: null, sec: 120, full: 2, key: null, bpm: null, rub: 1, lift: true, lead: null, motif: null };
  const FIELDS = { scene: 's', seed: 'n', mel: 'm', har: 'h', arr: 'a', sec: 'l', full: 'p', key: 'k', bpm: 't', rub: 'b', lift: 'c', lead: 'v', motif: 'o' };
  function clean(x) {
    const o = { ...START, ...x }, num = (v, lo, hi, d) => (v !== null && v !== '' && Number.isFinite(+v) ? Math.max(lo, Math.min(hi, +v)) : d);
    o.scene = M.SCENES.some((s) => s.id === o.scene) ? o.scene : 'sky';
    for (const k of ['seed', 'mel', 'har', 'arr']) o[k] = num(o[k], 0, 1e9, k === 'seed' ? 3 : null);
    o.sec = num(o.sec, 45, 300, 120); o.full = Math.round(num(o.full, 0, 2, 2)); o.key = num(o.key, 0, 11, null); o.bpm = num(o.bpm, 40, 200, null); o.rub = num(o.rub, 0, 2, 1); o.lift = o.lift !== false && o.lift !== '0';
    o.lead = LEADNAME[o.lead] && o.lead ? o.lead : null; o.motif = Array.isArray(o.motif) && o.motif.length > 1 ? o.motif.slice(0, 8).map((p) => num(p, 36, 96, 60)) : null; return o;
  }
  const toHash = (p) => '#' + Object.entries(FIELDS).filter(([k]) => p[k] !== null && p[k] !== undefined && p[k] !== START[k] || k === 'scene' || k === 'seed').map(([k, c]) => c + '=' + encodeURIComponent(k === 'motif' ? p[k].join('.') : k === 'lift' ? (p[k] ? 1 : 0) : p[k])).join('&');
  function fromHash(h) { if (!/[#&]s=/.test(h)) return null; const q = new URLSearchParams(h.slice(1)), o = {}; for (const k in FIELDS) if (q.has(FIELDS[k])) o[k] = k === 'motif' ? q.get('o').split('.').map(Number) : q.get(FIELDS[k]); return clean(o); }

  let piece = fromHash(location.hash) || clean(store.get('piece', START)), score = null, history = [], busy = false, taking = false, motif = piece.motif ? piece.motif.slice() : [];
  const player = new M.Player(), stage = new M.Stage($('stage')); player.mix = { ...player.mix, ...store.get('mix', {}), live: -2 }; player.mix.groups = player.mix.groups || {};
  const say = (t) => { $('status').textContent = t; };
  const newSeed = () => Math.floor(Math.random() * 1e9);
  const breathe = () => new Promise((r) => setTimeout(r, 30));

  // ---------- compose ----------
  async function make(change, { play = player.state === 'playing' || player.state === 'loading', remember = true } = {}) {
    if (busy) return; busy = true; document.body.classList.add('busy'); say('Composing…'); await breathe();
    const before = piece, next = clean({ ...piece, ...change });
    try {
      const s = M.compose({ scene: next.scene, seed: next.seed, seedMelody: next.mel ?? undefined, seedHarmony: next.har ?? undefined, seedArrange: next.arr ?? undefined, seconds: next.sec, fullness: next.full, key: next.key ?? undefined, bpm: next.bpm ?? undefined, rubato: next.rub, lift: next.lift, lead: next.lead ?? undefined, motif: next.motif ?? undefined });
      if (remember && score) { history.push(before); if (history.length > 40) history.shift(); }
      piece = next; score = s; player.load(s); store.set('piece', piece); say(''); show();
    } catch (e) { console.error(e); say('That did not work out. Try another piece.'); play = false; }
    busy = false; document.body.classList.remove('busy'); if (play) start(); else if (score && !(navigator.connection && navigator.connection.saveData)) { const s = score; setTimeout(() => { if (s === score) player.prepare(); }, 700); }
  }
  const start = (from) => { if (score) player.play(from); };
  const toggle = () => { if (player.state === 'playing') player.pause(); else if (player.state !== 'loading') start(); };
  const mark = () => { const on = player.state === 'playing'; $('play').classList.toggle('playing', on); $('play').classList.toggle('loading', player.state === 'loading'); $('play').setAttribute('aria-label', on ? 'Pause' : 'Play'); };
  const seek = (t) => { if (!score) return; player.seek(t); if (player.state !== 'playing') { drawRoll(); tick(); } };
  player.onchange = (state, note) => { mark(); say(note || ''); if (state === 'stopped') { drawRoll(); tick(); } };

  // ---------- show the piece ----------
  function show() {
    const sc = M.scene(piece.scene), look = M.LOOK[piece.scene]; const st = document.documentElement.style; st.setProperty('--ground', look.ground); st.setProperty('--accent', look.accent); st.setProperty('--shade', `color-mix(in srgb, ${look.top} 55%, #061c38)`); document.querySelector('meta[name=theme-color]').content = look.ground;
    $('title').textContent = score.title.replace(/-/g, '\u2011'); document.title = score.title + ' · Mako Music'; $('facts').textContent = `${sc.line} ${score.keyName}, ${score.bpm} beats a minute, ${fmt(score.duration)}.`;
    stage.set(piece.scene); for (const b of $('scenes').children) b.setAttribute('aria-checked', b.dataset.id === piece.scene);
    for (const b of $('len').children) b.setAttribute('aria-checked', +b.dataset.v === piece.sec); for (const b of $('full').children) b.setAttribute('aria-checked', +b.dataset.v === piece.full);
    $('key').value = piece.key ?? ''; $('lead').value = piece.lead ?? ''; const t = $('tempo'); t.min = Math.round(sc.bpm[0] * 0.8); t.max = Math.round(sc.bpm[1] * 1.2); t.value = score.bpm; $('tempoOut').textContent = score.bpm;
    $('rubato').value = piece.rub; $('rubatoOut').textContent = piece.rub < 0.35 ? 'steady' : piece.rub < 1.35 ? 'natural' : 'free'; $('lift').checked = piece.lift; $('undo').disabled = !history.length; mark();
    $('total').textContent = fmt(score.duration); $('roll').setAttribute('aria-valuemax', Math.round(score.duration));
    const P = $('parts'); P.replaceChildren(...score.sections.map((s, i) => { const a = s.time, b = i + 1 < score.sections.length ? score.sections[i + 1].time : score.duration, same = i && score.sections[i - 1].label === s.label; const n = el('span', { textContent: same ? '' : s.label }); n.style.left = (100 * a) / score.duration + '%'; let e = b; for (let k = i + 1; k < score.sections.length && score.sections[k].label === s.label; k++) e = k + 1 < score.sections.length ? score.sections[k + 1].time : score.duration; n.style.width = (100 * (e - a)) / score.duration + '%'; return n; }));
    back = null; fitParts(); drawRoll(); tick(true);
  }
  const fitParts = () => { for (const n of $('parts').children) n.style.visibility = n.scrollWidth > n.clientWidth + 1 ? 'hidden' : ''; };    // no half words on small screens

  // ---------- the score picture ----------
  let back = null; const HUE = { piano: '#ffffff', strings: '#ffc9a8', winds: '#a9e5ff', bells: '#d8c6ff', perc: '#ffffff' };
  function drawRoll() {
    const c = $('roll'), d = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (!w || !score) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; back = null; }
    if (!back) {
      back = document.createElement('canvas'); back.width = w; back.height = h; const g = back.getContext('2d'), X = (t) => (t / score.duration) * w, Y = (p) => h * (1 - (p - 26) / 76) ;
      score.sections.forEach((s, i) => { if (i % 2) { const b = i + 1 < score.sections.length ? score.sections[i + 1].time : score.duration; g.fillStyle = 'rgba(255,255,255,.045)'; g.fillRect(X(s.time), 0, X(b) - X(s.time), h); } });
      for (const pass of [0, 1]) for (const n of score.notes) { const I = M.INST[n.inst], lead = n.role === 'lead'; if (n.hit || lead !== !!pass) continue; g.globalAlpha = lead ? 1 : 0.16 + 0.34 * n.v; g.fillStyle = lead ? M.LOOK[piece.scene].accent : HUE[I.group]; const th = lead ? h * 0.034 : h * 0.014; g.fillRect(X(n.time), Y(n.p) - th / 2, Math.max(d, X(n.dur) - d * 0.6), th); }
      g.globalAlpha = 1;
    }
    const g = c.getContext('2d'), x = (player.time() / score.duration) * w; g.clearRect(0, 0, w, h); g.globalAlpha = 0.5; g.drawImage(back, 0, 0); g.globalAlpha = 1; if (x > 0) g.drawImage(back, 0, 0, x, h, 0, 0, x, h); g.fillStyle = '#fffdf4'; g.fillRect(x - d, 0, 2 * d, h);
  }
  const roll = $('roll'); const at = (e) => { const b = roll.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)) * score.duration; };
  let drag = false; roll.onpointerdown = (e) => { drag = true; roll.setPointerCapture(e.pointerId); if (player.state !== 'playing') seek(at(e)); }; roll.onpointermove = (e) => { if (drag && player.state !== 'playing') seek(at(e)); }; roll.onpointerup = (e) => { if (drag) seek(at(e)); drag = false; };

  let lastChord = -1, lastPart = -1, leadK = 0, lastT = 0; const level = new Uint8Array(512);
  function tick(force) {
    if (!score) return; const t = player.time(), find = (a) => { let k = 0; for (let i = 0; i < a.length; i++) if (a[i].time <= t + 0.03) k = i; return k; };
    $('clock').textContent = fmt(t); roll.setAttribute('aria-valuenow', Math.round(t)); roll.setAttribute('aria-valuetext', fmt(t)); const c = find(score.chords), p = find(score.sections);
    if (force === true || c !== lastChord) { lastChord = c; $('chord').textContent = score.chords[c].name; }
    if (force === true || p !== lastPart) { lastPart = p; const s = score.sections[p]; $('part').textContent = s.label + (s.lead ? ', ' + (LEADNAME[s.lead] || s.lead).toLowerCase() : ''); [...$('parts').children].forEach((n, i) => n.classList.toggle('on', score.sections[i].label === s.label && i <= p && score.sections.slice(i, p + 1).every((q) => q.label === s.label))); }
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)'); let prev = performance.now(), visible = true; new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe($('top'));
  function frame(now) {
    requestAnimationFrame(frame); const dt = (now - prev) / 1000; if (dt < 0.032) return; prev = now; const on = player.state === 'playing'; if (document.hidden) return;
    let lv = 0; if (on && player.g) { player.g.analyser.getByteTimeDomainData(level); let s = 0; for (const v of level) s += (v - 128) * (v - 128); lv = Math.min(1, Math.sqrt(s / level.length) / 28); }
    if (on) { const t = player.time(), L = score.leads; if (t < lastT - 0.1 || t > lastT + 2) leadK = L.findIndex((n) => n.time >= t); lastT = t; while (leadK >= 0 && leadK < L.length && L[leadK].time <= t) { if (visible && !still.matches) stage.note(0.08 + 0.84 * ((L[leadK].p - 52) / 44), L[leadK].v); leadK++; } tick(); drawRoll(); }
    if (visible && !still.matches) stage.step(Math.min(0.1, dt), on, lv);
  }

  // ---------- controls ----------
  for (const s of M.SCENES) { const cv = el('canvas', { width: 208, height: 182 }), b = el('button', { type: 'button' }, cv, s.name); b.dataset.id = s.id; b.setAttribute('role', 'radio'); b.onclick = () => make({ scene: s.id, seed: newSeed(), mel: null, har: null, arr: null, key: null, bpm: null, lead: null }); $('scenes').append(b); }
  const seg = (id, opts, key) => opts.forEach(([v, t]) => { const b = el('button', { type: 'button', textContent: t }); b.dataset.v = v; b.setAttribute('role', 'radio'); b.onclick = () => make({ [key]: v }); $(id).append(b); });
  seg('len', [[60, '1 min'], [120, '2'], [180, '3'], [240, '4']], 'sec'); seg('full', [[0, 'Few'], [1, 'Chamber'], [2, 'Orchestra']], 'full');
  $('key').append(el('option', { value: '', textContent: 'Automatic' }), ...['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯ or G♭', 'G', 'A♭', 'A', 'B♭', 'B'].map((n, i) => el('option', { value: i, textContent: n }))); $('lead').append(...LEADS.map(([v, t]) => el('option', { value: v, textContent: t })));
  $('key').onchange = (e) => make({ key: e.target.value === '' ? null : +e.target.value }); $('lead').onchange = (e) => make({ lead: e.target.value || null });
  $('tempo').oninput = (e) => { $('tempoOut').textContent = e.target.value; }; $('tempo').onchange = (e) => make({ bpm: +e.target.value }); $('rubato').onchange = (e) => make({ rub: +e.target.value }); $('lift').onchange = (e) => make({ lift: e.target.checked });
  const fresh = () => make({ seed: newSeed(), mel: null, har: null, arr: null, motif: null, bpm: null }, { play: true });
  $('play').onclick = toggle; $('fresh').onclick = fresh; $('rMel').onclick = () => make({ mel: newSeed(), motif: null }); $('rHar').onclick = () => make({ har: newSeed() }); $('rArr').onclick = () => make({ arr: newSeed() });
  $('undo').onclick = () => { const p = history.pop(); if (p) { motif = p.motif ? p.motif.slice() : []; drawKeys(); make(p, { remember: false }); } };

  // your own tune
  const W = [0, 2, 4, 5, 7, 9, 11]; let whites = 0;
  for (let p = 60; p <= 84; p++) { const white = W.includes(p % 12), b = el('button', { type: 'button', className: white ? 'w' : 'b' }); b.dataset.p = p; b.setAttribute('aria-label', M.noteName(p % 12, false) + (Math.floor(p / 12) - 1)); if (white) whites++; else b.style.left = `calc(${(whites / 15) * 100}% - 2.35%)`; b.onclick = () => { if (motif.length < 8) motif.push(p); drawKeys(); ping(p); }; $('keys').append(b); }
  function drawKeys() { for (const b of $('keys').children) { const p = +b.dataset.p, k = motif.map((m, i) => (m === p ? i + 1 : 0)).filter(Boolean); b.textContent = k.length > 2 ? k.length + '×' : k.join(' '); b.classList.toggle('hit', !!k.length); } $('motifUse').disabled = motif.length < 3; $('motifClear').disabled = !motif.length; $('motifHint').textContent = motif.length ? `${motif.length} of 8 notes: ${motif.map((p) => M.noteName(p % 12, false)).join(' ')}` : 'Tap three to eight notes. The theme grows out of them.'; }
  let pinger = null; function ping(p) { const c = (pinger = pinger || new AudioContext()); c.resume(); const t = c.currentTime + 0.01, g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.006); g.gain.setTargetAtTime(0, t + 0.02, 0.28); g.connect(c.destination); [[1, 1], [2, 0.3], [4, 0.1]].forEach(([m, a]) => { const o = c.createOscillator(), q = c.createGain(); q.gain.value = a; o.frequency.value = 440 * 2 ** ((p - 69) / 12) * m; o.connect(q).connect(g); o.start(t); o.stop(t + 1.6); }); }
  $('motifUse').onclick = () => make({ motif: motif.slice(), mel: newSeed() }, { play: true }); $('motifClear').onclick = () => { motif = []; drawKeys(); };

  // mixer
  const mixChanged = () => { player.setMix(); store.set('mix', { groups: player.mix.groups, space: player.mix.space, volume: player.mix.volume }); };
  for (const [id, name] of M.GROUPS) { const m = (player.mix.groups[id] = { vol: 1, mute: false, solo: false, ...player.mix.groups[id] }), r = el('input', { type: 'range', min: 0, max: 1.6, step: 0.02, value: m.vol, id: 'm-' + id }); r.oninput = () => { m.vol = +r.value; mixChanged(); }; const t = (k, txt, lab) => { const b = el('button', { type: 'button', textContent: txt }); b.setAttribute('aria-label', lab + ' ' + name); b.title = lab; b.setAttribute('aria-pressed', m[k]); b.onclick = () => { m[k] = !m[k]; b.setAttribute('aria-pressed', m[k]); mixChanged(); }; return b; }; $('mix').append(el('div', {}, el('label', { htmlFor: r.id, textContent: name }), r, t('mute', 'M', 'Mute'), t('solo', 'S', 'Solo'))); }
  for (const [k, name, max] of [['space', 'Hall', 2], ['volume', 'Volume', 1]]) { const r = el('input', { type: 'range', min: 0, max, step: 0.02, value: player.mix[k], id: 'm-' + k }); r.oninput = () => { player.mix[k] = +r.value; mixChanged(); }; $('mix').append(el('div', {}, el('label', { htmlFor: r.id, textContent: name }), r)); }

  // ---------- downloads ----------
  // a download works on its own copy of the piece and the mix, so you can keep composing while it is made
  const told = (t) => { $('xStatus').textContent = t; }, fileName = (x, s = score) => s.title.replace(/[^\w\- ]+/g, '') + x;
  function save(blob, name) { const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  async function exporting(job) {
    if (taking || !score) return; taking = true; if (player.state === 'playing') player.pause(); const s = score, mix = JSON.parse(JSON.stringify(player.mix)), bs = document.querySelectorAll('.take button'); bs.forEach((b) => { b.disabled = true; });
    try { await job(s, mix); } catch (e) { console.error(e); told('The download failed: ' + e.message); } bs.forEach((b) => { b.disabled = false; }); taking = false;
  }
  const mixdown = async (s, mix, label) => M.engine.render(s, mix, (f) => told(`${label}, ${Math.round(f * 100)}%`), 0, playFirst);
  // what you are listening to comes first: downloads only use time that playback can spare
  const playFirst = async (second) => { while (!player.calm || (second && player.state === 'playing')) await new Promise((r) => setTimeout(r, 150)); };
  const finish = async (s, mix) => { const pcm = await mixdown(s, mix, 'Performing ' + s.title); told('Mastering…'); await breathe(); M.dsp.master(pcm, 48000, -15, -1); return pcm; };
  $('xWav').onclick = () => exporting(async (s, mix) => { const pcm = await finish(s, mix), n = fileName('.wav', s); save(M.dsp.wav24(pcm, 48000), n); told(`${n} is ready: 48 kHz, 24-bit stereo.`); });
  $('xOgg').onclick = () => exporting(async (s, mix) => { if (!(await M.dsp.canOpus())) return told('This browser cannot make OGG files. Use WAV here, or open the studio in Chrome or Edge.'); const pcm = await finish(s, mix), n = fileName('.ogg', s); told('Compressing…'); const b = await M.dsp.oggOpus(pcm, 192000, (f) => told(`Compressing, ${Math.round(f * 100)}%`), { TITLE: s.title }); save(b, n); told(`${n} is ready, ${(b.size / 1e6).toFixed(1)} MB.`); });
  $('xMidi').onclick = () => { if (score) { const n = fileName('.mid'); save(new Blob([M.toMidi(score)], { type: 'audio/midi' }), n); told(`${n} is ready. Open it in any music program.`); } };
  $('xStems').onclick = () => exporting(async (s, mix) => {
    const used = M.GROUPS.filter(([id]) => (id === 'ambience' ? M.scene(s.scene).ambience !== 'none' : s.notes.some((n) => M.INST[n.inst].group === id)));
    for (const [id, name] of used) { const groups = {}; for (const [g] of M.GROUPS) groups[g] = { vol: mix.groups[g].vol, mute: g !== id, solo: false }; const pcm = await mixdown(s, { ...mix, groups }, name); for (const c of pcm) for (let i = 0; i < c.length; i++) c[i] *= 0.8; M.dsp.limit(pcm, 48000, 0.891); save(M.dsp.wav24(pcm, 48000), fileName(' - ' + name + '.wav', s)); await new Promise((r) => setTimeout(r, 500)); } told(`${used.length} stems are ready. They line up from the same start.`);
  });
  $('xLink').onclick = async () => { const u = location.href.split('#')[0] + toHash(piece); try { await navigator.clipboard.writeText(u); told(location.protocol === 'file:' ? 'Link copied. It opens on this computer only, until the studio is on the web.' : 'Link copied. Anyone who opens it hears this exact piece.'); } catch { told(u); } };

  // ---------- saved pieces ----------
  let shelf = store.get('shelf', []).filter((x) => x && x.p); const count = () => { $('savedCount').textContent = shelf.length ? `(${shelf.length})` : ''; };
  $('keep').onclick = () => { if (!score) return; if (!shelf.some((x) => toHash(clean(x.p)) === toHash(piece))) shelf.unshift({ t: score.title, d: Math.round(score.duration), p: piece }); store.set('shelf', shelf); count(); say('Saved. You will find it under Saved pieces.'); setTimeout(() => say(''), 3500); };
  function drawShelf() { $('savedList').replaceChildren(...(shelf.length ? shelf.map((x, i) => { const open = el('button', { type: 'button', className: 'main', textContent: 'Open' }), del = el('button', { type: 'button', className: 'ghost', textContent: 'Remove' }); open.onclick = () => { $('saved').close(); motif = x.p.motif ? x.p.motif.slice() : []; drawKeys(); make(clean(x.p), { play: true }); }; del.onclick = () => { shelf.splice(i, 1); store.set('shelf', shelf); count(); drawShelf(); }; return el('article', {}, el('div', {}, el('b', { textContent: x.t }), el('small', { textContent: M.scene(x.p.scene).name + ', ' + fmt(x.d || 0) })), open, del); }) : [el('p', { className: 'hint', textContent: 'Nothing saved yet. Press Save when a piece deserves to be kept.' })])); }
  $('openSaved').onclick = () => { drawShelf(); $('saved').showModal(); };

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || $('saved').open) return; const tag = e.target.tagName, typing = tag === 'SELECT' || (tag === 'INPUT' && e.target.type === 'range');
    if (e.code === 'Space' && tag !== 'BUTTON' && tag !== 'SELECT' && tag !== 'INPUT') { e.preventDefault(); toggle(); } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !typing) { e.preventDefault(); seek(player.time() + (e.key === 'ArrowRight' ? 5 : -5)); } else if (e.key === 'n' || e.key === 'N') { if (!typing) fresh(); }
  });
  addEventListener('hashchange', () => { const p = fromHash(location.hash); if (p) make(p); });
  new ResizeObserver(() => { stage.resize(); back = null; fitParts(); drawRoll(); }).observe($('top'));

  // the lead notes drive the lights above the hill
  const compose0 = M.compose; M.compose = (o) => { const s = compose0(o); s.leads = s.notes.filter((n) => n.role === 'lead'); return s; };
  count(); drawKeys(); stage.set(piece.scene); stage.resize();
  make({}, { play: false, remember: false }).then(async () => { for (const b of $('scenes').children) { M.thumb(b.firstChild, b.dataset.id); await breathe(); } });
  requestAnimationFrame(frame);
  M.app = { player, stage, get score() { return score; }, get piece() { return piece; }, make, start };
})();
