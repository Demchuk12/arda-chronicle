import { riverChannel } from '../../lib/river-channel';
import { arrangeLabels } from '../../lib/labels';
import { mapReference } from '../../lib/map-reference';
import { SceneCaptionComponent } from '../scene-caption/scene-caption';
import { DEFAULT_LAYERS, MapZoom, type MapLayer, type MapStyle } from '../map-zoom/map-zoom';
import { MapLegend } from '../map-legend/map-legend';
import { MapReference } from '../map-reference/map-reference';
import { Journey, type SceneCaption } from '../../lib/journey';
import { RendererInitialization } from '../../lib/renderer-initialization';
import {
  Component,
  ElementRef,
  afterRenderEffect,
  afterNextRender,
  signal,
  inject,
  DestroyRef,
  untracked,
  computed,
  input,
  output,
  viewChild,
} from '@angular/core';
import {
  LAKES,
  BELERIAND_LAKES,
  NUMENOR_LAKES,
  WORLD,
  type CameraKeyframe,
  battleShownAt,
  existsAt,
  type Atlas,
  type AtlasTrip,
} from '@entities/atlas';
import { NAMES } from '@shared/config';
import { compareDates, type ArdaDate } from '@shared/lib';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, zoomTransform, type ZoomTransform, type ZoomBehavior } from 'd3-zoom';
import { forestPath, rangePath } from '../../lib/glyphs';

const LABEL_GAP = 16;
const SETTLEMENTS = new Set([
  'edoras',
  'osgiliath',
  'barad-dur',
  'black-gate',
  'minas-tirith',
  'moria',
  'isengard',
  'bree',
  'rivendell',
  'grey-havens',
  'erebor',
  'helms-deep',
  'minas-morgul',
  'lorien',
  'esgaroth',
  'dale',
  'shire',
  'weathertop',
  'dol-guldur',
  'fornost',
  'pelargir',
  'umbar',
]);
// Their ruins stay on the map after the fall, as the books describe them.
const RUINS = new Set(['barad-dur', 'black-gate', 'weathertop', 'fornost']);
// These rivers are drawn through a lake, where the water of the lake covers their course.
const LAKE_RIVERS = new Set([
  'forest-river',
  'running-river',
  'celduin-outflow',
  'baranduin',
  'narog',
  'nunduin',
  'anduin',
]);
// Caras Galadhon is drawn from the year Galadriel and Celeborn took up the rule of Lórien.
const GALADHRIM: ArdaDate = { era: 'TA', year: 1981 };
// Minas Ithil fell to the Nazgûl and became Minas Morgul.
const ITHIL_TAKEN: ArdaDate = { era: 'TA', year: 2002 };
// The published tale places the capture after the Dagor Bragollach. The
// approximate years follow its usual chronology, with liberation shown in 465.
const TOL_SIRION_TAKEN: ArdaDate = { era: 'FA', year: 457 };
const TOL_SIRION_FREED: ArdaDate = { era: 'FA', year: 465 };

@Component({
  selector: 'ac-atlas-map',
  imports: [MapLegend, MapZoom, MapReference, SceneCaptionComponent],
  host: { '(document:keydown.escape)': 'skip()' },
  templateUrl: './atlas-map.html',
  styleUrl: './atlas-map.scss',
})
export class AtlasMap {
  readonly trip = input<AtlasTrip>();
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  protected readonly caption = signal<SceneCaption | null>(null);
  private readonly reliefReady = signal(false);
  protected readonly reliefAvailable = signal(true);
  private readonly engraving = signal(false);
  protected readonly styleChoice = computed<MapStyle>(() =>
    this.engraving() || !this.reliefAvailable() ? 'engraving' : 'relief',
  );
  protected readonly rendered = computed(
    () => this.styleChoice() === 'relief' && this.reliefReady(),
  );
  protected readonly layers = signal(DEFAULT_LAYERS);
  protected readonly reference = signal(mapReference(0));
  protected readonly relativeScale = signal(1);
  private overviewScale = 1;
  private fitEra?: () => void;
  private readonly journey = signal<Journey | undefined>(undefined);
  private view: CameraKeyframe = { x: 1000, y: 700, span: 2000, tilt: 0 };
  private readonly lamps = computed(() => this.date().era === 'YL');
  readonly cartouche = input.required<HTMLElement>();
  readonly west = input(0);
  readonly atlas = input.required<Atlas>();
  readonly date = input.required<ArdaDate>();
  readonly selected = input<string | null>(null);
  readonly placeSelect = output<string>();
  readonly viewReset = output<void>();
  readonly cinematicChange = output<boolean>();

  private readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');
  private readonly layer = viewChild.required<ElementRef<SVGGElement>>('layer');
  private zoomer?: ZoomBehavior<SVGSVGElement, unknown>;

  protected readonly coasts = computed(() =>
    this.atlas().coasts.map((c) => ({ ...c, shown: existsAt(c.exists, this.date()) })),
  );
  protected readonly realms = computed(() =>
    this.atlas().realms.map((r) => ({
      ...r,
      shown: this.layers().realms && existsAt(r.exists, this.date()),
    })),
  );
  private readonly ranges = computed(() =>
    this.atlas()
      .ranges.filter((range) => !this.lamps() || !!range.exists)
      .map((range) => ({ ...range, d: rangePath(range) })),
  );
  protected readonly roads = computed(() =>
    this.layers().roads
      ? this.atlas().roads.filter((road) => existsAt(road.exists, this.date()))
      : [],
  );
  protected readonly rivers = computed(() =>
    this.atlas()
      .rivers.filter(
        (river) => existsAt(river.exists, this.date()) && (!this.lamps() || !!river.exists),
      )
      .map((river) => ({
        ...riverChannel(river),
        clip: LAKE_RIVERS.has(river.id) ? 'url(#outside-lakes)' : null,
      })),
  );
  protected readonly outsideLakes = `M-4000-4000H8000V8000H-4000Z${LAKES}${BELERIAND_LAKES}${NUMENOR_LAKES}`;
  protected readonly mountains = computed(() =>
    this.ranges()
      .filter((range) => existsAt(range.exists, this.date()))
      .map((range) => range.d)
      .join(' '),
  );
  private readonly groves = computed(() =>
    this.atlas()
      .forests.filter((forest) => !this.lamps() || !!forest.exists)
      .map((forest) => ({ ...forest, d: forestPath(forest) })),
  );
  protected readonly forests = computed(() =>
    this.groves()
      .filter((forest) => existsAt(forest.exists, this.date()))
      .map((forest) => forest.d)
      .join(' '),
  );
  private readonly firstAge = computed(() => this.date().era === 'FA');
  private readonly island = computed(() => this.date().era === 'SA' && this.west() !== 0);
  private readonly arcs: Record<string, string> = {
    eriador: 'M300 730 Q548 531 849 758',
    rohan: 'M846 900 Q1036 797 1222 898',
    gondor: 'M861 1064 Q1105 1051 1281 1230',
    mordor: 'M1380 1028 Q1590 1170 1780 966',
    rhun: 'M1700 368 Q1940 373 2150 521',
    beleriand: 'M-170 674 Q128 523 411 680',
  };

  protected readonly labels = computed(() =>
    this.atlas().labels.map((l) => ({
      ...l,
      text:
        l.id === 'dale-label' &&
        compareDates(this.date(), { era: 'TA', year: 2771 }) >= 0 &&
        compareDates(this.date(), { era: 'TA', year: 2944 }) < 0
          ? 'Руїни Долу'
          : l.text,
      arc: this.arcs[l.id],
      shown:
        this.layers().labels &&
        (!this.lamps() || !!l.exists) &&
        existsAt(l.exists, this.date()) &&
        !this.marked().has(l.id),
    })),
  );
  // A name lettered on the map gives way to the marker of the same place.
  private readonly marked = computed(
    () =>
      new Set(
        this.places()
          .filter((p) => !this.hidden().has(p.slug))
          .map((p) => p.slug + '-label'),
      ),
  );
  readonly planAvailable = computed(() =>
    this.places().some(
      (place) => place.shown && place.illustrated && place.slug === this.selected(),
    ),
  );
  readonly planOpen = signal(false);
  protected readonly detailed = signal(false);
  private previous?: ZoomTransform;
  private fitPlan?: () => void;
  protected readonly closeView = signal(false);
  private readonly localView = signal(false);
  protected readonly places = computed(() =>
    this.atlas().places.map((p) => {
      const fortress = p.slug === 'barad-dur' || p.slug === 'black-gate';
      const intact = existsAt(p.exists, this.date());
      const dolGuldur = p.slug === 'dol-guldur';
      const beforeShadow = compareDates(this.date(), { era: 'TA', year: 1050 }) < 0;
      const afterMirkwood = compareDates(this.date(), { era: 'TA', year: 3020 }) >= 0;
      const guldurRuined = dolGuldur && afterMirkwood;
      const guldurBeforeShadow = dolGuldur && beforeShadow;
      const daleRuined =
        p.slug === 'dale' &&
        compareDates(this.date(), { era: 'TA', year: 2771 }) >= 0 &&
        compareDates(this.date(), { era: 'TA', year: 2944 }) < 0;
      const remains =
        daleRuined ||
        guldurRuined ||
        (RUINS.has(p.slug) && !intact && compareDates(this.date(), { era: 'TA', year: 1 }) >= 0);
      const ithil = p.slug === 'minas-morgul' && compareDates(this.date(), ITHIL_TAKEN) < 0;
      const werewolves =
        p.slug === 'tol-sirion' &&
        compareDates(this.date(), TOL_SIRION_TAKEN) >= 0 &&
        compareDates(this.date(), TOL_SIRION_FREED) < 0;
      return {
        ...p,
        name:
          dolGuldur && (guldurBeforeShadow || guldurRuined)
            ? NAMES['dol-guldur'].aliases[0].uk
            : p.slug === 'mirkwood' && beforeShadow
              ? NAMES.mirkwood.aliases[1].uk
              : p.slug === 'mirkwood' && afterMirkwood
                ? NAMES.mirkwood.aliases[3].uk
                : p.slug === 'mirkwood-mountains' && beforeShadow
                  ? NAMES['mirkwood-mountains'].aliases[0].uk
                  : werewolves
                    ? NAMES['tol-sirion'].aliases[1].uk
                    : ithil
                      ? NAMES['minas-morgul'].aliases[0].uk
                      : p.name,
        art: ithil ? 'minas-ithil' : remains && !fortress ? p.slug + '-ruins' : p.slug,
        remains,
        fortress,
        shown: (intact && (!this.lamps() || !!p.exists)) || remains,
        illustrated:
          SETTLEMENTS.has(p.slug) &&
          !guldurBeforeShadow &&
          !guldurRuined &&
          !daleRuined &&
          (p.slug !== 'lorien' || compareDates(this.date(), GALADHRIM) >= 0),
        size: p.slug === 'osgiliath' || fortress ? 24 : 12,
        labelX: p.side === 'end' ? p.x - LABEL_GAP : p.x + LABEL_GAP,
      };
    }),
  );
  // Small places near a larger one get a marker only in a close view or when opened from a link.
  protected readonly hidden = computed(
    () =>
      new Set(
        this.places()
          .filter(
            (p) =>
              !p.shown ||
              (p.slug !== this.selected() &&
                (p.selectedOnly ||
                  // The model route points to the later halls, not Oropher's early settlements.
                  (p.slug === 'woodland-realm' &&
                    compareDates(this.date(), { era: 'TA', year: 1050 }) < 0) ||
                  (p.near && !this.closeView()) ||
                  (p.local && !this.localView()))),
          )
          .map((p) => p.slug),
      ),
  );
  protected readonly pelennorVisible = computed(
    () => this.closeView() && this.places().some((p) => p.slug === 'minas-tirith' && p.shown),
  );
  // Place the outer defences in the period after the fall of Minas Ithil.
  protected readonly ramparts = computed(() => compareDates(this.date(), ITHIL_TAKEN) >= 0);
  protected readonly ruined = computed(() => this.date().era === 'TA' && this.date().year >= 2475);
  protected readonly brokenBridge = computed(() => this.ruined() && this.date().year >= 3018);
  protected readonly farmsVisible = computed(
    () => this.closeView() && this.places().some((place) => place.slug === 'edoras' && place.shown),
  );
  protected readonly battles = computed(() =>
    this.atlas().battles.map((b) => ({
      ...b,
      shown: this.layers().battles && battleShownAt(b, this.date()),
      cross: `M${b.x - 10} ${b.y - 10} L${b.x + 10} ${b.y + 10} M${b.x + 10} ${b.y - 10} L${b.x - 10} ${b.y + 10}`,
      labelX: b.side === 'end' ? b.x - LABEL_GAP - 2 : b.x + LABEL_GAP + 2,
    })),
  );

  protected skip() {
    this.journey()?.skip();
  }

  protected togglePlayback(): void {
    this.journey()?.togglePlayback();
  }

  private setCaption(scene: SceneCaption | null): void {
    const wasCinematic = !!untracked(this.caption);
    this.caption.set(scene);
    if (wasCinematic !== !!scene) untracked(() => this.cinematicChange.emit(!!scene));
  }

  /** Landscape models belong to the date of the historical scene, not to the selected year. */
  private scenePlaces(date: ArdaDate): ReadonlySet<string> {
    return new Set(
      this.atlas()
        .places.filter(
          (place) => existsAt(place.exists, date) && (date.era !== 'YL' || !!place.exists),
        )
        .map((place) => place.slug),
    );
  }

  protected changeStyle(style: MapStyle): void {
    if (style === 'relief' && !this.reliefAvailable()) return;
    this.engraving.set(style === 'engraving');
  }

  protected changeLayer(layer: MapLayer): void {
    this.layers.update((current) => ({ ...current, [layer]: !current[layer] }));
  }

  protected resetView(): void {
    this.skip();
    if (this.planOpen()) this.togglePlan();
    this.fitEra?.();
    this.viewReset.emit();
  }

  private focusSelected?: () => void;
  private layoutFrame = 0;
  private glideFrame = 0;
  private above?: ZoomTransform;
  /** The mark of the chosen place would cover its plan during a dive. */
  protected readonly diving = signal(false);
  protected readonly scheduleLabels = () => {
    cancelAnimationFrame(this.layoutFrame);
    this.layoutFrame = requestAnimationFrame(() =>
      arrangeLabels(this.layer().nativeElement, this.cartouche()),
    );
  };

  relayout(): void {
    this.scheduleLabels();
  }

  constructor() {
    const destroy = inject(DestroyRef);
    afterRenderEffect(() => {
      this.date();
      this.selected();
      this.layers();
      this.rendered();
      if (!this.caption()) this.scheduleLabels();
    });
    afterNextRender(() => {
      document.fonts.addEventListener('loadingdone', this.scheduleLabels);
      destroy.onDestroy(() => {
        document.fonts.removeEventListener('loadingdone', this.scheduleLabels);
        cancelAnimationFrame(this.layoutFrame);
      });
      const canvas = this.canvas().nativeElement;
      const initialization = new RendererInitialization();
      const clearJourney = () => {
        const previous = this.journey();
        this.journey.set(undefined);
        previous?.dispose();
        this.setCaption(null);
        this.reliefReady.set(false);
      };
      const fail = () => {
        initialization.cancel();
        clearJourney();
        this.reliefAvailable.set(false);
      };
      const lost = (event: Event) => {
        event.preventDefault();
        fail();
      };
      const init = () => {
        // Invalidate earlier imports and callbacks before disposing their
        // journey, including a restore arriving during the first import.
        initialization.cancel();
        clearJourney();
        const context = canvas.getContext('webgl2', { antialias: true, alpha: false });
        if (!context || context.isContextLost()) {
          this.reliefAvailable.set(false);
          return;
        }
        this.reliefAvailable.set(true);
        void initialization.run({
          usable: () => !destroy.destroyed && !context.isContextLost(),
          load: () => import('../../lib/relief'),
          create: ({ createRelief }, current) => {
            const failCurrent = () => {
              if (current()) fail();
            };
            const relief = createRelief(canvas, this.atlas(), failCurrent, () => {
              if (current()) this.journey()?.redraw();
            });
            try {
              return new Journey(
                relief,
                () => this.view,
                () => canvas.clientWidth / Math.max(1, canvas.clientHeight),
                (v) => {
                  if (current()) this.setCaption(v);
                },
                (v) => {
                  if (current()) this.reliefReady.set(v);
                },
                (error) => {
                  if (!current()) return;
                  console.error(error);
                  failCurrent();
                },
              );
            } catch (error) {
              relief.dispose();
              throw error;
            }
          },
          publish: (journey) => this.journey.set(journey),
          failed: (error) => {
            if (error) console.error(error);
            fail();
          },
        });
      };
      canvas.addEventListener('webglcontextlost', lost);
      canvas.addEventListener('webglcontextrestored', init);
      init();
      destroy.onDestroy(() => {
        initialization.close();
        canvas.removeEventListener('webglcontextlost', lost);
        canvas.removeEventListener('webglcontextrestored', init);
        // Do not emit Angular state changes while tearing down the route.
        this.journey()?.dispose();
      });
    });

    afterRenderEffect((onCleanup) => {
      const west = this.west();
      const svg = this.svg().nativeElement;
      const layer = this.layer().nativeElement;
      const { height } = this.atlas();
      const width = this.atlas().width - west;
      const zoomer = zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.36, west ? 24 : 12])
        .translateExtent([
          [west ? WORLD.x : 0, WORLD.y],
          [WORLD.x + WORLD.width, WORLD.y + WORLD.height],
        ])
        .on('zoom', (event) => {
          const [[x, y], [right, bottom]] = visible();
          const transform = event.transform;
          this.view = {
            x: transform.invertX((x + right) / 2),
            y: transform.invertY((y + bottom) / 2),
            span: (right - x) / transform.k,
            tilt: 0,
          };
          const journey = untracked(this.journey);
          if (event.sourceEvent) journey?.skip();
          journey?.redraw();
          layer.setAttribute('transform', transform.toString());
          layer.classList.toggle(
            'regional',
            transform.k >= 2 || (bottom - y) / transform.k <= 1250,
          );
          const scale = this.view.span / Math.max(1, svg.clientWidth);
          svg.parentElement?.style.setProperty(
            '--map-menu-height',
            Math.max(90, svg.clientHeight - 124) + 'px',
          );
          this.reference.set(mapReference(scale));
          this.relativeScale.set(transform.k / this.overviewScale);
          layer.style.setProperty('--label-size', Math.min(42, scale * 16) + 'px');
          layer.style.setProperty('--symbol', String(Math.min(1, scale * 0.85)));
          layer.style.setProperty('--river-scale', String(Math.min(1, Math.sqrt(scale * 0.65))));
          layer.style.setProperty(
            '--type-scale',
            String(Math.min(1.5, Math.max(0.01, scale * 0.54))),
          );
          layer.classList.toggle('local', scale < 1.5);
          layer.classList.toggle('close', scale < 0.75);
          this.localView.set(scale < 1.5);
          const detail = Math.max(0, Math.min(1, (0.5 - scale) / 0.23));
          // The relief draws its own water once the ground is detailed enough.
          const water = Math.max(0, Math.min(1, (760 - this.view.span) / 330));
          layer.style.setProperty('--track-scale', String(Math.min(1, scale * 7)));
          layer.style.setProperty('--water-ink', String(+(0.88 * (1 - water)).toFixed(3)));
          layer.style.setProperty('--settlement', String(detail));
          // The fields of the Westfold are too coarse to stand beside an open town plan.
          const country = Math.max(0, Math.min(1, (scale - 0.05) / 0.04));
          layer.style.setProperty('--country', String(+(detail * country).toFixed(3)));
          this.closeView.set(detail > 0);
          this.detailed.set(scale < 0.14 || transform.k >= zoomer.scaleExtent()[1]);
          this.scheduleLabels();
        });
      this.zoomer = zoomer;
      const selection = select(svg);
      // The sheet's own proportions differ from the map's, so the visible area, in map units,
      // reaches past the map on two sides. d3-zoom needs that area to pan and clamp correctly.
      const visible = (): [[number, number], [number, number]] => {
        const aspect = svg.clientWidth / Math.max(1, svg.clientHeight);
        if (aspect < width / height) {
          const h = width / aspect;
          return [
            [west, (height - h) / 2],
            [west + width, (height + h) / 2],
          ];
        }
        const w = height * aspect;
        return [
          [west + (width - w) / 2, 0],
          [west + (width + w) / 2, height],
        ];
      };
      zoomer.extent(visible);
      selection.call(zoomer).call(zoomer.transform, zoomIdentity);
      const lamps = this.lamps(),
        first = this.firstAge(),
        island = this.island();
      let initial = true;
      const focusSelected = () => {
        const selected = this.selected();
        if (!selected) return;
        const place = this.places().find((item) => item.slug === selected && item.shown);
        if (!place) return;
        const [[left, top], [right, bottom]] = visible();
        const narrow = svg.clientWidth < 740;
        selection.call(zoomer.translateTo, place.x, place.y, [
          left + (right - left) * (narrow ? 0.5 : 0.39),
          top + (bottom - top) * (narrow ? 0.36 : 0.51),
        ]);
      };
      const fitPlan = () => {
        const place = this.places().find((p) => p.slug === this.selected() && p.shown);
        if (!place) return;
        const [[left, top], [right, bottom]] = visible();
        const w = svg.clientWidth;
        const h = svg.clientHeight;
        const narrow = window.matchMedia('(width < 48rem)').matches;
        // Keep the plan clear of the compact place card and the zoom buttons.
        const freeWidth = narrow ? w : Math.max(w * 0.48, w - 380);
        const freeHeight = narrow ? h - 100 : h;
        const size = Math.max(100, Math.min(freeWidth * 0.92, freeHeight * 0.9, 780));
        const k = ((size / place.size) * (right - left)) / w;
        const cx = left + ((right - left) * freeWidth) / (2 * w);
        const cy = top + ((bottom - top) * freeHeight) / (2 * h);
        zoomer.scaleExtent([0.36, Math.max(k * 1.6, west ? 24 : 12)]);
        selection.call(
          zoomer.transform,
          zoomIdentity.translate(cx, cy).scale(k).translate(-place.x, -place.y),
        );
      };
      this.fitPlan = fitPlan;
      const fit = () => {
        const aspect = svg.clientWidth / Math.max(1, svg.clientHeight);
        const span = Math.max(width, height * aspect);
        const focus = (x: number, y: number, visibleWidth: number) => {
          selection.call(zoomer.scaleTo, span / visibleWidth);
          selection.call(zoomer.translateTo, x, y);
        };
        if (lamps) focus(400, 790, Math.max(2250, aspect * 2700));
        else if (first) focus(16, 528, Math.max(965, aspect * 1190));
        else if (island && aspect < 1.2) focus(-460, 714, Math.max(560, aspect * 700));
        else if (west && aspect < 1) focus(-1040, 700, Math.max(990, aspect * 1800));
        else if (aspect < width / height && !west) focus(1000, 700, height * aspect);
        else {
          // Clamp the fitted wide-screen identity exactly as user panning does,
          // centering the map rather than leaving an excessive ocean margin.
          selection.call(zoomer.transform, zoomIdentity).call(zoomer.translateBy, 0, 0);
        }
        this.overviewScale = zoomTransform(svg).k;
        this.relativeScale.set(1);
      };
      fit();
      this.fitEra = () => {
        initial = true;
        fit();
      };
      untracked(focusSelected);
      selection.on('wheel.fit pointerdown.fit', () => (initial = false));
      let lastWidth = svg.clientWidth;
      let lastHeight = svg.clientHeight;
      const resize = new ResizeObserver(() => {
        if (untracked(this.diving)) return;
        if (this.planOpen()) {
          fitPlan();
          return;
        }
        // ResizeObserver delivers an initial notification even when the sheet is
        // already fitted. Re-clamping the identity transform on a wide screen
        // would otherwise shift the overview between first mount and reset.
        const changed =
          Math.abs(svg.clientWidth - lastWidth) > 1 || Math.abs(svg.clientHeight - lastHeight) > 1;
        if (!changed) return;
        if (initial) fit();
        else selection.call(zoomer.translateBy, 0, 0);
        lastWidth = svg.clientWidth;
        lastHeight = svg.clientHeight;
        focusSelected();
      });
      resize.observe(svg);
      this.focusSelected = focusSelected;
      onCleanup(() => {
        this.previous = undefined;
        this.planOpen.set(false);
        this.fitPlan = undefined;
        this.fitEra = undefined;
        resize.disconnect();
        selection.on('.zoom', null).on('.fit', null);
      });
    });
    afterRenderEffect(() => {
      const slug = this.selected();
      untracked(() => {
        if (this.planOpen()) this.togglePlan();
        if (slug) this.focusSelected?.();
      });
    });
    let consumed: ReturnType<typeof this.trip>;
    afterRenderEffect(() => {
      const journey = this.journey();
      const date = this.date();
      const trip = this.trip();
      const engraving = this.engraving();
      const visible = new Set(
        this.places()
          .filter((p) => p.shown && !p.remains)
          .map((p) => p.slug),
      );
      if (engraving) {
        consumed = trip;
        journey?.pause();
        return;
      }
      if (!journey) return;
      const request = trip && consumed !== trip && !compareDates(date, trip.to) ? trip : undefined;
      if (request) consumed = trip;
      journey.show(
        date,
        request?.from,
        visible,
        (historical) => this.scenePlaces(historical),
        request?.replay,
      );
    });
  }

  togglePlan(): void {
    if (!this.zoomer) return;
    this.skip();
    const svg = this.svg().nativeElement;
    if (this.previous) {
      this.zoomer.scaleExtent([0.36, this.west() ? 24 : 12]);
      select(svg).call(this.zoomer.transform, this.previous);
      this.previous = undefined;
      this.planOpen.set(false);
    } else if (this.planAvailable() && this.fitPlan) {
      this.previous = zoomTransform(svg);
      this.planOpen.set(true);
      this.fitPlan();
    }
  }

  /** Dives towards a place until its plan fills the sheet, before its 3D model takes over. */
  async approach(slug: string): Promise<void> {
    const place = this.places().find((p) => p.slug === slug);
    if (!this.zoomer || !place) return;
    this.skip();
    if (this.planOpen()) this.togglePlan();
    const svg = this.svg().nativeElement;
    this.above = zoomTransform(svg);
    this.diving.set(true);
    const [[left, top], [right, bottom]] = this.zoomer.extent().call(svg, undefined);
    const k = (0.8 * (right - left)) / place.size;
    this.zoomer.scaleExtent([0.36, Math.max(k, this.west() ? 24 : 12)]);
    await this.glide(
      zoomIdentity
        .translate((left + right) / 2, (top + bottom) / 2)
        .scale(k)
        .translate(-place.x, -place.y),
      1500,
    );
  }

  /** Rises back to where the dive began. */
  async retreat(): Promise<void> {
    const above = this.above;
    this.above = undefined;
    if (!this.zoomer || !above) return;
    await this.glide(above, 1100);
    this.diving.set(false);
    this.zoomer.scaleExtent([0.36, this.west() ? 24 : 12]);
  }

  private glide(to: ZoomTransform, time: number): Promise<void> {
    const svg = this.svg().nativeElement;
    const from = zoomTransform(svg);
    const zoomer = this.zoomer!;
    cancelAnimationFrame(this.glideFrame);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      select(svg).call(zoomer.transform, to);
      return Promise.resolve();
    }
    // The point that keeps its place on the sheet while everything around it grows.
    const [[left, top], [right, bottom]] = zoomer.extent().call(svg, undefined);
    const [x, y] = [(left + right) / 2, (top + bottom) / 2];
    const [near, far] = to.k > from.k ? [to, from] : [from, to];
    const target = near.invert([x, y]);
    const offset = far.apply(target);
    const start = performance.now();
    return new Promise((done) => {
      const step = (now: number) => {
        const t = Math.max(0, Math.min(1, (now - start) / time));
        const e = t * t * (3 - 2 * t);
        const k = from.k * Math.pow(to.k / from.k, e);
        const away = to.k > from.k ? 1 - e : e;
        select(svg).call(
          zoomer.transform,
          zoomIdentity
            .translate(x + (offset[0] - x) * away, y + (offset[1] - y) * away)
            .scale(k)
            .translate(-target[0], -target[1]),
        );
        if (t < 1 && svg.isConnected) this.glideFrame = requestAnimationFrame(step);
        else done();
      };
      this.glideFrame = requestAnimationFrame(step);
    });
  }

  protected zoomBy(factor: number): void {
    this.skip();
    if (this.zoomer) select(this.svg().nativeElement).call(this.zoomer.scaleBy, factor);
  }
}
