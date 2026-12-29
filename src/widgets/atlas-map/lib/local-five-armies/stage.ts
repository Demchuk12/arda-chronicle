import { Color } from 'three';
import { createLocalCinematicStage } from '../local-cinematic-stage';
import { createBattleEnvironment, BATTLE_DENSITY, BATTLE_FOG } from './environment';
import { createLandmarks } from './landmarks';
import { createArmies } from './armies';
import { createBattleEffects } from './effects';
import { fiveArmiesShot } from './camera';
import { battleState } from './timing';

/** Original book-inspired reconstruction: Hobbit 17–18, Appendix B TA 2941.
 * All scene geometry, coordinates, representative ranks and time phases are interpretive. */
export function createFiveArmiesStage(compact: boolean) {
  return createLocalCinematicStage({
    name: 'arda-local-five-armies-stage',
    compact,
    fogColor: BATTLE_FOG,
    fogDensity: BATTLE_DENSITY,
    far: 8500,
    veilColor: 0x9e9488,
    shadow: false,
    shot: fiveArmiesShot,
    fogAt(phase, fog, background) {
      const d = battleState(phase).sunset;
      fog.color.set(BATTLE_FOG).lerp(new Color(0xb07c56), d * 0.65);
      fog.density = BATTLE_DENSITY * (1 + d * 0.12);
      background.copy(fog.color);
    },
    build(own) {
      const world = own(createBattleEnvironment(compact)),
        landmarks = own(createLandmarks(world.heightAt, compact)),
        army = own(createArmies(compact, world.heightAt)),
        effects = own(createBattleEffects(compact, world.heightAt));
      return (phase, time) => {
        world.update(phase, time);
        landmarks.update(phase, time);
        army.update(phase, time);
        effects.update(phase, time);
      };
    },
  });
}
