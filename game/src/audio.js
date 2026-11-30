// audio.js — synthesized WebAudio sounds for Emberfall Vale.
// One job: every sound effect and the ambient drone, built from oscillators
// and noise — no audio files, no network, nothing to download.
export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    master: null,
    ensure() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new Ctx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.35;
        this.master.connect(this.ctx.destination);
      } catch (e) { this.ctx = null; }
    },
    tone(freq, dur, type, vol, slideTo) {
      if (!this.ctx || this.muted) return;
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol || 0.2, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain); gain.connect(this.master);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    },
    noise(dur, vol, lowpass) {
      if (!this.ctx || this.muted) return;
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = lowpass || 1200;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.2, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter); filter.connect(gain); gain.connect(this.master);
      src.start(t0);
    },
    chop() { this.noise(0.09, 0.35, 900); this.tone(180, 0.08, 'triangle', 0.25, 90); },
    pickup() { this.tone(660, 0.09, 'sine', 0.22, 990); },
    craft() { this.tone(440, 0.08, 'square', 0.12); setTimeout(() => this.tone(660, 0.1, 'square', 0.12), 70); setTimeout(() => this.tone(880, 0.14, 'square', 0.12), 140); },
    swing() { this.noise(0.12, 0.18, 2400); },
    hit() { this.tone(140, 0.12, 'sawtooth', 0.3, 60); this.noise(0.08, 0.25, 700); },
    hurt() { this.tone(220, 0.25, 'sawtooth', 0.3, 90); },
    eat() { this.tone(520, 0.07, 'sine', 0.2, 700); setTimeout(() => this.tone(700, 0.09, 'sine', 0.2, 900), 90); },
    wolfDie() { this.tone(320, 0.4, 'sawtooth', 0.25, 50); },
    growl() { this.tone(75, 0.5, 'sawtooth', 0.22, 55); },
    nightfall() { this.tone(196, 0.5, 'sine', 0.2, 130); setTimeout(() => this.tone(147, 0.6, 'sine', 0.18, 98), 200); },
    dawn() { this.tone(262, 0.3, 'sine', 0.2, 392); setTimeout(() => this.tone(392, 0.4, 'sine', 0.2, 523), 180); },
    denied() { this.tone(160, 0.15, 'square', 0.15, 110); },
    gameOver() { this.tone(330, 0.4, 'triangle', 0.25, 165); setTimeout(() => this.tone(220, 0.7, 'triangle', 0.25, 110), 300); },
    toggleMute() { this.muted = !this.muted; return this.muted; },
  };
  return audio;
}
