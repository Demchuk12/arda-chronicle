/** Places with a 3D model. Kept apart so that the atlas can ask without loading the texts. */
const MODELLED_PLACES = [
  'minas-tirith',
  'edoras',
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
  'fornost',
  'dol-guldur',
  'pelargir',
  'umbar',
] as const;

export type ModelledPlace = (typeof MODELLED_PLACES)[number];

export const hasModel = (slug: string): boolean =>
  (MODELLED_PLACES as readonly string[]).includes(slug);
