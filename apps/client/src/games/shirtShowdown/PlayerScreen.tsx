import { useEffect, useState, type FormEvent } from 'react';
import type {
  ShirtColor,
  ShirtShowdownAction,
  ShirtShowdownPlayerState,
} from '@game-night/shared';
import { useCountdown } from '../../hooks/useCountdown';
import { DrawingPad } from '../sketch/DrawingPad';
import { ShirtPreview } from './ShirtPreview';

interface PlayerScreenProps {
  gameState: ShirtShowdownPlayerState;
  onAction: (action: ShirtShowdownAction) => void;
  actionError: string | null;
}

const COLOR_DOT: Record<ShirtColor, string> = {
  black: 'bg-slate-900',
  white: 'bg-slate-100',
  red: 'bg-rose-600',
  blue: 'bg-blue-600',
  green: 'bg-emerald-600',
  purple: 'bg-purple-600',
};

export function ShirtShowdownPlayerScreen({
  gameState,
  onAction,
  actionError,
}: PlayerScreenProps) {
  const secondsLeft = useCountdown(gameState.phaseEndsAt);
  const [sloganDraft, setSloganDraft] = useState('');
  const [selectedDrawingId, setSelectedDrawingId] = useState<string>('');
  const [selectedSloganId, setSelectedSloganId] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<ShirtColor>('black');

  useEffect(() => {
    if (gameState.phase === 'ASSEMBLE' && gameState.assembleOptions) {
      const { drawings, slogans, colors } = gameState.assembleOptions;
      if (drawings.length > 0 && !drawings.some((d) => d.id === selectedDrawingId)) {
        setSelectedDrawingId(drawings[0].id);
      }
      if (slogans.length > 0 && !slogans.some((s) => s.id === selectedSloganId)) {
        setSelectedSloganId(slogans[0].id);
      }
      if (colors.length > 0 && !colors.includes(selectedColor)) {
        setSelectedColor(colors[0]);
      }
    }
  }, [gameState.phase, gameState.assembleOptions, selectedDrawingId, selectedSloganId, selectedColor]);

  const handleSubmitSlogan = (e: FormEvent) => {
    e.preventDefault();
    const text = sloganDraft.trim();
    if (!text) return;
    onAction({ type: 'SUBMIT_SLOGAN', text });
    setSloganDraft('');
  };

  const handleAssemble = () => {
    if (!selectedDrawingId || !selectedSloganId) return;
    onAction({
      type: 'ASSEMBLE_SHIRT',
      drawingId: selectedDrawingId,
      sloganId: selectedSloganId,
      shirtColor: selectedColor,
    });
  };

  const activeDrawing = gameState.assembleOptions?.drawings.find(
    (d) => d.id === selectedDrawingId
  );
  const activeSlogan = gameState.assembleOptions?.slogans.find(
    (s) => s.id === selectedSloganId
  );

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
          {gameState.drawingsSubmitted >= gameState.drawingsRequired ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">Both drawings submitted!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for other artists...</p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm font-bold text-center text-orange-300">
                Drawing {gameState.drawingsSubmitted + 1} of {gameState.drawingsRequired}
                {gameState.drawingPrompt
                  ? ` — Draw: ${gameState.drawingPrompt}`
                  : ' — Draw anything!'}
              </p>
              <DrawingPad
                key={gameState.drawingsSubmitted}
                onSubmit={(imageDataUrl) =>
                  onAction({ type: 'SUBMIT_DRAWING', imageDataUrl })
                }
              />
            </div>
          )}
        </>
      )}

      {gameState.phase === 'SLOGANS' && (
        <>
          {gameState.slogansSubmitted >= gameState.slogansRequired ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">All slogans submitted!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for other writers...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmitSlogan} className="space-y-4">
              <p className="text-sm font-bold text-orange-300">
                Slogan {gameState.slogansSubmitted + 1} of {gameState.slogansRequired}
              </p>
              <input
                type="text"
                maxLength={50}
                value={sloganDraft}
                onChange={(e) => setSloganDraft(e.target.value)}
                placeholder="Write a funny T-shirt slogan..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-base text-white placeholder:text-slate-600 focus:border-orange-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!sloganDraft.trim()}
                className="w-full rounded-xl bg-orange-600 px-4 py-3 font-semibold text-white hover:bg-orange-500 disabled:opacity-40"
              >
                Submit Slogan
              </button>
            </form>
          )}
        </>
      )}

      {gameState.phase === 'ASSEMBLE' && (
        <>
          {gameState.hasAssembled ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">T-shirt locked in!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for everyone else...</p>
            </div>
          ) : (
            gameState.assembleOptions && (
              <div className="space-y-4">
                {activeDrawing && activeSlogan && (
                  <ShirtPreview
                    imageDataUrl={activeDrawing.imageDataUrl}
                    slogan={activeSlogan.text}
                    shirtColor={selectedColor}
                    compact
                  />
                )}

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Pick Art
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {gameState.assembleOptions.drawings.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setSelectedDrawingId(d.id)}
                        className={`rounded-xl border-2 bg-white p-1 transition ${
                          selectedDrawingId === d.id
                            ? 'border-orange-400 scale-105'
                            : 'border-slate-700 opacity-75'
                        }`}
                      >
                        <img
                          src={d.imageDataUrl}
                          alt="Art option"
                          className="w-full aspect-square object-contain rounded-lg"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Pick Slogan
                  </p>
                  <div className="space-y-1.5">
                    {gameState.assembleOptions.slogans.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedSloganId(s.id)}
                        className={`w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold transition ${
                          selectedSloganId === s.id
                            ? 'border-orange-400 bg-orange-950/40 text-white'
                            : 'border-slate-800 bg-slate-950 text-slate-300'
                        }`}
                      >
                        {s.text}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Color
                  </p>
                  <div className="flex gap-2">
                    {gameState.assembleOptions.colors.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setSelectedColor(c)}
                        aria-label={`Shirt color ${c}`}
                        className={`h-7 w-7 rounded-full border-2 ${COLOR_DOT[c]} ${
                          selectedColor === c ? 'border-orange-400 scale-110' : 'border-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAssemble}
                  className="w-full rounded-xl bg-emerald-600 px-4 py-3 font-bold text-white hover:bg-emerald-500"
                >
                  Lock In Shirt
                </button>
              </div>
            )
          )}
        </>
      )}

      {gameState.phase === 'BRACKET_VOTE' && gameState.votingMatchup && (
        <div className="space-y-3">
          {gameState.votingMatchup.hasVoted ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
              <p className="font-semibold text-emerald-400">Vote locked in!</p>
              <p className="text-sm text-slate-400 mt-1">Waiting for other voters...</p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-400 text-center">Tap your favorite T-shirt:</p>
              <div className="grid grid-cols-2 gap-3">
                {gameState.votingMatchup.options.map((shirt) => (
                  <button
                    key={shirt.id}
                    type="button"
                    onClick={() =>
                      onAction({
                        type: 'CAST_VOTE',
                        matchupId: gameState.votingMatchup!.matchupId,
                        shirtId: shirt.id,
                      })
                    }
                    className="rounded-2xl border-2 border-slate-700 p-1.5 transition hover:border-orange-400"
                  >
                    <ShirtPreview
                      imageDataUrl={shirt.imageDataUrl}
                      slogan={shirt.slogan}
                      shirtColor={shirt.shirtColor}
                      compact
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {gameState.phase === 'MATCHUP_REVEAL' && (
        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
          <p className="font-semibold text-white">Look at the TV!</p>
          <p className="text-sm text-slate-400 mt-1">Seeing which shirt won...</p>
        </div>
      )}

      {(gameState.phase === 'ROUND_SCOREBOARD' || gameState.phase === 'FINAL_RESULTS') && (
        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center space-y-2">
          <p className="text-lg font-bold text-white">
            {gameState.phase === 'FINAL_RESULTS' ? 'Game Over!' : 'Round Complete'}
          </p>
          <p className="text-sm text-orange-300">Your Score: {gameState.myScore} pts</p>
        </div>
      )}
    </div>
  );
}
