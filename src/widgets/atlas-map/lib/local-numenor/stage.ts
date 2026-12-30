import { Color } from 'three';
import { createLocalCinematicStage } from '../local-cinematic-stage';
import { createNumenorIsland, numenorHeight, numenorSubsidence } from './island';
import { createNumenorSettlement } from './settlement';
import { createNumenorOcean } from './ocean';
import {
  createNumenorAtmosphere,
  NUMENOR_FOG_COLOR,
  NUMENOR_FOG_DENSITY,
  NUMENOR_STORM_FOG_COLOR,
  NUMENOR_STORM_FOG_DENSITY,
  numenorWeather,
} from './atmosphere';
import { numenorShot } from './camera';

export function createNumenorStage(compact: boolean) {
  const stormAir = new Color(NUMENOR_STORM_FOG_COLOR);
  return createLocalCinematicStage({
    name: 'arda-local-numenor-stage',
    compact,
    fogColor: NUMENOR_FOG_COLOR,
    fogDensity: NUMENOR_FOG_DENSITY,
    far: 12000,
    spray: true,
    veilColor: NUMENOR_STORM_FOG_COLOR,
    shot: numenorShot,
    fogAt(phase, fog, background) {
      const { storm } = numenorWeather(phase);
      fog.color.setHex(NUMENOR_FOG_COLOR).lerp(stormAir, storm);
      fog.density = NUMENOR_FOG_DENSITY + (NUMENOR_STORM_FOG_DENSITY - NUMENOR_FOG_DENSITY) * storm;
      background.copy(fog.color);
    },
    build(own) {
      const island = own(createNumenorIsland(compact));
      const ocean = own(createNumenorOcean(compact, numenorHeight, numenorSubsidence));
      const settlement = own(
        createNumenorSettlement(compact, numenorHeight, numenorSubsidence, ocean.surfaceHeight),
      );
      const atmosphere = own(
        createNumenorAtmosphere(compact, ocean.surfaceHeight, ocean.crestShift, ocean.shelterAt),
      );
      return (phase, time, camera) => {
        island.update(phase, time);
        ocean.update(phase, time);
        settlement.update(phase, time);
        atmosphere.update(phase, time, camera);
      };
    },
  });
}
