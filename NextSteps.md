# Next Steps

Planned expansions for **Game Night**.

## Tab Icon

Need ideas on what the tab icon should be.

# Transitions screens

Add transition sceens for each games rounds/phases similar to worst case scenario.

# Menu Redesign

Want to make the menu better.

## 1. New Games
Implement via the existing `GameModule` interface (`apps/server/src/games`) and client `registry.ts`:
- **Head-to-Head Bracket** — Players submit answers to a category and vote through a single-elimination tournament bracket.

## 2. Custom Prompt Packs
- Build a simple pack manager UI to add, edit, and toggle prompts/questions using the existing `pack` and `active` columns in SQLite.
- Allow the Host to choose which prompt pack(s) to use before starting a game in the lobby.
