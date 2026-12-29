import type { ModelScale } from './model-scale';
import type { City, CityView } from '../config/cities';
import type { Exhibit, ExhibitView } from '../config/exhibits';
import type { ModelAsset } from '../config/modelled-places';

export type Model = Exhibit | City;
export type ModelView = ExhibitView | CityView;

/** What the viewer asks of a drawn model. */
export interface Stage {
  resize(): void;
  show(view: ModelView): void;
  rotate(x: number, y: number): void;
  step(angle: number): void;
  move(x: number, y: number): void;
  zoom(factor: number): void;
  hold(active: boolean): void;
  dispose(): void;
}

/** Loads the 3D library and draws the model. An arrival drops into a city from straight above. */
export async function openStage(
  canvas: HTMLCanvasElement,
  model: Model,
  calm: boolean,
  arrival: boolean,
  onScale?: (scale: ModelScale | undefined) => void,
  signal?: AbortSignal,
  asset?: ModelAsset,
): Promise<Stage> {
  signal?.throwIfAborted();
  if (model.kind === 'city') {
    const { createCityStage } = await import('./city-stage');
    signal?.throwIfAborted();
    return createCityStage(canvas, model, calm, arrival, onScale, signal, asset);
  }
  const { createStage } = await import('./relic-stage');
  signal?.throwIfAborted();
  return createStage(canvas, model, calm);
}
