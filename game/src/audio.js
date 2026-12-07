// Synthesised sound only — no audio files, no network. A short thump
// for a kick, a whistle for kickoff and full time, and a burst of
// filtered noise when the crowd erupts after a goal.
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (Ctor) this.ctx = new Ctor();
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, seconds, type, gainValue, slideTo) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  noise(seconds, gainValue, filterFreq) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter).connect(gain).connect(this.ctx.destination);
    source.start(now);
  }

  kick(power = 1) {
    this.tone(150, 0.09, 'sine', 0.25 * power, 55);
  }

  pass() {
    this.tone(320, 0.07, 'triangle', 0.12, 210);
  }

  whistle(times = 1) {
    for (let i = 0; i < times; i++) {
      setTimeout(() => this.tone(2350, 0.28, 'square', 0.07), i * 320);
    }
  }

  cheer() {
    this.noise(1.6, 0.5, 900);
    this.tone(523, 0.5, 'triangle', 0.08, 784);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  groan() {
    this.noise(0.7, 0.18, 420);
  }
}
