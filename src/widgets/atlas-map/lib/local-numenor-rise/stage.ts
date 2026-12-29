import { Color } from 'three';
import { createLocalCinematicStage } from '../local-cinematic-stage';
import { createRiseIsland, riseHeight, islandRiseOffset } from './island';
import { createRiseOcean } from './ocean';
import { createRiseRunoff } from './runoff';
import {
  createRiseAtmosphere,
  RISE_FOG_COLOR,
  RISE_FOG_DENSITY,
  RISE_CLEAR_FOG_COLOR,
  RISE_CLEAR_FOG_DENSITY,
  riseWeather,
} from './atmosphere';
import { riseShot } from './camera';

/** Geographic rising of the island at the beginning of the Second Age;
 * the arrival of the Edain at SA 32 is deliberately not reconstructed here. */
export function createRiseStage(compact: boolean) {
  const clearAir = new Color(RISE_CLEAR_FOG_COLOR);
  return createLocalCinematicStage({
    name: 'arda-local-numenor-rise-stage',
    compact,
    fogColor: RISE_FOG_COLOR,
    fogDensity: RISE_FOG_DENSITY,
    far: 12000,
    // Water mist covers both sides of the optical cut, without a storm
    // or a destructive wave repeated from the Downfall.
    spray: true,
    veilColor: RISE_FOG_COLOR,
    shot: riseShot,
    fogAt(phase, fog, background) {
      const { clear } = riseWeather(phase);
      fog.color.setHex(RISE_FOG_COLOR).lerp(clearAir, clear);
      fog.density = RISE_FOG_DENSITY + (RISE_CLEAR_FOG_DENSITY - RISE_FOG_DENSITY) * clear;
      background.copy(fog.color);
    },
    build(own) {
      const island = own(createRiseIsland(compact));
      const ocean = own(createRiseOcean(compact, riseHeight, islandRiseOffset));
      const runoff = own(
        createRiseRunoff(compact, riseHeight, islandRiseOffset, ocean.surfaceHeight),
      );
      const atmosphere = own(
        createRiseAtmosphere(compact, riseHeight, islandRiseOffset, ocean.surfaceHeight),
      );
      return (phase, time, camera) => {
        island.update(phase, time);
        ocean.update(phase, time);
        runoff.update(phase, time);
        atmosphere.update(phase, time, camera);
      };
    },
  });
}
