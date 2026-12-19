/* Mako Music - midi.js : standard MIDI file export, one track per instrument, with the breathing tempo */
(function (root) {
  const M = (root.Mako = root.Mako || {}), TPQ = 480;
  const GM = { piano: [0, 'Piano'], violins: [48, 'Violins'], violas: [48, 'Violas'], celli: [48, 'Cellos'], celliLead: [42, 'Cello melody'], bass: [43, 'Double bass'], vtrem: [44, 'Tremolo violins'], solovln: [40, 'Solo violin'], flute: [73, 'Flute'], oboe: [68, 'Oboe'], clarinet: [71, 'Clarinet'], horn: [60, 'French horn'], accordion: [21, 'Accordion'], harp: [46, 'Harp'], celesta: [8, 'Celesta'], glock: [9, 'Glockenspiel'], marimba: [12, 'Marimba'], marimbaLead: [12, 'Marimba melody'], vlnpizz: [45, 'Violins pizzicato'], vlapizz: [45, 'Violas pizzicato'], vcpizz: [45, 'Cellos pizzicato'], bspizz: [45, 'Bass pizzicato'], vlnspic: [48, 'Violins spiccato'], vlaspic: [48, 'Violas spiccato'], vcspic: [48, 'Cellos spiccato'], timp: [47, 'Timpani'], perc: [0, 'Percussion'] };
  const DRUM = { crash: 49, swell: 55, cymbal: 51, triangle: 81, tamb: 54, shake: 70, bassdrum: 36, bells: 83, snareTap: 38, wood: 76 };
  const vlq = (n) => { const b = [n & 127]; while ((n >>= 7)) b.unshift((n & 127) | 128); return b; };
  const text = (s) => Array.from(new TextEncoder().encode(s));
  function track(events) {
    events.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const out = []; let t = 0;
    for (const [tick, , bytes] of events) { out.push(...vlq(Math.max(0, tick - t)), ...bytes); t = Math.max(t, tick); }
    out.push(0, 255, 47, 0); const n = out.length; return [77, 84, 114, 107, n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255, ...out];
  }
  M.toMidi = function (score) {
    const pre = score.meter * TPQ, at = (b) => Math.max(0, Math.round(pre + b * TPQ)), meta = [];     // one bar of space for pickups
    const name = text(score.title); meta.push([0, 0, [255, 3, ...vlq(name.length), ...name]], [0, 1, [255, 88, 4, score.meter, 2, 24, 8]]);
    let last = 0; score.tempo.rate.forEach((r, i) => { if (i && Math.abs(r - last) < 0.4) return; last = r; const u = Math.round(6e7 / r); meta.push([i ? at(i * score.tempo.grid) : 0, 2, [255, 81, 3, (u >> 16) & 255, (u >> 8) & 255, u & 255]]); });
    score.sections.forEach((s) => { const l = text(s.label); meta.push([at(s.t), 3, [255, 6, ...vlq(l.length), ...l]]); });
    const by = {}; score.notes.forEach((n) => { (by[n.inst] = by[n.inst] || []).push(n); }); const tracks = [track(meta)]; let ch = 0;
    for (const inst of Object.keys(by)) {
      const c = inst === 'perc' ? 9 : ch % 16 === 9 ? (ch++, ch % 16) : ch % 16; if (inst !== 'perc') ch++;
      const [prog, label] = GM[inst] || [0, inst], l = text(label), ev = [[0, 0, [255, 3, ...vlq(l.length), ...l]], [0, 1, [192 | c, prog]]], open = {};
      for (const n of by[inst].slice().sort((a, b) => a.t - b.t)) {
        const p = inst === 'perc' ? DRUM[n.hit] : n.p, on = at(n.t), off = Math.max(on + 30, at(n.t + n.d) - 4); if (p === undefined) continue;
        const e = open[p]; if (e && e[0] > on) e[0] = Math.max(on - 1, 0); const end = [off, 0, [128 | c, p, 0]]; ev.push([on, 2, [144 | c, p, Math.max(1, Math.min(127, Math.round(20 + n.v * 105)))]], end); open[p] = end;
      }
      tracks.push(track(ev));
    }
    return new Uint8Array([77, 84, 104, 100, 0, 0, 0, 6, 0, 1, 0, tracks.length, TPQ >> 8, TPQ & 255, ...tracks.flat()]);
  };
  if (typeof module !== 'undefined') module.exports = M;
})(typeof globalThis !== 'undefined' ? globalThis : this);
