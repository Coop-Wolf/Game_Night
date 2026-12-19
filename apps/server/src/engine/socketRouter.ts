import type { Server, Socket } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@game-night/shared';
import type { InternalRoom, RoomManager } from './roomManager.js';

type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type GameServer = Server<ClientToServerEvents, ServerToClientEvents>;

function broadcastRoomState(io: GameServer, roomManager: RoomManager, room: InternalRoom): void {
  if (room.hostSocketId) {
    io.to(room.hostSocketId).emit('host:state', roomManager.getHostState(room));
  }
  for (const player of room.players.values()) {
    if (player.socketId && player.connected) {
      io.to(player.socketId).emit('player:state', roomManager.getPlayerState(room, player));
    }
  }
}

export function registerSocketRoutes(io: GameServer, roomManager: RoomManager): void {
  const onPhaseTimeout = (room: InternalRoom) => {
    broadcastRoomState(io, roomManager, room);
  };

  io.on('connection', (socket: GameSocket) => {
    console.log(`[socket] connected: ${socket.id}`);

    socket.on('ping', (callback) => {
      const serverTime = Date.now();
      socket.emit('pong', { serverTime, clientSocketId: socket.id });
      callback?.({ ok: true, serverTime });
    });

    socket.on('host:createRoom', (callback) => {
      const result = roomManager.createRoom(socket.id);
      if (!result.ok) {
        callback({ ok: false, error: result.error });
        return;
      }

      const state = roomManager.getHostState(result.room);
      callback({
        ok: true,
        code: result.room.code,
        hostToken: result.room.hostToken,
        state,
      });
    });

    socket.on('host:reconnect', ({ code, hostToken }, callback) => {
      const result = roomManager.reconnectHost(code, hostToken, socket.id);
      if (!result.ok) {
        callback({ ok: false, error: result.error });
        return;
      }
      callback({ ok: true, state: roomManager.getHostState(result.room) });
    });

    socket.on('host:kickPlayer', ({ code, hostToken, playerId }, callback) => {
      const result = roomManager.kickPlayer(code, hostToken, playerId);
      if (!result.ok) {
        callback?.({ ok: false, error: result.error });
        return;
      }
      roomManager.bindHostSocket(result.room, socket.id);
      if (result.kickedSocketId) {
        io.to(result.kickedSocketId).emit('player:kicked', {
          reason: 'You were removed from the room by the host.',
        });
      }
      broadcastRoomState(io, roomManager, result.room);
      callback?.({ ok: true });
    });

    socket.on(
      'host:startGame',
      ({ code, hostToken, gameId, totalRounds, categoryMode, category, pack }, callback) => {
        const result = roomManager.startGame(
          code,
          hostToken,
          gameId,
          { totalRounds, categoryMode, category, pack },
          onPhaseTimeout
        );
      if (!result.ok) {
        callback?.({ ok: false, error: result.error });
        return;
      }
      roomManager.bindHostSocket(result.room, socket.id);
      broadcastRoomState(io, roomManager, result.room);
      callback?.({ ok: true });
    });

    socket.on('host:nextPhase', ({ code, hostToken }, callback) => {
      const result = roomManager.advancePhaseByHost(code, hostToken, onPhaseTimeout);
      if (!result.ok) {
        callback?.({ ok: false, error: result.error });
        return;
      }
      roomManager.bindHostSocket(result.room, socket.id);
      broadcastRoomState(io, roomManager, result.room);
      callback?.({ ok: true });
    });

    socket.on('host:togglePause', ({ code, hostToken }, callback) => {
      const result = roomManager.togglePause(code, hostToken);
      if (!result.ok) {
        callback?.({ ok: false, error: result.error });
        return;
      }
      roomManager.bindHostSocket(result.room, socket.id);
      broadcastRoomState(io, roomManager, result.room);
      callback?.({ ok: true });
    });

    socket.on('host:returnToLobby', ({ code, hostToken }, callback) => {
      const result = roomManager.returnToLobby(code, hostToken);
      if (!result.ok) {
        callback?.({ ok: false, error: result.error });
        return;
      }
      roomManager.bindHostSocket(result.room, socket.id);
      broadcastRoomState(io, roomManager, result.room);
      callback?.({ ok: true });
    });

    socket.on('player:joinRoom', ({ code, nickname, avatar, color }, callback) => {
      const result = roomManager.joinRoom(code, nickname, socket.id, { avatar, color });
      if (!result.ok) {
        callback({ ok: false, error: result.error });
        return;
      }

      const playerState = roomManager.getPlayerState(result.room, result.player);
      callback({
        ok: true,
        playerId: result.player.id,
        playerToken: result.player.token,
        state: playerState,
      });
      broadcastRoomState(io, roomManager, result.room);
    });

    socket.on('player:reconnect', ({ code, playerToken }, callback) => {
      const result = roomManager.reconnectPlayer(code, playerToken, socket.id);
      if (!result.ok) {
        callback({ ok: false, error: result.error });
        return;
      }
      callback({ ok: true, state: roomManager.getPlayerState(result.room, result.player) });
      broadcastRoomState(io, roomManager, result.room);
    });

    socket.on('player:leaveRoom', ({ code, playerToken }, callback) => {
      const result = roomManager.leaveRoom(code, playerToken);
      if (!result.ok) {
        callback?.({ ok: false, error: result.error });
        return;
      }
      broadcastRoomState(io, roomManager, result.room);
      callback?.({ ok: true });
    });

    socket.on('player:gameAction', ({ code, playerToken, action }, callback) => {
      const result = roomManager.handleGameAction(code, playerToken, action, onPhaseTimeout);
      if (!result.ok) {
        callback?.({ ok: false, error: result.error });
        return;
      }
      broadcastRoomState(io, roomManager, result.room);
      callback?.({ ok: true });
    });

    socket.on('disconnect', (reason) => {
      console.log(`[socket] disconnected: ${socket.id} (${reason})`);
      const room = roomManager.handleDisconnect(socket.id);
      if (room) {
        broadcastRoomState(io, roomManager, room);
      }
    });
  });
}
