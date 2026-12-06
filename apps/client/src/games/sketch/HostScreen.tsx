import type { SketchHostState } from '@game-night/shared';
import { PlayerBadge } from '../../components/PlayerBadge';
import { useCountdown } from '../../hooks/useCountdown';

interface HostScreenProps {
  gameState: SketchHostState;
  onNextPhase: () => void;
  onReturnToLobby: () => void;
}

export function SketchHostScreen({
  gameState,
  onNextPhase,
  onReturnToLobby,
}: HostScreenProps) {
  const secondsLeft = useCountdown(gameState.phaseEndsAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-pink-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-pink-300">
            Sketch &amp; Bluff
          </span>
          <span className="text-sm text-slate-300">
            Round {gameState.round} of {gameState.totalRounds}
          </span>
          {gameState.totalDrawings > 0 && gameState.phase !== 'DRAWING' && (
            <span className="rounded-full bg-slate-800 px-3 py-0.5 text-xs text-slate-300">
              Drawing {gameState.drawingIndex + 1} / {gameState.totalDrawings}
            </span>
          )}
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

      {gameState.phase === 'DRAWING' && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-10 text-center space-y-4">
          <h2 className="text-3xl font-extrabold text-white">Draw Your Prompt!</h2>
          <p className="text-slate-400">
            Check your phone and sketch the secret prompt you were given.
          </p>
          <p className="font-mono text-2xl font-bold text-pink-400">
            {gameState.submittedCount} / {gameState.totalExpected} drawings in
          </p>
        </section>
      )}

      {gameState.phase === 'WRITE_TITLES' && gameState.currentDrawing && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 flex flex-col items-center gap-5">
          <div className="w-full flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>What is this supposed to be? Write a fake title!</span>
            <span>
              Titles: {gameState.submittedCount} / {gameState.totalExpected}
            </span>
          </div>
          <img
            src={gameState.currentDrawing}
            alt="Player drawing"
            className="w-72 h-72 md:w-80 md:h-80 rounded-2xl border-4 border-slate-700 bg-white object-contain shadow-xl"
          />
        </section>
      )}

      {gameState.phase === 'PICK_TITLE' && gameState.currentDrawing && gameState.options && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>Find the real prompt!</span>
            <span>
              Picks: {gameState.submittedCount} / {gameState.totalExpected}
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-[auto_1fr] items-center">
            <img
              src={gameState.currentDrawing}
              alt="Player drawing"
              className="mx-auto w-64 h-64 rounded-2xl border-4 border-slate-700 bg-white object-contain shadow-xl"
            />
            <div className="grid gap-3">
              {gameState.options.map((opt) => (
                <div
                  key={opt.id}
                  className="rounded-xl border border-slate-700 bg-slate-950/80 px-5 py-3.5 text-lg font-bold text-white"
                >
                  {opt.text}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {gameState.phase === 'REVEAL' && gameState.currentDrawing && gameState.reveal && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-300">
              Drawn by <span className="font-bold text-pink-300">{gameState.reveal.artistName}</span>
            </p>
            {gameState.reveal.artistBonus > 0 && (
              <span className="rounded-full bg-pink-500/20 px-3 py-1 text-xs font-bold text-pink-300">
                Artist Bonus: +{gameState.reveal.artistBonus} pts
              </span>
            )}
          </div>

          <div className="grid gap-6 md:grid-cols-[auto_1fr] items-start">
            <img
              src={gameState.currentDrawing}
              alt="Player drawing"
              className="mx-auto w-60 h-60 rounded-2xl border-4 border-slate-700 bg-white object-contain shadow-xl"
            />

            <div className="grid gap-3">
              {gameState.reveal.options.map((opt) => (
                <div
                  key={opt.id}
                  className={`rounded-xl border p-4 space-y-1.5 ${
                    opt.isTruth
                      ? 'border-emerald-500 bg-emerald-950/40'
                      : 'border-slate-700 bg-slate-950/80'
                  }`}
                >
                  <span
                    className={`text-xs font-bold uppercase tracking-wider ${
                      opt.isTruth ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {opt.isTruth
                      ? 'REAL PROMPT (+1000)'
                      : `BLUFF by ${opt.authorName ?? 'Player'}`}
                  </span>
                  <p className="text-lg font-bold text-white">{opt.text}</p>
                  <p className="text-xs text-slate-400">
                    {opt.pickerNames.length > 0
                      ? `Picked by: ${opt.pickerNames.join(', ')}`
                      : 'No one picked this'}
                  </p>
                </div>
              ))}
            </div>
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
                  <span className="font-mono text-xl font-black text-pink-400">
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
