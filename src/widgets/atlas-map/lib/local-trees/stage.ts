import { Color } from 'three';
import { createLocalCinematicStage } from '../local-cinematic-stage';
import { createValinorTrees } from './trees';
import { createValinorEnvironment, valinorHeight } from './environment';
import { createValinorCity } from './city';
import {
  createValinorAtmosphere,
  VALINOR_FOG_COLOR,
  VALINOR_FOG_DENSITY,
  VALINOR_DARK_FOG_COLOR,
  VALINOR_DARK_FOG_DENSITY,
  valinorLight,
} from './atmosphere';
import { valinorShot } from './camera';

export function createValinorStage(compact: boolean) {
  const darkAir = new Color(VALINOR_DARK_FOG_COLOR);
  return createLocalCinematicStage({
    name: 'arda-local-two-trees-stage',
    compact,
    fogColor: VALINOR_FOG_COLOR,
    fogDensity: VALINOR_FOG_DENSITY,
    far: 9000,
    // The same dark-grey shadow covers the optical cut in both coordinate
    // systems. During the local chapter all real lighting belongs to Valinor.
    veilColor: 0x414957,
    shot: valinorShot,
    fogAt(phase, fog, background) {
      const { darkness } = valinorLight(phase);
      fog.color.setHex(VALINOR_FOG_COLOR).lerp(darkAir, darkness);
      fog.density =
        VALINOR_FOG_DENSITY + (VALINOR_DARK_FOG_DENSITY - VALINOR_FOG_DENSITY) * darkness;
      background.copy(fog.color);
    },
    build(own) {
      const environment = own(createValinorEnvironment(compact));
      const trees = own(createValinorTrees(compact, valinorHeight));
      const city = own(createValinorCity(compact, valinorHeight));
      const atmosphere = own(createValinorAtmosphere(compact, valinorHeight));
      return (phase, time, camera) => {
        environment.update(phase, time);
        trees.update(phase, time);
        city.update(phase, time);
        atmosphere.update(phase, time, camera);
      };
    },
  });
}
