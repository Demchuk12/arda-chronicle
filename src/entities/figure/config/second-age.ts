import { NAMES } from '@shared/config';
import type { ArdaDate, EraId } from '@shared/lib';
import type { Figure } from '../model/figure.types';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });

const secondAgeTale = {
  book: 'lotr-appendices',
  section: 'Додаток Б «Літопис літ (Друга епоха)»',
} as const;
const numenorKings = {
  book: 'lotr-appendices',
  section: 'Додаток А, I (i) «Нуменор»',
} as const;
const lineOfElros = { book: 'unfinished-tales', section: 'ч. II, розд. 3 «Рід Елроса»' } as const;
const akallabeth = { book: 'silmarillion', section: 'Акаллабет' } as const;
const ringsOfPower = { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' } as const;
const galadrielAndCeleborn = {
  book: 'unfinished-tales',
  section: 'ч. II, розд. 4 «Історія Ґаладріелі та Келеборна»',
} as const;

export const SECOND_AGE_FIGURES: readonly Figure[] = [
  {
    slug: 'elros',
    name: NAMES.elros,
    race: 'man',
    died: at('SA', 442),
    lifeNote: 'Прожив п\u2019ятсот років; рік народження канонічні книги не називають.',
    allegiance: ['Нуменор'],
    summary: 'Брат Елронда, що обрав долю людей, і перший король Нуменору.',
    retelling:
      'Наприкінці Першої епохи сини Еаренділа отримали вибір між долею ельфів і людей. [[elrond|Елронд]] лишився з ельфами, а Елрос став до лав людей і дістав життя, у багато разів довше за людське. Він повів едайн за Море до [[event-numenor-settled|нового острова]] і в 32 році Другої епохи прийняв скіпетр у [[armenelos|Арменелосі]] під ім\u2019ям Тар-Мінйатур. Чотири століття він правив Нуменором, а його нащадки, королі й королеви острова, успадкували довгий вік і кров Напівельфів, з якої згодом вийшли [[elendil|Еленділ]] і королі Арнору й Ґондору.',
    timeline: [
      {
        date: at('SA', 32),
        text: 'Приводить едайн до Нуменору й стає першим королем, Тар-Мінйатуром.',
        placeSlug: 'armenelos',
        eventSlug: 'event-numenor-settled',
      },
      { date: at('SA', 442), text: 'Помирає, проживши п\u2019ятсот років.' },
    ],
    battleSlugs: [],
    artifactSlugs: [],
    placeSlugs: ['armenelos', 'meneltarma'],
    sources: [numenorKings, lineOfElros, akallabeth],
  },
  {
    slug: 'tar-aldarion',
    name: NAMES['tar-aldarion'],
    race: 'man',
    born: at('SA', 700),
    died: at('SA', 1098),
    allegiance: ['Нуменор', 'Гільдія Шукачів Пригод'],
    summary: 'Шостий король Нуменору, найвідоміший мореплавець острова й друг Ґіл-ґалада.',
    retelling:
      'Ще спадкоємцем Алдаріон заснував Гільдію Шукачів Пригод і роками ходив морями до Середзем\u2019я. Біля гирла Ґватло він збудував гавань Віньялонде й завів дружбу з [[gil-galad|Ґіл-ґаладом]], який першим попередив нуменорців про нову тінь на Сході. Довгі плавання зруйнували його шлюб з Ерендіс, що не хотіла ділити чоловіка з морем. Ставши королем у 883 році, він укріплював флот і дружбу з ельфами Ліндону, а 1075 року передав скіпетр доньці Анкаліме, першій правлячій королеві Нуменору.',
    timeline: [
      { date: at('SA', 700), text: 'Народжується в родині Тар-Менельдура.' },
      { date: at('SA', 883), text: 'Приймає скіпетр Нуменору.', placeSlug: 'armenelos' },
      { date: at('SA', 1075), text: 'Передає владу доньці, Тар-Анкаліме.' },
      { date: at('SA', 1098), text: 'Помирає.' },
    ],
    battleSlugs: [],
    artifactSlugs: [],
    placeSlugs: ['armenelos', 'romenna'],
    note: 'Подробиці його плавань і шлюбу збереглися лише в «Незакінчених оповідях».',
    sources: [
      { book: 'unfinished-tales', section: 'ч. II, розд. 2 «Алдаріон і Ерендіс»' },
      lineOfElros,
    ],
  },
  {
    slug: 'gil-galad',
    name: NAMES['gil-galad'],
    race: 'elf',
    died: at('SA', 3441),
    lifeNote: 'Рік народження книги не називають.',
    allegiance: ['Ліндон', 'Нолдор', 'Останній Союз'],
    summary: 'Останній верховний король нолдорів у Середзем\u2019ї, провідник Останнього Союзу.',
    retelling:
      'Верховний король нолдорів ще з Першої епохи, після Війни Гніву Ґіл-ґалад оселився в [[event-lindon-founded|Ліндоні]] й разом із [[cirdan|Кірданом]] тримав [[grey-havens|Сірі Гавані]]. Він не довіряв Аннатарові й не пустив його до своїх земель. Коли [[sauron|Саурон]] рушив на Ереґіон, Ґіл-ґалад послав на поміч [[elrond|Елронда]], а з нуменорським флотом 1700–1701 років вигнав ворога з Еріадору. За «Незакінченими оповідями», [[celebrimbor|Келебрімбор]] віддав йому персні [[vilya|Вілью]] та [[narya|Нар\u2019ю]]. У 3430 році він уклав із [[elendil|Еленділом]] [[event-alliance-formed|Останній Союз]], переміг на [[battle-of-dagorlad|Даґорладі]] й облягав [[barad-dur|Барад-дур]] сім років. Зі списом [[aiglos|Айґлосом]] він бився з Сауроном на схилах [[orodruin|Ородруїну]] і загинув, спалений жаром ворожої руки.',
    timeline: [
      {
        date: at('SA', 1),
        text: 'Засновує королівство Ліндон.',
        placeSlug: 'grey-havens',
        eventSlug: 'event-lindon-founded',
      },
      {
        date: at('SA', 1701),
        text: 'З нуменорцями виганяє Саурона з Еріадору.',
        battleSlug: 'battle-of-the-gwathlo',
      },
      {
        date: at('SA', 3430),
        text: 'Укладає Останній Союз з Еленділом.',
        eventSlug: 'event-alliance-formed',
      },
      {
        date: at('SA', 3434),
        text: 'Перемагає на Даґорладі й обкладає Барад-дур.',
        placeSlug: 'dagorlad',
        battleSlug: 'battle-of-dagorlad',
      },
      {
        date: at('SA', 3441),
        text: 'Гине в останньому двобої з Сауроном.',
        placeSlug: 'orodruin',
        eventSlug: 'event-last-alliance',
      },
    ],
    battleSlugs: ['battle-of-the-gwathlo', 'battle-of-dagorlad', 'siege-of-barad-dur'],
    artifactSlugs: ['vilya', 'narya', 'aiglos'],
    placeSlugs: ['grey-havens', 'dagorlad', 'barad-dur', 'orodruin'],
    note: 'Ім\u2019я Ереініон відоме лише з «Незакінчених оповідей». За Додатком Б і «Сильмариліоном» Три Персні від початку зберігали Ґіл-ґалад, Ґаладріель і Кірдан; передачу Вільї й Нар\u2019ї від Келебрімбора описують лише «Незакінчені оповіді».',
    sources: [
      ringsOfPower,
      secondAgeTale,
      { book: 'unfinished-tales', section: 'ч. II, розд. 2 «Алдаріон і Ерендіс»' },
      galadrielAndCeleborn,
    ],
  },
  {
    slug: 'celebrimbor',
    name: NAMES.celebrimbor,
    race: 'elf',
    died: at('SA', 1697),
    lifeNote: 'Рік народження книги не називають.',
    allegiance: ['Ереґіон', 'Ґвайт-і-Мірдайн'],
    summary: 'Володар ковалів Ереґіону, творець Трьох Перснів.',
    retelling:
      'Келебрімбор очолив братство ковалів Ґвайт-і-Мірдайн у [[ost-in-edhil|Ост-ін-Еділі]] й дружив із ґномами [[moria|Морії]]. Коли до Ереґіону прийшов [[event-annatar|Аннатар]], ковалі прийняли його науку й викували Персні Влади. Без допомоги гостя Келебрімбор створив [[event-three-rings|Три Персні]]. Почувши слова [[one-ring|Єдиного Персня]], ельфи впізнали [[sauron|Саурона]] й сховали Три. У 1697 році ворог [[sack-of-eregion|узяв Ост-ін-Еділ]], захопив Дев\u2019ять, закатував Келебрімбора, вивідавши, де Сім, але не дізнавшись про Три, і вивісив його тіло як стяг.',
    timeline: [
      {
        date: at('SA', 750),
        text: 'Ельфи-нолдор засновують Ереґіон біля Морії (близько цього року).',
        placeSlug: 'ost-in-edhil',
        eventSlug: 'event-eregion-founded',
      },
      {
        date: at('SA', 1200),
        text: 'Приймає Аннатара в Ереґіоні (близько цього року).',
        eventSlug: 'event-annatar',
      },
      {
        date: at('SA', 1590),
        text: 'Завершує Три Персні (близько цього року).',
        eventSlug: 'event-three-rings',
      },
      {
        date: at('SA', 1697),
        text: 'Гине під час розорення Ереґіону.',
        placeSlug: 'ost-in-edhil',
        battleSlug: 'sack-of-eregion',
      },
    ],
    battleSlugs: ['sack-of-eregion'],
    artifactSlugs: ['nenya', 'vilya', 'narya', 'seven-rings', 'nine-rings'],
    placeSlugs: ['ost-in-edhil', 'moria'],
    note: '«Сильмариліон» і Додаток Б називають Келебрімбора сином Куруфіна; в одній із версій «Незакінчених оповідей» він ковальський майстер із Ґондоліна.',
    sources: [ringsOfPower, secondAgeTale, galadrielAndCeleborn],
  },
  {
    slug: 'cirdan',
    name: NAMES.cirdan,
    race: 'elf',
    lifeNote:
      'Жив у Середзем\u2019ї ще за Років Дерев як володар фалатрімів і лишався там до відплиття останнього корабля; дат книги не називають.',
    allegiance: ['Сірі Гавані', 'Ліндон', 'Біла Рада'],
    summary: 'Володар Сірих Гаваней, найстаріший з ельфів Середзем\u2019я.',
    retelling:
      'Кірдан Корабел тримав [[grey-havens|Сірі Гавані]] в затоці Лгуну й будував білі кораблі для ельфів, що відпливали на Захід. Разом із [[gil-galad|Ґіл-ґаладом]] він стояв у [[event-lindon-founded|Ліндоні]] з початку Другої епохи, а наприкінці її разом з [[elrond|Елрондом]] був поряд із королем в останньому бою на схилах [[orodruin|Ородруїну]]. За «Незакінченими оповідями», перстень [[narya|Нар\u2019ю]] він отримав від Ґіл-ґалада (за Додатком Б він зберігав його від початку), а коли близько 1000 року Третьої епохи до Гаваней прибув [[gandalf|Ґандальф]], віддав перстень йому.',
    timeline: [
      {
        date: at('SA', 1),
        text: 'Засновує Сірі Гавані.',
        placeSlug: 'grey-havens',
        eventSlug: 'event-lindon-founded',
      },
      {
        date: at('SA', 3441),
        text: 'Стоїть поряд із Ґіл-ґаладом в останньому бою з Сауроном.',
        placeSlug: 'orodruin',
        eventSlug: 'event-last-alliance',
      },
      {
        date: at('TA', 1000),
        text: 'Віддає Нар\u2019ю Ґандальфові (близько цього року).',
        placeSlug: 'grey-havens',
        eventSlug: 'event-istari-arrival',
      },
    ],
    battleSlugs: ['siege-of-barad-dur'],
    artifactSlugs: ['narya'],
    placeSlugs: ['grey-havens'],
    sources: [
      ringsOfPower,
      secondAgeTale,
      galadrielAndCeleborn,
      { book: 'lotr-rotk', section: 'кн. VI, розд. 9 «Сірі Гавані»' },
    ],
  },
  {
    slug: 'ar-pharazon',
    name: NAMES['ar-pharazon'],
    race: 'man',
    born: at('SA', 3118),
    lifeNote:
      'Не загинув звичайною смертю: у 3319 році разом із військом похований під горами в Амані до Останньої Битви.',
    allegiance: ['Нуменор', 'Люди Короля'],
    summary: 'Останній король Нуменору, що пішов війною на Валар.',
    retelling:
      'У 3255 році Фаразон силоміць узяв за дружину спадкоємицю [[tar-miriel|Міріель]] і захопив скіпетр [[armenelos|Арменелоса]]. Гордий своєю могутністю, він висадився в [[umbar|Умбарі]], і [[sauron|Саурон]] сам вийшов йому назустріч та [[event-sauron-captive|здався в полон]]. За кілька років бранець став радником короля, навернув Нуменор до темряви й намовив Ар-Фаразона прагнути безсмертя. Король збудував Велику Армаду й у 3319 році ступив на берег Аману. Тоді світ змінився: [[event-downfall|Нуменор поглинуло море]], а сам король із військом лишився під обваленими горами.',
    timeline: [
      { date: at('SA', 3118), text: 'Народжується в королівському роді Нуменору.' },
      {
        date: at('SA', 3255),
        text: 'Захоплює скіпетр і силоміць бере за дружину Міріель.',
        placeSlug: 'armenelos',
      },
      { date: at('SA', 3261), text: 'Висаджується з військом в Умбарі.', placeSlug: 'umbar' },
      {
        date: at('SA', 3262),
        text: 'Привозить Саурона бранцем до Нуменору.',
        eventSlug: 'event-sauron-captive',
      },
      {
        date: at('SA', 3319),
        text: 'Нападає на Аман; Нуменор гине.',
        eventSlug: 'event-downfall',
      },
    ],
    battleSlugs: [],
    artifactSlugs: [],
    placeSlugs: ['armenelos', 'umbar'],
    sources: [akallabeth, numenorKings, secondAgeTale, lineOfElros],
  },
  {
    slug: 'tar-miriel',
    name: NAMES['tar-miriel'],
    race: 'man',
    born: at('SA', 3117),
    died: at('SA', 3319),
    allegiance: ['Нуменор'],
    summary: 'Законна спадкоємиця скіпетра Нуменору, силоміць видана за Ар-Фаразона.',
    retelling:
      'Міріель, донька Тар-Палантіра, мала стати четвертою правлячою королевою Нуменору, але її двоюрідний брат [[ar-pharazon|Фаразон]] усупереч законам острова взяв її за дружину й присвоїв скіпетр. Її назвали Ар-Зімрафель, проте влади вона не мала. Коли в 3319 році [[event-downfall|море рушило на острів]], Міріель кинулася до святої гори [[meneltarma|Менельтарми]], та хвиля наздогнала її раніше, ніж вона дісталася вершини.',
    timeline: [
      { date: at('SA', 3117), text: 'Народжується в родині Тар-Палантіра.' },
      {
        date: at('SA', 3255),
        text: 'Фаразон силоміць бере її за дружину й захоплює скіпетр.',
        placeSlug: 'armenelos',
      },
      {
        date: at('SA', 3319),
        text: 'Гине у хвилях на схилах Менельтарми.',
        placeSlug: 'meneltarma',
        eventSlug: 'event-downfall',
      },
    ],
    battleSlugs: [],
    artifactSlugs: [],
    placeSlugs: ['armenelos', 'meneltarma'],
    sources: [akallabeth, lineOfElros],
  },
  {
    slug: 'amandil',
    name: NAMES.amandil,
    race: 'man',
    lifeNote:
      'Відплив на Захід у роки будування Великої Армади (3310–3319); більше про нього не чули.',
    allegiance: ['Андуніє', 'Вірні'],
    summary: 'Останній володар Андуніє, провідник Вірних і батько Еленділа.',
    retelling:
      'Аманділ походив із роду володарів [[andunie|Андуніє]] і замолоду дружив із [[ar-pharazon|Фаразоном]]. Коли король прийняв [[sauron|Саурона]], Вірних витіснили зі двору, і Аманділ осів у [[romenna|Роменні]]. Побачивши, що король готує війну проти Валар, він порадив синові [[elendil|Еленділу]] споряджати кораблі й берегти скарби Вірних, а сам, як колись Еаренділ, вирушив на Захід благати про милосердя. Більше про нього не чули.',
    timeline: [
      {
        date: at('SA', 3310),
        text: 'У роки будування Армади (3310–3319, точний рік не названо) відпливає на Захід.',
        placeSlug: 'romenna',
      },
    ],
    battleSlugs: [],
    artifactSlugs: [],
    placeSlugs: ['andunie', 'romenna'],
    sources: [akallabeth, numenorKings],
  },
  {
    slug: 'elendil',
    name: NAMES.elendil,
    race: 'man',
    born: at('SA', 3119),
    died: at('SA', 3441),
    allegiance: ['Вірні', 'Арнор', 'Ґондор', 'Останній Союз'],
    summary:
      'Провідник Вірних, що врятувалися з Нуменору, і перший верховний король Арнору й Ґондору.',
    retelling:
      'Син [[amandil|Аманділа]], Еленділ за порадою батька тримав напоготові кораблі в [[romenna|Роменні]]. Коли Нуменор [[event-downfall|загинув]], буря винесла дев\u2019ять кораблів Вірних до Середзем\u2019я: чотири Еленділові до Ліндону, три Ісілдурові й два Анаріонові до гирла Андуїну. Еленділ заснував [[event-realms-in-exile|королівства у вигнанні]]: сам правив Арнором з [[annuminas|Аннумінаса]], а сини [[isildur|Ісілдур]] і [[anarion|Анаріон]] — Ґондором. У 3430 році він уклав із [[gil-galad|Ґіл-ґаладом]] [[event-alliance-formed|Останній Союз]], переміг на [[battle-of-dagorlad|Даґорладі]] й облягав [[barad-dur|Барад-дур]]. У 3441 році він загинув у двобої з [[sauron|Сауроном]], і меч [[narsil-anduril|Нарсіл]] зламався під ним.',
    timeline: [
      { date: at('SA', 3119), text: 'Народжується в роді володарів Андуніє.' },
      {
        date: at('SA', 3319),
        text: 'Рятується з кораблями Вірних під час загибелі Нуменору.',
        placeSlug: 'romenna',
        eventSlug: 'event-downfall',
      },
      {
        date: at('SA', 3320),
        text: 'Засновує Арнор і Ґондор.',
        placeSlug: 'annuminas',
        eventSlug: 'event-realms-in-exile',
      },
      {
        date: at('SA', 3430),
        text: 'Укладає Останній Союз з Ґіл-ґаладом.',
        eventSlug: 'event-alliance-formed',
      },
      {
        date: at('SA', 3434),
        text: 'Перемагає на Даґорладі.',
        placeSlug: 'dagorlad',
        battleSlug: 'battle-of-dagorlad',
      },
      {
        date: at('SA', 3441),
        text: 'Гине в двобої з Сауроном; Нарсіл ламається.',
        placeSlug: 'orodruin',
        eventSlug: 'event-last-alliance',
      },
    ],
    battleSlugs: ['battle-of-dagorlad', 'siege-of-barad-dur'],
    artifactSlugs: ['narsil-anduril', 'elendilmir'],
    placeSlugs: ['romenna', 'annuminas', 'osgiliath', 'dagorlad', 'orodruin'],
    note: 'Рік народження 3119 відомий із «Незакінчених оповідей».',
    sources: [
      akallabeth,
      numenorKings,
      secondAgeTale,
      { book: 'unfinished-tales', section: 'ч. III, розд. 1 «Загибель на Ірисних полях»' },
    ],
  },
  {
    slug: 'anarion',
    name: NAMES.anarion,
    race: 'man',
    died: at('SA', 3440),
    lifeNote: 'Рік народження книги не називають.',
    allegiance: ['Ґондор', 'Останній Союз'],
    summary: 'Молодший син Еленділа, співправитель Ґондору й володар Мінас-Анора.',
    retelling:
      'Разом із братом [[isildur|Ісілдуром]] Анаріон правив Ґондором зі спільної столиці в [[osgiliath|Осґіліаті]], а сам тримав [[minas-tirith|Мінас-Анор]]. Коли в 3429 році [[sauron|Саурон]] [[event-minas-ithil-taken|захопив Мінас-Ітіл]], Анаріон обороняв Осґіліат і Андуїн, доки батько й брат збирали допомогу. Він бився на [[battle-of-dagorlad|Даґорладі]] й облягав [[barad-dur|Барад-дур]], де в 3440 році загинув від каменя, кинутого з вежі.',
    timeline: [
      {
        date: at('SA', 3320),
        text: 'Разом із братом обіймає владу над Ґондором.',
        placeSlug: 'osgiliath',
        eventSlug: 'event-realms-in-exile',
      },
      {
        date: at('SA', 3429),
        text: 'Обороняє Осґіліат після падіння Мінас-Ітіла.',
        placeSlug: 'osgiliath',
        eventSlug: 'event-minas-ithil-taken',
      },
      {
        date: at('SA', 3434),
        text: 'Б\u2019ється на Даґорладі.',
        placeSlug: 'dagorlad',
        battleSlug: 'battle-of-dagorlad',
      },
      {
        date: at('SA', 3440),
        text: 'Гине під мурами Барад-дура.',
        placeSlug: 'barad-dur',
        battleSlug: 'siege-of-barad-dur',
      },
    ],
    battleSlugs: ['battle-of-dagorlad', 'siege-of-barad-dur'],
    artifactSlugs: [],
    placeSlugs: ['minas-tirith', 'osgiliath', 'dagorlad', 'barad-dur'],
    sources: [
      numenorKings,
      { book: 'lotr-appendices', section: 'Додаток А, I (iv) «Ґондор і спадкоємці Анаріона»' },
      secondAgeTale,
      ringsOfPower,
    ],
  },
];
