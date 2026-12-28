import { NAMES } from '@shared/config';
import type { ArdaDate, EraId, Interval } from '@shared/lib';
import type { PlaceEntry } from '../model/place.types';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });
const span = (from: ArdaDate): readonly Interval[] => [{ from }];

const royalRoad = { book: 'lotr-rotk', section: 'Кн. V, розд. 2 «Шлях Сірої дружини»' } as const;
const lastDebate = { book: 'lotr-rotk', section: 'Кн. V, розд. 9 «Остання нарада»' } as const;
const gondorMap = { book: 'lotr-rotk', section: 'Мапа Рогану, Ґондору й Мордору' } as const;
const amroth = {
  book: 'unfinished-tales',
  section: 'Част. II, розд. 4 «Історія Ґаладріель і Келеборна» («Амрот і Німродель»)',
} as const;
const approximateTown =
  'Точний рік заснування невідомий. На атласі місце показано умовно з початку Третьої епохи; його координати приблизні.';

export const SOUTHERN_GONDOR_PLACES: readonly PlaceEntry[] = [
  {
    slug: 'erech',
    name: NAMES.erech,
    kind: 'region',
    coords: [953, 985],
    labelSide: 'start',
    showOnMap: 'near',
    exists: span(at('SA', 3320)),
    summary: 'Пагорб і чорний Камінь Ереху біля верхів’їв Мортонду, на південь від Білих гір.',
    retelling:
      'За переказом, [[isildur|Ісілдур]] привіз із Нуменору великий круглий камінь і поставив його в Ереху. Тут володарі гір присягли йому на вірність, але згодом порушили обіцянку й були приречені не знаходити спокою. У 3019 році [[aragorn|Араґорн]] покликав їх до Каменя, зажадав виконання давньої клятви та повів їх через [[calembel|Калембель]] до [[pelargir|Пеларґіра]].',
    note: 'Координати Каменя Ереху приблизні. Початком відображення взято заснування Ґондору, а не точний рік присяги.',
    sources: [
      royalRoad,
      lastDebate,
      gondorMap,
      { book: 'lotr-appendices', section: 'Додаток Б, ТЕ 3019, 8–9 березня' },
    ],
  },
  {
    slug: 'calembel',
    name: NAMES.calembel,
    kind: 'settlement',
    coords: [1016, 1011],
    labelSide: 'start',
    showOnMap: 'near',
    exists: span(at('TA', 1)),
    summary: 'Містечко Ламедону на пагорбі біля броду через Кіріл, дорогою з Ереху до Пеларґіра.',
    retelling:
      '9 березня 3019 року Сіра дружина на чолі з [[aragorn|Араґорном]] пройшла з долини Мортонду через хребет Тарланґа до Ламедону і переправилася через Кіріл. Броди й містечко стояли безлюдні: частина мешканців вирушила захищати Ґондор, а інші втекли в гори, коли почули про наближення Мертвих. Далі шлях пролягав через [[ethring|Етрінґ]].',
    note: approximateTown,
    sources: [
      royalRoad,
      gondorMap,
      { book: 'lotr-appendices', section: 'Додаток Б, ТЕ 3019, 9 березня' },
    ],
  },
  {
    slug: 'ethring',
    name: NAMES.ethring,
    kind: 'river-crossing',
    coords: [1074, 1041],
    labelSide: 'start',
    showOnMap: 'near',
    exists: span(at('TA', 1)),
    summary: 'Переправа через Рінґло на дорозі між Ерехом і Пеларґіром.',
    retelling:
      'Етрінґ лежав на шляху через долину Рінґло, на схід від броду через Кіріл та [[calembel|Калембеля]]. Через цей відтинок дороги [[aragorn|Араґорн]] у березні 3019 року прямував до південних земель Ґондору та [[linhir|Лінгіра]].',
    note:
      'У джерелах певно засвідчено переправу, але не розміри чи будівлі поселення. ' +
      approximateTown,
    sources: [royalRoad, gondorMap],
  },
  {
    slug: 'linhir',
    name: NAMES.linhir,
    kind: 'settlement',
    coords: [1139, 1190],
    labelSide: 'start',
    showOnMap: 'near',
    exists: span(at('TA', 1)),
    summary: 'Переправа поблизу злиття Ґільраїну й Серні, вище від гирла в затоці Белфалас.',
    retelling:
      'У березні 3019 року мешканці Ламедону під проводом Анґбора обороняли броди від людей із [[umbar|Умбара]] та Гараду. Коли [[aragorn|Араґорн]] прибув із військом Мертвих, більшість учасників бою втекла. Анґбор зберіг мужність, і Араґорн попросив його зібрати воїнів та приєднатися до нього біля [[pelargir|Пеларґіра]].',
    note:
      'Нижче від злиття Серні з Ґільраїном у пізнішому поясненні Толкіна спільне русло названо Серні. ' +
      approximateTown,
    sources: [
      lastDebate,
      gondorMap,
      { book: 'unfinished-tales', section: 'Покажчик, статті «Gilrain» і «Serni»' },
    ],
  },
  {
    slug: 'edhellond',
    name: NAMES.edhellond,
    kind: 'city',
    coords: [1007, 1159],
    labelSide: 'end',
    showOnMap: 'near',
    exists: span(at('SA', 1)),
    summary: 'Давня ельфійська гавань біля гирла Мортонду, на північ від Дол-Амрота.',
    retelling:
      'Еделлонд виник як прихисток ельфійських мореплавців на узбережжі Белфаласа; пізніше сюди прибували й ельфи, які спускалися Андуїном із півночі. Звідси Амрот сподівався відплисти на Захід разом із Німродель. У 1981 році Третьої епохи корабель винесло в море, Амрот стрибнув у хвилі й загинув. Гавань після цього залишилася покинутою, хоча пам’ять про неї збереглася в сусідніх землях.',
    note: 'Тексти Толкіна містять різні версії заснування: наприкінці Першої епохи або на початку Другої. Еделлонд позначено від початку Другої епохи й після 1981 року як історичне місце, не як населений порт. Координати умовні.',
    sources: [amroth, gondorMap, { book: 'lotr-appendices', section: 'Додаток Б, ТЕ 1981' }],
  },
  {
    slug: 'dol-amroth',
    name: NAMES['dol-amroth'],
    kind: 'fortress',
    coords: [1040, 1206],
    labelSide: 'start',
    showOnMap: 'near',
    exists: span(at('TA', 1981)),
    summary: 'Приморська твердиня князів Белфаласа на мисі, неподалік від давнього Еделлонда.',
    retelling:
      'На високому мисі Белфаласа з давніх часів стояла твердиня роду нуменорців, якому [[elendil|Еленділ]] надав князівський титул. Назву Дол-Амрот традиція пов’язує з Амротом, що загинув у морі біля [[edhellond|Еделлонда]]. Під час Війни Персня князь Імрагіль очолив лицарів своєї землі й допоміг обороні [[minas-tirith|Мінас-Тіріта]].',
    note: 'Твердиня існувала раніше, але назва Дол-Амрот пов’язана із загибеллю Амрота у 1981 році Третьої епохи. Дата появи назви приблизна; координати також умовні.',
    sources: [amroth, { book: 'lotr-rotk', section: 'Кн. V, розд. 4 «Облога Ґондору»' }, gondorMap],
  },
];
