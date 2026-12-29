import { NAMES } from '@shared/config';
import type { PlaceEntry } from '../model/place.types';
import type { ArdaDate, EraId, Interval } from '@shared/lib';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });
const span = (from: ArdaDate, to?: ArdaDate): readonly Interval[] => [{ from, to }];
const hobbitMap = { book: 'hobbit', section: 'Мапа Дикого Краю' } as const;
const forestChapter = { book: 'hobbit', section: 'Розд. 8 «Мухи й павуки»' } as const;
const riverChapter = { book: 'hobbit', section: 'Розд. 9 «Бочки з волі»' } as const;
const oropher = {
  book: 'unfinished-tales',
  section: 'Част. II, розд. 4, додаток Б «Сіндари-правителі лісових ельфів»',
} as const;
const northmen = {
  book: 'unfinished-tales',
  section: 'Част. III, розд. 2, «Кіріон і Еорл»: північани та візничі',
} as const;
const war = { book: 'lotr-appendices', section: 'Додаток Б: події ТЕ 3019' } as const;
const geography =
  'Оточення й масштаб на атласі — авторська схематична реконструкція; точних координат Толкін не залишив.';
const ancient = span(at('SA', 1));
const attested = span(at('TA', 2941));
const afterWar = span(at('TA', 3020));

export const MIRKWOOD_PLACES: readonly PlaceEntry[] = [
  {
    slug: 'mirkwood',
    name: NAMES.mirkwood,
    kind: 'forest',
    coords: [1360, 385],
    labelSide: 'end',
    showOnMap: false,
    exists: ancient,
    summary:
      'Великий ліс на схід від Андуїну: Зеленолісся, Лихолісся, а після Війни Персня — Ерін-Ласґален.',
    retelling:
      'Зеленолісся простягалося від передгір’їв Сірих гір на півночі до північного вигину Андуїну на півдні. [[old-forest-road|Стара Лісова дорога]] перетинала його північну половину, а [[mirkwood-mountains|Емін-Дуїр]] лежали північніше неї. Близько ТЕ 1050 на ліс упала тінь, і його стали називати Лихоліссям. Після падіння [[dol-guldur|Дол Ґулдуру]] Келеборн і Трандуїл перейменували ліс на Ерін-Ласґален, поділивши його між [[woodland-realm|Лісовим королівством]], [[woodmen-lands|беорнінґами й лісовиками]] та [[east-lorien|Східним Лорієном]].',
    note: 'На річному атласі ТЕ 3019 збережено стару назву, а нова назва й межі показані з ТЕ 3020. Сам поділ стався 6 квітня 3019 року. Обриси прадавнього лісу невідомі; схематичний пізній контур не є точною картою кожної епохи.',
    sources: [hobbitMap, oropher, war],
  },
  {
    slug: 'mirkwood-mountains',
    name: NAMES['mirkwood-mountains'],
    kind: 'mountain',
    coords: [1398, 314],
    labelSide: 'end',
    showOnMap: false,
    exists: ancient,
    summary: 'Східно-західний гірський кряж між Лісовою річкою й Старою Лісовою дорогою.',
    retelling:
      'Емін-Дуїр названо Темними горами через густі хвойні ліси на схилах. Наприкінці Другої епохи Орофер та його народ мешкали в їхніх західних долинах. Із цих гір бере початок [[enchanted-river|Зачарована річка]]. Після Війни Персня гори стали південним орієнтиром [[woodland-realm|Лісового королівства]] Трандуїла.',
    note: geography,
    sources: [hobbitMap, oropher, war],
  },
  {
    slug: 'forest-river',
    name: NAMES['forest-river'],
    kind: 'region',
    coords: [1410, 208],
    labelSide: 'end',
    showOnMap: false,
    exists: ancient,
    summary: 'Річка із Сірих гір через північ Лихолісся до Довгого озера.',
    retelling:
      'Річка тече на південний схід, приймає [[enchanted-river|Зачаровану річку]], минає [[woodland-realm|палати ельфійського короля]] і йде крізь [[long-marshes|Довгі Болота]] до [[long-lake|Довгого озера]]. Нею Більбо та гноми спустилися в бочках до Озерного міста.',
    note: geography,
    sources: [hobbitMap, riverChapter],
  },
  {
    slug: 'enchanted-river',
    name: NAMES['enchanted-river'],
    kind: 'region',
    coords: [1371, 230],
    labelSide: 'start',
    showOnMap: false,
    exists: ancient,
    summary: 'Темна притока Лісової річки, води якої викликали сон та забуття.',
    retelling:
      'Зачарована річка витікала з [[mirkwood-mountains|гір Лихолісся]] і робила вигин на північ до [[forest-river|Лісової річки]]. Вона перетинала [[elf-path|Ельфійську стежку]]. У 2941 році Бомбур упав у неї й довго не міг прокинутися.',
    note: geography,
    sources: [hobbitMap, forestChapter],
  },
  {
    slug: 'enchanted-ferry',
    name: NAMES['enchanted-ferry'],
    kind: 'river-crossing',
    coords: [1366, 250],
    labelSide: 'end',
    showOnMap: 'near',
    exists: attested,
    summary: 'Переправа на Ельфійській стежці зі зруйнованим мостом у час походу Торіна.',
    retelling:
      'Торінів загін дістався [[enchanted-river|Зачарованої річки]], де від дерев’яного мосту лишилися тільки стовпи. Більбо помітив човен на протилежному березі, й гноми перебралися через воду. Мандрівники не пили з річки, бо Беорн попереджав їх про чари.',
    note: 'Переправа засвідчена 2941 року; це не дата спорудження мосту. Атлас залишає проміжок між берегами і не зображує міст як діючий.',
    sources: [forestChapter, hobbitMap],
  },
  {
    slug: 'forest-gate',
    name: NAMES['forest-gate'],
    kind: 'region',
    coords: [1310, 250],
    labelSide: 'end',
    showOnMap: 'near',
    exists: attested,
    summary: 'Західний вхід на Ельфійську стежку під аркою зі старих дерев.',
    retelling:
      'Після поради Беорна Торінів загін вирушив на північ і заночував біля входу в ліс. За [[forest-gate|Лісовою брамою]] починалася вузька [[elf-path|Ельфійська стежка]] на схід до палат Трандуїла. Ґандальф залишив мандрівників, застерігши їх не сходити зі стежки.',
    note: geography,
    sources: [forestChapter, hobbitMap],
  },
  {
    slug: 'elf-path',
    name: NAMES['elf-path'],
    kind: 'region',
    coords: [1408, 254],
    labelSide: 'start',
    showOnMap: false,
    exists: attested,
    summary: 'Північна стежка від Лісової брами до підземних палат Трандуїла.',
    retelling:
      'Ельфи проклали цей шлях через північну частину лісу. [[forest-gate|Лісова брама]] відкривалася на заході; посередині стежка перетинала [[enchanted-river|Зачаровану річку]], а на сході вела до [[woodland-realm|палат Трандуїла]]. Гноми врешті зійшли зі стежки, шукаючи їжі й ельфійських вогнів.',
    note: 'Стежку показано від засвідченого походу 2941 року, не від невідомої дати її створення.',
    sources: [forestChapter, hobbitMap],
  },
  {
    slug: 'old-forest-road',
    name: NAMES['old-forest-road'],
    kind: 'region',
    coords: [1431, 369],
    labelSide: 'start',
    showOnMap: false,
    exists: span(at('TA', 1)),
    summary:
      'Давній гномський шлях через ліс на південь від Емін-Дуїр до Келдуїну та Залізних пагорбів.',
    retelling:
      'Мен-і-Науґрім пов’язував Кгазад-дум із гномами сходу. Шлях ішов уздовж Мглистих гір на північ, перетинав [[mirkwood|Зеленолісся]] зі заходу на схід південніше [[mirkwood-mountains|Емін-Дуїр]], далі переправлявся через Келдуїн. У 2941 році Беорн відрадив гномів користуватися шляхом: його східний кінець заріс, а рівнини біля річки стали болотами.',
    note: 'Давня дорога існувала раніше від обраної тут умовної дати ТЕ 1. На атласі відтворено її маршрут, а не придатність до руху в певному році.',
    sources: [
      hobbitMap,
      { book: 'hobbit', section: 'Розд. 7 «Дивний притулок»' },
      { book: 'unfinished-tales', section: 'Част. III, розд. 2, додаток «Межі Лорієну»' },
    ],
  },
  {
    slug: 'long-marshes',
    name: NAMES['long-marshes'],
    kind: 'region',
    coords: [1520, 232],
    labelSide: 'start',
    showOnMap: false,
    exists: attested,
    summary: 'Болотиста низовина між східною кромкою Лихолісся й Довгим озером.',
    retelling:
      'У низовині [[forest-river|Лісова річка]] розбивалася на безліч рукавів. Повені, дощі й землетруси до 2941 року розширили болота, поглинувши старі стежки. Ельфи перевозили товари річкою до [[esgaroth|Озерного міста]].',
    note: 'Кілька рукавів на карті позначають заболочену місцевість, не повну мережу русел.',
    sources: [riverChapter, hobbitMap],
  },
  {
    slug: 'east-bight',
    name: NAMES['east-bight'],
    kind: 'region',
    coords: [1454, 420],
    labelSide: 'start',
    showOnMap: false,
    exists: span(at('TA', 1)),
    summary: 'Велика вирубана північанами виїмка у східному краї лісу.',
    retelling:
      'Північани розчистили дерева для поселень, утворивши Східну Луку. Природна западина західного краю лісу разом із нею утворила [[forest-narrows|Лісову вузину]]. Її землі лежали у ширшому Рованіоні, де точилися війни з візничими.',
    note: 'Рік утворення Луки невідомий. Пізній контур не слід переносити як точну реконструкцію на всі попередні епохи.',
    sources: [
      northmen,
      { book: 'unfinished-tales', section: 'Мапа заходу Середзем’я наприкінці Третьої епохи' },
    ],
  },
  {
    slug: 'forest-narrows',
    name: NAMES['forest-narrows'],
    kind: 'region',
    coords: [1365, 423],
    labelSide: 'end',
    showOnMap: false,
    exists: span(at('TA', 1)),
    summary: 'Вузька перемичка лісу між природною західною виїмкою і Східною Лукою.',
    retelling:
      'Західна западина лісу та [[east-bight|Східна Лука]] скоротили його ширину до менш ніж ста миль. Візничі проривалися крізь це місце. Після Війни Персня вузина стала північним орієнтиром [[east-lorien|Східного Лорієну]].',
    note: geography,
    sources: [northmen, war],
  },
  {
    slug: 'east-lorien',
    name: NAMES['east-lorien'],
    kind: 'forest',
    coords: [1340, 504],
    labelSide: 'start',
    showOnMap: false,
    exists: afterWar,
    summary: 'Південна частина очищеного лісу, яку отримав Келеборн після Війни Персня.',
    retelling:
      'Наприкінці Третьої епохи Келеборн переправився через Андуїн, [[galadriel|Ґаладріель]] зруйнувала мури [[dol-guldur|Дол Ґулдуру]], і ліс звільнили від тіні. 6 квітня 3019 року південні володіння нижче [[forest-narrows|Вузини]] назвали Східним Лорієном. Подальша доля володіння після відходу Келеборна невідома.',
    note: 'Річний атлас показує підсумок квітневого поділу з ТЕ 3020, не від 1 січня 3019. Межі схематичні.',
    sources: [war],
  },
  {
    slug: 'woodmen-lands',
    name: NAMES['woodmen-lands'],
    kind: 'forest',
    coords: [1385, 388],
    labelSide: 'end',
    showOnMap: false,
    exists: afterWar,
    summary: 'Середина Ерін-Ласґален, передана беорнінґам та лісовикам після падіння Саурона.',
    retelling:
      '6 квітня 3019 року Келеборн та Трандуїл домовились, що широка смуга лісу між [[mirkwood-mountains|Емін-Дуїр]] і [[forest-narrows|Вузиною]] дістанеться беорнінґам та лісовикам. Це не початок їхньої присутності: люди здавна мешкали біля лісу.',
    note: 'Показано підсумок поділу з ТЕ 3020; це не точні політичні межі наступних століть.',
    sources: [war, northmen],
  },
];
