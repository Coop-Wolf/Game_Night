import crypto from 'node:crypto';
import type {
  FibbageAction,
  FibbageHostState,
  FibbagePhase,
  FibbagePlayerState,
  FibbageScoreEntry,
} from '@game-night/shared';
import { getFibbageQuestions, type FibbageQuestionItem } from '../../db/content.js';
import type { GameModule, GamePlayer } from '../types.js';

const DEFAULT_ROUNDS = 5;
const ALLOWED_ROUNDS = new Set([3, 5, 10]);
const SUBMIT_LIE_DURATION_MS = 45_000;
const PICK_ANSWER_DURATION_MS = 25_000;
const REVEAL_DURATION_MS = 10_000;
const SCOREBOARD_DURATION_MS = 6_000;
const MAX_LIE_LENGTH = 60;
const TRUTH_POINTS = 1000;
const FOOLED_PLAYER_POINTS = 500;

interface InternalOption {
  id: string;
  text: string;
  isTruth: boolean;
  authorId: string | null;
}

interface FibbageState {
  phase: FibbagePhase;
  round: number;
  players: GamePlayer[];
  scores: Record<string, number>;
  questions: FibbageQuestionItem[];
  lies: Record<string, string>; // playerId -> lie text
  options: InternalOption[];
  picks: Record<string, string>; // playerId -> optionId
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/^(a|an|the)\s+/i, '')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ');
}

function isTruthMatch(input: string, question: FibbageQuestionItem): boolean {
  const normalized = normalizeText(input);
  if (!normalized) return false;

  const accepted = [question.answer, ...question.alternateAnswers];
  return accepted.some((ans) => normalizeText(ans) === normalized);
}

function buildOptionsForRound(
  question: FibbageQuestionItem,
  lies: Record<string, string>
): InternalOption[] {
  const options: InternalOption[] = [
    {
      id: crypto.randomUUID(),
      text: question.answer,
      isTruth: true,
      authorId: null,
    },
  ];

  const usedNormalized = new Set<string>([normalizeText(question.answer)]);

  for (const [playerId, text] of Object.entries(lies)) {
    usedNormalized.add(normalizeText(text));
    options.push({
      id: crypto.randomUUID(),
      text,
      isTruth: false,
      authorId: playerId,
    });
  }

  // Ensure at least 5 total options so every player sees >= 4 choices
  // even after their own lie is hidden.
  const MIN_TOTAL_OPTIONS = 5;
  for (const decoy of shuffle(question.decoys)) {
    if (options.length >= MIN_TOTAL_OPTIONS) break;
    const norm = normalizeText(decoy);
    if (!norm || usedNormalized.has(norm) || isTruthMatch(decoy, question)) {
      continue;
    }
    usedNormalized.add(norm);
    options.push({
      id: crypto.randomUUID(),
      text: decoy,
      isTruth: false,
      authorId: null,
    });
  }

  return shuffle(options);
}

function scoreRound(state: FibbageState): void {
  const optionById = new Map(state.options.map((o) => [o.id, o]));

  for (const [pickerId, optionId] of Object.entries(state.picks)) {
    const chosen = optionById.get(optionId);
    if (!chosen) continue;

    if (chosen.isTruth) {
      state.scores[pickerId] = (state.scores[pickerId] ?? 0) + TRUTH_POINTS;
    } else if (chosen.authorId && chosen.authorId !== pickerId) {
      state.scores[chosen.authorId] =
        (state.scores[chosen.authorId] ?? 0) + FOOLED_PLAYER_POINTS;
    }
  }
}

function getScoreboard(state: FibbageState): FibbageScoreEntry[] {
  return state.players
    .map((p) => ({
      playerId: p.id,
      nickname: p.nickname,
      score: state.scores[p.id] ?? 0,
    }))
    .sort((a, b) => b.score - a.score);
}

export const fibbageGame: GameModule<
  FibbageState,
  FibbageHostState,
  FibbagePlayerState,
  FibbageAction
> = {
  meta: {
    id: 'fibbage',
    name: 'Fib & Seek',
    description: 'Write convincing lies to trivia questions and spot the real truth.',
    minPlayers: 2,
    maxPlayers: 12,
  },

  init(players, options) {
    const requested = options?.totalRounds;
    const totalRounds =
      requested && ALLOWED_ROUNDS.has(requested) ? requested : DEFAULT_ROUNDS;

    const pool = shuffle(getFibbageQuestions());
    const questions = pool.slice(0, totalRounds);
    const scores: Record<string, number> = {};
    for (const p of players) {
      scores[p.id] = 0;
    }

    const state: FibbageState = {
      phase: 'SUBMIT_LIE',
      round: 1,
      players,
      scores,
      questions,
      lies: {},
      options: [],
      picks: {},
    };

    return { state, phaseDurationMs: SUBMIT_LIE_DURATION_MS };
  },

  handleAction(state, playerId, action) {
    const currentQuestion = state.questions[state.round - 1];
    if (!currentQuestion) {
      return { state, advanceNow: false, error: 'Question missing.' };
    }

    if (action.type === 'SUBMIT_LIE') {
      if (state.phase !== 'SUBMIT_LIE') {
        return { state, advanceNow: false, error: 'Not accepting lies right now.' };
      }
      if (state.lies[playerId] !== undefined) {
        return { state, advanceNow: false, error: 'You already submitted a lie.' };
      }

      const cleaned = action.text.trim().slice(0, MAX_LIE_LENGTH);
      if (!cleaned) {
        return { state, advanceNow: false, error: 'Your lie cannot be empty.' };
      }

      if (isTruthMatch(cleaned, currentQuestion)) {
        return {
          state,
          advanceNow: false,
          error: 'Whoa—that is the real answer! Enter a fake answer instead.',
        };
      }

      const normalizedLie = normalizeText(cleaned);
      const duplicateLie = Object.values(state.lies).some(
        (existing) => normalizeText(existing) === normalizedLie
      );
      if (duplicateLie) {
        return {
          state,
          advanceNow: false,
          error: 'Someone already submitted that lie. Try another!',
        };
      }

      state.lies[playerId] = cleaned;
      const allSubmitted = state.players.every((p) => state.lies[p.id] !== undefined);
      return { state, advanceNow: allSubmitted };
    }

    if (action.type === 'PICK_ANSWER') {
      if (state.phase !== 'PICK_ANSWER') {
        return { state, advanceNow: false, error: 'Picking is not open.' };
      }
      if (state.picks[playerId] !== undefined) {
        return { state, advanceNow: false, error: 'You already picked an answer.' };
      }

      const chosen = state.options.find((o) => o.id === action.optionId);
      if (!chosen) {
        return { state, advanceNow: false, error: 'Invalid option.' };
      }
      if (chosen.authorId === playerId) {
        return { state, advanceNow: false, error: 'You cannot pick your own lie.' };
      }

      state.picks[playerId] = chosen.id;
      const allPicked = state.players.every((p) => state.picks[p.id] !== undefined);
      return { state, advanceNow: allPicked };
    }

    return { state, advanceNow: false, error: 'Unknown action.' };
  },

  advancePhase(state) {
    const currentQuestion = state.questions[state.round - 1];

    if (state.phase === 'SUBMIT_LIE') {
      state.options = currentQuestion
        ? buildOptionsForRound(currentQuestion, state.lies)
        : [];
      state.picks = {};
      state.phase = 'PICK_ANSWER';
      return { state, phaseDurationMs: PICK_ANSWER_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'PICK_ANSWER') {
      scoreRound(state);
      state.phase = 'REVEAL_TRUTH';
      return { state, phaseDurationMs: REVEAL_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'REVEAL_TRUTH') {
      if (state.round < state.questions.length) {
        state.phase = 'ROUND_SCOREBOARD';
        return { state, phaseDurationMs: SCOREBOARD_DURATION_MS, gameOver: false };
      }
      state.phase = 'FINAL_RESULTS';
      return { state, phaseDurationMs: null, gameOver: true };
    }

    if (state.phase === 'ROUND_SCOREBOARD') {
      state.round += 1;
      state.lies = {};
      state.options = [];
      state.picks = {};
      state.phase = 'SUBMIT_LIE';
      return { state, phaseDurationMs: SUBMIT_LIE_DURATION_MS, gameOver: false };
    }

    return { state, phaseDurationMs: null, gameOver: true };
  },

  getHostView(state, phaseEndsAt) {
    const currentQuestion = state.questions[state.round - 1];
    const nicknameById = new Map(state.players.map((p) => [p.id, p.nickname]));

    let submittedCount = 0;
    const totalExpected = state.players.length;
    if (state.phase === 'SUBMIT_LIE') {
      submittedCount = Object.keys(state.lies).length;
    } else if (state.phase === 'PICK_ANSWER') {
      submittedCount = Object.keys(state.picks).length;
    }

    const view: FibbageHostState = {
      phase: state.phase,
      round: state.round,
      totalRounds: state.questions.length,
      phaseEndsAt,
      category: currentQuestion?.category ?? 'Trivia',
      prompt: currentQuestion?.prompt ?? '',
      submittedCount,
      totalExpected,
    };

    if (state.phase === 'PICK_ANSWER') {
      view.options = state.options.map((o) => ({ id: o.id, text: o.text }));
    }

    if (state.phase === 'REVEAL_TRUTH' && currentQuestion) {
      view.reveal = {
        truth: currentQuestion.answer,
        options: state.options.map((o) => ({
          id: o.id,
          text: o.text,
          isTruth: o.isTruth,
          authorName: o.isTruth
            ? null
            : o.authorId
              ? (nicknameById.get(o.authorId) ?? 'Player')
              : 'House',
          pickerNames: Object.entries(state.picks)
            .filter(([, pickedId]) => pickedId === o.id)
            .map(([pickerId]) => nicknameById.get(pickerId) ?? 'Player'),
        })),
      };
    }

    if (state.phase === 'ROUND_SCOREBOARD' || state.phase === 'FINAL_RESULTS') {
      view.scoreboard = getScoreboard(state);
    }

    return view;
  },

  getPlayerView(state, playerId, phaseEndsAt) {
    const currentQuestion = state.questions[state.round - 1];

    const view: FibbagePlayerState = {
      phase: state.phase,
      round: state.round,
      totalRounds: state.questions.length,
      phaseEndsAt,
      category: currentQuestion?.category ?? 'Trivia',
      prompt: currentQuestion?.prompt ?? '',
      hasSubmittedLie: state.lies[playerId] !== undefined,
      hasPicked: state.picks[playerId] !== undefined,
      myScore: state.scores[playerId] ?? 0,
    };

    if (state.phase === 'PICK_ANSWER') {
      view.options = state.options
        .filter((o) => o.authorId !== playerId)
        .map((o) => ({ id: o.id, text: o.text }));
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
