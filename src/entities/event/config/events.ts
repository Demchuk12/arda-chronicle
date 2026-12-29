import { NAMES } from '@shared/config';
import type { ArdaDate, EraId } from '@shared/lib';
import type { ChronicleEvent } from '../model/event.types';
import { BEFORE_THE_SUN_EVENTS } from './before-the-sun';
import { FIRST_AGE_EVENTS } from './first-age';
import { FOURTH_AGE_EVENTS } from './fourth-age';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });

const secondAgeSource = {
  book: 'lotr-appendices',
  section: 'Додаток Б «Літопис літ (Друга епоха)»',
} as const;

export const EVENTS: readonly ChronicleEvent[] = [
  ...BEFORE_THE_SUN_EVENTS,
  ...FIRST_AGE_EVENTS,
  {
    slug: 'event-lindon-founded',
    name: NAMES['event-lindon-founded'],
    date: at('SA', 1),
    placeSlug: 'grey-havens',
    summary:
      'На берегах затоки Лун ельфи заснували [[grey-havens|Сірі Гавані]]. Їхнім володарем став [[cirdan]]. [[gil-galad]] мешкав на північ від Луну й правив усім Ліндоном як Верховний король.',
    figures: ['cirdan', 'gil-galad'],
    sources: [secondAgeSource, { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' }],
  },
  {
    slug: 'event-numenor-settled',
    name: NAMES['event-numenor-settled'],
    date: at('SA', 32),
    summary:
      'За зорею Еаренділа едайн перепливли Велике море й оселилися на острові між Аманом і Середзем’ям. Першим королем Нуменору став [[elros|Елрос]].',
    figures: ['elros'],
    sources: [secondAgeSource, { book: 'silmarillion', section: 'Акаллабет' }],
  },
  {
    slug: 'event-numenoreans-mithlond',
    name: NAMES['event-numenoreans-mithlond'],
    date: at('SA', 600),
    placeSlug: 'grey-havens',
    summary:
      'Корабель Ентулессе під проводом Веантура прибув до [[grey-havens|Мітлонду]]. Це перше засвідчене плавання нуменорців до Середзем’я, що відновило їхній зв’язок з ельфами.',
    figures: [],
    sources: [
      secondAgeSource,
      { book: 'unfinished-tales', section: 'Част. II, розд. 1 «Опис острова Нуменор»' },
    ],
  },
  {
    slug: 'event-eregion-founded',
    name: NAMES['event-eregion-founded'],
    date: at('SA', 750),
    placeSlug: 'ost-in-edhil',
    summary:
      'Близько цього року нолдори заснували Ереґіон на захід від Мглистих гір. Між майстрами [[ost-in-edhil|Ост-ін-Еділа]] й гномами сусідньої [[moria|Морії]] зав’язалася дружба.',
    figures: [],
    sources: [
      secondAgeSource,
      { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' },
      { book: 'unfinished-tales', section: 'Част. II, розд. 4 «Історія Ґаладріель і Келеборна»' },
    ],
  },
  {
    slug: 'event-barad-dur-begun',
    name: NAMES['event-barad-dur-begun'],
    date: at('SA', 1000),
    placeSlug: 'barad-dur',
    summary:
      'Стривожений могутністю нуменорців, [[sauron]] близько цього року обрав Мордор своєю твердинею й розпочав будівництво [[barad-dur|Барад-дура]].',
    figures: ['sauron'],
    sources: [secondAgeSource],
  },
  {
    slug: 'event-annatar',
    name: NAMES['event-annatar'],
    date: at('SA', 1200),
    placeSlug: 'ost-in-edhil',
    summary:
      'Близько цього року [[sauron]] під іменем Аннатара, Володаря Дарів, запропонував ельфам свої знання. [[gil-galad]] та [[elrond]] не впустили його до Ліндону, але ковалі [[ost-in-edhil|Ереґіону]] дослухалися до нього.',
    figures: ['sauron', 'gil-galad', 'elrond'],
    sources: [secondAgeSource, { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' }],
  },
  {
    slug: 'event-three-rings',
    name: NAMES['event-three-rings'],
    date: at('SA', 1590),
    placeSlug: 'ost-in-edhil',
    summary:
      'Близько цього року [[celebrimbor]] завершив роботу над Трьома Перснями. [[narya|Нар’ю]], [[nenya|Ненью]] та [[vilya|Вілью]] він викував сам, і рука [[sauron|Саурона]] їх не торкалася.',
    figures: ['celebrimbor', 'sauron'],
    artifacts: ['narya', 'nenya', 'vilya'],
    sources: [secondAgeSource, { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' }],
  },
  {
    slug: 'event-ring-forged',
    name: NAMES['event-ring-forged'],
    date: at('SA', 1600),
    summary:
      'Близько цього року [[sauron]] викував [[one-ring|Єдиний Перстень]] у вогні [[orodruin|Ородруїну]]. Коли він надягнув його, ельфи збагнули задум Володаря Мордору й зняли свої персні.',
    figures: ['sauron'],
    artifacts: ['one-ring'],
    placeSlug: 'orodruin',
    sources: [secondAgeSource, { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' }],
  },
  {
    slug: 'event-eregion-falls',
    name: NAMES['event-eregion-falls'],
    date: at('SA', 1697),
    summary:
      'Військо [[sauron|Саурона]] спустошило Ереґіон. [[celebrimbor]] загинув, а [[elrond]] відступив на північ і заснував [[rivendell|Рівендел]].',
    figures: ['sauron', 'celebrimbor', 'elrond'],
    placeSlug: 'ost-in-edhil',
    battleSlug: 'sack-of-eregion',
    sources: [secondAgeSource],
  },
  {
    slug: 'event-nazgul-appear',
    name: NAMES['event-nazgul-appear'],
    date: at('SA', 2251),
    summary:
      'Близько цього року вперше з’явилися назґули. Дев’ятеро людей, що прийняли від [[sauron|Саурона]] [[nine-rings|Персні Влади]], стали невидимими й підкорилися волі господаря [[one-ring|Єдиного Персня]].',
    figures: ['sauron', 'witch-king'],
    artifacts: ['nine-rings', 'one-ring'],
    sources: [secondAgeSource, { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' }],
  },
  {
    slug: 'event-umbar-stronghold',
    name: NAMES['event-umbar-stronghold'],
    date: at('SA', 2280),
    placeSlug: 'umbar',
    summary:
      'Нуменорці перетворили [[umbar|Умбар]] на велику морську твердиню в природно захищеній [[bay-of-umbar|затоці]].',
    figures: [],
    sources: [secondAgeSource],
  },
  {
    slug: 'event-pelargir-built',
    name: NAMES['event-pelargir-built'],
    date: at('SA', 2350),
    placeSlug: 'pelargir',
    summary:
      'Нуменорці збудували [[pelargir|Пеларґір]] у нижній течії Андуїну. Місто стало головною гаванню Вірних, які зберігали дружбу з ельфами.',
    figures: [],
    sources: [secondAgeSource],
  },
  {
    slug: 'event-sauron-captive',
    name: NAMES['event-sauron-captive'],
    date: at('SA', 3262),
    placeSlug: 'umbar',
    summary:
      'Через рік після висадки в [[umbar|Умбарі]] [[ar-pharazon]] повіз [[sauron|Саурона]] бранцем до Нуменору. В [[armenelos|Арменелосі]] бранець невдовзі став найближчим радником короля.',
    figures: ['ar-pharazon', 'sauron'],
    sources: [secondAgeSource, { book: 'silmarillion', section: 'Акаллабет' }],
  },
  {
    slug: 'event-downfall',
    name: NAMES['event-downfall'],
    date: at('SA', 3319),
    summary:
      '[[ar-pharazon|Ар-Фаразон]] висадив військо на берегах Аману. Нуменор поглинуло море, а Аман і Тол Ерессеа опинилися поза межами світу, досяжного для смертних. Кораблі Вірних буря винесла до Середзем’я.',
    figures: ['ar-pharazon', 'tar-miriel', 'elendil', 'isildur', 'anarion', 'sauron'],
    sources: [secondAgeSource, { book: 'silmarillion', section: 'Акаллабет' }],
  },
  {
    slug: 'event-realms-in-exile',
    name: NAMES['event-realms-in-exile'],
    date: at('SA', 3320),
    summary:
      '[[elendil]] заснував Арнор на півночі. На півдні його сини [[isildur]] та [[anarion]] правили Ґондором зі спільної столиці в [[osgiliath|Осґіліаті]]. Верховним королем обох держав був Еленділ.',
    figures: ['elendil', 'isildur', 'anarion'],
    placeSlug: 'osgiliath',
    sources: [
      secondAgeSource,
      { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' },
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (iv) «Ґондор і спадкоємці Анаріона»',
      },
    ],
  },
  {
    slug: 'event-minas-ithil-taken',
    name: NAMES['event-minas-ithil-taken'],
    date: at('SA', 3429),
    placeSlug: 'minas-morgul',
    summary:
      '[[sauron]] захопив [[minas-morgul|Мінас-Ітіл]] і спалив Біле Дерево. [[isildur]] урятував саджанець і відплив на північ до [[elendil|Еленділа]], а [[anarion]] утримав [[osgiliath|Осґіліат]] і Мінас-Анор.',
    figures: ['sauron', 'isildur', 'elendil', 'anarion'],
    sources: [secondAgeSource, { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' }],
  },
  {
    slug: 'event-alliance-formed',
    name: NAMES['event-alliance-formed'],
    date: at('SA', 3430),
    summary:
      '[[gil-galad]] та [[elendil]] уклали Останній Союз ельфів і людей проти [[sauron|Саурона]]. Наступного року їхні війська рушили до [[rivendell|Рівендела]], де готувалися до походу на Мордор.',
    figures: ['gil-galad', 'elendil', 'sauron'],
    sources: [secondAgeSource, { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' }],
  },
  {
    slug: 'event-last-alliance',
    name: NAMES['event-last-alliance'],
    date: at('SA', 3441),
    summary:
      'У бою із [[sauron|Сауроном]] загинули [[gil-galad]] та [[elendil]]. [[isildur]] уламком [[narsil-anduril|Нарсіла]] відтяв [[one-ring|Єдиний Перстень]] від руки поваленого ворога.',
    figures: ['gil-galad', 'elendil', 'isildur', 'sauron'],
    artifacts: ['one-ring', 'narsil-anduril'],
    placeSlug: 'orodruin',
    battleSlug: 'siege-of-barad-dur',
    sources: [secondAgeSource, { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' }],
  },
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
    slug: 'event-arnor-division',
    name: NAMES['event-arnor-division'],
    date: at('TA', 861),
    placeSlug: 'arnor',
    summary:
      'Після смерті короля Еарендура його сини розділили [[arnor|Арнор]] між трьома державами: [[arthedain|Артедайном]], [[cardolan|Кардоланом]] і [[rhudaur|Рудауром]].',
    figures: [],
    sources: [
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (iii) «Еріадор, Арнор і спадкоємці Ісілдура»',
      },
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 861)' },
    ],
  },
  {
    slug: 'event-umbar-conquest',
    name: NAMES['event-umbar-conquest'],
    date: at('TA', 933),
    placeSlug: 'umbar',
    summary:
      'Після відбудови [[pelargir|Пеларґіра]] король-мореплавець Еарніл I заволодів [[umbar|Умбаром]], що став гаванню Ґондору.',
    figures: [],
    sources: [
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 933)' },
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (iv) «Gondor and the Heirs of Anárion»',
      },
    ],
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
    slug: 'event-shadow-greenwood',
    name: NAMES['event-shadow-greenwood'],
    date: at('TA', 1050),
    placeSlug: 'dol-guldur',
    summary:
      'Близько цього року тінь поширилася із південно-західного краю [[mirkwood|Зеленолісся]]. Ліс стали називати Лихоліссям; точний рік спорудження твердині не відомий.',
    figures: [],
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б (ТЕ 1050)' }],
  },
  {
    slug: 'event-wise-dol-guldur',
    name: NAMES['event-wise-dol-guldur'],
    date: at('TA', 1100),
    placeSlug: 'dol-guldur',
    summary:
      'Мудрі довідалися про лиху силу, що оселилася у [[dol-guldur|Дол Ґулдурі]], й гадали, що це один із назґулів. Ім’я Саурона тоді лишалося невідомим.',
    figures: [],
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б (ТЕ 1100)' }],
  },
  {
    slug: 'event-rise-of-angmar',
    name: NAMES['event-rise-of-angmar'],
    date: at('TA', 1300),
    placeSlug: 'angmar',
    summary:
      'Близько цього року [[witch-king|Король-чарівник]] заснував державу [[angmar|Анґмар]] на півночі, щоб покласти край державам спадкоємців Ісілдура.',
    figures: ['witch-king'],
    sources: [
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (iii) «Еріадор, Арнор і спадкоємці Ісілдура»',
      },
      { book: 'lotr-appendices', section: 'Додаток Б (бл. ТЕ 1300)' },
    ],
  },
  {
    slug: 'event-fall-of-amon-sul',
    name: NAMES['event-fall-of-amon-sul'],
    date: at('TA', 1409),
    placeSlug: 'weathertop',
    summary:
      'Військо [[angmar|Анґмара]] спалило вежу [[weathertop|Амон-Сул]]. Король Арвелег I та останній князь [[cardolan|Кардолану]] загинули; палантір вежі вдалося врятувати й доправити до [[fornost|Форноста]].',
    figures: ['witch-king'],
    sources: [
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (iii) «Еріадор, Арнор і спадкоємці Ісілдура»',
      },
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 1409)' },
    ],
  },
  {
    slug: 'event-castamir-heirs-umbar',
    name: NAMES['event-castamir-heirs-umbar'],
    date: at('TA', 1448),
    placeSlug: 'umbar',
    summary:
      'Після поразки Кастаміра його сини та їхні прихильники залишили [[pelargir|Пеларґір]] і відпливли до [[umbar|Умбару]]. Гавань відійшла від Ґондору й стала осередком його морських супротивників.',
    figures: [],
    sources: [
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 1448)' },
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (iv) «Gondor and the Heirs of Anárion»',
      },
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
    slug: 'event-fall-of-fornost',
    name: NAMES['event-fall-of-fornost'],
    date: at('TA', 1974),
    placeSlug: 'fornost',
    summary:
      '[[witch-king|Король-чарівник]] захопив [[fornost|Форност]]. Арведуї, останній король [[arthedain|Артедайну]], був змушений відступити на північ до Форохелю.',
    figures: ['witch-king'],
    sources: [
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (iii) «Еріадор, Арнор і спадкоємці Ісілдура»',
      },
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 1974)' },
    ],
  },
  {
    slug: 'event-fleet-lindon',
    name: NAMES['event-fleet-lindon'],
    date: at('TA', 1975),
    placeSlug: 'grey-havens',
    summary:
      'Флот Ґондору на чолі з [[earnur|Еарнуром]] прийшов до [[gulf-of-lune|затоки Лун]] на допомогу Північному королівству. Кораблі зайняли не тільки [[grey-havens|Мітлонд]], а й [[forlond|Форлонд]] та [[harlond-lindon|Гарлонд]].',
    figures: ['earnur'],
    sources: [
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (iv) «Gondor and the Heirs of Anárion»',
      },
    ],
  },
  {
    slug: 'event-fall-of-angmar',
    name: NAMES['event-fall-of-angmar'],
    date: at('TA', 1975),
    placeSlug: 'fornost',
    summary:
      'Військо Ґондору під проводом [[earnur|Еарнура]] разом з ельфами Ліндону й рештками дунедайн знищило царство [[angmar|Анґмар]] у [[battle-of-fornost|битві при Форності]], вигнавши [[witch-king|Короля-чарівника]] з Півночі.',
    figures: ['earnur', 'witch-king'],
    battleSlug: 'battle-of-fornost',
    sources: [{ book: 'lotr-appendices', section: 'Додаток А, част. I (iv) «Ґондор»' }],
  },
  {
    slug: 'event-amroth-departs',
    name: NAMES['event-amroth-departs'],
    date: at('TA', 1981),
    placeSlug: 'lorien',
    summary:
      'Після пробудження Балроґа та падіння Морії Амрот і Німродель покинули Лорієн. Вони розлучилися на шляху до морського узбережжя, Амрот загинув. Згодом Ґаладріель і Келеборн перебрали опіку над Галадрім.',
    figures: ['galadriel'],
    sources: [
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 1981)' },
      { book: 'unfinished-tales', section: 'Част. II, розд. 4 «Історія Ґаладріель і Келеборна»' },
    ],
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
    slug: 'event-watchful-peace',
    name: NAMES['event-watchful-peace'],
    date: at('TA', 2063),
    placeSlug: 'dol-guldur',
    summary:
      '[[gandalf|Ґандальф]] вирушив до Дол Ґулдуру, але Некромант утік на схід. Почався Пильний мир; точний стан покинутої твердині не описано.',
    figures: ['gandalf', 'sauron'],
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б (ТЕ 2063)' }],
  },
  {
    slug: 'event-watchful-peace-end',
    name: NAMES['event-watchful-peace-end'],
    date: at('TA', 2460),
    placeSlug: 'dol-guldur',
    summary: '[[sauron|Саурон]] повернувся з більшою силою до Дол Ґулдуру. Пильний мир закінчився.',
    figures: ['sauron'],
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б (ТЕ 2460)' }],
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
    slug: 'event-saruman-isengard',
    name: NAMES['event-saruman-isengard'],
    date: at('TA', 2759),
    placeSlug: 'isengard',
    summary:
      'Після вигнання дунлендинґів з [[isengard|Анґреноста]] Фреалафом намісник Берен доручив [[saruman|Саруманові]] нагляд за фортецею та передав йому ключі від Ортанка. Саруман оселився у вежі; точний час наступних перетворень долини невідомий.',
    figures: ['saruman'],
    sources: [{ book: 'lotr-appendices', section: 'Додатки А і Б (ТЕ 2759)' }],
  },
  {
    slug: 'event-smaug-dale',
    name: NAMES['event-smaug-dale'],
    date: at('TA', 2770),
    placeSlug: 'dale',
    summary:
      'Смоґ захопив [[erebor|Еребор]] і знищив [[dale|Дол]]. Ґноми та люди залишили спустошену долину, а Смоґ заволодів скарбами Підгірного королівства.',
    figures: [],
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б (ТЕ 2770)' }],
  },
  {
    slug: 'event-gandalf-dol-guldur',
    name: NAMES['event-gandalf-dol-guldur'],
    date: at('TA', 2850),
    placeSlug: 'dol-guldur',
    summary:
      'Ґандальф знову проник до [[dol-guldur|Дол Ґулдуру]], викрив Некроманта як Саурона та отримав від помираючого Траїна мапу й ключ Еребору.',
    figures: ['gandalf', 'sauron'],
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б (ТЕ 2850)' }],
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
    slug: 'event-smaug-esgaroth',
    name: NAMES['event-smaug-esgaroth'],
    date: at('TA', 2941),
    placeSlug: 'esgaroth',
    summary:
      'Смоґ спалив дерев’яне місто [[esgaroth|Есґарот]]. [[bard|Бард]] убив дракона, чиє тіло впало у воду; вцілілі мешканці зібралися на березі. Нове місто згодом постало далі на північ.',
    figures: ['bard'],
    sources: [{ book: 'hobbit', section: 'Розд. 14 «Fire and Water»' }],
  },
  {
    slug: 'event-white-council-dol-guldur',
    name: NAMES['event-white-council-dol-guldur'],
    date: at('TA', 2941),
    placeSlug: 'dol-guldur',
    summary:
      'Біла Рада напала на Дол Ґулдур, але Саурон, завчасно підготувавшись, залишив твердиню й згодом повернувся до Мордору.',
    figures: ['gandalf', 'saruman', 'sauron'],
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б (ТЕ 2941)' }],
  },
  {
    slug: 'event-dale-rebuilt',
    name: NAMES['event-dale-rebuilt'],
    date: at('TA', 2944),
    placeSlug: 'dale',
    summary:
      '[[bard|Бард]] відбудував [[dale|Дол]] і став його королем. Відродження землеробства, ремесел і торгівлі з [[erebor|Еребором]] поклало край тривалому спустошенню долини.',
    figures: ['bard'],
    sources: [
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 2944)' },
      { book: 'hobbit', section: 'Розд. 19 «The Last Stage»' },
    ],
  },
  {
    slug: 'event-nazgul-dol-guldur',
    name: NAMES['event-nazgul-dol-guldur'],
    date: at('TA', 2951),
    placeSlug: 'dol-guldur',
    summary:
      'Саурон відрядив трьох назґулів до [[dol-guldur|Дол Ґулдуру]]. У пізні роки Третьої епохи фортеця знову стала джерелом загрози.',
    figures: ['sauron'],
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б (ТЕ 2951)' }],
  },
  {
    slug: 'event-isengard-fortified',
    name: NAMES['event-isengard-fortified'],
    date: at('TA', 2953),
    placeSlug: 'isengard',
    summary:
      'Після останнього засідання Білої Ради [[saruman]] відступив до [[isengard|Ізенґарда]] та почав його укріплювати як власну твердиню. Згодом гаї поступилися місцем шахтам і кузням; повний пізній стан відомий з описів 3018–3019 років, а не з точного плану 2953 року.',
    figures: ['saruman'],
    sources: [
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 2953)' },
      { book: 'lotr-fotr', section: 'кн. II, розд. 2 «Рада в Елронда»' },
      { book: 'lotr-tt', section: 'кн. III, розд. 8 «Дорога до Ізенґарда»' },
    ],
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
    slug: 'event-fellowship-lorien',
    name: NAMES['event-fellowship-lorien'],
    date: at('TA', 3019),
    placeSlug: 'lorien',
    summary:
      '15 січня Братство залишило Морію й дісталося Німродель. 17 січня мандрівники побували на Керін-Амроті, а ввечері прийшли до Карас-Ґаладона. 16 лютого вони покинули ліс човнами, маючи підтримку й дари Володарки.',
    figures: ['frodo', 'sam', 'aragorn', 'galadriel'],
    sources: [
      { book: 'lotr-appendices', section: 'Додаток Б (15–17 січня, 16 лютого, ТЕ 3019)' },
      { book: 'lotr-fotr', section: 'Кн. II, розд. 6–8' },
    ],
  },
  {
    slug: 'event-breaking-fellowship',
    name: NAMES['event-breaking-fellowship'],
    date: at('TA', 3019),
    placeSlug: 'parth-galen',
    summary:
      '26 лютого біля [[amon-hen|Амон Гену]] [[boromir|Боромир]] піддався спокусі Персня. [[frodo|Фродо]] вирішив рушити до Мордору, і [[sam|Сем]] поплив із ним до [[amon-lhaw|Амон Лаву]]. Орки полонили [[merry|Мері]] й [[pippin|Піпіна]], Боромир загинув, захищаючи їх. [[aragorn|Араґорн]], [[legolas|Леґолас]] та [[gimli|Ґімлі]] відпустили його поховальний човен до [[rauros|Рауросу]] й рушили слідом за полоненими.',
    figures: ['frodo', 'sam', 'boromir', 'merry', 'pippin', 'aragorn', 'legolas', 'gimli'],
    artifacts: ['one-ring', 'horn-of-boromir'],
    sources: [
      { book: 'lotr-fotr', section: 'кн. II, розд. 10 «The Breaking of the Fellowship»' },
      { book: 'lotr-tt', section: 'кн. III, розд. 1 «Відхід Боромира»' },
      { book: 'lotr-appendices', section: 'Додаток Б (26 лютого, ТЕ 3019)' },
    ],
  },
  {
    slug: 'event-entmoot',
    name: NAMES['event-entmoot'],
    date: at('TA', 3019),
    placeSlug: 'derndingle',
    summary:
      'Після зустрічі з Деревобородом Мері й Піпін побували на раді ентів у Дерндінґлі. Енти розпочали засідання 30 лютого (за календарем Гобітанії), а 2 березня вирішили йти на Ізенґард.',
    figures: ['merry', 'pippin'],
    sources: [
      { book: 'lotr-appendices', section: 'Додаток Б (29–30 лютого, 2 березня, ТЕ 3019)' },
      { book: 'lotr-tt', section: 'Кн. III, розд. 4 «Деревобород»' },
    ],
  },
  {
    slug: 'event-ent-march-isengard',
    name: NAMES['event-ent-march-isengard'],
    date: at('TA', 3019),
    placeSlug: 'isengard',
    summary:
      'У ніч на 3 березня енти на чолі з Деревобородом, разом із [[merry|Мері]] та [[pippin|Піпіном]], рушили на [[isengard|Ізенґард]], зруйнували браму та частини кам’яного кільця, а водою Ізену затопили шахти. Неприступна чорна вежа встояла, і [[saruman|Саруман]] залишився в ній. 5 березня [[gandalf|Ґандальф]] прибув до Ортанка.',
    figures: ['saruman', 'merry', 'pippin', 'gandalf'],
    sources: [
      { book: 'lotr-tt', section: 'кн. III, розд. 9–10 «Уламки й рештки», «Голос Сарумана»' },
      { book: 'lotr-appendices', section: 'Додаток Б (2–5 березня ТЕ 3019)' },
    ],
  },
  {
    slug: 'event-entwash-wold',
    name: NAMES['event-entwash-wold'],
    date: at('TA', 3019),
    placeSlug: 'wold',
    summary:
      '11 березня орки вторглися до східного Рогану з півночі. 12 березня енти розбили їх у Волді, не даючи пройти до решти Рогану.',
    figures: [],
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б (11–12 березня, ТЕ 3019)' }],
  },
  {
    slug: 'event-assaults-lorien',
    name: NAMES['event-assaults-lorien'],
    date: at('TA', 3019),
    placeSlug: 'lorien',
    summary:
      '11, 15 та 22 березня сили Дол Ґулдуру тричі нападали на Лорієн. Узлісся зазнали значних пошкоджень, але захист Галадрім і сила Ґаладріель не дали ворогам захопити край.',
    figures: ['galadriel'],
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б (11, 15, 22 березня, ТЕ 3019)' }],
  },
  {
    slug: 'event-pelargir-fleet',
    name: NAMES['event-pelargir-fleet'],
    date: at('TA', 3019),
    placeSlug: 'pelargir',
    summary:
      '13 березня [[aragorn|Араґорн]] захопив кораблі корсарів [[umbar|Умбару]] в [[pelargir|Пеларґірі]] й звільнив Мертвих від присяги. На цих кораблях 15 березня він прибув до [[harlond-gondor|Гарлонду]], на допомогу Ґондору.',
    figures: ['aragorn', 'legolas', 'gimli'],
    sources: [
      { book: 'lotr-appendices', section: 'Додаток Б (13–15 березня ТЕ 3019)' },
      { book: 'lotr-rotk', section: 'кн. V, розд. 9 «Остання нарада»' },
    ],
  },
  {
    slug: 'event-battle-under-trees',
    name: NAMES['event-battle-under-trees'],
    date: at('TA', 3019),
    placeSlug: 'woodland-realm',
    summary:
      '15 березня сили Дол Ґулдуру напали на Лісове королівство. Після тривалої битви під деревами й пожеж у лісі Трандуїл здобув перемогу.',
    figures: [],
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б (ТЕ 3019)' }],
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
    slug: 'event-fall-dol-guldur',
    name: NAMES['event-fall-dol-guldur'],
    date: at('TA', 3019),
    placeSlug: 'dol-guldur',
    summary:
      '28 березня Келеборн переправився з військом через Андуїн і розпочав напад. Ґаладріель повалила мури й відкрила підземелля, а ліс очистили. Точний день завершення невідомий.',
    figures: ['galadriel'],
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б (ТЕ 3019)' }],
  },
  {
    slug: 'event-eryn-lasgalen',
    name: NAMES['event-eryn-lasgalen'],
    date: at('TA', 3019),
    placeSlug: 'mirkwood',
    summary:
      '6 квітня Келеборн і Трандуїл зустрілися посеред очищеного лісу та назвали його Ерін-Ласґален. Північ до Емін-Дуїр лишилася Трандуїлові, південь нижче Вузини дістався Східному Лорієну, а середина — беорнінґам і лісовикам.',
    figures: [],
    sources: [{ book: 'lotr-appendices', section: 'Додаток Б (ТЕ 3019)' }],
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
    slug: 'event-treegarth-of-orthanc',
    name: NAMES['event-treegarth-of-orthanc'],
    date: at('TA', 3019),
    placeSlug: 'isengard',
    summary:
      '22 серпня подорожні повернулися до [[isengard|Ізенґарда]] й побачили відроджену долину: замість кільця та кузень виросли дерева й сади, а біля незруйнованої вежі з’явилося озеро. Король [[aragorn|Елессар]] отримав ключі від Ортанка і передав навколишні землі під опіку ентів.',
    figures: ['aragorn', 'gandalf', 'merry', 'pippin'],
    sources: [
      { book: 'lotr-rotk', section: 'кн. VI, розд. 6 «Численні прощання»' },
      { book: 'lotr-appendices', section: 'Додаток Б (22 серпня ТЕ 3019)' },
    ],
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
  ...FOURTH_AGE_EVENTS,
];

const bySlug = new Map(EVENTS.map((e) => [e.slug, e]));

export function eventBySlug(slug: string): ChronicleEvent | undefined {
  return bySlug.get(slug);
}
