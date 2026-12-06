import type { ClosestWinsHostState } from '@game-night/shared';
import { PlayerBadge } from '../../components/PlayerBadge';
import { useCountdown } from '../../hooks/useCountdown';

interface HostScreenProps {
  gameState: ClosestWinsHostState;
  onNextPhase: () => void;
  onReturnToLobby: () => void;
}

export function ClosestWinsHostScreen({
  gameState,
  onNextPhase,
  onReturnToLobby,
}: HostScreenProps) {
  const secondsLeft = useCountdown(gameState.phaseEndsAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-lime-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-lime-300">
            Closest Wins
          </span>
          <span className="text-sm text-slate-300">
            Round {gameState.round} of {gameState.totalRounds}
          </span>
        </div>

        <div className="flex items-center gap-4">
          {secondsLeft !== null && (
            <span className="font-mono text-2xl font-black text-amber-400">
              {secondsLeft}s
            </span>
          )}
          {gameState.phase !== 'FINAL_RESULTS' ? (
            <button
              type="button"
              onClick={onNextPhase}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              Skip / Next
            </button>
          ) : (
            <button
              type="button"
              onClick={onReturnToLobby}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              Back to Lobby
            </button>
          )}
        </div>
      </div>

      {gameState.phase === 'GUESS' && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-10 text-center space-y-5">
          <p className="text-xs uppercase tracking-widest text-lime-400">
            Enter your best estimate ({gameState.unit || 'number'})
          </p>
          <h2 className="text-3xl font-extrabold text-white max-w-3xl mx-auto">
            {gameState.prompt}
          </h2>
          <p className="font-mono text-xl font-bold text-lime-400">
            {gameState.submittedCount} / {gameState.totalExpected} guesses in
          </p>
        </section>
      )}

      {gameState.phase === 'REVEAL' && gameState.reveal && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <div className="text-center space-y-2">
            <p className="text-sm text-slate-400">{gameState.reveal.prompt}</p>
            <p className="text-xs uppercase tracking-widest text-lime-400">Exact Answer</p>
            <p className="font-mono text-4xl font-black text-white">
              {gameState.reveal.answer.toLocaleString()}{' '}
              <span className="text-xl font-semibold text-slate-400">
                {gameState.reveal.unit}
              </span>
            </p>
          </div>

          <ul className="space-y-2.5 max-w-2xl mx-auto">
            {gameState.reveal.entries.map((entry) => (
              <li
                key={entry.playerId}
                className={`flex items-center justify-between rounded-xl border px-5 py-3.5 ${
                  entry.rank === 1
                    ? 'border-lime-400 bg-lime-950/40'
                    : 'border-slate-800 bg-slate-950/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-base font-bold text-slate-400">
                    #{entry.rank}
                  </span>
                  <PlayerBadge playerId={entry.playerId} name={entry.nickname} size="md" />
                  {entry.isExact && (
                    <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-black uppercase text-slate-950">
                      EXACT!
                    </span>
                  )}
                  {!entry.isExact && entry.rank === 1 && (
                    <span className="rounded-full bg-lime-500/20 px-2.5 py-0.5 text-xs font-bold text-lime-300">
                      CLOSEST
                    </span>
                  )}
                </div>

                <div className="text-right">
                  <p className="font-mono text-lg font-bold text-white">
                    {entry.guess.toLocaleString()}
                  </p>
                  <p className="text-xs text-slate-400">
                    {entry.diff === 0 ? 'Spot on!' : `Off by ${entry.diff.toLocaleString()}`}
                    {entry.pointsEarned > 0 && (
                      <span className="ml-2 font-bold text-lime-400">
                        +{entry.pointsEarned} pts
                      </span>
                    )}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(gameState.phase === 'ROUND_SCOREBOARD' || gameState.phase === 'FINAL_RESULTS') &&
        gameState.scoreboard && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
            <h2 className="text-center text-3xl font-extrabold text-white">
              {gameState.phase === 'FINAL_RESULTS' ? 'Final Results' : 'Scoreboard'}
            </h2>
            <ul className="space-y-3 max-w-xl mx-auto">
              {gameState.scoreboard.map((entry, idx) => (
                <li
                  key={entry.playerId}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/80 px-5 py-3.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-lg font-bold text-slate-500">
                      #{idx + 1}
                    </span>
                    <PlayerBadge playerId={entry.playerId} name={entry.nickname} size="md" />
                  </div>
                  <span className="font-mono text-xl font-black text-lime-400">
                    {entry.score}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
    </div>
  );
}
