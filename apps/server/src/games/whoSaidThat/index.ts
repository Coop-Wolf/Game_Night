import type {
  WhoSaidThatAction,
  WhoSaidThatHostState,
  WhoSaidThatPhase,
  WhoSaidThatPlayerState,
  WhoSaidThatScoreEntry,
} from '@game-night/shared';
import { getWhoSaidThatPrompts } from '../../db/content.js';
import type { GameModule, GamePlayer } from '../types.js';

const DEFAULT_ROUNDS = 5;
const ALLOWED_ROUNDS = new Set([3, 5, 10]);
const ANSWER_DURATION_MS = 35_000;
const GUESS_DURATION_MS = 20_000;
const REVEAL_DURATION_MS = 8_000;
const SCOREBOARD_DURATION_MS = 6_000;
const MAX_ANSWER_LENGTH = 80;
const CORRECT_GUESS_POINTS = 500;
const AUTHOR_BONUS_PER_GUESS = 250;

interface WhoSaidThatState {
  phase: WhoSaidThatPhase;
  round: number;
  totalRounds: number;
  players: GamePlayer[];
  scores: Record<string, number>;
  prompts: string[];
  featuredCounts: Record<string, number>;
  answers: Record<string, string>; // playerId -> answer text
  featuredAuthorId: string | null;
  featuredAnswer: string;
  guesses: Record<string, string>; // guesserId -> targetPlayerId
  lastAuthorBonus: number;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickFeaturedSubmission(state: WhoSaidThatState): {
  authorId: string;
  answer: string;
} | null {
  const submittedIds = Object.keys(state.answers);
  if (submittedIds.length === 0) return null;

  const minCount = Math.min(...submittedIds.map((id) => state.featuredCounts[id] ?? 0));
  const candidates = submittedIds.filter(
    (id) => (state.featuredCounts[id] ?? 0) === minCount
  );
  const chosenId = candidates[Math.floor(Math.random() * candidates.length)];
  state.featuredCounts[chosenId] = (state.featuredCounts[chosenId] ?? 0) + 1;

  return {
    authorId: chosenId,
    answer: state.answers[chosenId],
  };
}

function scoreRound(state: WhoSaidThatState): void {
  if (!state.featuredAuthorId) return;

  let correctCount = 0;
  for (const [guesserId, targetId] of Object.entries(state.guesses)) {
    if (guesserId === state.featuredAuthorId) continue;
    if (targetId === state.featuredAuthorId) {
      correctCount += 1;
      state.scores[guesserId] = (state.scores[guesserId] ?? 0) + CORRECT_GUESS_POINTS;
    }
  }

  const authorBonus = correctCount * AUTHOR_BONUS_PER_GUESS;
  state.lastAuthorBonus = authorBonus;
  state.scores[state.featuredAuthorId] =
    (state.scores[state.featuredAuthorId] ?? 0) + authorBonus;
}

function getScoreboard(state: WhoSaidThatState): WhoSaidThatScoreEntry[] {
  return state.players
    .map((p) => ({
      playerId: p.id,
      nickname: p.nickname,
      score: state.scores[p.id] ?? 0,
    }))
    .sort((a, b) => b.score - a.score);
}

export const whoSaidThatGame: GameModule<
  WhoSaidThatState,
  WhoSaidThatHostState,
  WhoSaidThatPlayerState,
  WhoSaidThatAction
> = {
  meta: {
    id: 'who-said-that',
    name: 'Who Said That?',
    description: 'Answer personal & wild questions, then guess whose answer is on the screen.',
    minPlayers: 3,
    maxPlayers: 12,
    roundOptions: [3, 5, 10],
    packs: [
      { id: 'base', label: 'Standard' },
      { id: 'adults', label: 'Adults' },
    ],
  },

  init(players, options) {
    const requested = options?.totalRounds;
    const totalRounds =
      requested && ALLOWED_ROUNDS.has(requested) ? requested : DEFAULT_ROUNDS;
    const pack = options?.pack === 'adults' ? 'adults' : 'base';

    const pool = shuffle(getWhoSaidThatPrompts(pack));
    const prompts = pool.slice(0, totalRounds);

    const scores: Record<string, number> = {};
    const featuredCounts: Record<string, number> = {};
    for (const p of players) {
      scores[p.id] = 0;
      featuredCounts[p.id] = 0;
    }

    const state: WhoSaidThatState = {
      phase: 'ANSWER_PROMPT',
      round: 1,
      totalRounds,
      players,
      scores,
      prompts,
      featuredCounts,
      answers: {},
      featuredAuthorId: null,
      featuredAnswer: '',
      guesses: {},
      lastAuthorBonus: 0,
    };

    return { state, phaseDurationMs: ANSWER_DURATION_MS };
  },

  handleAction(state, playerId, action) {
    if (action.type === 'SUBMIT_ANSWER') {
      if (state.phase !== 'ANSWER_PROMPT') {
        return { state, advanceNow: false, error: 'Not accepting answers right now.' };
      }
      if (state.answers[playerId] !== undefined) {
        return { state, advanceNow: false, error: 'You already submitted an answer.' };
      }

      const cleaned = action.text.trim().slice(0, MAX_ANSWER_LENGTH);
      if (!cleaned) {
        return { state, advanceNow: false, error: 'Answer cannot be empty.' };
      }

      state.answers[playerId] = cleaned;
      const allAnswered = state.players.every((p) => state.answers[p.id] !== undefined);
      return { state, advanceNow: allAnswered };
    }

    if (action.type === 'GUESS_AUTHOR') {
      if (state.phase !== 'GUESS_AUTHOR') {
        return { state, advanceNow: false, error: 'Guessing is not open.' };
      }
      if (playerId === state.featuredAuthorId) {
        return { state, advanceNow: false, error: 'You cannot guess on your own answer.' };
      }
      if (state.guesses[playerId] !== undefined) {
        return { state, advanceNow: false, error: 'You already guessed.' };
      }

      const validTarget = state.players.some(
        (p) => p.id === action.targetPlayerId && p.id !== playerId
      );
      if (!validTarget) {
        return { state, advanceNow: false, error: 'Pick another player.' };
      }

      state.guesses[playerId] = action.targetPlayerId;
      const nonAuthors = state.players.filter((p) => p.id !== state.featuredAuthorId);
      const allGuessed = nonAuthors.every((p) => state.guesses[p.id] !== undefined);
      return { state, advanceNow: allGuessed };
    }

    return { state, advanceNow: false, error: 'Unknown action.' };
  },

  advancePhase(state) {
    if (state.phase === 'ANSWER_PROMPT') {
      const picked = pickFeaturedSubmission(state);
      if (!picked) {
        if (state.round < state.prompts.length) {
          state.phase = 'ROUND_SCOREBOARD';
          return { state, phaseDurationMs: SCOREBOARD_DURATION_MS, gameOver: false };
        }
        state.phase = 'FINAL_RESULTS';
        return { state, phaseDurationMs: null, gameOver: true };
      }

      state.featuredAuthorId = picked.authorId;
      state.featuredAnswer = picked.answer;
      state.guesses = {};
      state.lastAuthorBonus = 0;
      state.phase = 'GUESS_AUTHOR';
      return { state, phaseDurationMs: GUESS_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'GUESS_AUTHOR') {
      scoreRound(state);
      state.phase = 'REVEAL';
      return { state, phaseDurationMs: REVEAL_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'REVEAL') {
      if (state.round < state.prompts.length) {
        state.phase = 'ROUND_SCOREBOARD';
        return { state, phaseDurationMs: SCOREBOARD_DURATION_MS, gameOver: false };
      }
      state.phase = 'FINAL_RESULTS';
      return { state, phaseDurationMs: null, gameOver: true };
    }

    if (state.phase === 'ROUND_SCOREBOARD') {
      state.round += 1;
      state.answers = {};
      state.featuredAuthorId = null;
      state.featuredAnswer = '';
      state.guesses = {};
      state.lastAuthorBonus = 0;
      state.phase = 'ANSWER_PROMPT';
      return { state, phaseDurationMs: ANSWER_DURATION_MS, gameOver: false };
    }

    return { state, phaseDurationMs: null, gameOver: true };
  },

  getHostView(state, phaseEndsAt) {
    const prompt = state.prompts[state.round - 1] ?? '';
    const nicknameById = new Map(state.players.map((p) => [p.id, p.nickname]));

    let submittedCount = 0;
    let totalExpected = state.players.length;
    if (state.phase === 'ANSWER_PROMPT') {
      submittedCount = Object.keys(state.answers).length;
    } else if (state.phase === 'GUESS_AUTHOR') {
      totalExpected = Math.max(0, state.players.length - 1);
      submittedCount = Object.keys(state.guesses).length;
    }

    const view: WhoSaidThatHostState = {
      phase: state.phase,
      round: state.round,
      totalRounds: state.prompts.length,
      phaseEndsAt,
      prompt,
      submittedCount,
      totalExpected,
    };

    if (state.phase === 'GUESS_AUTHOR') {
      view.featuredAnswer = state.featuredAnswer;
    }

    if (state.phase === 'REVEAL' && state.featuredAuthorId) {
      const breakdown = state.players
        .map((p) => ({
          playerId: p.id,
          nickname: p.nickname,
          isAuthor: p.id === state.featuredAuthorId,
          guesserNames: Object.entries(state.guesses)
            .filter(([, targetId]) => targetId === p.id)
            .map(([guesserId]) => nicknameById.get(guesserId) ?? 'Player'),
        }))
        .sort((a, b) => Number(b.isAuthor) - Number(a.isAuthor));

      view.reveal = {
        prompt,
        answer: state.featuredAnswer,
        authorName: nicknameById.get(state.featuredAuthorId) ?? 'Player',
        authorBonus: state.lastAuthorBonus,
        breakdown,
      };
    }

    if (state.phase === 'ROUND_SCOREBOARD' || state.phase === 'FINAL_RESULTS') {
      view.scoreboard = getScoreboard(state);
    }

    return view;
  },

  getPlayerView(state, playerId, phaseEndsAt) {
    const prompt = state.prompts[state.round - 1] ?? '';
    const nicknameById = new Map(state.players.map((p) => [p.id, p.nickname]));
    const isAuthor = state.featuredAuthorId === playerId;

    const view: WhoSaidThatPlayerState = {
      phase: state.phase,
      round: state.round,
      totalRounds: state.prompts.length,
      phaseEndsAt,
      prompt,
      hasSubmittedAnswer: state.answers[playerId] !== undefined,
      isAuthor,
      hasGuessed: state.guesses[playerId] !== undefined,
      myScore: state.scores[playerId] ?? 0,
    };

    if (state.phase === 'GUESS_AUTHOR' && !isAuthor) {
      view.featuredAnswer = state.featuredAnswer;
      view.candidates = state.players
        .filter((p) => p.id !== playerId)
        .map((p) => ({ id: p.id, nickname: p.nickname }));
    }

    if (state.phase === 'REVEAL' && state.featuredAuthorId) {
      const authorName = nicknameById.get(state.featuredAuthorId) ?? 'Player';
      if (isAuthor) {
        view.lastResult = {
          isCorrect: true,
          pointsEarned: state.lastAuthorBonus,
          authorName,
        };
      } else {
        const isCorrect = state.guesses[playerId] === state.featuredAuthorId;
        view.lastResult = {
          isCorrect,
          pointsEarned: isCorrect ? CORRECT_GUESS_POINTS : 0,
          authorName,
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
