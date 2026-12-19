import crypto from 'node:crypto';
import type {
  SketchAction,
  SketchHostState,
  SketchPhase,
  SketchPlayerState,
  SketchScoreEntry,
} from '@game-night/shared';
import { getSketchPrompts, type SketchPromptItem } from '../../db/content.js';
import type { GameModule, GamePlayer } from '../types.js';

const DEFAULT_ROUNDS = 1;
const ALLOWED_ROUNDS = new Set([1, 3, 5]);
const DRAWING_DURATION_MS = 60_000;
const WRITE_TITLES_DURATION_MS = 35_000;
const PICK_TITLE_DURATION_MS = 25_000;
const REVEAL_DURATION_MS = 9_000;
const SCOREBOARD_DURATION_MS = 6_000;
const MAX_TITLE_LENGTH = 60;
const MAX_IMAGE_DATA_LENGTH = 250_000;
const TRUTH_POINTS = 1000;
const ARTIST_BONUS_PER_GUESS = 500;
const FOOLED_PLAYER_POINTS = 500;

interface InternalOption {
  id: string;
  text: string;
  isTruth: boolean;
  authorId: string | null;
}

interface DrawingEntry {
  id: string;
  artistId: string;
  promptItem: SketchPromptItem;
  imageDataUrl: string | null;
  titles: Record<string, string>; // playerId -> fake title
  options: InternalOption[];
  picks: Record<string, string>; // playerId -> optionId
  artistBonus: number;
}

interface SketchState {
  phase: SketchPhase;
  round: number;
  totalRounds: number;
  pack: string;
  players: GamePlayer[];
  scores: Record<string, number>;
  usedPromptIds: number[];
  drawings: DrawingEntry[];
  drawingIndex: number;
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

function pickRoundDrawings(
  players: GamePlayer[],
  usedPromptIds: number[],
  pack: string
): DrawingEntry[] {
  const all = getSketchPrompts(pack);
  const usedSet = new Set(usedPromptIds);
  const unused = shuffle(all.filter((p) => !usedSet.has(p.id)));
  const fallback = shuffle(all);
  const pool = [...unused, ...fallback];

  return players.map((player, idx) => {
    const promptItem = pool[idx % pool.length];
    return {
      id: crypto.randomUUID(),
      artistId: player.id,
      promptItem,
      imageDataUrl: null,
      titles: {},
      options: [],
      picks: {},
      artistBonus: 0,
    };
  });
}

function buildOptionsForDrawing(drawing: DrawingEntry): InternalOption[] {
  const options: InternalOption[] = [
    {
      id: crypto.randomUUID(),
      text: drawing.promptItem.prompt,
      isTruth: true,
      authorId: null,
    },
  ];

  const usedNormalized = new Set<string>([normalizeText(drawing.promptItem.prompt)]);

  for (const [playerId, text] of Object.entries(drawing.titles)) {
    usedNormalized.add(normalizeText(text));
    options.push({
      id: crypto.randomUUID(),
      text,
      isTruth: false,
      authorId: playerId,
    });
  }

  // Pad to at least 5 total options so every non-artist sees >= 4 choices
  const MIN_TOTAL_OPTIONS = 5;
  for (const decoy of shuffle(drawing.promptItem.decoys)) {
    if (options.length >= MIN_TOTAL_OPTIONS) break;
    const norm = normalizeText(decoy);
    if (!norm || usedNormalized.has(norm)) continue;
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

function scoreDrawing(state: SketchState, drawing: DrawingEntry): void {
  const optionById = new Map(drawing.options.map((o) => [o.id, o]));
  let correctGuesses = 0;

  for (const [pickerId, optionId] of Object.entries(drawing.picks)) {
    const chosen = optionById.get(optionId);
    if (!chosen) continue;

    if (chosen.isTruth) {
      correctGuesses += 1;
      state.scores[pickerId] = (state.scores[pickerId] ?? 0) + TRUTH_POINTS;
    } else if (chosen.authorId && chosen.authorId !== pickerId) {
      state.scores[chosen.authorId] =
        (state.scores[chosen.authorId] ?? 0) + FOOLED_PLAYER_POINTS;
    }
  }

  const artistBonus = correctGuesses * ARTIST_BONUS_PER_GUESS;
  drawing.artistBonus = artistBonus;
  state.scores[drawing.artistId] = (state.scores[drawing.artistId] ?? 0) + artistBonus;
}

function getScoreboard(state: SketchState): SketchScoreEntry[] {
  return state.players
    .map((p) => ({
      playerId: p.id,
      nickname: p.nickname,
      score: state.scores[p.id] ?? 0,
    }))
    .sort((a, b) => b.score - a.score);
}

export const sketchGame: GameModule<
  SketchState,
  SketchHostState,
  SketchPlayerState,
  SketchAction
> = {
  meta: {
    id: 'sketch',
    name: 'Sketch & Bluff',
    description: 'Draw secret prompts on your phone and bluff your friends on what they are.',
    minPlayers: 2,
    maxPlayers: 12,
    roundOptions: [1, 3, 5],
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

    const drawings = pickRoundDrawings(players, [], pack);
    const state: SketchState = {
      phase: 'DRAWING',
      round: 1,
      totalRounds,
      pack,
      players,
      scores,
      usedPromptIds: drawings.map((d) => d.promptItem.id),
      drawings,
      drawingIndex: 0,
    };

    return { state, phaseDurationMs: DRAWING_DURATION_MS };
  },

  handleAction(state, playerId, action) {
    if (action.type === 'SUBMIT_DRAWING') {
      if (state.phase !== 'DRAWING') {
        return { state, advanceNow: false, error: 'Drawing time is over.' };
      }
      const drawing = state.drawings.find((d) => d.artistId === playerId);
      if (!drawing) {
        return { state, advanceNow: false, error: 'Drawing slot not found.' };
      }
      if (drawing.imageDataUrl !== null) {
        return { state, advanceNow: false, error: 'You already submitted your drawing.' };
      }
      if (
        typeof action.imageDataUrl !== 'string' ||
        !action.imageDataUrl.startsWith('data:image/') ||
        action.imageDataUrl.length > MAX_IMAGE_DATA_LENGTH
      ) {
        return { state, advanceNow: false, error: 'Invalid drawing data.' };
      }

      drawing.imageDataUrl = action.imageDataUrl;
      const allSubmitted = state.drawings.every((d) => d.imageDataUrl !== null);
      return { state, advanceNow: allSubmitted };
    }

    const currentDrawing = state.drawings[state.drawingIndex];
    if (!currentDrawing) {
      return { state, advanceNow: false, error: 'No active drawing.' };
    }

    if (action.type === 'SUBMIT_TITLE') {
      if (state.phase !== 'WRITE_TITLES') {
        return { state, advanceNow: false, error: 'Not accepting titles right now.' };
      }
      if (currentDrawing.artistId === playerId) {
        return { state, advanceNow: false, error: 'You cannot title your own drawing.' };
      }
      if (currentDrawing.titles[playerId] !== undefined) {
        return { state, advanceNow: false, error: 'You already submitted a title.' };
      }

      const cleaned = action.text.trim().slice(0, MAX_TITLE_LENGTH);
      if (!cleaned) {
        return { state, advanceNow: false, error: 'Title cannot be empty.' };
      }

      const norm = normalizeText(cleaned);
      if (norm === normalizeText(currentDrawing.promptItem.prompt)) {
        return {
          state,
          advanceNow: false,
          error: 'Whoa—that is the real prompt! Write a fake title instead.',
        };
      }

      const duplicate = Object.values(currentDrawing.titles).some(
        (existing) => normalizeText(existing) === norm
      );
      if (duplicate) {
        return {
          state,
          advanceNow: false,
          error: 'Someone already used that title. Try another!',
        };
      }

      currentDrawing.titles[playerId] = cleaned;
      const nonArtists = state.players.filter((p) => p.id !== currentDrawing.artistId);
      const allTitled = nonArtists.every((p) => currentDrawing.titles[p.id] !== undefined);
      return { state, advanceNow: allTitled };
    }

    if (action.type === 'PICK_TITLE') {
      if (state.phase !== 'PICK_TITLE') {
        return { state, advanceNow: false, error: 'Picking is not open.' };
      }
      if (currentDrawing.artistId === playerId) {
        return { state, advanceNow: false, error: 'You cannot vote on your own drawing.' };
      }
      if (currentDrawing.picks[playerId] !== undefined) {
        return { state, advanceNow: false, error: 'You already picked a title.' };
      }

      const chosen = currentDrawing.options.find((o) => o.id === action.optionId);
      if (!chosen) {
        return { state, advanceNow: false, error: 'Invalid option.' };
      }
      if (chosen.authorId === playerId) {
        return { state, advanceNow: false, error: 'You cannot pick your own fake title.' };
      }

      currentDrawing.picks[playerId] = chosen.id;
      const nonArtists = state.players.filter((p) => p.id !== currentDrawing.artistId);
      const allPicked = nonArtists.every((p) => currentDrawing.picks[p.id] !== undefined);
      return { state, advanceNow: allPicked };
    }

    return { state, advanceNow: false, error: 'Unknown action.' };
  },

  advancePhase(state) {
    if (state.phase === 'DRAWING') {
      state.drawings = state.drawings.filter((d) => d.imageDataUrl !== null);
      state.drawingIndex = 0;

      if (state.drawings.length === 0) {
        if (state.round < state.totalRounds) {
          state.phase = 'ROUND_SCOREBOARD';
          return { state, phaseDurationMs: SCOREBOARD_DURATION_MS, gameOver: false };
        }
        state.phase = 'FINAL_RESULTS';
        return { state, phaseDurationMs: null, gameOver: true };
      }

      state.phase = 'WRITE_TITLES';
      return { state, phaseDurationMs: WRITE_TITLES_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'WRITE_TITLES') {
      const drawing = state.drawings[state.drawingIndex];
      if (drawing) {
        drawing.options = buildOptionsForDrawing(drawing);
        drawing.picks = {};
      }
      state.phase = 'PICK_TITLE';
      return { state, phaseDurationMs: PICK_TITLE_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'PICK_TITLE') {
      const drawing = state.drawings[state.drawingIndex];
      if (drawing) {
        scoreDrawing(state, drawing);
      }
      state.phase = 'REVEAL';
      return { state, phaseDurationMs: REVEAL_DURATION_MS, gameOver: false };
    }

    if (state.phase === 'REVEAL') {
      if (state.drawingIndex + 1 < state.drawings.length) {
        state.drawingIndex += 1;
        state.phase = 'WRITE_TITLES';
        return { state, phaseDurationMs: WRITE_TITLES_DURATION_MS, gameOver: false };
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
      const nextDrawings = pickRoundDrawings(state.players, state.usedPromptIds, state.pack);
      state.usedPromptIds.push(...nextDrawings.map((d) => d.promptItem.id));
      state.drawings = nextDrawings;
      state.drawingIndex = 0;
      state.phase = 'DRAWING';
      return { state, phaseDurationMs: DRAWING_DURATION_MS, gameOver: false };
    }

    return { state, phaseDurationMs: null, gameOver: true };
  },

  getHostView(state, phaseEndsAt) {
    const nicknameById = new Map(state.players.map((p) => [p.id, p.nickname]));
    const drawing = state.drawings[state.drawingIndex];

    let submittedCount = 0;
    let totalExpected = 0;

    if (state.phase === 'DRAWING') {
      totalExpected = state.drawings.length;
      submittedCount = state.drawings.filter((d) => d.imageDataUrl !== null).length;
    } else if (state.phase === 'WRITE_TITLES' && drawing) {
      totalExpected = Math.max(0, state.players.length - 1);
      submittedCount = Object.keys(drawing.titles).length;
    } else if (state.phase === 'PICK_TITLE' && drawing) {
      totalExpected = Math.max(0, state.players.length - 1);
      submittedCount = Object.keys(drawing.picks).length;
    }

    const view: SketchHostState = {
      phase: state.phase,
      round: state.round,
      totalRounds: state.totalRounds,
      phaseEndsAt,
      drawingIndex: state.drawingIndex,
      totalDrawings: state.drawings.length,
      submittedCount,
      totalExpected,
    };

    if (
      drawing &&
      (state.phase === 'WRITE_TITLES' ||
        state.phase === 'PICK_TITLE' ||
        state.phase === 'REVEAL')
    ) {
      view.currentDrawing = drawing.imageDataUrl ?? undefined;
    }

    if (state.phase === 'PICK_TITLE' && drawing) {
      view.options = drawing.options.map((o) => ({ id: o.id, text: o.text }));
    }

    if (state.phase === 'REVEAL' && drawing) {
      view.reveal = {
        realPrompt: drawing.promptItem.prompt,
        artistName: nicknameById.get(drawing.artistId) ?? 'Artist',
        artistBonus: drawing.artistBonus,
        options: drawing.options.map((o) => ({
          id: o.id,
          text: o.text,
          isTruth: o.isTruth,
          authorName: o.isTruth
            ? null
            : o.authorId
              ? (nicknameById.get(o.authorId) ?? 'Player')
              : 'House',
          pickerNames: Object.entries(drawing.picks)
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
    const nicknameById = new Map(state.players.map((p) => [p.id, p.nickname]));
    const myDrawing = state.drawings.find((d) => d.artistId === playerId);
    const currentDrawing = state.drawings[state.drawingIndex];

    const view: SketchPlayerState = {
      phase: state.phase,
      round: state.round,
      totalRounds: state.totalRounds,
      phaseEndsAt,
      myPrompt: state.phase === 'DRAWING' ? myDrawing?.promptItem.prompt : undefined,
      hasSubmittedDrawing: myDrawing?.imageDataUrl !== null,
      isArtist: currentDrawing ? currentDrawing.artistId === playerId : false,
      artistName: currentDrawing
        ? nicknameById.get(currentDrawing.artistId)
        : undefined,
      hasSubmittedTitle: currentDrawing
        ? currentDrawing.titles[playerId] !== undefined
        : false,
      hasPicked: currentDrawing ? currentDrawing.picks[playerId] !== undefined : false,
      myScore: state.scores[playerId] ?? 0,
    };

    if (state.phase === 'PICK_TITLE' && currentDrawing) {
      view.options = currentDrawing.options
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
