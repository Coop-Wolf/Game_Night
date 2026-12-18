import type { PlayerColor } from './avatars.js';

export type RoomStatus = 'LOBBY' | 'IN_GAME' | 'POST_GAME';

export interface GamePackOption {
  id: string;
  label: string;
}

export interface GameMetadata {
  id: string;
  name: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  roundOptions?: number[];
  categories?: string[];
  packs?: GamePackOption[];
}

export interface PlayerPublic {
  id: string;
  nickname: string;
  avatar: string;
  color: PlayerColor;
  connected: boolean;
  score: number;
}

export interface HostRoomState {
  code: string;
  status: RoomStatus;
  players: PlayerPublic[];
  selectedGameId: string | null;
  availableGames: GameMetadata[];
  gameState: unknown | null;
  joinUrl: string;
  paused?: boolean;
}

export interface PlayerRoomState {
  code: string;
  status: RoomStatus;
  playerId: string;
  nickname: string;
  players: PlayerPublic[];
  selectedGameId: string | null;
  gameState: unknown | null;
  paused?: boolean;
}

export type AckResult<T = object> =
  | ({ ok: true } & T)
  | { ok: false; error: string };
