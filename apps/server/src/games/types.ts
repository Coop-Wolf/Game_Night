import type { GameMetadata } from '@game-night/shared';

export interface GamePlayer {
  id: string;
  nickname: string;
}

export interface GameStartOptions {
  totalRounds?: number;
  categoryMode?: 'fixed' | 'leader';
  category?: string;
  pack?: string;
}

export interface GameModule<
  TState = unknown,
  THostView = unknown,
  TPlayerView = unknown,
  TAction = unknown,
> {
  meta: GameMetadata;
  init(
    players: GamePlayer[],
    options?: GameStartOptions
  ): { state: TState; phaseDurationMs: number | null };
  handleAction(
    state: TState,
    playerId: string,
    action: TAction
  ): { state: TState; advanceNow: boolean; error?: string };
  advancePhase(state: TState): {
    state: TState;
    phaseDurationMs: number | null;
    gameOver: boolean;
  };
  getHostView(state: TState, phaseEndsAt: number | null): THostView;
  getPlayerView(state: TState, playerId: string, phaseEndsAt: number | null): TPlayerView;
  getScores(state: TState): Record<string, number>;
}
