import { existsAt, HELCARAXE_FLOES, HELCARAXE_ICE, type WorldTransition } from '@entities/atlas';
import type { ArdaDate } from '@shared/lib';
import { historicalDate } from './state-dates';

/** Same authored existence as the coast geometry, including both ends of a
 * historical chapter. Only the pigment fades; no shoreline/elevation changes. */
export function helcaraxeWeight(date: ArdaDate, event?: WorldTransition, phase = 0): number {
  if (!event) return +existsAt(HELCARAXE_ICE.exists, date);
  const from = +existsAt(HELCARAXE_ICE.exists, historicalDate(event, false));
  const to = +existsAt(HELCARAXE_ICE.exists, historicalDate(event, true));
  const t = Math.max(0, Math.min(1, phase));
  const blend = t * t * (3 - 2 * t);
  return from + (to - from) * blend;
}

interface Edge {
  readonly x: number;
  readonly y: number;
  readonly c: number;
}

// Convex floes' inward-facing normalized edge half planes, generated from the
// same points that produce the coast path. Positive distance means interior.
const floeEdges = HELCARAXE_FLOES.map((points) => {
  const winding = Math.sign(
    points.reduce((area, [x, y], i) => {
      const [nx, ny] = points[(i + 1) % points.length];
      return area + x * ny - y * nx;
    }, 0),
  );
  return points.map(([x, y], i): Edge => {
    const [nx, ny] = points[(i + 1) % points.length];
    const len = Math.hypot(nx - x, ny - y);
    const a = (-(ny - y) * winding) / len;
    const b = ((nx - x) * winding) / len;
    return { x: a, y: b, c: -(a * x + b * y) };
  });
});

/** Positive inside any of the three exact floes; negative outside. The
 * half-plane exterior distance is conservative near polygon corners. */
export function helcaraxeDistance(x: number, y: number): number {
  return Math.max(
    ...floeEdges.map((edges) => Math.min(...edges.map((edge) => edge.x * x + edge.y * y + edge.c))),
  );
}

const float = (v: number) => v.toFixed(8);
const min = (parts: string[]): string => parts.reduce((a, b) => 'min(' + a + ',' + b + ')');
const max = (parts: string[]): string => parts.reduce((a, b) => 'max(' + a + ',' + b + ')');
// A small fixed set of 14 edge dot products, evaluated only over the floe
// neighborhood. No global extra texture, tile, or texture lookup.
const distanceGLSL = max(
  floeEdges.map((edges) =>
    min(
      edges.map(
        ({ x, y, c }) => 'dot(p,vec2(' + float(x) + ',' + float(y) + '))+(' + float(c) + ')',
      ),
    ),
  ),
);

export const helcaraxeMaterialGLSL = `
uniform float helcaraxePresence;
float helcaraxeDistance(vec2 p) {
  return ${distanceGLSL};
}
// The local plates are irregular, and their fine hairlines disappear as
// the atlas zooms out. Fractures are pigment, never newly drawn waterways.
float iceCracks(vec2 p,float footprint) {
  vec2 q=p/8.4+.55*(texture2D(noiseMap,p/31.).rg-.5), cell=floor(q);
  float nearest=100., second=100.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 id=cell+vec2(float(i),float(j));
    vec2 center=id+.5+.72*(vec2(hash(id+12.7),hash(id+43.5))-.5);
    float d=dot(q-center,q-center);
    if(d<nearest){ second=nearest;nearest=d; }
    else second=min(second,d);
  }
  float gap=sqrt(second)-sqrt(nearest);
  float aa=max(.016,footprint/8.4*.50);
  return (1.-smoothstep(.018,.025+aa,gap))*(1.-smoothstep(.55,2.5,footprint));
}
vec3 grindingIce(vec2 p,float d,float diffuse,float fine,float footprint) {
  float frost=texture2D(noiseMap,p/38.).b;
  float grain=texture2D(noiseMap,p/12.).g;
  vec3 deep=vec3(.49,.69,.79);
  vec3 snow=vec3(.88,.94,.97);
  float crust=smoothstep(.19,.69,.65*frost+.35*grain);
  vec3 base=mix(deep,snow,.50+.50*crust);
  base*=.82+.17*diffuse+.06*frost;
  // Translucent blue broken rims sit below snow-covered upper surfaces.
  base=mix(base,mix(vec3(.28,.47,.58),vec3(.65,.80,.87),crust),.56*(1.-smoothstep(.15,2.6,d)));
  float resolved=(1.-smoothstep(.55,2.5,footprint))*fine;
  if(resolved>.02){
    float fissure=iceCracks(p,footprint);
    base=mix(base,vec3(.25,.43,.54),.43*fissure*fine);
  }
  return base;
}
`;
