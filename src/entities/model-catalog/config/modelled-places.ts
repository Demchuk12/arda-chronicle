/** Places with a 3D model. Kept apart so that the atlas can ask without loading the texts. */
export const MODELLED_PLACES = [
  'minas-tirith',
  'moria',
  'argonath',
  'edoras',
  'erebor',
  'isengard',
  'helms-deep',
  'rivendell',
  'lorien',
  'fangorn',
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
  'vinyamar',
  'himring',
  'tol-sirion',
  'angband',
  'tirion',
  'alqualonde',
  'armenelos',
  'romenna',
  'andunie',
  'annuminas',
  'ost-in-edhil',
  'orodruin',
  'black-gate',
  'weathertop',
  'woodland-realm',
  'cuivienen',
  'hildorien',
  'utumno',
  'illuin',
  'ormal',
  'almaren',
  'valimar',
  'taniquetil',
  'formenos',
] as const;

export type ModelledPlace = (typeof MODELLED_PLACES)[number];

/** A historical asset belongs to an existing atlas place, not a second marker. */
export type ModelAsset =
  | ModelledPlace
  | 'minas-ithil'
  | 'isengard-green'
  | 'isengard-flooded'
  | 'dol-guldur-ruins'
  | 'dol-guldur-amon-lanc'
  | 'dale-ruins'
  | 'esgaroth-ruins'
  | 'esgaroth-rebuilt';

export const hasModel = (slug: string): boolean =>
  (MODELLED_PLACES as readonly string[]).includes(slug);

/** Heavy models with a lighter copy for phones, made by tools/cities/lighten.mjs. */
const LIGHTENED: ReadonlySet<ModelAsset> = new Set([
  'alqualonde',
  'andunie',
  'angband',
  'annuminas',
  'armenelos',
  'barad-dur',
  'bree',
  'dale',
  'dale-ruins',
  'dol-guldur',
  'dol-guldur-ruins',
  'dol-guldur-amon-lanc',
  'edoras',
  'erebor',
  'esgaroth',
  'esgaroth-rebuilt',
  'fornost',
  'gondolin',
  'grey-havens',
  'helms-deep',
  'isengard',
  'isengard-green',
  'isengard-flooded',
  'lorien',
  'fangorn',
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
  'weathertop',
  'woodland-realm',
  'cuivienen',
  'hildorien',
  'utumno',
  'illuin',
  'ormal',
  'almaren',
  'valimar',
  'taniquetil',
  'formenos',
] as const);

export const modelFile = (slug: ModelAsset, phone: boolean): string =>
  `models/${slug}${phone && LIGHTENED.has(slug) ? '.phone' : ''}.glb.gz`;
