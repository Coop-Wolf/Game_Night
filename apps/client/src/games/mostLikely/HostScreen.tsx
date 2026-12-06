import type { MostLikelyHostState } from '@game-night/shared';
import { PlayerBadge } from '../../components/PlayerBadge';
import { useCountdown } from '../../hooks/useCountdown';

interface HostScreenProps {
  gameState: MostLikelyHostState;
  onNextPhase: () => void;
  onReturnToLobby: () => void;
}

export function MostLikelyHostScreen({
  gameState,
  onNextPhase,
  onReturnToLobby,
}: HostScreenProps) {
  const secondsLeft = useCountdown(gameState.phaseEndsAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-cyan-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-cyan-300">
            Most Likely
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

      {gameState.phase === 'VOTING' && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-10 text-center space-y-5">
          <p className="text-xs uppercase tracking-widest text-cyan-400">Vote on your phone</p>
          <h2 className="text-3xl md:text-4xl font-extrabold text-white max-w-3xl mx-auto">
            {gameState.prompt}
          </h2>
          <p className="font-mono text-xl font-bold text-cyan-400">
            {gameState.submittedCount} / {gameState.totalExpected} votes in
          </p>
        </section>
      )}

      {gameState.phase === 'REVEAL' && gameState.reveal && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold text-slate-200">{gameState.reveal.prompt}</h2>
            {gameState.reveal.isUnanimous && (
              <span className="inline-block rounded-full bg-amber-500 px-3 py-0.5 text-xs font-black uppercase text-slate-950">
                Unanimous!
              </span>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {gameState.reveal.results.map((entry) => (
              <div
                key={entry.playerId}
                className={`rounded-xl border p-5 space-y-2 ${
                  entry.isWinner
                    ? 'border-cyan-400 bg-cyan-950/40'
                    : 'border-slate-800 bg-slate-950/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <PlayerBadge playerId={entry.playerId} name={entry.nickname} size="md" />
                  <div className="flex items-center gap-2">
                    {entry.isWinner && (
                      <span className="rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-xs font-bold text-cyan-300">
                        MOST LIKELY
                      </span>
                    )}
                    <span className="font-mono text-lg font-black text-amber-400">
                      {entry.votes} {entry.votes === 1 ? 'vote' : 'votes'}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-400">
                  {entry.voterNames.length > 0
                    ? `Voted by: ${entry.voterNames.join(', ')}`
                    : 'No votes'}
                </p>
              </div>
            ))}
          </div>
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
                  <span className="font-mono text-xl font-black text-cyan-400">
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
