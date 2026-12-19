# File Info

Brief overview of the core source files in **Game Night**.

## Shared (`packages/shared/src`)
- `avatars.ts` — Shared `PLAYER_AVATARS` and `PLAYER_COLORS` constants and types.
- `room.ts` — Core room, player, and game metadata types shared between client and server.
- `events.ts` — Typed Socket.IO event contracts for host and player communication.
- `games/quiplash.ts` — State and action types for the Quiplash-style game (`Quip Clash`).
- `games/fibbage.ts` — State and action types for the Fibbage-style game (`Fib & Seek`).
- `games/speedTrivia.ts` — State and action types for `Speed Trivia`.
- `games/sketch.ts` — State and action types for `Sketch & Bluff`.
- `games/mostLikely.ts` — State and action types for `Most Likely`.
- `games/shirtShowdown.ts` — State and action types for `Shirt Showdown`.
- `games/whoSaidThat.ts` — State and action types for `Who Said That?`.
- `games/drawAndPass.ts` — State and action types for `Draw & Pass`.
- `games/closestWins.ts` — State and action types for `Closest Wins`.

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
- `games/quiplash/prompts.ts` — 300 Standard `Quip Clash` prompts used for seeding and fallback.
- `games/quiplash/adultPrompts.ts` — 200 Adults `Quip Clash` prompts used for seeding and fallback.
- `games/fibbage/index.ts` — Server state machine, truth-matching, lie collection, and scoring for `Fib & Seek`.
- `games/fibbage/questions.ts` — 300 `Fib & Seek` trivia questions used for seeding and fallback.
- `games/speedTrivia/index.ts` — Server state machine, speed-bonus scoring, and category modes for `Speed Trivia`.
- `games/speedTrivia/questions.ts` — Combines all 9 `Speed Trivia` categories (380 questions total).
- `games/speedTrivia/generalQuestions.ts` — 240 general `Speed Trivia` questions (40 each across 6 categories).
- `games/speedTrivia/christianQuestions.ts` — 140 Christian `Speed Trivia` questions (50 *Bible Verses*, 50 *Bible Characters*, 40 *Miracles*).
- `games/sketch/index.ts` — Server state machine, drawing collection, bluffing, and scoring for `Sketch & Bluff`.
- `games/sketch/prompts.ts` — 200 drawable prompts and decoys used for `Sketch & Bluff` and `Draw & Pass`.
- `games/mostLikely/index.ts` — Server state machine, consensus voting, and 1,000-pt self-awareness bonus for `Most Likely`.
- `games/mostLikely/prompts.ts` — 200 `Most Likely` prompts used for seeding and fallback.
- `games/shirtShowdown/index.ts` — Server state machine, shirt assembly dealing, K.O. bracket, and scoring for `Shirt Showdown`.
- `games/whoSaidThat/index.ts` — Server state machine, fair author rotation, and scoring for `Who Said That?`.
- `games/whoSaidThat/prompts.ts` — 200 `Who Said That?` prompts used for seeding and fallback.
- `games/drawAndPass/index.ts` — Server state machine and sketchbook-passing chain logic for `Draw & Pass`.
- `games/closestWins/index.ts` — Server state machine, absolute-distance ranking, and scoring for `Closest Wins`.
- `games/closestWins/questions.ts` — 201 verifiable numeric trivia questions used for seeding and fallback.

## Client (`apps/client/src`)
- `App.tsx` — Top-level router (`/`, `/host`, `/join`, `/join/:code`).
- `hooks/useSocket.ts` — Shared Socket.IO client instance and connection status hook.
- `hooks/usePlayerSession.ts` — `localStorage` helpers for automatic player reconnection on refresh.
- `hooks/useCountdown.ts` — Local countdown timer synced to the server's `phaseEndsAt` timestamp.
- `hooks/useHostAudio.ts` — Watches host room/game state to trigger TV sound effects, countdown ticks, and music moods.
- `audio/soundEngine.ts` — Web Audio API synthesizer for game SFX and background music loops.
- `components/PlayerBadge.tsx` — Reusable avatar + color badge and `PlayersProvider` context for lobbies and scoreboards.
- `pages/Home.tsx` — Landing page to host a game or join with a room code.
- `pages/HostView.tsx` — TV/PC lobby (QR code, player list, game selector) and active game host shell.
- `pages/PlayerView.tsx` — Phone join form, waiting lobby, and active game controller shell.
- `games/registry.ts` — Maps game IDs to their client `HostScreen` and `PlayerScreen` components.
- `games/quiplash/HostScreen.tsx` — TV display for `Quip Clash` prompts, voting, reveals, and scores.
- `games/quiplash/PlayerScreen.tsx` — Phone controller for submitting answers and voting in `Quip Clash`.
- `games/fibbage/HostScreen.tsx` — TV display for `Fib & Seek` prompts, answer choices, truth reveals, and scores.
- `games/fibbage/PlayerScreen.tsx` — Phone controller for submitting lies and guessing the truth in `Fib & Seek`.
- `games/speedTrivia/HostScreen.tsx` — TV display for `Speed Trivia` questions, reveals, and scores.
- `games/speedTrivia/PlayerScreen.tsx` — Phone controller for answering questions and picking categories in `Speed Trivia`.
- `games/sketch/DrawingPad.tsx` — Touch-friendly HTML5 `<canvas>` drawing pad with colors, brush sizes, undo, and clear.
- `games/sketch/HostScreen.tsx` — TV display for `Sketch & Bluff` drawings, fake titles, reveals, and scores.
- `games/sketch/PlayerScreen.tsx` — Phone controller for drawing prompts, writing fake titles, and guessing in `Sketch & Bluff`.
- `games/mostLikely/HostScreen.tsx` — TV display for `Most Likely` prompts, vote reveals, and scores.
- `games/mostLikely/PlayerScreen.tsx` — Phone controller for voting on players in `Most Likely`.
- `games/shirtShowdown/ShirtPreview.tsx` — T-shirt visual card rendering shirt color, drawing, and slogan.
- `games/shirtShowdown/HostScreen.tsx` — TV display for `Shirt Showdown` phases and K.O. bracket battles.
- `games/shirtShowdown/PlayerScreen.tsx` — Phone controller for drawing, writing slogans, building shirts, and voting.
- `games/whoSaidThat/HostScreen.tsx` — TV display for `Who Said That?` prompts, featured answers, reveals, and scores.
- `games/whoSaidThat/PlayerScreen.tsx` — Phone controller for answering prompts and guessing authors in `Who Said That?`.
- `games/drawAndPass/HostScreen.tsx` — TV display for `Draw & Pass` progress and full sketchbook chain reveals.
- `games/drawAndPass/PlayerScreen.tsx` — Phone controller for drawing and guessing passed sketchbooks in `Draw & Pass`.
- `games/closestWins/HostScreen.tsx` — TV display for `Closest Wins` estimation prompts, ranked reveals, and scores.
- `games/closestWins/PlayerScreen.tsx` — Phone controller for entering numeric estimates in `Closest Wins`.
