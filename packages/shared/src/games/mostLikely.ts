export type MostLikelyPhase =
  | 'VOTING'
  | 'REVEAL'
  | 'ROUND_SCOREBOARD'
  | 'FINAL_RESULTS';

export interface MostLikelyCandidate {
  id: string;
  nickname: string;
}

export interface MostLikelyRevealEntry {
  playerId: string;
  nickname: string;
  votes: number;
  voterNames: string[];
  isWinner: boolean;
}

export interface MostLikelyScoreEntry {
  playerId: string;
  nickname: string;
  score: number;
}

export interface MostLikelyHostState {
  phase: MostLikelyPhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  prompt: string;
  submittedCount: number;
  totalExpected: number;
  reveal?: {
    prompt: string;
    isUnanimous: boolean;
    results: MostLikelyRevealEntry[];
  };
  scoreboard?: MostLikelyScoreEntry[];
}

export interface MostLikelyPlayerState {
  phase: MostLikelyPhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  prompt: string;
  candidates: MostLikelyCandidate[];
  hasVoted: boolean;
  myVoteId?: string;
  lastResult?: {
    pointsEarned: number;
    wonSelfBonus: boolean;
    isWinnerVote: boolean;
  };
  myScore: number;
  scoreboard?: MostLikelyScoreEntry[];
}

export type MostLikelyAction = {
  type: 'CAST_VOTE';
  targetPlayerId: string;
};
