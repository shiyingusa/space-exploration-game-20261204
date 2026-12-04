// Tiny WebAudio bleeps for Starlight Survey. No audio files: every sound is
// an oscillator envelope built at runtime, and it stays silent until the
// player first interacts (browsers block audio before a gesture).
export class Beeper {
  constructor() {
    this.ctx = null;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur = 0.12, type = 'sine', gain = 0.05) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  scan() { this.tone(880, 0.1, 'sine', 0.04); this.tone(1320, 0.14, 'sine', 0.03); }
  pickup() { this.tone(660, 0.08, 'triangle', 0.05); }
  alarm() { this.tone(220, 0.2, 'square', 0.04); }
  warp() { this.tone(440, 0.3, 'sawtooth', 0.03); }
  land() { this.tone(330, 0.16, 'triangle', 0.05); }
}
