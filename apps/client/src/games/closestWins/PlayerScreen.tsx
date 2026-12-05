import { useState, type FormEvent } from 'react';
import type { ClosestWinsAction, ClosestWinsPlayerState } from '@game-night/shared';
import { useCountdown } from '../../hooks/useCountdown';

interface PlayerScreenProps {
  gameState: ClosestWinsPlayerState;
  onAction: (action: ClosestWinsAction) => void;
  actionError: string | null;
}

export function ClosestWinsPlayerScreen({
  gameState,
  onAction,
  actionError,
}: PlayerScreenProps) {
  const secondsLeft = useCountdown(gameState.phaseEndsAt);
  const [draft, setDraft] = useState('');

  const parsedValue = Number(draft.replace(/,/g, '').trim());
  const isValidNumber = draft.trim().length > 0 && Number.isFinite(parsedValue);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isValidNumber) return;
    onAction({ type: 'SUBMIT_GUESS', value: parsedValue });
    setDraft('');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
        <span>
          Round {gameState.round}/{gameState.totalRounds}
        </span>
        <span>Score: {gameState.myScore}</span>
        {secondsLeft !== null && (
          <span className="font-mono text-sm font-bold text-amber-400">{secondsLeft}s</span>
        )}
      </div>

      {actionError && (
        <p className="rounded-lg border border-rose-800/70 bg-rose-950/50 px-3 py-2 text-xs text-rose-300">
          {actionError}
        </p>
      )}

      {gameState.phase === 'GUESS' && (
        <>
          {gameState.hasSubmitted ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center space-y-1">
              <p className="font-semibold text-emerald-400">Guess locked in!</p>
              <p className="font-mono text-lg font-bold text-white">
                {gameState.myGuess?.toLocaleString()} {gameState.unit}
              </p>
              <p className="text-sm text-slate-400">Waiting for other players...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-base font-bold text-white">{gameState.prompt}</p>
              <div>
                <input
                  type="text"
                  inputMode="decimal"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Enter number (${gameState.unit || 'estimate'})`}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 font-mono text-lg text-white placeholder:text-slate-600 focus:border-lime-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={!isValidNumber}
                className="w-full rounded-xl bg-lime-600 px-4 py-3 font-bold text-slate-950 hover:bg-lime-500 disabled:opacity-40"
              >
                Lock In Guess
              </button>
            </form>
          )}
        </>
      )}

      {gameState.phase === 'REVEAL' && (
        <div
          className={`rounded-xl border p-6 text-center space-y-2 ${
            gameState.lastResult && gameState.lastResult.pointsEarned > 0
              ? 'border-lime-500 bg-lime-950/40'
              : 'border-slate-800 bg-slate-950/70'
          }`}
        >
          {gameState.lastResult ? (
            <>
              <p className="text-lg font-bold text-white">
                {gameState.lastResult.isExact
                  ? `EXACT BULLSEYE! +${gameState.lastResult.pointsEarned} pts`
                  : gameState.lastResult.isClosest
                    ? `Closest Guess! +${gameState.lastResult.pointsEarned} pts`
                    : gameState.lastResult.pointsEarned > 0
                      ? `2nd Closest! +${gameState.lastResult.pointsEarned} pts`
                      : `Off by ${gameState.lastResult.diff.toLocaleString()}`}
              </p>
              <p className="text-sm text-slate-300">
                Answer: {gameState.lastResult.answer.toLocaleString()} {gameState.lastResult.unit}
              </p>
            </>
          ) : (
            <p className="text-sm text-slate-400">Look at the TV for the answer!</p>
          )}
        </div>
      )}

      {(gameState.phase === 'ROUND_SCOREBOARD' || gameState.phase === 'FINAL_RESULTS') && (
        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center space-y-2">
          <p className="text-lg font-bold text-white">
            {gameState.phase === 'FINAL_RESULTS' ? 'Game Over!' : 'Round Complete'}
          </p>
          <p className="text-sm text-lime-300">Your Score: {gameState.myScore} pts</p>
        </div>
      )}
    </div>
  );
}
