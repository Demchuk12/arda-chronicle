// Shared reconstruction coordinates for the sculpted valleys and their water
// finish. Both cinematics depict the same island, millennia apart; these are
// artistic local-stage dimensions, not a canonical survey.
const SIRIL = [15, 10, 45, 7, 27] as const;
const NUNDUINE = [21, 10, 39, -5, 18] as const;
export const NISINEN = { x: -143, z: 25, angle: 0.19 } as const;

function meander(position: number, [base, a, periodA, b, periodB]: readonly number[]) {
  return base + a * Math.sin(position / periodA) + b * Math.sin(position / periodB);
}

export const sirilX = (z: number) => meander(z, SIRIL);
export const nunduineZ = (x: number) => meander(x, NUNDUINE);

const float = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
function meanderGLSL(position: string, [base, a, periodA, b, periodB]: readonly number[]) {
  return `${float(base)}+${float(a)}*sin(${position}/${float(periodA)})+(${float(b)})*sin(${position}/${float(periodB)})`;
}

// A water surface *finish* within the already carved basins at this aerial
// scale, not blue paint over the ocean or a new body intersecting the terrain.
// Derivative-filtered edges keep the narrow channels legible without adding
// geometry. Altitude is supplied independently by each stage.
export const numenorHydrologyGLSL = /* glsl */ `
  float numenorChannel(float distanceToCenter, float halfWidth) {
    float feather=clamp(fwidth(distanceToCenter),1.3,5.);
    return 1.-smoothstep(max(0.,halfWidth-feather*.5),halfWidth+feather*.5,distanceToCenter);
  }
  float numenorInlandWater(vec3 point, float heightAboveSea) {
    float sirilC=${meanderGLSL('point.z', SIRIL)};
    float sirilWidth=1.85+1.8*smoothstep(140.,303.,point.z);
    float siril=numenorChannel(abs(point.x-sirilC),sirilWidth)
      *smoothstep(99.,130.,point.z)*(1.-smoothstep(287.,312.,point.z));
    float nundC=${meanderGLSL('point.x', NUNDUINE)};
    float nund=numenorChannel(abs(point.z-nundC),2.35)
      *smoothstep(70.,103.,-point.x)*(1.-smoothstep(166.,188.,-point.x));
    vec2 d=point.xz-vec2(${float(NISINEN.x)},${float(NISINEN.z)});
    float a=${float(NISINEN.angle)};
    // Resolve into the same rotated longitudinal/transverse axes as elongated().
    vec2 basin=vec2(dot(d,vec2(cos(a),sin(a))),dot(d,vec2(-sin(a),cos(a))));
    float lake=1.-smoothstep(.78,1.0,length(basin/vec2(24.,6.8)));
    return max(siril,max(nund,lake))*smoothstep(.1,1.5,heightAboveSea);
  }
  void numenorWaterFinish(inout vec3 colour, inout float relief, inout float roughness, float water) {
    colour=mix(colour,vec3(.045,.130,.150),water*.88);
    relief*=1.-water*.91;
    roughness=mix(roughness,.55,water);
  }
`;
