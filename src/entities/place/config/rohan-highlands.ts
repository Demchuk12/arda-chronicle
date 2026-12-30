import { NAMES } from '@shared/config';
import type { PlaceEntry } from '../model/place.types';

const rohan = [{ from: { era: 'TA' as const, year: 2510 } }];
const late = [{ from: { era: 'TA' as const, year: 3019 } }];
const muster = { book: 'lotr-rotk', section: 'кн. V, розд. 3 «The Muster of Rohan»' } as const;
const greyCompany = {
  book: 'lotr-rotk',
  section: 'кн. V, розд. 2 «The Passing of the Grey Company»',
} as const;
const map = { book: 'lotr-rotk', section: 'Мапа Рогану, Ґондору й Мордору' } as const;
const naturalNote =
  'На атласі відображено географію Рогану з 2510 року Третьої епохи. Розташування й розміри умовні, а не дата появи природного об’єкта.';
const hamletNote =
  'Назва засвідчена під час подій 3019 року; час заснування невідомий. Координати є реконструкцією відносного положення на шляху.';

/** The Snowbourn valley and the refuge above its eastern cliff. Coordinates are
 * deliberately approximate: the published map cannot fix the scale of each
 * turn of the mountain road or the footprint of the ancient refuge. */
export const ROHAN_HIGHLAND_PLACES: readonly PlaceEntry[] = [
  {
    slug: 'dunharrow',
    name: NAMES.dunharrow,
    kind: 'fortress',
    coords: [982, 905],
    labelSide: 'start',
    showOnMap: 'local',
    exists: rohan,
    summary: 'Високогірний притулок Рогану на східній стіні долини Сноуборну.',
    retelling:
      'Дунгарроу створили давні мешканці Білих гір, ще до заснування Ґондору. До нього веде крутий серпантин із кам’яними фігурами на поворотах. На вершині відкривається трав’янисте плато [[firienfeld|Фірієнфельд]], оточене [[irensaga|Іренсаґою]], [[starkhorn|Старкгорном]] і [[dwimorberg|Двіморберґом]]. Під час Війни Персня тут переховувалися мешканці Рогану й зібралися вершники [[theoden|Теодена]].',
    note: 'Притулок старший за Роган; 2510 рік визначає початок його відображення в історії Рогану, а не дату спорудження. Точні обриси плато реконструйовано.',
    sources: [muster, greyCompany, map],
  },
  {
    slug: 'harrowdale',
    name: NAMES.harrowdale,
    kind: 'region',
    coords: [967, 899],
    labelSide: 'end',
    showOnMap: 'local',
    exists: rohan,
    summary: 'Долина Сноуборну, яка розкривається на північ до рівнини біля Едораса.',
    retelling:
      'Вузька долина врізається у Білі гори й відкривається біля [[edoras|Едораса]]. Вода спускається від підніжжя [[starkhorn|Старкгорну]] до рівнин Рогану. На східній скелі над долиною лежить давній притулок [[dunharrow|Дунгарроу]]; шлях до нього пролягає повз [[upbourn|Апборн]] та [[underharrow|Андергарроу]].',
    note: naturalNote,
    sources: [muster, map],
  },
  {
    slug: 'upbourn',
    name: NAMES.upbourn,
    kind: 'settlement',
    coords: [970, 894],
    labelSide: 'end',
    showOnMap: 'local',
    exists: late,
    summary: 'Селище на дорозі від Едораса вверх долиною Сноуборну.',
    retelling:
      'Апборн лежав між [[edoras|Едорасом]] і [[underharrow|Андергарроу]]. 10 березня 3019 року вершники [[theoden|Теодена]] проминули його, спускаючись із [[dunharrow|Дунгарроу]] на рівнину перед походом до Ґондору.',
    note: hamletNote,
    sources: [muster],
  },
  {
    slug: 'underharrow',
    name: NAMES.underharrow,
    kind: 'settlement',
    coords: [968, 903],
    labelSide: 'end',
    showOnMap: 'local',
    exists: late,
    summary: 'Селище в Гарроудейлі під підйомом до гірського притулку.',
    retelling:
      'Андергарроу стояв у долині [[harrowdale|Гарроудейлу]], вище [[upbourn|Апборна]] за течією. Через обидва селища пройшло військо короля Теодена після збору вершників біля [[dunharrow|Дунгарроу]].',
    note: hamletNote,
    sources: [muster],
  },
  {
    slug: 'firienfeld',
    name: NAMES.firienfeld,
    kind: 'region',
    coords: [986, 905],
    labelSide: 'start',
    showOnMap: false,
    exists: rohan,
    summary: 'Трав’янисте плато над Гарроудейлом, місце табору й збору вершників.',
    retelling:
      'На відкритому високому полі [[dunharrow|Дунгарроу]] розміщувалися люди, що шукали притулку, та військо Рогану. Від поля кілька каменів позначали шлях до темної діброви [[dimholt|Дімголту]] біля підніжжя Двіморберґу.',
    note: naturalNote,
    sources: [muster, greyCompany],
  },
  {
    slug: 'irensaga',
    name: NAMES.irensaga,
    kind: 'mountain',
    coords: [984, 898],
    labelSide: 'start',
    showOnMap: 'local',
    exists: rohan,
    summary: 'Зубчаста гора на північ від плато Фірієнфельд.',
    retelling:
      'Гострий масив Іренсаґи обмежує [[firienfeld|Фірієнфельд]] із півночі. На протилежному боці плато височить [[starkhorn|Старкгорн]], а на сході — [[dwimorberg|Двіморберґ]].',
    note: naturalNote,
    sources: [muster, map],
  },
  {
    slug: 'starkhorn',
    name: NAMES.starkhorn,
    kind: 'mountain',
    coords: [978, 917],
    labelSide: 'end',
    showOnMap: 'local',
    exists: rohan,
    summary: 'Засніжена вершина південніше Дунгарроу, біля витоків Сноуборну.',
    retelling:
      'Білу вершину Старкгорну можна було бачити з [[edoras|Едораса]] вздовж [[harrowdale|Гарроудейлу]]. Біля її підніжжя починається Сноуборн, що прорізає долину й виходить на рівнину.',
    note: naturalNote,
    sources: [muster, map],
  },
  {
    slug: 'dwimorberg',
    name: NAMES.dwimorberg,
    kind: 'mountain',
    coords: [996, 907],
    labelSide: 'start',
    showOnMap: 'local',
    exists: rohan,
    summary: 'Гора Привидів, яка обмежує Фірієнфельд зі сходу.',
    retelling:
      'Біля підніжжя темного масиву Двіморберґу росла діброва [[dimholt|Дімголт]]. За нею було видно [[dark-door|Темні Ворота]] — початок підземного проходу через Білі гори, пов’язаного з давньою клятвою Мертвих.',
    note: naturalNote,
    sources: [muster, greyCompany, map],
  },
  {
    slug: 'dimholt',
    name: NAMES.dimholt,
    kind: 'forest',
    coords: [990, 906],
    labelSide: 'start',
    showOnMap: false,
    exists: rohan,
    summary: 'Темна діброва біля підніжжя Двіморберґу, дорогою до Темних Воріт.',
    retelling:
      'Доріжка зі стародавніми каменями вела від [[firienfeld|Фірієнфельду]] до Дімголту. За темними деревами лежав вхід до [[paths-of-the-dead|Шляхів Мертвих]], якими [[aragorn|Араґорн]] повів Сіру дружину до Ґондору.',
    note: naturalNote,
    sources: [greyCompany, muster],
  },
  {
    slug: 'dark-door',
    name: NAMES['dark-door'],
    kind: 'region',
    coords: [993, 907],
    labelSide: 'start',
    showOnMap: false,
    exists: rohan,
    summary: 'Північний вхід до підземних Шляхів Мертвих під Двіморберґом.',
    retelling:
      'Вхід у скелі за [[dimholt|Дімголтом]] веде до [[paths-of-the-dead|Шляхів Мертвих]] під Білими горами. 8 березня 3019 року [[aragorn|Араґорн]] із Сірою дружиною перейшов цими ходами в долину Мортонду й дістався [[erech|Ереху]], де зажадав виконання стародавньої клятви.',
    note: 'Положення входу на атласі умовне. Відомий напрямок проходу під горами, але не його точна траса; тому він не зображений як звичайна відкрита дорога.',
    sources: [
      greyCompany,
      muster,
      { book: 'lotr-appendices', section: 'Додаток Б: 8 березня 3019 року' },
    ],
  },
  {
    slug: 'paths-of-the-dead',
    name: NAMES['paths-of-the-dead'],
    kind: 'region',
    coords: [993, 907],
    labelSide: 'start',
    showOnMap: false,
    exists: rohan,
    summary: 'Підземний шлях із Гарроудейлу до долини Мортонду в Ґондорі.',
    retelling:
      'Від [[dark-door|Темних Воріт]] під [[dwimorberg|Двіморберґом]] ішли підземні ходи крізь Білі гори. 8 березня 3019 року [[aragorn|Араґорн]] та Сіра дружина пройшли ними з Рогану до [[blackroot-vale|долини Мортонду]], а потім до [[erech|Ереху]].',
    note: 'Маркер веде до приблизного північного входу. Точна підземна траса не нанесена на поверхневу карту.',
    sources: [
      greyCompany,
      muster,
      { book: 'lotr-appendices', section: 'Додаток Б: 8 березня 3019 року' },
    ],
  },
];
