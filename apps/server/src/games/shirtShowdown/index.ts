import crypto from 'node:crypto';
import type {
  AssembledShirtPublic,
  ShirtColor,
  ShirtScoreEntry,
  ShirtShowdownAction,
  ShirtShowdownHostState,
  ShirtShowdownPhase,
  ShirtShowdownPlayerState,
} from '@game-night/shared';
import type { GameModule, GamePlayer } from '../types.js';
import { ADULT_SHIRT_SHOWDOWN_PROMPTS } from './adultPrompts.js';

const DEFAULT_ROUNDS = 1;
const ALLOWED_ROUNDS = new Set([1, 2, 3]);
const DRAWINGS_PER_PLAYER = 2;
const SLOGANS_PER_PLAYER = 3;
const DRAWING_DURATION_MS = 90_000;
const SLOGANS_DURATION_MS = 45_000;
const ASSEMBLE_DURATION_MS = 35_000;
const VOTE_DURATION_MS = 20_000;
const REVEAL_DURATION_MS = 7_000;
const SCOREBOARD_DURATION_MS = 6_000;
const MAX_SLOGAN_LENGTH = 50;
const MAX_IMAGE_DATA_LENGTH = 250_000;

const SHIRT_COLORS: ShirtColor[] = ['black', 'white', 'red', 'blue', 'green', 'purple'];
const FALLBACK_SLOGANS = [
  'Do Not Feed',
  'I Survived Monday',
  'Professional Napper',
  'Zero Regrets',
  'Ask Me Later',
];

interface DrawingItem {
  id: string;
  artistId: string;
  imageDataUrl: string;
}

interface SloganItem {
  id: string;
  writerId: string;
  text: string;
}

interface AssembledShirt {
  id: string;
  designerId: string;
  drawing: DrawingItem;
  slogan: SloganItem;
  shirtColor: ShirtColor;
}

interface BracketMatchup {
  id: string;
  shirts: [AssembledShirt, AssembledShirt];
  votes: Record<string, string>; // voterId -> shirtId
  winnerId: string | null;
}

interface ShirtShowdownState {
  phase: ShirtShowdownPhase;
  round: number;
  totalRounds: number;
  pack: string;
  usedDrawingPrompts: string[];
  drawingPrompts: Record<string, string[]>;
  players: GamePlayer[];
  scores: Record<string, number>;
  drawings: DrawingItem[];
  slogans: SloganItem[];
  dealtDrawings: Record<string, DrawingItem[]>;
  dealtSlogans: Record<string, SloganItem[]>;
  assembledShirts: Record<string, AssembledShirt>; // designerId -> shirt
  challengerQueue: AssembledShirt[];
  nextChallengerIndex: number;
  currentMatchup: BracketMatchup | null;
  matchupNumber: number;
  totalMatchups: number;
  championShirt: AssembledShirt | null;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function dealDrawingPrompts(
  players: GamePlayer[],
  used: string[],
  pack: string
): Record<string, string[]> {
  if (pack !== 'adults') return {};
  const usedSet = new Set(used);
  const available = shuffle(ADULT_SHIRT_SHOWDOWN_PROMPTS.filter((p) => !usedSet.has(p)));
  const pool =
    available.length >= players.length * DRAWINGS_PER_PLAYER
      ? available
      : [...available, ...shuffle(ADULT_SHIRT_SHOWDOWN_PROMPTS)];

  const result: Record<string, string[]> = {};
  let cursor = 0;
  for (const player of players) {
    const slice = pool.slice(cursor, cursor + DRAWINGS_PER_PLAYER);
    cursor += DRAWINGS_PER_PLAYER;
    used.push(...slice);
    result[player.id] = slice;
  }
  return result;
}

function dealOptions(state: ShirtShowdownState): void {
  state.dealtDrawings = {};
  state.dealtSlogans = {};

  for (const player of state.players) {
    const otherDrawings = shuffle(
      state.drawings.filter((d) => d.artistId !== player.id)
    );
    const drawingPool =
      otherDrawings.length > 0 ? otherDrawings : shuffle(state.drawings);
    state.dealtDrawings[player.id] = drawingPool.slice(0, 3);

    const otherSlogans = shuffle(
      state.slogans.filter((s) => s.writerId !== player.id)
    );
    const sloganPool =
      otherSlogans.length > 0 ? otherSlogans : shuffle(state.slogans);
    state.dealtSlogans[player.id] = sloganPool.slice(0, 4);
  }
}

function autoAssembleMissing(state: ShirtShowdownState): void {
  if (state.drawings.length === 0) return;

  if (state.slogans.length === 0) {
    state.slogans.push({
      id: crypto.randomUUID(),
      writerId: state.players[0]?.id ?? '',
      text: FALLBACK_SLOGANS[0],
    });
  }

  for (const player of state.players) {
    if (state.assembledShirts[player.id]) continue;
    const drawings = state.dealtDrawings[player.id] ?? state.drawings;
    const slogans = state.dealtSlogans[player.id] ?? state.slogans;
    const drawing = drawings[0] ?? state.drawings[0];
    const slogan = slogans[0] ?? state.slogans[0];
    if (!drawing || !slogan) continue;

    state.assembledShirts[player.id] = {
      id: crypto.randomUUID(),
      designerId: player.id,
      drawing,
      slogan,
      shirtColor: SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)],
    };
  }
}

function startBracket(state: ShirtShowdownState): boolean {
  const shirts = shuffle(Object.values(state.assembledShirts));
  if (shirts.length < 2) {
    state.championShirt = shirts[0] ?? null;
    return false;
  }

  state.challengerQueue = shirts;
  state.nextChallengerIndex = 2;
  state.matchupNumber = 1;
  state.totalMatchups = shirts.length - 1;
  state.championShirt = null;
  state.currentMatchup = {
    id: crypto.randomUUID(),
    shirts: [shirts[0], shirts[1]],
    votes: {},
    winnerId: null,
  };
  return true;
}

function scoreMatchup(state: ShirtShowdownState, matchup: BracketMatchup): void {
  const [shirtA, shirtB] = matchup.shirts;
  let votesA = 0;
  let votesB = 0;

  for (const votedId of Object.values(matchup.votes)) {
    if (votedId === shirtA.id) votesA += 1;
    else if (votedId === shirtB.id) votesB += 1;
  }

  // Award per-vote points to designer, artist, and slogan writer
  const awardVotes = (shirt: AssembledShirt, votes: number) => {
    if (votes <= 0) return;
    state.scores[shirt.designerId] =
      (state.scores[shirt.designerId] ?? 0) + votes * 200;
    state.scores[shirt.drawing.artistId] =
      (state.scores[shirt.drawing.artistId] ?? 0) + votes * 100;
    if (shirt.slogan.writerId) {
      state.scores[shirt.slogan.writerId] =
        (state.scores[shirt.slogan.writerId] ?? 0) + votes * 100;
    }
  };

  awardVotes(shirtA, votesA);
  awardVotes(shirtB, votesB);

  let winner: AssembledShirt;
  if (votesA > votesB) {
    winner = shirtA;
  } else if (votesB > votesA) {
    winner = shirtB;
  } else {
    winner = Math.random() < 0.5 ? shirtA : shirtB;
  }

  matchup.winnerId = winner.id;
  state.scores[winner.designerId] = (state.scores[winner.designerId] ?? 0) + 300;

  if (state.nextChallengerIndex >= state.challengerQueue.length) {
    state.championShirt = winner;
    state.scores[winner.designerId] = (state.scores[winner.designerId] ?? 0) + 1000;
  }
}

function toPublicShirt(
  shirt: AssembledShirt,
  nicknameById: Map<string, string>,
  includeCredits: boolean
): AssembledShirtPublic {
  return {
    id: shirt.id,
    imageDataUrl: shirt.drawing.imageDataUrl,
    slogan: shirt.slogan.text,
    shirtColor: shirt.shirtColor,
    ...(includeCredits
      ? {
          designerName: nicknameById.get(shirt.designerId) ?? 'Player',
          artistName: nicknameById.get(shirt.drawing.artistId) ?? 'Player',
          writerName: nicknameById.get(shirt.slogan.writerId) ?? 'House',
        }
      : {}),
  };
}

function getScoreboard(state: ShirtShowdownState): ShirtScoreEntry[] {
  return state.players
    .map((p) => ({
      playerId: p.id,
      nickname: p.nickname,
      score: state.scores[p.id] ?? 0,
    }))
    .sort((a, b) => b.score - a.score);
}

export const shirtShowdownGame: GameModule<
  ShirtShowdownState,
  ShirtShowdownHostState,
  ShirtShowdownPlayerState,
  ShirtShowdownAction
> = {
  meta: {
    id: 'shirt-showdown',
    name: 'Shirt Showdown',
    description: 'Draw weird art, write slogans, assemble T-shirts, and battle in a K.O. bracket.',
    minPlayers: 3,
    maxPlayers: 12,
    roundOptions: [1, 2, 3],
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

    const usedDrawingPrompts: string[] = [];
    const drawingPrompts = dealDrawingPrompts(players, usedDrawingPrompts, pack);

    const state: ShirtShowdownState = {
      phase: 'DRAWING',
      round: 1,
      totalRounds,
      pack,
      usedDrawingPrompts,
      drawingPrompts,
      players,
      scores,
      drawings: [],
      slogans: [],
      dealtDrawings: {},
      dealtSlogans: {},
      assembledShirts: {},
      challengerQueue: [],
      nextChallengerIndex: 0,
      currentMatchup: null,
      matchupNumber: 0,
      totalMatchups: 0,
      championShirt: null,
    };

    return { state, phaseDurationMs: DRAWING_DURATION_MS };
  },

  handleAction(state, playerId, action) {
    if (action.type === 'SUBMIT_DRAWING') {
      if (state.phase !== 'DRAWING') {
        return { state, advanceNow: false, error: 'Drawing phase is over.' };
      }
      const mine = state.drawings.filter((d) => d.artistId === playerId);
      if (mine.length >= DRAWINGS_PER_PLAYER) {
        return { state, advanceNow: false, error: 'You already submitted all drawings.' };
      }
      if (
        typeof action.imageDataUrl !== 'string' ||
        !action.imageDataUrl.startsWith('data:image/') ||
        action.imageDataUrl.length > MAX_IMAGE_DATA_LENGTH
      ) {
        return { state, advanceNow: false, error: 'Invalid drawing data.' };
      }

      state.drawings.push({
        id: crypto.randomUUID(),
        artistId: playerId,
        imageDataUrl: action.imageDataUrl,
      });

      const allDone = state.players.every(
        (p) => state.drawings.filter((d) => d.artistId === p.id).length >= DRAWINGS_PER_PLAYER
      );
      return { state, advanceNow: allDone };
    }

    if (action.type === 'SUBMIT_SLOGAN') {
      if (state.phase !== 'SLOGANS') {
        return { state, advanceNow: false, error: 'Slogan phase is over.' };
      }
      const mine = state.slogans.filter((s) => s.writerId === playerId);
      if (mine.length >= SLOGANS_PER_PLAYER) {
        return { state, advanceNow: false, error: 'You already submitted all slogans.' };
      }

      const cleaned = action.text.trim().slice(0, MAX_SLOGAN_LENGTH);
      if (!cleaned) {
        return { state, advanceNow: false, error: 'Slogan cannot be empty.' };
      }

      state.slogans.push({
        id: crypto.randomUUID(),
        writerId: playerId,
        text: cleaned,
      });

      const allDone = state.players.every(
        (p) => state.slogans.filter((s) => s.writerId === p.id).length >= SLOGANS_PER_PLAYER
      );
      return { state, advanceNow: allDone };
    }

    if (action.type === 'ASSEMBLE_SHIRT') {
      if (state.phase !== 'ASSEMBLE') {
        return { state, advanceNow: false, error: 'Assembly phase is over.' };
      }
      if (state.assembledShirts[playerId]) {
        return { state, advanceNow: false, error: 'You already assembled your shirt.' };
      }

      const allowedDrawings = state.dealtDrawings[playerId] ?? [];
      const allowedSlogans = state.dealtSlogans[playerId] ?? [];
      const drawing = allowedDrawings.find((d) => d.id === action.drawingId);
      const slogan = allowedSlogans.find((s) => s.id === action.sloganId);
      if (!drawing || !slogan) {
        return { state, advanceNow: false, error: 'Invalid drawing or slogan selection.' };
      }
      if (!SHIRT_COLORS.includes(action.shirtColor)) {
        return { state, advanceNow: false, error: 'Invalid shirt color.' };
      }

      state.assembledShirts[playerId] = {
        id: crypto.randomUUID(),
        designerId: playerId,
        drawing,
        slogan,
        shirtColor: action.shirtColor,
      };

      const allDone = state.players.every((p) => Boolean(state.assembledShirts[p.id]));
      return { state, advanceNow: allDone };
    }

    if (action.type === 'CAST_VOTE') {
      if (state.phase !== 'BRACKET_VOTE' || !state.currentMatchup) {
        return { state, advanceNow: false, error: 'Voting is not open.' };
      }
      if (state.currentMatchup.id !== action.matchupId) {
        return { state, advanceNow: false, error: 'Invalid matchup.' };
      }
      if (state.currentMatchup.votes[playerId]) {
        return { state, advanceNow: false, error: 'You already voted.' };
      }

      const validShirt = state.currentMatchup.shirts.some((s) => s.id === action.shirtId);
      if (!validShirt) {
        return { state, advanceNow: false, error: 'Invalid shirt choice.' };
      }

      state.currentMatchup.votes[playerId] = action.shirtId;
      const allVoted = state.players.every((p) =>
        Boolean(state.currentMatchup?.votes[p.id])
      );
      return { state, advanceNow: allVoted };
    }

    return { state, advanceNow: false, error: 'Unknown action.' };
  },

  advancePhase(state) {
    if (state.phase === 'DRAWING') {
      state.phase = 'SLOGANS';
      return { state, phaseDurationMs: SLOGANS_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'SLOGANS') {
      if (state.slogans.length === 0) {
        state.slogans.push(
          ...FALLBACK_SLOGANS.map((text) => ({
            id: crypto.randomUUID(),
            writerId: '',
            text,
          }))
        );
      }
      dealOptions(state);
      state.phase = 'ASSEMBLE';
      return { state, phaseDurationMs: ASSEMBLE_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'ASSEMBLE') {
      autoAssembleMissing(state);
      const hasBracket = startBracket(state);
      if (!hasBracket) {
        if (state.round < state.totalRounds) {
          state.phase = 'ROUND_SCOREBOARD';
          return { state, phaseDurationMs: SCOREBOARD_DURATION_MS, gameOver: false };
        }
        state.phase = 'FINAL_RESULTS';
        return { state, phaseDurationMs: null, gameOver: true };
      }
      state.phase = 'BRACKET_VOTE';
      return { state, phaseDurationMs: VOTE_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'BRACKET_VOTE') {
      if (state.currentMatchup) {
        scoreMatchup(state, state.currentMatchup);
      }
      state.phase = 'MATCHUP_REVEAL';
      return { state, phaseDurationMs: REVEAL_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'MATCHUP_REVEAL') {
      if (
        state.currentMatchup &&
        state.nextChallengerIndex < state.challengerQueue.length
      ) {
        const winner =
          state.currentMatchup.shirts.find(
            (s) => s.id === state.currentMatchup!.winnerId
          ) ?? state.currentMatchup.shirts[0];
        const challenger = state.challengerQueue[state.nextChallengerIndex];
        state.nextChallengerIndex += 1;
        state.matchupNumber += 1;
        state.currentMatchup = {
          id: crypto.randomUUID(),
          shirts: [winner, challenger],
          votes: {},
          winnerId: null,
        };
        state.phase = 'BRACKET_VOTE';
        return { state, phaseDurationMs: VOTE_DURATION_MS, gameOver: false };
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
      state.drawings = [];
      state.slogans = [];
      state.drawingPrompts = dealDrawingPrompts(
        state.players,
        state.usedDrawingPrompts,
        state.pack
      );
      state.dealtDrawings = {};
      state.dealtSlogans = {};
      state.assembledShirts = {};
      state.challengerQueue = [];
      state.nextChallengerIndex = 0;
      state.currentMatchup = null;
      state.matchupNumber = 0;
      state.totalMatchups = 0;
      state.championShirt = null;
      state.phase = 'DRAWING';
      return { state, phaseDurationMs: DRAWING_DURATION_MS, gameOver: false };
    }

    return { state, phaseDurationMs: null, gameOver: true };
  },

  getHostView(state, phaseEndsAt) {
    const nicknameById = new Map(state.players.map((p) => [p.id, p.nickname]));

    let submittedCount = 0;
    let totalExpected = state.players.length;

    if (state.phase === 'DRAWING') {
      totalExpected = state.players.length * DRAWINGS_PER_PLAYER;
      submittedCount = state.drawings.length;
    } else if (state.phase === 'SLOGANS') {
      totalExpected = state.players.length * SLOGANS_PER_PLAYER;
      submittedCount = state.slogans.length;
    } else if (state.phase === 'ASSEMBLE') {
      submittedCount = Object.keys(state.assembledShirts).length;
    } else if (state.phase === 'BRACKET_VOTE' && state.currentMatchup) {
      submittedCount = Object.keys(state.currentMatchup.votes).length;
    }

    const view: ShirtShowdownHostState = {
      phase: state.phase,
      round: state.round,
      totalRounds: state.totalRounds,
      phaseEndsAt,
      submittedCount,
      totalExpected,
      matchupNumber: state.matchupNumber,
      totalMatchups: state.totalMatchups,
    };

    if (state.phase === 'BRACKET_VOTE' && state.currentMatchup) {
      const [a, b] = state.currentMatchup.shirts;
      view.currentMatchup = {
        shirts: [
          toPublicShirt(a, nicknameById, false),
          toPublicShirt(b, nicknameById, false),
        ],
      };
    }

    if (state.phase === 'MATCHUP_REVEAL' && state.currentMatchup) {
      const [a, b] = state.currentMatchup.shirts;
      const makeEntry = (shirt: AssembledShirt) => {
        const voterNames = Object.entries(state.currentMatchup!.votes)
          .filter(([, shirtId]) => shirtId === shirt.id)
          .map(([voterId]) => nicknameById.get(voterId) ?? 'Player');
        return {
          ...toPublicShirt(shirt, nicknameById, true),
          votes: voterNames.length,
          voterNames,
          isWinner: state.currentMatchup!.winnerId === shirt.id,
        };
      };

      view.reveal = {
        shirts: [makeEntry(a), makeEntry(b)],
        isChampionship: state.championShirt !== null,
      };
    }

    if (
      (state.phase === 'ROUND_SCOREBOARD' || state.phase === 'FINAL_RESULTS') &&
      state.championShirt
    ) {
      view.championShirt = toPublicShirt(state.championShirt, nicknameById, true);
    }

    if (state.phase === 'ROUND_SCOREBOARD' || state.phase === 'FINAL_RESULTS') {
      view.scoreboard = getScoreboard(state);
    }

    return view;
  },

  getPlayerView(state, playerId, phaseEndsAt) {
    const nicknameById = new Map(state.players.map((p) => [p.id, p.nickname]));

    const drawingsSubmitted = state.drawings.filter((d) => d.artistId === playerId).length;
    const view: ShirtShowdownPlayerState = {
      phase: state.phase,
      round: state.round,
      totalRounds: state.totalRounds,
      phaseEndsAt,
      drawingsSubmitted,
      drawingsRequired: DRAWINGS_PER_PLAYER,
      drawingPrompt:
        state.pack === 'adults'
          ? state.drawingPrompts[playerId]?.[drawingsSubmitted]
          : undefined,
      slogansSubmitted: state.slogans.filter((s) => s.writerId === playerId).length,
      slogansRequired: SLOGANS_PER_PLAYER,
      hasAssembled: Boolean(state.assembledShirts[playerId]),
      myScore: state.scores[playerId] ?? 0,
    };

    if (state.phase === 'ASSEMBLE' && !view.hasAssembled) {
      view.assembleOptions = {
        drawings: (state.dealtDrawings[playerId] ?? []).map((d) => ({
          id: d.id,
          imageDataUrl: d.imageDataUrl,
        })),
        slogans: (state.dealtSlogans[playerId] ?? []).map((s) => ({
          id: s.id,
          text: s.text,
        })),
        colors: SHIRT_COLORS,
      };
    }

    if (state.phase === 'BRACKET_VOTE' && state.currentMatchup) {
      const [a, b] = state.currentMatchup.shirts;
      view.votingMatchup = {
        matchupId: state.currentMatchup.id,
        options: [
          toPublicShirt(a, nicknameById, false),
          toPublicShirt(b, nicknameById, false),
        ],
        hasVoted: Boolean(state.currentMatchup.votes[playerId]),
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
