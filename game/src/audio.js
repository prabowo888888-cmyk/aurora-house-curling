// Tiny WebAudio rink sounds, synthesised so the game ships no audio files:
// stone rumble while sliding, a granite clack on contact, brush swishes
// while sweeping, and a soft chime when an end is scored.

export class RinkAudio {
  constructor() {
    this.ctx = null;
    this.rumbleGain = null;
  }

  ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer; source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 220;
    this.rumbleGain = this.ctx.createGain(); this.rumbleGain.gain.value = 0;
    source.connect(filter).connect(this.rumbleGain).connect(this.ctx.destination);
    source.start();
  }

  setRumble(speed, sweeping) {
    if (!this.ctx) return;
    const level = Math.min(0.16, speed / 2600) + (sweeping > 0.3 ? 0.05 : 0);
    this.rumbleGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.08);
  }

  clack(strength) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = 1900; filter.Q.value = 6;
    const gain = this.ctx.createGain();
    const level = Math.min(0.5, 0.08 + strength / 700);
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    source.connect(filter).connect(gain).connect(this.ctx.destination);
    source.start(t); source.stop(t + 0.16);
  }

  chime(win) {
    if (!this.ctx) return;
    const notes = win ? [523.25, 659.25, 783.99] : [392, 329.63];
    notes.forEach((freq, i) => {
      const t = this.ctx.currentTime + i * 0.16;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine'; osc.frequency.value = freq;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.14, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.75);
    });
  }
}
