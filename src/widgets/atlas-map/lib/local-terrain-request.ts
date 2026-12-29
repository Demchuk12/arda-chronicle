import type { TerrainWindow } from './terrain-field';
import type { TerrainState } from './state-dates';

export interface LocalTerrainView {
  readonly x: number;
  readonly y: number;
  readonly span: number;
  readonly height: number;
  readonly state: TerrainState;
}

export interface LocalTerrainLocation {
  readonly state: TerrainState;
  readonly region: TerrainWindow;
}

/** Preserve the existing detail levels, distance-transform padding and overview threshold. */
export function localTerrainTarget(view: LocalTerrainView): LocalTerrainLocation | undefined {
  const span = Math.max(view.span, view.height);
  if (!Number.isFinite(span) || span > 1450) return;
  const level = span < 100 ? 260 : span < 230 ? 450 : span < 400 ? 640 : span < 850 ? 1120 : 1900;
  return {
    state: view.state,
    region: { x: view.x - level / 2, y: view.y - level / 2, width: level, height: level },
  };
}

/** A tile is reusable only for the matching terrain state, detail level and padded view. */
export function coversLocalTerrain(
  location: LocalTerrainLocation,
  view: LocalTerrainView,
  target = localTerrainTarget(view),
): boolean {
  if (!target || location.state !== target.state) return false;
  const { region } = location;
  const level = target.region.width;
  if (region.width !== level || region.height !== level) return false;
  const margin = Math.min(96, level * 0.14);
  return (
    Math.abs(region.x + level / 2 - view.x) < (level - view.span) / 2 - margin &&
    Math.abs(region.y + level / 2 - view.y) < (level - view.height) / 2 - margin
  );
}

/**
 * Own the currently wanted request, which may be queued or already executing.
 * Invalidating this ID never interrupts the worker's serial active bake; the
 * old result simply loses permission to allocate a texture in the renderer.
 */
export class LocalTerrainRequest {
  private request?: { readonly id: number; readonly location: LocalTerrainLocation };

  get pending(): boolean {
    return this.request !== undefined;
  }

  start(id: number, location: LocalTerrainLocation): void {
    this.request = { id, location };
  }

  staleFor(view: LocalTerrainView, target = localTerrainTarget(view)): boolean {
    return !!this.request && !coversLocalTerrain(this.request.location, view, target);
  }

  accepts(id: number): boolean {
    return this.request?.id === id;
  }

  clear(): void {
    this.request = undefined;
  }
}
