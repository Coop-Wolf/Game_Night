import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '@game-night/shared';

export type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let sharedSocket: TypedSocket | null = null;

function getSharedSocket(): TypedSocket {
  if (!sharedSocket) {
    sharedSocket = io({
      autoConnect: true,
      reconnection: true,
    });
  }
  return sharedSocket;
}

export function useSocket() {
  const socket = getSharedSocket();
  const [connected, setConnected] = useState(socket.connected);
  const [socketId, setSocketId] = useState<string | null>(socket.id ?? null);

  useEffect(() => {
    const onConnect = () => {
      setConnected(true);
      setSocketId(socket.id ?? null);
    };

    const onDisconnect = () => {
      setConnected(false);
      setSocketId(null);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    if (socket.connected) {
      onConnect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, [socket]);

  return { socket, connected, socketId };
}
