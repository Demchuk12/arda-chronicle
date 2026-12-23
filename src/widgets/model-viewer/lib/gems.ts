import {
  AdditiveBlending,
  Color,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshPhysicalMaterial,
  ShaderMaterial,
  SphereGeometry,
} from 'three';
import { gold, into, jewel, metal, mithril, silver } from './metals';
import { bar, hose, line, turned, type Spot } from './shapes';
import { cutGem, GOLD_LIGHT, haloOf, SILVER_LIGHT } from './silmarils';

const TURN = Math.PI * 2;

/** The Heart of the Mountain: a pale globe that the Dwarves cut into many facets. */
export function buildArkenstone(): Group {
  const model = new Group();
  const tones = [new Color(0.62, 0.7, 0.8), new Color(0.76, 0.74, 0.7)] as const;
  const stone = cutGem({ size: 1.6, tones, turn: 0.13, rainbow: 0.6, globe: true });
  const halo = haloOf(3.3, new Color(0.3, 0.37, 0.5));
  model.add(stone, halo);
  return model;
}

/** A green stone in a silver brooch wrought like an eagle with outspread wings. */
export function buildElessar(): Group {
  const model = new Group();
  const put = into(model);
  const body = silver();
  const bright = mithril();
  const feather = (from: Spot, angle: number, long: number, wide: number, lift: number) => {
    const shape = bar(
      (t) => [0, t * long],
      (t) => wide * Math.min(1, t / 0.12 + 0.35) * (1 - Math.max(0, (t - 0.72) / 0.28) ** 2.2),
      (t) => 0.05 * (1 - 0.6 * t),
      { rows: 30, sides: 12 },
    );
    shape.rotateX(-0.06);
    shape.rotateZ(angle);
    shape.translate(from[0], from[1], from[2] + lift);
    // The shaft stands out along the middle of the vane.
    const tip: Spot = [
      from[0] - Math.sin(angle) * long * 0.94,
      from[1] + Math.cos(angle) * long * 0.94,
      from[2] + lift + 0.03 - long * 0.056,
    ];
    return {
      vane: shape,
      shaft: hose(
        line([from[0], from[1], from[2] + lift + 0.05], tip),
        (t) => 0.018 * (1 - 0.7 * t),
        {
          rows: 12,
          sides: 6,
        },
      ),
    };
  };
  for (const hand of [-1, 1]) {
    // Long flight feathers first, two rows of coverts over them.
    for (const [count, long, wide, lift, reach] of [
      [11, 2.0, 0.15, 0, 1.55],
      [9, 1.15, 0.15, 0.09, 1.35],
      [7, 0.62, 0.14, 0.17, 1.2],
    ] as const)
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const x = hand * (0.5 + reach * t);
        const y = 0.36 + 0.95 * Math.sin(t * 1.9) * (0.4 + 0.6 * t);
        const angle = -hand * (2.75 - 1.85 * t ** 1.3);
        const { vane, shaft } = feather([x, y, 0], angle, long * (0.62 + 0.5 * t), wide, lift);
        put(i % 2 ? body : bright, vane);
        put(body, shaft);
      }
    // The arm of the wing.
    put(
      body,
      hose(
        line(
          [hand * 0.4, 0.3, 0.2],
          [hand * 0.95, 0.72, 0.26],
          [hand * 1.5, 1.24, 0.25],
          [hand * 2.1, 1.38, 0.2],
        ),
        (t) => 0.17 * (1 - 0.62 * t),
        { rows: 50, flat: 0.8 },
      ),
    );
    // A leg with three claws.
    for (const claw of [-1, 0, 1])
      put(
        body,
        hose(
          line(
            [hand * 0.36, -0.85, 0.14],
            [hand * (0.46 + 0.1 * claw), -1.2, 0.3],
            [hand * (0.5 + 0.17 * claw), -1.42, 0.16],
          ),
          (t) => 0.075 * (1 - 0.85 * t),
          { rows: 20, sides: 10 },
        ),
      );
  }
  for (let i = 0; i < 7; i++) {
    const { vane, shaft } = feather(
      [0.09 * (i - 3), -0.8, -0.02],
      Math.PI + (i - 3) * 0.14,
      1.35 - 0.05 * Math.abs(i - 3),
      0.15,
      0.02 * (i % 2),
    );
    put(i % 2 ? body : bright, vane);
    put(body, shaft);
  }
  const trunk = new SphereGeometry(1, 40, 28);
  trunk.scale(0.66, 1.02, 0.26);
  put(body, trunk);
  // The head looks aside.
  put(
    body,
    hose(
      line([0, 0.6, 0.05], [0.02, 0.95, 0.14], [0.09, 1.2, 0.16], [0.26, 1.28, 0.16]),
      (t) => 0.36 - 0.15 * t + 0.03 * Math.sin(t * 9),
      { rows: 40, flat: 0.9 },
    ),
    hose(
      line([0.3, 1.3, 0.16], [0.5, 1.31, 0.16], [0.62, 1.22, 0.16], [0.61, 1.08, 0.16]),
      (t) => 0.15 * (1 - 0.9 * t),
      { rows: 30 },
    ),
  );
  const head = new SphereGeometry(0.21, 28, 20);
  head.translate(0.2, 1.29, 0.16);
  put(body, head);
  const eye = new SphereGeometry(0.045, 14, 10);
  eye.translate(0.27, 1.35, 0.345);
  put(jewel(0x18b45a, 0.7), eye);
  const seat = turned([
    [0.5, 0],
    [0.66, 0.05],
    [0.68, 0.2],
    [0.6, 0.28],
    [0.56, 0.2],
  ]);
  seat.rotateX(Math.PI / 2);
  seat.translate(0, 0.05, 0.17);
  put(bright, seat);
  for (let i = 0; i < 24; i++) {
    const bead = new SphereGeometry(0.036, 10, 8);
    bead.translate(Math.cos((i / 24) * TURN) * 0.71, 0.05 + Math.sin((i / 24) * TURN) * 0.71, 0.31);
    put(bright, bead);
  }
  const stone = cutGem({
    size: 0.6,
    tones: [new Color(0.05, 0.85, 0.3), new Color(0.35, 1, 0.35)],
    turn: 0.2,
  });
  stone.rotation.x = Math.PI / 2;
  stone.position.set(0, 0.05, 0.36);
  const halo = haloOf(1.25, new Color(0.1, 0.75, 0.25));
  halo.position.copy(stone.position);
  model.add(stone, halo);
  return model;
}

/** Fire and shadow that move within dark glass. */
const DEEP = /* glsl */ `
varying vec3 vNormalView;
varying vec3 vSight;
float hash(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
float noise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec2 e=vec2(0.,1.);
  return mix(mix(mix(hash(i),hash(i+e.yxx),f.x),mix(hash(i+e.xyx),hash(i+e.yyx),f.x),f.y),
    mix(mix(hash(i+e.xxy),hash(i+e.yxy),f.x),mix(hash(i+e.xyy),hash(i+e.yyy),f.x),f.y),f.z);
}
void main(){
  vec3 look=normalize(-vSight);
  vec3 spot=normalize(vNormalView);
  vec3 way=refract(look,spot,1./1.45);
  vec3 sum=vec3(0.);
  // Walk through the globe and gather what glows there.
  for(int i=0;i<14;i++){
    spot+=way*.12;
    float r=length(spot);
    float cloud=.6*noise(spot*3.1+2.)+.3*noise(spot*6.7)+.15*noise(spot*13.);
    float heart=exp(-r*r*15.);
    float veil=smoothstep(.5,.78,cloud)*smoothstep(1.,.3,r);
    sum+=heart*mix(vec3(.5,.05,.01),vec3(1.,.5,.12),smoothstep(.45,.75,cloud))*.1;
    sum+=veil*vec3(.05,.02,.04)*.035;
  }
  gl_FragColor=vec4(sum,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const DEEP_VERTEX = /* glsl */ `
varying vec3 vNormalView;
varying vec3 vSight;
void main(){
  vec4 spot=modelViewMatrix*vec4(position,1.);
  vNormalView=normalMatrix*normal;
  vSight=-spot.xyz;
  gl_Position=projectionMatrix*spot;
}`;

/** A globe of dark crystal on a low stand. */
export function buildPalantir(): Group {
  const model = new Group();
  const put = into(model);
  const globe = new SphereGeometry(1.7, 96, 64);
  put(
    new MeshPhysicalMaterial({
      color: 0x07070b,
      roughness: 0.03,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
    }),
    globe,
  );
  const depths = new Mesh(
    new SphereGeometry(1.702, 96, 64),
    new ShaderMaterial({
      vertexShader: DEEP_VERTEX,
      fragmentShader: DEEP,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  model.add(depths);
  const stand = metal(0x2b2d33, 0.42);
  stand.metalness = 0.6;
  put(
    stand,
    turned(
      [
        [0.6, -1.95],
        [1.35, -1.95],
        [1.4, -1.88],
        [1.32, -1.78],
        [1.1, -1.7],
        [1.02, -1.52],
        [1.1, -1.4],
        [1.16, -1.3],
        [1.08, -1.28],
        [0.9, -1.45],
      ],
      96,
    ),
  );
  for (const y of [-1.86, -1.36]) {
    const thread = turned(
      [
        [1.0, -0.02],
        [1.0, 0.02],
      ].map(([r, h]) => [r * (y < -1.5 ? 1.42 : 1.16), h] as const),
      96,
    );
    thread.translate(0, y, 0);
    put(silver(), thread);
  }
  return model;
}

/** A small crystal phial with the light of Eärendil's star in water. */
export function buildPhial(): Group {
  const model = new Group();
  const put = into(model);
  const outer = [
    [0.001, -2.1],
    [0.2, -2.06],
    [0.46, -1.86],
    [0.64, -1.5],
    [0.7, -1.05],
    [0.62, -0.5],
    [0.44, 0.05],
    [0.28, 0.5],
    [0.21, 0.85],
    [0.21, 1.12],
  ] as const;
  const glass = new MeshPhysicalMaterial({
    color: 0xdcecff,
    transparent: true,
    opacity: 0.34,
    roughness: 0.03,
    clearcoat: 1,
    side: DoubleSide,
    depthWrite: false,
    flatShading: true,
  });
  const water = new MeshPhysicalMaterial({
    color: 0xa9d4ff,
    transparent: true,
    opacity: 0.2,
    roughness: 0.1,
    emissive: new Color(0x9cc8ff),
    emissiveIntensity: 0.75,
    depthWrite: false,
  });
  put(
    water,
    turned(
      [...outer.slice(0, 7).map(([r, y]) => [r * 0.86, y * 0.97] as const), [0.001, 0.02]],
      48,
    ),
  );
  // Ten flat sides catch the windows of the hall.
  put(glass, turned(outer, 10));
  put(
    mithril(),
    turned([
      [0.23, 0.98],
      [0.3, 1.0],
      [0.27, 1.06],
      [0.31, 1.13],
      [0.27, 1.2],
      [0.24, 1.2],
    ]),
  );
  const stopper = cutGem({ size: 0.33, tones: [SILVER_LIGHT, new Color(1, 1, 1)], turn: 0.4 });
  stopper.position.set(0, 1.5, 0);
  model.add(stopper);
  // Leaves of silver hold the glass from below.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TURN;
    const at = (r: number, y: number): Spot => [Math.cos(a) * r, y, Math.sin(a) * r];
    put(
      mithril(),
      hose(
        line(at(0.05, -2.14), at(0.42, -1.96), at(0.68, -1.55), at(0.75, -1.05)),
        (t) => 0.02 + 0.055 * Math.sin(Math.PI * t) ** 2,
        { rows: 40, sides: 10, flat: 0.35 },
      ),
    );
  }
  const star = new Mesh(new IcosahedronGeometry(0.13, 3), jewel(0xffffff, 3));
  star.position.y = -1.05;
  const near = haloOf(1.0, new Color(1, 1, 1));
  const far = haloOf(3.1, SILVER_LIGHT);
  near.position.y = far.position.y = -1.05;
  // The star shines through the glass, so it is drawn after it.
  near.renderOrder = 2;
  model.add(star, near, far);
  return model;
}

/** The Necklace of the Dwarves: a net of gold with gems of Valinor, and the Silmaril set in it. */
export function buildNauglamir(): Group {
  const model = new Group();
  const put = into(model);
  const body = gold();
  // Around the neck, open at the back, and falling to the breast.
  const drape = (angle: number, drop: number): Spot => {
    const front = (1 + Math.cos(angle)) / 2;
    return [
      Math.sin(angle) * (2.35 + 0.42 * drop),
      1.5 - 2.35 * front ** 1.5 - drop * (0.35 + 0.75 * front),
      Math.cos(angle) * (1.35 + 0.2 * drop) - 0.6,
    ];
  };
  const rows = [0, 0.62, 1.2];
  const tones = [0xb80f12, 0x0f3fc4, 0x067a36, 0xdfe8f2, 0x6a1fb0, 0xd06a08];
  const stones = tones.map((tone) => jewel(tone, 0.12));
  rows.forEach((drop, row) => {
    const reach = 2.75 - row * 0.62;
    const strand = Array.from({ length: 41 }, (_, i) => drape(-reach + (i / 40) * 2 * reach, drop));
    for (const phase of [0, Math.PI])
      put(
        body,
        hose(
          line(
            ...Array.from({ length: 281 }, (_, i): Spot => {
              const [x, y, z] = drape(-reach + (i / 280) * 2 * reach, drop);
              const twist = i * 0.62 + phase;
              return [
                x + 0.03 * Math.cos(twist),
                y + 0.045 * Math.sin(twist),
                z + 0.03 * Math.cos(twist),
              ];
            }),
          ),
          () => 0.032,
          { rows: 560, sides: 7 },
        ),
      );
    for (let i = 1; i < strand.length - 1; i += 2) {
      const [x, y, z] = strand[i];
      const angle = -reach + (i / 40) * 2 * reach;
      if (row === 2 && Math.abs(angle) < 0.35) continue;
      const big = (i >> 1) % 2 === 0;
      const size = (big ? 0.15 : 0.085) * (1 + 0.25 * Math.cos(angle));
      const seat = turned(
        [
          [size * 0.7, -0.03],
          [size * 1.35, 0],
          [size * 1.4, size * 0.4],
          [size * 1.1, size * 0.55],
        ],
        24,
      );
      seat.rotateX(Math.PI / 2);
      seat.rotateY(angle);
      seat.translate(x, y, z);
      put(body, seat);
      const gem = new SphereGeometry(size, 18, 12);
      gem.scale(1, 1, 0.7);
      gem.translate(0, 0, size * 0.35);
      gem.rotateY(angle);
      gem.translate(x, y, z);
      put(stones[((i >> 1) + row * 2) % stones.length], gem);
    }
  });
  // Slanting threads knit the strands into a net.
  for (let row = 0; row < 2; row++) {
    const reach = 2.2 - row * 0.6;
    const count = 26 - row * 6;
    for (let i = 0; i <= count; i++)
      for (const slant of [-1, 1]) {
        const a = -reach + (i / count) * 2 * reach;
        const b = a + (slant * reach) / count;
        const middle = (a + b) / 2;
        put(
          body,
          hose(
            line(
              drape(a, rows[row]),
              drape(middle, (rows[row] + rows[row + 1]) / 2 + 0.05),
              drape(b, rows[row + 1]),
            ),
            () => 0.017,
            { rows: 12, sides: 5 },
          ),
        );
      }
  }
  const [x, y, z] = drape(0, 1.55);
  const silmaril = cutGem({ size: 0.46, tones: [SILVER_LIGHT, GOLD_LIGHT], turn: 0.2 });
  const near = haloOf(1.35, GOLD_LIGHT.clone().lerp(SILVER_LIGHT, 0.5));
  for (const part of [silmaril, near]) part.position.set(x, y, z + 0.2);
  model.add(silmaril, near);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TURN;
    const at = (r: number, forward: number): Spot => [
      x + Math.cos(a) * r,
      y + Math.sin(a) * r,
      z + forward,
    ];
    put(
      body,
      hose(
        line(at(0.28, -0.12), at(0.56, 0.05), at(0.54, 0.3), at(0.41, 0.42)),
        (t) => 0.055 * (1 - 0.7 * t),
        { rows: 24, sides: 10 },
      ),
    );
  }
  for (const [side, drop] of [
    [-0.55, 0.62],
    [0, 0.95],
    [0.55, 0.62],
  ] as const) {
    const pearl = new SphereGeometry(0.13, 20, 14);
    pearl.scale(0.8, 1.35, 0.8);
    pearl.translate(x + side, y - drop, z + 0.1);
    put(stones[3], pearl);
    put(
      body,
      hose(
        line([x + side * 0.55, y - 0.36, z + 0.1], [x + side, y - drop + 0.16, z + 0.1]),
        () => 0.022,
        { rows: 6, sides: 6 },
      ),
    );
  }
  return model;
}

/** The Star of the North: white Elvish crystal on a fillet of mithril. */
export function buildElendilmir(): Group {
  const model = new Group();
  const put = into(model);
  const body = mithril();
  const [wide, deep] = [2.1, 2.55];
  const round = (angle: number, y: number, out = 0): Spot => [
    Math.sin(angle) * (wide + out),
    y + 0.28 * Math.max(0, Math.cos(angle)) ** 3,
    Math.cos(angle) * (deep + out) - 1.2,
  ];
  // Three slender bands plait along the brow.
  for (let k = 0; k < 3; k++) {
    const points = Array.from({ length: 180 }, (_, i): Spot => {
      const angle = 0.13 + (i / 179) * (TURN - 0.26);
      const phase = angle * 9 + (k * TURN) / 3;
      return round(angle, 0.12 * Math.sin(phase), 0.05 * Math.cos(phase));
    });
    put(
      body,
      hose(line(...points), () => 0.046, { rows: 420, sides: 10 }),
    );
  }
  for (const y of [-0.22, 0.22]) {
    const points = Array.from({ length: 80 }, (_, i) => round((i / 79) * TURN, y));
    put(
      body,
      hose(line(...points), () => 0.028, { rows: 240, sides: 8 }),
    );
  }
  const [x, y, z] = round(0, 0, 0.12);
  const crystal = new MeshPhysicalMaterial({
    color: 0x9db8d6,
    roughness: 0.03,
    clearcoat: 1,
    flatShading: true,
    side: DoubleSide,
    emissive: new Color(0x86b4ff),
    emissiveIntensity: 0.12,
  });
  // Rays of a star: long ones up, down and to the sides, short ones between them.
  for (let i = 0; i < 8; i++) {
    const long = i % 2 ? 0.62 : i === 0 ? 1.05 : 0.9;
    const ray = turned(
      [
        [0.001, 0],
        [0.17, 0.2],
        [0.001, long],
      ],
      4,
    );
    ray.rotateY(Math.PI / 4);
    ray.scale(1, 1, 0.75);
    ray.rotateZ((i / 8) * TURN);
    ray.translate(x, y, z);
    put(crystal, ray);
  }
  const heart = cutGem({ size: 0.3, tones: [SILVER_LIGHT, new Color(1, 1, 1)], turn: 0.1 });
  heart.rotation.x = Math.PI / 2;
  heart.position.set(x, y, z + 0.1);
  const near = haloOf(0.6, new Color(0.7, 0.8, 1));
  const far = haloOf(2.1, SILVER_LIGHT.clone().multiplyScalar(0.28));
  near.position.copy(heart.position);
  far.position.copy(heart.position);
  model.add(heart, near, far);
  return model;
}
