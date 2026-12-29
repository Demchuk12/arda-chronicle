import { createLocalCinematicStage } from '../local-cinematic-stage';
import { createSmaugEnvironment, SMAUG_DENSITY, SMAUG_FOG } from './environment';
import { createSmaugTown } from './town';
import { createSmaugDragon } from './dragon';
import { createSmaugEffects } from './effects';
import { createSmaugBoats } from './boats';
import { smaugShot } from './camera';

/** The Hobbit, ch. 14: an original visual reconstruction of the old wooden
 * Lake-town, the cut bridge, fire, Smaug's fall and the wreck in the lake.
 * Dimensions, camera, exact paths and visual timing are interpretive. */
export function createSmaugStage(compact: boolean) {
  return createLocalCinematicStage({
    name: 'arda-local-smaug-stage',
    compact,
    fogColor: SMAUG_FOG,
    fogDensity: SMAUG_DENSITY,
    far: 6800,
    veilColor: 0x354255,
    spray: true,
    shadow: false,
    exposure: 1.1,
    shot: smaugShot,
    build(own) {
      const world = own(createSmaugEnvironment(compact)),
        town = own(createSmaugTown(compact)),
        dragon = own(createSmaugDragon(compact)),
        boats = own(createSmaugBoats(compact)),
        effects = own(createSmaugEffects(compact));
      return (phase, time) => {
        world.update(phase, time);
        town.update(phase, time);
        dragon.update(phase, time);
        boats.update(phase, time);
        effects.update(phase, time);
      };
    },
  });
}
