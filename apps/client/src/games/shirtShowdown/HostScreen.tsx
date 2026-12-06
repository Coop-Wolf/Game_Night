import type { ShirtShowdownHostState } from '@game-night/shared';
import { PlayerBadge } from '../../components/PlayerBadge';
import { useCountdown } from '../../hooks/useCountdown';
import { ShirtPreview } from './ShirtPreview';

interface HostScreenProps {
  gameState: ShirtShowdownHostState;
  onNextPhase: () => void;
  onReturnToLobby: () => void;
}

export function ShirtShowdownHostScreen({
  gameState,
  onNextPhase,
  onReturnToLobby,
}: HostScreenProps) {
  const secondsLeft = useCountdown(gameState.phaseEndsAt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-orange-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-orange-300">
            Shirt Showdown
          </span>
          <span className="text-sm text-slate-300">
            Round {gameState.round} of {gameState.totalRounds}
          </span>
          {gameState.totalMatchups > 0 &&
            (gameState.phase === 'BRACKET_VOTE' ||
              gameState.phase === 'MATCHUP_REVEAL') && (
              <span className="rounded-full bg-slate-800 px-3 py-0.5 text-xs text-slate-300">
                Matchup {gameState.matchupNumber} / {gameState.totalMatchups}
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
          <h2 className="text-3xl font-extrabold text-white">Draw 2 Weird Pictures!</h2>
          <p className="text-slate-400">
            Draw anything funny or bizarre on your phone—no prompts!
          </p>
          <p className="font-mono text-2xl font-bold text-orange-400">
            {gameState.submittedCount} / {gameState.totalExpected} drawings in
          </p>
        </section>
      )}

      {gameState.phase === 'SLOGANS' && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-10 text-center space-y-4">
          <h2 className="text-3xl font-extrabold text-white">Write 3 T-Shirt Slogans!</h2>
          <p className="text-slate-400">
            Short, punchy captions that will look hilarious on a shirt.
          </p>
          <p className="font-mono text-2xl font-bold text-orange-400">
            {gameState.submittedCount} / {gameState.totalExpected} slogans in
          </p>
        </section>
      )}

      {gameState.phase === 'ASSEMBLE' && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-10 text-center space-y-4">
          <h2 className="text-3xl font-extrabold text-white">Design Your T-Shirt!</h2>
          <p className="text-slate-400">
            Pair a drawing, a slogan, and a shirt color on your phone.
          </p>
          <p className="font-mono text-2xl font-bold text-orange-400">
            {gameState.submittedCount} / {gameState.totalExpected} shirts ready
          </p>
        </section>
      )}

      {gameState.phase === 'BRACKET_VOTE' && gameState.currentMatchup && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>Vote for the better T-shirt!</span>
            <span>
              Votes: {gameState.submittedCount} / {gameState.totalExpected}
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {gameState.currentMatchup.shirts.map((shirt, idx) => (
              <div key={shirt.id} className="space-y-3 text-center">
                <p className="text-xs uppercase tracking-widest text-slate-400">
                  Shirt {idx === 0 ? 'A' : 'B'}
                </p>
                <ShirtPreview
                  imageDataUrl={shirt.imageDataUrl}
                  slogan={shirt.slogan}
                  shirtColor={shirt.shirtColor}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {gameState.phase === 'MATCHUP_REVEAL' && gameState.reveal && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
          <h2 className="text-center text-2xl font-extrabold text-white">
            {gameState.reveal.isChampionship ? 'Champion Shirt Crowned!' : 'Matchup Winner!'}
          </h2>

          <div className="grid gap-6 md:grid-cols-2">
            {gameState.reveal.shirts.map((shirt) => (
              <div
                key={shirt.id}
                className={`rounded-2xl border p-5 space-y-4 ${
                  shirt.isWinner
                    ? 'border-orange-400 bg-orange-950/30'
                    : 'border-slate-800 bg-slate-950/60 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-lg font-black text-amber-400">
                    {shirt.votes} {shirt.votes === 1 ? 'vote' : 'votes'}
                  </span>
                  {shirt.isWinner && (
                    <span className="rounded-full bg-orange-500 px-3 py-0.5 text-xs font-black uppercase text-slate-950">
                      {gameState.reveal!.isChampionship ? 'CHAMPION (+1000)' : 'WINNER'}
                    </span>
                  )}
                </div>

                <ShirtPreview
                  imageDataUrl={shirt.imageDataUrl}
                  slogan={shirt.slogan}
                  shirtColor={shirt.shirtColor}
                  compact
                />

                <div className="text-xs text-slate-300 space-y-1 text-center">
                  <p>
                    Styled by <span className="font-bold text-white">{shirt.designerName}</span>
                  </p>
                  <p className="text-slate-400">
                    Art: {shirt.artistName} &bull; Slogan: {shirt.writerName}
                  </p>
                  {shirt.voterNames.length > 0 && (
                    <p className="text-slate-500">Votes: {shirt.voterNames.join(', ')}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {(gameState.phase === 'ROUND_SCOREBOARD' || gameState.phase === 'FINAL_RESULTS') &&
        gameState.scoreboard && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 space-y-6">
            <h2 className="text-center text-3xl font-extrabold text-white">
              {gameState.phase === 'FINAL_RESULTS' ? 'Final Results' : 'Round Standings'}
            </h2>

            {gameState.championShirt && (
              <div className="max-w-xs mx-auto space-y-2 text-center">
                <p className="text-xs uppercase tracking-widest text-orange-400 font-bold">
                  Winning Shirt by {gameState.championShirt.designerName}
                </p>
                <ShirtPreview
                  imageDataUrl={gameState.championShirt.imageDataUrl}
                  slogan={gameState.championShirt.slogan}
                  shirtColor={gameState.championShirt.shirtColor}
                  compact
                />
              </div>
            )}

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
                  <span className="font-mono text-xl font-black text-orange-400">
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
