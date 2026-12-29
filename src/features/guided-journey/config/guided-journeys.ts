import { placeBySlug } from '@entities/place';
import type { ArdaDate } from '@shared/lib';
import type { BookId, Point, SourceRef } from '@shared/model';
import type { GuidedJourney, JourneyStop, JourneyWaypoint } from '../model/guided-journey.types';

const ta = (year: number): ArdaDate => ({ era: 'TA', year });
const yt = (year: number): ArdaDate => ({ era: 'YT', year });
const source = (book: BookId, section: string): SourceRef => ({ book, section });
const fotr = (chapter: string) => source('lotr-fotr', chapter);
const tt = (chapter: string) => source('lotr-tt', chapter);
const rotk = (chapter: string) => source('lotr-rotk', chapter);
const app = (year: number) => source('lotr-appendices', `Додаток Б, ТЕ ${year}`);
const hobbit = (chapter: number) => source('hobbit', `Розд. ${chapter}`);
const quenta = (chapter: number) => source('silmarillion', `Квента Сильмариліон, розд. ${chapter}`);
const annals = (year: number) => source('morgoths-ring', `II «Аннали Аману», РД ${year}`);

type StopInput = Omit<JourneyStop, 'coords'>;
function stop(input: StopInput): JourneyStop {
  const place = placeBySlug(input.placeSlug);
  if (!place) throw new Error(`Unknown guided journey place: ${input.placeSlug}`);
  return { ...input, coords: place.coords };
}

/** Use the atlas registry for a named visit. Geographic bends are explicit
 * interpretations of a described corridor, never additional historical sites. */
function visit(
  placeSlug: string,
  title: string,
  sources: readonly SourceRef[],
  dateLabel?: string,
): JourneyWaypoint {
  const place = placeBySlug(placeSlug);
  if (!place) throw new Error(`Unknown guided journey waypoint: ${placeSlug}`);
  return { title, coords: place.coords, placeSlug, certainty: 'attested', sources, dateLabel };
}

function bend(title: string, coords: Point, sources: readonly SourceRef[]): JourneyWaypoint {
  return { title, coords, certainty: 'approximate', sources };
}

const homeward = [rotk('кн. VI, розд. 6–8'), app(3019)];
const riverJourney = [fotr('кн. II, розд. 9'), app(3019)];
const mordorJourney = [rotk('кн. VI, розд. 1–3'), app(3019)];
const bilboOut = [hobbit(4), hobbit(6), hobbit(7)];
const bilboBack = [hobbit(18), hobbit(19), app(2942)];

const FRODO: GuidedJourney = {
  slug: 'frodo-sam',
  title: 'Шлях Фродо і Сема',
  subtitle: 'Третя епоха · 3018–3019',
  summary:
    'Від Гобітанії через Старий Ліс, Рівендел, Морію та Лотлорієн до Ородруїну й назад додому.',
  note: 'Лінії поєднують засвідчені зупинки та проміжні орієнтири; вигини відтворюють описані напрямки умовно, а не кожну стежку. Дні взято з Додатка Б, але атлас перемикається на рівні років. Зворотна дорога через Роган, Ізенґард, західні передгір’я, Рівендел і Брі показана окремо від дороги до Мордору.',
  stops: [
    stop({
      slug: 'frodo-shire',
      placeSlug: 'shire',
      date: ta(3018),
      dateLabel: '23 вересня 3018',
      title: 'Вихід із Гобітанії',
      summary:
        'Фродо разом із Семом і Піпіном вирушає з Торби-на-Кручі, залишаючи звичне життя та намагаючись уникнути переслідувачів Персня.',
      sources: [fotr('кн. I, розд. 3'), app(3018)],
      note: 'Позначка показує Гобітанію загалом, не окремий будинок.',
    }),
    stop({
      slug: 'frodo-bucklebury-ferry',
      placeSlug: 'bucklebury-ferry',
      date: ta(3018),
      dateLabel: '25 вересня 3018',
      title: 'Переправа до Бакленду',
      summary:
        'Після ночівель у Гобітанії Фродо, Сем і Піпін дістаються порома на Барандуїні. Біля переправи їх зустрічає Мері.',
      sources: [fotr('кн. I, розд. 4–5'), app(3018)],
      note: 'Переправа позначена окремо від Брендівайнського мосту.',
    }),
    stop({
      slug: 'frodo-crickhollow',
      placeSlug: 'crickhollow',
      date: ta(3018),
      dateLabel: '25 вересня 3018',
      title: 'Таємниця в Крикголлоу',
      summary:
        'У новому помешканні Фродо друзі розкривають, що давно здогадувалися про його задум. Вони вирішують покинути Бакленд через Старий Ліс.',
      sources: [fotr('кн. I, розд. 5'), app(3018)],
    }),
    stop({
      slug: 'frodo-old-man-willow',
      placeSlug: 'old-man-willow',
      date: ta(3018),
      dateLabel: '26 вересня 3018',
      title: 'Небезпека Старого Лісу',
      summary:
        'Стежки ведуть мандрівників до долини Вітивіндлу. Старий Вербодід захоплює Мері та Піпіна, і їх рятує Том Бомбадил.',
      sources: [fotr('кн. I, розд. 6'), app(3018)],
      note: 'Місце дерева у долині є географічною реконструкцією.',
    }),
    stop({
      slug: 'frodo-bombadil',
      placeSlug: 'bombadil-house',
      date: ta(3018),
      dateLabel: '26–28 вересня 3018',
      title: 'У домі Тома Бомбадила',
      summary:
        'Том і Золотоволоса дають гобітам прихисток. До ранку 28 вересня вони залишаються в домі біля східної межі Старого Лісу.',
      sources: [fotr('кн. I, розд. 7–8'), app(3018)],
    }),
    stop({
      slug: 'frodo-barrow-downs',
      placeSlug: 'barrow-downs',
      date: ta(3018),
      dateLabel: '28 вересня 3018',
      title: 'Під могильними пагорбами',
      summary:
        'У тумані Могильників гобіти опиняються в полоні могильного духа. Фродо кличе Тома Бомбадила, який визволяє їх.',
      sources: [fotr('кн. I, розд. 8'), app(3018)],
      note: 'Маркер позначає місцевість, а не конкретний курган.',
    }),
    stop({
      slug: 'frodo-bree',
      placeSlug: 'bree',
      date: ta(3018),
      dateLabel: '29 вересня 3018',
      title: 'Зустріч із Блукачем',
      summary:
        'У Брі гобітів бере під захист Араґорн. Він веде їх далі до Елронда, оминаючи небезпечні дороги.',
      sources: [fotr('кн. I, розд. 9–10'), app(3018)],
    }),
    stop({
      slug: 'frodo-weathertop',
      placeSlug: 'weathertop',
      date: ta(3018),
      dateLabel: '6 жовтня 3018',
      title: 'На руїнах Амон Сула',
      summary:
        'Уночі назґули знаходять мандрівників. Король-чарівник ранить Фродо; відтепер швидкість шляху до Рівендела визначає його виживання.',
      sources: [fotr('кн. I, розд. 11'), app(3018)],
    }),
    stop({
      slug: 'frodo-bruinen',
      placeSlug: 'ford-of-bruinen',
      date: ta(3018),
      dateLabel: '20 жовтня 3018',
      title: 'Переправа через Бруїнен',
      summary:
        'Фродо на коні Ґлорфіндела дістається броду, де переслідувачів зупиняють води річки.',
      sources: [fotr('кн. I, розд. 12'), app(3018)],
      via: [
        visit('last-bridge', 'Останній міст через Мітейтель', [fotr('кн. I, розд. 12'), app(3018)]),
      ],
    }),
    stop({
      slug: 'frodo-rivendell',
      placeSlug: 'rivendell',
      date: ta(3018),
      dateLabel: '25 жовтня — 25 грудня 3018',
      title: 'Рада Елронда',
      summary:
        'Елронд рятує Фродо. На раді обирають шлях знищення Персня, і Фродо добровільно бере на себе тягар. У грудні Братство виходить із Рівендела.',
      sources: [fotr('кн. II, розд. 1–3'), app(3018)],
    }),
    stop({
      slug: 'frodo-redhorn',
      placeSlug: 'redhorn-gate',
      date: ta(3019),
      dateLabel: '11–12 січня 3019',
      title: 'Невдалий перевал',
      summary:
        'Братство намагається перейти Мглисті гори під Карадрасом, але сніг і буря змушують повернути назад. Обирають підземний шлях.',
      sources: [fotr('кн. II, розд. 3–4'), app(3019)],
      note: 'Маркер показує перевал, до якого наблизилися: Братство не перетнуло його.',
    }),
    stop({
      slug: 'frodo-doors',
      placeSlug: 'doors-of-durin',
      date: ta(3019),
      dateLabel: '13 січня 3019',
      title: 'Західна брама Морії',
      summary:
        'Після розгадки напису Братство ховається за брамою від істоти в озері та йде під гори.',
      sources: [fotr('кн. II, розд. 4'), app(3019)],
    }),
    stop({
      slug: 'frodo-bridge',
      placeSlug: 'bridge-of-khazad-dum',
      date: ta(3019),
      dateLabel: '15 січня 3019',
      title: 'Міст Хазад-дума',
      summary:
        'Під час втечі з Морії Ґандальф стримує балрога на вузькому мості. Братство виходить на схід, утративши свого провідника.',
      sources: [fotr('кн. II, розд. 5'), app(3019)],
    }),
    stop({
      slug: 'frodo-lorien',
      placeSlug: 'lorien',
      date: ta(3019),
      dateLabel: '17 січня — 16 лютого 3019',
      title: 'Перепочинок у Лотлорієні',
      summary:
        'Ґаладріель і Келеборн приймають утомлених подорожніх. Фродо й Сем бачать Дзеркало Ґаладріель, а перед відплиттям отримують ельфійські дари.',
      sources: [fotr('кн. II, розд. 6–8'), app(3019)],
      note: 'Маркер Лотлорієну відповідає Карас-Ґаладону; точний маршрут усередині лісу не показано.',
    }),
    stop({
      slug: 'frodo-argonath',
      placeSlug: 'argonath',
      date: ta(3019),
      dateLabel: '25 лютого 3019',
      title: 'Брама королів',
      summary:
        'Човни проходять між кам’яними постатями Ісілдура й Аноріона та входять до озера Нен-Гітоель.',
      sources: riverJourney,
      via: [
        bend('Вихід на Андуїн', [1180, 602], riverJourney),
        bend('Вниз уздовж русла', [1182, 655], riverJourney),
        bend('Ділянка Андуїну перед Сарн-Ґебіром', [1184, 702], riverJourney),
        bend('Річка над Нен-Гітоелем', [1190, 742], riverJourney),
      ],
      note: 'Лінія йде вздовж річки за картографією атласу, не фіксує кожного місця ночівлі.',
    }),
    stop({
      slug: 'frodo-parth-galen',
      placeSlug: 'parth-galen',
      date: ta(3019),
      dateLabel: '26 лютого 3019',
      title: 'Розпад Братства',
      summary:
        'Біля Парта-Ґален Фродо вирішує прямувати до Мордору без решти Братства. Сем здогадується про задум і приєднується до нього.',
      sources: [fotr('кн. II, розд. 10'), app(3019)],
    }),
    stop({
      slug: 'frodo-emyn-muil',
      placeSlug: 'emyn-muil',
      date: ta(3019),
      dateLabel: '29 лютого 3019',
      title: 'Провідник із темряви',
      summary:
        'Серед кам’яних пагорбів двоє гобітів ловлять Ґолума. Фродо зберігає йому життя та просить провести їх до Мордору.',
      sources: [tt('кн. IV, розд. 1–2'), app(3019)],
      note: 'Дата належить календарю Середзем’я; точна скеля зустрічі на атласі не позначена.',
    }),
    stop({
      slug: 'frodo-black-gate',
      placeSlug: 'black-gate',
      date: ta(3019),
      dateLabel: '5 березня 3019',
      title: 'Зачинена Чорна брама',
      summary:
        'Після переходу Мертвобагниць гобіти бачать, що північний вхід до Мордору непрохідний. Ґолум пропонує шукати інший шлях на південь.',
      sources: [tt('кн. IV, розд. 2–3'), app(3019)],
      note: 'Вони підходять до брами, але не проходять крізь неї. Вигин через Мертвобагниці позначає загальний напрямок.',
      via: [
        bend('Мертвобагниці', [1366, 738], [tt('кн. IV, розд. 2'), app(3019)]),
        bend('Спустошення перед Моранноном', [1410, 728], [tt('кн. IV, розд. 2–3'), app(3019)]),
      ],
    }),
    stop({
      slug: 'frodo-morgul',
      placeSlug: 'minas-morgul',
      date: ta(3019),
      dateLabel: '10 березня 3019',
      title: 'Морґульська долина',
      summary:
        'Після зустрічі з Фарамиром подорожні бачать військо, яке виходить із Мінас-Морґула. Ґолум веде їх нагору до проходу Кіріт-Унґол.',
      sources: [tt('кн. IV, розд. 5–8'), app(3019)],
      note: 'Маркер фортеці слугує орієнтиром долини; гобіти не входять до міста. Вигини показують шлях на південь західніше гір, Ітілієн і район Перехрестя; точні місця схованки Фарамира та проходу Кіріт-Унґол не фіксуємо.',
      via: [
        bend(
          'На південь, уздовж західного боку Гір Тіні',
          [1360, 812],
          [tt('кн. IV, розд. 4'), app(3019)],
        ),
        bend(
          'Північний Ітілієн, район схованки Фарамира',
          [1338, 872],
          [tt('кн. IV, розд. 5–6'), app(3019)],
        ),
        bend(
          'Перехрестя на дорозі до Морґульської долини',
          [1335, 945],
          [tt('кн. IV, розд. 7–8'), app(3019)],
        ),
      ],
    }),
    stop({
      slug: 'frodo-orodruin',
      placeSlug: 'orodruin',
      date: ta(3019),
      dateLabel: '25 березня 3019',
      title: 'Загибель Єдиного Персня',
      summary:
        'Після нападу Шелоб, полону та порятунку Фродо Сем допомагає йому дістатися гори. Фродо привласнює Перстень, але Ґолум забирає його і падає у вогонь. Влада Саурона руйнується.',
      sources: [tt('кн. IV, розд. 9–10'), ...mordorJourney],
      via: [
        bend('Перехід Кіріт-Унґолом над долиною', [1416, 938], mordorJourney),
        bend('На північ уздовж Морґаю', [1434, 849], mordorJourney),
        bend('Дорога поблизу Ізенмоуте', [1452, 794], mordorJourney),
        bend('Дорога на схід через Удун — Ґорґорот', [1538, 835], mordorJourney),
        bend('Поворот до Ородруїну', [1585, 855], mordorJourney),
      ],
      note: 'Після втечі з вежі вони спершу рушили на північ до дороги при Ізенмоуте; не прямували напряму від перевалу до гори. Внутрішній шлях і точне положення перевалу та Морґаю — схематичні.',
    }),
    stop({
      slug: 'frodo-minas-tirith',
      placeSlug: 'minas-tirith',
      date: ta(3019),
      dateLabel: '1 травня 3019',
      title: 'Повернення короля',
      summary:
        'Врятовані з Ородруїну й ушановані на Кормалленському полі, Фродо та Сем прибувають до Мінас-Тіріта. Фродо несе корону на коронацію Араґорна.',
      sources: [rotk('кн. VI, розд. 4–5'), app(3019)],
      note: 'Між горою та містом був порятунок орлами й перепочинок в Ітілієні; пряма лінія не позначає наземного переходу.',
    }),
    stop({
      slug: 'frodo-bywater',
      placeSlug: 'bywater',
      date: ta(3019),
      dateLabel: '3 листопада 3019',
      title: 'Звільнення Гобітанії',
      summary:
        'Після похорону Теодена в Едорасі (10 серпня), відвідин Гельмового Яру (18 серпня) та Ізенґарда (22 серпня) гобіти їдуть західними передгір’ями до Рівендела. Вирушають звідти 5 жовтня, дістаються Брі 28 жовтня й повертаються додому. Сем і друзі допомагають звільнити край від людей Сарумана.',
      sources: homeward,
      note: 'Проміжні відвідини засвідчені в «Багатьох прощаннях» і Додатку Б. Вигини біля Мглистих гір та на Східній дорозі умовні; це не повторний перехід Морією.',
      via: [
        bend('Велика Західна дорога', [1147, 890], homeward),
        visit('edoras', 'Едорас', homeward, '7–14 серпня 3019'),
        visit('helms-deep', 'Гельмів Яр', homeward, '18 серпня 3019'),
        visit('isengard', 'Ізенґард', homeward, '22 серпня 3019'),
        bend('Західні передгір’я Мглистих гір', [866, 685], homeward),
        bend('На захід від гір Морії', [860, 562], homeward),
        visit('rivendell', 'Рівендел', homeward, 'вересень — 5 жовтня 3019'),
        visit('ford-of-bruinen', 'Брід Бруїнену', homeward, '6 жовтня 3019'),
        bend('Велика Східна дорога', [806, 480], homeward),
        bend('Східна дорога західніше Амон Сула', [736, 480], homeward),
        visit('bree', 'Брі', homeward, '28 жовтня 3019'),
        visit('brandywine-bridge', 'Брендівайнський міст', homeward, '30 жовтня 3019'),
      ],
    }),
  ],
};

const BILBO: GuidedJourney = {
  slug: 'bilbo',
  title: 'Подорож Більбо',
  subtitle: 'Третя епоха · 2941–2942',
  summary: 'Похід Торіна й гобіта до Самотньої гори, зустріч зі Смоґом та повернення додому.',
  note: 'Ключові події взято з «Гобіта» й Додатка Б. Для більшості епізодів показано рік або пору, а не вигадані дні. Лінії схематичні: Ґоблінське місто, печера Ґолума й оселя Беорна не мають точних маркерів; зворотний шлях огинає Лихолісся з півночі.',
  stops: [
    stop({
      slug: 'bilbo-shire',
      placeSlug: 'shire',
      date: ta(2941),
      title: 'Несподівана гостина',
      summary:
        'Ґандальф і тринадцятеро ґномів знаходять Більбо в Гобітанії. Торін пропонує похід за спадщиною свого народу, і гобіт зрештою вирушає з ними.',
      sources: [hobbit(1), hobbit(2), app(2941)],
      note: 'Маркер позначає край, а не окрему оселю Більбо.',
    }),
    stop({
      slug: 'bilbo-rivendell',
      placeSlug: 'rivendell',
      date: ta(2941),
      title: 'Короткий перепочинок',
      summary:
        'Після зустрічі з тролями загін дістається Елронда. Він читає приховані місячні літери на мапі Торіна, які пояснюють, коли знайти замкову шпарину потаємних дверей.',
      sources: [hobbit(2), hobbit(3)],
    }),
    stop({
      slug: 'bilbo-forest-gate',
      placeSlug: 'forest-gate',
      date: ta(2941),
      title: 'На порозі Лихолісся',
      summary:
        'Пройшовши Мглисті гори, де Більбо знаходить Перстень у печері Ґолума, а потім відпочивши у Беорна, мандрівники досягають входу в темний ліс. Ґандальф тут залишає загін.',
      sources: [hobbit(4), hobbit(5), hobbit(6), hobbit(7)],
      note: 'Перстень знайдено в горах, не біля цієї брами. Прохід у Мглистих горах та місцевість біля Беорна позначено лише умовними вигинами.',
      via: [
        bend('Перехід Мглистих гір', [974, 442], bilboOut),
        bend('Східні передгір’я', [1030, 391], bilboOut),
        bend('Долина Андуїну й місцевість біля Беорна', [1190, 325], bilboOut),
      ],
    }),
    stop({
      slug: 'bilbo-enchanted-river',
      placeSlug: 'enchanted-river',
      date: ta(2941),
      title: 'Зачарована річка',
      summary:
        'Загін перетинає темну притоку, вода якої присипляє Бомбура. Зголоднілі й виснажені ґноми згодом сходять зі стежки та потрапляють до павуків.',
      sources: [hobbit(8)],
      note: 'Маркер позначає річку, не достовірне місце кожного епізоду в лісі.',
    }),
    stop({
      slug: 'bilbo-woodland',
      placeSlug: 'woodland-realm',
      date: ta(2941),
      title: 'Підземні палати Трандуїла',
      summary:
        'Лісові ельфи захоплюють ґномів. Невидимий Більбо знаходить спосіб вивести їх із в’язниці в бочках, які пливуть униз Лісовою річкою.',
      sources: [hobbit(8), hobbit(9)],
    }),
    stop({
      slug: 'bilbo-esgaroth',
      placeSlug: 'esgaroth',
      date: ta(2941),
      dateLabel: 'вересень 2941',
      title: 'Озерне місто',
      summary:
        'Більбо й ґноми дістаються Есґарота, де Торіна приймають як спадкоємця королів під Горою. Містяни споряджають подальший похід.',
      sources: [hobbit(9), hobbit(10)],
      via: [
        bend('Лісова річка нижче королівських палат', [1501, 213], [hobbit(9), hobbit(10)]),
        bend('Гирло Лісової річки', [1548, 224], [hobbit(9), hobbit(10)]),
      ],
      note: 'День народження Більбо дає приблизний хронологічний орієнтир; точний день не встановлюємо.',
    }),
    stop({
      slug: 'bilbo-secret-door',
      placeSlug: 'erebor-secret-door',
      date: ta(2941),
      title: 'Потаємні двері Еребору',
      summary:
        'За підказкою мапи загін знаходить прихований вхід. Світло дня Дюріна відкриває замкову шпарину, і Більбо входить до підземних чертогів.',
      sources: [hobbit(11), hobbit(12)],
      note: 'День Дюріна залежить від місячного календаря; точну сучасну дату не призначено.',
    }),
    stop({
      slug: 'bilbo-erebor',
      placeSlug: 'erebor',
      date: ta(2941),
      title: 'Скарб і дракон',
      summary:
        'Більбо бачить Смоґа в підгірних залах, дізнається про слабке місце дракона. Смоґ летить до Озерного міста, де його вбиває Бард.',
      sources: [hobbit(12), hobbit(13), hobbit(14)],
    }),
    stop({
      slug: 'bilbo-ravenhill',
      placeSlug: 'ravenhill',
      date: ta(2941),
      title: 'Битва П’яти Військ',
      summary:
        'Після загибелі Смоґа суперечка за скарб переростає у загрозу війни. Ворожі сторони об’єднуються проти орків і варґів. Більбо перебуває на Воронячому пагорбі; Торін дістає смертельні рани.',
      sources: [hobbit(15), hobbit(16), hobbit(17), hobbit(18), app(2941)],
    }),
    stop({
      slug: 'bilbo-return-rivendell',
      placeSlug: 'rivendell',
      date: ta(2942),
      title: 'Дорога назад',
      summary:
        'Більбо повертається з Ґандальфом довкола північної частини лісу, зимує у Беорна й знову відвідує Рівендел навесні.',
      sources: [hobbit(18), hobbit(19), app(2942)],
      note: 'Вони обійшли Лихолісся з півночі біля Сірих гір, зимували у Беорна та перетнули Мглисті гори. Вигини приблизні: це не точна лінія переходу або твердження про місця ночівлі.',
      via: [
        bend('На північ від Лихолісся', [1490, 118], bilboBack),
        bend('Південні схили Сірих гір', [1310, 108], bilboBack),
        bend('До долини Андуїну', [1187, 162], bilboBack),
        bend('Місцевість біля Беорна', [1190, 325], bilboBack),
        bend('Перехід Мглистих гір', [974, 442], bilboBack),
      ],
    }),
    stop({
      slug: 'bilbo-home',
      placeSlug: 'shire',
      date: ta(2942),
      title: 'Знову вдома',
      summary:
        'Гобіт повертається додому і знаходить сусідів, які розпродають його майно, бо вважали його загиблим. Попередні пригоди назавжди змінюють його погляд на світ.',
      sources: [hobbit(19), app(2942)],
    }),
  ],
};

const ELVES: GuidedJourney = {
  slug: 'great-journey',
  title: 'Великий похід ельфів',
  subtitle: 'Роки Дерев · 1105–1140',
  summary:
    'Один із перших шляхів ельдар від Куівіенену до Белеріанду та Аману: слідом за ваньярами й нолдорами.',
  note: 'Роки взято з «Анналів Аману»; Толкін пізніше переглядав тривалість переходів. Лінія показує першу хвилю ваньярів і нолдорів, а не єдину дорогу всіх ельфів. Аварі лишилися на сході, частина телері відокремилась біля Андуїну, а решта телері дісталася Аману пізніше. Давні обриси материків та окремі географічні орієнтири умовні.',
  stops: [
    stop({
      slug: 'elves-cuivienen',
      placeSlug: 'cuivienen',
      date: yt(1105),
      title: 'Великий похід починається',
      summary:
        'Після заклику валар Інґве, Фінве, Ельве та Ольве ведуть три народи ельфів на захід. Частина квенді відмовляється йти й залишається на сході.',
      sources: [quenta(3), annals(1105)],
      note: 'Куівіенен розміщено за ранньою космографією; його точний берег і шлях навколо Гелкару невідомі.',
    }),
    stop({
      slug: 'elves-anduin',
      placeSlug: 'gladden-fields-vale',
      date: yt(1115),
      title: 'Долина Андуїну',
      summary:
        'Після довгої дороги провідні загони досягають великої річки та гір на заході. Частина телері під проводом Ленве вирушає на південь замість того, щоб перейти гори.',
      sources: [quenta(3), annals(1115)],
      note: 'Ірисна низина тут лише представницький орієнтир долини Андуїну; Толкін не встановив саме тут місце зупинки чи броду.',
    }),
    stop({
      slug: 'elves-east-beleriand',
      placeSlug: 'ossiriand',
      date: yt(1125),
      title: 'Вступ до Белеріанду',
      summary:
        'Ваньяри й нолдори першими переходять Сині гори до Белеріанду. Частина загону досягає берегів моря; телері ще відстають.',
      sources: [quenta(3), annals(1125)],
      note: 'Оссіріанд — орієнтир східного Белеріанду, не підтверджена конкретна стоянка. Місце переходу через гори не фіксується точно.',
    }),
    stop({
      slug: 'elves-balar',
      placeSlug: 'balar',
      date: yt(1132),
      title: 'Перехід через Велике море',
      summary:
        'Улмо підводить до затоки Балар острів-перевізник. Ваньяри й нолдори вирушають на захід, тоді як телері ще шукають Ельве, який зустрів Меліан.',
      sources: [quenta(4), quenta(5), annals(1132)],
      note: 'Маркер острова Балар позначає затоку; острів, на якому пливли ельфи, відламав тут частину суші. Точна траєкторія плавання невідома.',
    }),
    stop({
      slug: 'elves-tirion',
      placeSlug: 'tirion',
      date: yt(1140),
      title: 'Нова оселя в Амані',
      summary:
        'Ваньяри й нолдори досягають Аману у 1133 році Дерев. У проході між Пелорі вони зводять Тіріон, засвідчений у 1140 році. Телері завершують власну подорож пізніше.',
      sources: [quenta(5), annals(1133), annals(1140)],
      note: 'Кінцева позначка — засноване місто, а не точне місце висадки 1133 року; це завершення першої хвилі переселення.',
    }),
  ],
};

export const GUIDED_JOURNEYS: readonly GuidedJourney[] = [FRODO, BILBO, ELVES];

export function findGuidedJourney(slug: string): GuidedJourney | undefined {
  return GUIDED_JOURNEYS.find((journey) => journey.slug === slug);
}

export function journeyStopBySlug(journey: GuidedJourney, slug: string): JourneyStop | undefined {
  return journey.stops.find((item) => item.slug === slug);
}
