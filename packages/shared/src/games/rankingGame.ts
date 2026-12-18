export type RankingGamePhase =
  | 'RANKING'
  | 'TRANSITION'
  | 'PREDICT'
  | 'REVEAL'
  | 'TURN_STATS'
  | 'SCOREBOARD'
  | 'FINAL_RESULTS';

export interface RankingPlayerRef {
  id: string;
  nickname: string;
}

export interface RankingTransitionInfo {
  eyebrow: string;
  headline: string;
  subtitle: string;
  targetPlayer?: RankingPlayerRef;
}

export interface RankingRevealCardHost {
  rank: number; // 1..5 (1 = top/worst, 5 = bottom/least bad)
  text: string;
  groupAccuracyPct: number;
  correctCount: number;
  totalPredictors: number;
}

export interface RankingRevealCardPredictor {
  rank: number; // 1..5
  predictedText: string;
  actualText: string;
  isCorrect: boolean;
}

export interface RankingRankStat {
  rank: number;
  label: string;
  text: string;
  accuracyPct: number;
}

export interface RankingPredictorTurnScore {
  playerId: string;
  nickname: string;
  points: number;
}

export interface RankingTurnStats {
  targetPlayer: RankingPlayerRef;
  overallAccuracyPct: number;
  isSinglePredictor: boolean;
  singlePredictor?: {
    playerId: string;
    nickname: string;
    points: number;
    accuracyPct: number;
  };
  mindReaders: RankingPredictorTurnScore[];
  completelyClueless: RankingPredictorTurnScore[];
  bestPredictedRank: RankingRankStat;
  worstPredictedRank: RankingRankStat;
  predictorScores: RankingPredictorTurnScore[];
}

export interface RankingScoreEntry {
  playerId: string;
  nickname: string;
  score: number;
}

export interface RankingGameHostState {
  gameId: string;
  gameTitle: string;
  rankLabels: [string, string, string, string, string];
  phase: RankingGamePhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  phaseDurationMs: number | null;
  serverNow: number;
  transition?: RankingTransitionInfo;
  submittedCount: number;
  totalExpected: number;
  submittedPlayerIds: string[];
  targetPlayer?: RankingPlayerRef;
  turnIndex: number;
  totalTurns: number;
  predictScenarios?: string[];
  revealCards?: RankingRevealCardHost[];
  turnStats?: RankingTurnStats;
  scoreboard?: RankingScoreEntry[];
}

export interface RankingGamePlayerState {
  gameId: string;
  gameTitle: string;
  rankLabels: [string, string, string, string, string];
  phase: RankingGamePhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  phaseDurationMs: number | null;
  serverNow: number;
  transition?: RankingTransitionInfo;
  myScore: number;
  hasSubmitted: boolean;
  scenarios: string[];
  mySubmittedRanking?: string[];
  targetPlayer?: RankingPlayerRef;
  isTargetPlayer: boolean;
  turnIndex: number;
  totalTurns: number;
  myRevealCards?: RankingRevealCardPredictor[];
  targetRevealCards?: RankingRevealCardHost[];
  turnStats?: RankingTurnStats;
  myTurnPoints?: number;
  scoreboard?: RankingScoreEntry[];
}

export type RankingGameAction =
  | {
      type: 'SUBMIT_RANKING';
      ranking: string[];
    }
  | {
      type: 'SAVE_DRAFT_RANKING';
      ranking: string[];
    }
  | {
      type: 'SUBMIT_PREDICTION';
      ranking: string[];
    }
  | {
      type: 'SAVE_DRAFT_PREDICTION';
      ranking: string[];
    };
