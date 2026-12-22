// Original 8-bit style audio: pulse/triangle/noise voices, a tiny step sequencer, engine and SFX.
// No samples, no film audio. Music and SFX buses have independent volumes.
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
const N = s => { // "C#5" -> midi
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(s); if (!m) return null;
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return base + (parseInt(m[3]) + 1) * 12;
};

// "Rockbridge Radio" — original 12/8 doo-wop-era radio ballad (I - vi - IV - V in A), written for this project. Eighth-note grid, '.' = hold, '-' = rest.
const SERENADE = {
  bpm: 216, // eighth notes per minute
  lead: [
    'E5 . C#5 E5 . F#5 E5 . . C#5 . .', 'C#5 . A4 C#5 . E5 F#5 . . E5 . .',
    'D5 . F#5 A5 . F#5 E5 . D5 C#5 . .', 'B4 . C#5 D5 . E5 B4 . . - . .',
    'E5 . C#5 E5 . A5 G#5 . . F#5 . .', 'F#5 . E5 C#5 . A4 B4 . . C#5 . .',
    'D5 . C#5 B4 . A4 B4 . E5 D5 . B4', 'A4 . . . . . - . . - . .',
  ],
  chords: [['A2', 'C#3', 'E3'], ['F#2', 'A2', 'C#3'], ['D2', 'F#2', 'A2'], ['E2', 'G#2', 'B2']],
};
// "Night Shift" — original title drone in D minor.
const COLD = {
  bpm: 150,
  lead: ['A4 . . F4 . . E4 . . D4 . .', 'C#4 . . . . . - . . - . .', 'A4 . . Bb4 . . A4 . . G4 . .', 'F4 . . E4 . . D4 . . . . .'],
  bass: ['D2', 'D2', 'Bb1', 'A1'],
};

// "Salvage" — original end-credits theme in A minor, 6/8.
const ROLL = {
  bpm: 168,
  lead: ['A4 . . C5 . . E5 . . D5 . .', 'C5 . . B4 . . A4 . . . . .', 'F4 . . A4 . . C5 . . B4 . .', 'A4 . . G4 . . E4 . . . . .',
    'A4 . . C5 . . E5 . . G5 . .', 'F5 . . E5 . . D5 . . C5 . .', 'B4 . . C5 . . D5 . . E5 . .', 'A4 . . . . . - . . - . .'],
  chords: [['A2', 'C3', 'E3'], ['F2', 'A2', 'C3'], ['D2', 'F2', 'A2'], ['E2', 'G#2', 'B2']],
  bass: ['A1', 'F1', 'D2', 'E1'],
};

export class Audio {
  constructor() {
    this.ctx = null; this.music = null; this.track = null;
    this.vol = { music: 0.6, sfx: 0.8 };
    try { Object.assign(this.vol, JSON.parse(localStorage.getItem('christine.vol') || '{}')); } catch {}
  }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    this.ctx = new C();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ctx.destination);
    this.musicBus = this.ctx.createGain(); this.musicBus.connect(this.master);
    this.sfxBus = this.ctx.createGain(); this.sfxBus.connect(this.master);
    // AM radio colour on the music bus: band-limited
    this.radioFilter = this.ctx.createBiquadFilter(); this.radioFilter.type = 'bandpass'; this.radioFilter.frequency.value = 1400; this.radioFilter.Q.value = 0.5;
    this.radioFilter.connect(this.musicBus);
    this.noiseBuf = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.applyVolume();
    this.engineInit();
    if (this.pendingTrack) this.play(this.pendingTrack);
    for (const k of Object.keys(this.samples || {})) this.decode(k);
  }
  // ---------- recorded samples (manifest "audio": id -> local WAV) ----------
  async loadSample(id, url) {
    this.samples = this.samples || {};
    try { this.samples[id] = { bytes: await (await fetch(url)).arrayBuffer(), buf: null }; this.decode(id); }
    catch { console.warn('audio sample missing', id, url); }
  }
  decode(id) {
    const s = this.samples?.[id]; if (!this.ctx || !s || s.buf || s.decoding) return;
    s.decoding = this.ctx.decodeAudioData(s.bytes.slice(0)).then(b => { s.buf = b; });
  }
  // Starts a sample on the music bus (ducking any sequenced track). Returns a handle with stop().
  playSample(id, { gain = 0.9, offset = 0, bus = 'music' } = {}) {
    const s = this.samples?.[id]; if (!this.ctx || !s?.buf) return null;
    this.stopMusic();
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
    src.buffer = s.buf; g.gain.value = gain; src.connect(g); g.connect(bus === 'sfx' ? this.sfxBus : this.musicBus);
    src.start(this.ctx.currentTime + 0.01, offset);
    const h = { stop: () => { try { src.stop(); } catch {} } }; this.sampleHandle = h; return h;
  }
  stopSample() { this.sampleHandle?.stop(); this.sampleHandle = null; }
  setVolume(kind, v) { this.vol[kind] = v; localStorage.setItem('christine.vol', JSON.stringify(this.vol)); this.applyVolume(); }
  applyVolume() { if (!this.ctx) return; this.musicBus.gain.value = this.vol.music; this.sfxBus.gain.value = this.vol.sfx; }

  tone(type, freq, t0, dur, gain, dest, { glide = null, duty = null } = {}) {
    const c = this.ctx; const o = c.createOscillator(); const g = c.createGain();
    if (type === 'pulse25') { o.setPeriodicWave(this.pulseWave(0.25)); } else if (type === 'pulse12') { o.setPeriodicWave(this.pulseWave(0.125)); } else o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + 0.005);
    g.gain.setValueAtTime(gain, t0 + Math.max(0.006, dur * 0.7)); g.gain.linearRampToValueAtTime(0, t0 + dur);
    o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.02);
    void duty;
  }
  pulseWave(d) {
    this._pw = this._pw || {}; if (this._pw[d]) return this._pw[d];
    const n = 32, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) { im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * d); }
    return (this._pw[d] = this.ctx.createPeriodicWave(re, im));
  }
  noise(t0, dur, gain, dest, { freq = 2000, q = 1, type = 'bandpass', sweep = null } = {}) {
    const c = this.ctx; const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t0 + dur);
    const g = c.createGain(); g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t0, Math.random()); s.stop(t0 + dur + 0.02);
  }

  // ---------- music ----------
  play(name) {
    if (!this.ctx) { this.pendingTrack = name; return; }
    if (this.track === name) return;
    this.stopMusic(); this.track = name;
    const song = name === 'radio' ? SERENADE : name === 'night' ? COLD : name === 'credits' ? ROLL : null; if (!song) return;
    const step = 60 / song.bpm; let bar = 0; let next = this.ctx.currentTime + 0.1;
    const dest = name === 'radio' ? this.radioFilter : this.musicBus;
    const schedule = () => {
      while (next < this.ctx.currentTime + 0.6) {
        const row = song.lead[bar % song.lead.length].split(' ');
        row.forEach((tok, i) => {
          if (tok === '.' || tok === '-') return;
          let len = 1; while (row[i + len] === '.') len++;
          this.tone(name === 'radio' ? 'pulse25' : 'pulse12', NOTE(N(tok)), next + i * step, len * step * 0.95, name === 'radio' ? 0.09 : 0.07, dest);
        });
        if (song.chords) {
          const ch = song.chords[bar % 4];
          [0, 3, 6, 9].forEach((b, k) => this.tone('triangle', NOTE(N(ch[k === 2 ? 2 : k % 2 ? 1 : 0]) ), next + b * step, step * 2.6, 0.16, dest));
          [2, 5, 8, 11].forEach(b => this.noise(next + b * step, 0.05, 0.05, dest, { freq: 6000, q: 0.7 }));
        }
        if (song.bass) {
          for (let b = 0; b < 12; b++) this.tone('triangle', NOTE(N(song.bass[bar % 4])), next + b * step, step * 0.8, b % 3 === 0 ? 0.22 : 0.1, dest);
          this.noise(next, 0.18, 0.06, dest, { freq: 120, q: 2, type: 'lowpass' });
          this.noise(next + 6 * step, 0.14, 0.04, dest, { freq: 120, q: 2, type: 'lowpass' });
        }
        next += row.length * step; bar++;
      }
    };
    schedule(); this.music = setInterval(schedule, 120);
    if (name === 'radio') this.static(0.4);
  }
  stopMusic() { if (this.music) clearInterval(this.music); this.music = null; this.track = null; }
  static(dur = 0.3) { if (!this.ctx) return; this.noise(this.ctx.currentTime, dur, 0.12, this.sfxBus, { freq: 3000, q: 0.3 }); }

  // ---------- rain: a looping filtered-noise bed; muffled to a drum on the roof from inside the car ----------
  rain(level = 0, inside = false) {
    if (!this.ctx) return;
    if (!this.rn) {
      const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; const g = c.createGain(); g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(this.sfxBus); s.start(); this.rn = { f, g };
    }
    const t = this.ctx.currentTime;
    this.rn.f.frequency.setTargetAtTime(inside ? 650 : 3400, t, 0.15);
    this.rn.g.gain.setTargetAtTime(level * (inside ? 0.11 : 0.07), t, 0.25);
  }

  // ---------- engine ----------
  engineInit() {
    const c = this.ctx;
    this.eng = { o1: c.createOscillator(), o2: c.createOscillator(), f: c.createBiquadFilter(), g: c.createGain() };
    const e = this.eng; e.o1.setPeriodicWave(this.pulseWave(0.25)); e.o2.type = 'sawtooth';
    e.f.type = 'lowpass'; e.f.frequency.value = 380; e.g.gain.value = 0;
    e.o1.connect(e.f); e.o2.connect(e.f); e.f.connect(e.g); e.g.connect(this.sfxBus); e.o1.start(); e.o2.start();
  }
  engine(on, speed = 0, throttle = 0, damage = 0) {
    if (!this.ctx || !this.eng) return;
    const t = this.ctx.currentTime, e = this.eng;
    const f = 34 + Math.abs(speed) * 0.42 + throttle * 10 + Math.sin(t * 40) * damage * 4;
    e.o1.frequency.setTargetAtTime(f, t, 0.05); e.o2.frequency.setTargetAtTime(f * 0.501, t, 0.05);
    e.f.frequency.setTargetAtTime(260 + throttle * 500 + Math.abs(speed) * 2, t, 0.08);
    e.g.gain.setTargetAtTime(on ? 0.05 + throttle * 0.05 : 0, t, 0.1);
  }

  // ---------- sfx ----------
  sfx(name, k = 1) {
    if (!this.ctx) return; const t = this.ctx.currentTime, B = this.sfxBus;
    switch (name) {
      case 'blip': this.tone('pulse25', 1320, t, 0.05, 0.08, B); break;
      case 'confirm': this.tone('pulse25', 880, t, 0.06, 0.08, B); this.tone('pulse25', 1320, t + 0.06, 0.08, 0.08, B); break;
      case 'type': this.tone('pulse12', 1800 + Math.random() * 200, t, 0.015, 0.03, B); break;
      case 'impact':
        this.noise(t, 0.25 + k * 0.2, 0.3 * Math.min(1, k + 0.3), B, { freq: 900, q: 0.6, sweep: 120 });
        this.tone('square', 110, t, 0.18, 0.18 * Math.min(1, k + 0.2), B, { glide: 40 });
        if (k > 0.5) this.sfx('glass');
        break;
      case 'scrape': this.noise(t, 0.12, 0.06, B, { freq: 2400, q: 3 }); break;
      case 'glass': for (let i = 0; i < 6; i++) this.tone('triangle', 2400 + Math.random() * 2400, t + i * 0.025, 0.05, 0.05, B); break;
      case 'creak': // bent metal pulling straight
        this.tone('pulse12', 150 + Math.random() * 30, t, 0.32, 0.1, B, { glide: 85 });
        this.tone('square', 153 + Math.random() * 30, t, 0.32, 0.05, B, { glide: 90 });
        this.noise(t + 0.25, 0.08, 0.14, B, { freq: 500, q: 2 });
        this.tone('square', 60, t + 0.28, 0.1, 0.18, B, { glide: 45 }); // the clunk as a panel seats
        break;
      case 'groan': { // steel groaning back into shape: a low bend rising frame by frame, then a chrome ping
        const f = Math.max(0, Math.min(7, k | 0));
        this.tone('square', 48 + f * 6, t, 0.34, 0.09, B, { glide: 70 + f * 9 });
        this.noise(t + 0.05, 0.22, 0.06, B, { freq: 700 + f * 180, q: 6, sweep: 1400 + f * 200 });
        if (f >= 4) this.tone('triangle', NOTE([0, 0, 0, 0, 81, 84, 88, 93][f]), t + 0.26, 0.22, 0.05, B); // glass / lamp / sheen ping
        break;
      }
      case 'mend_start': this.static(0.5); this.tone('triangle', 55, t, 0.8, 0.2, B, { glide: 110 }); break;
      case 'mend_stop': this.noise(t, 0.15, 0.12, B, { freq: 5000, q: 1 }); this.tone('pulse12', 300, t, 0.1, 0.05, B, { glide: 120 }); break;
      case 'mend_done': [69, 73, 76, 81, 85].forEach((n, i) => this.tone('pulse25', NOTE(n), t + i * 0.07, 0.5, 0.06, B)); this.noise(t + 0.3, 0.6, 0.08, B, { freq: 9000, q: 2 }); break;
      case 'denied': this.tone('square', 98, t, 0.12, 0.08, B); this.tone('square', 92, t + 0.12, 0.16, 0.08, B); break;
      case 'lamps': this.noise(t, 0.08, 0.1, B, { freq: 4000, q: 1 }); this.tone('square', 70, t, 0.06, 0.15, B); break;
      case 'horn': this.tone('pulse25', 330, t, 0.45, 0.07, B); this.tone('pulse25', 392, t, 0.45, 0.06, B); break;
      case 'skid': this.noise(t, 0.2, 0.04 * k, B, { freq: 1800, q: 6 }); break;
      case 'ignite': // a gasoline whump: low thump, then a roaring noise swell
        this.tone('triangle', 70, t, 0.35, 0.3, B, { glide: 34 });
        this.noise(t, 0.9, 0.16, B, { freq: 500, q: 0.8, sweep: 2400 });
        this.noise(t + 0.05, 0.6, 0.08, B, { freq: 3000, q: 0.5 });
        break;
      case 'crackle': for (let i = 0; i < 5; i++) this.noise(t + Math.random() * 0.3, 0.025, 0.05 + Math.random() * 0.05, B, { freq: 1500 + Math.random() * 3000, q: 2 }); break;
      case 'roar': this.noise(t, 0.5, 0.05 * (k || 1), B, { freq: 380, q: 0.6 }); break;
      case 'seize': // the pad goes dead: a falling pulse and a hard click
        this.tone('pulse12', 660, t, 0.25, 0.08, B, { glide: 110 }); this.noise(t + 0.24, 0.03, 0.14, B, { freq: 5000, q: 1 }); break;
      case 'release': this.noise(t, 0.03, 0.14, B, { freq: 5000, q: 1 }); this.tone('pulse25', 220, t + 0.03, 0.12, 0.06, B); break;
      case 'lock': this.tone('square', 150, t, 0.05, 0.16, B, { glide: 55 }); this.noise(t, 0.05, 0.16, B, { freq: 900, q: 2 }); break;      // a heavy door-lock clunk
      case 'unlock': this.tone('square', 80, t, 0.04, 0.12, B, { glide: 170 }); this.noise(t, 0.04, 0.12, B, { freq: 1400, q: 2 }); break;
      case 'handle': this.noise(t, 0.03, 0.12, B, { freq: 2600, q: 4 }); this.noise(t + 0.07, 0.03, 0.1, B, { freq: 2200, q: 4 }); break;
      case 'wiper': this.noise(t, 0.22, 0.05, B, { freq: 700, q: 1.5, sweep: 320 }); this.tone('triangle', 70, t + 0.2, 0.05, 0.08, B); break;
      case 'thump': this.noise(t, 0.1, 0.3, B, { freq: 220, q: 1, type: 'lowpass' }); this.tone('triangle', 90, t, 0.08, 0.2, B, { glide: 45 }); break; // fist on glass
      case 'gasp': this.noise(t, 0.28, 0.07, B, { freq: 1100, q: 3, sweep: 700 }); break;
      case 'cough': [0, 0.17, 0.3].forEach(d => this.noise(t + d, 0.1, 0.13, B, { freq: 800, q: 1.2 })); break;
      case 'heart': this.tone('triangle', 58, t, 0.09, 0.3, B, { glide: 40 }); this.tone('triangle', 52, t + 0.2, 0.08, 0.22, B, { glide: 38 }); break;
      case 'door': this.noise(t, 0.12, 0.2, B, { freq: 300, q: 0.8, type: 'lowpass' }); this.tone('square', 60, t, 0.08, 0.12, B); break;   // a heavy '58 door shutting
      case 'wreck': this.sfx('impact', 1); this.sfx('glass'); this.noise(t + 0.15, 0.6, 0.2, B, { freq: 300, q: 0.5, sweep: 60 }); break;
    }
  }
}
