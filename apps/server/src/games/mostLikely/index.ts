import type {
  MostLikelyAction,
  MostLikelyHostState,
  MostLikelyPhase,
  MostLikelyPlayerState,
  MostLikelyScoreEntry,
} from '@game-night/shared';
import { getMostLikelyPrompts } from '../../db/content.js';
import type { GameModule, GamePlayer } from '../types.js';

const DEFAULT_ROUNDS = 5;
const ALLOWED_ROUNDS = new Set([3, 5, 10]);
const VOTING_DURATION_MS = 20_000;
const REVEAL_DURATION_MS = 8_000;
const SCOREBOARD_DURATION_MS = 6_000;
const CONSENSUS_POINTS = 500;
const UNANIMOUS_POINTS = 750;
const SELF_AWARENESS_POINTS = 1000;

interface RoundOutcome {
  winnerIds: Set<string>;
  isUnanimous: boolean;
  pointsByPlayer: Record<string, number>;
  selfBonusByPlayer: Record<string, boolean>;
}

interface MostLikelyState {
  phase: MostLikelyPhase;
  round: number;
  totalRounds: number;
  players: GamePlayer[];
  scores: Record<string, number>;
  prompts: string[];
  votes: Record<string, string>; // voterId -> targetPlayerId
  lastOutcome: RoundOutcome | null;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function scoreRound(state: MostLikelyState): void {
  const voteCounts: Record<string, number> = {};
  for (const p of state.players) {
    voteCounts[p.id] = 0;
  }

  for (const targetId of Object.values(state.votes)) {
    if (voteCounts[targetId] !== undefined) {
      voteCounts[targetId] += 1;
    }
  }

  const totalVotes = Object.keys(state.votes).length;
  const maxVotes = Math.max(0, ...Object.values(voteCounts));
  const winnerIds = new Set<string>();

  if (maxVotes > 0) {
    for (const [playerId, count] of Object.entries(voteCounts)) {
      if (count === maxVotes) {
        winnerIds.add(playerId);
      }
    }
  }

  const isUnanimous =
    totalVotes > 0 && winnerIds.size === 1 && maxVotes === totalVotes;

  const pointsByPlayer: Record<string, number> = {};
  const selfBonusByPlayer: Record<string, boolean> = {};

  for (const [voterId, targetId] of Object.entries(state.votes)) {
    if (!winnerIds.has(targetId)) {
      pointsByPlayer[voterId] = 0;
      selfBonusByPlayer[voterId] = false;
      continue;
    }

    if (voterId === targetId) {
      pointsByPlayer[voterId] = SELF_AWARENESS_POINTS;
      selfBonusByPlayer[voterId] = true;
    } else if (isUnanimous) {
      pointsByPlayer[voterId] = UNANIMOUS_POINTS;
      selfBonusByPlayer[voterId] = false;
    } else {
      pointsByPlayer[voterId] = CONSENSUS_POINTS;
      selfBonusByPlayer[voterId] = false;
    }

    state.scores[voterId] = (state.scores[voterId] ?? 0) + pointsByPlayer[voterId];
  }

  state.lastOutcome = {
    winnerIds,
    isUnanimous,
    pointsByPlayer,
    selfBonusByPlayer,
  };
}

function getScoreboard(state: MostLikelyState): MostLikelyScoreEntry[] {
  return state.players
    .map((p) => ({
      playerId: p.id,
      nickname: p.nickname,
      score: state.scores[p.id] ?? 0,
    }))
    .sort((a, b) => b.score - a.score);
}

export const mostLikelyGame: GameModule<
  MostLikelyState,
  MostLikelyHostState,
  MostLikelyPlayerState,
  MostLikelyAction
> = {
  meta: {
    id: 'most-likely',
    name: 'Most Likely',
    description: 'Vote on who fits the prompt—match the group for points, or own it for 1,000!',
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

    const pool = shuffle(getMostLikelyPrompts(pack));
    const prompts = pool.slice(0, totalRounds);

    const scores: Record<string, number> = {};
    for (const p of players) {
      scores[p.id] = 0;
    }

    const state: MostLikelyState = {
      phase: 'VOTING',
      round: 1,
      totalRounds,
      players,
      scores,
      prompts,
      votes: {},
      lastOutcome: null,
    };

    return { state, phaseDurationMs: VOTING_DURATION_MS };
  },

  handleAction(state, playerId, action) {
    if (action.type !== 'CAST_VOTE') {
      return { state, advanceNow: false, error: 'Unknown action.' };
    }
    if (state.phase !== 'VOTING') {
      return { state, advanceNow: false, error: 'Voting is not open.' };
    }
    if (state.votes[playerId] !== undefined) {
      return { state, advanceNow: false, error: 'You already voted.' };
    }

    const validTarget = state.players.some((p) => p.id === action.targetPlayerId);
    if (!validTarget) {
      return { state, advanceNow: false, error: 'Invalid player selection.' };
    }

    state.votes[playerId] = action.targetPlayerId;
    const allVoted = state.players.every((p) => state.votes[p.id] !== undefined);
    return { state, advanceNow: allVoted };
  },

  advancePhase(state) {
    if (state.phase === 'VOTING') {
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
      state.votes = {};
      state.lastOutcome = null;
      state.phase = 'VOTING';
      return { state, phaseDurationMs: VOTING_DURATION_MS, gameOver: false };
    }

    return { state, phaseDurationMs: null, gameOver: true };
  },

  getHostView(state, phaseEndsAt) {
    const prompt = state.prompts[state.round - 1] ?? '';
    const nicknameById = new Map(state.players.map((p) => [p.id, p.nickname]));

    const view: MostLikelyHostState = {
      phase: state.phase,
      round: state.round,
      totalRounds: state.prompts.length,
      phaseEndsAt,
      prompt,
      submittedCount: Object.keys(state.votes).length,
      totalExpected: state.players.length,
    };

    if (state.phase === 'REVEAL' && state.lastOutcome) {
      const results = state.players
        .map((p) => {
          const voterNames = Object.entries(state.votes)
            .filter(([, targetId]) => targetId === p.id)
            .map(([voterId]) => nicknameById.get(voterId) ?? 'Player');
          return {
            playerId: p.id,
            nickname: p.nickname,
            votes: voterNames.length,
            voterNames,
            isWinner: state.lastOutcome!.winnerIds.has(p.id),
          };
        })
        .sort((a, b) => b.votes - a.votes);

      view.reveal = {
        prompt,
        isUnanimous: state.lastOutcome.isUnanimous,
        results,
      };
    }

    if (state.phase === 'ROUND_SCOREBOARD' || state.phase === 'FINAL_RESULTS') {
      view.scoreboard = getScoreboard(state);
    }

    return view;
  },

  getPlayerView(state, playerId, phaseEndsAt) {
    const prompt = state.prompts[state.round - 1] ?? '';

    const view: MostLikelyPlayerState = {
      phase: state.phase,
      round: state.round,
      totalRounds: state.prompts.length,
      phaseEndsAt,
      prompt,
      candidates: state.players.map((p) => ({ id: p.id, nickname: p.nickname })),
      hasVoted: state.votes[playerId] !== undefined,
      myVoteId: state.votes[playerId],
      myScore: state.scores[playerId] ?? 0,
    };

    if (state.phase === 'REVEAL' && state.lastOutcome) {
      const targetId = state.votes[playerId];
      view.lastResult = {
        pointsEarned: state.lastOutcome.pointsByPlayer[playerId] ?? 0,
        wonSelfBonus: Boolean(state.lastOutcome.selfBonusByPlayer[playerId]),
        isWinnerVote: targetId ? state.lastOutcome.winnerIds.has(targetId) : false,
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
