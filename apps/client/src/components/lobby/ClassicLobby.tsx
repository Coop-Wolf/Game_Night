import { QRCodeSVG } from 'qrcode.react';
import { PlayerBadge } from '../PlayerBadge';
import type { HostLobbyProps } from './types';

export function ClassicLobby({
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
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 flex flex-col items-center text-center gap-5">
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
            <ul className="space-y-2">
              {roomState.players.map((player) => (
                <li
                  key={player.id}
                  className="flex items-center justify-between rounded-xl bg-slate-950/70 px-4 py-3 border border-slate-800/80"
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

        <div className="space-y-3 border-t border-slate-800 pt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Select Game
          </p>
          <div className="space-y-2">
            {roomState.availableGames.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => onSelectGame(game.id)}
                className={`w-full rounded-xl border p-3.5 text-left transition ${
                  selectedGame === game.id
                    ? 'border-indigo-500 bg-indigo-950/40'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">{game.name}</span>
                  <span className="text-xs text-slate-400">
                    {game.minPlayers}–{game.maxPlayers} players
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">{game.description}</p>
              </button>
            ))}
          </div>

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
                  className={`rounded-xl border py-2.5 text-sm font-bold transition ${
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
                    className={`rounded-xl border py-2.5 text-sm font-bold transition ${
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
                  className={`rounded-xl border py-2.5 text-sm font-bold transition ${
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
                  className={`rounded-xl border py-2.5 text-sm font-bold transition ${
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
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-medium text-white focus:border-indigo-500 focus:outline-none"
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
  );
}
