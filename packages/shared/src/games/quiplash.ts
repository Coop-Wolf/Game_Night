export type QuiplashPhase =
  | 'PROMPT_WRITING'
  | 'TRANSITION'
  | 'VOTING'
  | 'MATCHUP_REVEAL'
  | 'ROUND_SCOREBOARD'
  | 'FINAL_RESULTS';

export interface QuiplashTransitionInfo {
  eyebrow: string;
  headline: string;
  subtitle: string;
}

export interface QuiplashAnswerReveal {
  id: string;
  text: string;
  authorName: string;
  votes: number;
  voterNames: string[];
  pointsEarned: number;
  isQuiplash: boolean;
}

export interface QuiplashScoreEntry {
  playerId: string;
  nickname: string;
  score: number;
}

export interface QuiplashHostState {
  phase: QuiplashPhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  phaseDurationMs: number | null;
  serverNow: number;
  transition?: QuiplashTransitionInfo;
  submittedCount: number;
  totalExpected: number;
  matchupIndex: number;
  totalMatchups: number;
  currentMatchup?: {
    prompt: string;
    answers: { id: string; text: string }[];
  };
  revealMatchup?: {
    prompt: string;
    answers: QuiplashAnswerReveal[];
  };
  scoreboard?: QuiplashScoreEntry[];
}

export interface QuiplashPlayerState {
  phase: QuiplashPhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  phaseDurationMs: number | null;
  serverNow: number;
  transition?: QuiplashTransitionInfo;
  assignedPrompts?: {
    promptId: string;
    prompt: string;
    submitted: boolean;
  }[];
  votingMatchup?: {
    matchupId: string;
    prompt: string;
    options: { id: string; text: string }[];
    canVote: boolean;
    hasVoted: boolean;
  };
  myScore: number;
  scoreboard?: QuiplashScoreEntry[];
}

export type QuiplashAction =
  | { type: 'SUBMIT_ANSWER'; promptId: string; text: string }
  | { type: 'CAST_VOTE'; matchupId: string; answerId: string };
