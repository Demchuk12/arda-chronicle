import { NAMES } from '@shared/config';
import type { PlaceEntry } from '../model/place.types';

const kingdom = [{ from: { era: 'TA' as const, year: 1999 } }];
const doorstep = { book: 'hobbit', section: 'Розд. 11 «On the Doorstep»' } as const;
const inside = { book: 'hobbit', section: 'Розд. 12 «Inside Information»' } as const;
const welcome = { book: 'hobbit', section: 'Розд. 10 «A Warm Welcome»' } as const;
const mapWilderland = { book: 'hobbit', section: 'Мапа Дикокраю (Wilderland)' } as const;
const lastStage = { book: 'hobbit', section: 'Розд. 19 «The Last Stage»' } as const;
const thror = { book: 'hobbit', section: 'Мапа Трора' } as const;
const note =
  'Взаємне положення відповідає опису й мапі Трора; точні координати, відстані та розміри на атласі реконструйовано.';

export const EREBOR_HIGHLAND_PLACES: readonly PlaceEntry[] = [
  {
    slug: 'erebor-front-gate',
    name: NAMES['erebor-front-gate'],
    kind: 'fortress',
    coords: [1544.1, 145.6],
    labelSide: 'start',
    showOnMap: 'local',
    exists: kingdom,
    summary: 'Головний південний вхід до Підгірного королівства, звідки витікає Бистра річка.',
    retelling:
      'Між двома південними відрогами [[erebor|Самотньої гори]] розташовано велику браму ґномів. З-під гори через неї виходить потік, що утворює водоспад, прямує до [[dale|Долу]] й стає Бистрою річкою. Під час пошуків 2941 року частина загону оглянула браму, перш ніж шукати [[erebor-secret-door|потаємний вхід]].',
    note,
    sources: [doorstep, inside, thror],
  },
  {
    slug: 'ravenhill',
    name: NAMES.ravenhill,
    kind: 'mountain',
    coords: [1532, 169],
    labelSide: 'end',
    showOnMap: 'local',
    exists: kingdom,
    summary: 'Південно-західний відріг Самотньої гори з ґномською сторожівнею.',
    retelling:
      'Воронячий пагорб височить над долиною [[dale|Долу]] та Бистрою річкою. Ґноми мали тут дозорний пост, а поряд жили ворони. У 2941 році загін Торіна використовував околиці пагорба як табір, а пізніше сюди звернувся по звістки від воронів.',
    note:
      'Рік створення сторожівні невідомий; позначено від заснування Підгірного королівства як умовну історичну межу. ' +
      note,
    sources: [
      doorstep,
      {
        book: 'hobbit',
        section: 'Розд. 15 «The Gathering of the Clouds», розд. 17 «The Clouds Burst»',
      },
      thror,
    ],
  },
  {
    slug: 'erebor-secret-door',
    name: NAMES['erebor-secret-door'],
    kind: 'region',
    coords: [1533, 139],
    labelSide: 'end',
    showOnMap: false,
    exists: kingdom,
    summary: 'Прихована брама на західному схилі Еребору, до якої веде гірська стежка.',
    retelling:
      'Між західними відрогами [[erebor|Самотньої гори]] під скельним навісом містився потаємний вхід. Мапа Трора допомогла [[bilbo|Більбо]] й загону Торіна знайти стежку; світло показало замкову шпарину в належний день. За дверима йшов хід у глибину гори, а не відкритий шлях на поверхні.',
    note:
      'Точний рік створення дверей невідомий. Маркер приблизний, підземний прохід не намальовано як дорогу. ' +
      note,
    sources: [doorstep, inside, thror],
  },
  {
    slug: 'long-lake',
    name: NAMES['long-lake'],
    kind: 'region',
    coords: [1548, 239],
    labelSide: 'end',
    showOnMap: 'local',
    summary: 'Довге озеро на Бистрій річці, біля якого лежить Озерне місто.',
    retelling:
      'Ця видовжена водойма лежить між скелястими берегами. [[running-river|Бистра річка]] впадає з півночі, а [[forest-river|Лісова річка]] — із заходу. Далі Бистра витікає через [[long-lake-falls|великий водоспад]] на південному кінці. [[esgaroth|Есґарот]] був сполучною ланкою між людьми, ельфами й ґномами; після загибелі старого міста у 2941 році його відбудували далі на північ.',
    note,
    sources: [welcome, { book: 'hobbit', section: 'Розд. 14 «Fire and Water»' }, mapWilderland],
  },
  {
    slug: 'running-river',
    name: NAMES['running-river'],
    kind: 'region',
    coords: [1582, 311],
    labelSide: 'start',
    showOnMap: false,
    summary: 'Велика річка Рованіону від Самотньої гори до моря Рун.',
    retelling:
      'Витік з-під [[erebor|Еребору]] через [[erebor-front-gate|Головну браму]] спадає до [[dale-valley|долини Долу]]. Річка огинає долину, тече до [[long-lake|Довгого озера]], виходить з нього на південь і приймає [[celduin-mirkwood-tributary|безіменну лісову притоку]] й [[carnen|Карнен]], перш ніж дістатися моря Рун.',
    note: 'Лінії річки та її приток підпорядковано взаємному розташуванню на мапі; меандри та ширина художньо реконструйовані.',
    sources: [welcome, doorstep, mapWilderland],
  },
  {
    slug: 'dale-valley',
    name: NAMES['dale-valley'],
    kind: 'region',
    coords: [1542, 166],
    labelSide: 'start',
    showOnMap: false,
    summary: 'Долина між південними відрогами Самотньої гори.',
    retelling:
      'Вода з головного входу [[erebor|Еребору]] спадає до долини, біля південного краю якої лежить [[dale|Дол]]. Старий шлях ішов східним берегом [[running-river|Бистрої річки]], а інші підходи вели до [[ravenhill|Воронячого пагорба]] й Залізних пагорбів. Після руйнування Долу землі спорожніли, а після відбудови знову обробляли поля й розводили сади.',
    note,
    sources: [doorstep, lastStage, thror],
  },
  {
    slug: 'erebor-falls',
    name: NAMES['erebor-falls'],
    kind: 'region',
    coords: [1548, 154],
    labelSide: 'start',
    showOnMap: false,
    summary: 'Водоспад потоку, що виходить з Головної брами Еребору.',
    retelling:
      'Потік падає зі скель під [[erebor-front-gate|Головною брамою]] в [[dale-valley|долину Долу]], утворюючи витік [[running-river|Бистрої річки]]. Це інша місцевість, ніж великий водоспад на півдні [[long-lake|Довгого озера]].',
    note,
    sources: [doorstep, thror],
  },
  {
    slug: 'lake-town-bay',
    name: NAMES['lake-town-bay'],
    kind: 'region',
    coords: [1540, 216],
    labelSide: 'end',
    showOnMap: false,
    summary: 'Захищена західна затока Довгого озера, де стояв довоєнний Есґарот.',
    retelling:
      'Затоку північніше гирла [[forest-river|Лісової річки]] захищав скельний виступ. Над водою стояло дерев’яне [[esgaroth|Озерне місто]] з мостом до суходолу. Після загибелі міста у 2941 році рештки паль і кістки Смоґа залишилися під водою; нове поселення збудували далі на північ.',
    note: 'Описовий заголовок, не окремий власний топонім Толкіна. Місце старої затоки приблизне; точне місце нового міста невідоме. Окремого маркера поселення тут немає.',
    sources: [welcome, { book: 'hobbit', section: 'Розд. 14 «Fire and Water»' }],
  },
  {
    slug: 'long-lake-falls',
    name: NAMES['long-lake-falls'],
    kind: 'region',
    coords: [1553, 261],
    labelSide: 'start',
    showOnMap: 'local',
    summary: 'Високий водоспад на південному витоку Довгого озера.',
    retelling:
      'З південного краю [[long-lake|Довгого озера]] вода падає великим водоспадом. Нижче знову тече [[running-river|Келдуїн]], прямує на південний схід і зрештою приймає Карнен. Водоспад відокремлює озерний басейн від нижньої течії.',
    note: 'Описова назва; висота, контури урвища та відстань від озера умовні.',
    sources: [welcome, mapWilderland],
  },
  {
    slug: 'celduin-mirkwood-tributary',
    name: NAMES['celduin-mirkwood-tributary'],
    kind: 'region',
    coords: [1525, 344],
    labelSide: 'start',
    showOnMap: false,
    summary: 'Безіменна притока з гір Лихолісся на північ від Старої лісової дороги.',
    retelling:
      'На мапі Дикокраю річка спускається зі східних схилів [[mirkwood-mountains|гір Лихолісся]] до [[running-river|Келдуїну]] трохи північніше перетину старої дороги та річки. Вона не тотожна Лісовій або Зачарованій річці, які належать до північного басейну.',
    note: 'Власної назви в джерелі немає. Точний хід русла реконструйовано.',
    sources: [mapWilderland],
  },
  {
    slug: 'carnen',
    name: NAMES.carnen,
    kind: 'region',
    coords: [1710, 278],
    labelSide: 'start',
    showOnMap: false,
    summary: 'Червона річка, яка тече від Залізних пагорбів до Келдуїну.',
    retelling:
      'Карнен витікає з [[iron-hills|Залізних пагорбів]] і з північного сходу вливається у [[running-river|Келдуїн]]. Під час війни 3019 року східняни перетнули її й відтіснили короля Бранда до [[dale|Долу]].',
    note: 'Річковий хід і місце переправи на атласі не є точним відтворенням.',
    sources: [mapWilderland, { book: 'lotr-appendices', section: 'Додаток А, III (ТЕ 3019)' }],
  },
  {
    slug: 'celduin-carnen-confluence',
    name: NAMES['celduin-carnen-confluence'],
    kind: 'region',
    coords: [1677, 423],
    labelSide: 'end',
    showOnMap: 'local',
    summary: 'Місце, де Карнен вливається в Бистру річку.',
    retelling:
      'Річки [[carnen|Карнен]] і [[running-river|Келдуїн]] з’єднуються на південний схід від Лихолісся; нижче спільне русло тече до великого моря Рун.',
    note: 'Описовий заголовок, точні координати умовні.',
    sources: [
      mapWilderland,
      { book: 'unfinished-tales', section: 'Покажчик назв (Carnen, Celduin)' },
    ],
  },
  {
    slug: 'desolation-of-smaug',
    name: NAMES['desolation-of-smaug'],
    kind: 'region',
    coords: [1564, 168],
    labelSide: 'start',
    showOnMap: false,
    exists: [{ from: { era: 'TA', year: 2770 }, to: { era: 'TA', year: 2941 } }],
    summary: 'Розорені драконом околиці Еребору й Долу під час влади Смоґа.',
    retelling:
      'Захоплення [[erebor|Еребору]] й руйнація [[dale|Долу]] перетворили колись населену місцевість на спустошений край. У 2941 році загін Торіна перетнув цю землю, шукаючи шлях до гори. Після загибелі Смоґа й відбудови Долу її історичний стан змінився.',
    note: 'Маркер позначає умовну історичну область, а не точний контур масштабів розорення.',
    sources: [
      doorstep,
      { book: 'hobbit', section: 'Розд. 19 «The Last Stage»' },
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 2770, 2941)' },
    ],
  },
];
