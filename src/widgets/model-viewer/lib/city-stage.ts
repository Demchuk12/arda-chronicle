import { modelScale, type ModelScale } from './model-scale';
import {
  ACESFilmicToneMapping,
  BackSide,
  Color,
  DirectionalLight,
  Group,
  MathUtils,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type WebGLRenderTarget,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { City, CityView, Weather } from '../config/cities';
import { modelFile, type ModelAsset } from '../config/modelled-places';
import { AIR, STARS, cityMaterial, dropsOf, type Air } from './city-material';
import { leafShadow, leafSheet } from './foliage';
import { disposeParsedCityModel, loadCityModel } from './city-model-loader';
import {
  groundField,
  groundLook,
  groundTarget,
  standingEye,
  turnGround,
  zoomGround,
  type GroundLook,
} from './ground-view';

const FIELD = 34;
const REACH = Math.tan(MathUtils.degToRad(FIELD / 2));
const LOWEST = 0.05;
const HIGHEST = 1.45;
const HOP = 1400;
const DESCENT = 3200;

interface Weatherly {
  sun: string;
  sunPower: number;
  zenith: string;
  haze: string;
  shine: string;
  soil: string;
  sky: number;
  exposure: number;
  clouds: number;
  stars: number;
}

/** For `stars`: light without a sun, a moon or stars. */
const NO_DISC = -1;

const WEATHER: Readonly<Record<Weather, Weatherly>> = {
  morning: {
    sun: '#fff0dc',
    sunPower: 4.3,
    zenith: '#4d7fb8',
    haze: '#9fb6c9',
    shine: '#ffe7c4',
    soil: '#5f5f55',
    sky: 0.62,
    exposure: 1,
    clouds: 0.42,
    stars: 0,
  },
  dusk: {
    sun: '#ffc489',
    sunPower: 3.2,
    zenith: '#4a5d86',
    haze: '#a99fa0',
    shine: '#ffcf96',
    soil: '#4a4a40',
    sky: 1.15,
    exposure: 1.12,
    clouds: 0.5,
    stars: 0,
  },
  overcast: {
    sun: '#e9e4d8',
    sunPower: 2.2,
    zenith: '#7f8d99',
    haze: '#a9b2b6',
    shine: '#d6d3c8',
    soil: '#55564c',
    sky: 1.15,
    exposure: 1.18,
    clouds: 0.85,
    stars: 0,
  },
  shadow: {
    sun: '#e6b48e',
    sunPower: 5,
    zenith: '#3a3034',
    haze: '#5a4540',
    shine: '#b0603a',
    soil: '#2a211f',
    sky: 2.2,
    exposure: 1.15,
    clouds: 0.9,
    stars: 0,
  },
  moonlight: {
    sun: '#a9c4d8',
    sunPower: 1.9,
    zenith: '#141c28',
    haze: '#34454f',
    shine: '#7f9aa4',
    soil: '#20282a',
    sky: 1.2,
    exposure: 1.3,
    clouds: 0.3,
    stars: 1,
  },
  // The city is lit by a pale corpse-light; distant black slopes should
  // remain readable without a theatrical saturated green wash.
  morgul: {
    sun: '#bdd1cb',
    sunPower: 2.1,
    zenith: '#14202a',
    haze: '#3b5053',
    shine: '#8ea9a1',
    soil: '#283335',
    sky: 1.38,
    exposure: 1.4,
    clouds: 0.48,
    stars: NO_DISC,
  },
  // No Moon yet: all the light comes from the stars.
  starlight: {
    sun: '#b4cbee',
    sunPower: 1.5,
    zenith: '#0d1628',
    haze: '#2c4159',
    shine: '#2f435c',
    soil: '#141c22',
    sky: 3.4,
    exposure: 1.7,
    clouds: 0,
    stars: 2,
  },
  dawn: {
    sun: '#ffd0a0',
    sunPower: 4.4,
    zenith: '#5d82b4',
    haze: '#b7b3b8',
    shine: '#ffcc85',
    soil: '#565041',
    sky: 0.8,
    exposure: 1.08,
    clouds: 0.5,
    stars: 0,
  },
  // The far Lamp of the north, cold and dim under the clouds.
  gloom: {
    sun: '#bcd4e8',
    sunPower: 3.1,
    zenith: '#1f2937',
    haze: '#5c6c7c',
    shine: '#9db4c6',
    soil: '#262d34',
    sky: 1.5,
    exposure: 1.25,
    clouds: 0.72,
    stars: NO_DISC,
  },
  // Both Lamps at once: an even day without a sun.
  lamplight: {
    sun: '#ffe9c2',
    sunPower: 3.3,
    zenith: '#3473b4',
    haze: '#b7d2e6',
    shine: '#fff0cf',
    soil: '#93a8b5',
    sky: 1,
    exposure: 1.05,
    clouds: 0.3,
    stars: NO_DISC,
  },
  // The Two Trees under a sky of dusk, at the hour when gold and silver mix.
  treelight: {
    sun: '#ffdf9e',
    sunPower: 3.4,
    zenith: '#2c4672',
    haze: '#a3a9ae',
    shine: '#ffd58a',
    soil: '#7f8a94',
    sky: 1.25,
    exposure: 1.12,
    clouds: 0.18,
    stars: NO_DISC,
  },
};

/** Air of the halls under a mountain, shown without their roofs. */
const UNDERGROUND: Weatherly = {
  sun: '#ffd2a0',
  sunPower: 1.7,
  zenith: '#7d7b84',
  haze: '#6a5644',
  shine: '#5a4636',
  soil: '#5b4128',
  sky: 1.9,
  exposure: 1.5,
  clouds: 0,
  stars: 0,
};
const DARK = '#0b0b0e';
const UNDERGROUND_SUN = [-62, 66] as const;
const UNDERGROUND_HAZE = 0.0032;

function direction([turn, lift]: readonly [number, number]) {
  const a = MathUtils.degToRad(turn);
  const b = MathUtils.degToRad(lift);
  return new Vector3(Math.cos(a) * Math.cos(b), Math.sin(b), -Math.sin(a) * Math.cos(b));
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Where the eye is: around a point, in metres and radians. */
interface Pose {
  at: Vector3;
  turn: number;
  lift: number;
  distance: number;
}

function skyMaterial(air: Air, zenith: Color, soil: Color) {
  return new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: { ...air, zenith: { value: zenith }, soil: { value: soil } },
    vertexShader: `varying vec3 vDir;
void main(){vDir=position;gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position.z=gl_Position.w*.99999;}`,
    fragmentShader: `varying vec3 vDir;
uniform vec3 zenith;
uniform vec3 soil;
uniform float clouds;
${AIR}
float speck(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
${STARS}
float grain(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(speck(i),speck(i+vec2(1.,0.)),f.x),mix(speck(i+vec2(0.,1.)),speck(i+1.),f.x),f.y);
}
float billow(vec2 p){
  float sum=0.,size=.5;
  for(int i=0;i<4;i++){sum+=size*grain(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;size*=.5;}
  return sum;
}
void main(){
  vec3 d=normalize(vDir);
  vec3 air=airColor(d);
  vec3 c=mix(air,zenith,pow(clamp(d.y,0.,1.),.55));
  if(d.y>.004){
    if(stars>0.)c+=starlight(d);
    // The disc of the sun, or of the moon.
    float off=distance(d,sun);
    if(stars>-.5&&stars<1.5)c+=shine*(2.6*smoothstep(.024,.019,off)+.35*exp(-off*9.));
    // A flat sheet of clouds runs to the horizon.
    vec2 p=d.xz/(d.y+.09)*1.25+vec2(4.7,1.3);
    float body=billow(p);
    float thick=smoothstep(1.02-clouds,1.36-clouds*.95,body+.22);
    float lit=clamp(.5+2.6*(body-billow(p+normalize(sun.xz+1e-4)*.16)),0.,1.);
    vec3 cloud=mix(mix(air,zenith,.35)*.78,mix(air,shine,.6)*1.22,lit);
    c=mix(c,cloud,thick*smoothstep(.0,.07,d.y)*.9);
  }
  c=mix(c,soil,smoothstep(0.,-.35,d.y));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
}

/** Shows a city from the air. Nothing is drawn while nothing moves. */
export async function createCityStage(
  canvas: HTMLCanvasElement,
  city: City,
  calm: boolean,
  arrival = false,
  onScale?: (scale: ModelScale | undefined) => void,
  signal?: AbortSignal,
  asset?: ModelAsset,
) {
  const phone = Math.min(innerWidth, innerHeight) < 600 || innerWidth < 900;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const file = await loadCityModel(modelFile(asset ?? city.slug, phone), loader, signal);

  // Smooth outlines of leaves leave an alpha behind that must not let the page through.
  // There may have been an abort between the loader's final check and this
  // continuation. Do not allocate a renderer for an abandoned decoded model.
  let renderer: WebGLRenderer;
  try {
    signal?.throwIfAborted();
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false });
  } catch (error) {
    disposeParsedCityModel(file);
    throw error;
  }
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const towards = direction(city.sun);
  const air: Air = {
    sun: { value: towards },
    haze: { value: new Color() },
    shine: { value: new Color() },
    density: { value: city.haze },
    clouds: { value: 0 },
    stars: { value: 0 },
    leaves: { value: leafSheet() },
  };
  const scene = new Scene();
  const zenith = new Color();
  const soil = new Color();
  const sky = new Mesh(new SphereGeometry(10, 32, 16), skyMaterial(air, zenith, soil));
  sky.frustumCulled = false;
  const dome = new Scene();
  scene.add(sky);
  const lamp = new DirectionalLight();
  let surroundings: WebGLRenderTarget | undefined;
  let inside = false;
  /** Air, sun and shadows of the part of the model on show. */
  let land: CityView['apart'];
  /** Place and size of the last shadow map. */
  let lit = '';

  /** Sky, haze and sun of the open air or of the halls under a mountain. */
  function breathe({ inside: hall, apart = city }: CityView) {
    const next = !!hall;
    if (inside === next && land === apart) return;
    inside = next;
    land = apart;
    lit = '';
    const mood = next ? UNDERGROUND : WEATHER[land.weather];
    towards.copy(direction(next ? UNDERGROUND_SUN : land.sun));
    air.haze.value.set(mood.haze);
    air.shine.value.set(mood.shine);
    air.density.value = next ? UNDERGROUND_HAZE : land.haze;
    air.clouds.value = mood.clouds;
    air.stars.value = mood.stars;
    zenith.set(mood.zenith);
    soil.set(mood.soil);
    renderer.toneMappingExposure = mood.exposure;
    lamp.color.set(mood.sun);
    lamp.intensity = mood.sunPower;
    surroundings?.dispose();
    const generator = new PMREMGenerator(renderer);
    surroundings = generator.fromScene(dome.add(sky), 0.04);
    generator.dispose();
    if (next) {
      // The light of many lamps comes from all sides, yet the far end stays dark.
      for (const color of [air.haze.value, air.shine.value, zenith, soil]) color.set(DARK);
    }
    scene.add(sky);
    scene.environment = surroundings.texture;
    scene.environmentIntensity = mood.sky;
  }

  lamp.castShadow = true;
  const side = Math.min(renderer.capabilities.maxTextureSize, phone ? 2048 : 4096);
  lamp.shadow.mapSize = new Vector2(side, side);
  lamp.shadow.radius = 1.6;
  scene.add(lamp, lamp.target);

  const material = cityMaterial(air);
  const shadow = leafShadow(air.leaves);
  const model = new Group().add(file.scene);
  const meshes: Mesh<BufferGeometry>[] = [];
  file.scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    for (const source of Array.isArray(object.material) ? object.material : [object.material])
      source.dispose();
    object.material = material;
    object.castShadow = object.receiveShadow = true;
    object.customDepthMaterial = shadow;
    meshes.push(object);
  });
  // Keep only the original decoded city surfaces, not the synthetic spray meshes.
  const groundSurfaces = [...meshes];
  const groundEyes = new Map<CityView, Vector3 | null>();
  const mist = cityMaterial(air, true);
  for (const mesh of [...meshes]) {
    const drops = dropsOf(mesh.geometry);
    if (!drops) continue;
    const cloud = new Mesh<BufferGeometry>(drops, mist);
    mesh.add(cloud);
    meshes.push(cloud);
  }
  scene.add(model);

  const camera = new PerspectiveCamera(FIELD, 1, 1, 9000);
  let view: CityView | undefined;
  let ground: GroundLook | undefined;
  let pose: Pose = { at: new Vector3(), turn: 0, lift: 0.4, distance: 900 };
  let flight: { from: Pose; to: Pose; start: number; time: number } | undefined;
  const drift = { x: 0, y: 0 };
  let holding = false;
  let frame = 0;
  let last = 0;
  let scaleKey = '';

  function poseFor(target: CityView): Pose {
    const [x, y, z] = target.at;
    // A tall frame steps back so that the width still fits. In a room that would end behind the wall.
    const fit = target.inside ? 1 : Math.max(1, 1.35 / camera.aspect) ** 0.8;
    return {
      at: new Vector3(x, z, -y),
      turn: MathUtils.degToRad(target.from),
      lift: MathUtils.degToRad(
        target.portraitLift === undefined
          ? target.lift
          : MathUtils.lerp(
              target.lift,
              target.portraitLift,
              1 - MathUtils.smoothstep(camera.aspect, 0.55, 1),
            ),
      ),
      distance: target.distance * fit,
    };
  }

  /** The shadow map follows the eye in steps, so that near walls get finer shadows. */
  function light() {
    const { radius } = land ?? city;
    const half = Math.min(radius, 2 ** Math.ceil(Math.log2(pose.distance * 0.75)));
    const grid = half / 4;
    const far = half >= radius && !inside && land === city;
    const x = far ? 0 : Math.round(pose.at.x / grid) * grid;
    const z = far ? 0 : Math.round(pose.at.z / grid) * grid;
    const key = `${half} ${x} ${z}`;
    if (key === lit) return;
    lit = key;
    const high = pose.at.y;
    lamp.target.position.set(x, high, z);
    lamp.position.set(x, high, z).addScaledVector(towards, radius * 2);
    const box = lamp.shadow.camera;
    box.left = box.bottom = -half;
    box.right = box.top = half;
    box.near = 1;
    box.far = radius * 4;
    box.updateProjectionMatrix();
    lamp.shadow.normalBias = (half / side) * 3.2;
    lamp.shadow.bias = -0.0004;
    renderer.shadowMap.needsUpdate = true;
  }

  function place() {
    if (ground) {
      camera.position.copy(ground.eye);
      camera.fov = groundField(ground, camera.aspect);
      camera.near = 0.15;
      camera.far = ground.focusDistance + (land ?? city).radius * 6;
      camera.updateProjectionMatrix();
      camera.lookAt(groundTarget(ground));
      return;
    }
    camera.fov = FIELD;
    const flat = Math.cos(pose.lift) * pose.distance;
    camera.position.set(
      pose.at.x + flat * Math.cos(pose.turn),
      pose.at.y + Math.sin(pose.lift) * pose.distance,
      pose.at.z - flat * Math.sin(pose.turn),
    );
    camera.near = Math.max(0.4, pose.distance * 0.03);
    camera.far = pose.distance + (land ?? city).radius * 6;
    camera.updateProjectionMatrix();
    camera.lookAt(pose.at);
  }

  function draw(now: number) {
    frame = 0;
    const gap = Math.min(50, now - last || 16);
    last = now;
    let moving = false;
    if (flight) {
      const t = Math.min(1, (now - flight.start) / flight.time);
      const k = smooth(t);
      const { from, to } = flight;
      const mix = (a: number, b: number) => a + (b - a) * k;
      const round = Math.atan2(Math.sin(to.turn - from.turn), Math.cos(to.turn - from.turn));
      pose = {
        at: from.at.clone().lerp(to.at, k),
        turn: from.turn + round * k,
        lift: mix(from.lift, to.lift),
        distance: Math.exp(mix(Math.log(from.distance), Math.log(to.distance))),
      };
      if (t < 1) moving = true;
      else flight = undefined;
    } else if (!holding && Math.hypot(drift.x, drift.y) > 0.0004) {
      spin(drift.x * (gap / 16), drift.y * (gap / 16));
      const fade = Math.pow(0.93, gap / 16);
      drift.x *= fade;
      drift.y *= fade;
      moving = true;
    }
    place();
    if (!moving || !lit) light();
    renderer.render(scene, camera);
    if (onScale) {
      const scale = modelScale(
        ground?.focusDistance ?? pose.distance,
        camera.fov,
        canvas.clientWidth,
        canvas.clientHeight,
      );
      const key = scale ? `${scale.metres}:${scale.pixels}` : '';
      if (key !== scaleKey) {
        scaleKey = key;
        onScale(scale);
      }
    }
    if (moving) request();
  }
  function request() {
    frame ||= requestAnimationFrame(draw);
  }
  function spin(x: number, y: number) {
    pose.turn -= x;
    // A view that looks up at the sky keeps its place until the eye is raised.
    pose.lift = MathUtils.clamp(pose.lift + y, Math.min(LOWEST, pose.lift), HIGHEST);
  }
  function still() {
    flight = undefined;
    drift.x = drift.y = 0;
  }

  const together = (a: CityView, b: CityView) =>
    !!a.inside === !!b.inside && a.apart === b.apart && a.asset === b.asset;

  function show(next: CityView) {
    // Halls and lands apart stand far from the gate, so the way between them is a cut.
    const opening = !view || !together(view, next);
    const descent = arrival && !view;
    const leavingGround = !!ground;
    view = next;
    breathe(next);
    const to = poseFor(next);
    still();
    ground = undefined;
    delete canvas.dataset['groundView'];
    if (next.ground) {
      let eye = groundEyes.get(next);
      if (eye === undefined) {
        model.updateMatrixWorld(true);
        eye = standingEye(next.ground, groundSurfaces) ?? null;
        groundEyes.set(next, eye);
      }
      if (eye) ground = groundLook(next, eye);
      canvas.dataset['groundView'] = ground ? 'active' : 'unavailable';
    }
    // Orbiting down into a standing station can travel through hills or walls.
    // Switch deliberately between the aerial orbit and the fixed eye instead.
    if (ground || next.ground || leavingGround) {
      pose = to;
      if (ground) pose.distance = ground.focusDistance;
      request();
      return;
    }
    if (calm) pose = to;
    else {
      // The map has north at the top, so the eye drops in from there and only then turns.
      const from = descent
        ? { ...to, turn: -Math.PI / 2, lift: HIGHEST, distance: to.distance * 1.15 }
        : opening
          ? { ...to, turn: to.turn + 0.7, lift: to.lift + 0.12, distance: to.distance * 1.3 }
          : { ...pose };
      flight = { from, to, start: performance.now(), time: descent ? DESCENT : HOP };
    }
    request();
  }

  return {
    resize() {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) return;
      const first = !lit;
      renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.75 : 2));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      if (view && first) {
        // The frame got its size before the first picture, so the opening starts again.
        const opening = view;
        view = undefined;
        show(opening);
      }
      request();
    },
    show,
    /** Turns by a part of the frame, one whole width being half a turn. */
    rotate(x: number, y: number) {
      still();
      const slow = 0.8;
      if (ground) {
        turnGround(ground, x * Math.PI * slow, y * Math.PI * slow * 0.6);
        request();
        return;
      }
      spin(x * Math.PI * slow, y * Math.PI * slow * 0.6);
      drift.x = calm ? 0 : x * Math.PI * slow;
      drift.y = calm ? 0 : y * Math.PI * slow * 0.6;
      request();
    },
    step(angle: number) {
      still();
      if (ground) {
        turnGround(ground, -angle, 0);
        request();
        return;
      }
      const to = { ...pose, turn: pose.turn - angle };
      if (calm) pose = to;
      else flight = { from: { ...pose }, to, start: performance.now(), time: HOP };
      request();
    },
    /** Slides over the ground. */
    move(x: number, y: number) {
      still();
      if (ground) {
        turnGround(ground, x * Math.PI * camera.aspect, y * Math.PI * 0.6);
        request();
        return;
      }
      const height = 2 * REACH * pose.distance;
      const right = x * height * camera.aspect;
      const ahead = (y * height) / Math.max(0.35, Math.sin(pose.lift));
      const { turn: t } = pose;
      pose.at.x += right * Math.sin(t) - ahead * Math.cos(t);
      pose.at.z += right * Math.cos(t) + ahead * Math.sin(t);
      const [cx, cz] = view?.inside || view?.apart ? [view.at[0], -view.at[1]] : [0, 0];
      const flat = Math.hypot(pose.at.x - cx, pose.at.z - cz);
      const limit = view?.inside
        ? 90
        : view?.apart
          ? view.apart.radius * 0.7
          : Math.max(city.radius * 0.7, Math.hypot(view?.at[0] ?? 0, view?.at[1] ?? 0) + 60);
      if (flat > limit) {
        pose.at.x = cx + ((pose.at.x - cx) * limit) / flat;
        pose.at.z = cz + ((pose.at.z - cz) * limit) / flat;
      }
      request();
    },
    zoom(factor: number) {
      still();
      if (ground) {
        zoomGround(ground, factor);
        request();
        return;
      }
      const near = city.views.filter((other) => !view || together(view, other));
      const widest = Math.max(...near.map((other) => poseFor(other).distance));
      const most = view?.inside ? poseFor(view).distance : widest;
      const least = view?.inside ? 6 : city.radius * 0.06;
      pose.distance = MathUtils.clamp(pose.distance / factor, least, most * 1.5);
      request();
    },
    hold(active: boolean) {
      holding = active;
      if (active) still();
      else request();
    },
    dispose() {
      cancelAnimationFrame(frame);
      // Late abandoned stages have never called show; do not clear a marker
      // owned by a newer stage on the same canvas.
      if (view) delete canvas.dataset['groundView'];
      groundEyes.clear();
      for (const mesh of meshes) mesh.geometry.dispose();
      material.dispose();
      mist.dispose();
      shadow.dispose();
      air.leaves.value.dispose();
      sky.geometry.dispose();
      sky.material.dispose();
      surroundings?.dispose();
      lamp.dispose();
      renderer.dispose();
    },
  };
}
