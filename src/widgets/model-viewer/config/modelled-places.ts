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
  'bree',
  'shire',
  'dale',
  'osgiliath',
  'minas-morgul',
  'grey-havens',
  'fornost',
  'dol-guldur',
  'pelargir',
  'umbar',
  'gondolin',
  'menegroth',
  'nargothrond',
  'angband',
  'tirion',
  'alqualonde',
  'armenelos',
  'romenna',
  'andunie',
  'annuminas',
  'ost-in-edhil',
] as const;

export type ModelledPlace = (typeof MODELLED_PLACES)[number];

export const hasModel = (slug: string): boolean =>
  (MODELLED_PLACES as readonly string[]).includes(slug);

/** Heavy models with a lighter copy for phones, made by tools/cities/lighten.mjs. */
const LIGHTENED: ReadonlySet<ModelledPlace> = new Set([
  'alqualonde',
  'andunie',
  'annuminas',
  'armenelos',
  'barad-dur',
  'bree',
  'dale',
  'dol-guldur',
  'edoras',
  'erebor',
  'fornost',
  'gondolin',
  'grey-havens',
  'helms-deep',
  'isengard',
  'lorien',
  'menegroth',
  'minas-morgul',
  'minas-tirith',
  'moria',
  'nargothrond',
  'osgiliath',
  'ost-in-edhil',
  'pelargir',
  'rivendell',
  'romenna',
  'shire',
  'tirion',
  'umbar',
] as const);

export const modelFile = (slug: ModelledPlace, phone: boolean): string =>
  `models/${slug}${phone && LIGHTENED.has(slug) ? '.phone' : ''}.glb.gz`;
