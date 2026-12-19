import crypto from 'node:crypto';
import {
  PLAYER_AVATARS,
  PLAYER_COLORS,
  type HostRoomState,
  type PlayerColor,
  type PlayerPublic,
  type PlayerRoomState,
  type RoomStatus,
} from '@game-night/shared';
import { getGameModule, listGameMetadata } from '../games/registry.js';
import type { GameStartOptions } from '../games/types.js';
import type { TimerManager } from './timerManager.js';

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // Excludes I and O to avoid confusion
const ROOM_CODE_LENGTH = 4;
const MAX_ROOMS = 10;
const MAX_PLAYERS_PER_ROOM = 12;
const MAX_NICKNAME_LENGTH = 16;
const ROOM_IDLE_TTL_MS = 60 * 60 * 1000; // 1 hour

export interface InternalPlayer {
  id: string;
  token: string;
  nickname: string;
  avatar: string;
  color: PlayerColor;
  socketId: string | null;
  connected: boolean;
  score: number;
}

export interface InternalRoom {
  code: string;
  hostToken: string;
  hostSocketId: string | null;
  status: RoomStatus;
  selectedGameId: string | null;
  gameState: unknown | null;
  paused: boolean;
  players: Map<string, InternalPlayer>;
  createdAt: number;
  lastActivityAt: number;
}

export class RoomManager {
  private rooms = new Map<string, InternalRoom>();
  private socketIndex = new Map<
    string,
    { code: string; role: 'host' } | { code: string; role: 'player'; playerId: string }
  >();
  private cleanupInterval: NodeJS.Timeout;

  constructor(
    private readonly getPublicBaseUrl: () => string,
    private readonly timerManager: TimerManager
  ) {
    this.cleanupInterval = setInterval(() => this.cleanupIdleRooms(), 5 * 60 * 1000);
    this.cleanupInterval.unref();
  }

  private generateRoomCode(): string {
    for (let attempt = 0; attempt < 50; attempt++) {
      let code = '';
      for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
        code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
      }
      if (!this.rooms.has(code)) {
        return code;
      }
    }
    throw new Error('Failed to generate a unique room code.');
  }

  private getPublicPlayers(room: InternalRoom): PlayerPublic[] {
    return Array.from(room.players.values()).map((p) => ({
      id: p.id,
      nickname: p.nickname,
      avatar: p.avatar,
      color: p.color,
      connected: p.connected,
      score: p.score,
    }));
  }

  private syncScores(room: InternalRoom): void {
    if (!room.selectedGameId || !room.gameState) return;
    const game = getGameModule(room.selectedGameId);
    if (!game) return;
    const scores = game.getScores(room.gameState);
    for (const player of room.players.values()) {
      if (scores[player.id] !== undefined) {
        player.score = scores[player.id];
      }
    }
  }

  getHostState(room: InternalRoom): HostRoomState {
    let gameState: unknown | null = null;
    if (room.selectedGameId && room.gameState) {
      const game = getGameModule(room.selectedGameId);
      if (game) {
        gameState = game.getHostView(room.gameState, this.timerManager.getDeadline(room.code));
      }
    }

    return {
      code: room.code,
      status: room.status,
      players: this.getPublicPlayers(room),
      selectedGameId: room.selectedGameId,
      availableGames: listGameMetadata(),
      gameState,
      joinUrl: `${this.getPublicBaseUrl()}/join/${room.code}`,
      paused: room.paused,
    };
  }

  getPlayerState(room: InternalRoom, player: InternalPlayer): PlayerRoomState {
    let gameState: unknown | null = null;
    if (room.selectedGameId && room.gameState) {
      const game = getGameModule(room.selectedGameId);
      if (game) {
        gameState = game.getPlayerView(
          room.gameState,
          player.id,
          this.timerManager.getDeadline(room.code)
        );
      }
    }

    return {
      code: room.code,
      status: room.status,
      playerId: player.id,
      nickname: player.nickname,
      players: this.getPublicPlayers(room),
      selectedGameId: room.selectedGameId,
      gameState,
      paused: room.paused,
    };
  }

  getRoom(code: string): InternalRoom | undefined {
    return this.rooms.get(code.trim().toUpperCase());
  }

  createRoom(hostSocketId: string):
    | { ok: true; room: InternalRoom }
    | { ok: false; error: string } {
    if (this.rooms.size >= MAX_ROOMS) {
      return { ok: false, error: 'Maximum number of active rooms reached.' };
    }

    const code = this.generateRoomCode();
    const room: InternalRoom = {
      code,
      hostToken: crypto.randomUUID(),
      hostSocketId,
      status: 'LOBBY',
      selectedGameId: null,
      gameState: null,
      paused: false,
      players: new Map(),
      createdAt: Date.now(),
      lastActivityAt: Date.now(),
    };

    this.rooms.set(code, room);
    this.socketIndex.set(hostSocketId, { code, role: 'host' });
    return { ok: true, room };
  }

  reconnectHost(
    codeInput: string,
    hostToken: string,
    socketId: string
  ): { ok: true; room: InternalRoom } | { ok: false; error: string } {
    const room = this.getRoom(codeInput);
    if (!room) {
      return { ok: false, error: 'Room not found.' };
    }
    if (room.hostToken !== hostToken) {
      return { ok: false, error: 'Invalid host credentials.' };
    }

    if (room.hostSocketId && room.hostSocketId !== socketId) {
      this.socketIndex.delete(room.hostSocketId);
    }
    room.hostSocketId = socketId;
    room.lastActivityAt = Date.now();
    this.socketIndex.set(socketId, { code: room.code, role: 'host' });

    return { ok: true, room };
  }

  bindHostSocket(room: InternalRoom, socketId: string): void {
    if (room.hostSocketId === socketId) return;
    if (room.hostSocketId) {
      this.socketIndex.delete(room.hostSocketId);
    }
    room.hostSocketId = socketId;
    this.socketIndex.set(socketId, { code: room.code, role: 'host' });
  }

  joinRoom(
    codeInput: string,
    nicknameInput: string,
    socketId: string,
    style?: { avatar?: string; color?: PlayerColor }
  ): { ok: true; room: InternalRoom; player: InternalPlayer } | { ok: false; error: string } {
    const room = this.getRoom(codeInput);
    if (!room) {
      return { ok: false, error: 'Room not found. Check the 4-letter code.' };
    }
    if (room.status !== 'LOBBY') {
      return { ok: false, error: 'Game already in progress.' };
    }
    if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
      return { ok: false, error: 'Room is full.' };
    }

    const nickname = nicknameInput.trim().replace(/\s+/g, ' ');
    if (nickname.length < 1 || nickname.length > MAX_NICKNAME_LENGTH) {
      return {
        ok: false,
        error: `Nickname must be 1-${MAX_NICKNAME_LENGTH} characters.`,
      };
    }

    const duplicate = Array.from(room.players.values()).some(
      (p) => p.nickname.toLowerCase() === nickname.toLowerCase()
    );
    if (duplicate) {
      return { ok: false, error: 'That nickname is already taken in this room.' };
    }

    const validAvatar =
      style?.avatar && (PLAYER_AVATARS as readonly string[]).includes(style.avatar)
        ? style.avatar
        : PLAYER_AVATARS[Math.floor(Math.random() * PLAYER_AVATARS.length)];

    const validColor: PlayerColor =
      style?.color && (PLAYER_COLORS as readonly string[]).includes(style.color)
        ? style.color
        : PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)];

    const player: InternalPlayer = {
      id: crypto.randomUUID(),
      token: crypto.randomUUID(),
      nickname,
      avatar: validAvatar,
      color: validColor,
      socketId,
      connected: true,
      score: 0,
    };

    room.players.set(player.id, player);
    room.lastActivityAt = Date.now();
    this.socketIndex.set(socketId, { code: room.code, role: 'player', playerId: player.id });

    return { ok: true, room, player };
  }

  reconnectPlayer(
    codeInput: string,
    playerToken: string,
    socketId: string
  ): { ok: true; room: InternalRoom; player: InternalPlayer } | { ok: false; error: string } {
    const room = this.getRoom(codeInput);
    if (!room) {
      return { ok: false, error: 'Room no longer exists.' };
    }

    const player = Array.from(room.players.values()).find((p) => p.token === playerToken);
    if (!player) {
      return { ok: false, error: 'Player session not found in this room.' };
    }

    if (player.socketId && player.socketId !== socketId) {
      this.socketIndex.delete(player.socketId);
    }
    player.socketId = socketId;
    player.connected = true;
    room.lastActivityAt = Date.now();
    this.socketIndex.set(socketId, { code: room.code, role: 'player', playerId: player.id });

    return { ok: true, room, player };
  }

  leaveRoom(
    codeInput: string,
    playerToken: string
  ): { ok: true; room: InternalRoom; removedPlayerId: string } | { ok: false; error: string } {
    const room = this.getRoom(codeInput);
    if (!room) {
      return { ok: false, error: 'Room not found.' };
    }

    const player = Array.from(room.players.values()).find((p) => p.token === playerToken);
    if (!player) {
      return { ok: false, error: 'Player not found.' };
    }

    if (player.socketId) {
      this.socketIndex.delete(player.socketId);
    }
    room.players.delete(player.id);
    room.lastActivityAt = Date.now();

    return { ok: true, room, removedPlayerId: player.id };
  }

  kickPlayer(
    codeInput: string,
    hostToken: string,
    playerId: string
  ): { ok: true; room: InternalRoom; kickedSocketId: string | null } | { ok: false; error: string } {
    const room = this.getRoom(codeInput);
    if (!room) {
      return { ok: false, error: 'Room not found.' };
    }
    if (room.hostToken !== hostToken) {
      return { ok: false, error: 'Unauthorized.' };
    }

    const player = room.players.get(playerId);
    if (!player) {
      return { ok: false, error: 'Player not found.' };
    }

    const kickedSocketId = player.socketId;
    if (kickedSocketId) {
      this.socketIndex.delete(kickedSocketId);
    }
    room.players.delete(playerId);
    room.lastActivityAt = Date.now();

    return { ok: true, room, kickedSocketId };
  }

  startGame(
    codeInput: string,
    hostToken: string,
    gameId: string,
    options: GameStartOptions,
    onPhaseTimeout: (room: InternalRoom) => void
  ): { ok: true; room: InternalRoom } | { ok: false; error: string } {
    const room = this.getRoom(codeInput);
    if (!room) return { ok: false, error: 'Room not found.' };
    if (room.hostToken !== hostToken) return { ok: false, error: 'Unauthorized.' };
    if (room.status !== 'LOBBY') return { ok: false, error: 'Game already started.' };

    const game = getGameModule(gameId);
    if (!game) return { ok: false, error: 'Game not found.' };

    const players = Array.from(room.players.values()).map((p) => ({
      id: p.id,
      nickname: p.nickname,
    }));

    if (players.length < game.meta.minPlayers) {
      return {
        ok: false,
        error: `Need at least ${game.meta.minPlayers} players to start ${game.meta.name}.`,
      };
    }

    const { state, phaseDurationMs } = game.init(players, options);
    room.selectedGameId = gameId;
    room.gameState = state;
    room.paused = false;
    room.status = 'IN_GAME';
    room.lastActivityAt = Date.now();
    for (const p of room.players.values()) {
      p.score = 0;
    }

    this.timerManager.schedule(room.code, phaseDurationMs, () => {
      this.advancePhase(room.code, onPhaseTimeout);
    });

    return { ok: true, room };
  }

  handleGameAction(
    codeInput: string,
    playerToken: string,
    action: unknown,
    onPhaseTimeout: (room: InternalRoom) => void
  ): { ok: true; room: InternalRoom } | { ok: false; error: string } {
    const room = this.getRoom(codeInput);
    if (!room) return { ok: false, error: 'Room not found.' };
    if (room.status !== 'IN_GAME' || !room.selectedGameId || !room.gameState) {
      return { ok: false, error: 'No active game.' };
    }

    const player = Array.from(room.players.values()).find((p) => p.token === playerToken);
    if (!player) return { ok: false, error: 'Unauthorized player.' };

    const game = getGameModule(room.selectedGameId);
    if (!game) return { ok: false, error: 'Game module missing.' };

    const result = game.handleAction(room.gameState, player.id, action);
    if (result.error) {
      return { ok: false, error: result.error };
    }

    room.gameState = result.state;
    room.lastActivityAt = Date.now();
    this.syncScores(room);

    if (result.advanceNow) {
      this.advancePhase(room.code, onPhaseTimeout);
    }

    return { ok: true, room };
  }

  togglePause(
    codeInput: string,
    hostToken: string
  ): { ok: true; room: InternalRoom } | { ok: false; error: string } {
    const room = this.getRoom(codeInput);
    if (!room) return { ok: false, error: 'Room not found.' };
    if (room.hostToken !== hostToken) return { ok: false, error: 'Unauthorized.' };
    if (room.status !== 'IN_GAME') return { ok: false, error: 'Game is not running.' };

    room.paused = !room.paused;
    room.lastActivityAt = Date.now();
    if (room.paused) {
      this.timerManager.pause(room.code);
    } else {
      this.timerManager.resume(room.code);
    }

    return { ok: true, room };
  }

  advancePhaseByHost(
    codeInput: string,
    hostToken: string,
    onPhaseTimeout: (room: InternalRoom) => void
  ): { ok: true; room: InternalRoom } | { ok: false; error: string } {
    const room = this.getRoom(codeInput);
    if (!room) return { ok: false, error: 'Room not found.' };
    if (room.hostToken !== hostToken) return { ok: false, error: 'Unauthorized.' };
    if (room.status !== 'IN_GAME') return { ok: false, error: 'Game is not running.' };

    const updated = this.advancePhase(room.code, onPhaseTimeout);
    if (!updated) return { ok: false, error: 'Failed to advance phase.' };
    return { ok: true, room: updated };
  }

  private advancePhase(
    code: string,
    onPhaseTimeout: (room: InternalRoom) => void
  ): InternalRoom | null {
    const room = this.rooms.get(code);
    if (!room || !room.selectedGameId || !room.gameState) return null;

    const game = getGameModule(room.selectedGameId);
    if (!game) return null;

    const { state, phaseDurationMs, gameOver } = game.advancePhase(room.gameState);
    room.gameState = state;
    room.paused = false;
    room.status = gameOver ? 'POST_GAME' : 'IN_GAME';
    room.lastActivityAt = Date.now();
    this.syncScores(room);

    this.timerManager.schedule(room.code, phaseDurationMs, () => {
      const nextRoom = this.advancePhase(room.code, onPhaseTimeout);
      if (nextRoom) {
        onPhaseTimeout(nextRoom);
      }
    });

    return room;
  }

  returnToLobby(
    codeInput: string,
    hostToken: string
  ): { ok: true; room: InternalRoom } | { ok: false; error: string } {
    const room = this.getRoom(codeInput);
    if (!room) return { ok: false, error: 'Room not found.' };
    if (room.hostToken !== hostToken) return { ok: false, error: 'Unauthorized.' };

    this.timerManager.clear(room.code);
    room.status = 'LOBBY';
    room.selectedGameId = null;
    room.gameState = null;
    room.paused = false;
    room.lastActivityAt = Date.now();
    for (const p of room.players.values()) {
      p.score = 0;
    }

    return { ok: true, room };
  }

  handleDisconnect(socketId: string): InternalRoom | null {
    const entry = this.socketIndex.get(socketId);
    if (!entry) return null;

    this.socketIndex.delete(socketId);
    const room = this.rooms.get(entry.code);
    if (!room) return null;

    if (entry.role === 'host') {
      if (room.hostSocketId === socketId) {
        room.hostSocketId = null;
      }
      return room;
    }

    const player = room.players.get(entry.playerId);
    if (player && player.socketId === socketId) {
      player.connected = false;
      player.socketId = null;
    }
    return room;
  }

  private cleanupIdleRooms(): void {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      if (now - room.lastActivityAt > ROOM_IDLE_TTL_MS) {
        this.timerManager.clear(code);
        if (room.hostSocketId) this.socketIndex.delete(room.hostSocketId);
        for (const player of room.players.values()) {
          if (player.socketId) this.socketIndex.delete(player.socketId);
        }
        this.rooms.delete(code);
        console.log(`[rooms] cleaned up idle room ${code}`);
      }
    }
  }
}
