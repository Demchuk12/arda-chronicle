import { NAMES } from '@shared/config';
import type { Interval } from '@shared/lib';
import type { SourceRef } from '@shared/model';
import type { PlaceEntry } from '../model/place.types';

/**
 * Dates are the conservative atlas depiction windows, not mountain lifespans:
 * maps IV and V do not allow an exact chronology of individual ranges.
 */
const MAP_IV_PERIOD: readonly Interval[] = [
  { from: { era: 'YT', year: 1 }, to: { era: 'YT', year: 1098 } },
];
const MAP_IV: SourceRef = {
  book: 'shaping-of-middle-earth',
  section: 'V «Амбарканта», мапа IV (с. 248–249)',
};
const EARLY_RANGES: SourceRef = {
  book: 'shaping-of-middle-earth',
  section: 'V «Амбарканта: про будову світу» (с. 239)',
};
const MAP_V: SourceRef = {
  book: 'shaping-of-middle-earth',
  section: 'V «Амбарканта», мапа V (с. 250–251)',
};

/** These points identify areas on the reconstructed atlas, not precise ancient summits. */
export const DISTANT_RANGES: readonly PlaceEntry[] = [
  {
    slug: 'ancient-grey-mountains',
    name: NAMES['ancient-grey-mountains'],
    kind: 'mountain',
    coords: [840, 1880],
    labelSide: 'start',
    showOnMap: false,
    dateWindowKind: 'reconstruction',
    exists: MAP_IV_PERIOD,
    summary: 'Давнє південно-західне пасмо Середзем’я на докатастрофічній мапі IV «Амбарканти».',
    retelling:
      'У ранній космографії Сірі гори утворювали південне продовження лінії Синіх гір, а [[yellow-mountains|Жовті гори]] відповідали їм на сході. Між цими південними пасмами лежало внутрішнє [[sea-of-ringil|море Рінґіль]]. Така географія належить до схеми Арди після падіння Світильників і до Війни валар. Коли море розширилося й відділило [[dark-land|Темну Землю]], старі співвідношення земель змінилися.',
    note: '«Давні» — редакційне уточнення, щоб відрізнити це пасмо від північних [[grey-mountains|Сірих гір (Еред-Мітрін)]] у пізніших оповідях. Точне розташування, обриси, висота й подальша доля пасма невідомі. Позначка умовна; роки показу відповідають ранній схемі до умовного кінця переходу у 1099 році Дерев; точна дата зміни рельєфу під час війни невідома.',
    sources: [EARLY_RANGES, MAP_IV, MAP_V],
  },
  {
    slug: 'yellow-mountains',
    name: NAMES['yellow-mountains'],
    kind: 'mountain',
    coords: [1470, 1870],
    labelSide: 'end',
    showOnMap: false,
    dateWindowKind: 'reconstruction',
    exists: MAP_IV_PERIOD,
    summary: 'Давнє південно-східне гірське пасмо, зображене у ранній космографії Толкіна.',
    retelling:
      'За «Амбаркантою» південне продовження [[orocarni|Червоних гір]] відповідало [[ancient-grey-mountains|давнім Сірим горам]] на протилежному, західному боці материка. Мапа IV розташовує Жовті гори на сході від [[sea-of-ringil|моря Рінґіль]], до Війни валар. На мапі V, створеній для світу після цієї війни, названого пасма вже не показано.',
    note: 'Відсутність пасма на мапі V сама по собі не визначає долі всіх його гір. Показ ранньої схеми триває до умовного переходу у 1099 році Дерев; точна дата зміни рельєфу невідома, а точка й форми гір умовні. Толкін не описав тут народів, міст, родовищ або вулканів.',
    sources: [EARLY_RANGES, MAP_IV, MAP_V],
  },
  {
    slug: 'mountains-of-the-wind',
    name: NAMES['mountains-of-the-wind'],
    kind: 'mountain',
    coords: [2000, 1050],
    labelSide: 'start',
    showOnMap: false,
    dateWindowKind: 'reconstruction',
    exists: MAP_IV_PERIOD,
    summary: 'Давній гірський рубіж на захід від Гільдоріену в ранніх схемах Середзем’я.',
    retelling:
      'На мапі IV «Амбарканти» гори лежать між [[orocarni|Червоними горами]] на півночі та [[yellow-mountains|Жовтими горами]] на півдні, на заході від землі майбутнього пробудження людей, [[hildorien|Гільдоріену]]. Назву пов’язано з сильними вітрами зі сходу перед сходом Сонця. На мапі V пасмо не позначене, а в пізніших версіях легендаріуму його назва не повторюється.',
    note: 'Це рання картографічна назва, не точний хребет із пізньої географії. Позначку поставлено орієнтовно на захід від Гільдоріену; невідомо, як пасмо змінювалося після війни. Показ обмежено ранньою схемою до умовного кінця переходу у 1099 році Дерев, хоча її текст пов’язує вітри із Сонцем; це не дата зникнення гір.',
    sources: [
      EARLY_RANGES,
      MAP_IV,
      MAP_V,
      { book: 'shaping-of-middle-earth', section: 'V «Амбарканта», коментар (с. 257)' },
    ],
  },
  {
    slug: 'orocarni',
    name: NAMES.orocarni,
    kind: 'mountain',
    coords: [2163, 256],
    labelSide: 'end',
    showOnMap: false,
    dateWindowKind: 'reconstruction',
    exists: [{ from: { era: 'YT', year: 1 }, to: { era: 'FA', year: 587 } }],
    summary: 'Червоні гори на далекому північному сході Середзем’я, поблизу колиски ельфів.',
    retelling:
      'Після падіння Світильників рання схема світу розміщує Червоні гори на сході Середзем’я навпроти Синіх гір на заході. На захід від них лежав ліс поблизу моря Гелкар і затоки [[cuivienen|Куівіенен]], де пробудилися ельфи. На півдні їхню лінію продовжували [[yellow-mountains|Жовті гори]]. У пізнішому тексті «Про ґномів і людей» згадано чотири східні роди ґномів; їхні точні оселі не названі, тому не можна впевнено приписати їх Орокарні.',
    note: 'Назва Орокарні означає Червоні гори. Позначка приблизна й узгоджена з картою пробудження ельфів. Межі й доля гір у пізніші епохи не встановлені; часовий діапазон обмежує реконструкцію, а не доводить їхнього зникнення.',
    sources: [
      MAP_IV,
      { book: 'shaping-of-middle-earth', section: 'V «Амбарканта», коментар (с. 256)' },
      { book: 'morgoths-ring', section: 'II «Аннали Аману», примітка до § 41 (с. 77)' },
      { book: 'peoples-of-middle-earth', section: 'X «Про ґномів і людей» (с. 301)' },
      { book: 'silmarillion', section: 'Квента Сильмариліон, розд. 1 «Про початок днів»' },
    ],
  },
  {
    slug: 'grey-mountains',
    name: NAMES['grey-mountains'],
    kind: 'mountain',
    coords: [1311, 85],
    labelSide: 'end',
    showOnMap: false,
    exists: [{ from: { era: 'SA', year: 1 } }],
    summary: 'Еред-Мітрін, північне гірське пасмо Середзем’я, відоме з історії народу Дюріна.',
    retelling:
      'На північ від [[mirkwood|Лихолісся]] Сірі гори тягнуться від Гундабаду до розгалужень біля Сухої Пустки. Після втечі ґномів із [[moria|Морії]] частина народу Дюріна оселилася в цих горах. Торін I залишив [[erebor|Еребор]] у 2210 році Третьої епохи й переселився до родичів на півночі. Згодом дракони почали нападати на їхні поселення; після загибелі Даїна I у 2589 році більшість ґномів покинула край. Одні пішли до Еребору, інші — до [[iron-hills|Залізних пагорбів]].',
    note: 'Це не [[ancient-grey-mountains|давні Сірі гори]] південно-західної схеми «Амбарканти». Північний хребет відомий і раніше, але показ узгоджено з пізнішими картами атласу. Висота й детальний рельєф реконструйовані.',
    sources: [
      { book: 'unfinished-tales', section: 'Мапа «Захід Середзем’я наприкінці Третьої епохи»' },
      { book: 'lotr-appendices', section: 'Додаток А, част. III «Народ Дюріна»' },
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 2210, 2589–2590)' },
      {
        book: 'peoples-of-middle-earth',
        section: 'X «Про ґномів і людей», стосунки Довгоборідних ґномів і людей',
      },
    ],
  },
];
