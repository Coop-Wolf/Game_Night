import type { FibbageHostState } from '@game-night/shared';
import { PlayerBadge } from '../../components/PlayerBadge';
import { useCountdown } from '../../hooks/useCountdown';

interface HostScreenProps {
  gameState: FibbageHostState;
  onNextPhase: () => void;
  onReturnToLobby: () => void;
}

export function FibbageHostScreen({
  gameState,
  onNextPhase,
  onReturnToLobby,
}: HostScreenProps) {
  const secondsLeft = useCountdown(gameState.phaseEndsAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-emerald-600/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
            Fib &amp; Seek
          </span>
          <span className="text-sm text-slate-300">
            Round {gameState.round} of {gameState.totalRounds}
          </span>
          <span className="rounded-full bg-slate-800 px-3 py-0.5 text-xs text-slate-300">
            {gameState.category}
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

      {gameState.phase === 'SUBMIT_LIE' && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-10 text-center space-y-5">
          <p className="text-xs uppercase tracking-widest text-emerald-400">Write a convincing lie</p>
          <h2 className="text-3xl font-extrabold text-white max-w-3xl mx-auto">
            {gameState.prompt}
          </h2>
          <p className="font-mono text-xl font-bold text-indigo-400">
            {gameState.submittedCount} / {gameState.totalExpected} lies submitted
          </p>
        </section>
      )}

      {gameState.phase === 'PICK_ANSWER' && gameState.options && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>Find the real answer</span>
            <span>
              Picks: {gameState.submittedCount} / {gameState.totalExpected}
            </span>
          </div>

          <h2 className="text-center text-3xl font-extrabold text-white">
            {gameState.prompt}
          </h2>

          <div className="grid gap-3 md:grid-cols-2">
            {gameState.options.map((opt) => (
              <div
                key={opt.id}
                className="rounded-xl border border-slate-700 bg-slate-950/80 px-5 py-4 text-center text-xl font-bold text-white"
              >
                {opt.text}
              </div>
            ))}
          </div>
        </section>
      )}

      {gameState.phase === 'REVEAL_TRUTH' && gameState.reveal && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <h2 className="text-center text-2xl font-bold text-slate-300">{gameState.prompt}</h2>

          <div className="grid gap-3 md:grid-cols-2">
            {gameState.reveal.options.map((opt) => (
              <div
                key={opt.id}
                className={`rounded-xl border p-5 space-y-2 ${
                  opt.isTruth
                    ? 'border-emerald-500 bg-emerald-950/40'
                    : 'border-slate-700 bg-slate-950/80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold uppercase tracking-wider ${
                      opt.isTruth ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {opt.isTruth ? 'THE TRUTH (+1000)' : `LIE by ${opt.authorName ?? 'Player'}`}
                  </span>
                </div>

                <p className="text-xl font-bold text-white">{opt.text}</p>

                <p className="text-xs text-slate-400">
                  {opt.pickerNames.length > 0
                    ? `Picked by: ${opt.pickerNames.join(', ')}`
                    : 'No one picked this'}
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
                  <span className="font-mono text-xl font-black text-emerald-400">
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
