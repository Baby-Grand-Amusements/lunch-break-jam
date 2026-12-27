// Every sound is synthesised. Uses the audio context Phaser already unlocked.
const NOTE = n => 440 * 2 ** ((n - 69) / 12);
export class Sound {
  constructor(ctx, muted) {
    this.c = ctx; this.muted = muted; if (!ctx) return;
    this.out = ctx.createGain(); this.out.gain.value = muted ? 0 : 0.8; const lim = ctx.createDynamicsCompressor(); this.out.connect(lim); lim.connect(ctx.destination);
    this.mus = ctx.createGain(); this.mus.gain.value = 0.32; this.mus.connect(this.out);
    const len = ctx.sampleRate; this.nz = ctx.createBuffer(1, len, len); const d = this.nz.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.mode = 'morning'; this.beat = 0; this.next = 0; this.last = {}; this.layers = {};
    this.timer = setInterval(() => this.tick(), 60); this.compose(1);
  }
  mute(m) { this.muted = m; if (this.c) this.out.gain.setTargetAtTime(m ? 0 : 0.8, this.c.currentTime, 0.03); }
  ok(k, gap) { if (!this.c || this.muted || this.c.state !== 'running') return false; const t = this.c.currentTime; if (this.last[k] > t - gap) return false; this.last[k] = t; return true; }
  tone(f, t, len, type = 'triangle', v = 0.2, f2, out) {
    const o = this.c.createOscillator(), g = this.c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(out || this.out); o.start(t); o.stop(t + len + 0.02);
  }
  noise(t, len, freq, q = 1, v = 0.3, type = 'bandpass', f2) {
    const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(), g = this.c.createGain(); s.buffer = this.nz; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + len); f.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random() * 0.8); s.stop(t + len);
  }
  play(k, a = 0) {
    if (!this.c) return; const t = this.c.currentTime + 0.005;
    switch (k) {
      case 'coin': if (this.ok(k, 0.07)) { const f = 1500 + Math.random() * 500; this.tone(f, t, 0.09, 'sine', 0.05); this.tone(f * 1.5, t + 0.04, 0.12, 'sine', 0.04); } break;
      case 'crack': if (this.ok(k, 0.05)) { this.noise(t, 0.09, 2600, 1.2, 0.7); this.noise(t + 0.03, 0.05, 4200, 2, 0.4); this.tone(1700, t, 0.35, 'sine', 0.22, 260); this.tone(110, t, 0.3, 'sine', 0.35, 50); } break; // lake ice sings downwards
      case 'break': if (this.ok(k, 0.1)) { this.noise(t, 0.5, 900, 0.6, 0.9, 'lowpass', 120); for (let i = 0; i < 5; i++) this.noise(t + i * 0.05, 0.08, 2000 + Math.random() * 2500, 2, 0.45); this.tone(90, t, 0.7, 'sine', 0.6, 32); this.noise(t + 0.22, 0.8, 700, 0.8, 0.35, 'bandpass', 300); } break;
      case 'splash': if (this.ok(k, 0.12)) this.noise(t, 0.35, 1100, 0.9, 0.22, 'bandpass', 500); break;
      case 'groan': if (this.ok(k, 0.9)) { this.tone(140 + Math.random() * 40, t, 0.9, 'sawtooth', 0.07, 62); this.tone(420, t + 0.1, 0.7, 'sine', 0.07, 190); } break;
      case 'saw': for (let i = 0; i < 4; i++) this.noise(t + i * 0.09, 0.08, i % 2 ? 2100 : 3000, 3, 0.35); break;
      case 'place': this.tone(150, t, 0.14, 'sine', 0.5, 70); this.noise(t, 0.08, 700, 1, 0.3); break;
      case 'block': this.tone(620, t, 0.12, 'triangle', 0.18, 480); this.noise(t, 0.06, 3200, 2, 0.25); break;
      case 'tower': [74, 78, 81, 86].slice(0, 2 + Math.min(2, a)).forEach((n, i) => this.tone(NOTE(n), t + i * 0.06, 0.6, 'sine', 0.11)); this.noise(t, 0.06, 2600, 2, 0.2); break;
      case 'sledge': this.noise(t, 0.6, 1400, 0.7, 0.18, 'bandpass', 2600); for (let i = 0; i < 6; i++) this.tone(2300 + (i % 2) * 300, t + i * 0.08, 0.1, 'sine', 0.05); break;
      case 'click': this.tone(520, t, 0.05, 'triangle', 0.12); break;
      case 'no': this.tone(190, t, 0.12, 'square', 0.05, 150); break;
      case 'bell': for (const [m, v] of [[1, 0.3], [2.76, 0.12], [5.4, 0.06]]) { this.tone(587 * m, t, 1.4 / Math.sqrt(m), 'sine', v); this.tone(587 * m, t + 0.35, 1.4 / Math.sqrt(m), 'sine', v * 0.8); } break;
      case 'dusk': [69, 66, 62].forEach((n, i) => this.tone(NOTE(n), t + i * 0.22, 0.9, 'triangle', 0.13)); break;
      case 'frost': for (let i = 0; i < 12; i++) this.tone(NOTE(86 + [0, 2, 4, 7, 9, 12][i % 6]), t + i * 0.07, 0.7, 'sine', 0.045); break;
      case 'win': [62, 66, 69, 74, 78, 81, 86].forEach((n, i) => { this.tone(NOTE(n), t + i * 0.12, 0.9, 'triangle', 0.17); this.tone(NOTE(n - 12), t + i * 0.12, 0.9, 'sine', 0.12); }); break;
      case 'lose': [62, 61, 57, 50].forEach((n, i) => this.tone(NOTE(n), t + i * 0.3, 1.1, 'triangle', 0.17)); break;
      case 'trumpet': this.tone(330, t, 0.3, 'sawtooth', 0.09, 520); this.tone(520, t + 0.28, 0.4, 'sawtooth', 0.08, 430); break;
    }
  }
  compose(seed) { // an eight bar jig in D, new each day
    let r = seed * 9301 + 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const chords = [[62, 66, 69], [67, 71, 74], [69, 73, 76], [59, 62, 66]], prog = [0, 0, 1, 2, 0, 3, 2, 0], scale = [62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81]; let k = 7;
    this.tune = []; this.bass = [];
    prog.forEach((c, b) => { for (let i = 0; i < 6; i++) { if (i % 3 === 0) { const tones = scale.map((n, j) => [n, j]).filter(([n]) => chords[c].some(q => (n - q) % 12 === 0)); k = tones.sort((a, d) => Math.abs(a[1] - k + (rnd() - 0.5) * 3) - Math.abs(d[1] - k + (rnd() - 0.5) * 3))[0][1]; } else k = Math.max(0, Math.min(11, k + (rnd() < 0.5 ? -1 : 1))); this.tune.push(rnd() < (i % 3 === 1 ? 0.3 : 0.08) ? 0 : scale[k]); this.bass.push(i === 0 ? chords[c][0] - 12 : i === 3 ? chords[c][2] - 12 : 0); } });
    this.tune[47] = 0; this.tune[45] = 74;
  }
  tick() {
    const c = this.c; if (!c || c.state !== 'running') return; const now = c.currentTime; if (this.next < now - 0.3) this.next = now + 0.05;
    const day = this.mode === 'day', len = day ? 0.165 : 0.34;
    while (this.next < now + 0.15) {
      const b = this.beat % 48, t = this.next, n = this.tune[b], bs = this.bass[b];
      if (this.mode === 'day') {
        if (bs) this.tone(NOTE(bs), t, 0.3, 'triangle', 0.32, 0, this.mus);
        if (n) this.tone(NOTE(n), t, 0.2, 'triangle', 0.17, 0, this.mus);
        if (this.layers.fiddler && n) { this.tone(NOTE(n + 12), t, len * 0.95, 'sawtooth', 0.045, 0, this.mus); this.tone(NOTE(n + 12) * 1.004, t, len * 0.95, 'sawtooth', 0.035, 0, this.mus); }
        if (this.layers.fires && b % 3 !== 1) this.tone(b % 6 ? 220 : 130, t, 0.05, 'square', 0.05, 90, this.mus);
      } else if (this.mode === 'morning' && b % 2 === 0) {
        if (bs) this.tone(NOTE(bs), t, 1.3, 'sine', 0.2, 0, this.mus);
        if (n && b % 6 !== 4) this.tone(NOTE(n + (this.layers.tower ? 12 : 0)), t, 0.9, 'sine', 0.09, 0, this.mus);
      }
      this.beat++; this.next += len;
    }
  }
}
