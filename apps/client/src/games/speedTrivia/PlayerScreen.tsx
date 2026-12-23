import type { SpeedTriviaAction, SpeedTriviaPlayerState } from '@game-night/shared';
import { useCountdown } from '../../hooks/useCountdown';

interface PlayerScreenProps {
  gameState: SpeedTriviaPlayerState;
  onAction: (action: SpeedTriviaAction) => void;
  actionError: string | null;
}

export function SpeedTriviaPlayerScreen({
  gameState,
  onAction,
  actionError,
}: PlayerScreenProps) {
  const secondsLeft = useCountdown(gameState.phaseEndsAt);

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

      {gameState.phase === 'CATEGORY_SELECT' && (
        <>
          {gameState.isCategoryPicker && gameState.categoryChoices ? (
            <div className="space-y-3">
              <p className="text-sm font-semibold text-amber-300">
                You&apos;re in the lead! Pick the next category:
              </p>
              {gameState.categoryChoices.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onAction({ type: 'SELECT_CATEGORY', category: cat })}
                  className="w-full rounded-xl border border-amber-500/50 bg-slate-950 px-4 py-3.5 text-left text-base font-bold text-white transition hover:border-amber-400 hover:bg-slate-800"
                >
                  {cat}
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-amber-300">
                {gameState.leaderName ?? 'Leader'} is picking the category...
              </p>
              <p className="text-sm text-slate-400 mt-1">Get ready for the next question!</p>
            </div>
          )}
        </>
      )}

      {gameState.phase === 'QUESTION' && gameState.options && (
        <div className="space-y-4">
          <p className="text-xs uppercase tracking-wider text-amber-400">{gameState.category}</p>
          <p className="text-base font-bold text-white">{gameState.question}</p>

          {gameState.imageUrl && (
            <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 p-3">
              <img
                src={gameState.imageUrl}
                alt="Mystery logo"
                className="h-full w-full object-contain select-none"
                draggable={false}
              />
            </div>
          )}

          {gameState.hasAnswered ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">Answer locked in!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for other players...</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {gameState.options.map((opt, idx) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onAction({ type: 'SUBMIT_ANSWER', optionId: opt.id })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3.5 text-left text-base font-semibold text-white transition hover:border-amber-400 hover:bg-slate-800 flex items-center gap-3"
                >
                  <span className="font-mono text-sm font-bold text-amber-400">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{opt.text}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {gameState.phase === 'ANSWER_REVEAL' && gameState.lastResult && (
        <div
          className={`rounded-xl border p-6 text-center space-y-2 ${
            gameState.lastResult.isCorrect
              ? 'border-emerald-600 bg-emerald-950/40'
              : 'border-rose-800 bg-rose-950/40'
          }`}
        >
          <p className="text-lg font-bold text-white">
            {gameState.lastResult.isCorrect
              ? `Correct! +${gameState.lastResult.pointsEarned} pts`
              : 'Wrong!'}
          </p>
          <p className="text-sm text-slate-300">
            Answer: <span className="font-semibold">{gameState.lastResult.correctAnswer}</span>
          </p>
        </div>
      )}

      {(gameState.phase === 'ROUND_SCOREBOARD' || gameState.phase === 'FINAL_RESULTS') && (
        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center space-y-2">
          <p className="text-lg font-bold text-white">
            {gameState.phase === 'FINAL_RESULTS' ? 'Game Over!' : 'Round Complete'}
          </p>
          <p className="text-sm text-amber-300">Your Score: {gameState.myScore} pts</p>
        </div>
      )}
    </div>
  );
}
