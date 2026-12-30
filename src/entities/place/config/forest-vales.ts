import { NAMES } from '@shared/config';
import type { PlaceEntry } from '../model/place.types';
import type { ArdaDate, EraId, Interval } from '@shared/lib';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });
const span = (from: ArdaDate, to?: ArdaDate): readonly Interval[] => [{ from, to }];
const witnessed = span(at('TA', 3019));
const natural = span(at('FA', 1));
const fotr6 = { book: 'lotr-fotr', section: 'Кн. II, розд. 6 «Лотлорієн»' } as const;
const fotr7 = { book: 'lotr-fotr', section: 'Кн. II, розд. 7 «Дзеркало Ґаладріель»' } as const;
const fotr8 = { book: 'lotr-fotr', section: 'Кн. II, розд. 8 «Прощання з Лорієном»' } as const;
const pursuit = { book: 'lotr-tt', section: 'Кн. III, розд. 2 «Вершники Рогану»' } as const;
const eorl = { book: 'unfinished-tales', section: 'Част. III, розд. 2 «Кіріон і Еорл»' } as const;
const trees = { book: 'lotr-tt', section: 'Кн. III, розд. 4 «Деревобород»' } as const;
const tales = {
  book: 'unfinished-tales',
  section: 'Част. II, розд. 4 «Історія Ґаладріель і Келеборна»',
} as const;
const wars = { book: 'lotr-appendices', section: 'Додаток Б, ТЕ 3019' } as const;
const map = {
  book: 'lotr-fotr',
  section: 'Мапа «The West of Middle-earth at the End of the Third Age»',
} as const;
const reconstruction =
  'Відносне положення засвідчене у джерелі, а точна точка, обриси й масштаби на атласі — схематична авторська реконструкція.';
const lateWitness =
  'Показ від 3019 року означає найпевніший датований опис, а не дату заснування або завершення існування місця. ' +
  reconstruction;

export const FOREST_VALE_PLACES: readonly PlaceEntry[] = [
  {
    slug: 'caras-galadhon',
    name: NAMES['caras-galadhon'],
    kind: 'city',
    coords: [1156, 598],
    labelSide: 'end',
    showOnMap: false,
    exists: span(at('TA', 1981)),
    summary: 'Місто малорнів у куті між Срібложилкою та Андуїном.',
    retelling:
      'Місто Галадрім здіймалося на зеленому пагорбі за ровом і кільцем укріплень. Оселі й зали стояли в кронах малорнів. На найвищому дереві була оселя Ґаладріель і Келеборна. У січні 3019 року сюди прийшло Братство Персня. Пізніше, у Четверту епоху, ельфи покинули місто.',
    note:
      'Переглянути місто у 3D можна на сторінці [[lorien|Лотлорієну]]. 1981 — рік переходу влади до Ґаладріель і Келеборна, не точна дата заснування міста. ' +
      reconstruction,
    sources: [fotr7, tales],
  },
  {
    slug: 'cerin-amroth',
    name: NAMES['cerin-amroth'],
    kind: 'region',
    coords: [1121, 585],
    labelSide: 'end',
    showOnMap: 'near',
    exists: witnessed,
    summary: 'Зелений пагорб із двома кільцями дерев, де колись мешкав Амрот.',
    retelling:
      'На пагорбі лежали квіти, а два кільця дерев оточували високий малорн із білим флетом. 17 січня 3019 року Фродо й Сем з Галдіром піднялися на нього й побачили краї Лорієну та Дол Ґулдур за Андуїном. У Четверту епоху після смерті Араґорна тут провела останні дні Арвен.',
    note: lateWitness,
    sources: [
      fotr6,
      {
        book: 'lotr-appendices',
        section: 'Додаток А, I (v) «Уривок з оповіді про Араґорна й Арвен»',
      },
      wars,
    ],
  },
  {
    slug: 'lorien-naith',
    name: NAMES['lorien-naith'],
    kind: 'region',
    coords: [1128, 596],
    labelSide: 'end',
    showOnMap: false,
    exists: natural,
    summary: 'Клин лісової землі на північ від Срібложилки й захід від Андуїну.',
    retelling:
      'Братство перейшло [[silverlode|Срібложилку]] й увійшло в Найт, землі в куті двох річок. На цій території знаходяться [[cerin-amroth|Керін-Амрот]] та [[caras-galadhon|Карас-Ґаладон]]. Найдальший кінчик клину має назву Еґладіл.',
    note: reconstruction,
    sources: [fotr6, fotr7],
  },
  {
    slug: 'lorien-egladil',
    name: NAMES['lorien-egladil'],
    kind: 'region',
    coords: [1167, 604],
    labelSide: 'start',
    showOnMap: false,
    exists: natural,
    summary: 'Кінець клину Найту біля злиття Срібложилки й Андуїну.',
    retelling:
      'У цьому куті лежить осердя лісового королівства; поблизу — його столиця Карас-Ґаладон і місце відплиття Братства на Великий Річковий шлях.',
    note: reconstruction,
    sources: [fotr6, fotr7, fotr8],
  },
  {
    slug: 'silverlode',
    name: NAMES.silverlode,
    kind: 'region',
    coords: [1085, 626],
    labelSide: 'start',
    showOnMap: false,
    exists: natural,
    summary: 'Гірська річка Келебрант від окремого джерела нижче Келед-зараму до Андуїну.',
    retelling:
      'Ельфи називали її Келебрант, а ґноми — Кібіл-Нала. Витікає з [[silverlode-springs|джерела]] нижче Дзеркального озера; приймає [[nimrodel-falls|Німродель]], проходить між частинами Лотлорієну й вливається в Андуїн.',
    note: reconstruction,
    sources: [fotr6, map],
  },
  {
    slug: 'nimrodel-falls',
    name: NAMES['nimrodel-falls'],
    kind: 'region',
    coords: [1014, 613],
    labelSide: 'end',
    showOnMap: 'near',
    exists: natural,
    summary: 'Спадистий водоспад річки Німродель біля західної межі Лорієну.',
    retelling:
      'Невелика річка тече із західних передгір’їв до Срібложилки. Біля водоспаду колись мешкала ельфійка Німродель; 15 січня 3019 року після виходу з Морії Братство відпочило біля її вод.',
    note: reconstruction,
    sources: [fotr6, tales],
  },
  {
    slug: 'nimrodel-crossing',
    name: NAMES['nimrodel-crossing'],
    kind: 'river-crossing',
    coords: [1047, 623.125],
    labelSide: 'end',
    showOnMap: 'near',
    exists: witnessed,
    summary: 'Місце старого мосту через Німродель, який уже давно зник до приходу Братства.',
    retelling:
      'На шляху до Лорієну колись був міст через Німродель поблизу її зустрічі зі Срібложилкою. Коли Братство дісталося річки, мосту вже не було, і мандрівники перейшли воду вбрід. Це не мотузкова переправа через Срібложилку.',
    note:
      'На карті в стежці залишено розрив; не показано міст як дійсний у 3019 році. ' + lateWitness,
    sources: [fotr6],
  },
  {
    slug: 'silverlode-rope-bridge',
    name: NAMES['silverlode-rope-bridge'],
    kind: 'river-crossing',
    coords: [1085, 626],
    labelSide: 'start',
    showOnMap: 'near',
    exists: witnessed,
    summary: 'Окрема мотузкова переправа через Срібложилку до Найту.',
    retelling:
      'Галдір із лісовими ельфами перекинув мотузки через срібну річку. Братство перейшло за допомогою цієї переправи на північний берег, потрапляючи у внутрішню землю Лотлорієну.',
    note:
      'Позначення від 3019 року відтворює засвідчений перехід і не доводить існування постійного мосту. ' +
      reconstruction,
    sources: [fotr6],
  },
  {
    slug: 'lorien-hythe',
    name: NAMES['lorien-hythe'],
    kind: 'region',
    coords: [1170, 607],
    labelSide: 'start',
    showOnMap: 'near',
    exists: witnessed,
    summary: 'Лісова пристань біля кінця Лорієну, де Братство отримало човни.',
    retelling:
      'З Карас-Ґаладона ельфи провели Братство до місця відплиття біля води. 16 лютого 3019 року вони рушили вниз Великою Річкою, маючи припаси й дари Володарки.',
    note: lateWitness,
    sources: [fotr8, wars],
  },
  {
    slug: 'entwash',
    name: NAMES.entwash,
    kind: 'region',
    coords: [1011, 807],
    labelSide: 'start',
    showOnMap: false,
    exists: natural,
    summary: 'Річка Онодло з численних витоків біля Метедрасу через Фанґорн до Андуїну.',
    retelling:
      'Ентава починається в гірських потоках поблизу Метедрасу, проходить крізь Фанґорн і виходить на рівнини Рогану. Нижче до неї впадає Снігова річка; води зрештою зливаються з Андуїном.',
    note: reconstruction,
    sources: [trees, map],
  },
  {
    slug: 'entwash-springs',
    name: NAMES['entwash-springs'],
    kind: 'region',
    coords: [950, 781],
    labelSide: 'end',
    showOnMap: 'near',
    exists: natural,
    summary: 'Гірські витоки Ентави під східними схилами Метедрасу.',
    retelling:
      'Кілька потоків з південних Мглистих гір зливаються у річку. Один з них протікає через оселю Деревоборода [[wellinghall|Веллінґголл]], а потім повертається до головного русла.',
    note: reconstruction,
    sources: [trees],
  },
  {
    slug: 'wellinghall',
    name: NAMES.wellinghall,
    kind: 'region',
    coords: [945, 774],
    labelSide: 'end',
    showOnMap: 'near',
    exists: witnessed,
    summary: 'Одна з осель Деревоборода біля витоків Ентави.',
    retelling:
      'В ущелині біля Метедрасу дерева обступають відкриту залу, а з кам’яної стіни спадає потік. За водяною завісою є вхід до внутрішньої зали. Тут Деревобород прийняв Мері й Піпіна та дав їм ентівський напій.',
    note: lateWitness,
    sources: [trees],
  },
  {
    slug: 'derndingle',
    name: NAMES.derndingle,
    kind: 'region',
    coords: [954, 811],
    labelSide: 'end',
    showOnMap: 'near',
    exists: witnessed,
    summary: 'Кругла, затінена деревами улоговина на півдні Фанґорну, де збиралися енти.',
    retelling:
      'У глибокій улоговині, оточеній вічнозеленими деревами, енти тримали раду. Від 30 лютого до 2 березня 3019 року, за календарем Гобітанії, вони обговорювали долю лісу та Сарумана. Звідси рушили на Ізенґард.',
    note: lateWitness,
    sources: [trees, wars],
  },
  {
    slug: 'treebeard-meeting',
    name: NAMES['treebeard-meeting'],
    kind: 'region',
    coords: [980, 793],
    labelSide: 'start',
    showOnMap: 'near',
    exists: witnessed,
    summary: 'Підвищення біля східних узлісь Фанґорну, де Мері й Піпін зустріли Деревоборода.',
    retelling:
      'Гобіти після втечі від орків увійшли у Фанґорн, напилися води й видерлися природними сходами на кам’яний виступ із видом на схід. Там їх зустрів Деревобород.',
    note: 'Це описове позначення місця, а не власна назва у книзі. ' + lateWitness,
    sources: [trees],
  },
  {
    slug: 'limlight-river',
    name: NAMES['limlight-river'],
    kind: 'region',
    coords: [1087, 699],
    labelSide: 'end',
    showOnMap: false,
    exists: natural,
    summary: 'Річка північного Фанґорну, що розмежовує Волд і Поле Келебрант.',
    retelling:
      'Лімлайт тече від Мглистих гір через північ Фанґорну й впадає в Андуїн. На південь лежить відкритий Волд, на північ — Поле Келебрант. Лімлайт був орієнтиром південної межі земель Лорієну.',
    note: reconstruction,
    sources: [
      map,
      tales,
      { book: 'unfinished-tales', section: 'Част. III, розд. 2 «Кіріон і Еорл»' },
    ],
  },
  {
    slug: 'wold',
    name: NAMES.wold,
    kind: 'region',
    coords: [1073, 749],
    labelSide: 'end',
    showOnMap: false,
    exists: natural,
    summary: 'Відкрите височинне плато між Фанґорном та Андуїном, південніше Лімлайту.',
    retelling:
      'У пізню Третю епоху Волд був північною частиною [[eastemnet|Істемнету]]. На південний захід від Волду лежали [[eastemnet-downs|неназвані пагорби]]. У 2510 році Еорл відкинув ворогів за Лімлайт до Волду. У березні 3019 року енти захистили цей край від орків, які прийшли з півночі.',
    note: reconstruction,
    sources: [
      map,
      { book: 'unfinished-tales', section: 'Част. III, розд. 2 «Кіріон і Еорл»' },
      wars,
    ],
  },
  {
    slug: 'eastemnet',
    name: NAMES.eastemnet,
    kind: 'region',
    coords: [1090, 810],
    labelSide: 'end',
    showOnMap: 'near',
    exists: span(at('TA', 2510)),
    dateWindowKind: 'reconstruction',
    summary: 'Відкриті рівнини східного Рогану між Ентавою та Андуїном.',
    retelling:
      'Північним краєм Істемнету був [[wold|Волд]], а на заході рівнини обмежувала [[entwash|Ентава]]. На сході вони сягали Андуїну та [[east-wall-rohan|Східної стіни Рогану]]. Тут мешкали скотарі, які переганяли стада між пасовищами. Трьом Мисливцям у лютому 3019 року трапився безлюдний степ.',
    note: '2510 рік — утворення Рогану, не дата виникнення рівнин. ' + reconstruction,
    sources: [map, pursuit, eorl],
  },
  {
    slug: 'east-wall-rohan',
    name: NAMES['east-wall-rohan'],
    kind: 'region',
    coords: [1115, 793],
    labelSide: 'start',
    showOnMap: 'near',
    exists: span(at('TA', 2510)),
    dateWindowKind: 'reconstruction',
    summary: 'Крутий західний уступ Емін-Муїлу, на межі з рівнинами Рогану.',
    retelling:
      'Західна гряда [[emyn-muil|Емін-Муїлу]] обривається над [[eastemnet|Істемнетом]]. Уступ став частиною східного кордону Рогану. В урвищі існували проходи: на світанку 27 лютого 3019 року [[aragorn|Араґорн]], [[legolas|Леґолас]] і [[gimli|Ґімлі]] зійшли на рівнину слідом за орками.',
    note:
      '2510 рік — утворення Рогану. Маркер на західній гряді представляє протяжний уступ, а не точну точку спуску. ' +
      reconstruction,
    sources: [pursuit, eorl, wars],
  },
  {
    slug: 'eastemnet-downs',
    name: NAMES['eastemnet-downs'],
    kind: 'region',
    coords: [1058, 779],
    labelSide: 'end',
    showOnMap: 'near',
    exists: witnessed,
    dateWindowKind: 'reconstruction',
    summary: 'Неназвані округлі пагорби північного Істемнету на шляху Трьох Мисливців.',
    retelling:
      'На північний захід від [[east-wall-rohan|Східної стіни Рогану]], між [[wold|Волдом]] і підступами до [[fangorn|Фанґорну]], рівнина переходила у пагорби. Троє Мисливців дісталися пагорбів наприкінці переслідування, а 30 лютого 3019 року побачили вершників Еомера.',
    note:
      '«Пагорби Істемнету» — описова назва для каталогу, а не окремий топонім Толкіна; на опублікованих мапах ці пагорби не позначені. Місце зустрічі з Еомером не локалізоване точно. 30 лютого — дата календаря Гобітанії. ' +
      lateWitness,
    sources: [pursuit, wars],
  },
];
