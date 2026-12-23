/** Places with a 3D model. Kept apart so that the atlas can ask without loading the texts. */
const MODELLED_PLACES = [
  'minas-tirith',
  'moria',
  'edoras',
  'erebor',
  'isengard',
  'helms-deep',
  'rivendell',
  'lorien',
  'esgaroth',
  'barad-dur',
  'moria',
  'erebor',
  'bree',
  'shire',
  'dale',
  'osgiliath',
  'minas-morgul',
  'grey-havens',
  'helms-deep',
  'fornost',
  'dol-guldur',
  'edoras',
  'erebor',
  'pelargir',
  'umbar',
  'gondolin',
  'menegroth',
  'nargothrond',
  'angband',
  'tirion',
  'alqualonde',
  'armenelos',
] as const;

export type ModelledPlace = (typeof MODELLED_PLACES)[number];

export const hasModel = (slug: string): boolean =>
  (MODELLED_PLACES as readonly string[]).includes(slug);

/** Heavy models with a lighter copy for phones, made by tools/cities/lighten.mjs. */
const LIGHTENED: ReadonlySet<ModelledPlace> = new Set([
  'alqualonde',
  'armenelos',
  'bree',
  'dale',
  'dol-guldur',
  'edoras',
  'erebor',
  'fornost',
  'gondolin',
  'grey-havens',
  'helms-deep',
  'lorien',
  'menegroth',
  'minas-tirith',
  'moria',
  'nargothrond',
  'osgiliath',
  'pelargir',
  'rivendell',
  'shire',
  'tirion',
  'umbar',
] as const);

export const modelFile = (slug: ModelledPlace, phone: boolean): string =>
  `models/${slug}${phone && LIGHTENED.has(slug) ? '.phone' : ''}.glb.gz`;
