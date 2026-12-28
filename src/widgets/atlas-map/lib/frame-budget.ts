/** Scale only moving scenes. The still atlas always returns to full resolution, while a
 * sustained fast run can gradually restore cinematic sharpness after a costly shot. */
export class FrameBudget {
  sharpness = 1;
  private last?: number;
  private slow = 0;
  private fast = 0;
  private resizedAt = -Infinity;

  constructor(private readonly floor: number) {}

  observe(now: number): void {
    const previous = this.last;
    this.last = now;
    if (previous === undefined) return;
    const gap = now - previous;
    // A hidden page or an intentional pause does not measure rendering performance.
    if (gap > 1000 || gap <= 0) {
      this.slow = this.fast = 0;
      return;
    }
    if (gap > 42) {
      this.slow += gap > 85 ? 2 : 1;
      this.fast = 0;
    } else {
      this.slow = Math.max(0, this.slow - 0.5);
      this.fast = gap < 25 ? this.fast + 1 : Math.max(0, this.fast - 2);
    }
    // Reallocating the drawing buffer itself can stall the GPU. React promptly once,
    // then give each resolution at least 850 ms before changing it again.
    if (now - this.resizedAt < 850) return;
    if (this.slow >= 8) {
      this.resize(Math.max(this.floor, this.sharpness * 0.9), now);
      this.slow = 0;
    }
    if (this.fast >= 90) {
      this.resize(Math.min(1, this.sharpness * 1.065), now);
      this.fast = 0;
    }
  }

  private resize(sharpness: number, now: number): void {
    if (sharpness === this.sharpness) return;
    this.sharpness = sharpness;
    this.resizedAt = now;
  }

  idle(): void {
    this.last = undefined;
    this.slow = this.fast = 0;
  }
}
