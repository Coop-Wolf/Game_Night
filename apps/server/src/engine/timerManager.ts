export class TimerManager {
  private timers = new Map<string, NodeJS.Timeout>();
  private deadlines = new Map<string, number>();
  private callbacks = new Map<string, () => void>();
  private pausedRemaining = new Map<string, number>();

  schedule(roomCode: string, durationMs: number | null, onExpire: () => void): number | null {
    this.clear(roomCode);
    if (durationMs === null || durationMs <= 0) {
      return null;
    }

    const endsAt = Date.now() + durationMs;
    const handle = setTimeout(() => {
      this.timers.delete(roomCode);
      this.deadlines.delete(roomCode);
      this.callbacks.delete(roomCode);
      onExpire();
    }, durationMs);

    this.timers.set(roomCode, handle);
    this.deadlines.set(roomCode, endsAt);
    this.callbacks.set(roomCode, onExpire);
    return endsAt;
  }

  pause(roomCode: string): number | null {
    const deadline = this.deadlines.get(roomCode);
    if (deadline === undefined) {
      return this.pausedRemaining.get(roomCode) ?? null;
    }

    const remaining = Math.max(0, deadline - Date.now());
    const existing = this.timers.get(roomCode);
    if (existing) {
      clearTimeout(existing);
      this.timers.delete(roomCode);
    }
    this.deadlines.delete(roomCode);
    this.pausedRemaining.set(roomCode, remaining);
    return remaining;
  }

  resume(roomCode: string): number | null {
    const remaining = this.pausedRemaining.get(roomCode);
    const onExpire = this.callbacks.get(roomCode);
    this.pausedRemaining.delete(roomCode);

    if (remaining === undefined || !onExpire) {
      return null;
    }

    return this.schedule(roomCode, Math.max(1, remaining), onExpire);
  }

  getDeadline(roomCode: string): number | null {
    const paused = this.pausedRemaining.get(roomCode);
    if (paused !== undefined) {
      return Date.now() + paused;
    }
    return this.deadlines.get(roomCode) ?? null;
  }

  clear(roomCode: string): void {
    const existing = this.timers.get(roomCode);
    if (existing) {
      clearTimeout(existing);
      this.timers.delete(roomCode);
    }
    this.deadlines.delete(roomCode);
    this.callbacks.delete(roomCode);
    this.pausedRemaining.delete(roomCode);
  }
}
