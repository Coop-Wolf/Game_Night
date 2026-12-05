export class TimerManager {
  private timers = new Map<string, NodeJS.Timeout>();
  private deadlines = new Map<string, number>();

  schedule(roomCode: string, durationMs: number | null, onExpire: () => void): number | null {
    this.clear(roomCode);
    if (durationMs === null || durationMs <= 0) {
      return null;
    }

    const endsAt = Date.now() + durationMs;
    const handle = setTimeout(() => {
      this.timers.delete(roomCode);
      this.deadlines.delete(roomCode);
      onExpire();
    }, durationMs);

    this.timers.set(roomCode, handle);
    this.deadlines.set(roomCode, endsAt);
    return endsAt;
  }

  getDeadline(roomCode: string): number | null {
    return this.deadlines.get(roomCode) ?? null;
  }

  clear(roomCode: string): void {
    const existing = this.timers.get(roomCode);
    if (existing) {
      clearTimeout(existing);
      this.timers.delete(roomCode);
    }
    this.deadlines.delete(roomCode);
  }
}
