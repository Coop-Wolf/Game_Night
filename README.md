# 🎮 Game Night

> **Turn any TV or laptop into a living-room party arcade — no app downloads, no controllers needed, just phones and Wi-Fi.**

**Game Night** is a self-hosted, real-time multiplayer party game platform inspired by *Jackbox*. One host screen displays the main stage on a TV, monitor, or projector while up to **12 players** join from their phones using a QR code or a 4-letter room code.

---

## ✨ How It Works

1. **Launch the Host Screen** on a TV or computer (`/host`) to spin up a room with a live QR code and 4-letter room code.
2. **Join from Any Phone** on the same network (`/join`), pick a nickname, color, and avatar, and you're in.
3. **Pick a Game & Play** — the server drives all timers, turns, and scoring in real time over Socket.IO while everyone plays from their own device.

---

## 🕹️ The 12 Games

Whether your group wants chaotic drawings, ruthless bluffs, fast trivia, or finding out who *actually* knows you best, there are **12 built-in games** ready to go.

> [!TIP]
> **Adults Packs (`18+`)** are available on 7 games (*Quip Clash*, *Sketch & Bluff*, *Most Likely*, *Shirt Showdown*, *Who Said That?*, *Draw & Pass*, and *Worst Case Scenario*) for late-night groups.

### ✍️ Writing, Bluffing & Voting

| Game | Players | Packs | How to Play |
| :--- | :---: | :---: | :--- |
| **Quip Clash** | 2–12 | Standard, Adults | Write funny answers to offbeat prompts, then vote head-to-head in matchups. Sweep the room for a **Quip Clash!** bonus. |
| **Fib & Seek** | 2–12 | Standard | Invent believable lies for obscure trivia questions and spot the real truth. Earn points for fooling friends (auto-padded with House decoys so every round has 4+ choices). |
| **Who Said That?** | 3–12 | Standard, Adults | Answer personal and hypothetical questions anonymously, then guess whose answer is on the big screen. |
| **Most Likely** | 3–12 | Standard, Adults | Vote on who in the room fits the prompt best. Match the group consensus for **+500 pts** — or call your own shot, vote for yourself, and win **+1,000 pts**. |

### 🎨 Drawing & Chaos

| Game | Players | Packs | How to Play |
| :--- | :---: | :---: | :--- |
| **Sketch & Bluff** | 2–12 | Standard, Adults | Draw a secret prompt on your phone, write fake titles for everyone else's masterpieces, and try to spot the real prompt. |
| **Shirt Showdown** | 3–12 | Standard, Adults | Draw weird art, write punchy slogans, assemble custom T-shirts from other players' pieces, and battle it out in a knockout bracket. |
| **Draw & Pass** | 3–12 | Standard, Adults | *Telestrations*-style telephone: draw, pass, guess, and watch how wildly each sketchbook mutates by the end. *(No points — pure chaos.)* |

### 🧠 Trivia & Estimation

| Game | Players | Packs | How to Play |
| :--- | :---: | :---: | :--- |
| **Speed Trivia** | 2–12 | 9 Categories | Fast multiple-choice trivia across 9 categories (including *Bible Verses*, *Bible Characters*, and *Miracles*) with speed bonuses and **Fixed Category** or **Leader Picks** mode. |
| **Closest Wins** | 2–12 | Standard | Estimate the exact number for weird trivia questions. Closest guess without needing to be exact wins — plus a **+500** bullseye bonus for nailing it. |

### 📊 Ranking & Prediction

| Game | Players | Packs | How to Play |
| :--- | :---: | :---: | :--- |
| **Worst Case Scenario** | 2–12 | Standard, Adults | Rank 5 disasters from *Absolute Worst* to *Least Bad*, then predict how your friends ranked theirs. |
| **Best Case Scenario** | 2–12 | Standard | Rank 5 dream outcomes from *Best Outcome* to *Least Desirable*, and see who knows what makes you tick. |
| **Most Likely To Happen** | 2–12 | Standard | Rank 5 everyday (or unhinged) scenarios from *Most Likely* to *Least Likely* to happen to you, then test your friends' predictions. |

---

## 🎉 Built-In Polish & Party Features

- **🔊 7 Built-In Web Audio Sound Themes** — Synthesized in real time via the Web Audio API with zero external audio files required:
  - *Party Arcade* · *Chill Lounge* · *Game Show* · *Retro 8-Bit* · *Synthwave* · *Mystery* · *Christmas*
  - Independent **SFX** and **Music** toggles + volume sliders right in the host header.
- **🏆 6 Randomized Post-Game Finishers** — Every scoring game ends with a surprise finale on the host screen:
  1. **Podium** — Animated spotlight sweep and 3rd → 2nd → 1st reveal.
  2. **Three Doors** — Suspenseful knocking, door teases, and a grand swing-open.
  3. **Arcade Score Race** — Retro neon bars racing up to `NEW HIGH SCORE!`.
  4. **Slot Machine** — Spinning 3-reel jackpot reveal.
  5. **Gold Envelopes** — Red-carpet awards-show envelope opening.
  6. **Rocket Launch** — `3..2..1` countdown with rockets launching proportional to score.
- **🎛️ Jackbox-Style Host Lobby & Controls** — Filter games by player count, category, or `Adults`, roll a **Random** game, **Pause/Resume** any active game across all devices, **End Game** back to the lobby at any time, or toggle **Fullscreen**.
- **💾 Rich SQLite Prompt Library** — Thousands of prompts and trivia questions seeded locally in SQLite so the party works completely offline on your local network.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, `qrcode.react`, Web Audio API |
| **Backend** | Node.js, Express, Socket.IO (server-authoritative state & synchronized timers) |
| **Database** | SQLite + Prisma (`@prisma/adapter-better-sqlite3`) |
| **Workspace** | npm workspaces monorepo (`packages/shared`, `apps/server`, `apps/client`) |

<details>
<summary>📁 Monorepo Layout</summary>

```text
Game_Night/
├── apps/
│   ├── client/          # React + Vite host TV view & mobile player controllers
│   └── server/          # Express + Socket.IO game engines & Prisma/SQLite DB
├── packages/
│   └── shared/          # Shared TypeScript types, events, and avatar definitions
└── markdowns/           # Project documentation & guides
```

</details>

---

## 🚀 Quick Start (Development)

```bash
npm install
npm run prod:setup
npm run dev
```

- **Host (TV / PC):** Open `http://localhost:5173/host`
- **Players (Phones on Wi-Fi):** Scan the QR code on the host screen or visit `http://<YOUR_PC_IP>:5173/join`

---

## 📚 Further Reading

- [Commands.md](./Commands.md) — Development, build, typecheck, and database commands.
- [LinuxInstall.md](./LinuxInstall.md) — Production self-hosting and update guide for Linux.
- [FileInfo.md](./FileInfo.md) — Architecture overview of core source files.
- [NextSteps.md](./NextSteps.md) — Planned games, themes, and upcoming features.
