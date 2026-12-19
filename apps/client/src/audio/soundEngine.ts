export type SfxName =
  | 'join'
  | 'leave'
  | 'start'
  | 'tick'
  | 'reveal'
  | 'drumroll'
  | 'knock'
  | 'doorOpen'
  | 'winner';
export type MusicMood = 'none' | 'lobby' | 'game';
export type SoundThemeId =
  | 'party-arcade'
  | 'chill-lounge'
  | 'game-show'
  | 'retro-8bit'
  | 'synthwave'
  | 'mystery'
  | 'christmas';

export interface SoundThemeMeta {
  id: SoundThemeId;
  label: string;
  description: string;
}

type DrumKind = 'kick' | 'snare' | 'hat' | 'sleigh';

interface TrackPattern {
  stepMs: number;
  melody?: Array<number | null>;
  melodyWave?: OscillatorType;
  melodyDur?: number;
  melodyGain?: number;
  melodyFilterHz?: number;
  bass?: Array<number | null>;
  bassWave?: OscillatorType;
  bassDur?: number;
  bassGain?: number;
  bassFilterHz?: number;
  chords?: Array<number[] | null>;
  chordWave?: OscillatorType;
  chordDur?: number;
  chordGain?: number;
  chordFilterHz?: number;
  drums?: Array<DrumKind[] | null>;
  drumGain?: number;
}

interface ThemeConfig extends SoundThemeMeta {
  lobby: TrackPattern;
  game: TrackPattern;
  sfxWave: OscillatorType;
  sfxFilterHz?: number;
  tickFreq: number;
  transpose: number;
}

const THEME_CONFIGS: Record<SoundThemeId, ThemeConfig> = {
  'party-arcade': {
    id: 'party-arcade',
    label: 'Party Arcade',
    description: 'Bouncy & bright',
    lobby: {
      stepMs: 220,
      melody: [
        523.25, null, 659.25, 783.99,
        null, 659.25, 587.33, 523.25,
        440.0, null, 523.25, 659.25,
        null, 587.33, 493.88, 392.0,
      ],
      melodyWave: 'triangle',
      melodyDur: 0.2,
      melodyGain: 0.16,
      bass: [
        130.81, null, 130.81, null,
        110.0, null, 110.0, null,
        87.31, null, 87.31, null,
        98.0, null, 98.0, null,
      ],
      bassWave: 'sine',
      bassDur: 0.25,
      bassGain: 0.22,
      chords: [
        [261.63, 329.63, 392.0], null, null, null,
        [220.0, 261.63, 329.63], null, null, null,
        [174.61, 220.0, 261.63], null, null, null,
        [196.0, 246.94, 293.66], null, null, null,
      ],
      chordWave: 'sine',
      chordDur: 0.55,
      chordGain: 0.08,
      drums: [
        ['kick'], ['hat'], ['hat'], ['hat'],
        ['kick', 'snare'], ['hat'], ['kick'], ['hat'],
        ['kick'], ['hat'], ['hat'], ['hat'],
        ['kick', 'snare'], ['hat'], ['hat'], ['hat'],
      ],
      drumGain: 0.16,
    },
    game: {
      stepMs: 185,
      melody: [
        523.25, 659.25, 783.99, 659.25,
        587.33, 698.46, 880.0, 698.46,
        659.25, 783.99, 987.77, 783.99,
        587.33, 659.25, 783.99, 523.25,
      ],
      melodyWave: 'triangle',
      melodyDur: 0.16,
      melodyGain: 0.16,
      bass: [
        130.81, null, 196.0, null,
        146.83, null, 220.0, null,
        164.81, null, 246.94, null,
        146.83, null, 196.0, null,
      ],
      bassWave: 'triangle',
      bassDur: 0.2,
      bassGain: 0.18,
      drums: [
        ['kick', 'hat'], ['hat'], ['snare', 'hat'], ['hat'],
        ['kick', 'hat'], ['hat'], ['snare', 'hat'], ['kick'],
        ['kick', 'hat'], ['hat'], ['snare', 'hat'], ['hat'],
        ['kick', 'hat'], ['hat'], ['snare', 'hat'], ['snare'],
      ],
      drumGain: 0.18,
    },
    sfxWave: 'triangle',
    tickFreq: 880,
    transpose: 1,
  },

  'chill-lounge': {
    id: 'chill-lounge',
    label: 'Chill Lounge',
    description: 'Warm lo-fi chords',
    lobby: {
      stepMs: 320,
      chords: [
        [220.0, 261.63, 329.63, 392.0], null, null, null,
        [174.61, 220.0, 261.63, 329.63], null, null, null,
        [196.0, 246.94, 293.66, 349.23], null, null, null,
        [164.81, 196.0, 246.94, 293.66], null, null, null,
      ],
      chordWave: 'triangle',
      chordDur: 1.15,
      chordGain: 0.08,
      chordFilterHz: 950,
      melody: [
        null, null, 659.25, null,
        null, 587.33, 523.25, null,
        null, null, 587.33, null,
        null, 493.88, 440.0, null,
      ],
      melodyWave: 'sine',
      melodyDur: 0.45,
      melodyGain: 0.11,
      melodyFilterHz: 1400,
      bass: [
        110.0, null, null, 110.0,
        87.31, null, null, 87.31,
        98.0, null, null, 98.0,
        82.41, null, null, 82.41,
      ],
      bassWave: 'sine',
      bassDur: 0.55,
      bassGain: 0.22,
      drums: [
        ['kick'], null, ['hat'], null,
        ['snare'], null, ['hat'], ['kick'],
        ['kick'], null, ['hat'], null,
        ['snare'], null, ['hat'], null,
      ],
      drumGain: 0.11,
    },
    game: {
      stepMs: 280,
      chords: [
        [174.61, 220.0, 261.63, 329.63], null, null, null,
        [164.81, 196.0, 246.94, 293.66], null, null, null,
        [146.83, 174.61, 220.0, 261.63], null, null, null,
        [196.0, 246.94, 293.66, 349.23], null, null, null,
      ],
      chordWave: 'triangle',
      chordDur: 0.95,
      chordGain: 0.08,
      chordFilterHz: 1000,
      bass: [
        87.31, null, 130.81, null,
        82.41, null, 123.47, null,
        73.42, null, 110.0, null,
        98.0, null, 146.83, null,
      ],
      bassWave: 'sine',
      bassDur: 0.4,
      bassGain: 0.22,
      drums: [
        ['kick', 'hat'], null, ['hat'], ['kick'],
        ['snare', 'hat'], null, ['hat'], null,
        ['kick', 'hat'], null, ['hat'], ['kick'],
        ['snare', 'hat'], null, ['hat'], ['hat'],
      ],
      drumGain: 0.12,
    },
    sfxWave: 'sine',
    sfxFilterHz: 1800,
    tickFreq: 660,
    transpose: 0.89,
  },

  'game-show': {
    id: 'game-show',
    label: 'TV Game Show',
    description: 'Brassy quiz energy',
    lobby: {
      stepMs: 200,
      chords: [
        [293.66, 369.99, 440.0], null, null, [293.66, 369.99, 440.0],
        null, null, [246.94, 329.63, 392.0], null,
        [220.0, 277.18, 329.63], null, null, [220.0, 277.18, 329.63],
        null, null, [196.0, 246.94, 293.66], null,
      ],
      chordWave: 'sawtooth',
      chordDur: 0.22,
      chordGain: 0.055,
      chordFilterHz: 2100,
      bass: [
        146.83, null, 220.0, 146.83,
        null, 196.0, 164.81, null,
        110.0, null, 164.81, 110.0,
        null, 196.0, 146.83, null,
      ],
      bassWave: 'triangle',
      bassDur: 0.22,
      bassGain: 0.2,
      drums: [
        ['kick', 'hat'], ['hat'], ['snare', 'hat'], ['hat'],
        ['kick', 'hat'], ['kick'], ['snare', 'hat'], ['hat'],
        ['kick', 'hat'], ['hat'], ['snare', 'hat'], ['hat'],
        ['kick', 'hat'], ['snare'], ['snare', 'hat'], ['hat'],
      ],
      drumGain: 0.18,
    },
    game: {
      stepMs: 175,
      melody: [
        440.0, null, 523.25, 587.33,
        659.25, null, 587.33, 523.25,
        440.0, null, 523.25, 587.33,
        783.99, null, 659.25, null,
      ],
      melodyWave: 'sawtooth',
      melodyDur: 0.16,
      melodyGain: 0.075,
      melodyFilterHz: 2400,
      bass: [
        110.0, 110.0, 164.81, 110.0,
        130.81, 130.81, 196.0, 130.81,
        146.83, 146.83, 220.0, 146.83,
        196.0, 164.81, 146.83, 130.81,
      ],
      bassWave: 'triangle',
      bassDur: 0.16,
      bassGain: 0.2,
      drums: [
        ['kick', 'hat'], ['hat'], ['snare', 'hat'], ['hat'],
        ['kick', 'hat'], ['hat'], ['snare', 'hat'], ['kick'],
        ['kick', 'hat'], ['hat'], ['snare', 'hat'], ['hat'],
        ['kick', 'hat'], ['snare'], ['kick', 'snare'], ['hat'],
      ],
      drumGain: 0.19,
    },
    sfxWave: 'triangle',
    tickFreq: 1046.5,
    transpose: 1.12,
  },

  'retro-8bit': {
    id: 'retro-8bit',
    label: '8-Bit Retro',
    description: 'NES chiptune',
    lobby: {
      stepMs: 170,
      melody: [
        523.25, 659.25, 783.99, 659.25,
        1046.5, null, 783.99, null,
        440.0, 523.25, 659.25, 523.25,
        880.0, null, 783.99, 659.25,
      ],
      melodyWave: 'square',
      melodyDur: 0.13,
      melodyGain: 0.065,
      bass: [
        130.81, null, 196.0, null,
        130.81, null, 196.0, null,
        110.0, null, 164.81, null,
        98.0, null, 146.83, null,
      ],
      bassWave: 'triangle',
      bassDur: 0.15,
      bassGain: 0.19,
      drums: [
        ['kick'], ['hat'], ['snare'], ['hat'],
        ['kick'], ['hat'], ['snare'], ['hat'],
        ['kick'], ['hat'], ['snare'], ['hat'],
        ['kick'], ['snare'], ['snare'], ['hat'],
      ],
      drumGain: 0.16,
    },
    game: {
      stepMs: 145,
      melody: [
        523.25, 783.99, 659.25, 1046.5,
        587.33, 880.0, 698.46, 1174.66,
        659.25, 987.77, 783.99, 1318.51,
        587.33, 783.99, 659.25, 523.25,
      ],
      melodyWave: 'square',
      melodyDur: 0.11,
      melodyGain: 0.065,
      bass: [
        130.81, 130.81, 261.63, 130.81,
        146.83, 146.83, 293.66, 146.83,
        164.81, 164.81, 329.63, 164.81,
        196.0, 146.83, 130.81, 98.0,
      ],
      bassWave: 'triangle',
      bassDur: 0.12,
      bassGain: 0.2,
      drums: [
        ['kick', 'hat'], ['hat'], ['snare', 'hat'], ['hat'],
        ['kick', 'hat'], ['hat'], ['snare', 'hat'], ['kick'],
        ['kick', 'hat'], ['hat'], ['snare', 'hat'], ['hat'],
        ['kick', 'hat'], ['snare'], ['snare', 'hat'], ['hat'],
      ],
      drumGain: 0.17,
    },
    sfxWave: 'square',
    tickFreq: 987.77,
    transpose: 1.25,
  },

  synthwave: {
    id: 'synthwave',
    label: 'Synthwave',
    description: '80s neon bass',
    lobby: {
      stepMs: 210,
      bass: [
        110.0, 110.0, 110.0, 110.0,
        87.31, 87.31, 87.31, 87.31,
        98.0, 98.0, 98.0, 98.0,
        82.41, 82.41, 82.41, 82.41,
      ],
      bassWave: 'sawtooth',
      bassDur: 0.19,
      bassGain: 0.12,
      bassFilterHz: 700,
      chords: [
        [220.0, 261.63, 329.63], null, null, null,
        [174.61, 220.0, 261.63], null, null, null,
        [196.0, 246.94, 293.66], null, null, null,
        [164.81, 196.0, 246.94], null, null, null,
      ],
      chordWave: 'sawtooth',
      chordDur: 0.75,
      chordGain: 0.045,
      chordFilterHz: 1400,
      drums: [
        ['kick'], ['hat'], ['snare', 'hat'], ['hat'],
        ['kick'], ['hat'], ['snare', 'hat'], ['hat'],
        ['kick'], ['hat'], ['snare', 'hat'], ['hat'],
        ['kick'], ['hat'], ['snare', 'hat'], ['kick'],
      ],
      drumGain: 0.2,
    },
    game: {
      stepMs: 175,
      bass: [
        110.0, 110.0, 110.0, 110.0,
        130.81, 130.81, 130.81, 130.81,
        146.83, 146.83, 146.83, 146.83,
        123.47, 123.47, 123.47, 123.47,
      ],
      bassWave: 'sawtooth',
      bassDur: 0.16,
      bassGain: 0.13,
      bassFilterHz: 850,
      melody: [
        440.0, null, 523.25, null,
        659.25, null, 587.33, 523.25,
        587.33, null, 659.25, null,
        493.88, null, 392.0, null,
      ],
      melodyWave: 'sawtooth',
      melodyDur: 0.24,
      melodyGain: 0.065,
      melodyFilterHz: 1900,
      drums: [
        ['kick', 'hat'], ['hat'], ['snare', 'hat'], ['hat'],
        ['kick', 'hat'], ['hat'], ['snare', 'hat'], ['hat'],
        ['kick', 'hat'], ['hat'], ['snare', 'hat'], ['hat'],
        ['kick', 'hat'], ['hat'], ['snare', 'hat'], ['snare'],
      ],
      drumGain: 0.22,
    },
    sfxWave: 'sawtooth',
    sfxFilterHz: 2200,
    tickFreq: 783.99,
    transpose: 0.94,
  },

  mystery: {
    id: 'mystery',
    label: 'Mystery',
    description: 'Suspenseful & eerie',
    lobby: {
      stepMs: 340,
      chords: [
        [220.0, 261.63, 311.13], null, null, null,
        [207.65, 246.94, 293.66], null, null, null,
        [196.0, 233.08, 277.18], null, null, null,
        [185.0, 220.0, 261.63], null, null, null,
      ],
      chordWave: 'sine',
      chordDur: 1.2,
      chordGain: 0.09,
      melody: [
        null, 659.25, null, 622.25,
        null, 587.33, null, null,
        null, 554.37, null, 523.25,
        null, 493.88, null, null,
      ],
      melodyWave: 'sine',
      melodyDur: 0.5,
      melodyGain: 0.1,
      bass: [
        110.0, null, null, null,
        103.83, null, null, null,
        98.0, null, null, null,
        92.5, null, null, null,
      ],
      bassWave: 'triangle',
      bassDur: 0.7,
      bassGain: 0.16,
      bassFilterHz: 500,
      drums: [
        ['kick'], null, ['hat'], null,
        null, null, ['hat'], null,
        ['kick'], null, ['hat'], null,
        null, ['hat'], null, null,
      ],
      drumGain: 0.11,
    },
    game: {
      stepMs: 250,
      bass: [
        110.0, null, 164.81, null,
        110.0, null, 155.56, null,
        110.0, null, 146.83, null,
        103.83, null, 138.59, null,
      ],
      bassWave: 'triangle',
      bassDur: 0.24,
      bassGain: 0.18,
      bassFilterHz: 700,
      melody: [
        440.0, null, null, 523.25,
        null, 622.25, null, 587.33,
        440.0, null, null, 493.88,
        null, 554.37, null, 523.25,
      ],
      melodyWave: 'sine',
      melodyDur: 0.3,
      melodyGain: 0.12,
      drums: [
        ['kick'], ['hat'], null, ['hat'],
        ['snare'], ['hat'], null, ['hat'],
        ['kick'], ['hat'], null, ['hat'],
        ['snare'], ['hat'], ['kick'], ['hat'],
      ],
      drumGain: 0.13,
    },
    sfxWave: 'sine',
    tickFreq: 587.33,
    transpose: 0.84,
  },

  christmas: {
    id: 'christmas',
    label: 'Christmas',
    description: 'Jingle bells & chimes',
    lobby: {
      // "Jingle Bells" chorus in G major + sleigh bells
      stepMs: 230,
      melody: [
        493.88, 493.88, 493.88, null,
        493.88, 493.88, 493.88, null,
        493.88, 587.33, 392.0, 440.0,
        493.88, null, null, null,
      ],
      melodyWave: 'sine',
      melodyDur: 0.34,
      melodyGain: 0.16,
      chords: [
        [196.0, 246.94, 293.66], null, null, null,
        [196.0, 246.94, 293.66], null, null, null,
        [261.63, 329.63, 392.0], null, [220.0, 293.66, 369.99], null,
        [196.0, 246.94, 293.66], null, null, null,
      ],
      chordWave: 'triangle',
      chordDur: 0.65,
      chordGain: 0.075,
      chordFilterHz: 1800,
      bass: [
        98.0, null, 146.83, null,
        98.0, null, 146.83, null,
        130.81, null, 146.83, null,
        98.0, null, null, null,
      ],
      bassWave: 'sine',
      bassDur: 0.3,
      bassGain: 0.18,
      drums: [
        ['sleigh'], null, ['sleigh'], null,
        ['sleigh'], null, ['sleigh'], null,
        ['sleigh'], null, ['sleigh'], null,
        ['sleigh'], ['sleigh'], ['sleigh'], null,
      ],
      drumGain: 0.13,
    },
    game: {
      // Upbeat festive holiday groove + sleigh bells
      stepMs: 190,
      melody: [
        523.25, 523.25, 523.25, null,
        523.25, 587.33, 659.25, null,
        587.33, 523.25, 440.0, 392.0,
        523.25, null, 659.25, null,
      ],
      melodyWave: 'sine',
      melodyDur: 0.24,
      melodyGain: 0.16,
      bass: [
        130.81, null, 196.0, null,
        130.81, null, 196.0, null,
        174.61, null, 196.0, null,
        130.81, null, 196.0, null,
      ],
      bassWave: 'triangle',
      bassDur: 0.22,
      bassGain: 0.18,
      drums: [
        ['kick', 'sleigh'], ['sleigh'], ['snare', 'sleigh'], ['sleigh'],
        ['kick', 'sleigh'], ['sleigh'], ['snare', 'sleigh'], ['kick'],
        ['kick', 'sleigh'], ['sleigh'], ['snare', 'sleigh'], ['sleigh'],
        ['kick', 'sleigh'], ['sleigh'], ['snare', 'sleigh'], ['sleigh'],
      ],
      drumGain: 0.15,
    },
    sfxWave: 'sine',
    tickFreq: 1318.51,
    transpose: 1.5,
  },
};

export const SOUND_THEMES: SoundThemeMeta[] = Object.values(THEME_CONFIGS).map(
  ({ id, label, description }) => ({ id, label, description })
);

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private sfxEnabled = true;
  private musicEnabled = true;
  private volume = 0.6;
  private themeId: SoundThemeId = 'party-arcade';
  private currentMood: MusicMood = 'none';
  private musicTimer: number | null = null;
  private stepIndex = 0;
  private drumrollTimer: number | null = null;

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
      this.musicGain.gain.value = this.musicEnabled ? 0.3 : 0;

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuffer) {
      const length = Math.floor(ctx.sampleRate * 0.25);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.noiseBuffer;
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
    themeId: SoundThemeId;
  }): void {
    const themeChanged = this.themeId !== opts.themeId;
    this.sfxEnabled = opts.sfxEnabled;
    this.musicEnabled = opts.musicEnabled;
    this.volume = Math.max(0, Math.min(1, opts.volume));
    this.themeId = THEME_CONFIGS[opts.themeId] ? opts.themeId : 'party-arcade';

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
        this.musicEnabled ? 0.3 : 0,
        this.ctx.currentTime,
        0.05
      );
    }

    if (!this.musicEnabled) {
      this.stopMusicLoop();
    } else if (this.currentMood !== 'none' && (this.musicTimer === null || themeChanged)) {
      this.stopMusicLoop();
      this.stepIndex = 0;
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
      filterHz?: number;
      attackSec?: number;
    } = {}
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const {
      type = 'triangle',
      delaySec = 0,
      gain = 0.25,
      target = 'sfx',
      filterHz,
      attackSec = 0.015,
    } = options;
    const dest = target === 'music' ? this.musicGain : this.sfxGain;
    if (!dest) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(gain, now + attackSec);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    if (filterHz) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterHz, now);
      osc.connect(filter);
      filter.connect(env);
    } else {
      osc.connect(env);
    }

    env.connect(dest);
    osc.start(now);
    osc.stop(now + durationSec + 0.03);
  }

  private playDrum(kind: DrumKind, gainScale: number): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running' || !this.musicGain) return;
    const now = ctx.currentTime;

    if (kind === 'kick') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      env.gain.setValueAtTime(0.45 * gainScale, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(env);
      env.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.16);
      return;
    }

    if (kind === 'snare') {
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800, now);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.28 * gainScale, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      src.connect(filter);
      filter.connect(env);
      env.connect(this.musicGain);
      src.start(now);
      src.stop(now + 0.13);
      return;
    }

    if (kind === 'hat') {
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(6500, now);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.14 * gainScale, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      src.connect(filter);
      filter.connect(env);
      env.connect(this.musicGain);
      src.start(now);
      src.stop(now + 0.05);
      return;
    }

    if (kind === 'sleigh') {
      // Shimmering metallic sleigh-bell jingle
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(5500, now);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.14 * gainScale, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
      src.connect(filter);
      filter.connect(env);
      env.connect(this.musicGain);
      src.start(now);
      src.stop(now + 0.11);

      this.playTone(3136, 0.08, {
        type: 'sine',
        gain: 0.05 * gainScale,
        target: 'music',
      });
      this.playTone(4186, 0.08, {
        type: 'sine',
        delaySec: 0.02,
        gain: 0.04 * gainScale,
        target: 'music',
      });
    }
  }

  playSfx(name: SfxName): void {
    if (!this.sfxEnabled) return;
    this.unlock();

    const cfg = THEME_CONFIGS[this.themeId];
    const wave = cfg.sfxWave;
    const m = cfg.transpose;
    const filterHz = cfg.sfxFilterHz;
    const sfxGainScale = wave === 'square' || wave === 'sawtooth' ? 0.55 : 1;

    switch (name) {
      case 'join':
        this.playTone(523.25 * m, 0.14, {
          type: wave,
          gain: 0.25 * sfxGainScale,
          filterHz,
        });
        this.playTone(659.25 * m, 0.2, {
          type: wave,
          delaySec: 0.08,
          gain: 0.28 * sfxGainScale,
          filterHz,
        });
        break;
      case 'leave':
        this.playTone(392.0 * m, 0.12, {
          type: wave,
          gain: 0.2 * sfxGainScale,
          filterHz,
        });
        this.playTone(329.63 * m, 0.18, {
          type: wave,
          delaySec: 0.07,
          gain: 0.18 * sfxGainScale,
          filterHz,
        });
        break;
      case 'start':
        this.playTone(523.25 * m, 0.14, {
          type: wave,
          gain: 0.28 * sfxGainScale,
          filterHz,
        });
        this.playTone(659.25 * m, 0.14, {
          type: wave,
          delaySec: 0.09,
          gain: 0.28 * sfxGainScale,
          filterHz,
        });
        this.playTone(783.99 * m, 0.25, {
          type: wave,
          delaySec: 0.18,
          gain: 0.32 * sfxGainScale,
          filterHz,
        });
        break;
      case 'tick':
        this.playTone(cfg.tickFreq, 0.05, {
          type: wave,
          gain: 0.14 * sfxGainScale,
          filterHz,
        });
        break;
      case 'reveal':
        this.playTone(392.0 * m, 0.12, {
          type: wave,
          gain: 0.24 * sfxGainScale,
          filterHz,
        });
        this.playTone(493.88 * m, 0.12, {
          type: wave,
          delaySec: 0.09,
          gain: 0.26 * sfxGainScale,
          filterHz,
        });
        this.playTone(587.33 * m, 0.28, {
          type: wave,
          delaySec: 0.18,
          gain: 0.3 * sfxGainScale,
          filterHz,
        });
        break;
      case 'winner':
        this.stopDrumroll();
        // Celebratory cymbal crash + triumphant fanfare + sparkling high chimes
        this.playSfxCymbal(0.36);
        this.playTone(523.25 * m, 0.14, {
          type: 'triangle',
          gain: 0.3,
          filterHz,
        });
        this.playTone(659.25 * m, 0.14, {
          type: 'triangle',
          delaySec: 0.1,
          gain: 0.3,
          filterHz,
        });
        this.playTone(783.99 * m, 0.14, {
          type: 'triangle',
          delaySec: 0.2,
          gain: 0.32,
          filterHz,
        });
        // Big final chord + octave punch
        this.playTone(1046.5 * m, 0.85, {
          type: 'triangle',
          delaySec: 0.3,
          gain: 0.38,
          filterHz,
        });
        this.playTone(523.25 * m, 0.85, {
          type: 'sawtooth',
          delaySec: 0.3,
          gain: 0.12,
          filterHz: 2200,
        });
        this.playTone(783.99 * m, 0.85, {
          type: 'triangle',
          delaySec: 0.3,
          gain: 0.24,
          filterHz,
        });
        // Sparkly victory chimes during confetti
        this.playTone(1318.51 * m, 0.22, {
          type: 'sine',
          delaySec: 0.45,
          gain: 0.18,
        });
        this.playTone(1567.98 * m, 0.26, {
          type: 'sine',
          delaySec: 0.58,
          gain: 0.18,
        });
        this.playTone(2093.0 * m, 0.45, {
          type: 'sine',
          delaySec: 0.72,
          gain: 0.2,
        });
        break;
      case 'drumroll':
        this.startDrumroll();
        break;
      case 'knock':
        this.playKnock(0);
        this.playKnock(0.22);
        this.playKnock(0.44);
        break;
      case 'doorOpen':
        this.playTone(210, 0.22, { type: 'triangle', gain: 0.14, filterHz: 900 });
        this.playTone(320, 0.24, {
          type: 'sine',
          delaySec: 0.08,
          gain: 0.12,
          filterHz: 1200,
        });
        break;
    }
  }

  private playKnock(delaySec: number): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running' || !this.sfxGain) return;
    const now = ctx.currentTime + delaySec;

    // Woody knock body
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.065);
    env.gain.setValueAtTime(0.42, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.095);

    // Crisp wood tap transient
    const tap = ctx.createOscillator();
    const tapEnv = ctx.createGain();
    tap.type = 'sine';
    tap.frequency.setValueAtTime(520, now);
    tap.frequency.exponentialRampToValueAtTime(190, now + 0.025);
    tapEnv.gain.setValueAtTime(0.22, now);
    tapEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    tap.connect(tapEnv);
    tapEnv.connect(this.sfxGain);
    tap.start(now);
    tap.stop(now + 0.04);
  }

  stopDrumroll(): void {
    if (this.drumrollTimer !== null) {
      window.clearTimeout(this.drumrollTimer);
      this.drumrollTimer = null;
    }
  }

  private playSfxSnare(gain: number): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running' || !this.sfxGain) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, now);
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.09);
  }

  private playSfxCymbal(gain: number): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running' || !this.sfxGain) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(5200, now);
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.78);
  }

  private startDrumroll(): void {
    this.stopDrumroll();
    if (typeof window === 'undefined') return;
    const totalMs = 4700;
    const startAt = Date.now();

    const step = () => {
      if (!this.sfxEnabled) {
        this.drumrollTimer = null;
        return;
      }
      const elapsed = Date.now() - startAt;
      if (elapsed >= totalMs) {
        this.drumrollTimer = null;
        return;
      }
      const progress = elapsed / totalMs; // 0 -> 1
      const gain = 0.06 + progress * 0.28;
      this.playSfxSnare(gain);
      const nextDelay = Math.max(45, Math.round(145 - progress * 95));
      this.drumrollTimer = window.setTimeout(step, nextDelay);
    };

    step();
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
    if (this.currentMood === 'none') return;

    const cfg = THEME_CONFIGS[this.themeId];
    const track = this.currentMood === 'lobby' ? cfg.lobby : cfg.game;

    const tick = () => {
      if (!this.musicEnabled || this.currentMood === 'none') return;
      const idx = this.stepIndex % 16;
      this.stepIndex += 1;

      const mel = track.melody?.[idx];
      if (mel) {
        this.playTone(mel, track.melodyDur ?? 0.22, {
          type: track.melodyWave ?? 'triangle',
          gain: track.melodyGain ?? 0.14,
          filterHz: track.melodyFilterHz,
          target: 'music',
        });
      }

      const bass = track.bass?.[idx];
      if (bass) {
        this.playTone(bass, track.bassDur ?? 0.25, {
          type: track.bassWave ?? 'sine',
          gain: track.bassGain ?? 0.18,
          filterHz: track.bassFilterHz,
          target: 'music',
        });
      }

      const chord = track.chords?.[idx];
      if (chord) {
        for (const freq of chord) {
          this.playTone(freq, track.chordDur ?? 0.6, {
            type: track.chordWave ?? 'sine',
            gain: track.chordGain ?? 0.07,
            filterHz: track.chordFilterHz,
            attackSec: 0.03,
            target: 'music',
          });
        }
      }

      const drums = track.drums?.[idx];
      if (drums) {
        for (const d of drums) {
          this.playDrum(d, track.drumGain ?? 0.15);
        }
      }
    };

    tick();
    this.musicTimer = window.setInterval(tick, track.stepMs);
  }
}

export const soundEngine = new SoundEngine();
