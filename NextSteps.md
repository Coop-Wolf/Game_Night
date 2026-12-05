# Next Steps

Planned expansions for **Game Night**.

## Full Screen

allow for full screen so we dont see browser tabs and stuff.

## 1. New Games
Implement via the existing `GameModule` interface (`apps/server/src/games`) and client `registry.ts`:
- **Head-to-Head Bracket** — Players submit answers to a category and vote through a single-elimination tournament bracket.

## 2. Custom Prompt Packs
- Build a simple pack manager UI to add, edit, and toggle prompts/questions using the existing `pack` and `active` columns in SQLite.
- Allow the Host to choose which prompt pack(s) to use before starting a game in the lobby.

## 3. Player Avatars & Colors
- Let players pick an avatar (emoji/icon) and accent color when entering their nickname, displayed in the lobby, reveals, and scoreboards.
