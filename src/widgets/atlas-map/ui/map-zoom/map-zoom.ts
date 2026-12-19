import { Component, output } from '@angular/core';

@Component({
  selector: 'ac-map-zoom',
  templateUrl: './map-zoom.html',
  styleUrl: './map-zoom.scss',
  host: { role: 'group', 'aria-label': 'Масштаб' },
})
export class MapZoom {
  readonly changeScale = output<number>();
}
