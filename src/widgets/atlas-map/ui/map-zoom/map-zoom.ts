import { Component, input, output } from '@angular/core';

export type MapStyle = 'relief' | 'engraving';
export type MapLayer = 'realms' | 'roads' | 'battles' | 'labels';

export const DEFAULT_LAYERS: Readonly<Record<MapLayer, boolean>> = {
  realms: true,
  roads: true,
  battles: true,
  labels: true,
};

const LAYER_OPTIONS: readonly { id: MapLayer; label: string }[] = [
  { id: 'realms', label: 'Кордони держав' },
  { id: 'roads', label: 'Дороги' },
  { id: 'battles', label: 'Битви' },
  { id: 'labels', label: 'Географічні підписи' },
];

@Component({
  selector: 'ac-map-zoom',
  templateUrl: './map-zoom.html',
  styleUrl: './map-zoom.scss',
  host: { role: 'group', 'aria-label': 'Інструменти карти' },
})
export class MapZoom {
  readonly styleChoice = input.required<MapStyle>();
  readonly reliefAvailable = input.required<boolean>();
  readonly layers = input.required<Readonly<Record<MapLayer, boolean>>>();

  readonly changeScale = output<number>();
  readonly resetRequested = output<void>();
  readonly changeStyle = output<MapStyle>();
  readonly changeLayer = output<MapLayer>();
  readonly layoutChanged = output<void>();

  protected readonly options = LAYER_OPTIONS;

  protected closeLayers(event: Event, details: HTMLDetailsElement): void {
    if (!details.open) return;
    event.preventDefault();
    event.stopPropagation();
    details.open = false;
    details.querySelector('summary')?.focus();
  }
}
