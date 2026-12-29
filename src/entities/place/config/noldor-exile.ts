import { NAMES } from '@shared/config';
import type { ArdaDate, EraId, Interval } from '@shared/lib';
import type { PlaceEntry } from '../model/place.types';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });
const span = (from: ArdaDate, to: ArdaDate): readonly Interval[] => [{ from, to }];
const old = at('YT', 1);
const drowned = at('FA', 587);
const removed = at('SA', 3319);
const flight = {
  book: 'silmarillion',
  section: 'Квента Сильмариліон, розд. 9 «Про втечу нолдорів»',
} as const;
const moon = {
  book: 'silmarillion',
  section: 'Квента Сильмариліон, розд. 11 «Про Сонце, Місяць і приховання Валінору»',
} as const;
const returnOfNoldor = {
  book: 'silmarillion',
  section: 'Квента Сильмариліон, розд. 13 «Про повернення нолдорів»',
} as const;
const beleriand = {
  book: 'silmarillion',
  section: 'Квента Сильмариліон, розд. 14 «Про Белеріанд і його королівства»',
} as const;
const annals = (year: number) =>
  ({ book: 'morgoths-ring', section: 'II «Аннали Аману», РД ' + year }) as const;
const reconstruction =
  'Відносне розташування засвідчене в текстах, але позначка та обриси в атласі — схематична авторська реконструкція.';

export const NOLDOR_EXILE_PLACES: readonly PlaceEntry[] = [
  {
    slug: 'araman',
    name: NAMES.araman,
    kind: 'region',
    coords: [-800, 237],
    labelSide: 'end',
    showOnMap: false,
    exists: span(old, removed),
    summary: 'Холодне північне узбережжя Аману, поза горами Пелорі, на шляху до Гелкараксе.',
    retelling:
      'Коли нолдори рушили у вигнання, вони перетнули пустельний Араман. Тут у 1496 році Дерев вони почули Пророцтво Півночі, відоме як Присуд Мандоса. Фінарфін повернувся до Валінору, а [[feanor|Феанор]] та [[fingolfin|Фінґолфін]] продовжили шлях. Через рік Феанорові прибічники скористалися кораблями й залишили інших. Відтак Фінґолфін мусив рушити до [[helcaraxe|Гелкараксе]].',
    note:
      reconstruction + ' Точна скеля, з якої прозвучав Присуд, та місце відплиття не встановлені.',
    sources: [flight, annals(1496), annals(1497)],
  },
  {
    slug: 'helcaraxe',
    name: NAMES.helcaraxe,
    kind: 'region',
    coords: [-333, 42],
    labelSide: 'end',
    showOnMap: 'near',
    exists: span(old, drowned),
    summary:
      'Край крижаного моря на далекій півночі, що відділяв Араман від північних земель Середзем’я.',
    retelling:
      'Між північними берегами Аману й Середзем’я лежали протоки, холодні течії, туман і рухома крига, що зіштовхувалася. Після зради Феанора військо Фінґолфіна з великими втратами здолало цей небезпечний перехід. На кризі загинула Еленве, дружина Турґона й мати Ідріль. За хронологією «Анналів Аману» похід завершився в останній рік Дерев під час першого сходу Місяця.',
    note:
      reconstruction +
      ' Позначка лежить на одному з умовних льодових полів атласу, не на сталому сухопутному мосту чи підтвердженій стоянці. Пізніші хронологічні розробки Толкіна пропонували інші тривалості.',
    sources: [flight, moon, annals(1497), annals(1500)],
  },
  {
    slug: 'lammoth',
    name: NAMES.lammoth,
    kind: 'region',
    coords: [-389, 255],
    labelSide: 'end',
    showOnMap: false,
    exists: span(old, drowned),
    summary: 'Пуста приморська земля далеко на північному заході Белеріанду, північніше Дренґісту.',
    retelling:
      'Назву краю пов’язували з відлунням криків Морґота, якого тут схопила Унґоліант після втечі з Аману. Саме в Ламмоті лежав [[losgar|Лосґар]], де Феанор спалив кораблі. Через кілька років військо Фінґолфіна, яке перейшло Гелкараксе, вступило в північні землі й рушило до Гітлуму.',
    note:
      reconstruction +
      ' Позначка представляє узбережжя, а не встановлене місце сутички з орками; окремі пізні версії цієї битви відрізняються.',
    sources: [flight, returnOfNoldor, beleriand],
  },
  {
    slug: 'losgar',
    name: NAMES.losgar,
    kind: 'region',
    coords: [-421, 294],
    labelSide: 'start',
    showOnMap: 'near',
    exists: span(at('YT', 1497), drowned),
    summary: 'Берегове місце в Ламмоті біля виходу з Дренґісту, де Феанор спалив кораблі телері.',
    retelling:
      'У 1497 році Дерев прибічники Феанора досягли західного берега Середзем’я. Феанор наказав спалити захоплені в Альквалонде кораблі; інші нолдори лишилися в Арамані. Маедрос не взяв участі в спаленні. Далі військо рушило через Дренґіст у Гітлум.',
    note:
      reconstruction +
      ' 1497 — датована згадка події, а не час появи місцевості. Позначка на північному мисі лише представляє вихід затоки; точна точка пристані невідома.',
    sources: [flight, returnOfNoldor, annals(1497)],
  },
  {
    slug: 'drengist',
    name: NAMES.drengist,
    kind: 'region',
    coords: [-375, 323],
    labelSide: 'end',
    showOnMap: false,
    exists: span(old, drowned),
    summary:
      'Вузька затока між Ламмотом на півночі й Неврастом на півдні, що прорізала західні гори Гітлуму.',
    retelling:
      'Феанорові прибічники дісталися цієї затоки в останні Роки Дерев, а біля її виходу спалили кораблі в Лосґарі. Звідси вони вирушили через гори до [[lake-mithrim|озера Мітрім]]. У наступні століття затока залишалася підступом до Гітлуму.',
    note:
      reconstruction + ' Позначка розміщена у воді всередині затоки, не означає місто або табір.',
    sources: [returnOfNoldor, beleriand, annals(1497)],
  },
  {
    slug: 'mithrim-north-bank',
    name: NAMES['mithrim-north-bank'],
    kind: 'region',
    coords: [-126, 264],
    labelSide: 'start',
    showOnMap: false,
    exists: span(at('YT', 1497), drowned),
    summary:
      'Північний берег озера Мітрім, де в різний час отаборилися два прибулі війська нолдорів.',
    retelling:
      'Спочатку тут поставили табір прибічники Феанора. Після приходу Фінґолфіна в Першу епоху його народ розмістився на півночі, а феаноринґи відійшли на південний берег. Обидва табори належали до різних військ, між якими по спаленні кораблів трималася ворожнеча.',
    note:
      reconstruction +
      ' Позначка представляє цілий берег, не окремий намет або визначену точку заснування.',
    sources: [
      returnOfNoldor,
      annals(1497),
      { book: 'war-of-the-jewels', section: 'I «Сірі аннали», ПЕ 1' },
    ],
  },
];
