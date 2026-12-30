/** View-space surface-gradient relief for the local terrain meshes. Their
 * painted geology is triplanar on cliffs but the former horizontal UV bump
 * projected across the entire island, flattening the vertical faces. The same
 * sampled fields now supply both the pigment and the microrelief; no extra
 * mesh, texture, or normal-map fetch is necessary.
 */
export const cinematicGroundGLSL = /* glsl */ `
  vec3 cinematicGroundNormal(vec3 viewPoint,vec3 surfaceN,float relief){
    vec3 dx=dFdx(viewPoint),dy=dFdy(viewPoint);
    vec3 rx=cross(dy,surfaceN),ry=cross(surfaceN,dx);
    float det=dot(dx,rx);
    vec3 grad=sign(det)*(dFdx(relief)*rx+dFdy(relief)*ry)/max(abs(det),.00001);
    // Bound the angle so a distant compressed texel never becomes a black
    // speck or a bright, glittering silhouette.
    grad/=max(1.,length(grad)*8.5);
    // Fade microrelief as one fragment covers more authored world units.
    // This suppresses the visible 2x2 derivative quads at far/grazing views.
    float footprint=max(length(dx),length(dy));
    float detailWeight=1.-smoothstep(.45,3.5,footprint);
    return normalize(surfaceN-grad*.55*detailWeight);
  }
`;

/** The two later scenes use one grayscale land map without multi-channel
 * geology. Reuse it without planar stretching or an extra bump sampler.
 * World units are authored local stage units. */
export function applyCinematicGroundMap(
  material: import('three').MeshStandardMaterial,
  period: number,
) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 groundPoint,groundN;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ngroundPoint=position; groundN=normal;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 groundPoint,groundN;
        ${cinematicGroundGLSL}`,
      )
      .replace(
        '#include <map_fragment>',
        `vec3 groundNormal=normalize(groundN);
        vec3 groundWeight=pow(abs(groundNormal),vec3(3.));
        groundWeight/=max(.001,dot(groundWeight,vec3(1.)));
        vec3 gp=groundPoint/${period.toFixed(1)};
        float terrainSlope=smoothstep(.09,.48,1.-abs(groundNormal.y));
        float groundHorizontal=texture2D(map,gp.xz).r;
        float groundRock=texture2D(map,gp.zy*vec2(1.,1.8)).r*groundWeight.x+
          groundHorizontal*groundWeight.y+texture2D(map,gp.xy*vec2(1.,1.8)).r*groundWeight.z;
        float groundBroad=texture2D(map,gp.xz*.28+vec2(.19,.37)).r;
        float pigment=mix(groundHorizontal,groundRock,terrainSlope);
        diffuseColor.rgb*=pigment*(.70+.40*groundBroad);
        float groundRelief=mix((groundHorizontal-.75)*1.5,(groundRock-.75)*4.8,terrainSlope)
          +(groundBroad-.75)*2.1;
        float groundRoughness=mix(.87+.1*groundHorizontal,.74+.23*groundRock,terrainSlope);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=groundRoughness;',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal=cinematicGroundNormal(-vViewPosition,normal,groundRelief);',
      );
  };
  material.customProgramCacheKey = () => 'cinematic-ground-map-v1:' + period;
}
