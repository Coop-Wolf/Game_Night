import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@game-night/shared';
import { loadContentFromDb } from './db/content.js';
import { RoomManager } from './engine/roomManager.js';
import { registerSocketRoutes } from './engine/socketRouter.js';
import { TimerManager } from './engine/timerManager.js';

const PORT = Number(process.env.PORT ?? 3001);
const HOST = process.env.HOST ?? '0.0.0.0';
const CLIENT_PORT = Number(process.env.CLIENT_PORT ?? 5173);

function getLanIPv4Addresses(): string[] {
  const interfaces = os.networkInterfaces();
  const addresses: string[] = [];

  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const entry of entries) {
      if (entry.family === 'IPv4' && !entry.internal) {
        addresses.push(entry.address);
      }
    }
  }

  return addresses;
}

function getPublicBaseUrl(): string {
  if (process.env.PUBLIC_HOST_URL) {
    return process.env.PUBLIC_HOST_URL.replace(/\/$/, '');
  }
  const lanIp = getLanIPv4Addresses()[0] ?? 'localhost';
  const uiPort = process.env.NODE_ENV === 'production' ? PORT : CLIENT_PORT;
  return `http://${lanIp}:${uiPort}`;
}

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    timestamp: Date.now(),
    lanAddresses: getLanIPv4Addresses(),
    publicBaseUrl: getPublicBaseUrl(),
  });
});

if (process.env.NODE_ENV === 'production') {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const clientDist = path.resolve(__dirname, '../../client/dist');
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const httpServer = http.createServer(app);

const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin: true,
    credentials: true,
  },
});

const timerManager = new TimerManager();
const roomManager = new RoomManager(getPublicBaseUrl, timerManager);
registerSocketRoutes(io, roomManager);

async function startServer() {
  await loadContentFromDb();

  httpServer.listen(PORT, HOST, () => {
    const lanIps = getLanIPv4Addresses();
    console.log(`Game Night server listening on http://${HOST}:${PORT}`);
    if (lanIps.length > 0) {
      console.log('LAN access URLs:');
      for (const ip of lanIps) {
        const uiPort = process.env.NODE_ENV === 'production' ? PORT : CLIENT_PORT;
        console.log(`  - Client UI: http://${ip}:${uiPort}`);
        console.log(`  - API Health: http://${ip}:${PORT}/api/health`);
      }
    }
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
