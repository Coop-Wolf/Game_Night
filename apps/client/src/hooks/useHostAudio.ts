import { useEffect, useRef, useState } from 'react';
import type { HostRoomState } from '@game-night/shared';
import { soundEngine, SOUND_THEMES, type SoundThemeId } from '../audio/soundEngine';

const AUDIO_PREFS_KEY = 'game_night_host_audio';
const VALID_THEME_IDS = new Set<SoundThemeId>(SOUND_THEMES.map((t) => t.id));

interface AudioPrefs {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  volume: number;
  themeId: SoundThemeId;
}

function loadAudioPrefs(): AudioPrefs {
  try {
    const raw = localStorage.getItem(AUDIO_PREFS_KEY);
    if (!raw) {
      return {
        sfxEnabled: true,
        musicEnabled: true,
        volume: 0.6,
        themeId: 'party-arcade',
      };
    }
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    return {
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
      volume:
        typeof parsed.volume === 'number' && parsed.volume >= 0 && parsed.volume <= 1
          ? parsed.volume
          : 0.6,
      themeId:
        parsed.themeId && VALID_THEME_IDS.has(parsed.themeId)
          ? parsed.themeId
          : 'party-arcade',
    };
  } catch {
    return {
      sfxEnabled: true,
      musicEnabled: true,
      volume: 0.6,
      themeId: 'party-arcade',
    };
  }
}

const REVEAL_PHASES = new Set([
  'MATCHUP_REVEAL',
  'REVEAL_TRUTH',
  'ANSWER_REVEAL',
  'REVEAL',
  'SHOWCASE',
]);

export function useHostAudio(roomState: HostRoomState | null) {
  const [prefs, setPrefs] = useState<AudioPrefs>(() => loadAudioPrefs());

  const prevPlayerCountRef = useRef<number | null>(null);
  const prevStatusRef = useRef<string | null>(null);
  const prevPhaseRef = useRef<string | null>(null);
  const lastTickSecondRef = useRef<number | null>(null);

  useEffect(() => {
    soundEngine.setSettings(prefs);
    localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(prefs));
  }, [prefs]);

  // Unlock Web Audio on first user interaction
  useEffect(() => {
    const unlock = () => soundEngine.unlock();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      soundEngine.setMusicMood('none');
    };
  }, []);

  // React to room/game state transitions
  useEffect(() => {
    if (!roomState) {
      soundEngine.setMusicMood('none');
      return;
    }

    // Player join / leave chime in lobby
    const playerCount = roomState.players.length;
    if (prevPlayerCountRef.current !== null && roomState.status === 'LOBBY') {
      if (playerCount > prevPlayerCountRef.current) {
        soundEngine.playSfx('join');
      } else if (playerCount < prevPlayerCountRef.current) {
        soundEngine.playSfx('leave');
      }
    }
    prevPlayerCountRef.current = playerCount;

    // Game start chime
    if (prevStatusRef.current === 'LOBBY' && roomState.status === 'IN_GAME') {
      soundEngine.playSfx('start');
    }
    prevStatusRef.current = roomState.status;

    // Music mood
    if (roomState.status === 'LOBBY') {
      soundEngine.setMusicMood('lobby');
    } else if (roomState.status === 'IN_GAME') {
      soundEngine.setMusicMood('game');
    } else {
      soundEngine.setMusicMood('none');
    }

    // Phase cues (reveal / winner)
    const gs = roomState.gameState as { phase?: string } | null;
    const phase = gs?.phase ?? null;
    if (phase && phase !== prevPhaseRef.current) {
      if (REVEAL_PHASES.has(phase)) {
        soundEngine.playSfx('reveal');
      } else if (
        (phase === 'FINAL_RESULTS' || phase === 'FINISHED') &&
        (roomState.status !== 'POST_GAME' || roomState.selectedGameId === 'draw-and-pass')
      ) {
        soundEngine.playSfx('winner');
      }
      lastTickSecondRef.current = null;
    }
    prevPhaseRef.current = phase;
  }, [roomState]);

  // Countdown tick on last 5 seconds
  useEffect(() => {
    const gs = roomState?.gameState as { phaseEndsAt?: number | null } | null;
    const endsAt = gs?.phaseEndsAt ?? null;
    if (!endsAt) return;

    const timer = window.setInterval(() => {
      const secs = Math.ceil((endsAt - Date.now()) / 1000);
      if (secs >= 1 && secs <= 5 && secs !== lastTickSecondRef.current) {
        lastTickSecondRef.current = secs;
        soundEngine.playSfx('tick');
      }
    }, 200);

    return () => window.clearInterval(timer);
  }, [roomState?.gameState]);

  return {
    sfxEnabled: prefs.sfxEnabled,
    musicEnabled: prefs.musicEnabled,
    volume: prefs.volume,
    themeId: prefs.themeId,
    themes: SOUND_THEMES,
    toggleSfx: () =>
      setPrefs((p) => {
        soundEngine.unlock();
        return { ...p, sfxEnabled: !p.sfxEnabled };
      }),
    toggleMusic: () =>
      setPrefs((p) => {
        soundEngine.unlock();
        return { ...p, musicEnabled: !p.musicEnabled };
      }),
    setVolume: (volume: number) =>
      setPrefs((p) => {
        soundEngine.unlock();
        return { ...p, volume };
      }),
    setThemeId: (themeId: SoundThemeId) =>
      setPrefs((p) => {
        soundEngine.unlock();
        return { ...p, themeId };
      }),
  };
}
