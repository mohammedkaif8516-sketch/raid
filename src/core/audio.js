// Procedural WebAudio storybook soundscape: soft harp notes, gentle breeze, birds & cozy SFX.
const PENTATONIC_FREQS = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

export class AudioEngine {
  constructor(muted = false) {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.windGain = null;
    this.muted = muted;
    this.unlocked = false;
    this.noteTimer = 0.8;
    this.birdTimer = 4.5;
    this.chordStep = 0;
    this.raidMode = 'calm';
  }

  unlock() {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.65;
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.22;
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.55;
    this.sfxGain.connect(this.masterGain);

    this._startGentleBreeze();
    this.unlocked = true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.65, this.ctx.currentTime, 0.08);
    }
  }

  _startGentleBreeze() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const bufferSize = sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.025 * white) / 1.025;
      data[i] = last * 1.8;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.7;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.06;

    src.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    src.start();
  }

  update(dt) {
    if (!this.unlocked || this.muted || !this.ctx || this.ctx.state !== 'running') return;

    this.noteTimer -= dt;
    if (this.noteTimer <= 0) {
      if (this.raidMode === 'raid') {
        this._playRaidBeat();
        this.noteTimer = 0.42;
      } else if (this.raidMode === 'warning') {
        this._playRaidBeat(true);
        this.noteTimer = 0.68;
      } else {
        this._playStorybookPluck();
        this.noteTimer = 1.45 + Math.random() * 1.8;
      }
    }

    this.birdTimer -= dt;
    if (this.birdTimer <= 0) {
      this._playSoftBird();
      this.birdTimer = 6.5 + Math.random() * 8.0;
    }
  }

  _playStorybookPluck() {
    const now = this.ctx.currentTime;
    const pattern = [0, 2, 4, 5, 4, 2, 3, 1];
    const idx = pattern[this.chordStep % pattern.length];
    this.chordStep++;
    const freq = PENTATONIC_FREQS[idx] * (Math.random() < 0.25 ? 1.5 : 1.0);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.1);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 2.15);
  }

  _playSoftBird() {
    const now = this.ctx.currentTime;
    const base = 1350 + Math.random() * 650;
    for (let i = 0; i < 2; i++) {
      const start = now + i * 0.14;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, start);
      osc.frequency.exponentialRampToValueAtTime(base * 1.24, start + 0.07);
      osc.frequency.exponentialRampToValueAtTime(base * 0.96, start + 0.11);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.04, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.12);

      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(start);
      osc.stop(start + 0.13);
    }
  }

  _tone(freq, endFreq, duration, type = 'sine', vol = 0.2, delay = 0) {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playStep() {
    this._tone(130 + Math.random() * 35, 75, 0.07, 'triangle', 0.08);
  }

  playUiClick() {
    this._tone(540, 680, 0.07, 'sine', 0.12);
  }

  playPickup() {
    this._tone(440, 587, 0.12, 'triangle', 0.18, 0);
    this._tone(587, 880, 0.16, 'sine', 0.16, 0.07);
  }

  playEggPlace() {
    this._tone(320, 420, 0.14, 'triangle', 0.2, 0);
    this._tone(480, 640, 0.22, 'sine', 0.18, 0.09);
  }

  playEggWobble() {
    this._tone(240, 300, 0.08, 'triangle', 0.12, 0);
    this._tone(310, 260, 0.09, 'triangle', 0.1, 0.07);
  }

  playHatchFanfare() {
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((n, i) => {
      this._tone(n, n * 1.01, 0.45, 'triangle', 0.22, i * 0.09);
    });
  }

  playDragonChirp(pitchMul = 1.0) {
    this._tone(520 * pitchMul, 790 * pitchMul, 0.11, 'sine', 0.18, 0);
    this._tone(720 * pitchMul, 940 * pitchMul, 0.14, 'triangle', 0.16, 0.08);
  }

  playDragonPurr() {
    this._tone(185, 220, 0.22, 'triangle', 0.14, 0);
    this._tone(220, 250, 0.28, 'sine', 0.14, 0.14);
  }

  playFeed() {
    this._tone(340, 480, 0.08, 'triangle', 0.16, 0);
    this._tone(420, 560, 0.1, 'triangle', 0.16, 0.1);
    this._tone(620, 820, 0.18, 'sine', 0.16, 0.2);
  }

  playBounce() {
    this._tone(300, 620, 0.14, 'sine', 0.16, 0);
  }

  setFlightWind(intensity = 0) {
    if (!this.windGain || !this.ctx) return;
    const target = 0.06 + Math.max(0, Math.min(1, intensity)) * 0.16;
    this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.18);
  }

  playWingFlap() {
    this._tone(135, 72, 0.18, 'triangle', 0.14, 0);
    this._tone(195, 110, 0.15, 'sine', 0.08, 0.03);
  }

  playTakeoff() {
    this._tone(210, 420, 0.24, 'triangle', 0.2, 0);
    this._tone(320, 640, 0.28, 'sine', 0.16, 0.09);
  }

  playLanding() {
    this._tone(240, 115, 0.18, 'triangle', 0.18, 0);
  }

  playSkyRing() {
    this._tone(587.33, 880, 0.18, 'sine', 0.18, 0);
    this._tone(880, 1174.66, 0.28, 'triangle', 0.18, 0.08);
  }

  playSplash() {
    this._tone(210, 110, 0.14, 'triangle', 0.12, 0);
    this._tone(420, 260, 0.12, 'sine', 0.08, 0.03);
  }

  playDiscovery() {
    const notes = [392.0, 523.25, 659.25, 783.99];
    notes.forEach((n, i) => this._tone(n, n * 1.005, 0.36, 'triangle', 0.18, i * 0.085));
  }

  setWeatherAmbience(rainLevel = 0, waterfallProx = 0, isFlying = false) {
    if (!this.windGain || !this.ctx || isFlying) return;
    const target = 0.06 + rainLevel * 0.07 + waterfallProx * 0.12;
    this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.28);
  }

  setRaidMode(mode) {
    this.raidMode = mode || 'calm';
  }

  _playRaidBeat(soft = false) {
    const raidNotes = [196.0, 246.94, 293.66, 261.63, 220.0, 293.66, 329.63, 293.66];
    const freq = raidNotes[this.chordStep % raidNotes.length];
    this.chordStep++;
    const vol = soft ? 0.09 : 0.14;
    this._tone(freq, freq * 0.99, 0.26, 'triangle', vol, 0);
    if (this.chordStep % 2 === 1) {
      this._tone(98, 62, 0.12, 'sine', soft ? 0.08 : 0.14, 0);
    }
  }

  playRaidHorn() {
    this._tone(196.0, 220.0, 0.55, 'sawtooth', 0.1, 0);
    this._tone(293.66, 293.66, 0.72, 'triangle', 0.16, 0.18);
  }

  playCartoonBoing() {
    this._tone(260, 540, 0.11, 'sine', 0.16, 0);
    this._tone(480, 220, 0.14, 'triangle', 0.12, 0.07);
  }

  playAbilityCast() {
    this._tone(392, 784, 0.16, 'triangle', 0.18, 0);
    this._tone(587, 1046, 0.22, 'sine', 0.14, 0.06);
  }

  playVictoryFanfare() {
    const notes = [392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this._tone(n, n * 1.01, 0.42, 'triangle', 0.2, i * 0.09));
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended' && !this.muted) {
      this.ctx.resume().catch(() => {});
    }
  }
}
