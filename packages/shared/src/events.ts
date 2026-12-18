import type { PlayerColor } from './avatars.js';
import type { AckResult, HostRoomState, PlayerRoomState } from './room.js';

export interface ServerToClientEvents {
  pong: (payload: { serverTime: number; clientSocketId: string }) => void;
  'host:state': (state: HostRoomState) => void;
  'player:state': (state: PlayerRoomState) => void;
  'player:kicked': (payload: { reason: string }) => void;
}

export interface ClientToServerEvents {
  ping: (callback?: (ack: { ok: boolean; serverTime: number }) => void) => void;

  'host:createRoom': (
    callback: (ack: AckResult<{ code: string; hostToken: string; state: HostRoomState }>) => void
  ) => void;
  'host:reconnect': (
    payload: { code: string; hostToken: string },
    callback: (ack: AckResult<{ state: HostRoomState }>) => void
  ) => void;
  'host:kickPlayer': (
    payload: { code: string; hostToken: string; playerId: string },
    callback?: (ack: AckResult) => void
  ) => void;
  'host:startGame': (
    payload: {
      code: string;
      hostToken: string;
      gameId: string;
      totalRounds?: number;
      categoryMode?: 'fixed' | 'leader';
      category?: string;
      pack?: string;
    },
    callback?: (ack: AckResult) => void
  ) => void;
  'host:nextPhase': (
    payload: { code: string; hostToken: string },
    callback?: (ack: AckResult) => void
  ) => void;
  'host:togglePause': (
    payload: { code: string; hostToken: string },
    callback?: (ack: AckResult) => void
  ) => void;
  'host:returnToLobby': (
    payload: { code: string; hostToken: string },
    callback?: (ack: AckResult) => void
  ) => void;

  'player:joinRoom': (
    payload: { code: string; nickname: string; avatar?: string; color?: PlayerColor },
    callback: (ack: AckResult<{ playerId: string; playerToken: string; state: PlayerRoomState }>) => void
  ) => void;
  'player:reconnect': (
    payload: { code: string; playerToken: string },
    callback: (ack: AckResult<{ state: PlayerRoomState }>) => void
  ) => void;
  'player:leaveRoom': (
    payload: { code: string; playerToken: string },
    callback?: (ack: AckResult) => void
  ) => void;
  'player:gameAction': (
    payload: { code: string; playerToken: string; action: unknown },
    callback?: (ack: AckResult) => void
  ) => void;
}
