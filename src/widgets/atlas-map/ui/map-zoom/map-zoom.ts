import { Component, input, output } from '@angular/core';
import { ArdaIcon, type ArdaIconName } from '@shared/ui';

export type MapStyle = 'relief' | 'engraving';
export type MapLayer = 'realms' | 'roads' | 'battles' | 'labels';

export const DEFAULT_LAYERS: Readonly<Record<MapLayer, boolean>> = {
  realms: true,
  roads: true,
  battles: true,
  labels: true,
};

const LAYER_OPTIONS: readonly { id: MapLayer; label: string; icon: ArdaIconName }[] = [
  { id: 'realms', label: 'Кордони держав', icon: 'borders' },
  { id: 'roads', label: 'Дороги', icon: 'roads' },
  { id: 'battles', label: 'Битви', icon: 'battle' },
  { id: 'labels', label: 'Географічні підписи', icon: 'labels' },
];

@Component({
  selector: 'ac-map-zoom',
  imports: [ArdaIcon],
  templateUrl: './map-zoom.html',
  styleUrl: './map-zoom.scss',
  host: { role: 'group', 'aria-label': 'Інструменти карти' },
})
export class MapZoom {
  readonly styleChoice = input.required<MapStyle>();
  readonly reliefAvailable = input.required<boolean>();
  readonly exploreAvailable = input(false);
  readonly comparisonActive = input(false);
  readonly layers = input.required<Readonly<Record<MapLayer, boolean>>>();

  readonly changeScale = output<number>();
  readonly resetRequested = output<void>();
  readonly exploreRequested = output<void>();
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
