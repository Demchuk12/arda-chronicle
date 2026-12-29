import { NAMES } from '@shared/config';
import type { PlaceEntry } from '../model/place.types';

const remnant = [{ from: { era: 'FA' as const, year: 588 } }];
const second = [{ from: { era: 'SA' as const, year: 1 } }];
const exile = [{ from: { era: 'SA' as const, year: 3320 } }];
const attested = [{ from: { era: 'TA' as const, year: 1975 } }];
const umbar = [{ from: { era: 'SA' as const, year: 2280 } }];
const map = {
  book: 'unfinished-tales',
  section: 'Мапа «The West of Middle-earth at the End of the Third Age»',
} as const;
const gondorMap = { book: 'lotr-rotk', section: 'Мапа «Rohan, Gondor, and Mordor»' } as const;
const numenor = {
  book: 'peoples-of-middle-earth',
  section: 'Част. I, розд. VI «The Tale of Years of the Second Age»',
} as const;
const kings = {
  book: 'lotr-appendices',
  section: 'Додаток А, част. I (iv) «Gondor and the Heirs of Anárion»',
} as const;
const havens = {
  book: 'lotr-reader-companion',
  section: 'Незавершений покажчик Толкіна, стаття Grey Havens, с. 28',
} as const;
const approximation =
  'Відносне положення відоме з джерел; координати, форма берегів і розміри є художньою реконструкцією.';
const uncertainFoundation =
  'Точний рік заснування невідомий. Позначка з ТЕ 1975 відповідає засвідченому згадуванню, а не появі гавані.';

export const HARBOR_PLACES: readonly PlaceEntry[] = [
  {
    slug: 'gulf-of-lune',
    name: NAMES['gulf-of-lune'],
    kind: 'region',
    coords: [316, 511],
    labelSide: 'end',
    showOnMap: false,
    exists: remnant,
    summary: 'Морська затока, що розділяє Ліндон і прорізає південну частину Синіх гір.',
    retelling:
      'Після загибелі Белеріанду море ввійшло у розлом між уцілілими частинами Еред-Луїн. На північному березі лишився [[forlindon|Форліндон]], на південному — [[harlindon|Гарліндон]]. Біля східного краю затоки, де впадає [[lhun|Лун]], розкинулися [[grey-havens|Сірі Гавані]]. Західніше стоять [[forlond|Форлонд]] і [[harlond-lindon|Гарлонд]].',
    note: approximation,
    sources: [map, { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' }],
  },
  {
    slug: 'lhun',
    name: NAMES.lhun,
    kind: 'region',
    coords: [482, 422],
    labelSide: 'end',
    showOnMap: false,
    exists: remnant,
    summary: 'Річка зі східних схилів Синіх гір, що підходить до Сірих Гаваней з півночі.',
    retelling:
      'Лун стала прикордонною річкою між землями ельфів [[forlindon|Форліндону]] і Північним королівством. У Другу епоху вона була оборонним рубежем ельфів під час війни із Сауроном, а в Третю епоху через неї відступали вцілілі з Артедайну. Річка впадає в [[gulf-of-lune|затоку Лун]] поруч із [[grey-havens|Мітлондом]].',
    note: approximation,
    sources: [
      map,
      { book: 'unfinished-tales', section: 'Част. II, розд. 4 «Історія Ґаладріель і Келеборна»' },
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (iii) «Еріадор, Арнор і спадкоємці Ісілдура»',
      },
    ],
  },
  {
    slug: 'forlindon',
    name: NAMES.forlindon,
    kind: 'region',
    coords: [321, 450],
    labelSide: 'end',
    showOnMap: false,
    exists: second,
    summary: 'Північна частина Ліндону, на захід від Синіх гір.',
    retelling:
      'Після Війни Гніву сюди прийшли ельфи з затоплених земель. На землях на північ від [[gulf-of-lune|затоки Лун]] мешкав Верховний король нолдорів [[gil-galad|Ґіл-ґалад]]. На узбережжі стояла гавань [[forlond|Форлонд]].',
    note: approximation,
    sources: [map, { book: 'lotr-appendices', section: 'Додаток Б (ДЕ 1)' }],
  },
  {
    slug: 'harlindon',
    name: NAMES.harlindon,
    kind: 'region',
    coords: [340, 597],
    labelSide: 'end',
    showOnMap: false,
    exists: second,
    summary: 'Південна частина Ліндону між морем, Синіми горами та затокою Лун.',
    retelling:
      'Після затоплення Белеріанду в південній частині Ліндону осіли ельфи, серед яких було багато сіндарів. На південному березі [[gulf-of-lune|затоки Лун]] лежала гавань [[harlond-lindon|Гарлонд]], тоді як біля її східного краю містився [[grey-havens|Мітлонд]].',
    note: approximation,
    sources: [map, { book: 'lotr-appendices', section: 'Додаток Б (ДЕ 1)' }],
  },
  {
    slug: 'forlond',
    name: NAMES.forlond,
    kind: 'city',
    coords: [282, 483],
    labelSide: 'start',
    showOnMap: 'local',
    exists: attested,
    summary: 'Північна гавань Ліндону при гирлі безіменної річки.',
    retelling:
      'Форлонд містився на північному березі [[gulf-of-lune|затоки Лун]], західніше [[grey-havens|Мітлонду]]. На мапі Толкіна він стоїть біля річки, що тече через [[forlindon|Форліндон]]. У 1975 році Третьої епохи гавань прийняла частину флоту Ґондору, який прийшов на допомогу Північному королівству. Інші судна розмістилися у Мітлонді й [[harlond-lindon|Гарлонді]].',
    note: uncertainFoundation + ' Русло безіменної річки та маленька бухта реконструйовані.',
    sources: [map, kings],
  },
  {
    slug: 'harlond-lindon',
    name: NAMES['harlond-lindon'],
    kind: 'city',
    coords: [318, 532],
    labelSide: 'start',
    showOnMap: 'local',
    exists: attested,
    summary: 'Південна ельфійська гавань Ліндону, не однойменний порт Ґондору.',
    retelling:
      'Гарлонд стояв у невеликій бухті на південному узбережжі [[gulf-of-lune|затоки Лун]] у [[harlindon|Гарліндоні]]. Разом із [[forlond|Форлондом]] і [[grey-havens|Сірими Гаванями]] він прийняв кораблі Ґондору в 1975 році Третьої епохи. Його слід відрізняти від [[harlond-gondor|Гарлонду на Андуїні]].',
    note: uncertainFoundation + ' Форма малої бухти реконструйована.',
    sources: [map, kings],
  },
  {
    slug: 'mithlond-north-bank',
    name: NAMES['mithlond-north-bank'],
    kind: 'settlement',
    coords: [413, 495],
    labelSide: 'start',
    showOnMap: false,
    exists: second,
    summary: 'Північний берег двобережних Сірих Гаваней.',
    retelling:
      'Толкін описував Мітлонд як гавані з обох боків верхів’я [[gulf-of-lune|затоки Лун]]. Північний берег лежить поблизу впадання річки [[lhun|Лун]]. Разом із [[mithlond-south-bank|південним берегом]] він утворює порт [[grey-havens|Мітлонд]], яким правив [[cirdan|Кірдан]].',
    note: 'Це описова назва частини гаваней, не окремий топонім Толкіна. Місце причалів реконструйоване.',
    sources: [havens, map],
  },
  {
    slug: 'mithlond-south-bank',
    name: NAMES['mithlond-south-bank'],
    kind: 'settlement',
    coords: [416, 530],
    labelSide: 'end',
    showOnMap: false,
    exists: second,
    summary: 'Південний берег двобережних Сірих Гаваней.',
    retelling:
      'На південному боці східного краю [[gulf-of-lune|затоки Лун]] лежала інша частина [[grey-havens|Мітлонду]], навпроти [[mithlond-north-bank|північного берега]]. З цієї системи гаваней кораблі ельфів вирушали на Захід; точний берег, з якого відпливав кожен корабель, не зазначено.',
    note: 'Це описова назва частини гаваней, не окремий топонім Толкіна. Місце причалів реконструйоване.',
    sources: [havens, map, { book: 'lotr-rotk', section: 'кн. VI, розд. 9 «Сірі Гавані»' }],
  },
  {
    slug: 'sirith',
    name: NAMES.sirith,
    kind: 'region',
    coords: [1195, 1091],
    labelSide: 'end',
    showOnMap: false,
    exists: second,
    summary: 'Річка Лебенніну, що приймає Келос і впадає в Андуїн біля Пеларґіра.',
    retelling:
      'Сіріт тече з Білих гір на південь; на рівнині до нього приєднується Келос. У нижній течії річка сягає головної гавані [[pelargir|Пеларґіра]], де впадає у Великий Андуїн.',
    note: approximation,
    sources: [gondorMap, { book: 'lotr-rotk', section: 'кн. V, розд. 9 «Остання нарада»' }],
  },
  {
    slug: 'poros',
    name: NAMES.poros,
    kind: 'region',
    coords: [1301, 1142],
    labelSide: 'end',
    showOnMap: false,
    exists: second,
    summary: 'Річка між Південним Ітілієном і Південним Ґондором, притока Андуїну.',
    retelling:
      'Порос починається біля південного кінця Гір Тіні й тече на захід, нижче [[pelargir|Пеларґіра]] впадаючи в Андуїн. На дорозі до Гараду лежали [[crossings-of-poros|Броди Поросу]], біля яких відбулася битва в 2885 році Третьої епохи.',
    note: approximation,
    sources: [gondorMap, kings],
  },
  {
    slug: 'ethir-anduin',
    name: NAMES['ethir-anduin'],
    kind: 'region',
    coords: [1181, 1268],
    labelSide: 'end',
    showOnMap: false,
    exists: exile,
    summary: 'Дельта Андуїну нижче Пеларґіра, край рибалок та моряків.',
    retelling:
      'Після загибелі Нуменору східна частина затоки Белфалас значно обміліла й перетворилася на суходіл. Андуїн проклав нові рукави до моря, а [[pelargir|Пеларґір]] опинився далеко від відкритого узбережжя. Нижче міста лежать численні гирла річки. У Війну Персня частина місцевих рибалок попрямувала на захист Мінас-Тіріта.',
    note: 'Нинішня дельта реконструйована за пізньою географією. Її докатастрофічна форма і точні різниці відстаней не відтворені; поява позначки після ДЕ 3319 не означає, що до цього не існувало гирла Андуїну.',
    sources: [numenor, gondorMap, { book: 'lotr-rotk', section: 'кн. V, розд. 1 «Мінас-Тіріт»' }],
  },
  {
    slug: 'tolfalas',
    name: NAMES.tolfalas,
    kind: 'region',
    coords: [1159, 1355],
    labelSide: 'end',
    showOnMap: false,
    exists: remnant,
    summary: 'Острів у затоці Белфалас навпроти гирл Андуїну.',
    retelling:
      'Толфалас лежить на південь від [[ethir-anduin|гирл Андуїну]]. Під час занепаду Нуменору острів зазнав руйнувань від великих хвиль; у пізнішому описі він залишився самотньою горою в морі.',
    note: 'Розміри збереженої частини острова реконструйовані; окремий його докатастрофічний обрис не відтворено.',
    sources: [numenor, gondorMap],
  },
  {
    slug: 'harlond-gondor',
    name: NAMES['harlond-gondor'],
    kind: 'settlement',
    coords: [1266, 1017],
    labelSide: 'start',
    showOnMap: 'near',
    exists: exile,
    summary: 'Річкова гавань Ґондору біля південного кінця Пеленнорських полів.',
    retelling:
      'Гарлонд містився на західному березі Великої річки, де вона огинає землі на південь від [[minas-tirith|Мінас-Тіріта]]. 15 березня 3019 року саме сюди прибув [[aragorn|Араґорн]] на кораблях, захоплених у [[pelargir|Пеларґірі]]. Не плутати з [[harlond-lindon|одноіменною ельфійською гаванню в Ліндоні]].',
    note: 'Точний рік заснування невідомий. Початок показу від заснування Ґондору умовний; розміщення причалів реконструйовано.',
    sources: [
      gondorMap,
      { book: 'lotr-rotk', section: 'кн. V, розд. 6 «Битва на Пеленнорських полях»' },
    ],
  },
  {
    slug: 'harnen',
    name: NAMES.harnen,
    kind: 'region',
    coords: [1458, 1269],
    labelSide: 'end',
    showOnMap: false,
    exists: second,
    summary: 'Річка на південній межі давнього Ґондору, північніше Умбару.',
    retelling:
      'Гарнен тече від Гір Тіні до узбережжя Белеґаеру. Разом із [[poros|Поросом]] він окреслював простір Південного Ґондору, на південь від якого лежить [[umbar|Умбар]]. Межі влади над цими землями змінювалися впродовж Третьої епохи.',
    note: approximation,
    sources: [map, kings],
  },
  {
    slug: 'bay-of-umbar',
    name: NAMES['bay-of-umbar'],
    kind: 'region',
    coords: [1360, 1529],
    labelSide: 'end',
    showOnMap: false,
    exists: second,
    summary: 'Природна захищена гавань за довгим мисом на південь від Ґондору.',
    retelling:
      'Півострів, що відходить на захід від берега Белеґаеру й повертає до півдня, прикриває простору затоку від відкритого моря. Її вузький вхід лежить між кінцем півострова та протилежним берегом. Місто [[umbar|Умбар]] стоїть біля східного краю затоки, а [[umbar-headland|мис над гаванню]] нагадував морякам про давню могутність Нуменору.',
    note: approximation,
    sources: [map, kings],
  },
  {
    slug: 'umbar-headland',
    name: NAMES['umbar-headland'],
    kind: 'mountain',
    coords: [1311, 1500],
    labelSide: 'start',
    showOnMap: 'near',
    exists: umbar,
    summary: 'Мис, на найвищому пагорбі якого колись стояв білий пам’ятний стовп.',
    retelling:
      'Після оволодіння Умбаром ґондорські королі встановили білий стовп над гаванню, на згадку про підкорення Саурона [[ar-pharazon|Ар-Фаразонові]]. На його верхівці був кришталевий глобус, блиск якого помічали далеко в морі. Коли Умбар знову потрапив під владу прибічників Саурона, пам’ятник знищили. Сам мис і захищена [[bay-of-umbar|затока]] залишилися.',
    note: 'Мис — природний об’єкт. Роки спорудження і руйнування стовпа точно не встановлені; атлас не показує стовп як чинну споруду впродовж усієї історії мису.',
    sources: [kings],
  },
];
