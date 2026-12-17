import { Component, input } from '@angular/core';
@Component({
  selector: 'ac-map-legend',
  templateUrl: './map-legend.html',
  styleUrl: './map-legend.scss',
})
export class MapLegend {
  readonly relief = input.required<boolean>();
}
