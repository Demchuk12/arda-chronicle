import { createLocalCinematicStage } from '../local-cinematic-stage';
import { createWrathEnvironment, wrathHeight, wrathAftermathHeight } from './environment';
import { createWrathFortress } from './fortress';
import { createWrathDragon } from './dragon';
import { createWrathAtmosphere, WRATH_FOG_COLOR, WRATH_FOG_DENSITY } from './atmosphere';
import { wrathShot } from './camera';

import { wrathCollapseScenePhase } from './timing';

export function createWrathStage(compact: boolean) {
  return createLocalCinematicStage({
    name: 'arda-local-war-of-wrath-stage',
    compact,
    fogColor: WRATH_FOG_COLOR,
    fogDensity: WRATH_FOG_DENSITY,
    far: 9000,
    // The ash/dust cloud covers the same optical cut on entry and departure.
    veilColor: WRATH_FOG_COLOR,
    shot: wrathShot,
    build(own) {
      const environment = own(createWrathEnvironment(compact));
      const fortress = own(createWrathFortress(compact, wrathHeight, wrathAftermathHeight));
      const dragon = own(createWrathDragon(compact));
      const atmosphere = own(createWrathAtmosphere(compact, wrathHeight, environment.heightAt));
      return (phase, time, camera) => {
        const collapsePhase = wrathCollapseScenePhase(phase);
        environment.update(collapsePhase, time);
        fortress.update(collapsePhase, time);
        dragon.update(phase, time);
        atmosphere.update(collapsePhase, time, camera);
      };
    },
  });
}
