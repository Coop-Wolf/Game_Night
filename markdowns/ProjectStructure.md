game-night/
├── package.json                 # Workspace root
├── packages/
│   └── shared/                  # Shared TS types & validation schemas
│       └── src/
│           ├── events.ts        # Socket.IO client<->server event contracts
│           ├── room.ts          # Room, Player, Lobby types
│           └── games/           # Per-game public state & action types
│               ├── quiplash.ts
│               └── fibbage.ts
├── apps/
│   ├── server/
│   │   ├── prisma/              # SQLite schema & prompt seed scripts
│   │   └── src/
│   │       ├── index.ts         # Express + Socket.IO bootstrap
│   │       ├── engine/          # Shared multiplayer engine
│   │       │   ├── roomManager.ts
│   │       │   ├── timerManager.ts
│   │       │   └── socketRouter.ts
│   │       └── games/           # Pluggable game modules
│   │           ├── registry.ts
│   │           ├── types.ts     # GameModule interface
│   │           ├── quiplash/
│   │           └── fibbage/
│   └── client/
│       └── src/
│           ├── hooks/           # useSocket, useCountdown, usePlayerSession
│           ├── pages/
│           │   ├── Home.tsx     # Host a game vs. Join with code
│           │   ├── HostView.tsx # TV shell (QR code, lobby, active game)
│           │   └── PlayerView.tsx # Phone shell (nickname, controller UI)
│           └── games/           # Matching UI per game
│               ├── registry.ts
│               ├── quiplash/    # HostScreen.tsx + PlayerScreen.tsx
│               └── fibbage/     # HostScreen.tsx + PlayerScreen.tsx