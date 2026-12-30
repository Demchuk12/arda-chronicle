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
const minasTirith = { book: 'lotr-rotk', section: 'Кн. V, розд. 1 «Мінас-Тіріт»' } as const;
// Match the existing late-Gondor layer, not an asserted founding date.
const gondorReconstruction = span(at('SA', 3320));
const regionalNote =
  'Межа відображення прив’язана до заснування Ґондору, а не до виникнення місцевості чи її назви. Маркер є умовним орієнтиром, не точними межами.';
const approximateTown =
  'Точний рік заснування невідомий. На атласі місце показано умовно з початку Третьої епохи; його координати приблизні.';

export const SOUTHERN_GONDOR_PLACES: readonly PlaceEntry[] = [
  {
    slug: 'blackroot-vale',
    name: NAMES['blackroot-vale'],
    kind: 'region',
    coords: [941, 1028],
    labelSide: 'end',
    showOnMap: 'local',
    exists: gondorReconstruction,
    dateWindowKind: 'reconstruction',
    summary: 'Трав’яниста долина Мортонду, що відкривається на південь від Білих гір.',
    retelling:
      'У північному кінці долини Мортонд витікає з-під стрімких гірських схилів. Поблизу витоку містився вихід із [[paths-of-the-dead|Шляхів Мертвих]]: звідти 8 березня 3019 року [[aragorn|Араґорн]] і Сіра дружина прямували до [[erech|Ереху]]. На допомогу Мінас-Тіріту з долини прийшли лучники під проводом Дуїнгіра та його синів. Дорога на схід до Ламедону перетинала [[tarlangs-neck|Шию Тарланґа]].',
    note: regionalNote + ' Точний вихід із підземного проходу не позначено.',
    sources: [royalRoad, minasTirith, gondorMap],
  },
  {
    slug: 'tarlangs-neck',
    name: NAMES['tarlangs-neck'],
    kind: 'region',
    coords: [980, 1000],
    labelSide: 'start',
    showOnMap: 'local',
    exists: gondorReconstruction,
    dateWindowKind: 'reconstruction',
    summary: 'Перехід через південний відріг Білих гір між долиною Мортонду й Ламедоном.',
    retelling:
      '9 березня 3019 року [[aragorn|Араґорн]] разом із Сірою дружиною рушив від [[erech|Ереху]] через гірський відріг до [[lamedon|Ламедону]]. Після проходу між долинами Мортонду й Кірілу вершники дісталися [[calembel|Калембеля]]. Шия Тарланґа — гірський перехід на цьому відтинку, а не підземні Шляхи Мертвих.',
    note:
      regionalNote +
      ' Позначку взято з умовного вигину на вже нанесеній дорозі; точну форму перевалу не реконструйовано.',
    sources: [
      royalRoad,
      gondorMap,
      { book: 'lotr-appendices', section: 'Додаток Б, ТЕ 3019, 9 березня' },
    ],
  },
  {
    slug: 'lamedon',
    name: NAMES.lamedon,
    kind: 'region',
    coords: [1046, 1010],
    labelSide: 'start',
    // Existing geographical lettering already identifies this region.
    showOnMap: false,
    exists: gondorReconstruction,
    dateWindowKind: 'reconstruction',
    summary: 'Внутрішні землі західного Ґондору біля Кірілу та південних схилів Білих гір.',
    retelling:
      'Ламедон лежав на схід від [[blackroot-vale|долини Мортонду]] й на північний схід від гаваней Белфаласу. На його дорозі через Кіріл стояв [[calembel|Калембель]]. Під час Війни Персня частина людей уже вирушила до Мінас-Тіріта, а інші залишили домівки через чутки про Мертвих. Володар Ламедону Анґбор зібрав воїнів біля [[linhir|Лінгіра]] та після зустрічі з [[aragorn|Араґорном]] повів підкріплення до столиці.',
    note: regionalNote + ' Розміщення збігається з наявним підписом Ламедону на карті.',
    sources: [minasTirith, royalRoad, lastDebate, gondorMap],
  },
  {
    slug: 'ringlo-vale',
    name: NAMES['ringlo-vale'],
    kind: 'region',
    coords: [1068, 1017],
    labelSide: 'start',
    showOnMap: 'local',
    exists: gondorReconstruction,
    dateWindowKind: 'reconstruction',
    summary: 'Долина річки Рінґло між Білими горами, Ламедоном і Белфаласом.',
    retelling:
      'Рінґло спускається з Білих гір до південних долин. Дорога з [[calembel|Калембеля]] до [[linhir|Лінгіра]] перетинає річку біля [[ethring|Етрінґа]]. У березні 3019 року Дерворін, син володаря долини, прибув на допомогу Мінас-Тіріту з трьомастами пішими воїнами; 10 березня сам Араґорн перетнув Рінґло дорогою на південь.',
    note: regionalNote + ' Позначено частину долини вище переправи Етрінґа, не поселення.',
    sources: [
      minasTirith,
      gondorMap,
      { book: 'lotr-appendices', section: 'Додаток Б, ТЕ 3019, 10 березня' },
      { book: 'unfinished-tales', section: 'Покажчик, стаття «Ringló»' },
    ],
  },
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
      'За переказом, [[isildur|Ісілдур]] привіз із Нуменору великий круглий камінь і поставив його в Ереху. Тут володарі гір присягли йому на вірність, але згодом порушили обіцянку й були приречені не знаходити спокою. У 3019 році [[aragorn|Араґорн]] покликав їх до Каменя, зажадав виконання давньої клятви та повів їх через [[tarlangs-neck|Шию Тарланґа]] та [[calembel|Калембель]] до [[pelargir|Пеларґіра]].',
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
      '9 березня 3019 року Сіра дружина на чолі з [[aragorn|Араґорном]] пройшла з [[blackroot-vale|долини Мортонду]] через [[tarlangs-neck|Шию Тарланґа]] до [[lamedon|Ламедону]] і переправилася через Кіріл. Броди й містечко стояли безлюдні: частина мешканців вирушила захищати Ґондор, а інші втекли в гори, коли почули про наближення Мертвих. Далі шлях пролягав через [[ethring|Етрінґ]].',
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
      'Етрінґ лежав на шляху через [[ringlo-vale|долину Рінґло]], на схід від броду через Кіріл та [[calembel|Калембеля]]. Через цей відтинок дороги [[aragorn|Араґорн]] у березні 3019 року прямував до південних земель Ґондору та [[linhir|Лінгіра]].',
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
      'У березні 3019 року мешканці [[lamedon|Ламедону]] під проводом Анґбора обороняли броди від людей із [[umbar|Умбара]] та Гараду. Коли [[aragorn|Араґорн]] прибув із військом Мертвих, більшість учасників бою втекла. Анґбор зберіг мужність, і Араґорн попросив його зібрати воїнів та приєднатися до нього біля [[pelargir|Пеларґіра]].',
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
