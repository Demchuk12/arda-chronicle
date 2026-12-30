import { riverChannel } from '../../lib/river-channel';
import { arrangeLabels } from '../../lib/labels';
import { nearestPlaceAtPointer } from '../../lib/place-hit-testing';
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
import { encodeCameraLink, type CameraLink } from '@features/historical-snapshots';
import {
  mapCameraFromTransform,
  mapKeyboardAction,
  sameCameraPosition,
  transformForCamera,
} from './map-camera';
import { compareDates, type ArdaDate } from '@shared/lib';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, zoomTransform, type ZoomTransform, type ZoomBehavior } from 'd3-zoom';
import { forestPath, rangePath } from '../../lib/glyphs';
import {
  type ActiveGuidedRoute,
  guidedContextWidth,
  guidedMarkers,
  guidedOverviewFit,
  guidedOverviewPoints,
  guidedRouteKey,
  guidedSegments,
} from './guided-route';
import {
  FreeFlightController,
  flightKeyAction,
  flightLandmarkGuide,
  type FreeFlightAction,
} from './free-flight';
import type { ExplorationView } from '../../lib/exploration-lens';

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
  styleUrls: ['./atlas-map.scss', './guided-route.scss', './free-flight.scss'],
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
  /** The static engraving is also the fallback when a renderer cannot initialize. */
  readonly staticView = computed(() => this.styleChoice() === 'engraving');
  protected readonly rendered = computed(
    () => this.styleChoice() === 'relief' && this.reliefReady(),
  );
  protected readonly layers = signal(DEFAULT_LAYERS);
  protected readonly reference = signal(mapReference(0));
  protected readonly relativeScale = signal(1);
  private overviewScale = 1;
  private fitEra?: () => void;
  private readonly journey = signal<Journey | undefined>(undefined);
  private mapView: CameraKeyframe = { x: 1000, y: 700, span: 2000, tilt: 0 };
  private view: CameraKeyframe = this.mapView;
  readonly cameraRequest = input<CameraLink>();
  readonly comparisonFocus = input<CameraLink>();
  private applyMapCamera?: (camera: CameraLink, force?: boolean) => void;
  private lastCameraRequest?: string;

  /** Actual map or live flight pose, not the route's original request. */
  cameraPose(): CameraLink {
    const flight = this.flight?.view;
    return flight
      ? { x: flight.x, y: flight.y, span: flight.span, tilt: flight.tilt, bearing: flight.bearing }
      : { x: this.mapView.x, y: this.mapView.y, span: this.mapView.span };
  }
  readonly exploring = input(false);
  readonly exploreRequested = output<void>();
  readonly exploreUnavailable = output<void>();
  readonly exploreExited = output<void>();
  private readonly flightRunning = signal(false);
  readonly flightActive = this.flightRunning.asReadonly();
  private readonly flightSurface = viewChild<ElementRef<HTMLElement>>('flightSurface');
  private readonly flightView = signal<ExplorationView | undefined>(undefined);
  private flight?: FreeFlightController;
  private savedFlightTransform?: ZoomTransform;
  private restoreMapCamera?: (transform: ZoomTransform) => void;
  private restoreEngraving = false;
  private flightUnavailableSent = false;
  private flightPointer?: { id: number; x: number; y: number; surface: HTMLElement };
  readonly flightState = computed(() => {
    const view = this.flightView();
    const span = view?.span ?? 1000;
    let landmark: ReturnType<typeof this.places>[number] | undefined;
    if (view) {
      let nearest = Math.min(180, Math.max(30, span * 0.18));
      for (const place of this.places()) {
        if (!place.shown) continue;
        const distance = Math.hypot(place.x - view.x, place.y - view.y);
        if (distance < nearest || (distance === nearest && place.slug === this.selected())) {
          nearest = distance;
          landmark = place;
        }
      }
    }
    // Internal bearing describes the eye around its target; the HUD reports
    // conventional clockwise viewing heading (north = 0, east = 90).
    const degrees = (-(view?.bearing ?? 0) * 180) / Math.PI;
    return {
      bearing: (degrees + 360) % 360,
      pitch: ((view?.tilt ?? 0.66) * 180) / Math.PI,
      zoom: 1000 / span,
      span,
      landmark: landmark?.name,
      landmarkGuide: view && landmark ? flightLandmarkGuide(view, landmark) : undefined,
      landmarkSlug: landmark?.slug,
    };
  });
  protected readonly exploreAvailable = computed(
    () =>
      this.rendered() &&
      !this.guidedActive() &&
      !this.caption() &&
      !this.diving() &&
      !this.planOpen(),
  );
  private readonly lamps = computed(() => this.date().era === 'YL');
  readonly cartouche = input.required<HTMLElement>();
  readonly west = input(0);
  readonly atlas = input.required<Atlas>();
  readonly date = input.required<ArdaDate>();
  readonly selected = input<string | null>(null);
  readonly guidedRoute = input<ActiveGuidedRoute>();
  readonly guidedInteraction = output<void>();
  readonly guidedStopSelected = output<number>();
  protected readonly guidedActive = computed(() => !!this.guidedRoute());
  protected readonly guidedTrail = computed(() => {
    const route = this.guidedRoute();
    return route ? guidedSegments(route) : [];
  });
  protected readonly guidedPins = computed(() => {
    const route = this.guidedRoute();
    return route ? guidedMarkers(route, this.guidedMarkerScale()) : [];
  });
  protected readonly guidedMarkerScale = signal(1);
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
    const guided = this.noteGuidedInteraction();
    const comparison = this.comparisonFocus();
    // Reset both sides to the shared framing, even when the URL already
    // contains that camera but the reader has panned or zoomed manually.
    if (comparison) this.applyMapCamera?.(comparison, true);
    else this.fitEra?.();
    if (!guided) this.viewReset.emit();
  }

  private focusSelected?: () => void;
  private layoutFrame = 0;
  private glideFrame = 0;
  private guidedFrame = 0;
  private guidedGeneration = 0;
  private guidedFocusedKey?: string;
  private guidedManual = false;
  private guidedKeyboardFocus?: number;
  private focusGuided?: (route: ActiveGuidedRoute, immediate?: boolean) => void;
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
    // The queried element exists only after the conditional flight view is
    // rendered. Focusing here avoids racing the parent render on entry.
    afterRenderEffect(() => {
      this.flightSurface()?.nativeElement.focus({ preventScroll: true });
    });
    afterRenderEffect(() => {
      this.date();
      this.selected();
      this.layers();
      this.rendered();
      this.guidedPins();
      if (!this.caption()) this.scheduleLabels();
    });
    afterNextRender(() => {
      document.fonts.addEventListener('loadingdone', this.scheduleLabels);
      const flightKeyboardScope = (target: EventTarget | null) =>
        target instanceof HTMLElement &&
        !!target.closest('.flight-surface, ac-free-flight-controls .flight-actions');
      const keydown = (event: KeyboardEvent) => {
        if (
          !this.flight ||
          event.defaultPrevented ||
          event.ctrlKey ||
          event.metaKey ||
          event.altKey ||
          !flightKeyboardScope(event.target)
        )
          return;
        const action = flightKeyAction(event.key);
        if (!action) return;
        event.preventDefault();
        this.flight.press(action);
      };
      const keyup = (event: KeyboardEvent) => {
        const action = flightKeyAction(event.key);
        if (action) this.flight?.release(action);
      };
      const stopFlightMotion = () => {
        this.releaseFlightPointer();
        this.flight?.stopMotion();
      };
      const focusChanged = (event: FocusEvent) => {
        if (this.flight && !flightKeyboardScope(event.target)) stopFlightMotion();
      };
      const visibility = () => {
        if (document.hidden) stopFlightMotion();
      };
      document.addEventListener('keydown', keydown);
      document.addEventListener('keyup', keyup);
      document.addEventListener('focusin', focusChanged);
      document.addEventListener('visibilitychange', visibility);
      window.addEventListener('blur', stopFlightMotion);
      destroy.onDestroy(() => {
        document.removeEventListener('keydown', keydown);
        document.removeEventListener('keyup', keyup);
        document.removeEventListener('focusin', focusChanged);
        document.removeEventListener('visibilitychange', visibility);
        window.removeEventListener('blur', stopFlightMotion);
        this.releaseFlightPointer();
        this.flight?.dispose();
        this.flight = undefined;
      });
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
        .on('start.guided', (event) => {
          if (event.sourceEvent) this.noteGuidedInteraction();
        })
        .on('zoom', (event) => {
          const [[x, y], [right, bottom]] = visible();
          const transform = event.transform;
          this.mapView = {
            ...mapCameraFromTransform(transform, [
              [x, y],
              [right, bottom],
            ]),
            tilt: 0,
          };
          if (!untracked(this.flightRunning)) this.view = this.mapView;
          const journey = untracked(this.journey);
          if (event.sourceEvent) journey?.skip();
          journey?.redraw();
          layer.setAttribute('transform', transform.toString());
          layer.classList.toggle(
            'regional',
            transform.k >= 2 || (bottom - y) / transform.k <= 1250,
          );
          const scale = this.mapView.span / Math.max(1, svg.clientWidth);
          svg.parentElement?.style.setProperty(
            '--map-menu-height',
            Math.max(90, svg.clientHeight - 124) + 'px',
          );
          this.reference.set(mapReference(scale));
          this.guidedMarkerScale.set(scale);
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
          const water = Math.max(0, Math.min(1, (760 - this.mapView.span) / 330));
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
      const focusGuided = (route: ActiveGuidedRoute, immediate = false) => {
        const stop = route.journey.stops[route.stopIndex];
        if (!stop || !guidedRouteKey(route, untracked(this.date))) return;
        const extent = visible();
        const [[left, top], [right, bottom]] = extent;
        const narrow = matchMedia('(width < 48rem)').matches;
        const [minScale, maxScale] = zoomer.scaleExtent();
        const k = Math.min(
          maxScale,
          Math.max(minScale, (right - left) / guidedContextWidth(route, narrow)),
        );
        const sheet = svg.getBoundingClientRect();
        const panel = svg
          .closest('.area')
          ?.querySelector('#guided-journey-panel')
          ?.getBoundingClientRect();
        const overview = route.overview
          ? guidedOverviewFit(
              guidedOverviewPoints(route, untracked(this.date)),
              extent,
              [sheet.width, sheet.height],
              panel
                ? [
                    [panel.left - sheet.left, panel.top - sheet.top],
                    [panel.right - sheet.left, panel.bottom - sheet.top],
                  ]
                : undefined,
              narrow,
              [minScale, maxScale],
              k,
            )
          : undefined;
        const [x, y] = overview?.center ?? stop.coords;
        const [targetX, targetY] = overview?.target ?? [
          left + (right - left) * (narrow ? 0.5 : 0.39),
          top + (bottom - top) * (narrow ? 0.34 : 0.51),
        ];
        const target = zoomer.constrain()(
          zoomIdentity
            .translate(targetX, targetY)
            .scale(overview?.scale ?? k)
            .translate(-x, -y),
          extent,
          zoomer.translateExtent(),
        );
        this.glideGuided(svg, zoomer, target, immediate ? 0 : 1020);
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
      this.focusGuided = focusGuided;
      this.applyMapCamera = (camera, force = false) => {
        if (!force && sameCameraPosition(this.mapView, camera)) return;
        initial = false;
        const extent = visible();
        const transform = zoomer.constrain()(
          transformForCamera(camera, extent, zoomer.scaleExtent()),
          extent,
          zoomer.translateExtent(),
        );
        selection.call(zoomer.transform, transform);
      };
      const guide = untracked(this.guidedRoute);
      const guideKey = guidedRouteKey(guide, untracked(this.date));
      if (guide && guideKey) {
        this.guidedFocusedKey = guideKey;
        this.guidedManual = false;
        untracked(() => focusGuided(guide));
      } else untracked(focusSelected);
      // If the user reached a different era/browser route during flight,
      // the newly fitted ordinary map is the appropriate return camera.
      if (untracked(this.flightRunning)) this.savedFlightTransform = zoomTransform(svg);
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
        lastWidth = svg.clientWidth;
        lastHeight = svg.clientHeight;
        if (untracked(this.flightRunning)) {
          // Flight has its own world-space camera; a responsive sheet resize
          // only changes the perspective projection, never the saved D3 view.
          untracked(this.journey)?.redraw();
          return;
        }
        const guide = untracked(this.guidedRoute);
        if (guide) {
          // A responsive layout change should reframe a guided stop, but
          // never take over a map the user has just panned or zoomed.
          if (!this.guidedManual) focusGuided(guide, true);
          else selection.call(zoomer.translateBy, 0, 0);
          return;
        }
        if (untracked(this.cameraRequest)) {
          // A changed viewport should preserve the *current* world pose, not
          // the link originally visited before the user panned.
          this.applyMapCamera?.(this.mapView, true);
          return;
        }
        if (initial) fit();
        else selection.call(zoomer.translateBy, 0, 0);
        focusSelected();
      });
      resize.observe(svg);
      this.restoreMapCamera = (transform) => {
        // The page has already restored its ordinary map layout. Do not let
        // the ResizeObserver's next notification re-fit the saved transform.
        lastWidth = svg.clientWidth;
        lastHeight = svg.clientHeight;
        selection.call(zoomer.transform, transform);
      };
      this.focusSelected = focusSelected;
      onCleanup(() => {
        this.previous = undefined;
        this.planOpen.set(false);
        this.fitPlan = undefined;
        this.fitEra = undefined;
        this.focusSelected = undefined;
        this.focusGuided = undefined;
        this.restoreMapCamera = undefined;
        this.applyMapCamera = undefined;
        this.lastCameraRequest = undefined;
        this.cancelGuidedGlide();
        resize.disconnect();
        selection.on('.zoom', null).on('.fit', null);
      });
    });
    afterRenderEffect(() => {
      const slug = this.selected();
      untracked(() => {
        if (this.planOpen()) this.togglePlan();
        if (slug && !this.flightRunning() && !this.cameraRequest()) this.focusSelected?.();
      });
    });
    afterRenderEffect(() => {
      const guide = this.guidedRoute();
      const date = this.date();
      if (!guide) {
        this.guidedFocusedKey = undefined;
        this.guidedManual = false;
        this.guidedKeyboardFocus = undefined;
        this.cancelGuidedGlide();
        return;
      }
      const key = guidedRouteKey(guide, date);
      if (!key) {
        this.cancelGuidedGlide();
        return;
      }
      if (key !== this.guidedFocusedKey) {
        this.guidedFocusedKey = key;
        this.guidedManual = false;
        untracked(() => this.focusGuided?.(guide));
      }
      if (this.guidedKeyboardFocus === guide.stopIndex) {
        this.guidedKeyboardFocus = undefined;
        this.svg()
          .nativeElement.querySelector<SVGElement>(`[data-guided-stop-index="${guide.stopIndex}"]`)
          ?.focus({ preventScroll: true });
      }
    });
    afterRenderEffect(() => {
      const camera = this.cameraRequest();
      const date = this.date();
      const west = this.west();
      const guided = this.guidedActive();
      if (!camera || guided) {
        this.lastCameraRequest = undefined;
        return;
      }
      const value = encodeCameraLink(camera);
      if (!value) return;
      const key = `${date.era}:${date.year}:${west}:${value}`;
      if (key === this.lastCameraRequest) return;
      this.lastCameraRequest = key;
      untracked(() => {
        if (this.flight) this.flight.setPose(camera);
        else this.applyMapCamera?.(camera);
      });
    });
    let consumed: ReturnType<typeof this.trip>;
    afterRenderEffect(() => {
      const journey = this.journey();
      const date = this.date();
      const trip = this.trip();
      const guided = this.guidedActive();
      const exploring = this.exploring();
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
      const request =
        !guided && !exploring && trip && consumed !== trip && !compareDates(date, trip.to)
          ? trip
          : undefined;
      if (request || guided || exploring) consumed = trip;
      journey.show(
        date,
        request?.from,
        visible,
        (historical) => this.scenePlaces(historical),
        request?.replay,
      );
    });

    afterRenderEffect(() => {
      const requested = this.exploring();
      const available = this.reliefAvailable();
      const ready = this.reliefReady();
      const engraved = this.engraving();
      const guided = this.guidedActive();
      const cinematic = !!this.caption();
      const diving = this.diving();
      if (!requested) {
        this.flightUnavailableSent = false;
        untracked(() => this.leaveFlight());
        return;
      }
      if (!available || guided || diving) {
        untracked(() => {
          this.leaveFlight();
          if (!this.flightUnavailableSent) {
            this.flightUnavailableSent = true;
            this.exploreUnavailable.emit();
          }
        });
        return;
      }
      if (cinematic) {
        untracked(() => this.skip());
        return;
      }
      if (engraved) {
        // A direct flight URL is an explicit request for perspective, even
        // if an earlier visit used the engraving. Restore that preference on exit.
        this.restoreEngraving = true;
        this.engraving.set(false);
        return;
      }
      // A transient terrain load during an active flight is not context loss.
      if (!ready && !this.flightRunning()) return;
      if (!this.flightRunning()) untracked(() => this.enterFlight());
    });
  }

  protected requestExplore(): void {
    if (this.exploreAvailable()) this.exploreRequested.emit();
  }

  private enterFlight(): void {
    if (!this.zoomer || this.flight) return;
    this.cancelGuidedGlide();
    this.skip();
    this.savedFlightTransform = zoomTransform(this.svg().nativeElement);
    this.flightRunning.set(true);
    // The explicit selected place is the flight target; the ordinary D3
    // pose still belongs to the map and is restored unchanged on return.
    const place = this.places().find((item) => item.slug === this.selected() && item.shown);
    const start = place ? { ...this.mapView, x: place.x, y: place.y } : this.mapView;
    this.flight = new FreeFlightController(
      start,
      (view) => {
        this.view = view;
        this.flightView.set(view);
        this.journey()?.redraw();
      },
      undefined,
      this.cameraRequest(),
    );
  }

  private leaveFlight(): void {
    const saved = this.savedFlightTransform;
    this.savedFlightTransform = undefined;
    if (this.flight) {
      this.releaseFlightPointer();
      this.flight.dispose();
      this.flight = undefined;
      this.flightView.set(undefined);
      this.flightRunning.set(false);
      this.view = this.mapView;
      if (saved) this.restoreMapCamera?.(saved);
      this.journey()?.redraw();
    }
    if (this.restoreEngraving) {
      this.restoreEngraving = false;
      this.engraving.set(true);
    }
  }

  /** Discrete, accessible flight controls; motion stays in the same live renderer. */
  fly(action: FreeFlightAction): void {
    this.flight?.command(action);
  }

  protected flightPointerDown(event: PointerEvent): void {
    if (!this.flight || event.button !== 0 || this.flightPointer) return;
    const surface = event.currentTarget as HTMLElement;
    event.preventDefault();
    surface.focus({ preventScroll: true });
    surface.setPointerCapture(event.pointerId);
    this.flightPointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      surface,
    };
  }

  protected flightPointerMove(event: PointerEvent): void {
    const pointer = this.flightPointer;
    if (!pointer || pointer.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    this.flight?.drag(dx, dy, pointer.surface.clientWidth);
  }

  protected flightPointerEnd(event: PointerEvent): void {
    if (this.flightPointer?.id === event.pointerId) this.releaseFlightPointer();
  }

  private releaseFlightPointer(): void {
    const pointer = this.flightPointer;
    this.flightPointer = undefined;
    if (pointer?.surface.hasPointerCapture(pointer.id))
      pointer.surface.releasePointerCapture(pointer.id);
  }

  protected flightWheel(event: WheelEvent): void {
    if (!this.flight) return;
    event.preventDefault();
    const pixels =
      event.deltaY *
      (event.deltaMode === 1
        ? 16
        : event.deltaMode === 2
          ? this.svg().nativeElement.clientHeight
          : 1);
    this.flight.wheel(pixels);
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
    this.cancelGuidedGlide();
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

  /** Called only for explicit user map gestures or controls, never for
   * programmatic D3 transforms during the guided camera glide. */
  private noteGuidedInteraction(): boolean {
    if (!untracked(this.guidedRoute)) return false;
    this.guidedManual = true;
    this.cancelGuidedGlide();
    this.guidedInteraction.emit();
    return true;
  }

  protected selectGuidedStop(index: number): void {
    const guide = this.guidedRoute();
    if (!guide?.journey.stops[index]) return;
    this.noteGuidedInteraction();
    this.guidedStopSelected.emit(index);
  }

  protected guidedKey(event: KeyboardEvent, index: number): void {
    const guide = this.guidedRoute();
    if (!guide) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.selectGuidedStop(index);
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const next = index + (event.key === 'ArrowRight' ? 1 : -1);
      if (!guide.journey.stops[next]) return;
      this.guidedKeyboardFocus = next;
      this.selectGuidedStop(next);
    }
  }

  protected selectPlaceAtPointer(event: MouseEvent, slug: string): void {
    this.selectPlace(nearestPlaceAtPointer(this.layer().nativeElement, event, slug));
  }

  protected selectPlace(slug: string): void {
    const guide = this.guidedRoute();
    if (!guide) {
      this.placeSelect.emit(slug);
      return;
    }
    // Contextual map marks remain visible, but only the route's own stop
    // selection can navigate while the guided player is open.
    const matching = guide.journey.stops
      .map((stop, index) => ({ stop, index }))
      .filter(({ stop }) => stop.placeSlug === slug)
      .sort((a, b) => Math.abs(a.index - guide.stopIndex) - Math.abs(b.index - guide.stopIndex));
    if (matching.length) this.selectGuidedStop(matching[0].index);
    else this.noteGuidedInteraction();
  }

  private cancelGuidedGlide(): void {
    this.guidedGeneration++;
    cancelAnimationFrame(this.guidedFrame);
    this.guidedFrame = 0;
  }

  /** Separate from the cinematic / 3D approach glide. Interpolate the map
   * center in world coordinates and scale logarithmically, constraining
   * every frame so even a long jump cannot pan past the atlas bounds. */
  private glideGuided(
    svg: SVGSVGElement,
    zoomer: ZoomBehavior<SVGSVGElement, unknown>,
    to: ZoomTransform,
    duration: number,
  ): void {
    this.cancelGuidedGlide();
    const generation = this.guidedGeneration;
    const from = zoomTransform(svg);
    const selection = select(svg);
    if (!duration || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      selection.call(zoomer.transform, to);
      return;
    }
    if (from.x === to.x && from.y === to.y && from.k === to.k) return;
    const extent = zoomer.extent().call(svg, undefined);
    const [[left, top], [right, bottom]] = extent;
    const center: [number, number] = [(left + right) / 2, (top + bottom) / 2];
    const start = from.invert(center);
    const target = to.invert(center);
    const began = performance.now();
    const step = (now: number) => {
      if (generation !== this.guidedGeneration || !svg.isConnected || this.zoomer !== zoomer)
        return;
      const t = Math.max(0, Math.min(1, (now - began) / duration));
      const e = t * t * (3 - 2 * t);
      const k = from.k * Math.pow(to.k / from.k, e);
      const x = start[0] + (target[0] - start[0]) * e;
      const y = start[1] + (target[1] - start[1]) * e;
      const frame =
        t === 1
          ? to
          : zoomer.constrain()(
              zoomIdentity.translate(center[0], center[1]).scale(k).translate(-x, -y),
              extent,
              zoomer.translateExtent(),
            );
      selection.call(zoomer.transform, frame);
      this.guidedFrame = t < 1 ? requestAnimationFrame(step) : 0;
    };
    this.guidedFrame = requestAnimationFrame(step);
  }

  protected mapKey(event: KeyboardEvent): void {
    const svg = this.svg().nativeElement;
    const zoomer = this.zoomer;
    // Descendant marker keys, input fields, browser shortcuts and the 3D
    // flight surface all retain their existing, separate keyboard behavior.
    if (
      event.target !== svg ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      this.caption() ||
      this.flightActive() ||
      !zoomer
    )
      return;
    const action = mapKeyboardAction(event.key);
    if (!action) return;
    event.preventDefault();
    if (action.kind === 'zoom') {
      this.zoomBy(action.factor);
      return;
    }
    this.noteGuidedInteraction();
    this.skip();
    const [[left, top], [right, bottom]] = zoomer.extent().call(svg, undefined);
    const scale = zoomTransform(svg).k;
    // translateBy moves map content, opposite to the intended camera direction.
    select(svg).call(
      zoomer.translateBy,
      -((right - left) * action.x) / scale,
      -((bottom - top) * action.y) / scale,
    );
  }

  protected zoomBy(factor: number): void {
    this.noteGuidedInteraction();
    this.skip();
    if (this.zoomer) select(this.svg().nativeElement).call(this.zoomer.scaleBy, factor);
  }
}
