export type SfxName = 'join' | 'leave' | 'start' | 'tick' | 'reveal' | 'winner';
export type MusicMood = 'none' | 'lobby' | 'game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  private sfxEnabled = true;
  private musicEnabled = true;
  private volume = 0.6;
  private currentMood: MusicMood = 'none';
  private musicTimer: number | null = null;
  private stepIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.masterGain.gain.value = this.volume;
      this.sfxGain.gain.value = this.sfxEnabled ? 0.9 : 0;
      this.musicGain.gain.value = this.musicEnabled ? 0.25 : 0;

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  }

  setSettings(opts: {
    sfxEnabled: boolean;
    musicEnabled: boolean;
    volume: number;
  }): void {
    this.sfxEnabled = opts.sfxEnabled;
    this.musicEnabled = opts.musicEnabled;
    this.volume = Math.max(0, Math.min(1, opts.volume));

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(
        this.sfxEnabled ? 0.9 : 0,
        this.ctx.currentTime,
        0.03
      );
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        this.musicEnabled ? 0.25 : 0,
        this.ctx.currentTime,
        0.05
      );
    }

    if (!this.musicEnabled) {
      this.stopMusicLoop();
    } else if (this.currentMood !== 'none' && this.musicTimer === null) {
      this.startMusicLoop();
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    options: {
      type?: OscillatorType;
      delaySec?: number;
      gain?: number;
      target?: 'sfx' | 'music';
    } = {}
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const { type = 'triangle', delaySec = 0, gain = 0.25, target = 'sfx' } = options;
    const dest = target === 'music' ? this.musicGain : this.sfxGain;
    if (!dest) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(env);
    env.connect(dest);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playSfx(name: SfxName): void {
    if (!this.sfxEnabled) return;
    this.unlock();

    switch (name) {
      case 'join':
        this.playTone(523.25, 0.14, { type: 'triangle', gain: 0.25 }); // C5
        this.playTone(659.25, 0.2, { type: 'triangle', delaySec: 0.08, gain: 0.28 }); // E5
        break;
      case 'leave':
        this.playTone(392.0, 0.12, { type: 'sine', gain: 0.2 }); // G4
        this.playTone(329.63, 0.18, { type: 'sine', delaySec: 0.07, gain: 0.18 }); // E4
        break;
      case 'start':
        this.playTone(523.25, 0.14, { type: 'triangle', gain: 0.28 }); // C5
        this.playTone(659.25, 0.14, { type: 'triangle', delaySec: 0.09, gain: 0.28 }); // E5
        this.playTone(783.99, 0.25, { type: 'triangle', delaySec: 0.18, gain: 0.32 }); // G5
        break;
      case 'tick':
        this.playTone(880, 0.05, { type: 'sine', gain: 0.14 });
        break;
      case 'reveal':
        this.playTone(392.0, 0.12, { type: 'triangle', gain: 0.24 }); // G4
        this.playTone(493.88, 0.12, { type: 'triangle', delaySec: 0.09, gain: 0.26 }); // B4
        this.playTone(587.33, 0.28, { type: 'triangle', delaySec: 0.18, gain: 0.3 }); // D5
        break;
      case 'winner':
        this.playTone(523.25, 0.15, { type: 'triangle', gain: 0.28 }); // C5
        this.playTone(659.25, 0.15, { type: 'triangle', delaySec: 0.11, gain: 0.28 }); // E5
        this.playTone(783.99, 0.15, { type: 'triangle', delaySec: 0.22, gain: 0.3 }); // G5
        this.playTone(1046.5, 0.45, { type: 'triangle', delaySec: 0.33, gain: 0.35 }); // C6
        break;
    }
  }

  setMusicMood(mood: MusicMood): void {
    if (this.currentMood === mood) return;
    this.currentMood = mood;
    this.stepIndex = 0;
    this.stopMusicLoop();
    if (mood !== 'none' && this.musicEnabled) {
      this.startMusicLoop();
    }
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null || typeof window === 'undefined') return;

    // Warm lobby marimba progression (Cmaj7 -> Am7 -> Fmaj7 -> G6)
    const lobbyNotes = [
      261.63, 329.63, 392.0, 493.88,
      220.0, 261.63, 329.63, 392.0,
      174.61, 220.0, 261.63, 329.63,
      196.0, 246.94, 293.66, 329.63,
    ];

    // Upbeat thinking/action bass + pluck pattern
    const gameNotes = [
      130.81, 261.63, 196.0, 261.63,
      146.83, 293.66, 220.0, 293.66,
      164.81, 329.63, 246.94, 329.63,
      146.83, 293.66, 196.0, 246.94,
    ];

    const intervalMs = this.currentMood === 'lobby' ? 320 : 260;

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || this.currentMood === 'none') return;
      const notes = this.currentMood === 'lobby' ? lobbyNotes : gameNotes;
      const freq = notes[this.stepIndex % notes.length];
      this.stepIndex += 1;

      this.playTone(freq, this.currentMood === 'lobby' ? 0.36 : 0.22, {
        type: this.currentMood === 'lobby' ? 'sine' : 'triangle',
        gain: this.currentMood === 'lobby' ? 0.2 : 0.16,
        target: 'music',
      });
    }, intervalMs);
  }
}

export const soundEngine = new SoundEngine();
