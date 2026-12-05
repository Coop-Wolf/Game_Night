# File Info

Brief overview of the core source files in **Game Night**.

## Shared (`packages/shared/src`)
- `room.ts` — Core room, player, and game metadata types shared between client and server.
- `events.ts` — Typed Socket.IO event contracts for host and player communication.
- `games/quiplash.ts` — State and action types for the Quiplash-style game (`Quip Clash`).
- `games/fibbage.ts` — State and action types for the Fibbage-style game (`Fib & Seek`).

## Server (`apps/server/src`)
- `index.ts` — Express + Socket.IO entry point; binds to `0.0.0.0`, loads DB content, and serves `/api/health`.
- `db/client.ts` — Singleton Prisma client configured with the SQLite adapter.
- `db/content.ts` — Loads active `Quip Clash` prompts and `Fibbage` questions from SQLite into memory.
- `prisma/schema.prisma` — SQLite database schema for game prompts and trivia questions.
- `prisma/seed.ts` — Seeds the SQLite database with starter `Quip Clash` prompts and `Fibbage` questions.
- `engine/roomManager.ts` — Manages rooms, 4-letter codes, host/player tokens, reconnects, and game lifecycle.
- `engine/timerManager.ts` — Tracks server-authoritative phase countdown timers per room.
- `engine/socketRouter.ts` — Routes Socket.IO events to `RoomManager` and broadcasts filtered state views.
- `games/types.ts` — Common `GameModule` interface that every game implements.
- `games/registry.ts` — Central registry of available server games.
- `games/quiplash/index.ts` — Server state machine, pairings, voting, and scoring for `Quip Clash`.
- `games/quiplash/prompts.ts` — 100 `Quip Clash` prompts used for seeding and fallback.
- `games/fibbage/index.ts` — Server state machine, truth-matching, lie collection, and scoring for `Fib & Seek`.
- `games/fibbage/questions.ts` — 100 `Fib & Seek` trivia questions used for seeding and fallback.

## Client (`apps/client/src`)
- `App.tsx` — Top-level router (`/`, `/host`, `/join`, `/join/:code`).
- `hooks/useSocket.ts` — Shared Socket.IO client instance and connection status hook.
- `hooks/usePlayerSession.ts` — `localStorage` helpers for automatic player reconnection on refresh.
- `hooks/useCountdown.ts` — Local countdown timer synced to the server's `phaseEndsAt` timestamp.
- `pages/Home.tsx` — Landing page to host a game or join with a room code.
- `pages/HostView.tsx` — TV/PC lobby (QR code, player list, game selector) and active game host shell.
- `pages/PlayerView.tsx` — Phone join form, waiting lobby, and active game controller shell.
- `games/registry.ts` — Maps game IDs to their client `HostScreen` and `PlayerScreen` components.
- `games/quiplash/HostScreen.tsx` — TV display for `Quip Clash` prompts, voting, reveals, and scores.
- `games/quiplash/PlayerScreen.tsx` — Phone controller for submitting answers and voting in `Quip Clash`.
- `games/fibbage/HostScreen.tsx` — TV display for `Fib & Seek` prompts, answer choices, truth reveals, and scores.
- `games/fibbage/PlayerScreen.tsx` — Phone controller for submitting lies and guessing the truth in `Fib & Seek`.
