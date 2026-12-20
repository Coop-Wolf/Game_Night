import type { GameMetadata } from '@game-night/shared';
import type { GameModule } from './types.js';
import { bestCaseGame } from './bestCase/index.js';
import { closestWinsGame } from './closestWins/index.js';
import { drawAndPassGame } from './drawAndPass/index.js';
import { fibbageGame } from './fibbage/index.js';
import { mostLikelyGame } from './mostLikely/index.js';
import { mostLikelyHappenGame } from './mostLikelyHappen/index.js';
import { quiplashGame } from './quiplash/index.js';
import { shirtShowdownGame } from './shirtShowdown/index.js';
import { sketchGame } from './sketch/index.js';
import { speedTriviaGame } from './speedTrivia/index.js';
import { textMeBackGame } from './textMeBack/index.js';
import { whoSaidThatGame } from './whoSaidThat/index.js';
import { worstCaseGame } from './worstCase/index.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const games = new Map<string, GameModule<any, any, any, any>>([
  [quiplashGame.meta.id, quiplashGame],
  [fibbageGame.meta.id, fibbageGame],
  [speedTriviaGame.meta.id, speedTriviaGame],
  [sketchGame.meta.id, sketchGame],
  [mostLikelyGame.meta.id, mostLikelyGame],
  [shirtShowdownGame.meta.id, shirtShowdownGame],
  [whoSaidThatGame.meta.id, whoSaidThatGame],
  [drawAndPassGame.meta.id, drawAndPassGame],
  [closestWinsGame.meta.id, closestWinsGame],
  [worstCaseGame.meta.id, worstCaseGame],
  [bestCaseGame.meta.id, bestCaseGame],
  [mostLikelyHappenGame.meta.id, mostLikelyHappenGame],
  [textMeBackGame.meta.id, textMeBackGame],
]);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getGameModule(gameId: string): GameModule<any, any, any, any> | undefined {
  return games.get(gameId);
}

export function listGameMetadata(): GameMetadata[] {
  return Array.from(games.values()).map((g) => g.meta);
}
