export type * from './model/atlas.types';
export { battleShownAt, existsAt } from './lib/existence';
export { ATLAS_GEOGRAPHY } from './config/atlas-geography';
export { AMAN, NUMENOR_LAKES } from './config/west';
export { BELERIAND, BELERIAND_LAKES } from './config/beleriand';
export { LAKES, WORLD } from './config/world';
export {
  crossing,
  geographyAt,
  TRANSITIONS,
  SMAUG_ATTACK,
  type GeographyState,
  type CameraKeyframe,
  type WorldTransition,
} from './model/world-history';
