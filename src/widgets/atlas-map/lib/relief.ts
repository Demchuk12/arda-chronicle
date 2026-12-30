import { riverChannel } from './river-channel';
import { canopyLight, canopySize } from './canopy';
import type {
  Field,
  TerrainBakeRequest,
  TerrainWindow,
  TerrainWorkerRequest,
  TerrainWorkerResponse,
} from './terrain-field';
import { TerrainQueue, type TerrainPriority } from './terrain-queue';
import {
  coversLocalTerrain,
  localTerrainTarget,
  LocalTerrainRequest,
} from './local-terrain-request';
import { FrameBudget } from './frame-budget';
import { compactLocalStage } from './local-stage-budget';
import {
  localStageWindow,
  localSceneForTransition,
  OptionalLocalStage,
  type LocalSceneId,
} from './local-mordor/transition';
import type { LocalStage } from './local-cinematic-stage';
import { terrainNoise, terrainNoiseSize } from './terrain-noise';
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DataTexture,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  RedFormat,
  RGFormat,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  TextureLoader,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three';
import {
  WORLD,
  TRANSITIONS,
  type Atlas,
  type CameraKeyframe,
  type GeographyState,
  type WorldTransition,
  existsAt,
} from '@entities/atlas';
import { atmosphere } from './atmosphere';
import { helcaraxeWeight } from './helcaraxe-ice';
import { geographyPhase } from './geography-act';
import { skyFragment } from './sky';
import { cinematicLens } from './cinematic-lens';
import { clampExplorationView, explorationLens } from './exploration-lens';
import { groundVertex, groundFragment, objectFragment, objectVertex } from './landscape';
import { createPlumes, TREE_FEET, type Leaf } from './plumes';
import { raiseLamp } from './lamps';
import { LAMP_HEIGHT } from './elder-motion';
import { createBaradDurFall } from './barad-dur-fall';
import {
  beleriandSurface,
  STATE_DATES,
  terrainKey,
  transitionTerrainKeys,
  type TerrainState,
} from './state-dates';
import { isNightAtlasTheme, type ArdaDate } from '@shared/lib';
import { growTree, LAURELIN, paintFoliage, TELPERION } from './two-trees';
import { broadleaf, conifer, plantTrees } from './woodland';

function noiseTexture() {
  const side = terrainNoiseSize;
  const data = terrainNoise();
  const texture = new DataTexture(data, side, side);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function instances(
  shape: BufferGeometry,
  positions: number[],
  kind: number,
  material: ShaderMaterial,
) {
  const geometry = new InstancedBufferGeometry();
  geometry.index = shape.index;
  geometry.setAttribute('position', shape.attributes['position']);
  geometry.setAttribute('normal', shape.attributes['normal']);
  if (shape.attributes['uv']) geometry.setAttribute('uv', shape.attributes['uv']);
  geometry.setAttribute('anchor', new InstancedBufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute(
    'kind',
    new InstancedBufferAttribute(new Float32Array(positions.length / 3).fill(kind), 1),
  );
  geometry.instanceCount = positions.length / 3;
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

/** Places without roofs, and the Dark Tower, which has a model of its own. */
const OPEN_LAND = new Set([
  'shire',
  'dimrill-dale',
  'lorien',
  'gladden-fields-vale',
  'celebrant-field',
  'fangorn',
  'fords-of-isen',
  'orodruin',
  'barad-dur',
  'erebor',
  'iron-hills',
  'woodland-realm',
  // Amon Lanc is one geographical site, including its pre-shadow and ruined states.
  'dol-guldur',
  'forest-gate',
  'enchanted-ferry',
  'meneltarma',
  'dagorlad',
]);

/** Ground seen from close by in a scene, drawn from its own detailed field. */
const STAGES: Partial<Record<GeographyState, TerrainWindow>> = {
  beleriand: { x: -1440, y: 430, width: 640, height: 640 },
  remnants: { x: -470, y: -60, width: 1000, height: 1000 },
  numenor: { x: -815, y: 425, width: 700, height: 700 },
  exile: { x: -815, y: 425, width: 700, height: 700 },
  renewed: { x: 1290, y: 590, width: 680, height: 680 },
};

/** Local history has its own detail field, not the similarly dated global Exile chapter. */
function stageRegion(event: WorldTransition): TerrainWindow | undefined {
  return event.localScene ? { x: 1390, y: 75, width: 330, height: 330 } : STAGES[event.to];
}

/** These island landmarks stay in the cinematic scene until the flood reaches them. */
const NUMENOREAN_CITIES = new Set(['armenelos', 'romenna', 'andunie']);

export function createRelief(
  canvas: HTMLCanvasElement,
  atlas: Atlas,
  fail: () => void,
  refresh: () => void,
) {
  const terrainAtlas = { ...atlas, rivers: atlas.rivers.map(riverChannel) };
  const compact = canvas.clientWidth < 720;
  const renderer = new WebGLRenderer({ canvas, alpha: false, antialias: true });
  const gl = renderer.getContext();
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const software =
    debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  renderer.debug.onShaderError = (_gl, _program, vertex, fragment) => {
    console.error(_gl.getShaderInfoLog(vertex), _gl.getShaderInfoLog(fragment));
    queueMicrotask(fail);
  };
  const atlasCamera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 16000);
  const sceneCamera = new PerspectiveCamera(45, 1, 0.8, 16000);
  let camera: OrthographicCamera | PerspectiveCamera = atlasCamera;
  const scene = new Scene();
  const noiseMap = noiseTexture();
  const canopyTexture = new DataTexture(canopyLight(), canopySize, canopySize, RGBAFormat);
  canopyTexture.wrapS = canopyTexture.wrapT = RepeatWrapping;
  canopyTexture.magFilter = LinearFilter;
  canopyTexture.minFilter = LinearMipmapLinearFilter;
  canopyTexture.generateMipmaps = true;
  canopyTexture.needsUpdate = true;
  const terrainBase = new URL('terrain/', document.baseURI).href;
  const worker = new Worker(new URL('./terrain.worker', import.meta.url), { type: 'module' });
  worker.postMessage({
    kind: 'init',
    atlas: terrainAtlas,
    terrainBase,
  } satisfies TerrainWorkerRequest);
  type Bake = TerrainBakeRequest & {
    readonly purpose: 'global' | 'stage' | 'local';
    readonly revision?: number;
  };
  const queue = new TerrainQueue<Bake>((id, { state, width, region, stage }) => {
    worker.postMessage({
      kind: 'bake',
      id,
      request: { state, width, region, stage },
    } satisfies TerrainWorkerRequest);
  });
  const fields = new Map<TerrainState, DataTexture>();
  const pending = new Map<
    TerrainState,
    {
      id: number;
      promise: Promise<DataTexture>;
      resolve: (value: DataTexture) => void;
      reject: (error: Error) => void;
    }
  >();
  const touched = new Map<TerrainState, number>();
  let serial = 0;
  const floods = new Map<DataTexture, DataTexture>();
  let disposed = false;
  let local: Field['region'];
  let localState: TerrainState | undefined;
  const localRequest = new LocalTerrainRequest();
  const lights = new Map<DataTexture, DataTexture>();
  let localTexture: DataTexture | undefined;
  let tileTimer = 0;
  // Detailed ground of the scene in play, one window for both of its ends.
  let stage: GeographyState | undefined;
  let stageRevision = 0;
  let stageTimer: number | undefined;
  let stageOpened: number | undefined;
  const stageFields = new Map<TerrainState, DataTexture>();

  function releaseField(texture: DataTexture) {
    lights.get(texture)?.dispose();
    lights.delete(texture);
    floods.get(texture)?.dispose();
    floods.delete(texture);
    texture.dispose();
  }

  function clearStage() {
    if (!stage) return;
    stageRevision++;
    clearTimeout(stageTimer);
    stageTimer = undefined;
    queue.discardQueued((job) => job.purpose === 'stage');
    for (const texture of stageFields.values()) releaseField(texture);
    stageFields.clear();
    stage = undefined;
    stageOpened = undefined;
  }

  function clearLocalRequest() {
    clearTimeout(tileTimer);
    queue.discardQueued((job) => job.purpose === 'local');
    localRequest.clear();
  }

  function rejectPending(error: Error) {
    for (const task of pending.values()) task.reject(error);
    pending.clear();
  }

  const workerFailed = (event: Event) => {
    event.preventDefault();
    if (disposed) return;
    queue.stop();
    rejectPending(new Error('Terrain worker unavailable.'));
    fail();
  };
  worker.onerror = workerFailed;
  worker.onmessageerror = workerFailed;

  worker.onmessage = ({ data }: { data: TerrainWorkerResponse }) => {
    const job = queue.active(data.id);
    if (!job || disposed) return;
    let fatal = false;
    try {
      if ('error' in data) {
        // Optional detailed tiles may fail. The already available overview remains valid.
        if (job.purpose === 'global') {
          pending.get(job.state)?.reject(new Error(data.error));
          pending.delete(job.state);
          fatal = true;
        } else if (
          job.purpose === 'stage' &&
          job.stage === stage &&
          job.revision === stageRevision
        ) {
          // A fine scene with only one endpoint is not useful. Continue with the overview,
          // and do not retry the same missing detail on every animation frame.
          stageRevision++;
          queue.discardQueued((job) => job.purpose === 'stage');
          for (const texture of stageFields.values()) releaseField(texture);
          stageFields.clear();
          stageOpened = undefined;
        } else if (job.purpose === 'local' && localRequest.accepts(data.id)) {
          localRequest.clear();
        }
        return;
      }
      const result = data.field;
      // Do not even allocate a texture for a response belonging to a cancelled scene/view.
      if (
        (job.purpose === 'stage' && (result.stage !== stage || job.revision !== stageRevision)) ||
        (job.purpose === 'local' && !localRequest.accepts(data.id))
      )
        return;
      const field = new DataTexture(result.pixels, result.width, result.height);
      field.magFilter = field.minFilter = LinearFilter;
      field.needsUpdate = true;
      const light = new DataTexture(result.light, result.width, result.height, RGFormat);
      light.magFilter = light.minFilter = LinearFilter;
      light.unpackAlignment = 1;
      light.needsUpdate = true;
      if (result.arrival) {
        const flood = new DataTexture(result.arrival, result.width, result.height, RedFormat);
        flood.magFilter = flood.minFilter = LinearFilter;
        flood.unpackAlignment = 1;
        flood.needsUpdate = true;
        floods.set(field, flood);
      }
      lights.set(field, light);
      if (job.purpose === 'stage') {
        stageFields.set(result.state, field);
        return;
      }
      if (job.purpose === 'local') {
        if (localTexture) releaseField(localTexture);
        localTexture = field;
        localState = result.state;
        local = result.region;
        localRequest.clear();
        refresh();
        return;
      }
      fields.set(result.state, field);
      pending.get(result.state)?.resolve(field);
      pending.delete(result.state);
    } finally {
      if (fatal) {
        queue.stop();
        rejectPending(new Error('The world terrain could not be generated.'));
        fail();
      } else {
        queue.finish(data.id);
      }
    }
  };

  let localSceneId: LocalSceneId | undefined;
  let renderedLocal: LocalSceneId | undefined;
  const localScene = new OptionalLocalStage<LocalStage>((state) => {
    if (state === 'idle') delete canvas.dataset['cinematicStageState'];
    else canvas.dataset['cinematicStageState'] = state;
  });
  const clearLocalScene = () => {
    localSceneId = undefined;
    localScene.cancel();
    delete canvas.dataset['cinematicStage'];
  };
  function prepareLocalScene(id: LocalSceneId) {
    renderedLocal = undefined;
    localSceneId = id;
    localScene.prepare(
      async (current) => {
        const create =
          id === 'lamps-local'
            ? (await import('./local-lamps/stage')).createLampsStage
            : id === 'two-trees-local'
              ? (await import('./local-trees/stage')).createValinorStage
              : id === 'wrath-local'
                ? (await import('./local-wrath/stage')).createWrathStage
                : id === 'numenor-rise-local'
                  ? (await import('./local-numenor-rise/stage')).createRiseStage
                  : id === 'numenor-local'
                    ? (await import('./local-numenor/stage')).createNumenorStage
                    : id === 'smaug-local'
                      ? (await import('./local-smaug/stage')).createSmaugStage
                      : id === 'five-armies-local'
                        ? (await import('./local-five-armies/stage')).createFiveArmiesStage
                        : (await import('./local-mordor/stage')).createMordorStage;
        // A skip, reverse trip or route replacement can arrive during chunk loading.
        if (!current() || disposed) return;
        return create(compactLocalStage(canvas, !!software));
      },
      (asset) =>
        asset.warm(renderer, Math.max(1, canvas.clientWidth) / Math.max(1, canvas.clientHeight)),
    );
  }

  /** Start optional fine scenery during overview loading, without delaying playback. */
  function prepare(event: WorldTransition) {
    if (stage === event.to) return;
    clearStage();
    clearLocalRequest();
    stage = event.to;
    const sceneId = localSceneForTransition(event);
    if (sceneId) prepareLocalScene(sceneId);
    else clearLocalScene();
    const keys = transitionTerrainKeys(event);
    const endpoints = new Set([keys.from, keys.to]);
    const cached = Array.from(endpoints).every((state) => fields.has(state));
    if (!cached) warmFlight();
    else {
      // If there is no terrain wait to overlap, let the first actual picture own compilation.
      clearTimeout(warmUp);
      warmUp = undefined;
    }
    const region = stageRegion(event);
    if (!region) return;
    const revision = stageRevision;
    // Let synchronous next-chapter requests enter the scheduler first, and give an already
    // warm scene a frame to paint before constructing optional woods and detailed ground.
    stageTimer = window.setTimeout(
      () => {
        stageTimer = undefined;
        if (disposed || stage !== event.to || revision !== stageRevision) return;
        for (const state of endpoints)
          queue.request(
            {
              purpose: 'stage',
              state,
              stage,
              revision,
              width: compact ? 1152 : 1536,
              region,
            },
            'stage',
          );
        if (!event.localScene) ensureGrove(event.to);
      },
      cached ? 180 : 0,
    );
  }

  /** A skip or a replacement journey drops queued optional scenery immediately. The single
   * already-running bake may finish, but its stale response never becomes a GPU texture. */
  function cancelPreparation() {
    renderedLocal = undefined;
    clearLocalScene();
    clearStage();
    clearLocalRequest();
    // The next chapter can request these again if needed. Keep visible (including
    // promoted) requests intact because a caller may already be waiting for them.
    for (const job of queue.discardQueued(
      (job, priority) => job.purpose === 'global' && priority === 'lookahead',
    )) {
      pending.get(job.state)?.reject(new Error('Future terrain preparation cancelled.'));
      pending.delete(job.state);
    }
    clearTimeout(warmUp);
    warmUp = undefined;
  }

  function openStage(event: WorldTransition, visualTime: number) {
    const keys = transitionTerrainKeys(event);
    const from = stage === event.to ? stageFields.get(keys.from) : undefined;
    const to = stage === event.to ? stageFields.get(keys.to) : undefined;
    const region = stageRegion(event);
    if (!from || !to || !region) {
      stageOpened = undefined;
      return;
    }
    stageOpened ??= visualTime;
    uniforms.localMap.value = from;
    uniforms.localNext.value = to;
    uniforms.localLight.value = lights.get(from) ?? null;
    uniforms.localNextLight.value = lights.get(to) ?? null;
    uniforms.localBounds.value.set(region.x, region.y, region.width, region.height);
    uniforms.localWeight.value = Math.max(0, Math.min(1, (visualTime - stageOpened) / 0.6));
  }

  function load(
    state: TerrainState,
    priority: Extract<TerrainPriority, 'visible' | 'lookahead'> = 'visible',
  ): Promise<DataTexture> {
    if (disposed) return Promise.reject(new Error('Terrain renderer disposed.'));
    const key = terrainKey(state);
    touched.set(key, ++serial);
    const cached = fields.get(key);
    if (cached) return Promise.resolve(cached);
    const task = pending.get(key);
    if (task) {
      queue.promote(task.id, priority);
      return task.promise;
    }
    let resolve!: (value: DataTexture) => void;
    let reject!: (error: Error) => void;
    const promise = new Promise<DataTexture>((yes, no) => {
      resolve = yes;
      reject = no;
    });
    const id = queue.request(
      { purpose: 'global', state: key, width: compact ? 1536 : 2304 },
      priority,
    );
    pending.set(key, { id, promise, resolve, reject });
    return promise;
  }

  /** Called at a chapter boundary when the caller has released its obsolete endpoints.
   * Keep a small recent cache for backtracking without retaining every historic terrain. */
  function trim(keep: readonly TerrainState[]) {
    const protectedStates = new Set(keep.map((state) => terrainKey(state)));
    const limit = Math.max(protectedStates.size, compact ? 2 : 3);
    const spare = Array.from(fields.keys())
      .filter((state) => !protectedStates.has(state))
      .sort((a, b) => (touched.get(a) ?? 0) - (touched.get(b) ?? 0));
    for (const state of spare) {
      if (fields.size <= limit) break;
      releaseField(fields.get(state)!);
      fields.delete(state);
      touched.delete(state);
    }
  }
  const mistyReady = { value: 0 };
  // The global terrain remains available when the optional regional tile is offline.
  const misty = new TextureLoader().load('terrain/misty.png', () => {
    if (disposed) return;
    mistyReady.value = 1;
    refresh();
  });
  misty.flipY = false;
  const downsReady = { value: 0 };
  // Worn downland under the plains. They stay smooth until it arrives.
  const downs = new TextureLoader().load('terrain/downs.png', () => {
    if (disposed) return;
    downsReady.value = 1;
    refresh();
  });
  downs.flipY = false;
  downs.wrapS = downs.wrapT = RepeatWrapping;
  const uniforms = {
    downsReady,
    downsMap: { value: downs },
    mistyReady,
    mistyMap: { value: misty },
    floodMap: { value: null as DataTexture | null },
    localBounds: { value: new Vector4(0, 0, 0, 0) },
    localMap: { value: null as DataTexture | null },
    localLight: { value: null as DataTexture | null },
    localNext: { value: null as DataTexture | null },
    localNextLight: { value: null as DataTexture | null },
    localWeight: { value: 1 },
    previousLight: { value: null as DataTexture | null },
    nextLight: { value: null as DataTexture | null },
    previousMap: { value: null as DataTexture | null },
    nextMap: { value: null as DataTexture | null },
    bounds: { value: new Vector4(WORLD.x, WORLD.y, WORLD.width, WORLD.height) },
    centre: { value: new Vector2() },
    extent: { value: new Vector2() },
    // A perspective terrain grid follows camera rays for near-ground detail;
    // an all-zero lens restores the original orthographic grid.
    flightLens: { value: new Vector4() },
    flightDepth: { value: new Vector2() },
    flightAzimuth: { value: new Vector3(0, 0, 1) },
    skyLine: { value: 1 },
    frameResolution: { value: new Vector2(1, 1) },
    noiseMap: { value: noiseMap },
    crownMap: { value: canopyTexture },
    time: { value: 0 },
    phase: { value: 0 },
    overviewClarity: { value: 0 },
    storm: { value: 0 },
    lamps: { value: 0 },
    shadow: { value: 0 },
    trees: { value: 0 },
    eruption: { value: 0 },
    volcanicActivity: { value: 0 },
    night: { value: 0 },
    helcaraxePresence: { value: 0 },
    renewal: { value: 0 },
    tilt: { value: 0 },
    meres: { value: 0 },
    beleriandScorched: { value: 0 },
    hillOfSlain: { value: 0 },
    ivrinDefiled: { value: 0 },
    tilled: { value: new Vector3() },
    eventId: { value: 0 },
    beacons: { value: new Vector2() },
    strike: { value: new Vector2() },
    globe: { value: new Vector3() },
    flash: { value: 0 },
    veil: { value: 0 },
  };
  const ground = new ShaderMaterial({
    uniforms,
    vertexShader: groundVertex,
    fragmentShader: groundFragment,
    defines: { RESTING: '' },
  });
  const flyingGround = new ShaderMaterial({
    uniforms,
    vertexShader: groundVertex,
    fragmentShader: groundFragment,
  });
  const detail = new ShaderMaterial({
    uniforms,
    vertexShader: objectVertex,
    fragmentShader: objectFragment,
  });
  // Rows matter most in a tilted portrait view, where they draw the mountain skyline.
  const upright = canvas.clientHeight > canvas.clientWidth;
  const plain = (across: number, down: number) =>
    software
      ? new PlaneGeometry(1, 1, 100, 72)
      : new PlaneGeometry(1, 1, upright ? down : across, upright ? across : down);
  // Every vertex runs the whole terrain function. The dense mesh is for flights only.
  const planarPlain = new PlaneGeometry(1, 1);
  const restingPlain = compact ? plain(144, 104) : plain(260, 180);
  const flyingPlain = compact ? plain(290, 190) : plain(380, 270);
  const terrain = new Mesh(restingPlain, ground);
  terrain.frustumCulled = false;
  terrain.renderOrder = -1;
  scene.add(terrain);
  const objects = new Group();
  // Woods show only in flight, so each scene plants the ones around its own stage.
  const groves = new Map<GeographyState, Group>();
  const perPoint = software ? 16 : compact ? 46 : 70;
  function ensureGrove(state: GeographyState) {
    const window = STAGES[state];
    if (!window || groves.has(state)) return;
    const trees = plantTrees(
      atlas.forests.filter((forest) => existsAt(forest.exists, STATE_DATES[state])),
      perPoint,
      window,
      // The camera comes closest to the Two Trees.
      state === 'beleriand' ? 1.7 : 1,
    );
    const grove = new Group().add(
      instances(broadleaf(), trees.broad, 0, detail),
      instances(conifer(), trees.needle, 7, detail),
    );
    grove.visible = false;
    groves.set(state, grove);
    objects.add(grove);
  }
  const lampModels = new Group();
  objects.add(lampModels);
  for (const [which, y] of [
    ['illuin', 140],
    ['ormal', 1490],
  ] as const) {
    const lamp = raiseLamp(which);
    lampModels.add(
      instances(lamp.foundation, [400, y, LAMP_HEIGHT], 11, detail),
      instances(lamp.sections[0], [400, y, LAMP_HEIGHT], 3, detail),
      instances(lamp.sections[1], [400, y, LAMP_HEIGHT], 9, detail),
      instances(lamp.sections[2], [400, y, LAMP_HEIGHT], 10, detail),
      instances(lamp.vessel, [400, y, LAMP_HEIGHT], 4, detail),
    );
  }
  const leaves: Leaf[] = [];
  const treeModels = new Group();
  objects.add(treeModels);
  for (const [i, [habit, height]] of (
    [
      [TELPERION, 66],
      [LAURELIN, 60],
    ] as const
  ).entries()) {
    const tree = growTree(habit, software ? 420 : compact ? 760 : 1100);
    treeModels.add(instances(tree.wood, [...TREE_FEET[i], height], 5, detail));
    for (const { at, shade } of tree.leaves)
      leaves.push({ at: [at[0] * height, -at[2] * height, at[1] * height], shade, tree: i });
  }
  const foliage = new CanvasTexture(paintFoliage());
  foliage.premultiplyAlpha = true;
  foliage.anisotropy = 4;
  const plumes = createPlumes(
    { ...uniforms, foliage: { value: foliage } },
    leaves,
    software ? 230 : compact ? 320 : 460,
  );
  scene.add(plumes);
  // A terraced masonry miniature, fractured in the shader by the event's phase.
  const tower = createBaradDurFall(uniforms);
  objects.add(tower);
  const settlement = (x: number, y: number, scale = 1) => {
    const homes: number[] = [];
    const towers: number[] = [];
    for (let i = 0; i < 34; i++) {
      const angle = i * 2.4;
      const radius = 1.05 * scale * Math.sqrt(i + 0.6);
      const home = [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
      if (i % 9 === 2) towers.push(...home, scale * (2.6 + (i % 4) * 0.5));
      else homes.push(...home, scale * (0.7 + ((i * 7) % 5) * 0.16));
    }
    const group = new Group();
    group.add(
      instances(new BoxGeometry(0.72, 0.9, 0.95).translate(0, 0.45, 0), homes, 1, detail),
      instances(new CylinderGeometry(0.1, 0.13, 1, 7).translate(0, 0.5, 0), towers, 1, detail),
    );
    objects.add(group);
    return group;
  };
  const towns = atlas.places
    .filter(
      (place) =>
        !place.selectedOnly && !OPEN_LAND.has(place.slug) && !NUMENOREAN_CITIES.has(place.slug),
    )
    .map((place) => ({ mesh: settlement(place.x, place.y), slug: place.slug }));
  // Reuse the actual atlas coordinates, including the corrected harbours.
  const island = atlas.places
    .filter((place) => NUMENOREAN_CITIES.has(place.slug))
    .map((place) => ({ mesh: settlement(place.x, place.y, 1.7), slug: place.slug }));
  scene.add(objects);
  // Night sky behind the globe of the changed world.
  const sky = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      vertexShader:
        'varying vec2 at; void main(){ at=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 at;
        float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        void main(){
          vec2 cell=gl_FragCoord.xy/9., id=floor(cell);
          vec2 offset=fract(cell)-.2-.6*vec2(hash(id),hash(id+7.));
          float star=step(.955,hash(id+3.))*exp(-dot(offset,offset)*mix(90.,28.,hash(id+5.)));
          gl_FragColor=vec4(vec3(.012,.018,.040)+vec3(.80,.86,1.)*star,1.);
        }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -2;
  sky.visible = false;
  scene.add(sky);
  // The distant ground fades into this sky at the top of the low-angle scenes.
  // The curved-world chapter retains its independent star field.
  const horizon = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: {
        storm: uniforms.storm,
        night: uniforms.night,
        veil: uniforms.veil,
        flash: uniforms.flash,
        time: uniforms.time,
        eventId: uniforms.eventId,
        noiseMap: uniforms.noiseMap,
        centre: uniforms.centre,
        flightLens: uniforms.flightLens,
        flightAzimuth: uniforms.flightAzimuth,
        skyLine: uniforms.skyLine,
      },
      depthTest: false,
      depthWrite: false,
      vertexShader:
        'varying vec2 at; void main(){ at=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: skyFragment,
    }),
  );
  horizon.frustumCulled = false;
  horizon.renderOrder = -3;
  horizon.visible = false;
  scene.add(horizon);
  const dark = matchMedia('(prefers-color-scheme: dark)');
  // Compiled ahead of the first flight, which would otherwise freeze for a moment.
  const rehearsal = new Mesh(flyingPlain, flyingGround);
  let warmUp: number | undefined;
  let warmed = false;
  function warmFlight(delay = 0) {
    if (disposed || warmed) return;
    clearTimeout(warmUp);
    warmUp = window.setTimeout(() => {
      warmUp = undefined;
      if (disposed || warmed) return;
      warmed = true;
      // The asynchronous driver compilation overlaps terrain preparation. If the driver
      // cannot warm a program, the normal first render still owns error handling.
      try {
        void renderer.compileAsync(rehearsal, camera, scene).catch(() => undefined);
      } catch {
        // A driver can throw before compileAsync returns; the real draw owns the fallback.
      }
    }, delay);
  }
  // Adapt only animated scenes; the resting atlas stays crisp after a demanding shot.
  const frameBudget = new FrameBudget(compact ? 0.55 : 0.65);
  function resize(flying: boolean) {
    const ratio =
      software && flying
        ? 0.72
        : (flying ? frameBudget.sharpness : 1) *
          Math.min(
            Math.max(devicePixelRatio, software ? 1.25 : 1.6),
            2,
            Math.sqrt(6500000 / Math.max(1, canvas.clientWidth * canvas.clientHeight)),
          );
    const w = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const h = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    uniforms.frameResolution.value.set(canvas.width, canvas.height);
    return w / h;
  }
  let previousView: CameraKeyframe | undefined;
  let lastCinematic = false;
  let lastLocal: DataTexture | undefined;
  let lastState: TerrainState | undefined;
  // Use the CSS surface dimensions so adaptive framebuffer rounding does not
  // repeatedly invalidate an otherwise stationary camera.
  let lastSurfaceWidth = 0;
  let lastSurfaceHeight = 0;
  function refine(view: CameraKeyframe, height: number, state: TerrainState) {
    const viewport = { x: view.x, y: view.y, span: view.span, height, state };
    const target = localTerrainTarget(viewport);
    // A distant pan, zoom change, resize or state change may make an already
    // posted tile obsolete. Drop queued work and reject the stale response
    // before any texture allocation; let the active worker finish on its own.
    if (localRequest.staleFor(viewport, target)) clearLocalRequest();
    if (!target) return;
    const active = localState === state;
    if (local && active && localTexture) {
      uniforms.localMap.value = localTexture;
      uniforms.localLight.value = lights.get(localTexture) ?? null;
      uniforms.localNext.value = localTexture;
      uniforms.localNextLight.value = uniforms.localLight.value;
      uniforms.localWeight.value = 1;
      uniforms.localBounds.value.set(local.x, local.y, local.width, local.height);
    }
    if (
      localRequest.pending ||
      (local && active && coversLocalTerrain({ state, region: local }, viewport, target))
    )
      return;
    tileTimer = window.setTimeout(() => {
      const id = queue.request(
        { purpose: 'local', state, width: compact ? 896 : 1344, region: target.region },
        'local',
      );
      localRequest.start(id, target);
    }, 320);
  }
  function draw(
    view: CameraKeyframe,
    from: GeographyState,
    to: GeographyState,
    phase: number,
    event: WorldTransition | undefined,
    time: number,
    visible: ReadonlySet<string>,
    date: ArdaDate,
    veil = 0,
  ) {
    if (disposed) return;
    // The local narrative shares its previous/next terrain. Only the six
    // original world chapters have cataclysm shader IDs and global effects.
    const worldEvent = event?.localScene ? undefined : event;
    // Free exploration has its own explicit camera mode and no event or stage.
    const exploring = !event && view.explore === true;
    if (exploring) view = clampExplorationView(view);
    const currentTerrain = terrainKey(from, date);
    uniforms.eventId.value = worldEvent ? TRANSITIONS.indexOf(worldEvent) + 1 : 0;
    // Calm archival flights use the resting geographical material, but their moving camera
    // and cloud cuts still need the animation budget. Ordinary map/plan views have zero tilt.
    const cinematic = !!event || view.tilt > 0.0001 || veil > 0.001;
    if (cinematic && !software) frameBudget.observe(performance.now());
    else if (!cinematic) frameBudget.idle();
    if (event || exploring) {
      // The regular renderer now has the cinematic program; a queued rehearsal is redundant.
      warmed = true;
      clearTimeout(warmUp);
      warmUp = undefined;
    } else if (!cinematic && !software && !warmUp && !warmed) warmFlight(900);
    // A level orthographic map sees only XY; terrain elevation affects depth,
    // not projected coordinates or the fragment shader's world-coordinate relief.
    // The Lamps and Trees still render depth-tested monuments/plumes overhead,
    // while archival tilts and flights genuinely need displaced terrain.
    const planar =
      !cinematic && !exploring && view.tilt === 0 && from !== 'lamps' && from !== 'trees';
    terrain.geometry = event || exploring ? flyingPlain : planar ? planarPlain : restingPlain;
    terrain.material = event || exploring ? flyingGround : ground;
    const aspect = resize(cinematic);
    delete canvas.dataset['cinematicStage'];
    delete canvas.dataset['geographyPhase'];
    // Only prepare() for a forward chapter can arm this optional scene.
    // Archival/reduced-motion draws have no event and cannot enter it.
    const sceneId = localSceneForTransition(event);
    const cutWindow = localStageWindow(sceneId);
    if (!sceneId || localSceneId !== sceneId || phase > cutWindow.clear) {
      if (localScene.state !== 'idle') clearLocalScene();
    }
    const chapterScene =
      sceneId && sceneId === localSceneId ? localScene.frame(phase, cutWindow) : undefined;
    if (chapterScene?.local) {
      try {
        chapterScene.asset.draw(renderer, phase, time, aspect);
        chapterScene.asset.veil(renderer, Math.max(veil, chapterScene.veil), time);
        canvas.dataset['cinematicStage'] = sceneId;
        renderedLocal = sceneId;
        // Only a genuinely revealed stage can drive the local story caption.
        return Math.max(veil, chapterScene.veil) < 0.15 ? ('local' as const) : undefined;
      } catch {
        // The global atlas already has both endpoint fields. A failed optional
        // shader or draw must not strand the historical journey.
        renderedLocal = undefined;
        localScene.abandon();
      }
    }
    const geographyVisible = phase >= cutWindow.clear;
    const geographyAct =
      !!worldEvent && renderedLocal === sceneId && !!sceneId && phase >= cutWindow.exit;
    if (event && geographyAct) {
      phase = geographyPhase(event, phase);
      canvas.dataset['geographyPhase'] = phase.toFixed(4);
    }
    const width = view.span,
      height = width / aspect;
    const tilt = view.tilt;
    if (
      event ||
      view !== previousView ||
      cinematic !== lastCinematic ||
      lastLocal !== localTexture ||
      currentTerrain !== lastState ||
      canvas.clientWidth !== lastSurfaceWidth ||
      canvas.clientHeight !== lastSurfaceHeight
    ) {
      previousView = view;
      lastCinematic = cinematic;
      lastLocal = localTexture;
      lastState = currentTerrain;
      lastSurfaceWidth = canvas.clientWidth;
      lastSurfaceHeight = canvas.clientHeight;
      clearTimeout(tileTimer);
      uniforms.localBounds.value.set(0, 0, 0, 0);
      uniforms.localMap.value = null;
      uniforms.localLight.value = null;
      uniforms.localNext.value = null;
      uniforms.localNextLight.value = null;
      if (event) openStage(event, time);
      else {
        clearStage();
        if (cinematic && !exploring) {
          clearLocalRequest();
        } else {
          // A square tile around the target retains nearby detail as bearing changes.
          refine(view, exploring ? Math.max(width, height) * 1.4 : height, currentTerrain);
        }
      }
    }
    const sceneAir = atmosphere(from, event ? to : from, phase, geographyAct);
    const lens =
      sceneAir.globe > 0
        ? undefined
        : exploring
          ? explorationLens(view, aspect)
          : cinematicLens(view, aspect, worldEvent, phase);
    if (lens) {
      camera = sceneCamera;
      sceneCamera.fov = lens.fov;
      sceneCamera.aspect = aspect;
      sceneCamera.near = lens.near;
      sceneCamera.far = lens.far;
      sceneCamera.position.set(lens.eyeX, -lens.eyeY, lens.eyeZ);
      uniforms.flightLens.value.set(lens.eyeY, lens.eyeZ, lens.tanVertical, lens.tanHorizontal);
      uniforms.flightDepth.value.set(lens.distance, lens.terrainFar);
      uniforms.flightAzimuth.value.set(lens.eyeX, lens.sinBearing, lens.cosBearing);
      // Match the atmospheric horizon to the finite terrain mesh, rather
      // than the mathematical horizon at infinite distance.
      const visibleFar = lens.distance + (lens.terrainFar - lens.distance) * 0.84;
      uniforms.skyLine.value = Math.max(
        -0.8,
        Math.min(
          0.995,
          (Math.cos(tilt) - lens.eyeZ / visibleFar) / (Math.sin(tilt) * lens.tanVertical),
        ),
      );
    } else {
      camera = atlasCamera;
      atlasCamera.left = -width / 2;
      atlasCamera.right = width / 2;
      atlasCamera.top = height / 2;
      atlasCamera.bottom = -height / 2;
      atlasCamera.position.set(view.x, -view.y - 7000 * Math.sin(tilt), 7000 * Math.cos(tilt));
      uniforms.flightLens.value.set(0, 0, 0, 0);
      uniforms.flightDepth.value.set(0, 0);
      uniforms.flightAzimuth.value.set(0, 0, 1);
    }
    // World-space heading rotates the actual view and the ray-aligned terrain,
    // not a flat layer of screen pixels. In the resting atlas both are zero.
    camera.rotation.set(tilt, 0, lens?.bearing ?? 0, 'ZYX');
    camera.updateProjectionMatrix();
    uniforms.centre.value.set(view.x, view.y);
    uniforms.extent.value.set(
      width,
      height / Math.cos(tilt) + (event ? 460 : 240) * Math.sin(tilt),
    );
    const reach = Math.hypot(width, height) / 2;
    if (sceneAir.globe > 0) {
      const radius = 0.38 * Math.min(width, height);
      const curvature = sceneAir.globe / radius;
      const bent = reach * curvature;
      const cover = ((bent < 0.98 ? Math.asin(bent) * 1.08 : 1.68) / curvature) * 2;
      uniforms.extent.value.set(
        Math.max(uniforms.extent.value.x, cover),
        Math.max(uniforms.extent.value.y, cover),
      );
      uniforms.globe.value.set(view.x, view.y, curvature);
      // Keep the globe itself in the middle, not the point where it touches the plain.
      const sink = radius * Math.sin(tilt) * sceneAir.globe * sceneAir.globe;
      camera.position.y -= sink * Math.cos(tilt);
      camera.position.z -= sink * Math.sin(tilt);
    } else uniforms.globe.value.z = 0;
    sky.visible = sceneAir.globe > 0;
    horizon.visible = !!lens;
    if (sceneAir.shake > 0) {
      const sway = sceneAir.shake * width * 0.0016;
      const beat = phase * (event?.seconds ?? 0);
      camera.position.x += sway * (Math.sin(beat * 31) + 0.6 * Math.sin(beat * 47 + 1));
      camera.position.y += sway * (Math.sin(beat * 37 + 2) + 0.6 * Math.sin(beat * 53));
    }
    uniforms.tilt.value = tilt;
    uniforms.veil.value = veil;
    uniforms.meres.value =
      from === 'beleriand' ? 1 - phase : from === 'trees' ? 1 : to === 'trees' ? phase : 0;
    const earlySurface = beleriandSurface(worldEvent ? STATE_DATES[worldEvent.from] : date);
    uniforms.beleriandScorched.value = +earlySurface.scorched;
    uniforms.hillOfSlain.value = +earlySurface.hillOfSlain;
    uniforms.ivrinDefiled.value = +(worldEvent?.from === 'beleriand' || earlySurface.ivrinDefiled);
    uniforms.time.value = time;
    // The perspective shader shares the flight program, but a free view is
    // the settled field rather than an interpolation between historical endpoints.
    uniforms.phase.value = exploring ? 0 : phase;
    uniforms.helcaraxePresence.value = helcaraxeWeight(date, worldEvent, phase);
    // During the overhead geography act light and clouds must reveal the land.
    // Return to the ordinary grade at the exact end of the terrain transition.
    uniforms.overviewClarity.value = geographyAct ? Math.min(1, (1 - phase) * 25) : 0;
    uniforms.storm.value = sceneAir.storm;
    uniforms.flash.value = sceneAir.flash;
    uniforms.strike.value.set(...sceneAir.strike);
    uniforms.lamps.value = sceneAir.lamps;
    uniforms.beacons.value.set(...sceneAir.beacons);
    uniforms.trees.value = sceneAir.trees;
    uniforms.volcanicActivity.value =
      visible.has('barad-dur') || worldEvent?.to === 'renewed' ? 1 : 0;
    uniforms.tilled.value.set(
      +visible.has('shire'),
      +visible.has('dale'),
      +visible.has('minas-tirith'),
    );
    uniforms.shadow.value = visible.has('utumno') ? 1 : 0;
    uniforms.eruption.value = sceneAir.eruption;
    uniforms.renewal.value = sceneAir.renewal;
    // Reuse only the existing resting atlas lighting grade. Historical
    // chapters keep their authored grade and previous system behavior.
    uniforms.night.value = (
      cinematic && !exploring ? dark.matches : isNightAtlasTheme(document, dark.matches)
    )
      ? 1
      : 0;
    // The extra masonry lengths have no draw-call cost in the later ages.
    lampModels.visible =
      !geographyAct && (worldEvent?.to === 'trees' || (!worldEvent && from === 'lamps'));
    treeModels.visible =
      !geographyAct &&
      (worldEvent?.to === 'trees' ||
        worldEvent?.to === 'beleriand' ||
        (!worldEvent && from === 'trees'));
    plumes.visible =
      sceneAir.globe <= 0 && veil < 0.6 && (!!worldEvent || from === 'lamps' || from === 'trees');
    for (const town of towns)
      town.mesh.visible = tilt > 0 && width < 1350 && visible.has(town.slug);
    for (const city of island)
      city.mesh.visible =
        tilt > 0 &&
        width < 1600 &&
        (worldEvent?.to === 'exile'
          ? phase < 0.82
          : !worldEvent && from === 'numenor' && visible.has(city.slug));
    for (const [state, grove] of groves)
      grove.visible = tilt > 0 && width < 740 && worldEvent?.to === state;
    tower.visible =
      !geographyAct &&
      (worldEvent
        ? worldEvent.to === 'renewed' || (from === 'numenor' && visible.has('barad-dur'))
        : tilt > 0 && visible.has('barad-dur'));
    // Models would stand out of the clouds that cover a cut.
    // Local miniatures are not curved onto the global sphere; keep them out of the star field.
    objects.visible = veil < 0.6 && sceneAir.globe <= 0;
    renderer.render(scene, camera);
    if (chapterScene && !chapterScene.local && chapterScene.veil > 0) {
      try {
        chapterScene.asset.veil(renderer, chapterScene.veil, time);
      } catch {
        localScene.abandon();
      }
    }
    // Return the beat actually painted, not an inferred journey time. The
    // caption changes only after the optical exit has revealed the map.
    return geographyAct && geographyVisible ? ('geography' as const) : undefined;
  }
  return {
    ambientMotion: !software,
    load,
    prepare,
    cancelPreparation,
    resetFrameCadence: () => frameBudget.idle(),
    trim,
    use(a: DataTexture, b: DataTexture) {
      uniforms.floodMap.value = floods.get(a) ?? floods.get(b) ?? null;
      uniforms.previousMap.value = a;
      uniforms.nextMap.value = b;
      uniforms.previousLight.value = lights.get(a) ?? null;
      uniforms.nextLight.value = lights.get(b) ?? null;
    },
    draw,
    dispose() {
      disposed = true;
      clearLocalScene();
      clearTimeout(tileTimer);
      clearTimeout(warmUp);
      queue.stop();
      clearStage();
      if (localTexture) releaseField(localTexture);
      for (const texture of fields.values()) releaseField(texture);
      fields.clear();
      worker.terminate();
      rejectPending(new Error('Terrain renderer disposed.'));
      scene.traverse((object) => {
        if (object instanceof Mesh) object.geometry.dispose();
      });
      misty.dispose();
      downs.dispose();
      canopyTexture.dispose();
      foliage.dispose();
      noiseMap.dispose();
      planarPlain.dispose();
      restingPlain.dispose();
      flyingPlain.dispose();
      ground.dispose();
      flyingGround.dispose();
      detail.dispose();
      tower.material.dispose();
      plumes.material.dispose();
      sky.material.dispose();
      horizon.material.dispose();
      renderer.dispose();
    },
  };
}
export type Relief = ReturnType<typeof createRelief>;
