# Commands

Useful commands for developing, building, and managing **Game Night**.

## Development
- `npm run dev` — Starts both the Express/Socket.IO server (`:3001`) and Vite React client (`:5173`) concurrently.
- `npm run dev:server` — Starts only the backend server with hot-reload (`tsx watch`).
- `npm run dev:client` — Starts only the Vite frontend dev server (exposed on LAN via `--host`).

## Typechecking & Building
- `npm run typecheck` — Runs TypeScript typechecking (`tsc --noEmit`) across `shared`, `server`, and `client`.
- `npm run build` — Compiles `shared`, builds the React production bundle (`apps/client/dist`), and compiles `server` (`apps/server/dist`).

## Database (SQLite + Prisma)
- `npm run db:generate -w @game-night/server` — Generates the typed Prisma client from `prisma/schema.prisma`.
- `npm run db:push -w @game-night/server` — Applies schema changes directly to the SQLite database (`prisma/dev.db`).
- `npm run db:seed -w @game-night/server` — Populates `dev.db` with starter `Quip Clash` prompts and `Fibbage` trivia questions.

## Production
- `npm run prod:setup` — Generates Prisma client, pushes SQLite schema, seeds prompts/questions, and builds both client and server.
- `npm run start -w @game-night/server` — Runs the compiled Node.js server (set `NODE_ENV=production` so Express serves `apps/client/dist`).
