import { NAMES } from '@shared/config';
import type { ArdaDate, EraId } from '@shared/lib';
import type { ChronicleEvent } from '../model/event.types';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });

export const EVENTS: readonly ChronicleEvent[] = [
  {
    slug: 'event-gladden-fields',
    name: NAMES['event-gladden-fields'],
    date: at('TA', 2),
    placeSlug: 'gladden-fields-vale',
    summary:
      'Загін [[isildur|Ісілдура]] потрапив у засідку орків на [[gladden-fields-vale|Ірисних полях]]; король загинув, а [[one-ring|Єдиний Перстень]] зник в Андуїні.',
    figures: ['isildur'],
    artifacts: ['one-ring', 'narsil-anduril'],
    battleSlug: 'gladden-fields',
    sources: [{ book: 'unfinished-tales', section: 'Част. III, розд. 1 «Лихо на Ірисних полях»' }],
  },
  {
    slug: 'event-istari-arrival',
    name: NAMES['event-istari-arrival'],
    date: at('TA', 1000),
    placeSlug: 'grey-havens',
    summary:
      'Посланці Валар, серед них [[saruman]] і [[gandalf]], прибули до [[grey-havens|Сірих Гаваней]], щоб підтримати вільні народи проти тіні [[sauron|Саурона]]. Кірдан передав [[gandalf|Ґандальфу]] [[narya|Нар\u2019ю]].',
    figures: ['gandalf', 'saruman'],
    artifacts: ['narya'],
    sources: [
      { book: 'lotr-appendices', section: 'Додаток Б (бл. ТЕ 1000)' },
      { book: 'unfinished-tales', section: 'Част. IV, розд. 2 «Істарі»' },
    ],
  },
  {
    slug: 'event-shire-founding',
    name: NAMES['event-shire-founding'],
    date: at('TA', 1601),
    placeSlug: 'shire',
    summary: 'Гобіти на чолі з Марчо й Бланко перетнули Барандуїн і заснували [[shire|Гобітанію]].',
    figures: [],
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б (ТЕ 1601)' }],
  },
  {
    slug: 'event-fall-of-angmar',
    name: NAMES['event-fall-of-angmar'],
    date: at('TA', 1975),
    placeSlug: 'fornost',
    summary:
      'Військо Ґондору під проводом [[earnur|Еарнура]] разом з ельфами Ліндону й рештками дунедайн знищило царство Анґмар у [[battle-of-fornost|битві при Форності]], вигнавши [[witch-king|Короля-чарівника]] з Півночі.',
    figures: ['earnur', 'witch-king'],
    battleSlug: 'battle-of-fornost',
    sources: [{ book: 'lotr-appendices', section: 'Додаток А, част. I (iv) «Ґондор»' }],
  },
  {
    slug: 'event-loss-of-earnur',
    name: NAMES['event-loss-of-earnur'],
    date: at('TA', 2050),
    placeSlug: 'minas-morgul',
    summary:
      'Король [[earnur]] прийняв виклик [[witch-king|Короля-чарівника]] і поїхав до [[minas-morgul|Мінас-Морґула]], звідки не повернувся; у Ґондорі почалося правління намісників.',
    figures: ['earnur', 'witch-king'],
    sources: [{ book: 'lotr-appendices', section: 'Додаток А, част. I (iv) «Ґондор»' }],
  },
  {
    slug: 'event-oath-of-eorl',
    name: NAMES['event-oath-of-eorl'],
    date: at('TA', 2510),
    placeSlug: 'celebrant-field',
    summary:
      'Після перемоги в [[celebrant|битві на Полі Келебрант]] намісник Кіріон подарував [[eorl|Еорлу Юному]] Каленардон, і вони склали вічну клятву союзу між Ґондором і Роганом.',
    figures: ['eorl'],
    battleSlug: 'celebrant',
    sources: [{ book: 'unfinished-tales', section: 'Част. III, розд. 2 «Кіріон і Еорл»' }],
  },
  {
    slug: 'event-quest-of-erebor',
    name: NAMES['event-quest-of-erebor'],
    date: at('TA', 2941),
    placeSlug: 'erebor',
    summary:
      'Загін [[thorin|Торіна Дубощита]] разом із [[bilbo|Більбо]] та за підтримки [[gandalf|Ґандальфа]] повернув [[erebor|Еребор]]; [[bilbo]] знайшов [[one-ring|Єдиний Перстень]], [[bard]] убив Смоґа, а похід завершився [[five-armies|битвою П\u2019яти воїнств]].',
    figures: ['thorin', 'bilbo', 'gandalf', 'bard', 'dain', 'gollum'],
    artifacts: ['one-ring', 'sting', 'mithril-coat', 'arkenstone'],
    battleSlug: 'five-armies',
    sources: [{ book: 'hobbit', section: 'Розд. 1–18' }],
  },
  {
    slug: 'event-council-of-elrond',
    name: NAMES['event-council-of-elrond'],
    date: at('TA', 3018),
    placeSlug: 'rivendell',
    summary:
      '25 жовтня в [[rivendell|Рівенделі]] представники вільних народів вирішили знищити [[one-ring|Єдиний Перстень]] у вогні [[orodruin|Ородруїну]]; [[frodo]] зголосився понести його.',
    figures: [
      'elrond',
      'gandalf',
      'frodo',
      'bilbo',
      'aragorn',
      'boromir',
      'legolas',
      'gimli',
      'sam',
    ],
    artifacts: ['one-ring', 'narsil-anduril'],
    sources: [{ book: 'lotr-fotr', section: 'кн. II, розд. 2 «Рада в Елронда»' }],
  },
  {
    slug: 'event-ring-destroyed',
    name: NAMES['event-ring-destroyed'],
    date: at('TA', 3019),
    placeSlug: 'orodruin',
    summary:
      '25 березня на краю Тріщини Долі [[gollum]] відкусив [[one-ring|Перстень]] у [[frodo|Фродо]] й упав у вогонь [[orodruin|Ородруїну]], поклавши край владі [[sauron|Саурона]].',
    figures: ['frodo', 'sam', 'gollum', 'sauron'],
    artifacts: ['one-ring'],
    battleSlug: 'morannon',
    sources: [{ book: 'lotr-rotk', section: 'кн. VI, розд. 3 «Судна гора»' }],
  },
  {
    slug: 'event-coronation-elessar',
    name: NAMES['event-coronation-elessar'],
    date: at('TA', 3019),
    placeSlug: 'minas-tirith',
    summary:
      '1 травня перед брамою [[minas-tirith|Мінас-Тіріта]] [[gandalf]] поклав крилату корону Ґондору на чоло [[aragorn|Араґорна II]], відновивши Возз\u2019єднане королівство Арнору й Ґондору.',
    figures: [
      'aragorn',
      'gandalf',
      'faramir',
      'frodo',
      'sam',
      'merry',
      'pippin',
      'eomer',
      'legolas',
      'gimli',
    ],
    artifacts: ['narsil-anduril', 'elessar'],
    sources: [{ book: 'lotr-rotk', section: 'кн. VI, розд. 5 «Намісник і король»' }],
  },
  {
    slug: 'event-grey-havens-departure',
    name: NAMES['event-grey-havens-departure'],
    date: at('TA', 3021),
    placeSlug: 'grey-havens',
    summary:
      '29 вересня [[elrond]], [[galadriel]], [[gandalf]], [[bilbo]] та [[frodo]] відпливли із [[grey-havens|Сірих Гаваней]] за Море, завершивши [[third-age|Третю епоху]].',
    figures: ['elrond', 'galadriel', 'gandalf', 'bilbo', 'frodo', 'sam', 'merry', 'pippin'],
    artifacts: ['narya'],
    sources: [{ book: 'lotr-rotk', section: 'кн. VI, розд. 9 «Сірі Гавані»' }],
  },
];

const bySlug = new Map(EVENTS.map((e) => [e.slug, e]));

export function eventBySlug(slug: string): ChronicleEvent | undefined {
  return bySlug.get(slug);
}
