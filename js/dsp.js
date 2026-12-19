/* Mako Music - dsp.js
   Loudness metering (ITU-R BS.1770), true-peak limiting and file encoders. Works on Float32Arrays. */
(function (root) {
  const M = (root.Mako = root.Mako || {});

  function biquad(x, b0, b1, b2, a1, a2) {
    const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
    return y;
  }
  function kWeight(x, sr) {                                  // high shelf, then high pass
    let f = 1681.974450955533, G = 3.999843853973347, Q = 0.7071752369554196, K = Math.tan((Math.PI * f) / sr);
    const Vh = Math.pow(10, G / 20), Vb = Math.pow(Vh, 0.4996667741545416); let a0 = 1 + K / Q + K * K;
    let y = biquad(x, (Vh + (Vb * K) / Q + K * K) / a0, (2 * (K * K - Vh)) / a0, (Vh - (Vb * K) / Q + K * K) / a0, (2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0);
    f = 38.13547087602444; Q = 0.5003270373238773; K = Math.tan((Math.PI * f) / sr); a0 = 1 + K / Q + K * K;
    return biquad(y, 1, -2, 1, (2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0);
  }
  function loudness(chs, sr) {                               // gated integrated LUFS
    const ks = chs.map((c) => kWeight(c, sr)), win = Math.round(0.4 * sr), hop = Math.round(0.1 * sr), z = [];
    for (let s = 0; s + win <= ks[0].length; s += hop) { let e = 0; for (const k of ks) { let q = 0; for (let i = s; i < s + win; i++) q += k[i] * k[i]; e += q / win; } z.push(e); }
    const L = (e) => -0.691 + 10 * Math.log10(e + 1e-12), mean = (a) => a.reduce((p, q) => p + q, 0) / Math.max(1, a.length);
    const g1 = z.filter((e) => L(e) > -70); if (!g1.length) return -70;
    const rel = L(mean(g1)) - 10; return L(mean(g1.filter((e) => L(e) > rel)));
  }

  /* Look-ahead limiter, in place. ceiling is linear. Detects between samples with 4-point interpolation. */
  function limit(chs, sr, ceiling) {
    const n = chs[0].length, look = Math.round(0.004 * sr), rel = Math.exp(-1 / (0.12 * sr));
    const need = new Float32Array(n).fill(1);
    for (const c of chs) for (let i = 1; i < n - 2; i++) {
      const mid = (-c[i - 1] + 9 * c[i] + 9 * c[i + 1] - c[i + 2]) / 16; const a = Math.max(Math.abs(c[i]), Math.abs(mid));
      if (a > ceiling) { const g = ceiling / a; if (g < need[i]) need[i] = g; }
    }
    // minimum over the look-ahead window, then smooth
    const q = new Int32Array(n); let h = 0, t = 0; const g = new Float32Array(n);
    for (let i = 0, j = 0; i < n; i++) {
      for (; j < Math.min(n, i + look + 1); j++) { while (t > h && need[q[t - 1]] >= need[j]) t--; q[t++] = j; }
      while (q[h] < i - 1) h++; g[i] = need[q[h]];
    }
    let cur = 1, sum = 0; const buf = new Float32Array(look).fill(1); sum = look; let least = 1;
    for (let i = 0; i < n; i++) {
      cur = g[i] < cur ? g[i] : g[i] + (cur - g[i]) * rel; const k = i % look; sum += cur - buf[k]; buf[k] = cur;
      const a = Math.min(1, sum / look); if (a < least) least = a; for (const c of chs) c[i] *= a;
    }
    for (const c of chs) for (let i = 0; i < n; i++) if (c[i] > ceiling) c[i] = ceiling; else if (c[i] < -ceiling) c[i] = -ceiling;
    return 20 * Math.log10(least);
  }

  /* Bring a finished mix to a target loudness with a safe ceiling */
  function master(chs, sr, target = -15, ceilDb = -1) {
    const before = loudness(chs, sr), gain = Math.pow(10, Math.min(18, target - before) / 20);
    for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= gain;
    const reduction = limit(chs, sr, Math.pow(10, ceilDb / 20));
    return { before, gainDb: 20 * Math.log10(gain), reduction };
  }

  function wav24(chs, sr) {
    const n = chs[0].length, nc = chs.length, buf = new ArrayBuffer(44 + n * nc * 3), v = new DataView(buf), s = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    s(0, 'RIFF'); v.setUint32(4, 36 + n * nc * 3, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, nc, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * nc * 3, true); v.setUint16(32, nc * 3, true); v.setUint16(34, 24, true); s(36, 'data'); v.setUint32(40, n * nc * 3, true);
    const u = new Uint8Array(buf); let o = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) { const x = Math.max(-8388608, Math.min(8388607, Math.round(chs[c][i] * 8388607))); u[o++] = x & 255; u[o++] = (x >> 8) & 255; u[o++] = (x >> 16) & 255; }
    return new Blob([buf], { type: 'audio/wav' });
  }

  // ---------- Ogg Opus, using the encoder built into the browser ----------
  const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let r = i << 24; for (let j = 0; j < 8; j++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1; t[i] = r >>> 0; } return t; })();
  function oggPage(packets, granule, serial, seq, flags) {
    const lace = []; for (const p of packets) { let l = p.length; while (l >= 255) { lace.push(255); l -= 255; } lace.push(l); }
    const size = packets.reduce((a, p) => a + p.length, 0), b = new Uint8Array(27 + lace.length + size), v = new DataView(b.buffer);
    b.set([79, 103, 103, 83, 0, flags]); v.setUint32(6, granule >>> 0, true); v.setUint32(10, Math.floor(granule / 4294967296), true); v.setUint32(14, serial, true); v.setUint32(18, seq, true);
    b[26] = lace.length; b.set(lace, 27); let o = 27 + lace.length; for (const p of packets) { b.set(p, o); o += p.length; }
    let c = 0; for (let i = 0; i < b.length; i++) c = ((c << 8) ^ CRC[((c >>> 24) ^ b[i]) & 255]) >>> 0; v.setUint32(22, c, true); return b;
  }
  const canOpus = async () => { try { return typeof AudioEncoder !== 'undefined' && (await AudioEncoder.isConfigSupported({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 })).supported; } catch { return false; } };
  async function oggOpus(chs, bitrate, onProgress, tags = {}) {
    const nc = chs.length, n = chs[0].length, packets = []; let err = null, preskip = 312;
    const enc = new AudioEncoder({
      output: (c, meta) => { const b = new Uint8Array(c.byteLength); c.copyTo(b); packets.push(b); const d = meta && meta.decoderConfig && meta.decoderConfig.description; if (d) { const u = d instanceof ArrayBuffer ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength); if (u.length >= 12 && u[0] === 79) preskip = u[10] | (u[11] << 8); } },
      error: (e) => { err = e; },
    });
    enc.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: nc, bitrate });
    const step = 48000, total = n + 1920;
    for (let s = 0; s < total; s += step) {
      const m = Math.min(step, total - s), d = new Float32Array(m * nc); for (let c = 0; c < nc; c++) d.set(chs[c].subarray(Math.min(n, s), Math.min(n, s + m)), c * m);
      const a = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: m, numberOfChannels: nc, timestamp: Math.round((s / 48000) * 1e6), data: d }); enc.encode(a); a.close();
      if (enc.encodeQueueSize > 8) { await new Promise((r) => setTimeout(r, 4)); if (onProgress) onProgress(s / total); }
      if (err) throw err;
    }
    await enc.flush(); enc.close(); if (err) throw err;
    const head = new Uint8Array(19), te = new TextEncoder(); head.set(te.encode('OpusHead')); head[8] = 1; head[9] = nc; head[10] = preskip & 255; head[11] = preskip >> 8; new DataView(head.buffer).setUint32(12, 48000, true);
    const str = (s) => { const b = te.encode(s), o = new Uint8Array(4 + b.length); new DataView(o.buffer).setUint32(0, b.length, true); o.set(b, 4); return o; };
    const list = Object.entries(tags).map(([k, v]) => str(k + '=' + v)), cnt = new Uint8Array(4); new DataView(cnt.buffer).setUint32(0, list.length, true);
    const tp = [te.encode('OpusTags'), str('Mako Music'), cnt, ...list], tag = new Uint8Array(tp.reduce((a, x) => a + x.length, 0)); let o = 0; for (const x of tp) { tag.set(x, o); o += x.length; }
    const serial = 0x4d414b4f, pages = [oggPage([head], 0, serial, 0, 2), oggPage([tag], 0, serial, 1, 0)]; let seq = 2, cur = [], laces = 0, done = 0;
    const need = Math.ceil((n + preskip) / 960); const use = packets.slice(0, need);
    use.forEach((p, i) => { const l = Math.floor(p.length / 255) + 1; if (laces + l > 250 || cur.length >= 50) { pages.push(oggPage(cur, done * 960, serial, seq++, 0)); cur = []; laces = 0; } cur.push(p); laces += l; done++; if (i === use.length - 1) pages.push(oggPage(cur, n + preskip, serial, seq++, 4)); });
    return new Blob(pages, { type: 'audio/ogg' });
  }

  Object.assign(M, { dsp: { kWeight, loudness, limit, master, wav24, oggOpus, canOpus } });
  if (typeof module !== 'undefined') module.exports = M;
})(typeof globalThis !== 'undefined' ? globalThis : this);
