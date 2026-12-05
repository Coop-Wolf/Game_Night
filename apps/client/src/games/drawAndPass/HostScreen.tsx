import type { DrawPassHostState } from '@game-night/shared';
import { useCountdown } from '../../hooks/useCountdown';

interface HostScreenProps {
  gameState: DrawPassHostState;
  onNextPhase: () => void;
  onReturnToLobby: () => void;
}

export function DrawAndPassHostScreen({
  gameState,
  onNextPhase,
  onReturnToLobby,
}: HostScreenProps) {
  const secondsLeft = useCountdown(gameState.phaseEndsAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-teal-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-teal-300">
            Draw &amp; Pass
          </span>
          {(gameState.phase === 'DRAW' || gameState.phase === 'GUESS') && (
            <span className="text-sm text-slate-300">
              Step {gameState.step} of {gameState.totalSteps}
            </span>
          )}
          {gameState.phase === 'SHOWCASE' && (
            <span className="text-sm text-slate-300">
              Sketchbook {gameState.showcaseIndex + 1} of {gameState.totalChains}
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          {secondsLeft !== null && (
            <span className="font-mono text-2xl font-black text-amber-400">
              {secondsLeft}s
            </span>
          )}
          {gameState.phase !== 'FINISHED' ? (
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

      {gameState.phase === 'DRAW' && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-10 text-center space-y-4">
          <h2 className="text-3xl font-extrabold text-white">Draw the Prompt!</h2>
          <p className="text-slate-400">
            Check your phone and draw what you see—then pass it on!
          </p>
          <p className="font-mono text-2xl font-bold text-teal-400">
            {gameState.submittedCount} / {gameState.totalExpected} drawings in
          </p>
        </section>
      )}

      {gameState.phase === 'GUESS' && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-10 text-center space-y-4">
          <h2 className="text-3xl font-extrabold text-white">Guess the Drawing!</h2>
          <p className="text-slate-400">
            Look at the drawing on your phone and describe what you think it is.
          </p>
          <p className="font-mono text-2xl font-bold text-teal-400">
            {gameState.submittedCount} / {gameState.totalExpected} guesses in
          </p>
        </section>
      )}

      {gameState.phase === 'SHOWCASE' && gameState.currentChain && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <h2 className="text-center text-2xl font-extrabold text-white">
            {gameState.currentChain.ownerName}&apos;s Sketchbook
          </h2>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {gameState.currentChain.entries.map((entry) => (
              <div
                key={entry.stepIndex}
                className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-2 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={`font-bold uppercase tracking-wider ${
                      entry.kind === 'PROMPT'
                        ? 'text-amber-400'
                        : entry.kind === 'DRAWING'
                          ? 'text-teal-400'
                          : 'text-indigo-400'
                    }`}
                  >
                    {entry.kind}
                  </span>
                  <span className="text-slate-400">{entry.authorName}</span>
                </div>

                {entry.kind === 'DRAWING' ? (
                  entry.content ? (
                    <img
                      src={entry.content}
                      alt={`Drawing by ${entry.authorName}`}
                      className="mx-auto w-44 h-44 rounded-xl bg-white object-contain border border-slate-700"
                    />
                  ) : (
                    <p className="py-12 text-center text-sm text-slate-500">(No drawing)</p>
                  )
                ) : (
                  <p className="py-6 text-center text-lg font-bold text-white">
                    &ldquo;{entry.content}&rdquo;
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {gameState.phase === 'FINISHED' && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-10 text-center space-y-4">
          <h2 className="text-3xl font-extrabold text-white">All Sketchbooks Revealed!</h2>
          <p className="text-slate-400">Hope everyone had a good laugh—ready for another round?</p>
        </section>
      )}
    </div>
  );
}
