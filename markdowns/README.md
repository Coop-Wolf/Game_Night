# Game Night

A self-hosted, real-time multiplayer party game platform inspired by Jackbox. One host displays the game on a TV or computer while players join from their phones over the local network using a QR code or 4-letter room code.

## Current Games
- **Quip Clash** *(2–12 players)* — Players write funny answers to prompts and vote head-to-head on their favorites.
- **Fib & Seek** *(2–12 players)* — Players invent believable lies to trivia questions, spot the real truth, and earn points for fooling others (automatically padded with House decoys so there are always 4+ choices).
- **Speed Trivia** *(2–12 players)* — Fast multiple-choice trivia across 9 categories (including *Bible Verses*, *Bible Characters*, and *Miracles*) with speed bonus points and either Fixed Category or Leader Picks mode.
- **Sketch & Bluff** *(2–12 players)* — Players draw secret prompts on their phones, write fake titles for each other's drawings, and try to guess the real prompt.
- **Most Likely** *(3–12 players)* — Players vote on who fits the prompt best; match the group consensus for +500 pts (or vote for yourself and win for +1,000!).
- **Shirt Showdown** *(3–12 players)* — Tee K.O.–style game: draw weird art, write slogans, assemble custom T-shirts from other players' pieces, and battle in a K.O. bracket.
- **Who Said That?** *(3–12 players)* — Answer personal & hypothetical questions, then guess whose answer is featured on the screen.
- **Draw & Pass** *(3–12 players)* — Telestrations-style telephone: draw, pass, guess, and watch how wildly each sketchbook mutates (no points).
- **Closest Wins** *(2–12 players)* — Estimate the exact number for trivia questions; absolute closest guess wins (+500 bonus for an exact bullseye).

Includes **500 Quip Clash prompts** (300 Standard + 200 Adults), **300 Fib & Seek trivia questions**, **380 Speed Trivia questions**, **200 drawable prompts**, **200 Most Likely prompts**, **200 Who Said That? prompts**, and **201 Closest Wins questions** stored in SQLite.

## Tech Stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, `qrcode.react`
- **Backend:** Node.js, Express, Socket.IO (server-authoritative state & timers)
- **Database:** SQLite + Prisma (`@prisma/adapter-better-sqlite3`)
- **Monorepo:** npm workspaces (`packages/shared`, `apps/server`, `apps/client`)

## Quick Start (Development)
```bash
npm install
npm run prod:setup
npm run dev
```
- **Host (TV/PC):** Open `http://localhost:5173/host`
- **Players (Phones on Wi-Fi):** Scan the QR code or visit `http://<YOUR_PC_IP>:5173/join`

## Docs
- [Commands.md](./Commands.md) — Dev, build, and database commands.
- [LinuxInstall.md](./LinuxInstall.md) — Production self-hosting and update guide for Linux.
- [FileInfo.md](./FileInfo.md) — Overview of core source files.
- [NextSteps.md](./NextSteps.md) — Planned games and features.
