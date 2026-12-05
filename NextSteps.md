# Next Steps

Planned expansions for **Game Night**.

## 1. New Games
Implement via the existing `GameModule` interface (`apps/server/src/games`) and client `registry.ts`:
- **Drawful-Style Drawing Game** — HTML5 `<canvas>` drawing pad on phones; players draw a secret prompt, submit fake titles, and vote on the real one.
- **Head-to-Head Bracket** — Players submit answers to a category and vote through a single-elimination tournament bracket.
- **Speed Trivia** — Fast-paced multiple-choice trivia with points awarded for speed and accuracy.

## 2. Custom Prompt Packs
- Build a simple pack manager UI to add, edit, and toggle prompts/questions using the existing `pack` and `active` columns in SQLite.
- Allow the Host to choose which prompt pack(s) to use before starting a game in the lobby.

## 3. Sound Effects & Music
- Add TV audio cues on `HostView` / `HostScreen` for player joins, countdown timers, reveals, and final winners.
- Include a mute/volume toggle in the Host header.

## 4. Player Avatars & Colors
- Let players pick an avatar (emoji/icon) and accent color when entering their nickname, displayed in the lobby, reveals, and scoreboards.
