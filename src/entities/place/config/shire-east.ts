import { NAMES } from '@shared/config';
import type { PlaceEntry } from '../model/place.types';
import type { ArdaDate, EraId, Interval } from '@shared/lib';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });
const span = (from: ArdaDate): readonly Interval[] => [{ from }];
const witnessed = span(at('TA', 3018));
const natural = span(at('SA', 1));
const settlement = span(at('TA', 2340));
const fotr4 = { book: 'lotr-fotr', section: 'Кн. I, розд. 4 «Навпростець до грибів»' } as const;
const fotr5 = { book: 'lotr-fotr', section: 'Кн. I, розд. 5 «Викрита змова»' } as const;
const fotr6 = { book: 'lotr-fotr', section: 'Кн. I, розд. 6 «Старий Ліс»' } as const;
const fotr7 = { book: 'lotr-fotr', section: 'Кн. I, розд. 7 «У домі Тома Бомбадила»' } as const;
const fotr8 = { book: 'lotr-fotr', section: 'Кн. I, розд. 8 «Туман на Могильниках»' } as const;
const app3018 = { book: 'lotr-appendices', section: 'Додаток Б, ТЕ 3018' } as const;
const app2340 = { book: 'lotr-appendices', section: 'Додаток Б, ТЕ 2340' } as const;
const appA = {
  book: 'lotr-appendices',
  section: 'Додаток А, I (iii) «Еріадор, Арнор і спадкоємці Ісілдура»',
} as const;
const reconstruction =
  'Відносне положення засвідчене в тексті; точка, обриси й масштаб на атласі — схематична авторська реконструкція.';
const witnessNote =
  'Показ від ТЕ 3018 означає певний датований опис, а не встановлений рік заснування. ' +
  reconstruction;

export const SHIRE_EAST_PLACES: readonly PlaceEntry[] = [
  {
    slug: 'buckland',
    name: NAMES.buckland,
    kind: 'region',
    coords: [619, 535],
    labelSide: 'start',
    showOnMap: 'near',
    exists: settlement,
    summary: 'Земля гобітів на східному березі Барандуїну, між річкою і Старим Лісом.',
    retelling:
      'У 2340 році Третьої епохи Ґоргендад Олдбак перетнув Барандуїн, оселився на східному березі й започаткував [[brandy-hall|родову оселю Брендібаків]]. Поселенці відмежували свої землі від [[old-forest|Старого Лісу]] Високим Живоплотом. Тут зріс [[merry|Мері]]; у [[crickhollow|Крикголлоу]] друзі Фродо домовилися супроводжувати його.',
    note: reconstruction,
    sources: [fotr5, app2340],
  },
  {
    slug: 'brandywine-bridge',
    name: NAMES['brandywine-bridge'],
    kind: 'river-crossing',
    coords: [631.6, 500.1],
    labelSide: 'start',
    showOnMap: 'near',
    exists: span(at('TA', 1601)),
    summary: 'Давній міст Кам’яних Арк, яким Велика Східна дорога перетинає Барандуїн.',
    retelling:
      'Міст спорудили за часів могутності Арнору. Через нього у ТЕ 1601 перейшли перші поселенці [[shire|Гобітанії]]; король вимагав від них утримувати дороги та мости. Мандрівники Фродо у ТЕ 3018 обрали [[bucklebury-ferry|пором]] південніше, а на зворотному шляху 3019 року перейшли саме цей міст.',
    note: 'Міст певно існував у ТЕ 1601, але точний рік спорудження невідомий. ' + reconstruction,
    sources: [
      { book: 'lotr-fotr', section: 'Пролог «Про гобітів»' },
      fotr5,
      { book: 'lotr-rotk', section: 'Кн. VI, розд. 8 «Очищення Гобітанії»' },
    ],
  },
  {
    slug: 'bucklebury-ferry',
    name: NAMES['bucklebury-ferry'],
    kind: 'river-crossing',
    coords: [609, 533],
    labelSide: 'end',
    showOnMap: 'near',
    exists: witnessed,
    summary: 'Пором на Барандуїні південніше великого мосту, що сполучає Гобітанію із Цапокраєм.',
    retelling:
      '25 вересня 3018 року фермер Маггот довіз Фродо, Сема й Піпіна до переправи. Мері зустрів їх, і гобіти перетнули річку на плоту. Вони рушили до [[crickhollow|Крикголлоу]], ще не знаючи, що чорний вершник дістався західного берега.',
    note:
      witnessNote +
      ' Пізніші видання виправили відстань до мосту; точний масштаб не переносимо на схематичну мапу.',
    sources: [fotr4, fotr5, app3018],
  },
  {
    slug: 'brandy-hall',
    name: NAMES['brandy-hall'],
    kind: 'settlement',
    coords: [614, 532],
    labelSide: 'start',
    showOnMap: 'near',
    exists: settlement,
    summary: 'Родова оселя Брендібаків, видовбана в пагорбі на східному березі Барандуїну.',
    retelling:
      'Ґоргендад Олдбак розпочав будівництво після переселення у ТЕ 2340. У міру зростання роду оселя займає дедалі більшу частину пагорба, що здіймається неподалік [[bucklebury-ferry|поромної переправи]]. Тут Фродо прожив частину дитинства, а Мері виріс у родині господарів Цапокраю.',
    note: 'ТЕ 2340 позначає початок заселення, а не завершення оселі. ' + reconstruction,
    sources: [fotr5, app2340],
  },
  {
    slug: 'crickhollow',
    name: NAMES.crickhollow,
    kind: 'settlement',
    coords: [622, 524],
    labelSide: 'start',
    showOnMap: 'near',
    exists: witnessed,
    summary: 'Відлюдний будинок Брендібаків на північний схід від родової оселі.',
    retelling:
      'Фродо купив будинок, удаючи, що переселяється до Цапокраю. Увечері 25 вересня 3018 року він дістався сюди, та друзі вже знали його наміри й погодилися вирушити разом. Наступного ранку вони покинули будинок і ввійшли до [[old-forest|Старого Лісу]].',
    note:
      witnessNote +
      ' У тексті не встановлено, чи назва означає тільки оселю, чи невелику місцевість довкола неї.',
    sources: [fotr5, fotr6, app3018],
  },
  {
    slug: 'old-forest',
    name: NAMES['old-forest'],
    kind: 'forest',
    coords: [629, 548],
    labelSide: 'start',
    showOnMap: false,
    exists: natural,
    summary: 'Давній ліс на схід від Барандуїну й захід від Могильників.',
    retelling:
      'Це рештка колись велетенських лісів. Гобіти Цапокраю відокремили поселення від дерев Високим Живоплотом. 26 вересня 3018 року Мері провів друзів через прихований прохід, але стежки в лісі завели їх у долину [[withywindle|Вітивіндла]], до [[old-man-willow|Старого Вербодіда]].',
    note:
      'Давній ліс показаний від Другої епохи як умовна картографічна межа, а не дата його виникнення. Ліс у різні часи мав різну площу; показано пізній загальний залишок. ' +
      reconstruction,
    sources: [fotr5, fotr6, fotr7, app3018],
  },
  {
    slug: 'withywindle',
    name: NAMES.withywindle,
    kind: 'region',
    coords: [626, 558],
    labelSide: 'end',
    showOnMap: false,
    exists: natural,
    summary: 'Вузька річка, що тече з Могильників на південний захід через Старий Ліс у Барандуїн.',
    retelling:
      'Долина річки лежить у серці Старого Лісу. На її березі зростав Старий Вербодід, а біля східної окраїни лісу мешкали Том Бомбадил і Золотинка. Сюди вивели стежки гобітів 26 вересня 3018 року.',
    note:
      'Показ від Другої епохи є умовним картографічним початком, не часом появи річки. ' +
      reconstruction,
    sources: [fotr6, fotr7],
  },
  {
    slug: 'old-man-willow',
    name: NAMES['old-man-willow'],
    kind: 'forest',
    coords: [626, 558],
    labelSide: 'end',
    showOnMap: 'near',
    exists: witnessed,
    summary: 'Стародавня верба в долині Вітивіндла, що вороже ставилася до мандрівників.',
    retelling:
      '26 вересня 3018 року дерево зачарувало гобітів і захопило Мері й Піпіна. Фродо й Сем покликали на допомогу. Том Бомбадил примусив вербу відпустити полонених та відвів усіх до [[bombadil-house|своєї оселі]].',
    note:
      witnessNote +
      ' Точна точка дерева не встановлена; позначка представляє долину, а не певний берег.',
    sources: [fotr6, app3018],
  },
  {
    slug: 'bombadil-house',
    name: NAMES['bombadil-house'],
    kind: 'settlement',
    coords: [645, 540],
    labelSide: 'start',
    showOnMap: 'near',
    exists: witnessed,
    summary: 'Оселя Тома Бомбадила й Золотинки біля східного краю Старого Лісу.',
    retelling:
      'Після порятунку біля Старого Вербодіда Том привів гобітів до свого будинку поблизу Вітивіндла, на відкритому трав’янистому схилі. 26–28 вересня 3018 року вони перепочивали, слухали оповіді Тома й готувалися пройти [[barrow-downs|Могильниками]].',
    note:
      witnessNote +
      ' Будинок розміщений біля східного краю лісу, на північному березі річки; будівлю на атласі не реконструйовано.',
    sources: [fotr6, fotr7, fotr8, app3018],
  },
  {
    slug: 'barrow-downs',
    name: NAMES['barrow-downs'],
    kind: 'region',
    coords: [655, 522],
    labelSide: 'start',
    showOnMap: false,
    exists: natural,
    summary: 'Пологі пагорби з давніми поховальними курганами між Старим Лісом та Брі.',
    retelling:
      'Частина курганів походить із Першої епохи. Дунедайни Арнору шанували давні могили й ховали тут своїх володарів. Після Великої чуми ТЕ 1636 у спустілі місця проникли злі духи. 28 вересня 3018 року один із них полонив гобітів; Том Бомбадил урятував їх, а мандрівники згодом дісталися [[bree|Брі]].',
    note:
      'Показ від Другої епохи — умовний початок атласного позначення; давні могили існували раніше. Який саме курган відвідали гобіти, не встановлено. ' +
      reconstruction,
    sources: [appA, fotr8, app3018],
  },
];
