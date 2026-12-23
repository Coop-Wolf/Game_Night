import crypto from 'node:crypto';
import type {
  SpeedTriviaAction,
  SpeedTriviaCategoryMode,
  SpeedTriviaHostState,
  SpeedTriviaOption,
  SpeedTriviaPhase,
  SpeedTriviaPlayerState,
  SpeedTriviaScoreEntry,
} from '@game-night/shared';
import {
  getSpeedTriviaQuestions,
  type SpeedTriviaQuestionItem,
} from '../../db/content.js';
import type { GameModule, GamePlayer } from '../types.js';
import { SPEED_TRIVIA_CATEGORIES } from './questions.js';

const DEFAULT_ROUNDS = 5;
const ALLOWED_ROUNDS = new Set([3, 5, 10]);
const CATEGORY_SELECT_DURATION_MS = 15_000;
const QUESTION_DURATION_MS = 30_000;
const REVEAL_DURATION_MS = 7_000;
const SCOREBOARD_DURATION_MS = 6_000;
const BASE_CORRECT_POINTS = 500;
const MAX_SPEED_BONUS = 500;

interface InternalChoice extends SpeedTriviaOption {
  isCorrect: boolean;
}

interface PlayerSubmission {
  optionId: string;
  answeredAt: number;
  pointsEarned: number;
  isCorrect: boolean;
}

interface SpeedTriviaState {
  phase: SpeedTriviaPhase;
  round: number;
  totalRounds: number;
  categoryMode: SpeedTriviaCategoryMode;
  fixedCategory: string; // 'ALL' or specific category name
  currentCategory: string;
  players: GamePlayer[];
  scores: Record<string, number>;
  usedQuestionIds: number[];
  leaderId: string | null;
  categoryChoices: string[];
  currentQuestion: SpeedTriviaQuestionItem | null;
  options: InternalChoice[];
  questionStartedAt: number;
  submissions: Record<string, PlayerSubmission>;
  fastestCorrectId: string | null;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickQuestionForCategory(
  category: string,
  usedIds: number[]
): SpeedTriviaQuestionItem | null {
  const all = getSpeedTriviaQuestions();
  const usedSet = new Set(usedIds);

  const byCategory =
    category === 'ALL' ? all : all.filter((q) => q.category === category);
  const unused = byCategory.filter((q) => !usedSet.has(q.id));

  if (unused.length > 0) {
    return unused[Math.floor(Math.random() * unused.length)];
  }
  if (byCategory.length > 0) {
    return byCategory[Math.floor(Math.random() * byCategory.length)];
  }
  const anyUnused = all.filter((q) => !usedSet.has(q.id));
  return (anyUnused[0] ?? all[0]) ?? null;
}

function buildOptions(question: SpeedTriviaQuestionItem): InternalChoice[] {
  const choices: InternalChoice[] = [
    { id: crypto.randomUUID(), text: question.answer, isCorrect: true },
    ...question.wrongChoices.slice(0, 3).map((text) => ({
      id: crypto.randomUUID(),
      text,
      isCorrect: false,
    })),
  ];
  return shuffle(choices);
}

function loadQuestionIntoState(state: SpeedTriviaState, category: string): void {
  const q = pickQuestionForCategory(category, state.usedQuestionIds);
  state.currentQuestion = q;
  if (q) {
    state.usedQuestionIds.push(q.id);
    state.currentCategory = q.category;
    state.options = buildOptions(q);
  } else {
    state.currentCategory = category === 'ALL' ? 'Mixed' : category;
    state.options = [];
  }
  state.submissions = {};
  state.fastestCorrectId = null;
  state.questionStartedAt = Date.now();
}

function pickLeaderId(state: SpeedTriviaState): string | null {
  if (state.players.length === 0) return null;
  const maxScore = Math.max(...state.players.map((p) => state.scores[p.id] ?? 0));
  const leaders = state.players.filter((p) => (state.scores[p.id] ?? 0) === maxScore);
  return leaders[Math.floor(Math.random() * leaders.length)]?.id ?? null;
}

function pickCategoryChoices(usedIds: number[]): string[] {
  const all = getSpeedTriviaQuestions();
  const usedSet = new Set(usedIds);
  const withUnused = SPEED_TRIVIA_CATEGORIES.filter((cat) =>
    all.some((q) => q.category === cat && !usedSet.has(q.id))
  );
  const pool = withUnused.length >= 4 ? withUnused : SPEED_TRIVIA_CATEGORIES;
  return shuffle(pool).slice(0, 4);
}

function scoreRound(state: SpeedTriviaState): void {
  const optionById = new Map(state.options.map((o) => [o.id, o]));
  let fastestId: string | null = null;
  let fastestTime = Infinity;

  for (const [playerId, sub] of Object.entries(state.submissions)) {
    const chosen = optionById.get(sub.optionId);
    const isCorrect = Boolean(chosen?.isCorrect);
    sub.isCorrect = isCorrect;

    if (isCorrect) {
      const elapsed = Math.max(
        0,
        Math.min(QUESTION_DURATION_MS, sub.answeredAt - state.questionStartedAt)
      );
      const remainingRatio = 1 - elapsed / QUESTION_DURATION_MS;
      const points = BASE_CORRECT_POINTS + Math.round(MAX_SPEED_BONUS * remainingRatio);
      sub.pointsEarned = points;
      state.scores[playerId] = (state.scores[playerId] ?? 0) + points;

      if (elapsed < fastestTime) {
        fastestTime = elapsed;
        fastestId = playerId;
      }
    } else {
      sub.pointsEarned = 0;
    }
  }

  state.fastestCorrectId = fastestId;
}

function getScoreboard(state: SpeedTriviaState): SpeedTriviaScoreEntry[] {
  return state.players
    .map((p) => ({
      playerId: p.id,
      nickname: p.nickname,
      score: state.scores[p.id] ?? 0,
    }))
    .sort((a, b) => b.score - a.score);
}

export const speedTriviaGame: GameModule<
  SpeedTriviaState,
  SpeedTriviaHostState,
  SpeedTriviaPlayerState,
  SpeedTriviaAction
> = {
  meta: {
    id: 'speed-trivia',
    name: 'Speed Trivia',
    description: 'Fast multiple-choice trivia—answer right and fast for bonus points.',
    minPlayers: 2,
    maxPlayers: 12,
    categories: SPEED_TRIVIA_CATEGORIES,
  },

  init(players, options) {
    const requested = options?.totalRounds;
    const totalRounds =
      requested && ALLOWED_ROUNDS.has(requested) ? requested : DEFAULT_ROUNDS;
    const categoryMode: SpeedTriviaCategoryMode =
      options?.categoryMode === 'leader' ? 'leader' : 'fixed';
    const fixedCategory =
      options?.category && SPEED_TRIVIA_CATEGORIES.includes(options.category)
        ? options.category
        : 'ALL';

    const scores: Record<string, number> = {};
    for (const p of players) {
      scores[p.id] = 0;
    }

    const state: SpeedTriviaState = {
      phase: 'QUESTION',
      round: 1,
      totalRounds,
      categoryMode,
      fixedCategory,
      currentCategory: fixedCategory === 'ALL' ? 'Mixed' : fixedCategory,
      players,
      scores,
      usedQuestionIds: [],
      leaderId: null,
      categoryChoices: [],
      currentQuestion: null,
      options: [],
      questionStartedAt: Date.now(),
      submissions: {},
      fastestCorrectId: null,
    };

    const startCategory =
      categoryMode === 'leader'
        ? SPEED_TRIVIA_CATEGORIES[
            Math.floor(Math.random() * SPEED_TRIVIA_CATEGORIES.length)
          ]
        : fixedCategory;

    loadQuestionIntoState(state, startCategory);
    return { state, phaseDurationMs: QUESTION_DURATION_MS };
  },

  handleAction(state, playerId, action) {
    if (action.type === 'SELECT_CATEGORY') {
      if (state.phase !== 'CATEGORY_SELECT') {
        return { state, advanceNow: false, error: 'Not selecting a category right now.' };
      }
      if (state.leaderId !== playerId) {
        return { state, advanceNow: false, error: 'Only the round leader can pick.' };
      }
      if (!state.categoryChoices.includes(action.category)) {
        return { state, advanceNow: false, error: 'Invalid category choice.' };
      }

      state.currentCategory = action.category;
      return { state, advanceNow: true };
    }

    if (action.type === 'SUBMIT_ANSWER') {
      if (state.phase !== 'QUESTION') {
        return { state, advanceNow: false, error: 'Question is not active.' };
      }
      if (state.submissions[playerId]) {
        return { state, advanceNow: false, error: 'You already answered.' };
      }
      const valid = state.options.some((o) => o.id === action.optionId);
      if (!valid) {
        return { state, advanceNow: false, error: 'Invalid answer option.' };
      }

      state.submissions[playerId] = {
        optionId: action.optionId,
        answeredAt: Date.now(),
        pointsEarned: 0,
        isCorrect: false,
      };

      const allAnswered = state.players.every((p) => Boolean(state.submissions[p.id]));
      return { state, advanceNow: allAnswered };
    }

    return { state, advanceNow: false, error: 'Unknown action.' };
  },

  advancePhase(state) {
    if (state.phase === 'CATEGORY_SELECT') {
      const chosen =
        state.categoryChoices.includes(state.currentCategory)
          ? state.currentCategory
          : (state.categoryChoices[0] ?? 'ALL');
      loadQuestionIntoState(state, chosen);
      state.phase = 'QUESTION';
      return { state, phaseDurationMs: QUESTION_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'QUESTION') {
      scoreRound(state);
      state.phase = 'ANSWER_REVEAL';
      return { state, phaseDurationMs: REVEAL_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'ANSWER_REVEAL') {
      if (state.round < state.totalRounds) {
        state.phase = 'ROUND_SCOREBOARD';
        return { state, phaseDurationMs: SCOREBOARD_DURATION_MS, gameOver: false };
      }
      state.phase = 'FINAL_RESULTS';
      return { state, phaseDurationMs: null, gameOver: true };
    }

    if (state.phase === 'ROUND_SCOREBOARD') {
      state.round += 1;

      if (state.categoryMode === 'leader') {
        state.leaderId = pickLeaderId(state);
        state.categoryChoices = pickCategoryChoices(state.usedQuestionIds);
        state.currentCategory = '';
        state.phase = 'CATEGORY_SELECT';
        return { state, phaseDurationMs: CATEGORY_SELECT_DURATION_MS, gameOver: false };
      }

      loadQuestionIntoState(state, state.fixedCategory);
      state.phase = 'QUESTION';
      return { state, phaseDurationMs: QUESTION_DURATION_MS, gameOver: false };
    }

    return { state, phaseDurationMs: null, gameOver: true };
  },

  getHostView(state, phaseEndsAt) {
    const nicknameById = new Map(state.players.map((p) => [p.id, p.nickname]));

    const view: SpeedTriviaHostState = {
      phase: state.phase,
      round: state.round,
      totalRounds: state.totalRounds,
      phaseEndsAt,
      categoryMode: state.categoryMode,
      category: state.currentCategory,
      submittedCount: Object.keys(state.submissions).length,
      totalExpected: state.players.length,
    };

    if (state.phase === 'CATEGORY_SELECT') {
      view.leaderName = state.leaderId ? nicknameById.get(state.leaderId) : undefined;
      view.categoryChoices = state.categoryChoices;
    }

    if (state.phase === 'QUESTION' && state.currentQuestion) {
      view.question = state.currentQuestion.prompt;
      view.imageUrl = state.currentQuestion.imageUrl;
      view.options = state.options.map((o) => ({ id: o.id, text: o.text }));
    }

    if (state.phase === 'ANSWER_REVEAL' && state.currentQuestion) {
      view.question = state.currentQuestion.prompt;
      view.imageUrl = state.currentQuestion.imageUrl;
      const correctOption = state.options.find((o) => o.isCorrect);
      view.reveal = {
        correctOptionId: correctOption?.id ?? '',
        correctAnswer: state.currentQuestion.answer,
        fastestCorrectName: state.fastestCorrectId
          ? (nicknameById.get(state.fastestCorrectId) ?? null)
          : null,
        breakdown: state.options.map((o) => ({
          optionId: o.id,
          text: o.text,
          isCorrect: o.isCorrect,
          pickerNames: Object.entries(state.submissions)
            .filter(([, sub]) => sub.optionId === o.id)
            .map(([pid]) => nicknameById.get(pid) ?? 'Player'),
        })),
      };
    }

    if (state.phase === 'ROUND_SCOREBOARD' || state.phase === 'FINAL_RESULTS') {
      view.scoreboard = getScoreboard(state);
    }

    return view;
  },

  getPlayerView(state, playerId, phaseEndsAt) {
    const nicknameById = new Map(state.players.map((p) => [p.id, p.nickname]));

    const view: SpeedTriviaPlayerState = {
      phase: state.phase,
      round: state.round,
      totalRounds: state.totalRounds,
      phaseEndsAt,
      category: state.currentCategory,
      hasAnswered: Boolean(state.submissions[playerId]),
      myScore: state.scores[playerId] ?? 0,
    };

    if (state.phase === 'CATEGORY_SELECT') {
      view.isCategoryPicker = state.leaderId === playerId;
      view.leaderName = state.leaderId ? nicknameById.get(state.leaderId) : undefined;
      if (view.isCategoryPicker) {
        view.categoryChoices = state.categoryChoices;
      }
    }

    if (state.phase === 'QUESTION' && state.currentQuestion) {
      view.question = state.currentQuestion.prompt;
      view.imageUrl = state.currentQuestion.imageUrl;
      view.options = state.options.map((o) => ({ id: o.id, text: o.text }));
    }

    if (state.phase === 'ANSWER_REVEAL' && state.currentQuestion) {
      const sub = state.submissions[playerId];
      view.lastResult = {
        isCorrect: Boolean(sub?.isCorrect),
        pointsEarned: sub?.pointsEarned ?? 0,
        correctAnswer: state.currentQuestion.answer,
      };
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
