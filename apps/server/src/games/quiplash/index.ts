import crypto from 'node:crypto';
import type {
  QuiplashAction,
  QuiplashHostState,
  QuiplashPhase,
  QuiplashPlayerState,
  QuiplashScoreEntry,
} from '@game-night/shared';
import { getQuiplashPrompts } from '../../db/content.js';
import type { GameModule, GamePlayer } from '../types.js';

const DEFAULT_ROUNDS = 3;
const ALLOWED_ROUNDS = new Set([3, 5, 10]);
const WRITING_DURATION_MS = 60_000;
const VOTING_DURATION_MS = 25_000;
const REVEAL_DURATION_MS = 8_000;
const SCOREBOARD_DURATION_MS = 8_000;
const MAX_ANSWER_LENGTH = 80;

interface MatchupAnswer {
  id: string;
  authorId: string;
  text: string | null;
}

interface Matchup {
  id: string;
  prompt: string;
  answers: MatchupAnswer[];
  votes: Record<string, string>; // voterId -> answerId
  pointsAwarded: Record<string, number>; // playerId -> points earned in this matchup
}

interface QuiplashState {
  phase: QuiplashPhase;
  round: number;
  totalRounds: number;
  pack: string;
  players: GamePlayer[];
  scores: Record<string, number>;
  usedPrompts: string[];
  matchups: Matchup[];
  matchupIndex: number;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickPrompts(count: number, used: string[], pack: string): string[] {
  const pool = getQuiplashPrompts(pack);
  const available = shuffle(pool.filter((p) => !used.includes(p)));
  if (available.length >= count) {
    return available.slice(0, count);
  }
  const fallback = shuffle(pool);
  return [...available, ...fallback].slice(0, count);
}

function buildRoundMatchups(
  players: GamePlayer[],
  usedPrompts: string[],
  pack: string
): Matchup[] {
  const shuffledPlayers = shuffle(players);
  const count = shuffledPlayers.length;
  const prompts = pickPrompts(count, usedPrompts, pack);

  return prompts.map((prompt, idx) => {
    const p1 = shuffledPlayers[idx];
    const p2 = shuffledPlayers[(idx + 1) % count];
    return {
      id: crypto.randomUUID(),
      prompt,
      answers: [
        { id: crypto.randomUUID(), authorId: p1.id, text: null },
        { id: crypto.randomUUID(), authorId: p2.id, text: null },
      ],
      votes: {},
      pointsAwarded: {},
    };
  });
}

function getEligibleVoterIds(players: GamePlayer[], matchup: Matchup): string[] {
  // In 3+ player games, authors cannot vote on their own matchup.
  // In 2-player games, both players are authors, so allow both to vote for testing/fun.
  if (players.length <= 2) {
    return players.map((p) => p.id);
  }
  const authorIds = new Set(matchup.answers.map((a) => a.authorId));
  return players.filter((p) => !authorIds.has(p.id)).map((p) => p.id);
}

function scoreMatchup(state: QuiplashState, matchup: Matchup): void {
  const voteCounts: Record<string, number> = {};
  for (const ans of matchup.answers) {
    voteCounts[ans.id] = 0;
  }
  for (const answerId of Object.values(matchup.votes)) {
    if (voteCounts[answerId] !== undefined) {
      voteCounts[answerId] += 1;
    }
  }

  const totalVotes = Object.values(voteCounts).reduce((sum, n) => sum + n, 0);
  const pointsPerVote = 100 * state.round;
  const quiplashBonus = 100 * state.round;

  for (const ans of matchup.answers) {
    const votes = voteCounts[ans.id] ?? 0;
    const isQuiplash = totalVotes > 0 && votes === totalVotes;
    const earned = votes * pointsPerVote + (isQuiplash ? quiplashBonus : 0);
    matchup.pointsAwarded[ans.authorId] = earned;
    state.scores[ans.authorId] = (state.scores[ans.authorId] ?? 0) + earned;
  }
}

function getScoreboard(state: QuiplashState): QuiplashScoreEntry[] {
  return state.players
    .map((p) => ({
      playerId: p.id,
      nickname: p.nickname,
      score: state.scores[p.id] ?? 0,
    }))
    .sort((a, b) => b.score - a.score);
}

export const quiplashGame: GameModule<
  QuiplashState,
  QuiplashHostState,
  QuiplashPlayerState,
  QuiplashAction
> = {
  meta: {
    id: 'quiplash',
    name: 'Quip Clash',
    description: 'Write funny answers to prompts and vote for your favorites.',
    minPlayers: 2,
    maxPlayers: 12,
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

    const scores: Record<string, number> = {};
    for (const p of players) {
      scores[p.id] = 0;
    }
    const matchups = buildRoundMatchups(players, [], pack);
    const state: QuiplashState = {
      phase: 'PROMPT_WRITING',
      round: 1,
      totalRounds,
      pack,
      players,
      scores,
      usedPrompts: matchups.map((m) => m.prompt),
      matchups,
      matchupIndex: 0,
    };

    return { state, phaseDurationMs: WRITING_DURATION_MS };
  },

  handleAction(state, playerId, action) {
    if (action.type === 'SUBMIT_ANSWER') {
      if (state.phase !== 'PROMPT_WRITING') {
        return { state, advanceNow: false, error: 'Not currently accepting answers.' };
      }

      const matchup = state.matchups.find((m) => m.id === action.promptId);
      const answerSlot = matchup?.answers.find((a) => a.authorId === playerId);
      if (!answerSlot) {
        return { state, advanceNow: false, error: 'Prompt not assigned to you.' };
      }
      if (answerSlot.text !== null) {
        return { state, advanceNow: false, error: 'Already submitted for this prompt.' };
      }

      const cleaned = action.text.trim().slice(0, MAX_ANSWER_LENGTH);
      if (!cleaned) {
        return { state, advanceNow: false, error: 'Answer cannot be empty.' };
      }

      answerSlot.text = cleaned;

      const allSubmitted = state.matchups.every((m) =>
        m.answers.every((a) => a.text !== null)
      );
      return { state, advanceNow: allSubmitted };
    }

    if (action.type === 'CAST_VOTE') {
      if (state.phase !== 'VOTING') {
        return { state, advanceNow: false, error: 'Voting is not open.' };
      }

      const matchup = state.matchups[state.matchupIndex];
      if (!matchup || matchup.id !== action.matchupId) {
        return { state, advanceNow: false, error: 'Invalid matchup.' };
      }

      const eligible = getEligibleVoterIds(state.players, matchup);
      if (!eligible.includes(playerId)) {
        return { state, advanceNow: false, error: 'You cannot vote on your own prompt.' };
      }
      if (matchup.votes[playerId]) {
        return { state, advanceNow: false, error: 'You already voted.' };
      }

      const validAnswer = matchup.answers.some((a) => a.id === action.answerId);
      if (!validAnswer) {
        return { state, advanceNow: false, error: 'Invalid answer option.' };
      }

      matchup.votes[playerId] = action.answerId;

      const allVoted = eligible.every((id) => Boolean(matchup.votes[id]));
      return { state, advanceNow: allVoted };
    }

    return { state, advanceNow: false, error: 'Unknown action.' };
  },

  advancePhase(state) {
    if (state.phase === 'PROMPT_WRITING') {
      for (const m of state.matchups) {
        for (const a of m.answers) {
          if (a.text === null) {
            a.text = '(No answer)';
          }
        }
      }
      state.phase = 'VOTING';
      state.matchupIndex = 0;
      return { state, phaseDurationMs: VOTING_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'VOTING') {
      const matchup = state.matchups[state.matchupIndex];
      if (matchup) {
        scoreMatchup(state, matchup);
      }
      state.phase = 'MATCHUP_REVEAL';
      return { state, phaseDurationMs: REVEAL_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'MATCHUP_REVEAL') {
      if (state.matchupIndex + 1 < state.matchups.length) {
        state.matchupIndex += 1;
        state.phase = 'VOTING';
        return { state, phaseDurationMs: VOTING_DURATION_MS, gameOver: false };
      }

      if (state.round < state.totalRounds) {
        state.phase = 'ROUND_SCOREBOARD';
        return { state, phaseDurationMs: SCOREBOARD_DURATION_MS, gameOver: false };
      }

      state.phase = 'FINAL_RESULTS';
      return { state, phaseDurationMs: null, gameOver: true };
    }

    if (state.phase === 'ROUND_SCOREBOARD') {
      state.round += 1;
      const nextMatchups = buildRoundMatchups(state.players, state.usedPrompts, state.pack);
      state.usedPrompts.push(...nextMatchups.map((m) => m.prompt));
      state.matchups = nextMatchups;
      state.matchupIndex = 0;
      state.phase = 'PROMPT_WRITING';
      return { state, phaseDurationMs: WRITING_DURATION_MS, gameOver: false };
    }

    return { state, phaseDurationMs: null, gameOver: true };
  },

  getHostView(state, phaseEndsAt) {
    const nicknameById = new Map(state.players.map((p) => [p.id, p.nickname]));
    const matchup = state.matchups[state.matchupIndex];

    let submittedCount = 0;
    let totalExpected = 0;

    if (state.phase === 'PROMPT_WRITING') {
      totalExpected = state.matchups.reduce((sum, m) => sum + m.answers.length, 0);
      submittedCount = state.matchups.reduce(
        (sum, m) => sum + m.answers.filter((a) => a.text !== null).length,
        0
      );
    } else if (state.phase === 'VOTING' && matchup) {
      const eligible = getEligibleVoterIds(state.players, matchup);
      totalExpected = eligible.length;
      submittedCount = eligible.filter((id) => Boolean(matchup.votes[id])).length;
    }

    const base: QuiplashHostState = {
      phase: state.phase,
      round: state.round,
      totalRounds: state.totalRounds,
      phaseEndsAt,
      submittedCount,
      totalExpected,
      matchupIndex: state.matchupIndex,
      totalMatchups: state.matchups.length,
    };

    if (state.phase === 'VOTING' && matchup) {
      base.currentMatchup = {
        prompt: matchup.prompt,
        answers: matchup.answers.map((a) => ({ id: a.id, text: a.text ?? '(No answer)' })),
      };
    }

    if (state.phase === 'MATCHUP_REVEAL' && matchup) {
      const totalVotes = Object.keys(matchup.votes).length;
      base.revealMatchup = {
        prompt: matchup.prompt,
        answers: matchup.answers.map((a) => {
          const voterNames = Object.entries(matchup.votes)
            .filter(([, ansId]) => ansId === a.id)
            .map(([voterId]) => nicknameById.get(voterId) ?? 'Player');
          const votes = voterNames.length;
          return {
            id: a.id,
            text: a.text ?? '(No answer)',
            authorName: nicknameById.get(a.authorId) ?? 'Player',
            votes,
            voterNames,
            pointsEarned: matchup.pointsAwarded[a.authorId] ?? 0,
            isQuiplash: totalVotes > 0 && votes === totalVotes,
          };
        }),
      };
    }

    if (state.phase === 'ROUND_SCOREBOARD' || state.phase === 'FINAL_RESULTS') {
      base.scoreboard = getScoreboard(state);
    }

    return base;
  },

  getPlayerView(state, playerId, phaseEndsAt) {
    const matchup = state.matchups[state.matchupIndex];
    const view: QuiplashPlayerState = {
      phase: state.phase,
      round: state.round,
      totalRounds: state.totalRounds,
      phaseEndsAt,
      myScore: state.scores[playerId] ?? 0,
    };

    if (state.phase === 'PROMPT_WRITING') {
      view.assignedPrompts = state.matchups
        .filter((m) => m.answers.some((a) => a.authorId === playerId))
        .map((m) => {
          const mine = m.answers.find((a) => a.authorId === playerId)!;
          return {
            promptId: m.id,
            prompt: m.prompt,
            submitted: mine.text !== null,
          };
        });
    }

    if (state.phase === 'VOTING' && matchup) {
      const eligible = getEligibleVoterIds(state.players, matchup);
      view.votingMatchup = {
        matchupId: matchup.id,
        prompt: matchup.prompt,
        options: matchup.answers.map((a) => ({
          id: a.id,
          text: a.text ?? '(No answer)',
        })),
        canVote: eligible.includes(playerId),
        hasVoted: Boolean(matchup.votes[playerId]),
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
