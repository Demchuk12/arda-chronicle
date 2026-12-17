import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { battleShownAt, existsAt, type Atlas } from '@entities/atlas';
import type { ArdaDate } from '@shared/lib';
import { select } from 'd3-selection';
import { zoom, type ZoomBehavior } from 'd3-zoom';
import { forestPath, rangePath } from '../../lib/glyphs';

const LABEL_GAP = 16;

@Component({
  selector: 'ac-atlas-map',
  templateUrl: './atlas-map.html',
  styleUrl: './atlas-map.scss',
})
export class AtlasMap {
  readonly atlas = input.required<Atlas>();
  readonly date = input.required<ArdaDate>();
  readonly selected = input<string | null>(null);
  readonly placeSelect = output<string>();

  private readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');
  private readonly layer = viewChild.required<ElementRef<SVGGElement>>('layer');
  private zoomer?: ZoomBehavior<SVGSVGElement, unknown>;

  protected readonly coasts = computed(() =>
    this.atlas().coasts.map((c) => ({ ...c, shown: existsAt(c.exists, this.date()) })),
  );
  protected readonly realms = computed(() =>
    this.atlas().realms.map((r) => ({ ...r, shown: existsAt(r.exists, this.date()) })),
  );
  protected readonly mountains = computed(() => this.atlas().ranges.map(rangePath).join(' '));
  protected readonly forests = computed(() => this.atlas().forests.map(forestPath).join(' '));
  protected readonly labels = computed(() =>
    this.atlas().labels.map((l) => ({ ...l, shown: existsAt(l.exists, this.date()) })),
  );
  protected readonly places = computed(() =>
    this.atlas().places.map((p) => ({
      ...p,
      shown: existsAt(p.exists, this.date()),
      labelX: p.side === 'end' ? p.x - LABEL_GAP : p.x + LABEL_GAP,
    })),
  );
  protected readonly battles = computed(() =>
    this.atlas().battles.map((b) => ({
      ...b,
      shown: battleShownAt(b, this.date()),
      cross: `M${b.x - 10} ${b.y - 10} L${b.x + 10} ${b.y + 10} M${b.x + 10} ${b.y - 10} L${b.x - 10} ${b.y + 10}`,
      labelX: b.side === 'end' ? b.x - LABEL_GAP - 2 : b.x + LABEL_GAP + 2,
    })),
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const svg = this.svg().nativeElement;
      const layer = this.layer().nativeElement;
      const { width, height } = this.atlas();
      const zoomer = zoom<SVGSVGElement, unknown>()
        .scaleExtent([1, 8])
        .translateExtent([
          [0, 0],
          [width, height],
        ])
        .on('zoom', (event) => layer.setAttribute('transform', event.transform.toString()));
      this.zoomer = zoomer;
      const selection = select(svg);
      // The sheet's own proportions differ from the map's, so the visible area, in map units,
      // reaches past the map on two sides. d3-zoom needs that area to pan and clamp correctly.
      const visible = (): [[number, number], [number, number]] => {
        const aspect = svg.clientWidth / Math.max(1, svg.clientHeight);
        if (aspect < width / height) {
          const h = width / aspect;
          return [
            [0, (height - h) / 2],
            [width, (height + h) / 2],
          ];
        }
        const w = height * aspect;
        return [
          [(width - w) / 2, 0],
          [(width + w) / 2, height],
        ];
      };
      zoomer.extent(visible);
      selection.call(zoomer);
      // A sheet narrower than the map (a phone) starts zoomed to fill its height.
      const aspect = svg.clientWidth / Math.max(1, svg.clientHeight);
      if (aspect < width / height) selection.call(zoomer.scaleTo, width / height / aspect);
      const resize = new ResizeObserver(() => selection.call(zoomer.translateBy, 0, 0));
      resize.observe(svg);
      destroyRef.onDestroy(() => {
        resize.disconnect();
        selection.on('.zoom', null);
      });
    });
  }

  protected zoomBy(factor: number): void {
    if (this.zoomer) select(this.svg().nativeElement).call(this.zoomer.scaleBy, factor);
  }
}
