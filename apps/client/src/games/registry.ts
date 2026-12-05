import type { ComponentType } from 'react';
import { FibbageHostScreen } from './fibbage/HostScreen';
import { FibbagePlayerScreen } from './fibbage/PlayerScreen';
import { QuiplashHostScreen } from './quiplash/HostScreen';
import { QuiplashPlayerScreen } from './quiplash/PlayerScreen';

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
};

export function getGameUI(gameId: string | null): RegisteredGameUI | null {
  if (!gameId) return null;
  return gameUIRegistry[gameId] ?? null;
}
