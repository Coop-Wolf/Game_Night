export type RoomStatus = 'LOBBY' | 'IN_GAME' | 'POST_GAME';

export interface GameMetadata {
  id: string;
  name: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  roundOptions?: number[];
  categories?: string[];
}

export interface PlayerPublic {
  id: string;
  nickname: string;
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
}

export interface PlayerRoomState {
  code: string;
  status: RoomStatus;
  playerId: string;
  nickname: string;
  players: PlayerPublic[];
  selectedGameId: string | null;
  gameState: unknown | null;
}

export type AckResult<T = object> =
  | ({ ok: true } & T)
  | { ok: false; error: string };
