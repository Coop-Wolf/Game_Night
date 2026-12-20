import type {
  DrawPassAction,
  DrawPassHostState,
  DrawPassPhase,
  DrawPassPlayerState,
} from '@game-night/shared';
import { getSketchPrompts } from '../../db/content.js';
import type { GameModule, GamePlayer } from '../types.js';
import { ADULT_DRAW_AND_PASS_PROMPTS } from './adultPrompts.js';

const DRAW_DURATION_MS = 60_000;
const GUESS_DURATION_MS = 25_000;
const SHOWCASE_DURATION_MS = 15_000;
const MAX_GUESS_LENGTH = 60;
const MAX_IMAGE_DATA_LENGTH = 250_000;

interface ChainEntry {
  kind: 'PROMPT' | 'DRAWING' | 'GUESS';
  authorId: string | null;
  content: string;
}

interface SketchbookChain {
  ownerId: string;
  entries: ChainEntry[];
}

interface DrawAndPassState {
  phase: DrawPassPhase;
  step: number; // 1..totalSteps
  totalSteps: number;
  players: GamePlayer[];
  chains: SketchbookChain[];
  showcaseIndex: number;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getAssignedChainForPlayer(
  state: DrawAndPassState,
  playerId: string
): SketchbookChain | null {
  const playerIdx = state.players.findIndex((p) => p.id === playerId);
  if (playerIdx === -1) return null;
  const n = state.players.length;
  const chainIdx = (playerIdx - (state.step - 1) + n * 10) % n;
  return state.chains[chainIdx] ?? null;
}

export const drawAndPassGame: GameModule<
  DrawAndPassState,
  DrawPassHostState,
  DrawPassPlayerState,
  DrawPassAction
> = {
  meta: {
    id: 'draw-and-pass',
    name: 'Draw & Pass',
    description: 'Telestrations-style telephone: draw, pass, guess, and laugh at the chaos (no points!).',
    minPlayers: 3,
    maxPlayers: 12,
    roundOptions: [1],
    packs: [
      { id: 'base', label: 'Standard' },
      { id: 'adults', label: 'Adults' },
    ],
  },

  init(players, options) {
    const pack = options?.pack === 'adults' ? 'adults' : 'base';
    const promptPool =
      pack === 'adults'
        ? shuffle(ADULT_DRAW_AND_PASS_PROMPTS)
        : shuffle(getSketchPrompts('base').map((p) => p.prompt));
    const totalSteps = Math.min(players.length, 4);

    const chains: SketchbookChain[] = players.map((p, idx) => ({
      ownerId: p.id,
      entries: [
        {
          kind: 'PROMPT',
          authorId: null,
          content: promptPool[idx % promptPool.length] ?? 'A happy cat',
        },
      ],
    }));

    const state: DrawAndPassState = {
      phase: 'DRAW',
      step: 1,
      totalSteps,
      players,
      chains,
      showcaseIndex: 0,
    };

    return { state, phaseDurationMs: DRAW_DURATION_MS };
  },

  handleAction(state, playerId, action) {
    const chain = getAssignedChainForPlayer(state, playerId);
    if (!chain) {
      return { state, advanceNow: false, error: 'Chain assignment not found.' };
    }

    const expectedLength = state.step + 1;
    if (chain.entries.length >= expectedLength) {
      return { state, advanceNow: false, error: 'You already submitted for this step.' };
    }

    if (action.type === 'SUBMIT_DRAWING') {
      if (state.phase !== 'DRAW') {
        return { state, advanceNow: false, error: 'Not in a drawing step.' };
      }
      if (
        typeof action.imageDataUrl !== 'string' ||
        !action.imageDataUrl.startsWith('data:image/') ||
        action.imageDataUrl.length > MAX_IMAGE_DATA_LENGTH
      ) {
        return { state, advanceNow: false, error: 'Invalid drawing data.' };
      }

      chain.entries.push({
        kind: 'DRAWING',
        authorId: playerId,
        content: action.imageDataUrl,
      });

      const allDone = state.chains.every((c) => c.entries.length >= expectedLength);
      return { state, advanceNow: allDone };
    }

    if (action.type === 'SUBMIT_GUESS') {
      if (state.phase !== 'GUESS') {
        return { state, advanceNow: false, error: 'Not in a guessing step.' };
      }
      const cleaned = action.text.trim().slice(0, MAX_GUESS_LENGTH);
      if (!cleaned) {
        return { state, advanceNow: false, error: 'Guess cannot be empty.' };
      }

      chain.entries.push({
        kind: 'GUESS',
        authorId: playerId,
        content: cleaned,
      });

      const allDone = state.chains.every((c) => c.entries.length >= expectedLength);
      return { state, advanceNow: allDone };
    }

    return { state, advanceNow: false, error: 'Unknown action.' };
  },

  advancePhase(state) {
    if (state.phase === 'DRAW' || state.phase === 'GUESS') {
      const expectedLength = state.step + 1;
      for (let i = 0; i < state.chains.length; i++) {
        const chain = state.chains[i];
        if (chain.entries.length < expectedLength) {
          const authorIdx = (i + state.step - 1) % state.players.length;
          chain.entries.push({
            kind: state.phase === 'DRAW' ? 'DRAWING' : 'GUESS',
            authorId: state.players[authorIdx]?.id ?? null,
            content:
              state.phase === 'DRAW'
                ? ''
                : (chain.entries[0]?.content ?? 'Mystery'),
          });
        }
      }

      if (state.step < state.totalSteps) {
        state.step += 1;
        state.phase = state.step % 2 === 1 ? 'DRAW' : 'GUESS';
        return {
          state,
          phaseDurationMs: state.phase === 'DRAW' ? DRAW_DURATION_MS : GUESS_DURATION_MS,
          gameOver: false,
        };
      }

      state.phase = 'SHOWCASE';
      state.showcaseIndex = 0;
      return { state, phaseDurationMs: SHOWCASE_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'SHOWCASE') {
      if (state.showcaseIndex + 1 < state.chains.length) {
        state.showcaseIndex += 1;
        return { state, phaseDurationMs: SHOWCASE_DURATION_MS, gameOver: false };
      }

      state.phase = 'FINISHED';
      return { state, phaseDurationMs: null, gameOver: true };
    }

    return { state, phaseDurationMs: null, gameOver: true };
  },

  getHostView(state, phaseEndsAt) {
    const nicknameById = new Map(state.players.map((p) => [p.id, p.nickname]));
    const expectedLength = state.step + 1;
    const submittedCount =
      state.phase === 'DRAW' || state.phase === 'GUESS'
        ? state.chains.filter((c) => c.entries.length >= expectedLength).length
        : 0;

    const view: DrawPassHostState = {
      phase: state.phase,
      step: state.step,
      totalSteps: state.totalSteps,
      phaseEndsAt,
      submittedCount,
      totalExpected: state.chains.length,
      showcaseIndex: state.showcaseIndex,
      totalChains: state.chains.length,
    };

    if (state.phase === 'SHOWCASE') {
      const chain = state.chains[state.showcaseIndex];
      if (chain) {
        view.currentChain = {
          ownerName: nicknameById.get(chain.ownerId) ?? 'Player',
          entries: chain.entries.map((entry, idx) => ({
            stepIndex: idx,
            kind: entry.kind,
            authorName: entry.authorId
              ? (nicknameById.get(entry.authorId) ?? 'Player')
              : 'Starting Prompt',
            content: entry.content,
          })),
        };
      }
    }

    return view;
  },

  getPlayerView(state, playerId, phaseEndsAt) {
    const chain = getAssignedChainForPlayer(state, playerId);
    const expectedLength = state.step + 1;
    const hasSubmitted = chain ? chain.entries.length >= expectedLength : false;
    const prevEntry = chain ? chain.entries[chain.entries.length - 1] : undefined;

    const view: DrawPassPlayerState = {
      phase: state.phase,
      step: state.step,
      totalSteps: state.totalSteps,
      phaseEndsAt,
      hasSubmitted,
      showcaseIndex: state.showcaseIndex,
      totalChains: state.chains.length,
    };

    if (state.phase === 'DRAW' && !hasSubmitted && prevEntry) {
      view.promptToDraw = prevEntry.content;
    }

    if (state.phase === 'GUESS' && !hasSubmitted && prevEntry) {
      view.imageToGuess = prevEntry.content;
    }

    return view;
  },

  getScores(state) {
    const scores: Record<string, number> = {};
    for (const p of state.players) {
      scores[p.id] = 0;
    }
    return scores;
  },
};
