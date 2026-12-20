import type { ComponentType } from 'react';
import { ClosestWinsHostScreen } from './closestWins/HostScreen';
import { ClosestWinsPlayerScreen } from './closestWins/PlayerScreen';
import { DrawAndPassHostScreen } from './drawAndPass/HostScreen';
import { DrawAndPassPlayerScreen } from './drawAndPass/PlayerScreen';
import { FibbageHostScreen } from './fibbage/HostScreen';
import { FibbagePlayerScreen } from './fibbage/PlayerScreen';
import { MostLikelyHostScreen } from './mostLikely/HostScreen';
import { MostLikelyPlayerScreen } from './mostLikely/PlayerScreen';
import { QuiplashHostScreen } from './quiplash/HostScreen';
import { QuiplashPlayerScreen } from './quiplash/PlayerScreen';
import { RankingGameHostScreen } from './rankingGame/HostScreen';
import { RankingGamePlayerScreen } from './rankingGame/PlayerScreen';
import { ShirtShowdownHostScreen } from './shirtShowdown/HostScreen';
import { ShirtShowdownPlayerScreen } from './shirtShowdown/PlayerScreen';
import { SketchHostScreen } from './sketch/HostScreen';
import { SketchPlayerScreen } from './sketch/PlayerScreen';
import { SpeedTriviaHostScreen } from './speedTrivia/HostScreen';
import { SpeedTriviaPlayerScreen } from './speedTrivia/PlayerScreen';
import { TextMeBackHostScreen } from './textMeBack/HostScreen';
import { TextMeBackPlayerScreen } from './textMeBack/PlayerScreen';
import { WhoSaidThatHostScreen } from './whoSaidThat/HostScreen';
import { WhoSaidThatPlayerScreen } from './whoSaidThat/PlayerScreen';

interface RegisteredGameUI {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  HostScreen: ComponentType<{
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    gameState: any;
    onNextPhase: () => void;
    onReturnToLobby: () => void;
  }>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  PlayerScreen: ComponentType<{
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    gameState: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onAction: (action: any) => void;
    actionError: string | null;
  }>;
}

const gameUIRegistry: Record<string, RegisteredGameUI> = {
  quiplash: {
    HostScreen: QuiplashHostScreen,
    PlayerScreen: QuiplashPlayerScreen,
  },
  fibbage: {
    HostScreen: FibbageHostScreen,
    PlayerScreen: FibbagePlayerScreen,
  },
  'speed-trivia': {
    HostScreen: SpeedTriviaHostScreen,
    PlayerScreen: SpeedTriviaPlayerScreen,
  },
  sketch: {
    HostScreen: SketchHostScreen,
    PlayerScreen: SketchPlayerScreen,
  },
  'most-likely': {
    HostScreen: MostLikelyHostScreen,
    PlayerScreen: MostLikelyPlayerScreen,
  },
  'shirt-showdown': {
    HostScreen: ShirtShowdownHostScreen,
    PlayerScreen: ShirtShowdownPlayerScreen,
  },
  'who-said-that': {
    HostScreen: WhoSaidThatHostScreen,
    PlayerScreen: WhoSaidThatPlayerScreen,
  },
  'draw-and-pass': {
    HostScreen: DrawAndPassHostScreen,
    PlayerScreen: DrawAndPassPlayerScreen,
  },
  'closest-wins': {
    HostScreen: ClosestWinsHostScreen,
    PlayerScreen: ClosestWinsPlayerScreen,
  },
  'worst-case': {
    HostScreen: RankingGameHostScreen,
    PlayerScreen: RankingGamePlayerScreen,
  },
  'best-case': {
    HostScreen: RankingGameHostScreen,
    PlayerScreen: RankingGamePlayerScreen,
  },
  'most-likely-happen': {
    HostScreen: RankingGameHostScreen,
    PlayerScreen: RankingGamePlayerScreen,
  },
  'text-me-back': {
    HostScreen: TextMeBackHostScreen,
    PlayerScreen: TextMeBackPlayerScreen,
  },
};

export function getGameUI(gameId: string | null): RegisteredGameUI | null {
  if (!gameId) return null;
  return gameUIRegistry[gameId] ?? null;
}
