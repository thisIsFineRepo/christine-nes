// Original 8-bit style audio: pulse/triangle/noise voices, a tiny step sequencer, engine and SFX.
// No samples, no film audio. Music and SFX buses have independent volumes.
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
const N = s => { // "C#5" -> midi
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(s); if (!m) return null;
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return base + (parseInt(m[3]) + 1) * 12;
};

// The score: original synth cues in the manner of an early-80s horror soundtrack (written for this project).
// Pulsing octave bass, string-machine pads, a syncopated bell ostinato (3-3-2), synth-brass lead, drum machine,
// big plate reverb. Sixteenth-note grid, 16 steps a bar. Each chord: [bass root, pad voicing, bell tones 0-3].
// Bass pattern: R root, O octave, . rest. Bell pattern: digit = bell tone, . rest. Lead: 16 tokens a bar, '.' holds.
const CHORDS = {
  Am: ['A1', ['E3', 'A3', 'C4'], ['A5', 'E5', 'C6', 'B5']], F: ['F1', ['F3', 'A3', 'C4'], ['F5', 'C5', 'A5', 'G5']],
  Dm: ['D2', ['D3', 'F3', 'A3'], ['D5', 'A4', 'F5', 'E5']], Bb: ['Bb1', ['D3', 'F3', 'Bb3'], ['Bb4', 'F5', 'D5', 'C5']],
  E: ['E2', ['E3', 'G#3', 'B3'], ['E5', 'B4', 'G#5', 'B5']], Em: ['E1', ['E3', 'G3', 'B3'], ['E5', 'B4', 'G5', 'F#5']],
  Fm: ['F1', ['F3', 'A3', 'C4'], ['F5', 'C5', 'A5', 'G5']], C: ['C2', ['E3', 'G3', 'C4'], ['E5', 'C5', 'G5', 'B4']],
  D: ['D2', ['D3', 'F#3', 'A3'], ['D5', 'A4', 'F#5', 'E5']],
};
// "Night Drive": the main cue (garage, the road, her radio). A minor, 116 bpm.
const DRIVE = {
  bpm: 116, bass: 'R.R.O.R.R.R.O.R.', bell: '0..1..2.3..1..2.', vol: 0.55,
  intro: { bars: ['Am', 'Am', 'F', 'F'], layers: ['bass', 'pad', 'hat'] },
  loop: [
    { bars: ['Am', 'Am', 'F', 'F', 'Dm', 'Dm', 'Bb', 'E'], layers: ['bass', 'pad', 'bell', 'kick', 'snare', 'hat'] },
    { bars: ['Am', 'Am', 'F', 'F', 'Dm', 'Dm', 'Bb', 'E'], layers: ['bass', 'pad', 'bell', 'kick', 'snare', 'hat', 'lead'], lead: [
      'E5 . . . . . . . . . . . C5 . D5 .', 'E5 . . . . . . . A4 . . . . . . .', 'F5 . . . . . . . . . . . E5 . C5 .', 'A4 . . . . . . . . . . . - . . .',
      'D5 . . . . . F5 . . . . . A5 . . .', 'G5 . . . . . F5 . . . . . E5 . . .', 'F5 . . . . . . . D5 . . . . . . .', 'E5 . . . . . . . G#5 . . . B5 . . .'] },
    { bars: ['Am', 'Am', 'F', 'F', 'Am', 'Am', 'Bb', 'E'], layers: ['bass', 'pad', 'kick', 'hat'] },
  ],
};
// "Bay Twenty": the title. E phrygian, slow, the bell like a music box in an empty garage. 92 bpm.
const TITLE = {
  bpm: 92, bass: 'R.O.R.O.R.O.R.O.', bell: '0..1..0.2..1..3.', vol: 0.62,
  intro: { bars: ['Em', 'Em', 'Fm', 'Em'], layers: ['bass', 'pad'] },
  loop: [
    { bars: ['Em', 'Em', 'Fm', 'Em', 'C', 'D', 'Em', 'Em'], layers: ['bass', 'pad', 'bell', 'kick', 'hat'] },
    { bars: ['Em', 'Em', 'Fm', 'Em', 'C', 'D', 'Em', 'Em'], layers: ['bass', 'pad', 'bell', 'kick', 'hat', 'snare', 'lead'], lead: [
      'B4 . . . . . . . . . . . . . . .', 'G5 . . . . . . . F#5 . . . E5 . . .', 'F5 . . . . . . . . . . . E5 . . .', 'B4 . . . . . . . . . . . - . . .',
      'C5 . . . . . . . E5 . . . G5 . . .', 'F#5 . . . . . . . . . . . A5 . . .', 'G5 . . . . . . . F#5 . . . . . . .', 'E5 . . . . . . . . . . . - . . .'] },
  ],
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
    // iPhone: play through the silent switch, like a game cartridge would, not like a ringtone
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    this.ctx = new C();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ctx.destination);
    this.musicBus = this.ctx.createGain(); this.musicBus.connect(this.master);
    this.sfxBus = this.ctx.createGain(); this.sfxBus.connect(this.master);
    // AM radio colour on the music bus: band-limited
    this.radioFilter = this.ctx.createBiquadFilter(); this.radioFilter.type = 'bandpass'; this.radioFilter.frequency.value = 1400; this.radioFilter.Q.value = 0.5;
    this.radioFilter.connect(this.musicBus);
    // a tape-style echo for the theme's lead and arpeggio: dotted-quarter delay, darkening repeats
    this.echoIn = this.ctx.createGain(); this.echoIn.gain.value = 0.32;
    const dl = this.ctx.createDelay(1.5); dl.delayTime.value = 0.45; const fb = this.ctx.createGain(); fb.gain.value = 0.34;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    this.echoIn.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(this.musicBus);
    // a big plate: a convolver fed a decaying noise burst (generated, no samples)
    this.verb = this.ctx.createConvolver(); const len = Math.floor(this.ctx.sampleRate * 2.6), ir = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    this.verb.buffer = ir; this.verbIn = this.ctx.createGain(); this.verbIn.gain.value = 0.55; this.verbIn.connect(this.verb);
    const vout = this.ctx.createGain(); vout.gain.value = 0.5; this.verb.connect(vout); vout.connect(this.musicBus);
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

  tone(type, freq, t0, dur, gain, dest, { glide = null, duty = null, decay = 0, attack = 0.005, vib = 0, send = null } = {}) {
    const c = this.ctx; const o = c.createOscillator(); const g = c.createGain();
    if (type === 'pulse25') { o.setPeriodicWave(this.pulseWave(0.25)); } else if (type === 'pulse12') { o.setPeriodicWave(this.pulseWave(0.125)); } else if (type === 'pulse50') { o.setPeriodicWave(this.pulseWave(0.5)); } else o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t0 + dur);
    let lfo = null;
    if (vib) {   // vibrato that comes in after the note has spoken
      lfo = c.createOscillator(); const lg = c.createGain(); lfo.frequency.value = 5.2;
      lg.gain.setValueAtTime(0, t0); lg.gain.linearRampToValueAtTime(freq * vib, t0 + Math.min(0.35, dur * 0.6));
      lfo.connect(lg); lg.connect(o.frequency); lfo.start(t0); lfo.stop(t0 + dur + 0.05);
    }
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + attack);
    if (decay) g.gain.setTargetAtTime(0, t0 + attack, decay / 3);                 // plucked: falls away
    else { g.gain.setValueAtTime(gain, t0 + Math.max(attack + 0.001, dur * 0.7)); }
    g.gain.linearRampToValueAtTime(0, t0 + dur);
    o.connect(g); g.connect(dest); if (send) g.connect(send);
    o.start(t0); o.stop(t0 + dur + 0.05);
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
    if (name === 'night') return this.playScore(TITLE);
    if (name === 'radio') return this.playScore(DRIVE);
    const song = name === 'credits' ? ROLL : null; if (!song) return;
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
  // the synth score: see DRIVE / TITLE above
  playScore(cue) {
    const c = this.ctx, step = 60 / cue.bpm / 4, out = this.ctx.createGain(); out.gain.value = cue.vol; out.connect(this.musicBus);
    // the reverb and echo sends go through the cue's own gains too, so stopping the cue silences everything it started
    const V = c.createGain(), E = c.createGain(); V.connect(this.verbIn); E.connect(this.echoIn);
    this.scoreOut = [out, V, E];
    const F = n => NOTE(N(n));
    const env = (g, t, a, peak, d, rel, end) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); if (d) g.gain.setTargetAtTime(peak * 0.6, t + a, d); g.gain.setValueAtTime(g.gain.value, end); g.gain.setTargetAtTime(0, end, rel); };
    // bass: saw + sine sub through a resonant low-pass that snaps shut on each note
    const bass = (f, t, dur, open) => {
      const o = c.createOscillator(), sub = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(), sg = c.createGain();
      o.type = 'sawtooth'; o.frequency.value = f; sub.type = 'sine'; sub.frequency.value = f; sg.gain.value = 0.5;
      lp.type = 'lowpass'; lp.Q.value = 7; lp.frequency.setValueAtTime(220 + 1400 * open, t); lp.frequency.setTargetAtTime(160, t + 0.01, 0.07);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.004); g.gain.setTargetAtTime(0.0, t + dur * 0.8, 0.03);
      o.connect(lp); sub.connect(sg); sg.connect(g); lp.connect(g); g.connect(out);
      o.start(t); sub.start(t); o.stop(t + dur + 0.2); sub.stop(t + dur + 0.2);
    };
    // pad: a string machine, two detuned saws a note, slow swell, into the plate
    const pad = (notes, t, dur) => {
      const lp = c.createBiquadFilter(), g = c.createGain(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 0.5;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.7); g.gain.setValueAtTime(0.05, t + dur - 0.1); g.gain.setTargetAtTime(0, t + dur - 0.1, 0.35);
      lp.connect(g); g.connect(out); g.connect(V);
      for (const n of notes) for (const det of [-9, 8]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = F(n); o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + dur + 1.6); }
    };
    // bell: two sines a little out of tune with each other, struck and ringing out
    const bell = (f, t) => {
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.055, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, 0.32);
      for (const [m, a] of [[1, 1], [2.01, 0.35], [3.99, 0.12]]) { const o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.value = f * m; og.gain.value = a; o.connect(og); og.connect(g); o.start(t); o.stop(t + 1.6); }
      g.connect(out); g.connect(V); g.connect(E);
    };
    // lead: synth brass, slow attack and a late vibrato, into the plate and the echo
    const lead = (f, t, dur) => {
      const o = c.createOscillator(), o2 = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = f; o2.frequency.value = f; o2.detune.value = 6;
      lfo.frequency.value = 5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.007, t + Math.min(0.6, dur * 0.6)); lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
      lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(600, t); lp.frequency.linearRampToValueAtTime(2600, t + 0.18); lp.frequency.setTargetAtTime(1500, t + 0.2, 0.4);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 0.09); g.gain.setValueAtTime(0.06, t + dur * 0.92); g.gain.setTargetAtTime(0, t + dur * 0.92, 0.12);
      o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out); g.connect(V); g.connect(E);
      for (const x of [o, o2, lfo]) { x.start(t); x.stop(t + dur + 0.8); }
    };
    // drum machine
    const kick = t => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(0.42, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.32); };
    const snare = t => { this.noise(t, 0.2, 0.09, out, { freq: 1900, q: 0.7, sweep: 1100 }); this.noise(t, 0.2, 0.08, V, { freq: 2200, q: 0.5 }); this.tone('triangle', 190, t, 0.08, 0.08, out, { glide: 140, decay: 0.06 }); };
    const hat = (t, a) => this.noise(t, 0.03, a, out, { freq: 9000, q: 0.7, type: 'highpass' });

    let n = 0, next = c.currentTime + 0.12;
    const order = () => { const L = cue.loop, intro = cue.intro.bars.length; if (n < intro) return [cue.intro, n];
      let k = n - intro; for (let i = 0; ; i = (i + 1) % L.length) { if (k < L[i].bars.length) return [L[i], k]; k -= L[i].bars.length; } };
    const schedule = () => {
      while (next < c.currentTime + 0.9) {
        const [sec, b] = order(), [root, voicing, tones] = CHORDS[sec.bars[b]], on = l => sec.layers.includes(l);
        const open = 0.35 + 0.35 * Math.sin(n * 0.7);   // the bass filter breathes over the bars
        for (let i = 0; i < 16; i++) {
          const t = next + i * step, bc = cue.bass[i], bl = cue.bell[i];
          if (on('bass') && bc !== '.') bass(F(root) * (bc === 'O' ? 2 : 1), t, step * 1.8, open);
          if (on('bell') && bl !== '.') bell(F(tones[+bl]), t);
          if (on('hat')) hat(t, i % 4 === 2 ? 0.03 : 0.012);
          if (on('kick') && (i === 0 || i === 8 || (i === 10 && b % 2))) kick(t);
          if (on('snare') && (i === 4 || i === 12)) snare(t);
        }
        // a new pad only when the chord changes; it holds across repeated bars
        if (on('pad') && (b === 0 || sec.bars[b - 1] !== sec.bars[b])) { let len = 1; while (sec.bars[b + len] === sec.bars[b]) len++; pad(voicing, next, len * 16 * step); }
        if (on('lead') && sec.lead) {
          const row = sec.lead[b].split(' ');
          row.forEach((tok, i) => { if (tok === '.' || tok === '-') return; let len = 1; while (row[i + len] === '.') len++; lead(F(tok), next + i * step, len * step); });
        }
        next += 16 * step; n++;
      }
    };
    schedule(); this.music = setInterval(schedule, 150);
  }
  stopMusic() {
    if (this.music) clearInterval(this.music); this.music = null; this.track = null;
    if (this.scoreOut) {
      const nodes = this.scoreOut, t = this.ctx.currentTime; this.scoreOut = null;
      for (const n of nodes) { n.gain.cancelScheduledValues(t); n.gain.setValueAtTime(n.gain.value, t); n.gain.linearRampToValueAtTime(0, t + 0.25); }
      setTimeout(() => nodes.forEach(n => n.disconnect()), 400);
    }
  }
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
