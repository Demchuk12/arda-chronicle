import { createLocalCinematicStage } from '../local-cinematic-stage';
import { createMordorTower } from './tower';
import { createMordorEnvironment, mordorHeight } from './environment';
import { createMordorAtmosphere, MORDOR_FOG_COLOR, MORDOR_FOG_DENSITY } from './atmosphere';
import { mordorShot } from './camera';

export function createMordorStage(compact: boolean) {
  return createLocalCinematicStage({
    name: 'arda-local-mordor-stage',
    compact,
    fogColor: MORDOR_FOG_COLOR,
    fogDensity: MORDOR_FOG_DENSITY,
    shot: mordorShot,
    build(own) {
      const environment = own(createMordorEnvironment(compact));
      const tower = own(createMordorTower(compact, mordorHeight));
      const atmosphere = own(createMordorAtmosphere(compact, tower.contacts));
      return (phase, time, camera) => {
        environment.update(phase, time);
        tower.update(phase, time);
        atmosphere.update(phase, time, camera);
      };
    },
  });
}

export type MordorStage = ReturnType<typeof createMordorStage>;
