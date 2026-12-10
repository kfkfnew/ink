export type SfxKind =
  | 'card_hover'
  | 'card_draw'
  | 'attack'
  | 'heavy_attack'
  | 'block'
  | 'buff'
  | 'debuff'
  | 'erase'
  | 'poison'
  | 'potion'
  | 'gold'
  | 'heal'
  | 'turn_end'
  | 'victory'
  | 'defeat'
  | 'click'
  | 'hex_appear'
  | 'hex_reroll'
  | 'hex_select';

class SketchAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = true;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, filterFreq: number, volume: number, q = 1.5, delay = 0) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  public play(kind: SfxKind): void {
    if (this.muted) return;
    switch (kind) {
      case 'click':
        this.playTone(460, 560, 0.05, 'triangle', 0.06);
        break;
      case 'card_hover':
        this.playNoise(0.035, 2400, 0.025, 2.2);
        break;
      case 'card_draw':
        this.playNoise(0.09, 1900, 0.06, 1.4);
        this.playTone(320, 480, 0.07, 'sine', 0.03);
        break;
      case 'attack':
        this.playNoise(0.11, 1400, 0.14, 1.0);
        this.playTone(280, 95, 0.13, 'sawtooth', 0.08);
        break;
      case 'heavy_attack':
        this.playNoise(0.18, 700, 0.2, 0.9);
        this.playTone(170, 52, 0.22, 'sawtooth', 0.14);
        this.playTone(110, 44, 0.24, 'triangle', 0.12, 0.03);
        break;
      case 'block':
        this.playTone(540, 680, 0.09, 'triangle', 0.09);
        this.playTone(810, 760, 0.11, 'sine', 0.06, 0.03);
        break;
      case 'buff':
        this.playTone(392, 523, 0.12, 'triangle', 0.08);
        this.playTone(523, 659, 0.15, 'triangle', 0.07, 0.08);
        break;
      case 'debuff':
        this.playTone(310, 180, 0.16, 'sawtooth', 0.06);
        this.playTone(230, 140, 0.18, 'triangle', 0.05, 0.06);
        break;
      case 'erase':
        this.playNoise(0.12, 1100, 0.11, 2.4);
        this.playNoise(0.11, 1600, 0.09, 2.4, 0.09);
        break;
      case 'poison':
        this.playTone(420, 290, 0.11, 'sine', 0.07);
        this.playTone(330, 510, 0.1, 'sine', 0.05, 0.07);
        break;
      case 'potion':
        this.playTone(620, 880, 0.09, 'sine', 0.08);
        this.playTone(880, 1046, 0.14, 'triangle', 0.07, 0.07);
        break;
      case 'gold':
        this.playTone(987, 1318, 0.08, 'sine', 0.07);
        this.playTone(1318, 1567, 0.13, 'sine', 0.06, 0.06);
        break;
      case 'heal':
        this.playTone(392, 493, 0.15, 'sine', 0.07);
        this.playTone(493, 587, 0.18, 'sine', 0.07, 0.09);
        this.playTone(587, 784, 0.24, 'sine', 0.06, 0.18);
        break;
      case 'turn_end':
        this.playNoise(0.12, 1600, 0.07, 1.6);
        this.playTone(260, 210, 0.12, 'triangle', 0.05);
        break;
      case 'victory':
        [523, 659, 784, 1046].forEach((freq, i) => {
          this.playTone(freq, freq, 0.2, 'triangle', 0.09, i * 0.09);
        });
        break;
      case 'defeat':
        [349, 311, 277, 233].forEach((freq, i) => {
          this.playTone(freq, freq * 0.96, 0.24, 'triangle', 0.08, i * 0.13);
        });
        break;
      case 'hex_appear':
        this.playTone(392, 587, 0.14, 'triangle', 0.08);
        this.playTone(587, 784, 0.18, 'sine', 0.07, 0.07);
        this.playTone(784, 1174, 0.22, 'sine', 0.05, 0.14);
        break;
      case 'hex_reroll':
        this.playNoise(0.08, 2200, 0.07, 1.5);
        this.playTone(440, 660, 0.1, 'triangle', 0.06, 0.03);
        break;
      case 'hex_select':
        this.playTone(220, 140, 0.12, 'triangle', 0.12);
        this.playTone(523, 784, 0.16, 'sine', 0.09, 0.04);
        this.playTone(784, 1046, 0.22, 'triangle', 0.08, 0.1);
        break;
    }
  }
}

export const audio = new SketchAudioEngine();
