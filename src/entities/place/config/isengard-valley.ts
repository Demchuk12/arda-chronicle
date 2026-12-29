import { NAMES } from '@shared/config';
import type { PlaceEntry } from '../model/place.types';

const natural = [{ from: { era: 'SA' as const, year: 1 } }];
const fortress = [{ from: { era: 'SA' as const, year: 3320 } }];
const ring = [{ from: { era: 'SA' as const, year: 3320 }, to: { era: 'TA' as const, year: 3019 } }];
const rohan = [{ from: { era: 'TA' as const, year: 2510 } }];
const wizard = [{ from: { era: 'TA' as const, year: 2759 } }];
const late = [{ from: { era: 'TA' as const, year: 3019 } }];
const road = { book: 'lotr-tt', section: 'кн. III, розд. 8 «The Road to Isengard»' } as const;
const flotsam = { book: 'lotr-tt', section: 'кн. III, розд. 9 «Flotsam and Jetsam»' } as const;
const palantir = { book: 'lotr-tt', section: 'кн. III, розд. 11 «The Palantír»' } as const;
const ford = {
  book: 'unfinished-tales',
  section: 'Част. III, розд. 5 «The Battles of the Fords of Isen»',
} as const;
const oath = { book: 'unfinished-tales', section: 'Част. III, розд. 3 «Cirion and Eorl»' } as const;
const map = {
  book: 'unfinished-tales',
  section: 'Мапа «The West of Middle-earth at the End of the Third Age»',
} as const;
const partings = { book: 'lotr-rotk', section: 'кн. VI, розд. 6 «Many Partings»' } as const;
const annals = { book: 'lotr-appendices', section: 'Додаток Б: 3019 рік Третьої епохи' } as const;
const approximation =
  'Відносне положення взято з джерел; координати, розміри й вигини на атласі є реконструкцією. Початок показу не означає дату виникнення природного об’єкта.';

/** The named valley opens south. Separate persistent features (Orthanc, hill,
 * river) from historical names/structures (Ring, Watchwood, Rohirric border). */
export const ISENGARD_VALLEY_PLACES: readonly PlaceEntry[] = [
  {
    slug: 'methedras',
    name: NAMES.methedras,
    kind: 'mountain',
    coords: [925, 755],
    labelSide: 'end',
    showOnMap: 'local',
    exists: natural,
    summary: 'Остання велика вершина Мглистих гір над Фанґорном і долиною Ізенґарда.',
    retelling:
      'Метедрас здіймається над південними відрогами Мглистих гір. Східні схили звернені до [[fangorn|Фанґорну]], звідки витікає Ентава. З південного боку лежить [[nan-curunir|Нан-Курунір]]; у горах біля цієї долини починається [[isen|Ізен]].',
    note: 'Витоки Ізену в південній частині гір засвідчені, але їхнє точне положення на схилах Метедрасу не встановлено.',
    sources: [road, { book: 'lotr-tt', section: 'кн. III, розд. 4 «Treebeard»' }, map],
  },
  {
    slug: 'nan-curunir',
    name: NAMES['nan-curunir'],
    kind: 'region',
    coords: [916, 801],
    labelSide: 'start',
    showOnMap: 'local',
    exists: wizard,
    summary: 'Долина Сарумана між південними відрогами Мглистих гір, відкрита до проходу Рогану.',
    retelling:
      'Затишна долина лежала під [[methedras|Метедрасом]]. Річка [[isen|Ізен]] тече до півдня, а [[isengard|Ізенґард]] займає західний бік долини. Давній шлях веде до [[fords-of-isen|Бродів Ізену]]; біля південно-західного виходу лежить [[dol-baran|Дол-Баран]]. За Сарумана долина була спустошена, а енти згодом відновили її зелені насадження.',
    note: 'Назва долини пов’язана з Саруманом. Показ із 2759 року, коли він оселився в Ізенґарді, умовний: точна дата виникнення назви невідома.',
    sources: [road, flotsam, partings, { book: 'lotr-appendices', section: 'Додаток Б: ТЕ 2759' }],
  },
  {
    slug: 'dol-baran',
    name: NAMES['dol-baran'],
    kind: 'mountain',
    coords: [866, 821],
    labelSide: 'end',
    showOnMap: 'local',
    exists: natural,
    summary: 'Округлий пагорб на південному заході від виходу з Нан-Куруніру.',
    retelling:
      'Дол-Баран лежить на захід від шляху між [[isengard|Ізенґардом]] і [[fords-of-isen|Бродами Ізену]]. Його верхівку вкривав верес, а нижчі схили були зелені. 5 березня 3019 року загін Теодена зупинився в улоговині з південного боку; там [[pippin|Піпін]] зазирнув у [[orthanc-palantir|палантір Ортанка]].',
    note: approximation,
    sources: [palantir, annals],
  },
  {
    slug: 'isen-source',
    name: NAMES['isen-source'],
    kind: 'region',
    coords: [905, 766],
    labelSide: 'end',
    showOnMap: 'local',
    exists: natural,
    summary: 'Гірські витоки Ізену на південному кінці Мглистих гір.',
    retelling:
      'Води з південних схилів гір збираються у [[isen|Ізен]], що спускається через долину [[nan-curunir|Нан-Курунір]] до рівнин. Енти перегородили течію та інші потоки долини, щоб у 3019 році спрямувати воду в [[isengard|Ізенґард]].',
    note: 'Показаний один умовний початок річки; джерела не визначають окремий названий витік чи точне місце кожного потоку.',
    sources: [road, flotsam, map],
  },
  {
    slug: 'isen',
    name: NAMES.isen,
    kind: 'region',
    coords: [806, 926],
    labelSide: 'end',
    showOnMap: false,
    exists: natural,
    summary: 'Річка з Мглистих гір, що перетинає західний край Рогану й тече до Великого моря.',
    retelling:
      'Від [[isen-source|гірських витоків]] Ізен спускається на південь повз західнобережний [[isengard|Ізенґард]]. Біля [[bridge-of-isen|мосту]] русло глибоке, а нижче у проході лежать [[fords-of-isen|подвійні броди]]. Перед Білими горами течія повертає на захід, приймає [[adorn|Адорн]] і зрештою досягає Белеґаеру.',
    note: 'Під час затоплення Ізенґарда русло тимчасово відводили. Річний масштаб атласу показує звичайну течію, не точну картину окремого дня 3019 року.',
    sources: [road, flotsam, ford, oath, map],
  },
  {
    slug: 'bridge-of-isen',
    name: NAMES['bridge-of-isen'],
    kind: 'river-crossing',
    coords: [901, 803],
    labelSide: 'start',
    showOnMap: 'local',
    exists: late,
    summary: 'Міст над глибоким руслом Ізену на схід від брами фортеці.',
    retelling:
      'Біля [[isengard|Ізенґарда]] через [[isen|Ізен]] існував міст, розташований східніше [[gate-of-isengard|брами]]. Це окрема переправа, не [[fords-of-isen|Броди Ізену]] далі на півдні.',
    note: 'Міст засвідчений у розповіді про події 3019 року; дата спорудження й точні підступи невідомі. На атласі показано лише коротке перетинання річки.',
    sources: [road, flotsam, ford],
  },
  {
    slug: 'ring-of-isengard',
    name: NAMES['ring-of-isengard'],
    kind: 'fortress',
    coords: [892, 796],
    labelSide: 'end',
    showOnMap: false,
    exists: ring,
    summary: 'Кільцевий кам’яний мур Ізенґарда, поєднаний із західним гірським схилом.',
    retelling:
      'Давні будівничі Ґондору сформували кільце навколо [[orthanc|Ортанка]]. У південній частині лишили єдиний довгий прохід через [[gate-of-isengard|браму]]. За Сарумана всередині з’явилися шахти й кузні, а енти зруйнували мури під час Війни Персня.',
    note: 'Точний рік спорудження невідомий; 3320 рік Другої епохи є умовною початковою межею. 3019 рік містить і час до руйнування, і після нього.',
    sources: [road, flotsam, annals],
  },
  {
    slug: 'gate-of-isengard',
    name: NAMES['gate-of-isengard'],
    kind: 'fortress',
    coords: [892, 802],
    labelSide: 'end',
    showOnMap: false,
    exists: ring,
    summary: 'Єдина південна брама крізь товстий кам’яний мур Ізенґарда.',
    retelling:
      'Давня дорога на північ від [[fords-of-isen|Бродів]] відхилялася від Ізену в напрямку брами. Між залізними дверима пролягав довгий склепінчастий тунель, що відкривався в [[ring-of-isengard|кільце]] із вежею [[orthanc|Ортанка]] у центрі. Після нападу ентів [[merry|Мері]] та [[pippin|Піпін]] зустріли подорожніх біля зруйнованого входу.',
    note: 'Південний вхід засвідчений, але координати збільшено для читабельності. Рік спорудження умовний; 3019 рік включає руйнування.',
    sources: [road, flotsam, annals],
  },
  {
    slug: 'orthanc',
    name: NAMES.orthanc,
    kind: 'fortress',
    coords: [892, 796],
    labelSide: 'end',
    showOnMap: false,
    exists: fortress,
    summary: 'Чорна вежа давніх дунедайнів у центрі Ізенґарда, яку енти не змогли зруйнувати.',
    retelling:
      'Ортанк утворювали чотири зрощені кам’яні стовпи з чотирма загостреними вершинами. Вежа берегла [[orthanc-palantir|палантір]] і пережила руйнування [[ring-of-isengard|кільцевого муру]]. Коли Саруман залишив її, вона повернулася під владу короля Елессара; навколо виріс [[treegarth-of-orthanc|Деревний сад Ортанка]]. Оглянути реконструкцію можна на сторінці [[isengard|Ізенґарда]].',
    note: 'Початковий рік показу прив’язаний до заснування Ґондору; точний рік спорудження вежі невідомий.',
    sources: [road, flotsam, partings],
  },
  {
    slug: 'treegarth-of-orthanc',
    name: NAMES['treegarth-of-orthanc'],
    kind: 'forest',
    coords: [892, 796],
    labelSide: 'end',
    showOnMap: false,
    exists: late,
    summary: 'Сад і гай, створений ентами замість руїн Ізенґарда після Війни Персня.',
    retelling:
      'Після падіння Сарумана енти розібрали [[ring-of-isengard|кільцевий мур]] і засадили місцевість деревами й садами. Прозоре озеро зі струмком оточувало непошкоджений [[orthanc|Ортанк]]. У серпні 3019 року подорожні побачили перетворення [[isengard|Ізенґарда]]; король Елессар залишив ентам опіку над долиною.',
    note: 'Цей стан засвідчений у серпні 3019 року, а не на початку того року. Річна шкала атласу не розділяє березневу повінь і пізніше відновлення.',
    sources: [flotsam, partings, annals],
  },
  {
    slug: 'isen-fords-eyot',
    name: NAMES['isen-fords-eyot'],
    kind: 'region',
    coords: [876, 840],
    labelSide: 'end',
    showOnMap: false,
    exists: natural,
    summary: 'Низький острівець, який розділяє два рукави річки біля Бродів Ізену.',
    retelling:
      'Головна дорога перетинала два мілкі рукави [[isen|Ізену]], між якими лежав острівець. Ступені з пласких каменів полегшували перехід пішим, а коні могли пройти по мілководдю. Після першої [[fords-of-isen-battle|битви при Бродах]] тут поховали Теодреда.',
    note: 'У джерелах острівець не має окремої власної назви. Його контури й ширина рукавів перебільшені для читабельності атласу.',
    sources: [road, ford],
  },
  {
    slug: 'adorn',
    name: NAMES.adorn,
    kind: 'region',
    coords: [803, 962],
    labelSide: 'start',
    showOnMap: false,
    exists: natural,
    summary: 'Притока Ізену, що стікає з Білих гір на північний захід.',
    retelling:
      'Адорн бере початок у Білих горах і впадає в [[isen|Ізен]] західніше [[gap-of-rohan|Проходу Рогану]]. Між двома річками й гірськими схилами лежав [[west-march|Західний край]] — територія, на яку претендували й рогірими, й дунландці.',
    note: approximation,
    sources: [oath, ford, map],
  },
  {
    slug: 'west-march',
    name: NAMES['west-march'],
    kind: 'region',
    coords: [800, 949],
    labelSide: 'end',
    showOnMap: 'local',
    exists: rohan,
    summary: 'Західне прикордоння Рогану між Ізеном, Адорном і Білими горами.',
    retelling:
      'Після дарування Каленардону Еорлові землі між [[isen|Ізеном]], [[adorn|Адорном]] та гірським підніжжям номінально належали Рогану. Тут мешкало населення змішаного походження; володіння залишалися предметом суперечки з дунландцями, особливо за часів Фреки та його сина Вульфа.',
    note: 'На атласі межі умовні. Належність до Рогану не означає безперервного фактичного контролю над прикордонням.',
    sources: [
      oath,
      ford,
      { book: 'lotr-appendices', section: 'Додаток А, част. II «The House of Eorl»' },
    ],
  },
  {
    slug: 'gap-of-rohan',
    name: NAMES['gap-of-rohan'],
    kind: 'region',
    coords: [900, 850],
    labelSide: 'start',
    showOnMap: 'local',
    exists: rohan,
    summary: 'Прохід між південним кінцем Мглистих гір і північно-західним відрогом Білих гір.',
    retelling:
      'Прохід, раніше званий проходом Каленардону, з’єднує дороги Еріадору й Ґондору через [[fords-of-isen|Броди Ізену]]. На півночі доступ контролював [[isengard|Ізенґард]], а на південному боці лежить укріплений [[helms-deep|Гельмів Яр]]. Братство Персня обрало [[moria|Морію]] замість дороги повз володіння Сарумана.',
    note: 'Назва Рогану використовується з 2510 року; сам географічний прохід значно давніший.',
    sources: [road, ford, map, { book: 'lotr-fotr', section: 'кн. II, розд. 3–4' }],
  },
];
