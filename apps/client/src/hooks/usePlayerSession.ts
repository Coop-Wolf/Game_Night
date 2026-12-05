const STORAGE_KEY = 'game_night_player_session';

export interface PlayerSession {
  code: string;
  playerToken: string;
}

export function loadPlayerSession(): PlayerSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PlayerSession>;
    if (typeof parsed.code === 'string' && typeof parsed.playerToken === 'string') {
      return { code: parsed.code, playerToken: parsed.playerToken };
    }
    return null;
  } catch {
    return null;
  }
}

export function savePlayerSession(session: PlayerSession): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearPlayerSession(): void {
  localStorage.removeItem(STORAGE_KEY);
}
