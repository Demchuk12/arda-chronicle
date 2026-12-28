import { Color } from 'three';
import { createLocalCinematicStage } from '../local-cinematic-stage';
import { createLampsEnvironment, lampSiteHeight } from './environment';
import { createLampsMonuments } from './monuments';
import {
  createLampsAtmosphere,
  LAMPS_FOG_COLOR,
  LAMPS_SOUTH_FOG_COLOR,
  LAMPS_NORTH_DARK_FOG_COLOR,
  LAMPS_SOUTH_DARK_FOG_COLOR,
  LAMPS_FOG_DENSITY,
  LAMPS_DARK_FOG_DENSITY,
  lampWeather,
} from './atmosphere';
import { lampsShot } from './camera';
import { lampsInternalVeil } from './timing';

export function createLampsStage(compact: boolean) {
  const darkAir = [
    new Color(LAMPS_NORTH_DARK_FOG_COLOR),
    new Color(LAMPS_SOUTH_DARK_FOG_COLOR),
  ] as const;
  return createLocalCinematicStage({
    name: 'arda-local-fall-of-lamps-stage',
    compact,
    fogColor: LAMPS_FOG_COLOR,
    fogDensity: LAMPS_FOG_DENSITY,
    far: 9000,
    // Dust covers both atlas/scene cuts and the edit between distant sites.
    veilColor: 0x514b48,
    internalVeil: lampsInternalVeil,
    shot: lampsShot,
    fogAt(phase, fog, background) {
      const { site, darkness } = lampWeather(phase);
      // Swap north/south air together with the covered site/camera edit.
      fog.color
        .setHex(site === 0 ? LAMPS_FOG_COLOR : LAMPS_SOUTH_FOG_COLOR)
        .lerp(darkAir[site], darkness);
      fog.density = LAMPS_FOG_DENSITY + (LAMPS_DARK_FOG_DENSITY - LAMPS_FOG_DENSITY) * darkness;
      background.copy(fog.color);
    },
    build(own) {
      const environment = own(createLampsEnvironment(compact));
      const monuments = own(createLampsMonuments(compact, lampSiteHeight));
      const atmosphere = own(createLampsAtmosphere(compact, lampSiteHeight));
      return (phase, time, camera) => {
        environment.update(phase, time);
        monuments.update(phase, time);
        atmosphere.update(phase, time, camera);
      };
    },
  });
}
