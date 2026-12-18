import { createContext, useContext } from 'react';

const GamePauseContext = createContext(false);

export const GamePauseProvider = GamePauseContext.Provider;

export function useIsGamePaused(): boolean {
  return useContext(GamePauseContext);
}
