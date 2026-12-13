// 100% Procedural Retro 8-bit/16-bit WebAudio API SFX Synthesizer (zero external audio files)
// Unlocks cleanly on first user tap/click/key for Android & iOS WebAudio compliance.

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.45;
  private lowHpTimer: number | null = null;

  public configure(opts: { muted?: boolean; volume?: number }): void {
    if (opts.muted !== undefined) this.muted = opts.muted;
    if (opts.volume !== undefined) this.volume = Math.max(0, Math.min(1, opts.volume));
    if (this.muted) this.stopLowHpBeep();
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    startDelay = 0,
    endFreq?: number,
    gainScale = 1
  ): void {
    if (this.muted || this.volume <= 0) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + startDelay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    const peak = Math.max(0.001, this.volume * 0.28 * gainScale);
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, startDelay = 0, gainScale = 0.7): void {
    if (this.muted || this.volume <= 0) return;
    this.unlock();
    if (!this.ctx) return;

    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime + startDelay;
    gain.gain.setValueAtTime(Math.max(0.001, this.volume * 0.25 * gainScale), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  public playBlip(): void {
    this.tone(660, 0.045, 'square', 0, 880, 0.55);
  }

  public playConfirm(): void {
    this.tone(587.33, 0.06, 'square', 0, undefined, 0.65);
    this.tone(880, 0.09, 'square', 0.055, undefined, 0.7);
  }

  public playCancel(): void {
    this.tone(440, 0.06, 'square', 0, 293.66, 0.6);
  }

  public playHit(): void {
    this.noise(0.09, 0, 0.9);
    this.tone(180, 0.1, 'sawtooth', 0, 70, 0.9);
  }

  public playSuperEffective(): void {
    this.noise(0.11, 0, 1.0);
    this.tone(240, 0.07, 'square', 0, 120, 0.9);
    this.tone(523.25, 0.08, 'square', 0.06, 783.99, 0.9);
    this.tone(1046.5, 0.14, 'square', 0.13, undefined, 0.85);
  }

  public playNotVeryEffective(): void {
    this.tone(220, 0.08, 'triangle', 0, 150, 0.7);
    this.tone(160, 0.1, 'triangle', 0.07, 110, 0.6);
  }

  public playStatUp(): void {
    this.tone(330, 0.07, 'triangle', 0, 440, 0.7);
    this.tone(440, 0.07, 'triangle', 0.06, 587, 0.75);
    this.tone(587, 0.12, 'triangle', 0.12, 880, 0.8);
  }

  public playStatDown(): void {
    this.tone(520, 0.08, 'sawtooth', 0, 380, 0.6);
    this.tone(380, 0.12, 'sawtooth', 0.07, 220, 0.6);
  }

  public playStatus(): void {
    this.tone(300, 0.08, 'sawtooth', 0, 240, 0.65);
    this.tone(240, 0.08, 'sawtooth', 0.09, 320, 0.65);
    this.tone(200, 0.12, 'sawtooth', 0.18, 140, 0.65);
  }

  public playHeal(): void {
    this.tone(523.25, 0.08, 'sine', 0, undefined, 0.7);
    this.tone(659.25, 0.08, 'sine', 0.08, undefined, 0.75);
    this.tone(783.99, 0.16, 'sine', 0.16, undefined, 0.8);
  }

  public playBallThrow(): void {
    this.tone(340, 0.18, 'sine', 0, 740, 0.7);
  }

  public playBallShake(): void {
    this.tone(280, 0.06, 'triangle', 0, 360, 0.7);
    this.tone(320, 0.06, 'triangle', 0.07, 240, 0.6);
  }

  public playBallCatch(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, i === 3 ? 0.28 : 0.09, 'square', i * 0.09, undefined, 0.8);
    });
  }

  public playFaint(): void {
    this.tone(320, 0.12, 'sawtooth', 0, 180, 0.75);
    this.tone(180, 0.25, 'sawtooth', 0.11, 75, 0.75);
  }

  public playLevelUp(): void {
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, i === 4 ? 0.25 : 0.07, 'square', i * 0.075, undefined, 0.8);
    });
  }

  public playEvolve(): void {
    const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.5];
    notes.forEach((n, i) => {
      this.tone(n, i === 5 ? 0.35 : 0.09, 'square', i * 0.09, undefined, 0.85);
    });
  }

  public playVictory(): void {
    const melody: Array<[number, number, number]> = [
      [523.25, 0.1, 0],
      [659.25, 0.1, 0.11],
      [783.99, 0.1, 0.22],
      [1046.5, 0.24, 0.33],
      [783.99, 0.1, 0.58],
      [1046.5, 0.35, 0.7],
    ];
    for (const [f, d, t] of melody) {
      this.tone(f, d, 'square', t, undefined, 0.75);
    }
  }

  public setLowHpBeep(active: boolean): void {
    if (!active || this.muted) {
      this.stopLowHpBeep();
      return;
    }
    if (this.lowHpTimer !== null) return;
    this.lowHpTimer = window.setInterval(() => {
      if (this.muted) {
        this.stopLowHpBeep();
        return;
      }
      this.tone(880, 0.07, 'square', 0, undefined, 0.35);
      this.tone(660, 0.07, 'square', 0.12, undefined, 0.3);
    }, 1100);
  }

  public stopLowHpBeep(): void {
    if (this.lowHpTimer !== null) {
      clearInterval(this.lowHpTimer);
      this.lowHpTimer = null;
    }
  }
}

export const audio = new RetroAudioEngine();
