import type {
  ClosestWinsAction,
  ClosestWinsHostState,
  ClosestWinsPhase,
  ClosestWinsPlayerState,
  ClosestWinsRevealEntry,
  ClosestWinsScoreEntry,
} from '@game-night/shared';
import {
  getClosestWinsQuestions,
  type ClosestWinsQuestionItem,
} from '../../db/content.js';
import type { GameModule, GamePlayer } from '../types.js';

const DEFAULT_ROUNDS = 5;
const ALLOWED_ROUNDS = new Set([3, 5, 10]);
const GUESS_DURATION_MS = 25_000;
const REVEAL_DURATION_MS = 9_000;
const SCOREBOARD_DURATION_MS = 6_000;
const CLOSEST_POINTS = 1000;
const SECOND_CLOSEST_POINTS = 500;
const EXACT_BONUS_POINTS = 500;

interface ClosestWinsState {
  phase: ClosestWinsPhase;
  round: number;
  totalRounds: number;
  players: GamePlayer[];
  scores: Record<string, number>;
  questions: ClosestWinsQuestionItem[];
  guesses: Record<string, number>; // playerId -> numeric guess
  lastRevealEntries: ClosestWinsRevealEntry[];
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function roundNumber(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function scoreRound(state: ClosestWinsState): void {
  const q = state.questions[state.round - 1];
  if (!q) return;

  const nicknameById = new Map(state.players.map((p) => [p.id, p.nickname]));
  const rawEntries = Object.entries(state.guesses).map(([playerId, guess]) => {
    const diff = roundNumber(Math.abs(guess - q.answer));
    return {
      playerId,
      nickname: nicknameById.get(playerId) ?? 'Player',
      guess,
      diff,
      isExact: diff === 0,
    };
  });

  rawEntries.sort((a, b) => a.diff - b.diff);

  const revealEntries: ClosestWinsRevealEntry[] = [];
  let currentRank = 1;

  for (let i = 0; i < rawEntries.length; i++) {
    const item = rawEntries[i];
    if (i > 0 && item.diff > rawEntries[i - 1].diff) {
      currentRank = i + 1;
    }

    let pointsEarned = 0;
    if (currentRank === 1) {
      pointsEarned = CLOSEST_POINTS + (item.isExact ? EXACT_BONUS_POINTS : 0);
    } else if (currentRank === 2 && rawEntries.length >= 3) {
      pointsEarned = SECOND_CLOSEST_POINTS;
    }

    state.scores[item.playerId] = (state.scores[item.playerId] ?? 0) + pointsEarned;

    revealEntries.push({
      playerId: item.playerId,
      nickname: item.nickname,
      guess: item.guess,
      diff: item.diff,
      rank: currentRank,
      pointsEarned,
      isExact: item.isExact,
    });
  }

  state.lastRevealEntries = revealEntries;
}

function getScoreboard(state: ClosestWinsState): ClosestWinsScoreEntry[] {
  return state.players
    .map((p) => ({
      playerId: p.id,
      nickname: p.nickname,
      score: state.scores[p.id] ?? 0,
    }))
    .sort((a, b) => b.score - a.score);
}

export const closestWinsGame: GameModule<
  ClosestWinsState,
  ClosestWinsHostState,
  ClosestWinsPlayerState,
  ClosestWinsAction
> = {
  meta: {
    id: 'closest-wins',
    name: 'Closest Wins',
    description: 'Estimate the exact number—closest guess wins (going over is allowed!).',
    minPlayers: 2,
    maxPlayers: 12,
    roundOptions: [3, 5, 10],
  },

  init(players, options) {
    const requested = options?.totalRounds;
    const totalRounds =
      requested && ALLOWED_ROUNDS.has(requested) ? requested : DEFAULT_ROUNDS;

    const pool = shuffle(getClosestWinsQuestions());
    const questions = pool.slice(0, totalRounds);

    const scores: Record<string, number> = {};
    for (const p of players) {
      scores[p.id] = 0;
    }

    const state: ClosestWinsState = {
      phase: 'GUESS',
      round: 1,
      totalRounds,
      players,
      scores,
      questions,
      guesses: {},
      lastRevealEntries: [],
    };

    return { state, phaseDurationMs: GUESS_DURATION_MS };
  },

  handleAction(state, playerId, action) {
    if (action.type !== 'SUBMIT_GUESS') {
      return { state, advanceNow: false, error: 'Unknown action.' };
    }
    if (state.phase !== 'GUESS') {
      return { state, advanceNow: false, error: 'Guessing is not open.' };
    }
    if (state.guesses[playerId] !== undefined) {
      return { state, advanceNow: false, error: 'You already submitted a guess.' };
    }
    if (typeof action.value !== 'number' || !Number.isFinite(action.value)) {
      return { state, advanceNow: false, error: 'Please enter a valid number.' };
    }

    state.guesses[playerId] = roundNumber(action.value);
    const allGuessed = state.players.every((p) => state.guesses[p.id] !== undefined);
    return { state, advanceNow: allGuessed };
  },

  advancePhase(state) {
    if (state.phase === 'GUESS') {
      scoreRound(state);
      state.phase = 'REVEAL';
      return { state, phaseDurationMs: REVEAL_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'REVEAL') {
      if (state.round < state.questions.length) {
        state.phase = 'ROUND_SCOREBOARD';
        return { state, phaseDurationMs: SCOREBOARD_DURATION_MS, gameOver: false };
      }
      state.phase = 'FINAL_RESULTS';
      return { state, phaseDurationMs: null, gameOver: true };
    }

    if (state.phase === 'ROUND_SCOREBOARD') {
      state.round += 1;
      state.guesses = {};
      state.lastRevealEntries = [];
      state.phase = 'GUESS';
      return { state, phaseDurationMs: GUESS_DURATION_MS, gameOver: false };
    }

    return { state, phaseDurationMs: null, gameOver: true };
  },

  getHostView(state, phaseEndsAt) {
    const q = state.questions[state.round - 1];

    const view: ClosestWinsHostState = {
      phase: state.phase,
      round: state.round,
      totalRounds: state.questions.length,
      phaseEndsAt,
      prompt: q?.prompt ?? '',
      unit: q?.unit ?? '',
      submittedCount: Object.keys(state.guesses).length,
      totalExpected: state.players.length,
    };

    if (state.phase === 'REVEAL' && q) {
      view.reveal = {
        prompt: q.prompt,
        answer: q.answer,
        unit: q.unit,
        entries: state.lastRevealEntries,
      };
    }

    if (state.phase === 'ROUND_SCOREBOARD' || state.phase === 'FINAL_RESULTS') {
      view.scoreboard = getScoreboard(state);
    }

    return view;
  },

  getPlayerView(state, playerId, phaseEndsAt) {
    const q = state.questions[state.round - 1];

    const view: ClosestWinsPlayerState = {
      phase: state.phase,
      round: state.round,
      totalRounds: state.questions.length,
      phaseEndsAt,
      prompt: q?.prompt ?? '',
      unit: q?.unit ?? '',
      hasSubmitted: state.guesses[playerId] !== undefined,
      myGuess: state.guesses[playerId],
      myScore: state.scores[playerId] ?? 0,
    };

    if (state.phase === 'REVEAL' && q) {
      const myEntry = state.lastRevealEntries.find((e) => e.playerId === playerId);
      if (myEntry) {
        view.lastResult = {
          answer: q.answer,
          unit: q.unit,
          diff: myEntry.diff,
          pointsEarned: myEntry.pointsEarned,
          isExact: myEntry.isExact,
          isClosest: myEntry.rank === 1,
        };
      }
    }

    if (state.phase === 'ROUND_SCOREBOARD' || state.phase === 'FINAL_RESULTS') {
      view.scoreboard = getScoreboard(state);
    }

    return view;
  },

  getScores(state) {
    return { ...state.scores };
  },
};
