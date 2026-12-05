import { useState, type FormEvent } from 'react';
import type { SketchAction, SketchPlayerState } from '@game-night/shared';
import { useCountdown } from '../../hooks/useCountdown';
import { DrawingPad } from './DrawingPad';

interface PlayerScreenProps {
  gameState: SketchPlayerState;
  onAction: (action: SketchAction) => void;
  actionError: string | null;
}

export function SketchPlayerScreen({
  gameState,
  onAction,
  actionError,
}: PlayerScreenProps) {
  const secondsLeft = useCountdown(gameState.phaseEndsAt);
  const [titleDraft, setTitleDraft] = useState('');

  const handleSubmitTitle = (e: FormEvent) => {
    e.preventDefault();
    const text = titleDraft.trim();
    if (!text) return;
    onAction({ type: 'SUBMIT_TITLE', text });
    setTitleDraft('');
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

      {gameState.phase === 'DRAWING' && (
        <>
          {gameState.hasSubmittedDrawing ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">Masterpiece submitted!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for other artists...</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-4 py-3 text-center">
                <p className="text-xs uppercase tracking-wider text-pink-400">Your Prompt</p>
                <p className="text-base font-bold text-white mt-0.5">{gameState.myPrompt}</p>
              </div>
              <DrawingPad
                onSubmit={(imageDataUrl) =>
                  onAction({ type: 'SUBMIT_DRAWING', imageDataUrl })
                }
              />
            </div>
          )}
        </>
      )}

      {gameState.phase === 'WRITE_TITLES' && (
        <>
          {gameState.isArtist ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-pink-300">That&apos;s your drawing on the TV!</p>
              <p className="text-sm text-slate-400 mt-1">
                Sit tight while everyone else writes fake titles.
              </p>
            </div>
          ) : gameState.hasSubmittedTitle ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">Title submitted!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for other players...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmitTitle} className="space-y-4">
              <p className="text-sm text-slate-300">
                Look at the TV and write a believable title for this drawing:
              </p>
              <input
                type="text"
                maxLength={60}
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                placeholder="What is this drawing?"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-base text-white placeholder:text-slate-600 focus:border-pink-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!titleDraft.trim()}
                className="w-full rounded-xl bg-pink-600 px-4 py-3 font-semibold text-white hover:bg-pink-500 disabled:opacity-40"
              >
                Submit Title
              </button>
            </form>
          )}
        </>
      )}

      {gameState.phase === 'PICK_TITLE' && (
        <>
          {gameState.isArtist ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-pink-300">Players are guessing your drawing!</p>
              <p className="text-sm text-slate-400 mt-1">
                You earn +500 pts for everyone who guesses right.
              </p>
            </div>
          ) : gameState.hasPicked ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">Guess locked in!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for everyone else...</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-400">
                Pick the real prompt (your own bluff is hidden):
              </p>
              {(gameState.options ?? []).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onAction({ type: 'PICK_TITLE', optionId: opt.id })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3.5 text-left text-base font-semibold text-white transition hover:border-pink-500 hover:bg-slate-800"
                >
                  {opt.text}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {gameState.phase === 'REVEAL' && (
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
          <p className="text-sm text-pink-300">Your Score: {gameState.myScore} pts</p>
        </div>
      )}
    </div>
  );
}
