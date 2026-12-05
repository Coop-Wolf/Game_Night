export type DrawPassPhase = 'DRAW' | 'GUESS' | 'SHOWCASE' | 'FINISHED';

export interface DrawPassStepEntry {
  stepIndex: number;
  kind: 'PROMPT' | 'DRAWING' | 'GUESS';
  authorName: string;
  content: string;
}

export interface DrawPassHostState {
  phase: DrawPassPhase;
  step: number;
  totalSteps: number;
  phaseEndsAt: number | null;
  submittedCount: number;
  totalExpected: number;
  showcaseIndex: number;
  totalChains: number;
  currentChain?: {
    ownerName: string;
    entries: DrawPassStepEntry[];
  };
}

export interface DrawPassPlayerState {
  phase: DrawPassPhase;
  step: number;
  totalSteps: number;
  phaseEndsAt: number | null;
  hasSubmitted: boolean;
  promptToDraw?: string;
  imageToGuess?: string;
  showcaseIndex: number;
  totalChains: number;
}

export type DrawPassAction =
  | { type: 'SUBMIT_DRAWING'; imageDataUrl: string }
  | { type: 'SUBMIT_GUESS'; text: string };
