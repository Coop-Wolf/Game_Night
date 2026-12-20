import crypto from 'node:crypto';
import type {
  TextMeBackAction,
  TextMeBackHostState,
  TextMeBackMatchupReveal,
  TextMeBackPhase,
  TextMeBackPlayerState,
  TextMeBackRoundWinner,
  TextMeBackScoreEntry,
  TextMeBackTransitionInfo,
} from '@game-night/shared';
import { getTextMeBackPrompts } from '../../db/content.js';
import type { TextMeBackPromptItem } from './prompts.js';
import type { GameModule, GamePlayer, GameStartOptions } from '../types.js';

const DEFAULT_ROUNDS = 3;
const ALLOWED_ROUNDS = new Set([3, 5, 10]);

const WRITING_DURATION_MS = 90_000;
const VOTING_DURATION_MS = 20_000;
const TRANSITION_DURATION_MS = 3_000;
const TAPBACK_STEP_MS = 500;
const REVEAL_HOLD_MS = 3_000;
const REVEAL_EXIT_MS = 1_500;
const ROUND_WINNER_DURATION_MS = 7_000;
const SCOREBOARD_DURATION_MS = 7_000;

const MAX_REPLY_LENGTH = 140;
const MATCHUP_WIN_POINTS = 50;
const ROUND_WIN_POINTS = 500;

const VOTING_TRANSITION_SUBTITLES: string[] = [
  'Time to see who actually has a funny comeback.',
  'Winner stays on. Loser gets left on read.',
  'Vote for the text you’d actually send at 2 AM.',
  'Two replies enter the group chat. Only one survives.',
  'No mercy—pick the funniest response!',
  'Brace yourself for what your friends just typed.',
  'Somebody panicked and hit send. Let’s find out who.',
  'May the best group-chat menace win.',
];

const NEXT_ROUND_TRANSITION_SUBTITLES: string[] = [
  'New incoming text dropping! Thumbs ready.',
  'Round {nextRound}: Fresh drama, worse replies.',
  'Clear the chat—another wild text just landed.',
  'Round {nextRound}: Time for a comeback arc.',
  'New contact, new chaos. Don’t leave them on read!',
  'Round {nextRound} starts now. Make it unhinged.',
];

const FINAL_TRANSITION_SUBTITLES: string[] = [
  'The group chat has spoken. Time for the finale!',
  'Final scores are locked. Let’s crown the champion!',
  'Every text has been judged. Who takes the crown?',
];

interface SubmittedReply {
  id: string;
  authorId: string;
  text: string;
  matchupWins: number;
}

interface TextMeBackState {
  phase: TextMeBackPhase;
  nextPhaseAfterTransition: TextMeBackPhase | null;
  phaseDurationMs: number | null;
  transition: TextMeBackTransitionInfo | null;
  subtitleBag: Record<string, string[]>;
  round: number;
  totalRounds: number;
  pack: string;
  players: GamePlayer[];
  scores: Record<string, number>;
  usedPromptTexts: string[];
  currentPrompt: TextMeBackPromptItem;
  submissions: Record<string, SubmittedReply>;
  champion: SubmittedReply | null;
  challenger: SubmittedReply | null;
  challengerQueue: SubmittedReply[];
  matchupId: string;
  matchupIndex: number;
  votes: Record<string, string>; // voterId -> replyId
  revealMatchup: TextMeBackMatchupReveal | null;
  roundWinner: TextMeBackRoundWinner | null;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function drawPrompt(
  pack: string,
  usedTexts: string[]
): { prompt: TextMeBackPromptItem; nextUsed: string[] } {
  const pool = getTextMeBackPrompts(pack);
  const usedSet = new Set(usedTexts);
  const fresh = pool.filter((p) => !usedSet.has(p.text));
  const source = fresh.length > 0 ? fresh : pool;
  const pick = source[Math.floor(Math.random() * source.length)] ?? {
    contact: 'Unknown Number',
    text: 'Wait… did you actually just send that?!',
  };
  const nextUsed = fresh.length > 0 ? [...usedTexts, pick.text] : [pick.text];
  return { prompt: pick, nextUsed };
}

function drawSubtitle(
  state: TextMeBackState,
  key: string,
  pool: string[],
  vars?: Record<string, string | number>
): string {
  let bag = state.subtitleBag[key];
  if (!bag || bag.length === 0) {
    bag = shuffle(pool);
  }
  const [picked, ...rest] = bag;
  state.subtitleBag[key] = rest;
  let text = picked ?? pool[0] ?? '';
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}

function startTransition(
  state: TextMeBackState,
  nextPhase: TextMeBackPhase,
  info: TextMeBackTransitionInfo
): { phaseChangedTo: TextMeBackPhase; nextTimerMs: number } {
  state.phase = 'TRANSITION';
  state.nextPhaseAfterTransition = nextPhase;
  state.transition = info;
  state.phaseDurationMs = TRANSITION_DURATION_MS;
  return { phaseChangedTo: 'TRANSITION', nextTimerMs: TRANSITION_DURATION_MS };
}

function beginRoundWriting(
  state: TextMeBackState,
  round: number
): { phaseChangedTo: TextMeBackPhase; nextTimerMs: number } {
  const { prompt, nextUsed } = drawPrompt(state.pack, state.usedPromptTexts);
  state.round = round;
  state.usedPromptTexts = nextUsed;
  state.currentPrompt = prompt;
  state.submissions = {};
  state.champion = null;
  state.challenger = null;
  state.challengerQueue = [];
  state.matchupId = '';
  state.matchupIndex = 0;
  state.votes = {};
  state.revealMatchup = null;
  state.roundWinner = null;
  state.transition = null;
  state.nextPhaseAfterTransition = null;
  state.phase = 'WRITING';
  state.phaseDurationMs = WRITING_DURATION_MS;
  return { phaseChangedTo: 'WRITING', nextTimerMs: WRITING_DURATION_MS };
}

function beginNextMatchup(state: TextMeBackState): {
  phaseChangedTo: TextMeBackPhase;
  nextTimerMs: number | null;
} {
  if (!state.champion || state.challengerQueue.length === 0) {
    return finalizeRoundWinner(state);
  }
  state.challenger = state.challengerQueue.shift() ?? null;
  if (!state.challenger) {
    return finalizeRoundWinner(state);
  }
  state.matchupIndex += 1;
  state.matchupId = crypto.randomUUID();
  state.votes = {};
  state.revealMatchup = null;
  state.phase = 'VOTING';
  state.phaseDurationMs = VOTING_DURATION_MS;
  return { phaseChangedTo: 'VOTING', nextTimerMs: VOTING_DURATION_MS };
}

function finalizeRoundWinner(state: TextMeBackState): {
  phaseChangedTo: TextMeBackPhase;
  nextTimerMs: number;
} {
  if (state.champion) {
    const author = state.players.find((p) => p.id === state.champion!.authorId);
    state.scores[state.champion.authorId] =
      (state.scores[state.champion.authorId] ?? 0) + ROUND_WIN_POINTS;
    state.roundWinner = {
      replyId: state.champion.id,
      text: state.champion.text,
      authorId: state.champion.authorId,
      authorName: author?.nickname ?? 'Unknown',
      matchupWins: state.champion.matchupWins,
      roundPoints: ROUND_WIN_POINTS,
    };
  } else {
    state.roundWinner = null;
  }

  state.phase = 'ROUND_WINNER';
  state.phaseDurationMs = ROUND_WINNER_DURATION_MS;
  return { phaseChangedTo: 'ROUND_WINNER', nextTimerMs: ROUND_WINNER_DURATION_MS };
}

function getEligibleVoters(state: TextMeBackState): GamePlayer[] {
  if (!state.champion || !state.challenger) return [];
  const excluded = new Set([state.champion.authorId, state.challenger.authorId]);
  return state.players.filter((p) => !excluded.has(p.id));
}

function buildScoreboard(state: TextMeBackState): TextMeBackScoreEntry[] {
  return [...state.players]
    .map((p) => ({
      playerId: p.id,
      nickname: p.nickname,
      score: state.scores[p.id] ?? 0,
    }))
    .sort((a, b) => b.score - a.score);
}

export const textMeBackGame: GameModule<
  TextMeBackState,
  TextMeBackHostState,
  TextMeBackPlayerState,
  TextMeBackAction
> = {
  meta: {
    id: 'text-me-back',
    name: 'Text Me Back',
    description:
      'Reply to wild incoming texts, then survive a winner-stays-on iMessage voting tournament.',
    minPlayers: 4,
    maxPlayers: 12,
    roundOptions: [3, 5, 10],
    packs: [
      { id: 'base', label: 'Standard' },
      { id: 'adults', label: 'Adults' },
    ],
  },

  init(players: GamePlayer[], options?: GameStartOptions) {
    const requestedRounds = options?.totalRounds ?? DEFAULT_ROUNDS;
    const totalRounds = ALLOWED_ROUNDS.has(requestedRounds)
      ? requestedRounds
      : DEFAULT_ROUNDS;
    const pack = options?.pack === 'adults' ? 'adults' : 'base';

    const scores: Record<string, number> = {};
    for (const p of players) scores[p.id] = 0;

    const { prompt, nextUsed } = drawPrompt(pack, []);

    const state: TextMeBackState = {
      phase: 'WRITING',
      nextPhaseAfterTransition: null,
      phaseDurationMs: WRITING_DURATION_MS,
      transition: null,
      subtitleBag: {},
      round: 1,
      totalRounds,
      pack,
      players: [...players],
      scores,
      usedPromptTexts: nextUsed,
      currentPrompt: prompt,
      submissions: {},
      champion: null,
      challenger: null,
      challengerQueue: [],
      matchupId: '',
      matchupIndex: 0,
      votes: {},
      revealMatchup: null,
      roundWinner: null,
    };

    return { state, phaseDurationMs: WRITING_DURATION_MS };
  },

  handleAction(state, playerId, action) {
    if (action.type === 'SUBMIT_REPLY') {
      if (state.phase !== 'WRITING') {
        return { state, advanceNow: false, error: 'Replies are closed right now.' };
      }
      if (state.submissions[playerId]) {
        return { state, advanceNow: false, error: 'You already sent your reply!' };
      }
      const trimmed = action.text.trim().slice(0, MAX_REPLY_LENGTH);
      if (!trimmed) {
        return { state, advanceNow: false, error: 'Type a reply before sending.' };
      }

      state.submissions[playerId] = {
        id: crypto.randomUUID(),
        authorId: playerId,
        text: trimmed,
        matchupWins: 0,
      };

      const allSubmitted = Object.keys(state.submissions).length >= state.players.length;
      return { state, advanceNow: allSubmitted };
    }

    if (action.type === 'CAST_VOTE') {
      if (state.phase !== 'VOTING' || !state.champion || !state.challenger) {
        return { state, advanceNow: false, error: 'Voting is not open right now.' };
      }
      if (action.matchupId !== state.matchupId) {
        return { state, advanceNow: false, error: 'This matchup has already ended.' };
      }
      if (
        playerId === state.champion.authorId ||
        playerId === state.challenger.authorId
      ) {
        return { state, advanceNow: false, error: 'You cannot vote on your own reply.' };
      }
      if (state.votes[playerId]) {
        return { state, advanceNow: false, error: 'You already voted in this matchup.' };
      }
      if (
        action.replyId !== state.champion.id &&
        action.replyId !== state.challenger.id
      ) {
        return { state, advanceNow: false, error: 'Invalid reply selected.' };
      }

      state.votes[playerId] = action.replyId;

      const eligible = getEligibleVoters(state);
      const votesCount = eligible.filter((p) => Boolean(state.votes[p.id])).length;
      return { state, advanceNow: votesCount >= eligible.length };
    }

    return { state, advanceNow: false, error: 'Unknown action.' };
  },

  advancePhase(state) {
    const wrap = (res: { phaseChangedTo: TextMeBackPhase; nextTimerMs: number | null }) => ({
      state,
      phaseDurationMs: res.nextTimerMs,
      gameOver: res.phaseChangedTo === 'FINAL_RESULTS',
    });

    if (state.phase === 'WRITING') {
      const submittedList = shuffle(Object.values(state.submissions));
      if (submittedList.length === 0) {
        state.roundWinner = null;
        if (state.round >= state.totalRounds) {
          state.phase = 'FINAL_RESULTS';
          state.phaseDurationMs = null;
          return { state, phaseDurationMs: null, gameOver: true };
        }
        state.phase = 'ROUND_SCOREBOARD';
        state.phaseDurationMs = SCOREBOARD_DURATION_MS;
        return { state, phaseDurationMs: SCOREBOARD_DURATION_MS, gameOver: false };
      }

      if (submittedList.length === 1) {
        state.champion = submittedList[0] ?? null;
        return wrap(finalizeRoundWinner(state));
      }

      state.champion = submittedList[0] ?? null;
      state.challengerQueue = submittedList.slice(1);
      state.matchupIndex = 0;

      return wrap(
        startTransition(state, 'VOTING', {
          eyebrow: 'Up Next',
          headline: 'Group Chat Showdown',
          subtitle: drawSubtitle(state, 'voting', VOTING_TRANSITION_SUBTITLES),
        })
      );
    }

    if (state.phase === 'TRANSITION') {
      const target = state.nextPhaseAfterTransition;
      state.nextPhaseAfterTransition = null;
      state.transition = null;

      if (target === 'VOTING') {
        return wrap(beginNextMatchup(state));
      }

      if (target === 'ROUND_SCOREBOARD') {
        state.phase = 'ROUND_SCOREBOARD';
        state.phaseDurationMs = SCOREBOARD_DURATION_MS;
        return { state, phaseDurationMs: SCOREBOARD_DURATION_MS, gameOver: false };
      }

      if (target === 'FINAL_RESULTS') {
        state.phase = 'FINAL_RESULTS';
        state.phaseDurationMs = null;
        return { state, phaseDurationMs: null, gameOver: true };
      }

      if (target === 'WRITING') {
        return wrap(beginRoundWriting(state, state.round + 1));
      }
    }

    if (state.phase === 'VOTING') {
      if (!state.champion || !state.challenger) {
        return wrap(finalizeRoundWinner(state));
      }

      const replyA = state.champion;
      const replyB = state.challenger;

      let votesA = 0;
      let votesB = 0;
      for (const voteReplyId of Object.values(state.votes)) {
        if (voteReplyId === replyA.id) votesA += 1;
        else if (voteReplyId === replyB.id) votesB += 1;
      }

      let winner: SubmittedReply;
      let loser: SubmittedReply;
      let isTie = false;
      let reQueuedLoser = false;

      if (votesA > votesB) {
        winner = replyA;
        loser = replyB;
      } else if (votesB > votesA) {
        winner = replyB;
        loser = replyA;
      } else {
        isTie = true;
        const pickA = Math.random() < 0.5;
        winner = pickA ? replyA : replyB;
        loser = pickA ? replyB : replyA;
        if (state.challengerQueue.length > 0) {
          state.challengerQueue.push(loser);
          reQueuedLoser = true;
        }
      }

      winner.matchupWins += 1;
      state.scores[winner.authorId] =
        (state.scores[winner.authorId] ?? 0) + MATCHUP_WIN_POINTS;
      state.champion = winner;

      const maxVotes = Math.max(votesA, votesB);
      const tapbackDurationMs = maxVotes * TAPBACK_STEP_MS;
      const revealDurationMs = tapbackDurationMs + REVEAL_HOLD_MS + REVEAL_EXIT_MS;

      state.revealMatchup = {
        matchupId: state.matchupId,
        replyA: { id: replyA.id, text: replyA.text },
        replyB: { id: replyB.id, text: replyB.text },
        votesA,
        votesB,
        winnerId: winner.id,
        loserId: loser.id,
        isTie,
        reQueuedLoser,
        tapbackDurationMs,
      };

      state.phase = 'MATCHUP_REVEAL';
      state.phaseDurationMs = revealDurationMs;
      return { state, phaseDurationMs: revealDurationMs, gameOver: false };
    }

    if (state.phase === 'MATCHUP_REVEAL') {
      state.revealMatchup = null;
      return wrap(beginNextMatchup(state));
    }

    if (state.phase === 'ROUND_WINNER') {
      if (state.round >= state.totalRounds) {
        return wrap(
          startTransition(state, 'FINAL_RESULTS', {
            eyebrow: 'Final Results',
            headline: 'Game Over!',
            subtitle: drawSubtitle(state, 'final', FINAL_TRANSITION_SUBTITLES),
          })
        );
      }

      return wrap(
        startTransition(state, 'ROUND_SCOREBOARD', {
          eyebrow: 'Standings',
          headline: `Round ${state.round} Complete`,
          subtitle: 'Let’s see who owns the group chat so far.',
        })
      );
    }

    if (state.phase === 'ROUND_SCOREBOARD') {
      if (state.round >= state.totalRounds) {
        state.phase = 'FINAL_RESULTS';
        state.phaseDurationMs = null;
        return { state, phaseDurationMs: null, gameOver: true };
      }

      return wrap(
        startTransition(state, 'WRITING', {
          eyebrow: 'Up Next',
          headline: `Round ${state.round + 1} of ${state.totalRounds}`,
          subtitle: drawSubtitle(state, 'nextRound', NEXT_ROUND_TRANSITION_SUBTITLES, {
            nextRound: state.round + 1,
          }),
        })
      );
    }

    state.phase = 'FINAL_RESULTS';
    state.phaseDurationMs = null;
    return { state, phaseDurationMs: null, gameOver: true };
  },

  getHostView(state, phaseEndsAt) {
    const serverNow = Date.now();
    const eligibleCount = getEligibleVoters(state).length;
    const votesCast = Object.keys(state.votes).length;

    return {
      phase: state.phase,
      round: state.round,
      totalRounds: state.totalRounds,
      phaseEndsAt,
      phaseDurationMs: state.phaseDurationMs,
      serverNow,
      contactName: state.currentPrompt.contact,
      promptText: state.currentPrompt.text,
      transition: state.transition ?? undefined,
      submittedCount: Object.keys(state.submissions).length,
      totalPlayers: state.players.length,
      matchupIndex: state.matchupIndex,
      remainingChallengers: state.challengerQueue.length,
      currentMatchup:
        state.phase === 'VOTING' && state.champion && state.challenger
          ? {
              matchupId: state.matchupId,
              replyA: { id: state.champion.id, text: state.champion.text },
              replyB: { id: state.challenger.id, text: state.challenger.text },
              votesCast,
              eligibleVoters: eligibleCount,
            }
          : undefined,
      revealMatchup:
        state.phase === 'MATCHUP_REVEAL' && state.revealMatchup
          ? state.revealMatchup
          : undefined,
      roundWinner:
        state.phase === 'ROUND_WINNER' && state.roundWinner
          ? state.roundWinner
          : undefined,
      scoreboard:
        state.phase === 'ROUND_SCOREBOARD' || state.phase === 'FINAL_RESULTS'
          ? buildScoreboard(state)
          : undefined,
    };
  },

  getPlayerView(state, playerId, phaseEndsAt) {
    const serverNow = Date.now();
    const submission = state.submissions[playerId];
    const canVote =
      state.phase === 'VOTING' &&
      Boolean(state.champion) &&
      Boolean(state.challenger) &&
      playerId !== state.champion!.authorId &&
      playerId !== state.challenger!.authorId;

    return {
      phase: state.phase,
      round: state.round,
      totalRounds: state.totalRounds,
      phaseEndsAt,
      phaseDurationMs: state.phaseDurationMs,
      serverNow,
      contactName: state.currentPrompt.contact,
      promptText: state.currentPrompt.text,
      transition: state.transition ?? undefined,
      hasSubmitted: Boolean(submission),
      submittedText: submission?.text,
      votingMatchup:
        state.phase === 'VOTING' && state.champion && state.challenger
          ? {
              matchupId: state.matchupId,
              replyA: { id: state.champion.id, text: state.champion.text },
              replyB: { id: state.challenger.id, text: state.challenger.text },
              canVote,
              hasVoted: Boolean(state.votes[playerId]),
              votedReplyId: state.votes[playerId],
            }
          : undefined,
      roundWinner:
        state.phase === 'ROUND_WINNER' && state.roundWinner
          ? state.roundWinner
          : undefined,
      myScore: state.scores[playerId] ?? 0,
      scoreboard:
        state.phase === 'ROUND_SCOREBOARD' || state.phase === 'FINAL_RESULTS'
          ? buildScoreboard(state)
          : undefined,
    };
  },

  getScores(state) {
    return { ...state.scores };
  },
};
