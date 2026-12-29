export type Point = readonly [number, number];
export type LabelSide = 'start' | 'end';

export interface NameAlias {
  uk: string;
  original: string;
}

export interface NameEntry {
  /** Primary Ukrainian display name. */
  uk: string;
  /** Original Tolkien name, shown in tooltips and fact tables. */
  original: string;
  /** Alternative names, titles, or epithets with their originals. */
  aliases?: readonly NameAlias[];
}

export type BookId =
  | 'silmarillion'
  | 'hobbit'
  | 'lotr-fotr'
  | 'lotr-tt'
  | 'lotr-rotk'
  | 'lotr-appendices'
  | 'unfinished-tales'
  | 'shaping-of-middle-earth'
  | 'lost-road'
  | 'morgoths-ring'
  | 'war-of-the-jewels'
  | 'peoples-of-middle-earth'
  | 'lotr-reader-companion';

export const BOOK_TITLES: Readonly<Record<BookId, string>> = {
  silmarillion: 'Сильмариліон',
  hobbit: 'Гобіт',
  'lotr-fotr': 'Братство Персня',
  'lotr-tt': 'Дві вежі',
  'lotr-rotk': 'Повернення короля',
  'lotr-appendices': 'Додатки до «Володаря перснів»',
  'unfinished-tales': 'Незакінчені оповіді',
  'shaping-of-middle-earth': 'Формування Середзем’я (Історія Середзем’я, IV)',
  'lost-road': 'Втрачений шлях та інші твори (Історія Середзем’я, V)',
  'morgoths-ring': 'Перстень Морґота (Історія Середзем’я, X)',
  'war-of-the-jewels': 'Війна за Самоцвіти (Історія Середзем’я, XI)',
  'peoples-of-middle-earth': 'Народи Середзем’я (Історія Середзем’я, XII)',
  'lotr-reader-companion': 'The Lord of the Rings: A Reader’s Companion',
};

export interface SourceRef {
  book: BookId;
  /** Chapter, part, or appendix reference in Ukrainian. */
  section: string;
}

export interface Heraldry {
  emblem: 'elendil' | 'white-tree' | 'stewards' | 'eorl' | 'durin' | 'white-hand' | 'red-eye';
  title: string;
  /** Textual description of the device from the books, used to draw original woodcut heraldry. */
  blazon: string;
}
