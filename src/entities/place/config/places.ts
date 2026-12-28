import { NAMES } from '@shared/config';
import type { ArdaDate, EraId, Interval } from '@shared/lib';
import type { PlaceEntry } from '../model/place.types';
import { BELERIAND_PLACES } from './beleriand';
import { ELDER_AND_LATER_PLACES } from './elder-and-later';
import { FAR_PLACES } from './far-lands';
import { NORTHERN_REALM_PLACES } from './northern-realms';
import { SOUTHERN_GONDOR_PLACES } from './southern-gondor';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });
const span = (from: ArdaDate, to?: ArdaDate): readonly Interval[] => [{ from, to }];

export const PLACES: readonly PlaceEntry[] = [
  {
    slug: 'shire',
    name: NAMES.shire,
    kind: 'region',
    coords: [524, 524],
    labelSide: 'end',
    showOnMap: true,
    exists: span(at('TA', 1601)),
    summary: 'Земля гобітів у західному Еріадорі, заснована за дозволом короля Арґелеба II.',
    retelling:
      'У 1601 році Третьої епохи брати Марчо й Бланко перевели гобітів через Барандуїн і заснували Гобітанію на землях [[arthedain|Артедайну]]. Вона простяглася на чотири чверті й майже півтори тисячі років жила в мирі, під незримою охороною слідопитів Півночі. Звідси вирушили [[bilbo|Більбо]], [[frodo|Фродо]], [[sam|Сем]], [[merry|Мері]] та [[pippin|Піпін]].',
    sources: [
      { book: 'lotr-fotr', section: 'Пролог «Про гобітів»' },
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 1601)' },
    ],
  },
  {
    slug: 'bywater',
    name: NAMES.bywater,
    kind: 'settlement',
    coords: [548, 532],
    labelSide: 'start',
    showOnMap: false,
    exists: span(at('TA', 1601)),
    summary: 'Селище в Гобітанії біля Приводського ставу, місце останньої битви Війни Персня.',
    retelling:
      'Приводдя лежало неподалік Гобітона при Східній дорозі й славилося заїздом «Зелений Дракон». Саме на Приводській дорозі 3 листопада 3019 року гобіти під проводом [[merry|Мері]] й [[pippin|Піпіна]] розбили розбійників [[saruman|Сарумана]], поклавши край його владі в [[shire|Гобітанії]].',
    sources: [{ book: 'lotr-rotk', section: 'кн. VI, розд. 8 «Очищення Гобітанії»' }],
  },
  {
    slug: 'bree',
    name: NAMES.bree,
    kind: 'settlement',
    coords: [660, 496],
    labelSide: 'start',
    showOnMap: true,
    exists: span(at('SA', 1)),
    summary: 'Найдавніше поселення людей в Еріадорі на перетині Великої Східної та Зеленої доріг.',
    retelling:
      'Брі стояло на схилі пагорба й було єдиним місцем у Середзем\u2019ї, де люди й гобіти мешкали поруч в одній громаді. У заїзді «Брикливий поні» восени 3018 року [[frodo|Фродо]] та його супутники зустріли [[aragorn|Блукача]], який повів їх до [[rivendell|Рівендела]].',
    note: 'Точний рік заснування Брі в книгах не названо: зазначено лише, що люди оселилися тут ще в Другій епосі, до приходу нуменорців у 3320 році.',
    sources: [
      { book: 'lotr-fotr', section: 'кн. I, розд. 9 «Під вивіскою “Брикливого поні”»' },
      { book: 'lotr-appendices', section: 'Додаток F, част. I «Про людей»' },
    ],
  },
  {
    slug: 'weathertop',
    name: NAMES.weathertop,
    kind: 'ruin',
    coords: [736, 480],
    labelSide: 'start',
    showOnMap: 'near',
    exists: span(at('SA', 3320), at('TA', 1409)),
    summary:
      'Вартова вежа Амон Сул на південному краї Вітряних пагорбів, де зберігався головний палантір Арнору.',
    retelling:
      'Фортецю на вершині пагорба звів [[elendil|Еленділ]]. Після поділу Арнору [[arthedain|Артедайн]], [[cardolan|Кардолан]] і [[rhudaur|Рудаур]] сперечалися за цей стратегічний пагорб і палантір. У 1409 році Третьої епохи вежу спалило військо [[angmar|Анґмара]], але палантір урятували й перенесли до [[fornost|Форноста]]. У жовтні 3018 року на руїнах Амон Сул [[witch-king|Король-чарівник]] поранив [[frodo|Фродо]] морґульським клинком.',
    sources: [
      { book: 'lotr-fotr', section: 'кн. I, розд. 11 «Ніж у темряві»' },
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (iii) «Еріадор, Арнор і спадкоємці Ісілдура»',
      },
    ],
  },
  {
    slug: 'fornost',
    name: NAMES.fornost,
    kind: 'fortress',
    coords: [648, 398],
    labelSide: 'end',
    showOnMap: true,
    exists: span(at('SA', 3320), at('TA', 1974)),
    summary:
      'Фортеця королів Артедайну на Північних схилах, столиця Північного королівства після занепаду Аннумінаса.',
    retelling:
      'Форност Ерайн («Північна твердиня королів») став осередком [[arthedain|Артедайну]] після поділу [[arnor|Арнору]]. У 1974 році Третьої епохи його захопив [[witch-king|Король-чарівник Анґмара]], і попри перемогу союзників у [[battle-of-fornost|битві при Форності]] наступного року місто спорожніло й заросло травою, діставши назву Рову Мертвих.',
    note: 'У М1 датою занепаду було помилково вказано ТЕ 1975; за Додатком Б Форност упав у 1974 році, за рік до вирішальної битви.',
    sources: [
      { book: 'lotr-appendices', section: 'Додаток А, част. I (iii) «Арнор»' },
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 1974–1975)' },
    ],
  },
  {
    slug: 'grey-havens',
    name: NAMES['grey-havens'],
    kind: 'city',
    coords: [433, 511],
    labelSide: 'end',
    showOnMap: true,
    exists: span(at('SA', 1)),
    summary: 'Порт ельфів у затоці Лун, звідки кораблі Кірдана вирушали на Захід до Аману.',
    retelling:
      'Засновані на початку Другої епохи, Сірі Гавані залишалися під опікою Кірдана Корабела впродовж усієї Третьої епохи. Саме тут Кірдан передав [[gandalf|Ґандальфу]] перстень [[narya|Нар\u2019я]], а у вересні 3021 року звідси відплив Білий Корабель із Хранителями Перснів.',
    sources: [
      { book: 'lotr-rotk', section: 'кн. VI, розд. 9 «Сірі Гавані»' },
      { book: 'lotr-appendices', section: 'Додаток Б (ДЕ 1, ТЕ 3021)' },
    ],
  },
  {
    slug: 'rivendell',
    name: NAMES.rivendell,
    kind: 'settlement',
    coords: [864, 444],
    labelSide: 'end',
    showOnMap: true,
    exists: span(at('SA', 1697)),
    summary:
      'Прихована долина Імладріс біля підніжжя Мглистих гір, оселя Елронда й прихисток знань.',
    retelling:
      '[[elrond]] заснував Рівендел у 1697 році Другої епохи після падіння Ереґіону. Упродовж Третьої епохи Останній Привітний Дім беріг реліквії Північного королівства, зокрема уламки [[narsil-anduril|Нарсіла]], виховав [[aragorn|Араґорна]] й у жовтні 3018 року прийняв Раду, на якій було утворено Братство Персня.',
    sources: [
      { book: 'lotr-fotr', section: 'кн. II, розд. 1–2 «Багато зустрічей», «Рада в Елронда»' },
      { book: 'lotr-appendices', section: 'Додаток Б (ДЕ 1697)' },
    ],
  },
  {
    slug: 'moria',
    name: NAMES.moria,
    kind: 'city',
    coords: [960, 560],
    labelSide: 'end',
    showOnMap: true,
    exists: span(at('YT', 1250)),
    summary: 'Найвеличніше підземне царство ґномів у Мглистих горах, єдине джерело мітрилу.',
    retelling:
      'Кгазад-дум заснував Дюрін Безсмертний ще в Роки Дерев. У 1980 році Третьої епохи ґноми, добуваючи мітрил, розбудили балроґа — Прокляття Дюріна, і наступного року покинули чертоги. Спроба Баліна відродити колонію (2989–2994) закінчилася загибеллю, а в січні 3019 року крізь темні зали пройшло Братство Персня, де на мосту Кгазад-думу впав [[gandalf]].',
    note: 'Рік заснування Дюріном I у Роки Дерев у книгах не подано точно; вказано умовну дату в межах епохи.',
    sources: [
      { book: 'lotr-fotr', section: 'кн. II, розд. 4–5 «Подорож у темряві», «Міст Кгазад-думу»' },
      { book: 'lotr-appendices', section: 'Додаток А, част. III «Народ Дюріна»' },
    ],
  },
  {
    slug: 'dimrill-dale',
    name: NAMES['dimrill-dale'],
    kind: 'region',
    coords: [1004, 560],
    labelSide: 'start',
    showOnMap: false,
    summary: 'Долина перед Східною брамою Морії з Дзеркальним озером Келед-зарам.',
    retelling:
      'Азанулбізар (ельфійською Нандугіріон) розкинувся на східному схилі Мглистих гір. У 2799 році тут відбулася кривава [[azanulbizar|битва при Азанулбізарі]], що завершила війну ґномів і орків.',
    sources: [{ book: 'lotr-appendices', section: 'Додаток А, част. III «Народ Дюріна»' }],
  },
  {
    slug: 'lorien',
    name: NAMES.lorien,
    kind: 'forest',
    coords: [1092, 592],
    labelSide: 'start',
    showOnMap: true,
    exists: span(at('FA', 1)),
    summary: 'Золотий ліс малорнів за Мглистими горами, володіння Ґаладріель і Келеборна.',
    retelling:
      'Заселений лісовими ельфами ще за давніх епох, Лотлорієн розквітнув під охороною персня Неньї, який носила [[galadriel]]. У січні–лютому 3019 року тут знайшло перепочинок і дари Братство Персня, а під час Війни Персня ельфи відбили три напади з [[dol-guldur|Дол Ґулдуру]].',
    sources: [
      { book: 'lotr-fotr', section: 'кн. II, розд. 6–8 «Лотлорієн», «Прощання з Лорієном»' },
      { book: 'unfinished-tales', section: 'Част. II, розд. 4 «Історія Ґаладріель і Келеборна»' },
    ],
  },
  {
    slug: 'gladden-fields-vale',
    name: NAMES['gladden-fields-vale'],
    kind: 'region',
    coords: [1150, 400],
    labelSide: 'start',
    showOnMap: false,
    summary: 'Болотиста низина біля впадіння річки Ірисної в Андуїн.',
    retelling:
      'У 2 році Третьої епохи серед цих заростей орки влаштували засідку на [[isildur|Ісілдура]], й [[one-ring|Єдиний Перстень]] поринув у мул Андуїну. Через дві з половиною тисячі років його знайшли Деаґол і [[gollum|Смеаґол]].',
    sources: [{ book: 'unfinished-tales', section: 'Част. III, розд. 1 «Лихо на Ірисних полях»' }],
  },
  {
    slug: 'celebrant-field',
    name: NAMES['celebrant-field'],
    kind: 'region',
    coords: [1140, 660],
    labelSide: 'start',
    showOnMap: false,
    summary:
      'Рівнина між річками Срібложилка та Лімлайт на північному кордоні давніх володінь Ґондору.',
    retelling:
      'У 2510 році на цьому полі військо Ґондору опинилося в оточенні балхотів і орків, доки несподіваний удар кінноти [[eorl|Еорла Юного]] не приніс перемогу в [[celebrant|битві на Полі Келебрант]].',
    sources: [
      {
        book: 'unfinished-tales',
        section: 'Част. III, розд. 2 «Кіріон і Еорл та дружба Ґондору й Рогану»',
      },
    ],
  },
  {
    slug: 'dol-guldur',
    name: NAMES['dol-guldur'],
    kind: 'fortress',
    coords: [1268, 528],
    labelSide: 'start',
    showOnMap: true,
    exists: span(at('TA', 1050), at('TA', 3019)),
    summary: 'Похмура твердиня на півдні Лихолісся, приховане лігво Саурона-Некроманта.',
    retelling:
      'Близько 1050 року Третьої епохи на пагорбі Амон Ланк оселився [[sauron]], і Зеленолісся потемніло, ставши Лихоліссям. У 2941 році Біла Рада витіснила його звідси, але [[sauron]] повернувся до [[barad-dur|Барад-дура]], лишивши тут назґулів. 28 березня 3019 року [[galadriel]] зруйнувала стіни фортеці й очистила пагорб.',
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б (ТЕ 1050, 2941, 3019)' }],
  },
  {
    slug: 'fangorn',
    name: NAMES.fangorn,
    kind: 'forest',
    coords: [924, 808],
    labelSide: 'start',
    showOnMap: false,
    summary: 'Прадавній ліс на південному кінці Мглистих гір, остання домівка ентів.',
    retelling:
      'Названий за іменем найстаршого з ентів, Фанґорн уберіг дерева й пастирів дерев від прадавніх часів. У березні 3019 року прихід [[merry|Мері]] та [[pippin|Піпіна]] підштовхнув ентів до походу на [[isengard|Ізенґард]].',
    sources: [{ book: 'lotr-tt', section: 'кн. III, розд. 4 «Деревобород»' }],
  },
  {
    slug: 'isengard',
    name: NAMES.isengard,
    kind: 'fortress',
    coords: [892, 796],
    labelSide: 'end',
    showOnMap: true,
    exists: span(at('SA', 3320)),
    summary: 'Кільцева фортеця Анґреност із чорною вежею Ортанк, передана під опіку Сарумана.',
    retelling:
      'Збудована нуменорцями в проході Рогану, фортеця зберігала [[orthanc-palantir|палантір Ортанка]]. У 2759 році намісник Берен передав ключі від вежі [[saruman|Саруману]], який згодом перетворив долину на кузні війни. У березні 3019 року енти зруйнували мури й затопили Ізенґард, замкнувши зрадника в Ортанку.',
    sources: [
      { book: 'lotr-tt', section: 'кн. III, розд. 8–10 «Дорога на Ізенґард», «Голос Сарумана»' },
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 2759, 3019)' },
    ],
  },
  {
    slug: 'fords-of-isen',
    name: NAMES['fords-of-isen'],
    kind: 'river-crossing',
    coords: [876, 840],
    labelSide: 'end',
    showOnMap: false,
    summary: 'Стратегічні броди через річку Ізен на західному кордоні Рогану.',
    retelling:
      'Наприкінці лютого й на початку березня 3019 року тут відбулися дві жорстокі сутички рогіримів із військами [[saruman|Сарумана]]: у першій поліг син [[theoden|Теодена]] Теодред, а після другої ворог прорвався до [[helms-deep|Гельмового Яру]].',
    sources: [{ book: 'unfinished-tales', section: 'Част. III, розд. 5 «Битви при Бродах Ізену»' }],
  },
  {
    slug: 'helms-deep',
    name: NAMES['helms-deep'],
    kind: 'fortress',
    coords: [880, 896],
    labelSide: 'end',
    showOnMap: 'near',
    exists: span(at('SA', 3320)),
    summary: 'Ущелина в Білих горах із твердинею Горнбург і Сяючими печерами Аґларонду.',
    retelling:
      'Зведена ґондорцями й названа згодом на честь короля Гельма Молоторукого, ця фортеця ніколи не падала перед ворогом. У ніч із 3 на 4 березня 3019 року тут відбулася [[hornburg|битва при Горнбурзі]], у якій [[theoden|Теоден]], [[aragorn|Араґорн]], [[legolas|Леґолас]], [[gimli|Ґімлі]] та [[gandalf|Ґандальф]] розгромили армію [[saruman|Сарумана]].',
    sources: [{ book: 'lotr-tt', section: 'кн. III, розд. 7 «Гельмів Яр»' }],
  },
  {
    slug: 'edoras',
    name: NAMES.edoras,
    kind: 'city',
    coords: [968, 888],
    labelSide: 'start',
    showOnMap: true,
    exists: span(at('TA', 2569)),
    summary: 'Столиця Рогану на зеленому пагорбі біля Білих гір із золотим чертогом Медусельд.',
    retelling:
      'Золотий чертог Медусельд завершив король Бреґо, син [[eorl|Еорла]], у 2569 році. У березні 3019 року [[gandalf]] визволив тут [[theoden|Теодена]] від згубних чарів і нашіптувань Ґріми, після чого король підняв Роган на війну.',
    sources: [
      { book: 'lotr-tt', section: 'кн. III, розд. 6 «Король Золотого Чертогу»' },
      { book: 'lotr-appendices', section: 'Додаток А, част. II «Дім Еорла»' },
    ],
  },
  {
    slug: 'minas-tirith',
    name: NAMES['minas-tirith'],
    kind: 'city',
    coords: [1236, 940],
    labelSide: 'end',
    showOnMap: true,
    exists: span(at('SA', 3320)),
    summary: 'Семиярусне Біле Місто Ґондору під горою Міндоллуїн, столиця Південного королівства.',
    retelling:
      'Засноване Анаріоном як Мінас Анор у 3320 році Другої епохи, місто стало столицею Ґондору в 1640 році Третьої епохи й дістало назву Мінас-Тіріт («Вежа Варти») після падіння [[minas-morgul|Мінас Ітіля]] у 2002 році. У березні 3019 року місто витримало облогу Мордору, що завершилася [[pelennor|битвою на Пеленнорських полях]], а в травні тут коронували [[aragorn|Араґорна II]].',
    sources: [
      { book: 'lotr-rotk', section: 'кн. V, розд. 1 «Мінас-Тіріт»' },
      { book: 'lotr-appendices', section: 'Додаток Б (ДЕ 3320, ТЕ 1640, 2002)' },
    ],
  },
  {
    slug: 'osgiliath',
    name: NAMES.osgiliath,
    kind: 'ruin',
    coords: [1288, 944],
    labelSide: 'start',
    showOnMap: true,
    // The ruins remain a selectable site after the sack.
    exists: span(at('SA', 3320)),
    summary: 'Давня столиця Ґондору на обох берегах Андуїну, зруйнована у війнах із Мордором.',
    retelling:
      'Збудований [[isildur|Ісілдуром]] і Анаріоном, Осґіліат занепав після Великої моровиці 1636 року й був остаточно спустошений уруками в 2475 році. У 3018–3019 роках його руїни боронили [[boromir]] і [[faramir]], стримуючи переправу ворога.',
    sources: [
      { book: 'lotr-rotk', section: 'кн. V, розд. 4 «Облога Ґондору»' },
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (iv) «Ґондор і спадкоємці Анаріона»',
      },
    ],
  },
  {
    slug: 'minas-morgul',
    name: NAMES['minas-morgul'],
    kind: 'fortress',
    coords: [1372, 956],
    labelSide: 'start',
    showOnMap: 'near',
    exists: span(at('SA', 3320), at('TA', 3019)),
    summary: 'Фортеця Мінас Ітіль, захоплена назґулами й перетворена на Вежу Чорного Чаклунства.',
    retelling:
      'Колись прекрасне місто [[isildur|Ісілдура]], Мінас Ітіль впав під ударом назґулів у 2002 році Третьої епохи й став лігвом [[witch-king|Короля-чарівника]]. Звідси він викликав на поєдинок короля [[earnur|Еарнура]], а у 3019 році повів військо на [[minas-tirith|Мінас-Тіріт]]. Після перемоги король [[aragorn|Елессар]] наказав зруйнувати фортецю дощенту.',
    sources: [
      { book: 'lotr-tt', section: 'кн. IV, розд. 8 «Сходи Кіріт Унґолу»' },
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 2002)' },
    ],
  },
  {
    slug: 'black-gate',
    name: NAMES['black-gate'],
    kind: 'fortress',
    coords: [1432, 744],
    labelSide: 'end',
    showOnMap: true,
    exists: span(at('SA', 1000), at('TA', 3019)),
    summary:
      'Залізна брама Мораннон між Попільними та Тіньовими горами — північний вхід до Мордору.',
    retelling:
      'Укріплена Вежами Зубів, Чорна Брама замикала перевал Кіріт Ґорґор. 25 березня 3019 року перед нею військо Заходу на чолі з [[aragorn|Араґорном]] і [[gandalf|Ґандальфом]] дало [[morannon|битву при Моранноні]], аби відвернути Око [[sauron|Саурона]] від [[orodruin|Ородруїну]].',
    sources: [{ book: 'lotr-rotk', section: 'кн. V, розд. 10 «Чорна Брама відчиняється»' }],
  },
  {
    slug: 'orodruin',
    name: NAMES.orodruin,
    kind: 'mountain',
    coords: [1580, 944],
    labelSide: 'start',
    showOnMap: true,
    summary: 'Вогняна гора в Мордорі, у надрах якої було викувано й знищено Єдиний Перстень.',
    retelling:
      'У Тріщині Долі в надрах Ородруїну [[sauron]] близько 1600 року Другої епохи викував [[one-ring|Єдиний Перстень]]. Лише в цьому полум\u2019ї його можна було знищити, що й сталося 25 березня 3019 року, коли [[gollum]] зірвався з Перснем у вогняну прірву на очах [[frodo|Фродо]] та [[sam|Сема]].',
    sources: [{ book: 'lotr-rotk', section: 'кн. VI, розд. 3 «Судна гора»' }],
  },
  {
    slug: 'barad-dur',
    name: NAMES['barad-dur'],
    kind: 'fortress',
    coords: [1700, 864],
    labelSide: 'start',
    showOnMap: true,
    exists: [
      { from: at('SA', 1000), to: at('SA', 3441) },
      { from: at('TA', 2951), to: at('TA', 3019) },
    ],
    summary: 'Темна Вежа Саурона в Мордорі, зведена силою Єдиного Персня.',
    retelling:
      'Почата [[sauron|Сауроном]] близько 1000 року Другої епохи, Темна Вежа була зруйнована після семирічної облоги Останнього Союзу у 3441 році, але її підвалини вціліли, доки існував [[one-ring|Єдиний Перстень]]. У 2951 році Третьої епохи [[sauron]] почав її відбудову, а 25 березня 3019 року вежа остаточно обвалилася зі знищенням Персня.',
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б (ДЕ 1000, 3441; ТЕ 2951, 3019)' }],
  },
  {
    slug: 'erebor',
    name: NAMES.erebor,
    kind: 'mountain',
    coords: [1544, 140],
    labelSide: 'start',
    showOnMap: true,
    exists: span(at('TA', 1999)),
    summary: 'Самотня гора — Підгірне королівство ґномів на сході Рованіону.',
    retelling:
      'Засноване Траїном I у 1999 році після втрати [[moria|Морії]], королівство досягло нечуваного багатства за Трора, доки у 2770 році його не захопив дракон Смоґ. У 2941 році похід [[thorin|Торіна Дубощита]] і [[bilbo|Більбо Торбина]] призвів до загибелі дракона, [[five-armies|битви П\u2019яти воїнств]] і відродження Еребору під владою [[dain|Даїна II]].',
    sources: [
      { book: 'hobbit', section: 'Розд. 1 «Несподівана гостина», розд. 19 «Остання стадія»' },
      { book: 'lotr-appendices', section: 'Додаток А, част. III «Народ Дюріна»' },
    ],
  },
  {
    slug: 'dale',
    name: NAMES.dale,
    kind: 'city',
    coords: [1540, 176],
    labelSide: 'end',
    showOnMap: 'near',
    exists: [{ from: at('TA', 2590), to: at('TA', 2770) }, { from: at('TA', 2941) }],
    summary: 'Місто людей Півночі в долині біля підніжжя Еребору, давній союзник ґномів.',
    retelling:
      'Дол процвітав завдяки торгівлі з [[erebor|Еребором]], аж поки дракон Смоґ не знищив його у 2770 році. Після перемоги над драконом [[bard|Бард Лучник]] відбудував місто й став його королем; під час Війни Персня Дол і Еребор разом стримали армію східнян.',
    sources: [
      { book: 'hobbit', section: 'Розд. 19 «Остання стадія»' },
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 3019)' },
    ],
  },
  {
    slug: 'esgaroth',
    name: NAMES.esgaroth,
    kind: 'city',
    coords: [1548, 224],
    labelSide: 'start',
    showOnMap: 'near',
    exists: span(at('TA', 2590)),
    summary: 'Торгове місто на палях посеред Довгого озера на південь від Еребору.',
    retelling:
      'Мешканці Озерного міста прийняли загін [[thorin|Торіна]], коли той прямував до Самотньої гори. Восени 2941 року дракон Смоґ спалив Есґарот, але [[bard]] вразив його чорною стрілою; згодом місто відбудували вище по озеру за допомогою скарбів [[erebor|Еребору]].',
    sources: [{ book: 'hobbit', section: 'Розд. 10 «Гостинний прийом», розд. 14 «Вогонь і вода»' }],
  },
  {
    slug: 'iron-hills',
    name: NAMES['iron-hills'],
    kind: 'region',
    coords: [1720, 148],
    labelSide: 'start',
    showOnMap: false,
    exists: span(at('TA', 2590)),
    summary: 'Східні володіння ґномів роду Дюріна, край залізних копалень і загартованих воїнів.',
    retelling:
      'Засновані Ґрором у 2590 році, Залізні пагорби стали оплотом ґномів після розорення [[erebor|Еребору]]. Саме звідси [[dain|Даїн Залізноступ]] привів п\u2019ять сотень важкоозброєних воїнів на допомогу [[thorin|Торіну]] в [[five-armies|битві П\u2019яти воїнств]].',
    sources: [{ book: 'lotr-appendices', section: 'Додаток А, част. III «Народ Дюріна»' }],
  },
  {
    slug: 'woodland-realm',
    name: NAMES['woodland-realm'],
    kind: 'forest',
    coords: [1400, 240],
    labelSide: 'end',
    showOnMap: false,
    exists: span(at('SA', 750)),
    summary: 'Лісове королівство ельфів Трандуїла в північній частині Лихолісся.',
    retelling:
      'Засноване Орофером у Другій епосі, королівство перемістилося на північ після появи тіні в [[dol-guldur|Дол Ґулдурі]]. Звідси походив [[legolas]], а військо Трандуїла билося поруч із людьми й ґномами в [[five-armies|битві П\u2019яти воїнств]].',
    sources: [
      { book: 'hobbit', section: 'Розд. 8 «Мухи й павуки», розд. 17 «Гроза розбушувалася»' },
      {
        book: 'unfinished-tales',
        section: 'Част. II, розд. 4, Додаток Б «Сіндари-правителі лісових ельфів»',
      },
    ],
  },
  {
    slug: 'ost-in-edhil',
    name: NAMES['ost-in-edhil'],
    kind: 'city',
    coords: [844, 596],
    labelSide: 'end',
    showOnMap: true,
    exists: span(at('SA', 750), at('SA', 1697)),
    summary: 'Місто ельфів-ковалів в Ереґіоні, на захід від воріт Морії.',
    retelling:
      'Від Ост-ін-Еділа до західних дверей [[moria|Морії]] вела дорога, якою ходили ельфи й гноми. Тут [[celebrimbor]] та його майстри вчилися в Аннатара, не знаючи, що під цим іменем криється [[sauron]]. Коли Володар Мордору прийшов по Персні Влади, його військо [[sack-of-eregion|здобуло місто]].',
    note: '«Літопис літ» датує заснування Ереґіону 750 роком Другої епохи. В «Історії Ґаладріель і Келеборна» названо місто Ост-ін-Еділ і подано приблизну дату заснування краю — близько 750 року.',
    sources: [
      { book: 'lotr-appendices', section: 'Додаток Б «Літопис літ (Друга епоха)»' },
      { book: 'unfinished-tales', section: 'Част. II, розд. 4 «Історія Ґаладріель і Келеборна»' },
      { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' },
    ],
  },
  {
    slug: 'armenelos',
    name: NAMES['armenelos'],
    kind: 'city',
    coords: [-430, 795],
    labelSide: 'start',
    showOnMap: 'local',
    exists: span(at('SA', 32), at('SA', 3319)),
    summary: 'Столиця Нуменору на схід від священної гори Менельтарми.',
    retelling:
      'В Арменелосі [[elros|Елрос]] звів вежу й королівську оселю. На подвір’ї королів ріс Німлот, Біле Дерево. Поки [[ar-pharazon|Ар-Фаразон]] ще вагався, чи послухати [[sauron|Саурона]], [[isildur]] потай зірвав плід Німлота. Вартові помітили його, і він із боєм пробився назовні, тяжко поранений. Лише згодом король поступився й наказав зрубати дерево.',
    note: 'Рік заснування Арменелоса невідомий. За початок історії міста взято рік заселення Нуменору.',
    sources: [
      { book: 'unfinished-tales', section: 'Част. II, розд. 1 «Опис острова Нуменор»' },
      { book: 'silmarillion', section: 'Акаллабет' },
    ],
  },
  {
    slug: 'romenna',
    name: NAMES['romenna'],
    kind: 'city',
    coords: [-412, 773],
    labelSide: 'start',
    showOnMap: 'local',
    exists: span(at('SA', 32), at('SA', 3319)),
    summary: 'Гавань на східному узбережжі Нуменору, звідки кораблі вирушали до Середзем’я.',
    retelling:
      'У затоці Роменни [[tar-aldarion]] поставив на якір корабель Еамбар, де збиралися мореплавці його братства. Ар-Ґімілзор змусив Вірних переселитися на схід, до Роменни. За правління [[ar-pharazon|Ар-Фаразона]] сюди відійшов і [[amandil]]. Саме на сході острова [[elendil]] та його сини спорядили дев’ять кораблів, що вціліли під час [[event-downfall|загибелі Нуменору]].',
    sources: [
      { book: 'unfinished-tales', section: 'Част. II, розд. 1 «Опис острова Нуменор»' },
      { book: 'unfinished-tales', section: 'Част. II, розд. 2 «Алдаріон та Ерендіс»' },
      { book: 'unfinished-tales', section: 'Част. II, розд. 3 «Лінія Елроса»' },
      { book: 'silmarillion', section: 'Акаллабет' },
    ],
  },
  {
    slug: 'andunie',
    name: NAMES['andunie'],
    kind: 'city',
    coords: [-628, 716],
    labelSide: 'end',
    showOnMap: 'local',
    exists: span(at('SA', 32), at('SA', 3319)),
    summary: 'Гавань на західному березі Нуменору й осередок роду володарів Андуніє.',
    retelling:
      'Назву міста пов’язували із заходом сонця, бо з гавані відкривався краєвид на захід. Сюди колись припливали ельфи з Тол Ерессеа. Від Сільмарієн, старшої доньки четвертого короля Нуменору, походили володарі Андуніє. Останнім із них був [[amandil]], батько [[elendil|Еленділа]].',
    sources: [
      { book: 'unfinished-tales', section: 'Част. II, розд. 1 «Опис острова Нуменор»' },
      { book: 'unfinished-tales', section: 'Част. II, розд. 3 «Лінія Елроса»' },
      { book: 'silmarillion', section: 'Акаллабет' },
    ],
  },
  {
    slug: 'meneltarma',
    name: NAMES['meneltarma'],
    kind: 'mountain',
    coords: [-474, 765],
    labelSide: 'end',
    showOnMap: 'local',
    exists: span(at('SA', 1), at('SA', 3319)),
    summary: 'Священна гора посеред Нуменору, з якої в різні боки тяглися п’ять відрогів.',
    retelling:
      'На широкій вершині Менельтарми не було ані храму, ані вівтаря. Тричі на рік правитель Нуменору сходив туди з народом і єдиний міг промовляти вголос, звертаючись до Еру. Коли море залило острів, [[tar-miriel]] спробувала піднятися на гору, але хвиля наздогнала її на схилі.',
    note: 'Серед уцілілих нуменорців побутувало повір’я, що вершина Менельтарми знову піднялася над хвилями.',
    sources: [
      { book: 'unfinished-tales', section: 'Част. II, розд. 1 «Опис острова Нуменор»' },
      { book: 'silmarillion', section: 'Акаллабет' },
    ],
  },
  {
    slug: 'pelargir',
    name: NAMES['pelargir'],
    kind: 'city',
    coords: [1226, 1163],
    labelSide: 'start',
    showOnMap: 'near',
    exists: span(at('SA', 2350)),
    summary: 'Головна гавань Вірних, при впаданні Сіріту в Андуїн нижче від Осґіліата.',
    retelling:
      'У 2350 році Другої епохи нуменорці збудували Пеларґір, куди могли приставати кораблі Вірних. Згодом місто стало портом Ґондору. Під час Війни Персня [[aragorn|Араґорн]] привів сюди військо мертвих із [[erech|Ереху]] через [[linhir|Лінгір]] і захопив флот корсарів з [[umbar|Умбара]], на якому рушив угору Андуїном на допомогу [[minas-tirith|Мінас-Тіріту]].',
    sources: [
      { book: 'lotr-appendices', section: 'Додаток Б «Літопис літ (Друга епоха)»' },
      { book: 'lotr-rotk', section: 'кн. V, розд. 9 «Остання нарада»' },
    ],
  },
  {
    slug: 'umbar',
    name: NAMES['umbar'],
    kind: 'fortress',
    coords: [1356, 1548],
    labelSide: 'end',
    showOnMap: 'near',
    exists: span(at('SA', 2280)),
    summary: 'Укріплена гавань нуменорців далеко на південь від затоки Белфалас.',
    retelling:
      'У 2280 році Другої епохи нуменорці перетворили Умбар на морську твердиню. Тут у 3261 році висадився з великим військом [[ar-pharazon]]. Побачивши силу короля, слуги [[sauron|Саурона]] покинули його, а сам він здався й наступного року [[event-sauron-captive|відплив бранцем до Нуменору]].',
    sources: [
      { book: 'lotr-appendices', section: 'Додаток Б «Літопис літ (Друга епоха)»' },
      { book: 'silmarillion', section: 'Акаллабет' },
    ],
  },
  {
    slug: 'dagorlad',
    name: NAMES['dagorlad'],
    kind: 'region',
    coords: [1456, 704],
    labelSide: 'start',
    showOnMap: false,
    summary: 'Рівнина перед Чорною Брамою Мордору.',
    retelling:
      'На Даґорладі військо [[gil-galad|Ґіл-ґалада]] й [[elendil|Еленділа]] [[battle-of-dagorlad|розбило сили Саурона]] й рушило крізь [[black-gate|Чорну Браму]] до [[barad-dur|Барад-дура]]. Полеглих поховали на полі битви. За довгі роки Мертві болота розрослися із заходу й поглинули частину могил.',
    sources: [
      { book: 'lotr-appendices', section: 'Додаток Б «Літопис літ (Друга епоха)»' },
      { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' },
      { book: 'lotr-tt', section: 'кн. IV, розд. 2 «Перехід через болота»' },
    ],
  },
  {
    slug: 'tharbad',
    name: NAMES.tharbad,
    kind: 'ruin',
    coords: [712, 693],
    labelSide: 'start',
    showOnMap: true,
    exists: span(at('SA', 1)),
    summary: 'Місто на Ґватло, де давня дорога з півночі на південь перетинала річку.',
    retelling:
      'Нуменорці збудували на берегах Ґватло місто й перекинули через річку міст. Поблизу Тарбада їхнє військо разом з ельфами Ліндону [[battle-of-the-gwathlo|розгромило сили Саурона]]. У 2912 році Третьої епохи повені зруйнували Тарбад, і останні мешканці покинули місто.',
    note: 'Точний рік заснування Тарбада невідомий. Початок Другої епохи взято умовно.',
    sources: [
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (iii) «Еріадор, Арнор і спадкоємці Ісілдура»',
      },
      { book: 'unfinished-tales', section: 'Част. II, розд. 4 «Історія Ґаладріель і Келеборна»' },
      { book: 'lotr-fotr', section: 'кн. II, розд. 3 «Перстень рушає на південь»' },
    ],
  },
  {
    slug: 'annuminas',
    name: NAMES['annuminas'],
    kind: 'city',
    coords: [590, 362],
    labelSide: 'start',
    showOnMap: 'local',
    exists: span(at('SA', 3320)),
    summary: 'Перша столиця Арнору на березі озера Евендім, біля витоку Барандуїну.',
    retelling:
      'Після [[event-downfall|загибелі Нуменору]] [[elendil]] оселився на півночі [[arnor|Арнору]] й заснував Аннумінас. Тут зберігали один із семи палантірів, привезених з острова. З часом королі перебралися до [[fornost|Форноста]], а давнє місто спорожніло. У Четверту епоху король [[aragorn|Елессар]] відбудував його й жив тут, коли приїздив на північ.',
    note: 'За початок історії міста взято рік заснування Арнору. Точний рік побудови Аннумінаса невідомий.',
    sources: [
      { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' },
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (iii) «Еріадор, Арнор і спадкоємці Ісілдура»',
      },
      { book: 'lotr-appendices', section: 'Додаток Б «Події пізніших років»' },
    ],
  },
  ...NORTHERN_REALM_PLACES,
  ...SOUTHERN_GONDOR_PLACES,
  ...BELERIAND_PLACES,
  ...FAR_PLACES,
  ...ELDER_AND_LATER_PLACES,
];

const bySlug = new Map(PLACES.map((p) => [p.slug, p]));

export function placeBySlug(slug: string): PlaceEntry | undefined {
  return bySlug.get(slug);
}
