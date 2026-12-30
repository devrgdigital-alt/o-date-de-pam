// 16-bit retro Web Audio synthesizer for sound effects
class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }
  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delay = 0,
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(20, freqEnd),
          now + duration,
        );
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors
    }
  }
  playJump() {
    this.playTone(260, 580, 0.14, 'square', 0.06);
  }
  playBounce() {
    this.playTone(220, 740, 0.2, 'triangle', 0.1);
    this.playTone(440, 880, 0.16, 'square', 0.05, 0.04);
  }
  playHeart() {
    this.playTone(659.25, 659.25, 0.07, 'square', 0.06, 0);
    this.playTone(987.77, 987.77, 0.12, 'triangle', 0.08, 0.05);
  }
  playStomp() {
    this.playTone(320, 110, 0.11, 'square', 0.09);
    this.playTone(520, 780, 0.08, 'triangle', 0.06, 0.05);
  }
  playHurt() {
    this.playTone(220, 85, 0.22, 'sawtooth', 0.09);
    this.playTone(170, 65, 0.22, 'square', 0.06, 0.06);
  }
  playShoot() {
    this.playTone(740, 1180, 0.1, 'triangle', 0.07);
    this.playTone(520, 880, 0.09, 'square', 0.04, 0.02);
  }
  playBossHit() {
    this.playTone(160, 55, 0.18, 'sawtooth', 0.11);
    this.playTone(440, 660, 0.12, 'square', 0.06, 0.04);
  }
  playCageBreak() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.02, 0.16, 'triangle', 0.09, i * 0.07);
    });
  }
  playStageClear() {
    const melody = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    const times = [0, 0.09, 0.18, 0.27, 0.4, 0.5];
    melody.forEach((freq, i) => {
      this.playTone(freq, freq, i === melody.length - 1 ? 0.35 : 0.1, 'square', 0.06, times[i]);
      this.playTone(freq / 2, freq / 2, i === melody.length - 1 ? 0.35 : 0.1, 'triangle', 0.07, times[i]);
    });
  }
  playPowerCharge() {
    this.playTone(220, 880, 0.8, 'triangle', 0.09);
    this.playTone(330, 1320, 0.8, 'sine', 0.06, 0.1);
  }
  playBeamFire() {
    this.playTone(880, 440, 0.65, 'sawtooth', 0.08);
    this.playTone(1320, 660, 0.7, 'triangle', 0.09, 0.03);
    this.playTone(220, 110, 0.6, 'square', 0.07, 0.05);
  }
  playBossDefeat() {
    const seq = [392, 523.25, 659.25, 783.99, 1046.5, 1318.5];
    seq.forEach((n, i) => {
      this.playTone(n, n, 0.22, 'square', 0.06, i * 0.09);
      this.playTone(n * 0.5, n * 0.5, 0.25, 'triangle', 0.07, i * 0.09);
    });
  }
  playKiss() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.32, 'sine', 0.08, i * 0.12);
      this.playTone(n, n, 0.25, 'triangle', 0.04, i * 0.12 + 0.02);
    });
  }
}
export const sound = new RetroSoundEngine();