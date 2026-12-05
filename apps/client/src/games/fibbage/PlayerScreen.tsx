import { useState, type FormEvent } from 'react';
import type { FibbageAction, FibbagePlayerState } from '@game-night/shared';
import { useCountdown } from '../../hooks/useCountdown';

interface PlayerScreenProps {
  gameState: FibbagePlayerState;
  onAction: (action: FibbageAction) => void;
  actionError: string | null;
}

export function FibbagePlayerScreen({
  gameState,
  onAction,
  actionError,
}: PlayerScreenProps) {
  const secondsLeft = useCountdown(gameState.phaseEndsAt);
  const [lieDraft, setLieDraft] = useState('');

  const handleSubmitLie = (e: FormEvent) => {
    e.preventDefault();
    const text = lieDraft.trim();
    if (!text) return;
    onAction({ type: 'SUBMIT_LIE', text });
    setLieDraft('');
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

      {gameState.phase === 'SUBMIT_LIE' && (
        <>
          {gameState.hasSubmittedLie ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">Lie submitted!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for other players...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmitLie} className="space-y-4">
              <p className="text-xs uppercase tracking-wider text-emerald-400">
                {gameState.category}
              </p>
              <p className="text-base font-bold text-white">{gameState.prompt}</p>
              <input
                type="text"
                maxLength={60}
                value={lieDraft}
                onChange={(e) => setLieDraft(e.target.value)}
                placeholder="Type a believable lie..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-base text-white placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!lieDraft.trim()}
                className="w-full rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
              >
                Submit Lie
              </button>
            </form>
          )}
        </>
      )}

      {gameState.phase === 'PICK_ANSWER' && gameState.options && (
        <div className="space-y-4">
          <p className="text-base font-bold text-white">{gameState.prompt}</p>

          {gameState.hasPicked ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">Answer locked in!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for everyone else...</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-400">Pick the real answer (your lie is hidden):</p>
              {gameState.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onAction({ type: 'PICK_ANSWER', optionId: opt.id })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3.5 text-left text-base font-semibold text-white transition hover:border-emerald-500 hover:bg-slate-800"
                >
                  {opt.text}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {gameState.phase === 'REVEAL_TRUTH' && (
        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
          <p className="font-semibold text-white">Look at the TV!</p>
          <p className="text-sm text-slate-400 mt-1">Seeing who got fooled...</p>
        </div>
      )}

      {(gameState.phase === 'ROUND_SCOREBOARD' || gameState.phase === 'FINAL_RESULTS') && (
        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center space-y-2">
          <p className="text-lg font-bold text-white">
            {gameState.phase === 'FINAL_RESULTS' ? 'Game Over!' : 'Round Complete'}
          </p>
          <p className="text-sm text-emerald-300">Your Score: {gameState.myScore} pts</p>
        </div>
      )}
    </div>
  );
}
