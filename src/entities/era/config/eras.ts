import { NAMES } from '@shared/config';
import type { EraEntry } from '../model/era.types';

export const ERA_ENTRIES: readonly EraEntry[] = [
  {
    slug: 'years-of-the-lamps',
    eraId: 'YL',
    name: NAMES['years-of-the-lamps'],
    summary:
      'Найдавніша доба Арди, осяяна Світильниками Іллуїном і Ормалом до їхнього знищення Мелькором.',
    retelling:
      'У часи Світильників Валар упорядкували Середзем\u2019я й оселилися на острові Альмарен. Весна Арди скінчилася, коли Мелькор повалив обидва стовпи Світильників, спотворивши обриси землі, після чого Валар відійшли на захід до Аману.',
    keyEvents: [],
    sources: [{ book: 'silmarillion', section: 'Квента Сильмариліон, розд. 1 «Про початок днів»' }],
  },
  {
    slug: 'years-of-the-trees',
    eraId: 'YT',
    name: NAMES['years-of-the-trees'],
    summary:
      'Доба Двох Дерев Валінору, пробудження ельфів біля Куівіенену та створення Сильмарилів.',
    retelling:
      'Коли Аман осявало світло Тельперіону й Лауреліну, у Середзем\u2019ї під зорями пробудилися ельфи. Частина їх рушила на Захід у Великий похід, а наприкінці доби Мелькор разом з Унґоліантою знищив Дерева й викрав Сильмарили, що спонукало нолдорів повернутися до Середзем\u2019я.',
    keyEvents: [],
    sources: [
      {
        book: 'silmarillion',
        section: 'Квента Сильмариліон, розд. 3 «Про прихід ельфів і полон Мелькора»',
      },
      { book: 'silmarillion', section: 'Квента Сильмариліон, розд. 8 «Про затемнення Валінору»' },
    ],
  },
  {
    slug: 'first-age',
    eraId: 'FA',
    name: NAMES['first-age'],
    summary:
      'Війни Белеріанду проти Морґота, пробудження людей і Війна Гніву, що затопила Белеріанд.',
    retelling:
      'Із першим сходом Сонця почався лік Першої епохи. Нолдори поставили свої твердині від [[vinyamar|Віньямара]] на заході до [[himring|Гімрінґу]] на сході й майже чотири століття тримали [[angband|Анґбанд]] в облозі. Коли облогу прорвали, королівства падали одне за одним: [[nargothrond|Нарґотронд]], [[doriath|Доріат]] і потаємний [[gondolin|Ґондолін]]. Боротьба тривала, доки військо Валінору не здолало Темного Володаря у Війні Гніву. Від того струсу західні землі Белеріанду пішли під хвилі Белегаеру.',
    keyEvents: [
      'event-first-sunrise',
      'event-siege-of-angband',
      'event-gondolin-hidden',
      'event-coming-of-men',
      'event-dagor-bragollach',
      'event-silmaril-taken',
      'event-nirnaeth',
      'event-fall-of-nargothrond',
      'event-ruin-of-doriath',
      'event-fall-of-gondolin',
      'event-voyage-of-earendil',
      'event-war-of-wrath',
    ],
    sources: [
      {
        book: 'silmarillion',
        section: 'Квента Сильмариліон, розд. 24 «Про плавання Еаренділа і Війну Гніву»',
      },
    ],
  },
  {
    slug: 'second-age',
    eraId: 'SA',
    name: NAMES['second-age'],
    summary: 'Розквіт і загибель Нуменору, викування Перснів Влади та Останній Союз проти Саурона.',
    retelling:
      'У Другій епосі едайн на чолі з [[elros|Елросом]] отримали острів Нуменор, а в Середзем\u2019ї ельфи-ковалі під проводом [[celebrimbor|Келебрімбора]] створили Персні Влади, після чого [[sauron]] таємно викував [[one-ring|Єдиний Перстень]]. Наприкінці епохи Нуменор загинув у морі, а вцілілі Вірні на чолі з [[elendil|Еленділом]] заснували Арнор і Ґондор та разом з ельфами [[gil-galad|Ґіл-ґалада]] здолали [[sauron|Саурона]] у Війні Останнього Союзу.',
    keyEvents: [
      'event-numenor-settled',
      'event-three-rings',
      'event-ring-forged',
      'event-eregion-falls',
      'event-sauron-captive',
      'event-downfall',
      'event-realms-in-exile',
      'event-last-alliance',
    ],
    sources: [
      { book: 'silmarillion', section: 'Акаллабет; Про Персні Влади і Третю епоху' },
      { book: 'lotr-appendices', section: 'Додаток Б «Літопис літ (Друга епоха)»' },
    ],
  },
  {
    slug: 'third-age',
    eraId: 'TA',
    name: NAMES['third-age'],
    summary:
      'Доба занепаду ельфійських володінь, боротьби Ґондору й Арнору з тінню Саурона та Війни Персня.',
    retelling:
      'Третя епоха тривала 3021 рік — від повалення [[sauron|Саурона]] Останнім Союзом до відплиття Хранителів Перснів із [[grey-havens|Сірих Гаваней]]. На її початку [[isildur]] загинув на [[gladden-fields-vale|Ірисних полях]], і [[one-ring|Єдиний Перстень]] на тисячоліття зник у водах Андуїну. Північне королівство Арнор розпалося й впало у війнах із [[witch-king|Королем-чарівником Анґмара]], а Ґондор стримував натиск ворогів зі сходу й півдня, доки у 2510 році союз із [[eorl|Еорлом Юним]] не породив Роган. У 3018–3019 роках похід [[frodo|Фродо Торбина]] завершився знищенням [[one-ring|Єдиного Персня]] в [[orodruin|Ородруїні]], падінням [[sauron|Саурона]] та відновленням Возз\u2019єднаного королівства під скіпетром [[aragorn|Араґорна II]].',
    keyEvents: [
      'event-gladden-fields',
      'event-istari-arrival',
      'event-shire-founding',
      'event-fall-of-angmar',
      'event-loss-of-earnur',
      'event-oath-of-eorl',
      'event-quest-of-erebor',
      'event-council-of-elrond',
      'event-ring-destroyed',
      'event-coronation-elessar',
      'event-grey-havens-departure',
    ],
    sources: [
      { book: 'lotr-appendices', section: 'Додаток Б «Літопис літ (Третя епоха)»' },
      { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' },
    ],
  },
  {
    slug: 'fourth-age',
    eraId: 'FO',
    name: NAMES['fourth-age'],
    summary:
      'Доба Панування Людей, відновлення Арнору й Ґондору та відхід останніх ельфів на Захід.',
    retelling:
      'Після відплиття [[elrond|Елронда]], [[galadriel|Ґаладріель]], [[gandalf|Ґандальфа]], [[bilbo|Більбо]] та [[frodo|Фродо]] почалася Четверта епоха — доба людей. Під владою короля [[aragorn|Елессара]] та його союзника [[eomer|Еомера]] Середзем\u2019я пережило тривалий мир, [[osgiliath|Осґіліат]] і північні землі було відбудовано, а [[shire|Гобітанія]] дістала королівський привілей недоторканності.',
    keyEvents: [],
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б «Головні події Четвертої епохи»' }],
  },
];

const bySlug = new Map(ERA_ENTRIES.map((e) => [e.slug, e]));

export function eraEntryBySlug(slug: string): EraEntry | undefined {
  return bySlug.get(slug);
}
