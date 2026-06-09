class SleepTimerServiceClass {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private endTime: number | null = null;

  start(minutes: number, onExpire: () => void): void {
    this.cancel();
    this.endTime = Date.now() + minutes * 60 * 1000;
    this.timer = setTimeout(() => {
      onExpire();
      this.endTime = null;
    }, minutes * 60 * 1000);
  }

  cancel(): void {
    if (this.timer) {
      clearTimeout(this.timer);
    }
    this.timer = null;
    this.endTime = null;
  }

  getRemainingMinutes(): number | null {
    if (!this.endTime) return null;
    const remaining = this.endTime - Date.now();
    if (remaining <= 0) return null;
    return Math.ceil(remaining / 60000);
  }

  isActive(): boolean {
    return this.timer !== null;
  }
}

export const SleepTimerService = new SleepTimerServiceClass();
