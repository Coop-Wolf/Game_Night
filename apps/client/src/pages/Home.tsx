import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';

export function Home() {
  const navigate = useNavigate();
  const { connected } = useSocket();
  const [code, setCode] = useState('');

  const handleJoinSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (cleaned.length === 4) {
      navigate(`/join/${cleaned}`);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-7 shadow-2xl">
        <div className="text-center space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Game Night</h1>
          <p className="text-sm text-slate-400">Self-hosted party games on your local network</p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/host')}
          className="w-full rounded-xl bg-indigo-600 px-5 py-3.5 text-base font-semibold text-white transition hover:bg-indigo-500"
        >
          Host a Game (TV / PC)
        </button>

        <div className="relative flex items-center py-1">
          <div className="grow border-t border-slate-800" />
          <span className="mx-3 text-xs uppercase tracking-wider text-slate-500">or join on phone</span>
          <div className="grow border-t border-slate-800" />
        </div>

        <form onSubmit={handleJoinSubmit} className="space-y-3">
          <label className="block text-sm font-medium text-slate-300" htmlFor="room-code">
            Room Code
          </label>
          <input
            id="room-code"
            type="text"
            maxLength={4}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
            placeholder="ABCD"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-center font-mono text-2xl font-bold tracking-[0.35em] text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={code.trim().length !== 4}
            className="w-full rounded-xl bg-emerald-600 px-5 py-3 text-base font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Join Room
          </button>
        </form>

        <p className="text-center text-xs text-slate-500">
          Server:{' '}
          <span className={connected ? 'text-emerald-400' : 'text-rose-400'}>
            {connected ? 'Connected' : 'Connecting...'}
          </span>
        </p>
      </div>
    </main>
  );
}
