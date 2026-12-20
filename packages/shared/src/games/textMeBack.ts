export type TextMeBackPhase =
  | 'WRITING'
  | 'TRANSITION'
  | 'VOTING'
  | 'MATCHUP_REVEAL'
  | 'ROUND_WINNER'
  | 'ROUND_SCOREBOARD'
  | 'FINAL_RESULTS';

export interface TextMeBackTransitionInfo {
  eyebrow: string;
  headline: string;
  subtitle: string;
}

export interface TextMeBackReplyOption {
  id: string;
  text: string;
}

export interface TextMeBackMatchupReveal {
  matchupId: string;
  replyA: TextMeBackReplyOption;
  replyB: TextMeBackReplyOption;
  votesA: number;
  votesB: number;
  winnerId: string;
  loserId: string;
  isTie: boolean;
  reQueuedLoser: boolean;
  tapbackDurationMs: number;
}

export interface TextMeBackRoundWinner {
  replyId: string;
  text: string;
  authorId: string;
  authorName: string;
  matchupWins: number;
  roundPoints: number;
}

export interface TextMeBackScoreEntry {
  playerId: string;
  nickname: string;
  score: number;
}

export interface TextMeBackHostState {
  phase: TextMeBackPhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  phaseDurationMs: number | null;
  serverNow: number;
  contactName: string;
  promptText: string;
  transition?: TextMeBackTransitionInfo;
  submittedCount: number;
  totalPlayers: number;
  matchupIndex: number;
  remainingChallengers: number;
  currentMatchup?: {
    matchupId: string;
    replyA: TextMeBackReplyOption;
    replyB: TextMeBackReplyOption;
    votesCast: number;
    eligibleVoters: number;
  };
  revealMatchup?: TextMeBackMatchupReveal;
  roundWinner?: TextMeBackRoundWinner;
  scoreboard?: TextMeBackScoreEntry[];
}

export interface TextMeBackPlayerState {
  phase: TextMeBackPhase;
  round: number;
  totalRounds: number;
  phaseEndsAt: number | null;
  phaseDurationMs: number | null;
  serverNow: number;
  contactName: string;
  promptText: string;
  transition?: TextMeBackTransitionInfo;
  hasSubmitted: boolean;
  submittedText?: string;
  votingMatchup?: {
    matchupId: string;
    replyA: TextMeBackReplyOption;
    replyB: TextMeBackReplyOption;
    canVote: boolean;
    hasVoted: boolean;
    votedReplyId?: string;
  };
  roundWinner?: TextMeBackRoundWinner;
  myScore: number;
  scoreboard?: TextMeBackScoreEntry[];
}

export type TextMeBackAction =
  | { type: 'SUBMIT_REPLY'; text: string }
  | { type: 'CAST_VOTE'; matchupId: string; replyId: string };
