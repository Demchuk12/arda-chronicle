import {
  ACESFilmicToneMapping,
  BackSide,
  BoxGeometry,
  Color,
  DirectionalLight,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Scene,
  Texture,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three';
import type { Exhibit, ExhibitView } from '../config/exhibits';
import { buildAnduril } from './anduril';
import { buildAiglos, buildAngrist, buildRingil, buildSting } from './arms';
import {
  buildArkenstone,
  buildElendilmir,
  buildElessar,
  buildNauglamir,
  buildPalantir,
  buildPhial,
} from './gems';
import { buildDragonHelm, buildHorn, buildMithrilCoat } from './gear';
import { buildGurthang } from './gurthang';
import {
  buildBarahirRing,
  buildNarya,
  buildNenya,
  buildNineRings,
  buildOneRing,
  buildSevenRings,
  buildVilya,
} from './rings';
import { buildSilmarils } from './silmarils';

const MODELS: Readonly<Record<string, (anisotropy: number) => Group>> = {
  'narsil-anduril': buildAnduril,
  gurthang: buildGurthang,
  silmarils: buildSilmarils,
  'one-ring': buildOneRing,
  narya: buildNarya,
  nenya: buildNenya,
  vilya: buildVilya,
  'seven-rings': buildSevenRings,
  'nine-rings': buildNineRings,
  'ring-of-barahir': buildBarahirRing,
  arkenstone: buildArkenstone,
  elessar: buildElessar,
  'orthanc-palantir': buildPalantir,
  'phial-of-galadriel': buildPhial,
  nauglamir: buildNauglamir,
  elendilmir: buildElendilmir,
  sting: buildSting,
  ringil: buildRingil,
  aiglos: buildAiglos,
  angrist: buildAngrist,
  'horn-of-boromir': buildHorn,
  'mithril-coat': buildMithrilCoat,
  'dragon-helm': buildDragonHelm,
};

const FIELD = 24;
const REACH = Math.tan(MathUtils.degToRad(FIELD / 2));
const ACROSS = new Vector3(1, 0, 0);
const UP = new Vector3(0, 1, 0);
const TOWARDS = new Vector3(0, 0, 1);

/** A dark hall with soft windows. Polished metal shows little but what stands around it. */
function hall() {
  const scene = new Scene();
  scene.add(
    new Mesh(
      new BoxGeometry(24, 24, 24),
      new MeshBasicMaterial({ color: new Color(0.1, 0.115, 0.145), side: BackSide }),
    ),
  );
  const window = (
    [x, y, z]: readonly [number, number, number],
    [width, height]: readonly [number, number],
    [r, g, b]: readonly [number, number, number],
  ) => {
    const pane = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ color: new Color(r, g, b) }),
    );
    pane.position.set(x, y, z);
    pane.lookAt(0, 0, 0);
    scene.add(pane);
  };
  window([-7, 7, 6], [7, 5], [9, 10, 12]);
  window([9, 2, 3], [2.2, 10], [8, 6.2, 4]);
  window([-9, -2, -1], [1.6, 11], [4, 5, 7]);
  window([2, -9, 5], [9, 1.6], [2.2, 1.9, 1.6]);
  window([1, 9, -4], [10, 2.4], [6, 6.5, 7.5]);
  window([0, 1, 11], [4, 1.2], [2.4, 2.5, 2.7]);
  window([3, 0, -10], [6, 6], [1.4, 1.7, 2.2]);
  window([-3, -4, 10], [8, 5], [0.5, 0.56, 0.68]);
  window([6, 5, 8], [6, 5], [1.1, 1.05, 1]);
  return scene;
}

interface Pose {
  turn: Quaternion;
  focus: number;
  /** Shift of the picture in decimetres. */
  x: number;
  y: number;
  distance: number;
}

/** Shows one model. The model turns and the light stands still, so reflections run along it. */
export function createStage(
  canvas: HTMLCanvasElement,
  { slug, upright }: Pick<Exhibit, 'slug' | 'upright'>,
  calm: boolean,
) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new Scene();
  const camera = new PerspectiveCamera(FIELD, 1, 0.5, 200);
  const generator = new PMREMGenerator(renderer);
  const room = hall();
  const surroundings = generator.fromScene(room, 0.02);
  release(room);
  generator.dispose();
  scene.environment = surroundings.texture;
  const lamp = new DirectionalLight(0xfff1dc, 1.6);
  lamp.position.set(-4, 6, 7);
  scene.add(lamp);
  const model = MODELS[slug](renderer.capabilities.getMaxAnisotropy());
  const pivot = new Group().add(model);
  scene.add(pivot);

  let view: ExhibitView | undefined;
  let pose: Pose = { turn: new Quaternion(), focus: 0, x: 0, y: 0, distance: 40 };
  let flight: { from: Pose; to: Pose; start: number } | undefined;
  const drift = { x: 0, y: 0 };
  let holding = false;
  let frame = 0;
  let last = 0;

  /** A long model lies along the longer side of the frame. */
  const lying = () => !upright && camera.aspect > 1.05;

  function poseFor(target: ExhibitView): Pose {
    const turn = new Quaternion()
      .setFromAxisAngle(TOWARDS, lying() ? -Math.PI / 2 + 0.16 : upright ? 0 : -0.14)
      .multiply(new Quaternion().setFromAxisAngle(ACROSS, target.lean))
      .multiply(new Quaternion().setFromAxisAngle(UP, target.turn));
    const reach = REACH * (lying() ? camera.aspect : upright ? Math.min(1, camera.aspect) : 1);
    return { turn, focus: target.focus, x: 0, y: 0, distance: target.span / 2 / reach };
  }

  function draw(now: number) {
    frame = 0;
    const gap = Math.min(50, now - last || 16);
    last = now;
    let moving = false;
    if (flight) {
      const t = Math.min(1, (now - flight.start) / 900);
      const k = t * t * (3 - 2 * t);
      const { from, to } = flight;
      const mix = (a: number, b: number) => a + (b - a) * k;
      pose = {
        turn: from.turn.clone().slerp(to.turn, k),
        focus: mix(from.focus, to.focus),
        x: mix(from.x, to.x),
        y: mix(from.y, to.y),
        distance: Math.exp(mix(Math.log(from.distance), Math.log(to.distance))),
      };
      if (t < 1) moving = true;
      else flight = undefined;
    } else if (!holding && Math.hypot(drift.x, drift.y) > 0.0004) {
      spin(drift.x * (gap / 16), drift.y * (gap / 16));
      const fade = Math.pow(0.94, gap / 16);
      drift.x *= fade;
      drift.y *= fade;
      moving = true;
    }
    model.position.y = -pose.focus;
    pivot.quaternion.copy(pose.turn);
    pivot.position.set(pose.x, pose.y, 0);
    camera.position.z = pose.distance;
    renderer.render(scene, camera);
    if (moving) request();
  }
  /** Nothing is drawn while nothing moves. */
  function request() {
    frame ||= requestAnimationFrame(draw);
  }
  const turned = new Quaternion();
  function spin(x: number, y: number) {
    pose.turn.premultiply(turned.setFromAxisAngle(UP, x));
    pose.turn.premultiply(turned.setFromAxisAngle(ACROSS, y)).normalize();
  }
  function still() {
    flight = undefined;
    drift.x = drift.y = 0;
  }

  return {
    resize() {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) return;
      const wasLying = lying();
      const first = !canvas.dataset['ready'];
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      canvas.dataset['ready'] = '';
      if (view && (first || wasLying !== lying() || !flight)) {
        still();
        pose = poseFor(view);
      }
      request();
    },
    show(next: ExhibitView) {
      const opening = !view;
      view = next;
      const to = poseFor(next);
      still();
      if (calm) pose = to;
      else {
        const from = opening
          ? {
              ...to,
              distance: to.distance * 1.25,
              turn: to.turn.clone().multiply(new Quaternion().setFromAxisAngle(UP, -1.7)),
            }
          : pose;
        flight = { from, to, start: performance.now() };
      }
      request();
    },
    /** Turns by a part of the frame, one whole width being half a turn. */
    rotate(x: number, y: number) {
      still();
      spin(x * Math.PI, y * Math.PI);
      drift.x = calm ? 0 : x * Math.PI;
      drift.y = calm ? 0 : y * Math.PI;
      request();
    },
    /** A button turns the model by a fixed step. */
    step(angle: number) {
      const from = { ...pose, turn: pose.turn.clone() };
      still();
      spin(angle, 0);
      if (!calm) {
        flight = { from, to: { ...pose, turn: pose.turn.clone() }, start: performance.now() };
      }
      request();
    },
    move(x: number, y: number) {
      still();
      const height = 2 * REACH * pose.distance;
      pose.x = MathUtils.clamp(pose.x + x * height * camera.aspect, -7, 7);
      pose.y = MathUtils.clamp(pose.y - y * height, -7, 7);
      request();
    },
    zoom(factor: number) {
      still();
      const widest = view ? poseFor(view).distance : 40;
      pose.distance = MathUtils.clamp(pose.distance / factor, 2.2, Math.max(48, widest * 1.4));
      request();
    },
    hold(active: boolean) {
      holding = active;
      if (active) still();
      else request();
    },
    dispose() {
      cancelAnimationFrame(frame);
      release(scene);
      surroundings.dispose();
      renderer.dispose();
    },
  };
}
export type Stage = ReturnType<typeof createStage>;

function release(scene: Scene) {
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.geometry.dispose();
    const material = object.material as Material;
    for (const value of Object.values(material)) if (value instanceof Texture) value.dispose();
    material.dispose();
  });
}
