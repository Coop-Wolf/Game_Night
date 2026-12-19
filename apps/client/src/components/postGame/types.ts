import type { PlayerPublic } from '@game-night/shared';

export interface PostGameProps {
  gameName: string;
  players: PlayerPublic[];
  onReturnToLobby: () => void;
}
