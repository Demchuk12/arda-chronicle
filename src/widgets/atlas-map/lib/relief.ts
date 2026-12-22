import { riverChannel } from './river-channel';
import { canopyLight, canopySize } from './canopy';
import type { Field, TerrainWindow } from './terrain-field';
import {
  BoxGeometry,
  CylinderGeometry,
  SphereGeometry,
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
} from '@entities/atlas';
import { groundVertex, groundFragment, objectVertex } from './landscape';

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
  shape: BoxGeometry | CylinderGeometry | SphereGeometry,
  positions: number[],
  kind: number,
  material: ShaderMaterial,
) {
  const geometry = new InstancedBufferGeometry();
  geometry.index = shape.index;
  geometry.setAttribute('position', shape.attributes['position']);
  geometry.setAttribute('normal', shape.attributes['normal']);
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

export function createRelief(
  canvas: HTMLCanvasElement,
  atlas: Atlas,
  fail: () => void,
  refresh: () => void,
) {
  const terrainAtlas = { ...atlas, rivers: atlas.rivers.map(riverChannel) };
  const compact = canvas.clientWidth < 720;
  const renderer = new WebGLRenderer({ canvas, alpha: false });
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
  let local: Field['region'];
  let localState: GeographyState | undefined;
  const lights = new Map<DataTexture, DataTexture>();
  let localTexture: DataTexture | undefined;
  let tileTimer = 0;
  let loading = false;
  worker.onerror = fail;
  worker.onmessage = ({ data }: { data: Field }) => {
    const field = new DataTexture(data.pixels, data.width, data.height);
    field.magFilter = field.minFilter = LinearFilter;
    field.needsUpdate = true;
    const light = new DataTexture(data.light, data.width, data.height, RGFormat);
    light.magFilter = light.minFilter = LinearFilter;
    light.unpackAlignment = 1;
    light.needsUpdate = true;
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
  function load(state: GeographyState) {
    const key = state === 'trees' ? 'beleriand' : state === 'renewed' ? 'exile' : state;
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
  let disposed = false;
  const mistyReady = { value: 0 };
  // The global terrain remains available when the optional regional tile is offline.
  const misty = new TextureLoader().load('terrain/misty.png', () => {
    if (disposed) return;
    mistyReady.value = 1;
    refresh();
  });
  misty.flipY = false;
  const uniforms = {
    mistyReady,
    mistyMap: { value: misty },
    floodMap: { value: null as DataTexture | null },
    localBounds: { value: new Vector4(0, 0, 0, 0) },
    localMap: { value: null as DataTexture | null },
    localLight: { value: null as DataTexture | null },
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
    trees: { value: 0 },
    dawn: { value: 0 },
    eruption: { value: 0 },
    volcanicActivity: { value: 0 },
    night: { value: 0 },
    renewal: { value: 0 },
    tilt: { value: 0 },
    meres: { value: 0 },
    eventId: { value: 0 },
  };
  const ground = new ShaderMaterial({
    uniforms,
    vertexShader: groundVertex,
    fragmentShader: groundFragment,
  });
  const detail = new ShaderMaterial({
    uniforms,
    vertexShader: objectVertex,
    fragmentShader: 'varying vec3 tint; void main(){gl_FragColor=vec4(tint,1.);}',
  });
  const terrain = new Mesh(
    new PlaneGeometry(
      1,
      1,
      software ? 100 : compact ? 144 : 260,
      software ? 72 : compact ? 104 : 180,
    ),
    ground,
  );
  terrain.frustumCulled = false;
  terrain.renderOrder = -1;
  scene.add(terrain);
  const objects = new Group();
  const trees: number[] = [];
  for (const forest of atlas.forests)
    for (const [x, y] of forest.points) {
      for (let i = 0; i < 18; i++) {
        const angle = i * 2.4 + x;
        trees.push(
          x + Math.cos(angle) * 4 * Math.sqrt(i),
          y + Math.sin(angle) * 4 * Math.sqrt(i),
          2 + (i % 4),
        );
      }
    }
  const grove = instances(new ConeGeometry(0.37, 1.9, 5).translate(0, 0.8, 0), trees, 0, detail);
  objects.add(grove);
  const pillars = [400, 140, 168, 400, 1490, 168];
  objects.add(instances(new ConeGeometry(0.12, 1, 8).translate(0, 0.5, 0), pillars, 3, detail));
  objects.add(instances(new SphereGeometry(0.135, 14, 10).translate(0, 1, 0), pillars, 4, detail));
  const trunks = [-1174, 741, 63, -1110, 750, 56];
  objects.add(instances(new ConeGeometry(0.063, 1, 8).translate(0, 0.49, 0), trunks, 5, detail));
  const crowns: number[] = [];
  for (let i = 0; i < 32; i++) {
    const branch = i % 16;
    const radius = branch * 1.42;
    const centreX = i < 16 ? -1174 : -1110;
    crowns.push(
      centreX + Math.sin(i * 2.4) * radius,
      745 + Math.cos(i * 2.4) * radius,
      (i < 16 ? 68 : 57) - 1.55 * branch,
    );
  }
  objects.add(instances(new SphereGeometry(0.19, 10, 7).translate(0, 0.94, 0), crowns, 6, detail));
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
  const island = instances(
    new CylinderGeometry(0.22, 0.43, 1, 6).translate(0, 0.5, 0),
    Array.from({ length: 55 }, (_, i) => [
      -434 + Math.sin(i * 7) * Math.sqrt(i) * 2,
      785 + Math.cos(i * 7) * Math.sqrt(i) * 1.5,
      2 + (i % 6),
    ]).flat(),
    1,
    detail,
  );
  objects.add(island);
  const towns = atlas.places.map((place) => {
    const buildings: number[] = [];
    for (let i = 0; i < 12; i++)
      buildings.push(
        place.x + Math.sin(i * 5) * i * 0.8,
        place.y + Math.cos(i * 5) * i * 0.8,
        2 + (i % 5),
      );
    const mesh = instances(new BoxGeometry(0.7, 1, 0.7).translate(0, 0.5, 0), buildings, 1, detail);
    objects.add(mesh);
    return { mesh, slug: place.slug };
  });
  scene.add(objects);
  const dark = matchMedia('(prefers-color-scheme: dark)');
  function resize() {
    const ratio =
      software && uniforms.eventId.value
        ? 0.72
        : Math.min(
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
    const level = span < 230 ? 450 : span < 400 ? 640 : span < 850 ? 1120 : 1900;
    if (span > 1450) return;
    const active = localState === state;
    if (local && active && localTexture) {
      uniforms.localMap.value = localTexture;
      uniforms.localLight.value = lights.get(localTexture) ?? null;
      uniforms.localBounds.value.set(local.x, local.y, local.width, local.height);
    }
    if (
      loading ||
      (local &&
        active &&
        local.width === level &&
        Math.abs(local.x + level / 2 - view.x) < (level - view.span) / 2 - 96 &&
        Math.abs(local.y + level / 2 - view.y) < (level - height) / 2 - 96)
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
  ) {
    if (disposed) return;
    uniforms.eventId.value = event ? TRANSITIONS.indexOf(event) + 1 : 0;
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
      if (!event) refine(view, height, from);
    }
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.position.set(view.x, -view.y - 7000 * Math.sin(tilt), 7000 * Math.cos(tilt));
    camera.rotation.x = tilt;
    camera.updateProjectionMatrix();
    uniforms.centre.value.set(view.x, view.y);
    uniforms.extent.value.set(width, height / Math.cos(tilt) + 240 * Math.sin(tilt));
    uniforms.tilt.value = tilt;
    uniforms.meres.value =
      from === 'beleriand' ? 1 - phase : from === 'trees' ? 1 : to === 'trees' ? phase : 0;
    uniforms.time.value = time;
    uniforms.phase.value = phase;
    const pulse = Math.sin(Math.PI * phase);
    uniforms.storm.value = event
      ? pulse *
        (event.to === 'remnants'
          ? 0.42
          : event.to === 'numenor'
            ? 0.18
            : event.to === 'beleriand'
              ? 0
              : 0.85)
      : 0;
    uniforms.lamps.value = from === 'lamps' ? Math.min(1, Math.max(0, 2.1 - phase * 3.8)) : 0;
    uniforms.trees.value =
      (from === 'trees' ? Math.min(1, Math.max(0, 1.9 - phase * 3.4)) : 0) +
      (to === 'trees' ? phase : 0);
    uniforms.dawn.value =
      event?.to === 'beleriand' ? Math.max(0, Math.sin(((phase - 0.55) * Math.PI) / 0.45)) : 0;
    uniforms.volcanicActivity.value = visible.has('barad-dur') || event?.to === 'renewed' ? 1 : 0;
    uniforms.eruption.value = event?.to === 'renewed' ? pulse : 0;
    uniforms.renewal.value = from === 'renewed' ? 1 : to === 'renewed' ? phase : 0;
    uniforms.night.value = event?.to === 'beleriand' ? pulse : dark.matches ? 1 : 0;
    for (const town of towns)
      town.mesh.visible = tilt > 0 && width < 1350 && visible.has(town.slug);
    grove.visible = tilt > 0 && width < 740;
    island.visible = tilt > 0 && width < 1600 && from === 'numenor' && phase < 0.95;
    tower.visible = (tilt > 0 && visible.has('barad-dur')) || event?.to === 'renewed';
    renderer.render(scene, camera);
  }
  return {
    ambientMotion: !software,
    load,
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
      canopyTexture.dispose();
      noiseMap.dispose();
      ground.dispose();
      detail.dispose();
      renderer.dispose();
    },
  };
}
export type Relief = ReturnType<typeof createRelief>;
