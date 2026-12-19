/* node tests/midi.test.js - reads the exported MIDI back and compares it with the score */
const M = require('../js/theory.js'); require('../js/scenes.js'); require('../js/composer.js'); require('../js/midi.js');
let bad = 0; const check = (ok, msg) => { if (!ok) { bad++; console.log('FAIL', msg); } };
for (const id of ['sky', 'waltz', 'lantern']) {
  const s = M.compose({ scene: id, seed: 4, seconds: 90, fullness: 2 }), b = M.toMidi(s); let o = 0;
  const u32 = () => ((b[o++] << 24) | (b[o++] << 16) | (b[o++] << 8) | b[o++]) >>> 0, u16 = () => (b[o++] << 8) | b[o++], tag = () => String.fromCharCode(b[o++], b[o++], b[o++], b[o++]);
  const vlq = () => { let v = 0, c; do { c = b[o++]; v = (v << 7) | (c & 127); } while (c & 128); return v; };
  check(tag() === 'MThd' && u32() === 6 && u16() === 1, id + ' header'); const n = u16(), tpq = u16(); let ons = 0, offs = 0, hang = 0; const tempos = []; let end = 0;
  for (let k = 0; k < n; k++) {
    check(tag() === 'MTrk', id + ' track tag ' + k); const len = u32(), stop = o + len; let t = 0; const open = {}; let done = false;
    while (o < stop) { t += vlq(); const st = b[o++]; if (st === 255) { const ty = b[o++], l = vlq(); if (ty === 81) tempos.push([t, 6e7 / ((b[o] << 16) | (b[o + 1] << 8) | b[o + 2])]); if (ty === 47) done = true; o += l; } else if (st >> 4 === 12) o++; else { const p = b[o++], v = b[o++]; check(p < 128 && v < 128, id + ' data byte'); if (st >> 4 === 9 && v) { ons++; open[p] = (open[p] || 0) + 1; } else { offs++; open[p] = (open[p] || 0) - 1; } } }
    check(o === stop && done, id + ' track length ' + k); for (const p in open) if (open[p] > 0) hang++; end = Math.max(end, t);
  }
  check(o === b.length, id + ' trailing bytes'); check(ons === s.notes.length, `${id} ${ons} notes in file, ${s.notes.length} in score`); check(ons === offs && !hang, id + ' hanging notes');
  let sec = 0; tempos.sort((x, y) => x[0] - y[0]); const lastT = (s.meter + s.beats) * tpq; tempos.forEach(([t, r], i) => { const nx = i + 1 < tempos.length ? tempos[i + 1][0] : lastT; sec += ((nx - t) / tpq) * (60 / r); });
  const want = s.tempo.at(s.beats) - 0.35 + (s.meter * 60) / tempos[0][1]; check(Math.abs(sec - want) < 1, `${id} tempo map ${sec.toFixed(1)}s, expected ${want.toFixed(1)}s`);
  console.log(`${id}: ${n} tracks, ${ons} notes, ${tempos.length} tempo changes, ${sec.toFixed(1)}s`);
}
console.log(bad ? bad + ' failures' : 'MIDI export is valid'); process.exitCode = bad ? 1 : 0;
