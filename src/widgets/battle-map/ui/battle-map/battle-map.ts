import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core';
import type { Battle, TacticalSide, UnitKind, UnitStatus } from '@entities/battle';

const AUTOPLAY_MS = 3500;
const SWIPE_THRESHOLD = 40;

interface RenderedUnit {
  readonly id: string;
  readonly label: string;
  readonly side: TacticalSide;
  readonly kind: UnitKind;
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly status: UnitStatus;
}

/** Interactive tactical battle map with phased CSS transitions, keyboard, swipe, and autoplay. */
@Component({
  selector: 'ac-battle-map',
  templateUrl: './battle-map.html',
  styleUrl: './battle-map.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BattleMap {
  readonly battle = input.required<Battle>();

  protected readonly phaseIndex = signal(0);
  protected readonly playing = signal(false);

  private swipeStartX: number | null = null;
  private swipeStartY: number | null = null;

  protected readonly totalPhases = computed(() => this.battle().phases.length);
  protected readonly currentPhase = computed(() => {
    const phases = this.battle().phases;
    const idx = Math.min(this.phaseIndex(), Math.max(0, phases.length - 1));
    return phases[idx];
  });

  protected readonly units = computed<readonly RenderedUnit[]>(() => {
    const map = this.battle().tactical;
    const positions = new Map(this.currentPhase().positions.map((p) => [p.unitId, p]));
    return map.units.map((u) => {
      const pos = positions.get(u.id);
      return {
        ...u,
        x: pos?.x ?? 0,
        y: pos?.y ?? 0,
        angle: pos?.angle ?? 0,
        status: pos?.status ?? (pos ? 'active' : 'hidden'),
      };
    });
  });

  protected readonly arrows = computed(() => this.currentPhase().arrows ?? []);

  constructor() {
    // Reset to phase 0 and stop autoplay when switching between battles.
    effect(() => {
      this.battle();
      this.phaseIndex.set(0);
      this.playing.set(false);
    });

    // Manage autoplay timer with automatic cleanup.
    effect((onCleanup) => {
      if (!this.playing()) return;
      const timer = setInterval(() => {
        this.phaseIndex.update((i) => (i + 1) % this.totalPhases());
      }, AUTOPLAY_MS);
      onCleanup(() => clearInterval(timer));
    });
  }

  protected selectPhase(index: number): void {
    this.playing.set(false);
    this.phaseIndex.set(Math.min(this.totalPhases() - 1, Math.max(0, index)));
  }

  protected step(delta: number): void {
    this.selectPhase(this.phaseIndex() + delta);
  }

  protected togglePlay(): void {
    this.playing.update((v) => !v);
  }

  protected onKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault();
        this.step(1);
        break;
      case 'ArrowLeft':
        event.preventDefault();
        this.step(-1);
        break;
      case 'Home':
        event.preventDefault();
        this.selectPhase(0);
        break;
      case 'End':
        event.preventDefault();
        this.selectPhase(this.totalPhases() - 1);
        break;
      case ' ':
        event.preventDefault();
        this.togglePlay();
        break;
    }
  }

  protected onPointerDown(event: PointerEvent): void {
    this.swipeStartX = event.clientX;
    this.swipeStartY = event.clientY;
  }

  protected onPointerUp(event: PointerEvent): void {
    if (this.swipeStartX === null || this.swipeStartY === null) return;
    const dx = event.clientX - this.swipeStartX;
    const dy = event.clientY - this.swipeStartY;
    this.swipeStartX = null;
    this.swipeStartY = null;
    if (Math.abs(dx) >= SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
      this.step(dx < 0 ? 1 : -1);
    }
  }
}
