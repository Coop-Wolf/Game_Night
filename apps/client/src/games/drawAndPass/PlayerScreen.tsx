import { useState, type FormEvent } from 'react';
import type { DrawPassAction, DrawPassPlayerState } from '@game-night/shared';
import { useCountdown } from '../../hooks/useCountdown';
import { DrawingPad } from '../sketch/DrawingPad';

interface PlayerScreenProps {
  gameState: DrawPassPlayerState;
  onAction: (action: DrawPassAction) => void;
  actionError: string | null;
}

export function DrawAndPassPlayerScreen({
  gameState,
  onAction,
  actionError,
}: PlayerScreenProps) {
  const secondsLeft = useCountdown(gameState.phaseEndsAt);
  const [guessDraft, setGuessDraft] = useState('');

  const handleSubmitGuess = (e: FormEvent) => {
    e.preventDefault();
    const text = guessDraft.trim();
    if (!text) return;
    onAction({ type: 'SUBMIT_GUESS', text });
    setGuessDraft('');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
        {gameState.phase === 'DRAW' || gameState.phase === 'GUESS' ? (
          <span>
            Step {gameState.step}/{gameState.totalSteps}
          </span>
        ) : (
          <span>Draw &amp; Pass</span>
        )}
        {secondsLeft !== null && (
          <span className="font-mono text-sm font-bold text-amber-400">{secondsLeft}s</span>
        )}
      </div>

      {actionError && (
        <p className="rounded-lg border border-rose-800/70 bg-rose-950/50 px-3 py-2 text-xs text-rose-300">
          {actionError}
        </p>
      )}

      {gameState.phase === 'DRAW' && (
        <>
          {gameState.hasSubmitted ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">Drawing passed along!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for other players...</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-4 py-3 text-center">
                <p className="text-xs uppercase tracking-wider text-teal-400">Draw This</p>
                <p className="text-base font-bold text-white mt-0.5">
                  {gameState.promptToDraw}
                </p>
              </div>
              <DrawingPad
                key={`step-${gameState.step}`}
                onSubmit={(imageDataUrl) =>
                  onAction({ type: 'SUBMIT_DRAWING', imageDataUrl })
                }
              />
            </div>
          )}
        </>
      )}

      {gameState.phase === 'GUESS' && (
        <>
          {gameState.hasSubmitted ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">Guess passed along!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for other players...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmitGuess} className="space-y-4">
              {gameState.imageToGuess ? (
                <img
                  src={gameState.imageToGuess}
                  alt="Drawing to guess"
                  className="mx-auto w-56 h-56 rounded-2xl border-2 border-slate-700 bg-white object-contain"
                />
              ) : (
                <p className="text-center text-sm text-slate-400">
                  (No drawing was submitted—take a wild guess!)
                </p>
              )}
              <input
                type="text"
                maxLength={60}
                value={guessDraft}
                onChange={(e) => setGuessDraft(e.target.value)}
                placeholder="What is this a drawing of?"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-base text-white placeholder:text-slate-600 focus:border-teal-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!guessDraft.trim()}
                className="w-full rounded-xl bg-teal-600 px-4 py-3 font-semibold text-white hover:bg-teal-500 disabled:opacity-40"
              >
                Submit Guess
              </button>
            </form>
          )}
        </>
      )}

      {gameState.phase === 'SHOWCASE' && (
        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
          <p className="font-semibold text-white">Look at the TV!</p>
          <p className="text-sm text-slate-400 mt-1">
            Viewing sketchbook {gameState.showcaseIndex + 1} of {gameState.totalChains}.
          </p>
        </div>
      )}

      {gameState.phase === 'FINISHED' && (
        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
          <p className="text-lg font-bold text-white">Game Over!</p>
          <p className="text-sm text-teal-300 mt-1">Waiting for the host...</p>
        </div>
      )}
    </div>
  );
}
