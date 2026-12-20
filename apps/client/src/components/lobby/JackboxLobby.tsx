import { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import type { GameMetadata } from '@game-night/shared';
import { PlayerBadge } from '../PlayerBadge';
import type { HostLobbyProps } from './types';

type GameFilter = 'all' | 'ranking' | 'drawing' | 'party' | 'trivia' | 'adults';

const GAME_CATEGORY_MAP: Record<string, Exclude<GameFilter, 'all' | 'adults'>> = {
  'worst-case': 'ranking',
  'best-case': 'ranking',
  'most-likely-happen': 'ranking',
  sketch: 'drawing',
  'draw-and-pass': 'drawing',
  'shirt-showdown': 'drawing',
  quiplash: 'party',
  fibbage: 'party',
  'most-likely': 'party',
  'who-said-that': 'party',
  'text-me-back': 'party',
  'speed-trivia': 'trivia',
  'closest-wins': 'trivia',
};

const FILTER_TABS: Array<{ id: GameFilter; label: string }> = [
  { id: 'all', label: 'All Games' },
  { id: 'ranking', label: 'Ranking' },
  { id: 'party', label: 'Party & Bluff' },
  { id: 'drawing', label: 'Drawing' },
  { id: 'trivia', label: 'Trivia' },
  { id: 'adults', label: 'Adults' },
];

function hasAdultsPack(game: GameMetadata): boolean {
  return Boolean(game.packs?.some((p) => p.id === 'adults'));
}

export function JackboxLobby({
  roomState,
  selectedGame,
  onSelectGame,
  totalRounds,
  onSelectRounds,
  selectedPack,
  onSelectPack,
  categoryMode,
  onSelectCategoryMode,
  selectedCategory,
  onSelectCategory,
  chosenMeta,
  roundOptions,
  canStart,
  onKick,
  onStartGame,
}: HostLobbyProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [filter, setFilter] = useState<GameFilter>('all');

  const filteredGames = useMemo(() => {
    return roomState.availableGames.filter((game) => {
      if (filter === 'all') return true;
      if (filter === 'adults') return hasAdultsPack(game);
      return GAME_CATEGORY_MAP[game.id] === filter;
    });
  }, [roomState.availableGames, filter]);

  const handleRandomGame = () => {
    const games = roomState.availableGames;
    if (games.length === 0) return;
    const candidates = games.length > 1 ? games.filter((g) => g.id !== selectedGame) : games;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    if (pick) {
      onSelectGame(pick.id);
    }
  };

  return (
    <>
      <div className="grid gap-8 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 flex flex-col items-center justify-center text-center gap-5">
          <div className="space-y-1">
            <p className="text-sm uppercase tracking-widest text-slate-400">Room Code</p>
            <p className="font-mono text-6xl font-black tracking-[0.25em] text-indigo-400">
              {roomState.code}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-lg">
            <QRCodeSVG value={roomState.joinUrl} size={200} />
          </div>

          <div className="space-y-1">
            <p className="text-sm text-slate-300">Scan with your phone camera or visit:</p>
            <p className="font-mono text-xs text-indigo-300 break-all">{roomState.joinUrl}</p>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white">
                Players ({roomState.players.length})
              </h2>
              <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300">
                {roomState.status}
              </span>
            </div>

            {roomState.players.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-sm text-slate-500">
                Waiting for players to join...
              </p>
            ) : (
              <ul className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {roomState.players.map((player) => (
                  <li
                    key={player.id}
                    className="flex items-center justify-between rounded-xl bg-slate-950/70 px-4 py-2.5 border border-slate-800/80"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${
                          player.connected ? 'bg-emerald-400' : 'bg-amber-500'
                        }`}
                        title={player.connected ? 'Connected' : 'Disconnected'}
                      />
                      <PlayerBadge
                        name={player.nickname}
                        avatar={player.avatar}
                        color={player.color}
                        size="sm"
                      />
                      {!player.connected && (
                        <span className="text-xs text-amber-400">(reconnecting)</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onKick(player.id)}
                      className="text-xs text-slate-400 hover:text-rose-400"
                    >
                      Kick
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-4 border-t border-slate-800 pt-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Selected Game
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRandomGame}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:border-slate-500 hover:text-white"
                >
                  Random
                </button>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:border-slate-500 hover:text-white"
                >
                  Browse All
                </button>
              </div>
            </div>

            {chosenMeta && (
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="w-full rounded-xl border border-indigo-500/60 bg-indigo-950/35 p-4 text-left transition hover:border-indigo-400 hover:bg-indigo-950/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-lg font-extrabold text-white">{chosenMeta.name}</span>
                  <span className="text-xs font-medium text-slate-300">
                    {chosenMeta.minPlayers}–{chosenMeta.maxPlayers} players
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1.5">{chosenMeta.description}</p>
              </button>
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Rounds
              </p>
              <div className="grid grid-cols-3 gap-2">
                {roundOptions.map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => onSelectRounds(count)}
                    className={`rounded-xl border py-2 text-sm font-bold transition ${
                      totalRounds === count
                        ? 'border-indigo-500 bg-indigo-950/50 text-white'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    {count} {count === 1 ? 'Round' : 'Rounds'}
                  </button>
                ))}
              </div>
            </div>

            {chosenMeta?.packs && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Prompt Pack
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {chosenMeta.packs.map((pack) => (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => onSelectPack(pack.id)}
                      className={`rounded-xl border py-2 text-sm font-bold transition ${
                        selectedPack === pack.id
                          ? 'border-rose-500 bg-rose-950/40 text-white'
                          : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      {pack.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {chosenMeta?.categories && (
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Category Mode
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectCategoryMode('fixed')}
                    className={`rounded-xl border py-2 text-sm font-bold transition ${
                      categoryMode === 'fixed'
                        ? 'border-indigo-500 bg-indigo-950/50 text-white'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    Fixed Category
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectCategoryMode('leader')}
                    className={`rounded-xl border py-2 text-sm font-bold transition ${
                      categoryMode === 'leader'
                        ? 'border-indigo-500 bg-indigo-950/50 text-white'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    Leader Picks
                  </button>
                </div>

                {categoryMode === 'fixed' && (
                  <select
                    value={selectedCategory}
                    onChange={(e) => onSelectCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm font-medium text-white focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="ALL">All Categories (Mixed)</option>
                    {chosenMeta.categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onStartGame}
              disabled={!canStart}
              className="w-full rounded-xl bg-emerald-600 px-5 py-3.5 font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {canStart
                ? `Start ${chosenMeta?.name ?? 'Game'}`
                : `Need at least ${chosenMeta?.minPlayers ?? 2} players`}
            </button>
          </div>
        </section>
      </div>

      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/85 p-4 pt-4 md:p-6 md:pt-6 backdrop-blur-sm"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="w-full max-w-6xl h-[92vh] flex flex-col rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 px-6 py-4">
              <div>
                <h2 className="text-2xl font-black text-white">Choose a Game</h2>
                <p className="text-xs text-slate-400">
                  {roomState.availableGames.length} games available · Click a tile to select
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
              >
                Close
              </button>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-slate-800/80 px-6 py-3 bg-slate-950/40">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    filter === tab.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 min-h-0 grid content-start gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3 overflow-y-auto">
              {filteredGames.map((game) => {
                const isSelected = selectedGame === game.id;
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => {
                      onSelectGame(game.id);
                      setPickerOpen(false);
                    }}
                    className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                      isSelected
                        ? 'border-indigo-400 bg-indigo-950/50 shadow-[0_0_20px_rgba(99,102,241,0.2)]'
                        : 'border-slate-800 bg-slate-950/70 hover:border-slate-600 hover:bg-slate-900'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-base font-extrabold text-white leading-tight">
                          {game.name}
                        </span>
                        <span className="shrink-0 rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
                          {game.minPlayers}–{game.maxPlayers}p
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {game.description}
                      </p>
                    </div>

                    {isSelected && (
                      <div className="mt-3 flex items-center justify-end">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                          Selected
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
