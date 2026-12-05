import type { MostLikelyAction, MostLikelyPlayerState } from '@game-night/shared';
import { useCountdown } from '../../hooks/useCountdown';

interface PlayerScreenProps {
  gameState: MostLikelyPlayerState;
  onAction: (action: MostLikelyAction) => void;
  actionError: string | null;
}

export function MostLikelyPlayerScreen({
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

      {gameState.phase === 'VOTING' && (
        <div className="space-y-4">
          <p className="text-base font-bold text-white">{gameState.prompt}</p>

          {gameState.hasVoted ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">Vote locked in!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for other players...</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-400">
                Tap a player (vote yourself &amp; win for +1,000 pts!):
              </p>
              {gameState.candidates.map((player) => (
                <button
                  key={player.id}
                  type="button"
                  onClick={() =>
                    onAction({ type: 'CAST_VOTE', targetPlayerId: player.id })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3.5 text-left text-base font-semibold text-white transition hover:border-cyan-400 hover:bg-slate-800"
                >
                  {player.nickname}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {gameState.phase === 'REVEAL' && gameState.lastResult && (
        <div
          className={`rounded-xl border p-6 text-center space-y-2 ${
            gameState.lastResult.pointsEarned > 0
              ? 'border-cyan-500 bg-cyan-950/40'
              : 'border-slate-800 bg-slate-950/70'
          }`}
        >
          {gameState.lastResult.wonSelfBonus ? (
            <>
              <p className="text-lg font-extrabold text-amber-300">
                Self-Awareness Bonus! +1,000 pts
              </p>
              <p className="text-sm text-slate-300">
                You owned it and the room agreed!
              </p>
            </>
          ) : gameState.lastResult.isWinnerVote ? (
            <>
              <p className="text-lg font-bold text-cyan-300">
                Matched the group! +{gameState.lastResult.pointsEarned} pts
              </p>
              <p className="text-sm text-slate-400">Look at the TV for the breakdown.</p>
            </>
          ) : (
            <>
              <p className="text-lg font-bold text-slate-300">No consensus points</p>
              <p className="text-sm text-slate-400">Look at the TV to see who won!</p>
            </>
          )}
        </div>
      )}

      {(gameState.phase === 'ROUND_SCOREBOARD' || gameState.phase === 'FINAL_RESULTS') && (
        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center space-y-2">
          <p className="text-lg font-bold text-white">
            {gameState.phase === 'FINAL_RESULTS' ? 'Game Over!' : 'Round Complete'}
          </p>
          <p className="text-sm text-cyan-300">Your Score: {gameState.myScore} pts</p>
        </div>
      )}
    </div>
  );
}
