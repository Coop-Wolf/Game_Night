import { useState, type FormEvent } from 'react';
import type { WhoSaidThatAction, WhoSaidThatPlayerState } from '@game-night/shared';
import { useCountdown } from '../../hooks/useCountdown';

interface PlayerScreenProps {
  gameState: WhoSaidThatPlayerState;
  onAction: (action: WhoSaidThatAction) => void;
  actionError: string | null;
}

export function WhoSaidThatPlayerScreen({
  gameState,
  onAction,
  actionError,
}: PlayerScreenProps) {
  const secondsLeft = useCountdown(gameState.phaseEndsAt);
  const [answerDraft, setAnswerDraft] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = answerDraft.trim();
    if (!text) return;
    onAction({ type: 'SUBMIT_ANSWER', text });
    setAnswerDraft('');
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

      {gameState.phase === 'ANSWER_PROMPT' && (
        <>
          {gameState.hasSubmittedAnswer ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">Answer submitted!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for other players...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-base font-bold text-white">{gameState.prompt}</p>
              <input
                type="text"
                maxLength={80}
                value={answerDraft}
                onChange={(e) => setAnswerDraft(e.target.value)}
                placeholder="Type your honest (or wild) answer..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-base text-white placeholder:text-slate-600 focus:border-violet-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!answerDraft.trim()}
                className="w-full rounded-xl bg-violet-600 px-4 py-3 font-semibold text-white hover:bg-violet-500 disabled:opacity-40"
              >
                Submit Answer
              </button>
            </form>
          )}
        </>
      )}

      {gameState.phase === 'GUESS_AUTHOR' && (
        <>
          {gameState.isAuthor ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-violet-300">Your answer is on the TV!</p>
              <p className="text-sm text-slate-400 mt-1">
                Keep a straight face while others guess!
              </p>
            </div>
          ) : gameState.hasGuessed ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">Guess locked in!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for everyone else...</p>
            </div>
          ) : (
            <div className="space-y-3">
              {gameState.featuredAnswer && (
                <div className="rounded-xl border border-violet-500/40 bg-slate-950 px-4 py-3 text-center">
                  <p className="text-xs uppercase tracking-wider text-violet-400">
                    Who wrote this?
                  </p>
                  <p className="text-base font-bold text-white mt-0.5">
                    &ldquo;{gameState.featuredAnswer}&rdquo;
                  </p>
                </div>
              )}

              <div className="space-y-2">
                {(gameState.candidates ?? []).map((player) => (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() =>
                      onAction({ type: 'GUESS_AUTHOR', targetPlayerId: player.id })
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3.5 text-left text-base font-semibold text-white transition hover:border-violet-400 hover:bg-slate-800"
                  >
                    {player.nickname}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {gameState.phase === 'REVEAL' && gameState.lastResult && (
        <div
          className={`rounded-xl border p-6 text-center space-y-2 ${
            gameState.lastResult.pointsEarned > 0
              ? 'border-violet-500 bg-violet-950/40'
              : 'border-slate-800 bg-slate-950/70'
          }`}
        >
          {gameState.isAuthor ? (
            <>
              <p className="text-lg font-bold text-violet-300">
                Author Bonus: +{gameState.lastResult.pointsEarned} pts
              </p>
              <p className="text-sm text-slate-400">Look at the TV to see who knew you!</p>
            </>
          ) : gameState.lastResult.isCorrect ? (
            <>
              <p className="text-lg font-bold text-emerald-400">
                Nailed it! +{gameState.lastResult.pointsEarned} pts
              </p>
              <p className="text-sm text-slate-300">
                It was {gameState.lastResult.authorName}!
              </p>
            </>
          ) : (
            <>
              <p className="text-lg font-bold text-rose-300">Not quite!</p>
              <p className="text-sm text-slate-300">
                It was <span className="font-semibold">{gameState.lastResult.authorName}</span>.
              </p>
            </>
          )}
        </div>
      )}

      {(gameState.phase === 'ROUND_SCOREBOARD' || gameState.phase === 'FINAL_RESULTS') && (
        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center space-y-2">
          <p className="text-lg font-bold text-white">
            {gameState.phase === 'FINAL_RESULTS' ? 'Game Over!' : 'Round Complete'}
          </p>
          <p className="text-sm text-violet-300">Your Score: {gameState.myScore} pts</p>
        </div>
      )}
    </div>
  );
}
