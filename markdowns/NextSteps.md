# Next Steps

Planned expansions for **Game Night**.

# Transitions screens

Add transition sceens for each games rounds/phases similar to worst case scenario. (Already added for ranking games and quiplash)

# Stop game

Currently while playing quiplash, im unable to quit the game.

## 1. New Games
Implement via the existing `GameModule` interface (`apps/server/src/games`) and client `registry.ts`:
- **Head-to-Head Bracket** — Players submit answers to a category and vote through a single-elimination tournament bracket.

## 2. Custom Prompt Packs
- Build a simple pack manager UI to add, edit, and toggle prompts/questions using the existing `pack` and `active` columns in SQLite.
- Allow the Host to choose which prompt pack(s) to use before starting a game in the lobby.

## 3. Post-Game Finishers
Add via the shared `PostGameProps` interface (`apps/client/src/components/postGame/`) and randomize across all finishers (`Podium`, `Three Doors`, and the new ones below) in `HostView.tsx`:
- **Arcade Score Race** — Retro neon scoreboard where every player's bar races upward from 0 to their final score simultaneously, locking in 3rd, 2nd, and a flashing `NEW HIGH SCORE!` crown for 1st.
- **Slot Machine / Jackpot Reels** — Three spinning reels that cycle through players' avatars and names, locking in 3rd → 2nd → (drumroll) → 1st (`JACKPOT!`) with confetti and celebratory SFX.
- **Oscars / Gold Envelopes** — Red-carpet stage with three sealed gold envelopes (*"3rd Place..."*, *"2nd Place..."*, *"Tonight's Champion..."*) that tear open one by one to reveal the winners.
- **Rocket Launch** — Every player's avatar launches in a mini rocket from the bottom of the screen proportional to their score—3rd and 2nd level off mid-flight while 1st blasts through the stars at the top.
