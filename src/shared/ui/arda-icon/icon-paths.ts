/** Original, monochrome miniature cartographic symbols on a 24-unit grid.
 * Keep at least 2 units of breathing room and avoid detail finer than the
 * 1.65-unit shared stroke. These symbols describe classes of place, not
 * canonical architectural plans or a particular film adaptation.
 * The atlas's ancient map engraving and distant scale markers remain separate.
 */
export const ARDA_ICON_PATHS = {
  city: [
    'M3 21V9h2.5V6h3v3H11v3h2V9h2.5V6h3v3H21v12h-6v-4a3 3 0 0 0-6 0v4H3Z',
    'M5.8 12h2.4M15.8 12h2.4',
  ],
  fortress: [
    'M5 21h14L17 8l2-2V3h-3v2h-3V3h-2v2H8V3H5v3l2 2-2 13Z',
    'M7 9h10M9 21v-3a3 3 0 0 1 6 0v3M12 10v3',
  ],
  settlement: [
    'M2.5 13 8 7l5.5 6M4 12v8h9v-8M7.2 20v-4.5h2.6V20',
    'M12 8.5 16.5 4 22 10M14.6 7.8V20h6V9.1M17.3 13h1',
  ],
  region: [
    'M4 5.5 8.5 3l5 1.7 3.5-.8 4 4-1.5 4.6 1.5 3-4 4.7-4.6-.9-4.2 1.7L3 17l1.4-5L2.8 8Z',
    'M8.1 9.1 11 7.4l2.4 1.1 3-.4 1 3.2-2.6 3.9-3.8 1.2-3.2-2.2Z',
  ],
  mountain: [
    'M2 20 9.4 5 13 11.3 16.3 8 22 20H2Z',
    'm6.9 10.2 2.7 1.7 2.4-1.5M13 11.3 15.6 20M15 10l1.7 1.4 1.3-.8',
  ],
  forest: [
    'M7.7 2.9 3.8 9.2H6l-4 6.2h11.4l-4-6.2h2.2L7.7 2.9ZM7.7 15.4V21',
    'm14.8 8.2 1.5-2.7 4.4 7h-2l3.3 5h-8.8M16.3 17.5V21',
  ],
  'river-crossing': [
    'M2.5 10.3 5 7.2h14l2.5 3.1M3 10.5h18M5 10.5V16M19 10.5V16',
    'M7 16v-1.4a5 5 0 0 1 10 0V16M2.5 19q2.4-1.3 4.8 0t4.7 0 4.7 0 4.8 0',
  ],
  ruin: [
    'M3.5 21V8L7 5l2.5 2.5L12 5l2.5 3.5-2 3.5M3.5 21h5.3v-3.5a3.5 3.5 0 0 1 5.9-2.5',
    'M16 21h4.5v-5.5l-3-1.8-1.8 2.1M3.5 12h4.2m-4.2 4h2.3M19 21.1l1.8-1.8',
  ],
  battle: [
    'm4 3 13.7 13.7M3 7l1-4 4 1M14.4 20l5.6-5.6M18.2 18.2 21 21',
    'M20 3 6.3 16.7M21 7l-1-4-4 1M4 14.4 9.6 20M5.8 18.2 3 21',
  ],
  layers: ['m12 3 10 5.4L12 14 2 8.4 12 3Z', 'm2 12.5 10 5.5 10-5.5M2 16.5 12 22l10-5.5'],
  relief: [
    'M3 15.6c0-3.3 1.9-3.9 4-5.9S9 4 12.7 4c3.1 0 5 3.8 7 5.9 2 1.9 2.1 6-.4 8.1-1.7 1.4-4.5.8-7.2 1.8S3 20.3 3 15.6Z',
    'M7.5 14.9c0-2 1.6-2.6 2.7-4.5s2.7-2.6 4-1.3 3.6 3.9 2.2 5.7c-1.5 1.8-8.9 2.9-8.9.1ZM12 12.6l.7-.5',
  ],
  roads: [
    'M4 21c0-6 6.2-5.7 7.7-9.2C13.3 8.2 11 4.3 20 3M9 21c.1-3.9 5.1-4.8 7.2-8 1.6-2.5-.5-5.4 3.8-5.5',
    'M6.7 19v-1.1m4.2-3.7 1-1.1m2.2-4.8.2-1.3m3.1-2.2 1.2-.2',
  ],
  borders: ['M3 3v4l3 1.5m3 1.5 3 1.5-.8 3.4m1 3.4L16 21l2.5-1.2M21 17v-4.5m0-4V4'],
  labels: [
    'M3 20 9 4l6 16M5 14h8',
    'M20.5 20v-7a3 3 0 0 0-5-2.2M20.5 17.1a3 3 0 1 0-3 2.9c1.3 0 2.4-.6 3-1.8',
  ],
  map: ['M3 5.5 9 3l6 2.5L21 3v15.5L15 21l-6-2.5L3 21V5.5ZM9 3v15.5m6-13V21'],
  compass: [
    'M12 2.5 14.4 9.6 21.5 12l-7.1 2.4L12 21.5l-2.4-7.1L2.5 12l7.1-2.4L12 2.5ZM12 8.6v6.8M8.6 12h6.8',
  ],
  search: ['M15.8 15.8 21 21', 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z'],
  plus: ['M12 5v14M5 12h14'],
  minus: ['M5 12h14'],
  reset: ['M4 10a8 8 0 1 1 1 7.5M4 4.5V10h5.5'],
  calendar: ['M4 5.5h16v15H4V5.5ZM8 3v5m8-5v5M4 10h16M8 14h2m4 0h2M8 17h2'],
  close: ['m5 5 14 14M19 5 5 19'],
  'chevron-down': ['m5.5 9 6.5 6.5L18.5 9'],
  'chevron-left': ['m15 5.5-6.5 6.5 6.5 6.5'],
  'chevron-right': ['m9 5.5 6.5 6.5L9 18.5'],
  info: ['M12 14v3M12 11v.1', 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v.2'],
  list: ['M8 6h13M8 12h13M8 18h13M3 6h1.5M3 12h1.5M3 18h1.5'],
  gallery: ['M3.5 3.5h7v7h-7v-7Zm10 0h7v7h-7v-7Zm-10 10h7v7h-7v-7Zm10 0h7v7h-7v-7Z'],
  book: [
    'M12 5C8 3 5 3.5 3 4.5V19c3-1.2 6-1 9 .6 3-1.6 6-1.8 9-.6V4.5C19 3.5 16 3 12 5Zm0 0v14.6M6 8l3 .5M15 8.5l3-.5M6 12l3 .5M15 12.5l3-.5',
  ],
  pin: [
    'M12 22c-3.3-4.7-8-7.5-8-12a8 8 0 1 1 16 0c0 4.5-4.7 7.3-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  ],
} as const;

export type ArdaIconName = keyof typeof ARDA_ICON_PATHS;
