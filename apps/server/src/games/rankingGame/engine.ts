import type {
  GameMetadata,
  GamePackOption,
  RankingGameAction,
  RankingGameHostState,
  RankingGamePhase,
  RankingGamePlayerState,
  RankingPlayerRef,
  RankingPredictorTurnScore,
  RankingRevealCardHost,
  RankingRevealCardPredictor,
  RankingScoreEntry,
  RankingTransitionInfo,
  RankingTurnStats,
} from '@game-night/shared';
import type { GameModule, GamePlayer, GameStartOptions } from '../types.js';

const SCENARIOS_PER_PLAYER = 5;
const DEFAULT_ROUNDS = 3;
const ALLOWED_ROUNDS = new Set([1, 3, 5]);

const RANKING_DURATION_MS = 90_000;
const PREDICT_DURATION_MS = 90_000;
const TRANSITION_DURATION_MS = 5_000;
const REVEAL_DURATION_MS = 35_000; // 5 cards x 5s (25s) + 10s viewing
const TURN_STATS_DURATION_MS = 20_000;
const SCOREBOARD_DURATION_MS = 7_000;

const PREDICT_SUBTITLES: string[] = [
  'Time to find out who actually listens to {player}.',
  'Put your friendship on the line for {player}.',
  'How dark does {player}’s brain get?',
  'Step into {player}’s worst nightmares.',
  'Hope you’ve been paying attention to {player}.',
  'Brace yourself—{player}’s trauma is up next.',
  'Think like {player}. Preferably without panicking.',
  'Time to see if you actually know {player} or just nod along.',
  'What keeps {player} awake at 3 a.m.?',
  'Channel your inner {player} and rank the chaos.',
  'Spoiler alert: {player} probably ranked these differently than you think.',
  'Is {player} dramatic or deeply practical? Place your bets.',
  'One wrong guess and {player} is legally allowed to judge you.',
  'Let’s test how well you really understand {player}’s priorities.',
  'Guess {player}’s mind—no telepathy degree required.',
  'Would {player} rather lose a wallet or a phone? Choose wisely.',
  'Unlocking {player}’s personal chaos tier list...',
  'Friendship compatibility test for {player} starts now.',
  'Don’t overthink it—or definitely overthink it. It’s {player}.',
  'Ready to be shocked by {player}’s life choices?',
];

const TURN_STATS_SUBTITLES: string[] = [
  'Let’s see who’s psychic and who’s just guessing.',
  'Time to expose the fake friends.',
  'Separating the Mind Readers from the Clueless.',
  'The receipts are in. Let’s check the damage.',
  'Some of you nailed it. Some of you... tried.',
  'Who’s getting a gold star and who’s sitting in the corner?',
  'Let’s see who actually knows their friends.',
  'Tallying the points and the silent judgment.',
  'Mind readers step forward. Everyone else, look away.',
  'Accuracy check! Prepare your excuses.',
];

const SCOREBOARD_SUBTITLES: string[] = [
  'Let’s check who’s winning and who’s in denial.',
  'Time to see the damage on the leaderboard.',
  'Who’s carrying and who’s coasting?',
  'The scoreboard doesn’t lie (unfortunately).',
  'Let’s see who’s leading the pack so far.',
  'Checking the standings before things get personal.',
  'Points are locked. Bragging rights are up for grabs.',
  'Who’s on top and who needs a miracle comeback?',
  'Halfway glory or total disaster—let’s look.',
  'Update time: where do you stand?',
];

const NEXT_ROUND_SUBTITLES: string[] = [
  'Fresh disasters incoming. Try not to panic.',
  'New round, worse decisions.',
  'Round {nextRound}: Because life wasn’t stressful enough.',
  'More scenarios, more questionable priorities.',
  'Shake it off—five brand-new dilemmas await.',
  'Round {nextRound}: Time to rethink all your life choices.',
  'New cards on the table. Rank with your gut.',
  'Just when you thought it couldn’t get worse...',
  'Resetting the chaos for Round {nextRound}.',
  'Fresh scenarios, same judgmental friends.',
];

export interface RankingGameConfig {
  id: string;
  name: string;
  description: string;
  rankLabels: [string, string, string, string, string];
  packs?: GamePackOption[];
  getScenarioPool: (pack?: string) => string[];
  predictHeadlineFirst?: string;
}

interface RankingEngineState {
  phase: RankingGamePhase;
  nextPhaseAfterTransition: RankingGamePhase | null;
  phaseDurationMs: number | null;
  transition: RankingTransitionInfo | null;
  round: number;
  totalRounds: number;
  pack: string;
  players: GamePlayer[];
  scores: Record<string, number>;
  usedScenarios: string[];
  assignedScenarios: Record<string, string[]>; // playerId -> shuffled 5 scenarios
  draftRankings: Record<string, string[]>; // playerId -> latest in-progress order
  rankings: Record<string, string[]>; // playerId -> ranked 5 scenarios (index 0 = rank 1)
  turnOrder: string[]; // playerIds in prediction turn order for current round
  turnIndex: number;
  predictDisplayOrder: string[]; // shuffled 5 scenarios shown during current PREDICT turn
  draftPredictions: Record<string, string[]>; // predictorId -> latest in-progress order
  predictions: Record<string, string[]>; // predictorId -> ranked 5 scenarios
  lastRevealCards: RankingRevealCardHost[] | null;
  lastTurnStats: RankingTurnStats | null;
  subtitleBag: Record<string, string[]>;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickFromBag(
  state: RankingEngineState,
  bagKey: string,
  pool: string[],
  replacements?: Record<string, string>
): string {
  if (!state.subtitleBag[bagKey] || state.subtitleBag[bagKey].length === 0) {
    state.subtitleBag[bagKey] = shuffle(pool);
  }
  let template = state.subtitleBag[bagKey].pop() ?? pool[0];
  if (replacements) {
    for (const [key, val] of Object.entries(replacements)) {
      template = template.replaceAll(`{${key}}`, val);
    }
  }
  return template;
}

function pickScenariosForPlayers(
  players: GamePlayer[],
  pool: string[],
  used: string[]
): Record<string, string[]> {
  const needed = players.length * SCENARIOS_PER_PLAYER;
  const usedSet = new Set(used);
  let available = shuffle(pool.filter((s) => !usedSet.has(s)));

  if (available.length < needed) {
    // Top up from remaining pool (shuffled) while avoiding duplicates within this round
    const inAvailable = new Set(available);
    const remainder = shuffle(pool.filter((s) => !inAvailable.has(s)));
    available = [...available, ...remainder];
  }

  const assigned: Record<string, string[]> = {};
  let cursor = 0;
  for (const player of players) {
    const slice = available.slice(cursor, cursor + SCENARIOS_PER_PLAYER);
    cursor += SCENARIOS_PER_PLAYER;
    used.push(...slice);
    assigned[player.id] = shuffle(slice);
  }

  return assigned;
}

function hasSameElements(submitted: string[], expected: string[]): boolean {
  if (submitted.length !== expected.length) return false;
  const expectedSet = new Set(expected);
  const seen = new Set<string>();
  for (const item of submitted) {
    if (!expectedSet.has(item) || seen.has(item)) return false;
    seen.add(item);
  }
  return seen.size === expected.length;
}

function buildScoreboard(state: RankingEngineState): RankingScoreEntry[] {
  return [...state.players]
    .map((p) => ({
      playerId: p.id,
      nickname: p.nickname,
      score: state.scores[p.id] ?? 0,
    }))
    .sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname));
}

function getTargetPlayer(state: RankingEngineState): GamePlayer {
  const targetId = state.turnOrder[state.turnIndex];
  return state.players.find((p) => p.id === targetId) ?? state.players[0];
}

function finalizeIncompleteRankings(state: RankingEngineState): void {
  for (const player of state.players) {
    if (!state.rankings[player.id]) {
      const fallback =
        state.draftRankings[player.id] ?? state.assignedScenarios[player.id] ?? [];
      state.rankings[player.id] = [...fallback];
    }
  }
}

function finalizeIncompletePredictions(state: RankingEngineState): void {
  const target = getTargetPlayer(state);
  for (const player of state.players) {
    if (player.id === target.id) continue;
    if (!state.predictions[player.id]) {
      const fallback =
        state.draftPredictions[player.id] ?? state.predictDisplayOrder ?? [];
      state.predictions[player.id] = [...fallback];
    }
  }
}

function scorePredictionTurn(
  state: RankingEngineState,
  rankLabels: [string, string, string, string, string]
): void {
  const target = getTargetPlayer(state);
  const actual = state.rankings[target.id] ?? [];
  const predictors = state.players.filter((p) => p.id !== target.id);

  const predictorScores: RankingPredictorTurnScore[] = [];
  const slotCorrectCounts = [0, 0, 0, 0, 0];

  for (const predictor of predictors) {
    const guess = state.predictions[predictor.id] ?? [];
    let pts = 0;
    for (let i = 0; i < SCENARIOS_PER_PLAYER; i++) {
      if (guess[i] === actual[i]) {
        pts += 1;
        slotCorrectCounts[i] += 1;
      }
    }
    state.scores[predictor.id] = (state.scores[predictor.id] ?? 0) + pts;
    predictorScores.push({
      playerId: predictor.id,
      nickname: predictor.nickname,
      points: pts,
    });
  }

  predictorScores.sort((a, b) => b.points - a.points || a.nickname.localeCompare(b.nickname));

  const totalPredictors = predictors.length;
  const revealCards: RankingRevealCardHost[] = actual.map((text, idx) => {
    const correctCount = slotCorrectCounts[idx];
    const groupAccuracyPct =
      totalPredictors > 0 ? Math.round((correctCount / totalPredictors) * 100) : 0;
    return {
      rank: idx + 1,
      text,
      groupAccuracyPct,
      correctCount,
      totalPredictors,
    };
  });

  const totalCorrect = slotCorrectCounts.reduce((sum, n) => sum + n, 0);
  const totalPossible = totalPredictors * SCENARIOS_PER_PLAYER;
  const overallAccuracyPct =
    totalPossible > 0 ? Math.round((totalCorrect / totalPossible) * 100) : 0;

  const rankStats = revealCards.map((c, idx) => ({
    rank: c.rank,
    label: rankLabels[idx],
    text: c.text,
    accuracyPct: c.groupAccuracyPct,
  }));

  const bestPredictedRank = [...rankStats].sort(
    (a, b) => b.accuracyPct - a.accuracyPct || a.rank - b.rank
  )[0];
  const worstPredictedRank = [...rankStats].sort(
    (a, b) => a.accuracyPct - b.accuracyPct || a.rank - b.rank
  )[0];

  const isSinglePredictor = totalPredictors <= 1;
  const single = isSinglePredictor ? predictorScores[0] : undefined;

  let mindReaders: RankingPredictorTurnScore[] = [];
  let completelyClueless: RankingPredictorTurnScore[] = [];
  if (!isSinglePredictor && predictorScores.length > 0) {
    const maxPts = predictorScores[0].points;
    const minPts = predictorScores[predictorScores.length - 1].points;
    mindReaders = predictorScores.filter((p) => p.points === maxPts);
    completelyClueless = predictorScores.filter((p) => p.points === minPts);
  }

  state.lastRevealCards = revealCards;
  state.lastTurnStats = {
    targetPlayer: { id: target.id, nickname: target.nickname },
    overallAccuracyPct,
    isSinglePredictor,
    singlePredictor: single
      ? {
          ...single,
          accuracyPct: Math.round((single.points / SCENARIOS_PER_PLAYER) * 100),
        }
      : undefined,
    mindReaders,
    completelyClueless,
    bestPredictedRank,
    worstPredictedRank,
    predictorScores,
  };
}

function enterPredictTransition(
  state: RankingEngineState,
  isFirstTurnOfRound: boolean
): { state: RankingEngineState; phaseDurationMs: number; gameOver: boolean } {
  const target = getTargetPlayer(state);
  state.phase = 'TRANSITION';
  state.nextPhaseAfterTransition = 'PREDICT';
  state.phaseDurationMs = TRANSITION_DURATION_MS;
  state.transition = {
    eyebrow: 'Up Next',
    headline: isFirstTurnOfRound ? 'Time to Predict!' : `Next Up: ${target.nickname}`,
    subtitle: pickFromBag(state, 'predict', PREDICT_SUBTITLES, {
      player: target.nickname,
    }),
    targetPlayer: { id: target.id, nickname: target.nickname },
  };
  return { state, phaseDurationMs: TRANSITION_DURATION_MS, gameOver: false };
}

function startRankingRound(state: RankingEngineState, pool: string[]): void {
  state.phase = 'RANKING';
  state.nextPhaseAfterTransition = null;
  state.phaseDurationMs = RANKING_DURATION_MS;
  state.transition = null;
  state.assignedScenarios = pickScenariosForPlayers(
    state.players,
    pool,
    state.usedScenarios
  );
  state.draftRankings = {};
  state.rankings = {};
  state.turnOrder = shuffle(state.players.map((p) => p.id));
  state.turnIndex = 0;
  state.draftPredictions = {};
  state.predictions = {};
  state.lastRevealCards = null;
  state.lastTurnStats = null;
}

export function createRankingGameModule(
  config: RankingGameConfig
): GameModule<
  RankingEngineState,
  RankingGameHostState,
  RankingGamePlayerState,
  RankingGameAction
> {
  const meta: GameMetadata = {
    id: config.id,
    name: config.name,
    description: config.description,
    minPlayers: 2,
    maxPlayers: 12,
    roundOptions: [1, 3, 5],
    packs: config.packs,
  };

  return {
    meta,

    init(players: GamePlayer[], options?: GameStartOptions) {
      const totalRounds =
        options?.totalRounds && ALLOWED_ROUNDS.has(options.totalRounds)
          ? options.totalRounds
          : DEFAULT_ROUNDS;
      const pack = options?.pack === 'adults' ? 'adults' : 'base';

      const scores: Record<string, number> = {};
      for (const p of players) {
        scores[p.id] = 0;
      }

      const state: RankingEngineState = {
        phase: 'RANKING',
        nextPhaseAfterTransition: null,
        phaseDurationMs: RANKING_DURATION_MS,
        transition: null,
        round: 1,
        totalRounds,
        pack,
        players: [...players],
        scores,
        usedScenarios: [],
        assignedScenarios: {},
        draftRankings: {},
        rankings: {},
        turnOrder: [],
        turnIndex: 0,
        predictDisplayOrder: [],
        draftPredictions: {},
        predictions: {},
        lastRevealCards: null,
        lastTurnStats: null,
        subtitleBag: {},
      };

      startRankingRound(state, config.getScenarioPool(state.pack));
      return { state, phaseDurationMs: RANKING_DURATION_MS };
    },

    handleAction(state: RankingEngineState, playerId: string, action: RankingGameAction) {
      if (
        state.phase === 'RANKING' &&
        (action.type === 'SUBMIT_RANKING' || action.type === 'SAVE_DRAFT_RANKING')
      ) {
        if (state.rankings[playerId]) {
          return { state, advanceNow: false, error: 'You already locked in your ranking.' };
        }
        const assigned = state.assignedScenarios[playerId];
        if (!assigned || !hasSameElements(action.ranking, assigned)) {
          return { state, advanceNow: false, error: 'Invalid ranking submission.' };
        }

        if (action.type === 'SAVE_DRAFT_RANKING') {
          state.draftRankings[playerId] = [...action.ranking];
          return { state, advanceNow: false };
        }

        state.rankings[playerId] = [...action.ranking];
        const allSubmitted = state.players.every((p) => Boolean(state.rankings[p.id]));
        return { state, advanceNow: allSubmitted };
      }

      if (
        state.phase === 'PREDICT' &&
        (action.type === 'SUBMIT_PREDICTION' || action.type === 'SAVE_DRAFT_PREDICTION')
      ) {
        const target = getTargetPlayer(state);
        if (playerId === target.id) {
          return {
            state,
            advanceNow: false,
            error: 'You cannot predict your own ranking.',
          };
        }
        if (state.predictions[playerId]) {
          return {
            state,
            advanceNow: false,
            error: 'You already locked in your prediction.',
          };
        }

        const expected = state.assignedScenarios[target.id];
        if (!expected || !hasSameElements(action.ranking, expected)) {
          return { state, advanceNow: false, error: 'Invalid prediction submission.' };
        }

        if (action.type === 'SAVE_DRAFT_PREDICTION') {
          state.draftPredictions[playerId] = [...action.ranking];
          return { state, advanceNow: false };
        }

        state.predictions[playerId] = [...action.ranking];
        const predictors = state.players.filter((p) => p.id !== target.id);
        const allSubmitted = predictors.every((p) => Boolean(state.predictions[p.id]));
        return { state, advanceNow: allSubmitted };
      }

      return { state, advanceNow: false, error: 'Action not allowed in this phase.' };
    },

    advancePhase(state: RankingEngineState) {
      if (state.phase === 'RANKING') {
        finalizeIncompleteRankings(state);
        state.turnIndex = 0;
        return enterPredictTransition(state, true);
      }

      if (state.phase === 'TRANSITION') {
        const next = state.nextPhaseAfterTransition;
        state.nextPhaseAfterTransition = null;
        state.transition = null;

        if (next === 'PREDICT') {
          const target = getTargetPlayer(state);
          state.phase = 'PREDICT';
          state.phaseDurationMs = PREDICT_DURATION_MS;
          state.draftPredictions = {};
          state.predictions = {};
          state.predictDisplayOrder = shuffle(state.assignedScenarios[target.id] ?? []);
          return { state, phaseDurationMs: PREDICT_DURATION_MS, gameOver: false };
        }

        if (next === 'TURN_STATS') {
          state.phase = 'TURN_STATS';
          state.phaseDurationMs = TURN_STATS_DURATION_MS;
          return { state, phaseDurationMs: TURN_STATS_DURATION_MS, gameOver: false };
        }

        if (next === 'SCOREBOARD') {
          state.phase = 'SCOREBOARD';
          state.phaseDurationMs = SCOREBOARD_DURATION_MS;
          return { state, phaseDurationMs: SCOREBOARD_DURATION_MS, gameOver: false };
        }

        if (next === 'RANKING') {
          state.round += 1;
          startRankingRound(state, config.getScenarioPool(state.pack));
          return { state, phaseDurationMs: RANKING_DURATION_MS, gameOver: false };
        }
      }

      if (state.phase === 'PREDICT') {
        finalizeIncompletePredictions(state);
        scorePredictionTurn(state, config.rankLabels);
        state.phase = 'REVEAL';
        state.phaseDurationMs = REVEAL_DURATION_MS;
        return { state, phaseDurationMs: REVEAL_DURATION_MS, gameOver: false };
      }

      if (state.phase === 'REVEAL') {
        state.phase = 'TRANSITION';
        state.nextPhaseAfterTransition = 'TURN_STATS';
        state.phaseDurationMs = TRANSITION_DURATION_MS;
        state.transition = {
          eyebrow: 'Up Next',
          headline: 'Turn Recap',
          subtitle: pickFromBag(state, 'turnStats', TURN_STATS_SUBTITLES),
        };
        return { state, phaseDurationMs: TRANSITION_DURATION_MS, gameOver: false };
      }

      if (state.phase === 'TURN_STATS') {
        if (state.turnIndex + 1 < state.turnOrder.length) {
          state.turnIndex += 1;
          return enterPredictTransition(state, false);
        }

        if (state.round >= state.totalRounds) {
          state.phase = 'FINAL_RESULTS';
          state.phaseDurationMs = null;
          return { state, phaseDurationMs: null, gameOver: true };
        }

        state.phase = 'TRANSITION';
        state.nextPhaseAfterTransition = 'SCOREBOARD';
        state.phaseDurationMs = TRANSITION_DURATION_MS;
        state.transition = {
          eyebrow: 'Up Next',
          headline: `Round ${state.round} Complete!`,
          subtitle: pickFromBag(state, 'scoreboard', SCOREBOARD_SUBTITLES),
        };
        return { state, phaseDurationMs: TRANSITION_DURATION_MS, gameOver: false };
      }

      if (state.phase === 'SCOREBOARD') {
        const nextRound = state.round + 1;
        state.phase = 'TRANSITION';
        state.nextPhaseAfterTransition = 'RANKING';
        state.phaseDurationMs = TRANSITION_DURATION_MS;
        state.transition = {
          eyebrow: 'Up Next',
          headline: `Round ${nextRound}`,
          subtitle: pickFromBag(state, 'nextRound', NEXT_ROUND_SUBTITLES, {
            nextRound: String(nextRound),
          }),
        };
        return { state, phaseDurationMs: TRANSITION_DURATION_MS, gameOver: false };
      }

      return { state, phaseDurationMs: null, gameOver: true };
    },

    getHostView(state: RankingEngineState, phaseEndsAt: number | null): RankingGameHostState {
      const target =
        state.turnOrder.length > 0 ? getTargetPlayer(state) : undefined;
      const targetRef: RankingPlayerRef | undefined = target
        ? { id: target.id, nickname: target.nickname }
        : undefined;

      let submittedPlayerIds: string[] = [];
      let totalExpected = state.players.length;
      if (state.phase === 'RANKING') {
        submittedPlayerIds = Object.keys(state.rankings);
        totalExpected = state.players.length;
      } else if (state.phase === 'PREDICT' && target) {
        submittedPlayerIds = Object.keys(state.predictions);
        totalExpected = Math.max(0, state.players.length - 1);
      }

      return {
        gameId: config.id,
        gameTitle: config.name,
        rankLabels: config.rankLabels,
        phase: state.phase,
        round: state.round,
        totalRounds: state.totalRounds,
        phaseEndsAt,
        phaseDurationMs: state.phaseDurationMs,
        serverNow: Date.now(),
        transition: state.transition ?? undefined,
        submittedCount: submittedPlayerIds.length,
        totalExpected,
        submittedPlayerIds,
        targetPlayer: targetRef,
        turnIndex: state.turnIndex,
        totalTurns: state.turnOrder.length,
        predictScenarios:
          state.phase === 'PREDICT' ? state.predictDisplayOrder : undefined,
        revealCards:
          state.phase === 'REVEAL' ? (state.lastRevealCards ?? undefined) : undefined,
        turnStats:
          state.phase === 'TURN_STATS' ? (state.lastTurnStats ?? undefined) : undefined,
        scoreboard:
          state.phase === 'SCOREBOARD' || state.phase === 'FINAL_RESULTS'
            ? buildScoreboard(state)
            : undefined,
      };
    },

    getPlayerView(
      state: RankingEngineState,
      playerId: string,
      phaseEndsAt: number | null
    ): RankingGamePlayerState {
      const target =
        state.turnOrder.length > 0 ? getTargetPlayer(state) : undefined;
      const targetRef: RankingPlayerRef | undefined = target
        ? { id: target.id, nickname: target.nickname }
        : undefined;
      const isTargetPlayer = Boolean(target && target.id === playerId);

      let hasSubmitted = false;
      let scenarios: string[] = [];
      let mySubmittedRanking: string[] | undefined;

      if (state.phase === 'RANKING') {
        scenarios =
          state.draftRankings[playerId] ?? state.assignedScenarios[playerId] ?? [];
        hasSubmitted = Boolean(state.rankings[playerId]);
        mySubmittedRanking = state.rankings[playerId];
      } else if (state.phase === 'PREDICT') {
        scenarios = state.draftPredictions[playerId] ?? state.predictDisplayOrder;
        hasSubmitted = isTargetPlayer ? true : Boolean(state.predictions[playerId]);
        mySubmittedRanking = state.predictions[playerId];
      }

      let myRevealCards: RankingRevealCardPredictor[] | undefined;
      let targetRevealCards: RankingRevealCardHost[] | undefined;

      if (state.phase === 'REVEAL' && target) {
        if (isTargetPlayer) {
          targetRevealCards = state.lastRevealCards ?? undefined;
        } else {
          const actual = state.rankings[target.id] ?? [];
          const guess = state.predictions[playerId] ?? [];
          myRevealCards = actual.map((actualText, idx) => {
            const predictedText = guess[idx] ?? '';
            return {
              rank: idx + 1,
              predictedText,
              actualText,
              isCorrect: predictedText === actualText,
            };
          });
        }
      }

      const myTurnPoints =
        state.phase === 'TURN_STATS' && !isTargetPlayer
          ? state.lastTurnStats?.predictorScores.find((p) => p.playerId === playerId)?.points
          : undefined;

      return {
        gameId: config.id,
        gameTitle: config.name,
        rankLabels: config.rankLabels,
        phase: state.phase,
        round: state.round,
        totalRounds: state.totalRounds,
        phaseEndsAt,
        phaseDurationMs: state.phaseDurationMs,
        serverNow: Date.now(),
        transition: state.transition ?? undefined,
        myScore: state.scores[playerId] ?? 0,
        hasSubmitted,
        scenarios,
        mySubmittedRanking,
        targetPlayer: targetRef,
        isTargetPlayer,
        turnIndex: state.turnIndex,
        totalTurns: state.turnOrder.length,
        myRevealCards,
        targetRevealCards,
        turnStats:
          state.phase === 'TURN_STATS' ? (state.lastTurnStats ?? undefined) : undefined,
        myTurnPoints,
        scoreboard:
          state.phase === 'SCOREBOARD' || state.phase === 'FINAL_RESULTS'
            ? buildScoreboard(state)
            : undefined,
      };
    },

    getScores(state: RankingEngineState) {
      return { ...state.scores };
    },
  };
}
