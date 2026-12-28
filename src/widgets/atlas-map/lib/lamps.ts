import { BufferGeometry, Float32BufferAttribute } from 'three';

/** Radius and height of a turned profile, both in units of the pillar height. */
type Profile = readonly (readonly [radius: number, height: number])[];

/** Builds one mesh out of turned and swept parts. */
class Mason {
  private readonly positions: number[] = [];
  private readonly uvs: number[] = [];
  private readonly index: number[] = [];

  /** Turns a profile around the axis. `cut` moulds the radius by angle: flutes, petals, facets. */
  turn(
    profile: Profile,
    sides: number,
    cut: (angle: number, row: number) => number = () => 1,
  ): this {
    for (const [row, [radius, height]] of profile.entries()) {
      const base = this.positions.length / 3;
      for (let i = 0; i <= sides; i++) {
        const angle = (i / sides) * Math.PI * 2;
        const reach = radius * cut(angle, row);
        this.positions.push(Math.cos(angle) * reach, height, Math.sin(angle) * reach);
        this.uvs.push(i / sides, height);
        if (row && i < sides) this.quad(base - sides - 1 + i, base + i);
      }
    }
    return this;
  }

  /** A rib of diamond section that follows a profile at one angle. */
  rib(profile: Profile, angle: number, width: number): this {
    const out = [Math.cos(angle), Math.sin(angle)];
    for (const [row, [radius, height]] of profile.entries()) {
      const base = this.positions.length / 3;
      const slim = width * (row === 0 || row === profile.length - 1 ? 0.45 : 1);
      for (let i = 0; i <= 4; i++) {
        const turn = (i / 4) * Math.PI * 2;
        const reach = radius + Math.cos(turn) * slim;
        const side = Math.sin(turn) * slim * 0.7;
        this.positions.push(out[0] * reach - out[1] * side, height, out[1] * reach + out[0] * side);
        this.uvs.push(i / 4, height);
        if (row && i < 4) this.quad(base - 5 + i, base + i);
      }
    }
    return this;
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.index);
    geometry.computeVertexNormals();
    return geometry;
  }

  private quad(below: number, above: number) {
    this.index.push(below, above, below + 1, below + 1, above, above + 1);
  }
}

/** All three lengths share one worked shaft profile, so the seams meet before the fall. */
function shaftRadius(height: number): number {
  const t = (height - 0.11) / (0.9 - 0.11);
  return 0.0385 + (0.0205 - 0.0385) * t + 0.0022 * Math.sin(Math.PI * t);
}

function shaft(foot: number, head: number, rows: number): Profile {
  return Array.from({ length: rows + 1 }, (_, i) => {
    const height = foot + ((head - foot) * i) / rows;
    return [shaftRadius(height), height];
  });
}
/** A band around the shaft. */
const band = (radius: number, height: number): Profile => [
  [radius, height - 0.012],
  [radius * 1.2, height - 0.008],
  [radius * 1.3, height],
  [radius * 1.2, height + 0.008],
  [radius, height + 0.012],
];

export interface LampShape {
  foundation: BufferGeometry;
  /** Lower, middle, and crowned lengths, each with independently closed ends. */
  sections: readonly [BufferGeometry, BufferGeometry, BufferGeometry];
  vessel: BufferGeometry;
}

/**
 * One of the two Lamps of the Valar, one unit from the ground to the middle of the vessel.
 * Illuin is cut like ice, with sharp ribs and a tall spire. Ormal is broad and round like a bud.
 */
export function raiseLamp(which: 'illuin' | 'ormal'): LampShape {
  const cold = which === 'illuin';
  const petals = cold ? 8 : 12;
  const flutes = (angle: number) => 1 - 0.085 * Math.abs(Math.sin(angle * 8));
  const foundation = new Mason()
    // Living rock, then steps of dressed stone.
    .turn(
      [
        [0.135, -0.02],
        [0.112, 0.012],
        [0.094, 0.026],
        [0.086, 0.042],
      ],
      36,
      (angle, row) =>
        1 + (row < 3 ? 0.09 * Math.sin(angle * 5 + row) + 0.06 * Math.sin(angle * 11) : 0),
    )
    .turn(
      [
        [0.086, 0.042],
        [0.078, 0.043],
        [0.077, 0.058],
        [0.068, 0.059],
        [0.067, 0.076],
        [0.057, 0.078],
        [0.052, 0.098],
        [0.044, 0.112],
      ],
      cold ? 8 : 32,
    )
    .turn(
      [
        [0.044, 0.112],
        [0, 0.112],
      ],
      cold ? 8 : 32,
    )
    .build();
  const length = (foot: number, head: number) =>
    new Mason()
      // The solid ends become visible only after the broken lengths separate.
      .turn(
        [
          [0, foot],
          [shaftRadius(foot), foot],
        ],
        64,
        flutes,
      )
      .turn(shaft(foot, head, 6), 64, flutes)
      .turn(
        [
          [shaftRadius(head), head],
          [0, head],
        ],
        64,
        flutes,
      );
  const lower = length(0.11, 0.38).turn(band(0.038, 0.13), 28).turn(band(0.034, 0.37), 28).build();
  const middle = length(0.38, 0.66).turn(band(0.029, 0.63), 28).build();
  const mason = length(0.66, 0.9).turn(band(0.0225, 0.86), 28);
  // Capital: petals open under the vessel.
  mason.turn(
    [
      [0.021, 0.885],
      [0.024, 0.9],
      [0.032, 0.918],
      [0.044, 0.934],
      [0.056, 0.944],
      [0.05, 0.949],
      [0.03, 0.95],
      [0, 0.951],
    ],
    petals * 6,
    (angle, row) => 1 + (row > 2 ? 0.17 : 0.05) * (Math.abs(Math.cos((angle * petals) / 2)) - 0.5),
  );
  const cage: Profile = cold
    ? [
        [0.034, 0.944],
        [0.05, 0.966],
        [0.0565, 0.995],
        [0.05, 1.026],
        [0.032, 1.055],
        [0.012, 1.078],
        [0.004, 1.1],
      ]
    : [
        [0.036, 0.944],
        [0.056, 0.962],
        [0.065, 0.99],
        [0.062, 1.018],
        [0.046, 1.043],
        [0.022, 1.058],
        [0.005, 1.07],
      ];
  for (let i = 0; i < petals; i++) mason.rib(cage, (i / petals) * Math.PI * 2, 0.0032);
  // The ribs meet in a spire.
  const crown = cage[cage.length - 1][1];
  mason
    .turn(
      band(cold ? 0.0575 : 0.064, 0.997).map(([r, y]) => [r * 0.93, 0.997 + (y - 0.997) * 0.4]),
      48,
    )
    .turn(
      [
        [0.013, crown - 0.022],
        [0.015, crown - 0.012],
        [0.006, crown - 0.002],
        [0.009, crown + 0.006],
        [0.003, crown + 0.016],
        [0, crown + (cold ? 0.075 : 0.035)],
      ],
      12,
    );
  const vessel = new Mason().turn(
    Array.from({ length: 15 }, (_, i) => {
      const t = (i / 14) * Math.PI;
      return cold
        ? [0.046 * Math.sin(t) ** 0.85, 1 - 0.05 * Math.cos(t) * (t > 1.57 ? 1.35 : 1)]
        : [0.056 * Math.sin(t), 0.998 - 0.048 * Math.cos(t)];
    }),
    cold ? 16 : 36,
    cold ? (angle) => 1 - 0.05 * Math.abs(Math.sin(angle * 4)) : undefined,
  );
  return { foundation, sections: [lower, middle, mason.build()], vessel: vessel.build() };
}
