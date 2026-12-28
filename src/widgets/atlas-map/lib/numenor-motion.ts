/**
 * Retiming reference for the Downfall's analytic animation. Distances are atlas units,
 * not a hydrodynamic measurement: the story is reconstructed from the island's coastline
 * and the narrated drowning, not an invented exact wave height or speed.
 */
export const NUMENOR_SWELLS = [
  { start: 0.22, end: 0.73, range: 650, amplitude: 15 },
  { start: 0.28, end: 0.8, range: 600, amplitude: 8.5 },
  { start: 0.33, end: 0.85, range: 540, amplitude: 4.5 },
] as const;

const SUBSIDENCE = [
  { from: 0.31, to: 0.48, units: 3 },
  { from: 0.46, to: 0.62, units: 9 },
  { from: 0.57, to: 0.74, units: 28 },
  { from: 0.67, to: 0.84, units: 72 },
] as const;

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (a: number, b: number, phase: number) => {
  const t = clamp((phase - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function swellRadius(phase: number, train: 0 | 1 | 2) {
  const wave = NUMENOR_SWELLS[train];
  return 10 + wave.range * ease(wave.start, wave.end, phase);
}

export function islandSubsidence(phase: number) {
  return SUBSIDENCE.reduce((sum, part) => sum + part.units * ease(part.from, part.to, phase), 0);
}

const n = (value: number) => value.toFixed(3);
const waves = NUMENOR_SWELLS.map(
  (wave) => `10.+${n(wave.range)}*smoothstep(${n(wave.start)},${n(wave.end)},at)`,
);

/** The same clock is used by the actual GPU height field and the analytic tests. */
export const numenorClock = `
float swellFrontAt(float at,float train){
  if(train<.5) return ${waves[0]};
  if(train<1.5) return ${waves[1]};
  return ${waves[2]};
}
float swellAmplitude(float train){
  return train<.5?${n(NUMENOR_SWELLS[0].amplitude)}:train<1.5?${n(NUMENOR_SWELLS[1].amplitude)}:${n(NUMENOR_SWELLS[2].amplitude)};
}
float islandSubsidence(float at){
  return ${SUBSIDENCE.map((part) => `${n(part.units)}*smoothstep(${n(part.from)},${n(part.to)},at)`).join('+')};
}
`;
