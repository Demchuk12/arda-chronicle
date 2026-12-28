import { riverChannel } from './river-channel';
import { canopyLight, canopySize } from './canopy';
import type { Field, TerrainWindow } from './terrain-field';
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  ConeGeometry,
  DataTexture,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  OrthographicCamera,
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
import { groundVertex, groundFragment, objectFragment, objectVertex } from './landscape';
import { createPlumes, TREE_FEET, type Leaf } from './plumes';
import { raiseLamp } from './lamps';
import { beleriandSurface, STATE_DATES } from './state-dates';
import type { ArdaDate } from '@shared/lib';
import { growTree, LAURELIN, paintFoliage, TELPERION } from './two-trees';
import { broadleaf, conifer, plantTrees } from './woodland';

function noiseTexture() {
  const side = 512;
  const data = new Uint8Array(side * side * 4);
  let seed = 1349;
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const grid = Float32Array.from({ length: side * side }, random);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t * t * (3 - 2 * t);
  function noise(x: number, y: number, size: number) {
    const col = Math.floor(x),
      row = Math.floor(y);
    const sample = (i: number, j: number) => grid[(j % size) * side + (i % size)];
    return mix(
      mix(sample(col, row), sample(col + 1, row), x - col),
      mix(sample(col, row + 1), sample(col + 1, row + 1), x - col),
      y - row,
    );
  }
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      const i = 4 * (y * side + x);
      let a = 0,
        b = 0,
        ridge = 0;
      for (let octave = 0; octave < 7; octave++) {
        const size = 8 << octave;
        const weight = 0.43 * Math.pow(0.58, octave);
        const v = noise((x * size) / side, (y * size) / side, size);
        a += v * weight;
        b += noise((y * size) / side, (x * size) / side, size) * weight;
        ridge += (1 - Math.abs(2 * v - 1)) * weight;
      }
      data[i] = 255 * a;
      data[i + 1] = 255 * b;
      data[i + 2] = 255 * ridge;
      data[i + 3] = 255 * random();
    }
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

/** Armenelos, Rómenna and Andúnië, at the coordinates of the place entity. */
const NUMENOREAN_CITIES = [
  [-430, 795],
  [-410, 796],
  [-617, 712],
] as const;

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
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 16000);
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
  const fields = new Map<GeographyState, DataTexture>();
  const pending = new Map<GeographyState, () => void>();
  const tasks = new Map<GeographyState, Promise<void>>();
  const floods = new Map<DataTexture, DataTexture>();
  let disposed = false;
  let local: Field['region'];
  let localState: GeographyState | undefined;
  const lights = new Map<DataTexture, DataTexture>();
  let localTexture: DataTexture | undefined;
  let tileTimer = 0;
  let loading = false;
  // Detailed ground of the scene in play, one window for both of its ends.
  let stage: GeographyState | undefined;
  let stageOpened = 0;
  const stageFields = new Map<GeographyState, DataTexture>();
  function clearStage() {
    for (const texture of stageFields.values()) {
      lights.get(texture)?.dispose();
      lights.delete(texture);
      texture.dispose();
    }
    stageFields.clear();
    stage = undefined;
  }
  worker.onerror = fail;
  worker.onmessage = ({ data }: { data: Field }) => {
    const field = new DataTexture(data.pixels, data.width, data.height);
    field.magFilter = field.minFilter = LinearFilter;
    field.needsUpdate = true;
    const light = new DataTexture(data.light, data.width, data.height, RGFormat);
    light.magFilter = light.minFilter = LinearFilter;
    light.unpackAlignment = 1;
    light.needsUpdate = true;
    if (data.stage) {
      if (disposed || data.stage !== stage) {
        field.dispose();
        light.dispose();
        return;
      }
      lights.set(field, light);
      stageFields.set(data.state, field);
      return;
    }
    if (data.region) {
      if (localTexture) {
        lights.get(localTexture)?.dispose();
        lights.delete(localTexture);
        localTexture.dispose();
      }
      lights.set(field, light);
      localTexture = field;
      localState = data.state;
      local = data.region;
      loading = false;
      refresh();
      return;
    }
    if (data.arrival) {
      const flood = new DataTexture(data.arrival, data.width, data.height, RedFormat);
      flood.magFilter = flood.minFilter = LinearFilter;
      flood.needsUpdate = true;
      floods.set(field, flood);
    }
    lights.set(field, light);
    fields.set(data.state, field);
    pending.get(data.state)?.();
    pending.delete(data.state);
  };
  // These neighbours share their land.
  const landOf = (state: GeographyState): GeographyState =>
    state === 'trees' ? 'beleriand' : state === 'renewed' ? 'exile' : state;
  /** Ask for the detailed ground of a scene. It fades in when ready and never delays the start. */
  function prepare(event: WorldTransition) {
    const region = STAGES[event.to];
    if (stage === event.to || !region) return;
    clearStage();
    stage = event.to;
    for (const state of new Set([landOf(event.from), landOf(event.to)]))
      worker.postMessage({
        atlas: terrainAtlas,
        terrainBase,
        state,
        stage,
        width: compact ? 1152 : 1536,
        region,
      });
  }
  function openStage(event: WorldTransition) {
    const from = stage === event.to ? stageFields.get(landOf(event.from)) : undefined;
    const to = stage === event.to ? stageFields.get(landOf(event.to)) : undefined;
    const region = STAGES[event.to];
    if (!from || !to || !region) {
      stageOpened = 0;
      return;
    }
    stageOpened ||= performance.now();
    uniforms.localMap.value = from;
    uniforms.localNext.value = to;
    uniforms.localLight.value = lights.get(from) ?? null;
    uniforms.localNextLight.value = lights.get(to) ?? null;
    uniforms.localBounds.value.set(region.x, region.y, region.width, region.height);
    uniforms.localWeight.value = Math.min(1, (performance.now() - stageOpened) / 600);
  }
  function load(state: GeographyState) {
    const key = landOf(state);
    if (!tasks.has(key)) {
      tasks.set(
        key,
        new Promise<void>((resolve) => {
          pending.set(key, resolve);
          worker.postMessage({
            atlas: terrainAtlas,
            terrainBase,
            state: key,
            width: compact ? 1536 : 2304,
          });
        }),
      );
    }
    return tasks.get(key)!.then(() => fields.get(key)!);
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
    noiseMap: { value: noiseMap },
    crownMap: { value: canopyTexture },
    time: { value: 0 },
    phase: { value: 0 },
    storm: { value: 0 },
    lamps: { value: 0 },
    shadow: { value: 0 },
    trees: { value: 0 },
    eruption: { value: 0 },
    volcanicActivity: { value: 0 },
    night: { value: 0 },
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
  for (const [state, stage] of Object.entries(STAGES) as [GeographyState, TerrainWindow][]) {
    const trees = plantTrees(
      atlas.forests.filter((forest) => existsAt(forest.exists, STATE_DATES[state])),
      perPoint,
      stage,
      // The camera comes closest to the Two Trees.
      state === 'beleriand' ? 1.7 : 1,
    );
    const grove = new Group().add(
      instances(broadleaf(), trees.broad, 0, detail),
      instances(conifer(), trees.needle, 7, detail),
    );
    groves.set(state, grove);
    objects.add(grove);
  }
  for (const [which, y] of [
    ['illuin', 140],
    ['ormal', 1490],
  ] as const) {
    const lamp = raiseLamp(which);
    objects.add(
      instances(lamp.pillar, [400, y, 260], 3, detail),
      instances(lamp.vessel, [400, y, 260], 4, detail),
    );
  }
  const leaves: Leaf[] = [];
  for (const [i, [habit, height]] of (
    [
      [TELPERION, 66],
      [LAURELIN, 60],
    ] as const
  ).entries()) {
    const tree = growTree(habit, software ? 420 : compact ? 760 : 1100);
    objects.add(instances(tree.wood, [...TREE_FEET[i], height], 5, detail));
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
  const tower = new Group();
  const citadel = [1700, 864, 66];
  tower.add(
    instances(new CylinderGeometry(0.13, 0.29, 0.25, 10).translate(0, 0.09, 0), citadel, 2, detail),
  );
  tower.add(
    instances(new CylinderGeometry(0.05, 0.13, 0.71, 8).translate(0, 0.52, 0), citadel, 2, detail),
  );
  for (const y of [0.27, 0.59, 0.87]) {
    tower.add(
      instances(
        new CylinderGeometry(0.13 - y * 0.04, 0.09 - y * 0.04, 0.055, 8).translate(0, y, 0),
        citadel,
        2,
        detail,
      ),
    );
  }
  const spires: number[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5;
    spires.push(1700 + Math.cos(angle) * 9, 864 + Math.sin(angle) * 9, 25 + 8 * (i % 3));
  }
  tower.add(instances(new ConeGeometry(0.096, 1, 6).translate(0, 0.5, 0), spires, 2, detail));
  tower.add(
    instances(
      new ConeGeometry(0.045, 0.25, 5).translate(0, 0.99, 0),
      [1697, 864, 66, 1703, 864, 66],
      2,
      detail,
    ),
  );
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
    .filter((place) => !place.selectedOnly && !OPEN_LAND.has(place.slug))
    .map((place) => ({ mesh: settlement(place.x, place.y), slug: place.slug }));
  // Cities of Númenor carry no marks on the map, so they are not among its places.
  const island = NUMENOREAN_CITIES.map(([x, y]) => settlement(x, y, 1.7));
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
  const dark = matchMedia('(prefers-color-scheme: dark)');
  // Compiled ahead of the first flight, which would otherwise freeze for a moment.
  const rehearsal = new Mesh(flyingPlain, flyingGround);
  let warmUp: number | undefined;
  // Motion lowers the resolution when a device cannot keep up, and hides the difference.
  let sharpness = 1;
  let lastFrame = 0;
  let slowFrames = 0;
  function keepPace(now: number) {
    const gap = now - lastFrame;
    lastFrame = now;
    if (gap > 250) return;
    slowFrames = Math.max(0, slowFrames + (gap > 38 ? 1 : -0.5));
    if (slowFrames < 10) return;
    slowFrames = 0;
    sharpness = Math.max(0.75, sharpness * 0.9);
  }
  function resize() {
    const flying = uniforms.eventId.value > 0;
    const ratio =
      software && flying
        ? 0.72
        : sharpness *
          Math.min(
            Math.max(devicePixelRatio, software ? 1.25 : 1.6),
            2,
            Math.sqrt(6500000 / Math.max(1, canvas.clientWidth * canvas.clientHeight)),
          );
    const w = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const h = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    return w / h;
  }
  let previousView: CameraKeyframe | undefined;
  let lastLocal: DataTexture | undefined;
  let lastState: GeographyState | undefined;
  function refine(view: CameraKeyframe, height: number, state: GeographyState) {
    const span = Math.max(view.span, height);
    const resolution = compact ? 896 : 1344;
    // Include offscreen ridges and shores in the distance transform.
    const level = span < 100 ? 260 : span < 230 ? 450 : span < 400 ? 640 : span < 850 ? 1120 : 1900;
    if (span > 1450) return;
    const margin = Math.min(96, level * 0.14);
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
      loading ||
      (local &&
        active &&
        local.width === level &&
        Math.abs(local.x + level / 2 - view.x) < (level - view.span) / 2 - margin &&
        Math.abs(local.y + level / 2 - view.y) < (level - height) / 2 - margin)
    )
      return;
    const region: TerrainWindow = {
      x: view.x - level / 2,
      y: view.y - level / 2,
      width: level,
      height: level,
    };
    tileTimer = window.setTimeout(() => {
      loading = true;
      worker.postMessage({ atlas: terrainAtlas, terrainBase, state, width: resolution, region });
    }, 140);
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
    uniforms.eventId.value = event ? TRANSITIONS.indexOf(event) + 1 : 0;
    // A still view redraws rarely on purpose, so only motion tells how fast the device is.
    if (event || view !== previousView) {
      if (!software) keepPace(performance.now());
    } else {
      lastFrame = 0;
      warmUp ??= window.setTimeout(() => {
        if (!disposed) void renderer.compileAsync(rehearsal, camera, scene);
      }, 1500);
    }
    terrain.geometry = event ? flyingPlain : restingPlain;
    terrain.material = event ? flyingGround : ground;
    const aspect = resize();
    const width = view.span,
      height = width / aspect;
    const tilt = view.tilt;
    if (event || view !== previousView || lastLocal !== localTexture || from !== lastState) {
      previousView = view;
      lastLocal = localTexture;
      lastState = from;
      clearTimeout(tileTimer);
      uniforms.localBounds.value.set(0, 0, 0, 0);
      uniforms.localMap.value = null;
      uniforms.localLight.value = null;
      uniforms.localNext.value = null;
      uniforms.localNextLight.value = null;
      if (event) openStage(event);
      else {
        clearStage();
        refine(view, height, from);
      }
    }
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.position.set(view.x, -view.y - 7000 * Math.sin(tilt), 7000 * Math.cos(tilt));
    camera.rotation.x = tilt;
    camera.updateProjectionMatrix();
    uniforms.centre.value.set(view.x, view.y);
    uniforms.extent.value.set(
      width,
      height / Math.cos(tilt) + (event ? 460 : 240) * Math.sin(tilt),
    );
    const sceneAir = atmosphere(from, event ? to : from, phase);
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
    const earlySurface = beleriandSurface(event ? STATE_DATES[event.from] : date);
    uniforms.beleriandScorched.value = +earlySurface.scorched;
    uniforms.hillOfSlain.value = +earlySurface.hillOfSlain;
    uniforms.ivrinDefiled.value = +(event?.from === 'beleriand' || earlySurface.ivrinDefiled);
    uniforms.time.value = time;
    uniforms.phase.value = phase;
    uniforms.storm.value = sceneAir.storm;
    uniforms.flash.value = sceneAir.flash;
    uniforms.strike.value.set(...sceneAir.strike);
    uniforms.lamps.value = sceneAir.lamps;
    uniforms.beacons.value.set(...sceneAir.beacons);
    uniforms.trees.value = sceneAir.trees;
    uniforms.volcanicActivity.value = visible.has('barad-dur') || event?.to === 'renewed' ? 1 : 0;
    uniforms.tilled.value.set(
      +visible.has('shire'),
      +visible.has('dale'),
      +visible.has('minas-tirith'),
    );
    uniforms.shadow.value = visible.has('utumno') ? 1 : 0;
    uniforms.eruption.value = sceneAir.eruption;
    uniforms.renewal.value = sceneAir.renewal;
    uniforms.night.value = dark.matches ? 1 : 0;
    plumes.visible = veil < 0.6 && (!!event || from === 'lamps' || from === 'trees');
    for (const town of towns)
      town.mesh.visible = tilt > 0 && width < 1350 && visible.has(town.slug);
    for (const city of island) city.visible = tilt > 0 && width < 1600 && from === 'numenor';
    for (const [state, grove] of groves)
      grove.visible = tilt > 0 && width < 740 && event?.to === state;
    tower.visible = event
      ? event.to === 'renewed' || (from === 'numenor' && visible.has('barad-dur'))
      : tilt > 0 && visible.has('barad-dur');
    // Models would stand out of the clouds that cover a cut.
    objects.visible = veil < 0.6;
    renderer.render(scene, camera);
  }
  return {
    ambientMotion: !software,
    load,
    prepare,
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
      clearTimeout(tileTimer);
      clearTimeout(warmUp);
      clearStage();
      localTexture?.dispose();
      for (const texture of floods.values()) texture.dispose();
      for (const texture of lights.values()) texture.dispose();
      worker.terminate();
      pending.clear();
      scene.traverse((object) => {
        if (object instanceof Mesh) object.geometry.dispose();
      });
      for (const texture of fields.values()) texture.dispose();
      misty.dispose();
      downs.dispose();
      canopyTexture.dispose();
      foliage.dispose();
      noiseMap.dispose();
      restingPlain.dispose();
      flyingPlain.dispose();
      ground.dispose();
      flyingGround.dispose();
      detail.dispose();
      plumes.material.dispose();
      sky.material.dispose();
      renderer.dispose();
    },
  };
}
export type Relief = ReturnType<typeof createRelief>;
