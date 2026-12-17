import { NAMES } from '@shared/config';
import type { ArdaDate, EraId } from '@shared/lib';
import type { Figure } from '../model/figure.types';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });

export const ELDERS_FOES_AND_KINGS: readonly Figure[] = [
  {
    slug: 'elrond',
    name: NAMES.elrond,
    race: 'elf',
    born: at('FA', 532),
    departed: at('TA', 3021),
    allegiance: ['Рівендел', 'Біла Рада'],
    summary: 'Напівельф, володар Рівендела, хранитель персня Вільї й берегиня спадщини Арнору.',
    retelling:
      'Син Еаренділа й Ельвінґ, Елронд наприкінці Першої епохи обрав долю ельфів, тоді як його брат Елрос став першим королем Нуменору. У 1697 році Другої епохи він заснував [[rivendell|Рівендел]], а у Війні Останнього Союзу був вісником Ґіл-ґалада й марно закликав [[isildur|Ісілдура]] знищити [[one-ring|Єдиний Перстень]]. Упродовж усієї Третьої епохи Елронд приймав спадкоємців Ісілдура, виховав [[aragorn|Араґорна]], скликав [[event-council-of-elrond|Раду]] 3018 року й після перемоги віддав свою доньку Арвен за короля Елессара. У вересні 3021 року він відплив на Захід із [[grey-havens|Сірих Гаваней]].',
    timeline: [
      { date: at('FA', 532), text: 'Народження в Гаванях Сіріону в Белеріанді.' },
      {
        date: at('SA', 1697),
        text: 'Засновує прихисток [[rivendell|Рівендел]].',
        placeSlug: 'rivendell',
      },
      {
        date: at('TA', 3018),
        text: 'Скликає [[event-council-of-elrond|Раду в Елронда]] й посилає Братство Персня.',
        placeSlug: 'rivendell',
        eventSlug: 'event-council-of-elrond',
      },
      {
        date: at('TA', 3021),
        text: 'Відпливає за Море із [[grey-havens|Сірих Гаваней]].',
        placeSlug: 'grey-havens',
        eventSlug: 'event-grey-havens-departure',
      },
    ],
    battleSlugs: [],
    artifactSlugs: ['narsil-anduril'],
    placeSlugs: ['rivendell', 'minas-tirith', 'grey-havens'],
    sources: [
      { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' },
      { book: 'lotr-fotr', section: 'кн. II, розд. 2 «Рада в Елронда»' },
    ],
  },
  {
    slug: 'galadriel',
    name: NAMES.galadriel,
    race: 'elf',
    born: at('YT', 1362),
    departed: at('TA', 3021),
    allegiance: ['Лотлорієн', 'Біла Рада'],
    summary:
      'Наймогутніша з нолдорів у Середзем\u2019ї, володарка Лотлорієну й хранителька персня Неньї.',
    retelling:
      'Народжена у Валінорі ще за світла Двох Дерев, Ґаладріель прийшла до Середзем\u2019я у вигнанні нолдорів і пережила три епохи. Силою персня Неньї вона зберегла [[lorien|Лотлорієн]] від згасання та погляду [[sauron|Саурона]]. У 3019 році вона прийняла Братство Персня, витримала найбільше випробування — відмовилася від [[one-ring|Єдиного Персня]], який запропонував їй [[frodo|Фродо]], — і подарувала супутникам [[phial-of-galadriel|Фіал]], [[elessar|Елессар]] та інші дари. Під час Війни Персня вона відбила три штурми на Лорієн і власноруч повалила мури [[dol-guldur|Дол Ґулдуру]], після чого повернулася до Аману.',
    timeline: [
      { date: at('YT', 1362), text: 'Народження у Валінорі за Років Дерев.' },
      {
        date: at('TA', 1981),
        text: 'Разом із Келеборном перебирає правління в [[lorien|Лотлорієні]].',
        placeSlug: 'lorien',
      },
      {
        date: at('TA', 3019),
        text: 'Відмовляється від [[one-ring|Персня]], обдаровує Братство й руйнує [[dol-guldur|Дол Ґулдур]].',
        placeSlug: 'dol-guldur',
      },
      {
        date: at('TA', 3021),
        text: 'Відпливає на Захід із [[grey-havens|Сірих Гаваней]].',
        placeSlug: 'grey-havens',
        eventSlug: 'event-grey-havens-departure',
      },
    ],
    battleSlugs: [],
    artifactSlugs: ['phial-of-galadriel', 'elessar'],
    placeSlugs: ['lorien', 'dol-guldur', 'grey-havens'],
    note: 'У пізніх текстах Толкіна (Незакінчені оповіді) існує кілька версій ранньої історії Ґаладріель і її переходу до Середзем\u2019я.',
    sources: [
      {
        book: 'lotr-fotr',
        section: 'кн. II, розд. 7–8 «Дзеркало Ґаладріель», «Прощання з Лорієном»',
      },
      { book: 'unfinished-tales', section: 'Част. II, розд. 4 «Історія Ґаладріель і Келеборна»' },
    ],
  },
  {
    slug: 'saruman',
    name: NAMES.saruman,
    race: 'maia',
    died: at('TA', 3019),
    lifeNote: 'Мая Курумо з почту Ауле; прибув у Середзем\u2019я бл. ТЕ 1000.',
    allegiance: ['Істарі (колишній голова)', 'Біла Рада (колишній голова)', 'Ізенґард'],
    heraldry: {
      emblem: 'white-hand',
      title: 'Знак Білої Руки',
      blazon: 'Біла долоня на чорному полі — знак військ Ізенґарду.',
    },
    summary:
      'Колишній голова Ордену Істарі й Білої Ради, якого жага влади привела до зради й падіння.',
    retelling:
      'Посланий першим серед Істарі, Саруман Білий найглибше вивчив мистецтво Перснів Влади й оселився в [[isengard|Ізенґарді]]. Та гординя й користування [[orthanc-palantir|палантіром Ортанка]] завели його в пастку [[sauron|Саурона]]: він почав таємно шукати [[one-ring|Єдиний Перстень]] для себе й виростив армію урук-гаїв. Після полону [[gandalf|Ґандальфа]], поразки при [[hornburg|Горнбурзі]] та затоплення [[isengard|Ізенґарду]] ентами [[gandalf]] зламав його посох. Звільнений згодом Деревобородом, Саруман із помсти сплюндрував [[shire|Гобітанію]] під іменем Шаркі, але після поразки в [[bywater|Приводді]] загинув від ножа власного слуги Ґріми.',
    timeline: [
      {
        date: at('TA', 1000),
        text: 'Прибуває до Середзем\u2019я як голова Ордену Істарі.',
        placeSlug: 'grey-havens',
        eventSlug: 'event-istari-arrival',
      },
      {
        date: at('TA', 2759),
        text: 'Отримує ключі від Ортанка й оселяється в [[isengard|Ізенґарді]].',
        placeSlug: 'isengard',
      },
      {
        date: at('TA', 3019),
        text: 'Зазнає поразки при [[hornburg|Горнбурзі]] й втрачає [[isengard|Ізенґард]]; гине 3 листопада в [[shire|Гобітанії]].',
        placeSlug: 'shire',
        battleSlug: 'hornburg',
      },
    ],
    battleSlugs: ['hornburg'],
    artifactSlugs: ['orthanc-palantir'],
    placeSlugs: ['grey-havens', 'isengard', 'helms-deep', 'shire'],
    sources: [
      { book: 'lotr-tt', section: 'кн. III, розд. 10 «Голос Сарумана»' },
      { book: 'lotr-rotk', section: 'кн. VI, розд. 8 «Очищення Гобітанії»' },
    ],
  },
  {
    slug: 'sauron',
    name: NAMES.sauron,
    race: 'maia',
    died: at('TA', 3019),
    lifeNote:
      'Мая з почту Ауле, згодом головний слуга Морґота; у ТЕ 3019 не зник остаточно, але втратив здатність коли-небудь знову втілитися.',
    allegiance: ['Мордор'],
    heraldry: {
      emblem: 'red-eye',
      title: 'Багряне Око',
      blazon: 'Безвіке червоне Око у полум\u2019ї на чорному полі.',
    },
    summary:
      'Темний Володар Мордору, творець Єдиного Персня й головний ворог вільних народів у Другій і Третій епохах.',
    retelling:
      'Колишній мая Ауле, що став правою рукою Морґота, у Другій епосі Саурон під іменем Аннатара підштовхнув ельфів до кування Перснів Влади й таємно викував [[one-ring|Єдиний Перстень]] в [[orodruin|Ородруїні]]. Втративши Перстень від руки [[isildur|Ісілдура]] у 3441 році Другої епохи, він поступово відновив сили спершу як Некромант у [[dol-guldur|Дол Ґулдурі]], а з 2951 року — відкрито в [[barad-dur|Барад-дурі]]. Його армії майже здолали Ґондор і Північ, але Саурон не міг навіть уявити, що хтось захоче знищити Перстень. Відволікшись на військо [[aragorn|Араґорна]] під [[black-gate|Чорною Брамою]], він надто пізно збагнув задум ворогів — і 25 березня 3019 року назавжди впав разом із Темною Вежею.',
    timeline: [
      {
        date: at('SA', 1600),
        text: 'Виковує [[one-ring|Єдиний Перстень]] в [[orodruin|Ородруїні]] й завершує [[barad-dur|Барад-дур]].',
        placeSlug: 'orodruin',
      },
      {
        date: at('TA', 1050),
        text: 'Таємно оселяється в [[dol-guldur|Дол Ґулдурі]] як Некромант.',
        placeSlug: 'dol-guldur',
      },
      {
        date: at('TA', 2951),
        text: 'Відкрито повертається до Мордору й відбудовує [[barad-dur|Барад-дур]].',
        placeSlug: 'barad-dur',
      },
      {
        date: at('TA', 3019),
        text: 'Втрачає силу назавжди після знищення Персня 25 березня.',
        placeSlug: 'barad-dur',
        battleSlug: 'morannon',
        eventSlug: 'event-ring-destroyed',
      },
    ],
    battleSlugs: ['morannon'],
    artifactSlugs: ['one-ring'],
    placeSlugs: ['orodruin', 'barad-dur', 'dol-guldur', 'black-gate'],
    sources: [
      { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' },
      { book: 'lotr-rotk', section: 'кн. VI, розд. 3–4' },
    ],
  },
  {
    slug: 'witch-king',
    name: NAMES['witch-king'],
    race: 'man',
    died: at('TA', 3019),
    lifeNote:
      'Колишній смертний володар, що став наймогутнішим із Дев\u2019яти назґулів у Другій епосі (перша поява — ДЕ 2251).',
    allegiance: ['Мордор', 'Анґмар'],
    summary: 'Ватажок назґулів, засновник Анґмара й руйнівник Північного королівства Арнор.',
    retelling:
      'Найстрашніший слуга [[sauron|Саурона]], Король-чарівник близько 1300 року Третьої епохи заснував на півночі царство Анґмар і за шість століть знищив роздроблені спадкоємці Арнору, захопивши [[fornost|Форност]] у 1974 році. Розбитий [[earnur|Еарнуром]] і ельфами в [[battle-of-fornost|битві при Форності]], він утік на південь, захопив [[minas-morgul|Мінас Ітіль]] і підступно занапастив короля [[earnur|Еарнура]], обірвавши рід королів Ґондору. У Війні Персня він очолив пошуки [[one-ring|Персня]], поранив [[frodo|Фродо]] на [[weathertop|Буревії]] та повів облогу [[minas-tirith|Мінас-Тіріта]], де 15 березня 3019 року поліг від клинків [[merry|Мері]] та [[eowyn|Еовін]].',
    timeline: [
      { date: at('SA', 2251), text: 'Перша поява назґулів у Середзем\u2019ї.' },
      {
        date: at('TA', 1975),
        text: 'Зазнає поразки в [[battle-of-fornost|битві при Форності]] й тікає на південь.',
        placeSlug: 'fornost',
        battleSlug: 'battle-of-fornost',
        eventSlug: 'event-fall-of-angmar',
      },
      {
        date: at('TA', 2002),
        text: 'Захоплює Мінас Ітіль, перетворюючи його на [[minas-morgul|Мінас-Морґул]].',
        placeSlug: 'minas-morgul',
      },
      {
        date: at('TA', 3019),
        text: 'Знищений [[eowyn|Еовін]] і [[merry|Мері]] в [[pelennor|битві на Пеленнорі]].',
        placeSlug: 'minas-tirith',
        battleSlug: 'pelennor',
      },
    ],
    battleSlugs: ['battle-of-fornost', 'pelennor'],
    artifactSlugs: [],
    placeSlugs: ['fornost', 'minas-morgul', 'weathertop', 'minas-tirith'],
    sources: [
      { book: 'lotr-appendices', section: 'Додаток А, част. I (iii–iv); Додаток Б' },
      { book: 'lotr-rotk', section: 'кн. V, розд. 6 «Битва на Пеленнорських полях»' },
    ],
  },
  {
    slug: 'isildur',
    name: NAMES.isildur,
    race: 'man',
    born: at('SA', 3209),
    died: at('TA', 2),
    allegiance: ['Нуменор (Вірні)', 'Ґондор', 'Арнор'],
    heraldry: {
      emblem: 'white-tree',
      title: 'Дім Еленділа',
      blazon: 'Біле Дерево, врятоване Ісілдуром із Нуменору, під сімома зорями.',
    },
    summary:
      'Старший син Еленділа, співзасновник Ґондору, який відтяв Єдиний Перстень із руки Саурона.',
    retelling:
      'Ще в Нуменорі Ісілдур, ризикуючи життям, викрав плід Білого Дерева Німлота, врятувавши його паросток для Середзем\u2019я. Разом із батьком і братом Анаріоном він заснував Ґондор і звів Мінас Ітіль та [[osgiliath|Осґіліат]]. Наприкінці Війни Останнього Союзу уламком [[narsil-anduril|Нарсіла]] він відтяв [[one-ring|Єдиний Перстень]] із руки поваленого [[sauron|Саурона]], але не послухав [[elrond|Елронда]] й лишив Перстень собі як віру за батька й брата. У 2 році Третьої епохи, прямуючи на північ прийняти владу над Арнором, він потрапив у засідку в [[gladden-fields|битві на Ірисних полях]] і загинув у водах Андуїну.',
    timeline: [
      { date: at('SA', 3209), text: 'Народження в Нуменорі.' },
      {
        date: at('SA', 3320),
        text: 'Співзасновує Ґондор і будує [[osgiliath|Осґіліат]] та Мінас Ітіль.',
        placeSlug: 'osgiliath',
      },
      {
        date: at('SA', 3441),
        text: 'Відтинає [[one-ring|Єдиний Перстень]] у [[sauron|Саурона]] уламком [[narsil-anduril|Нарсіла]].',
        placeSlug: 'orodruin',
      },
      {
        date: at('TA', 2),
        text: 'Гине в [[gladden-fields|битві на Ірисних полях]], втративши Перстень в Андуїні.',
        placeSlug: 'gladden-fields-vale',
        battleSlug: 'gladden-fields',
        eventSlug: 'event-gladden-fields',
      },
    ],
    battleSlugs: ['gladden-fields'],
    artifactSlugs: ['one-ring', 'narsil-anduril'],
    placeSlugs: ['osgiliath', 'minas-morgul', 'minas-tirith', 'orodruin', 'gladden-fields-vale'],
    sources: [
      { book: 'silmarillion', section: 'Акаллабет; Про Персні Влади і Третю епоху' },
      { book: 'unfinished-tales', section: 'Част. III, розд. 1 «Лихо на Ірисних полях»' },
    ],
  },
  {
    slug: 'earnur',
    name: NAMES.earnur,
    race: 'man',
    born: at('TA', 1928),
    died: at('TA', 2050),
    lifeNote: 'Зник у Мінас-Морґулі у ТЕ 2050; вважається загиблим у полоні Короля-чарівника.',
    allegiance: ['Ґондор'],
    summary: 'Останній король Ґондору з роду Анаріона, переможець при Форності.',
    retelling:
      'Син короля Еарніля II, Еарнур прославився як відважний, але запальний воєначальник. У 1975 році він привів флот і військо Ґондору на Північ і разом з ельфами знищив Анґмар у [[battle-of-fornost|битві при Форності]], та його кінь злякався [[witch-king|Короля-чарівника]], що надовго стало для Еарнура раною гордості. Ставши королем у 2043 році, він не мав спадкоємців і двічі отримав глузливий виклик на поєдинок із [[minas-morgul|Мінас-Морґула]]. У 2050 році, попри вмовляння намісника Марділя, Еарнур поїхав із малою свитою до брами ворога й більше ніколи не повернувся — відтоді в Ґондорі майже тисячу років правили намісники.',
    timeline: [
      {
        date: at('TA', 1928),
        text: 'Народження в [[minas-tirith|Мінас-Тіріті]].',
        placeSlug: 'minas-tirith',
      },
      {
        date: at('TA', 1975),
        text: 'Знищує військо Анґмара в [[battle-of-fornost|битві при Форності]].',
        placeSlug: 'fornost',
        battleSlug: 'battle-of-fornost',
        eventSlug: 'event-fall-of-angmar',
      },
      {
        date: at('TA', 2043),
        text: 'Стає тридцять третім королем Ґондору.',
        placeSlug: 'minas-tirith',
      },
      {
        date: at('TA', 2050),
        text: 'Їде на виклик [[witch-king|Короля-чарівника]] до [[minas-morgul|Мінас-Морґула]] і зникає.',
        placeSlug: 'minas-morgul',
        eventSlug: 'event-loss-of-earnur',
      },
    ],
    battleSlugs: ['battle-of-fornost'],
    artifactSlugs: [],
    placeSlugs: ['minas-tirith', 'grey-havens', 'fornost', 'minas-morgul'],
    sources: [
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (iv) «Ґондор і спадкоємці Анаріона»',
      },
    ],
  },
  {
    slug: 'eorl',
    name: NAMES.eorl,
    race: 'man',
    born: at('TA', 2485),
    died: at('TA', 2545),
    allegiance: ['Еотеод', 'Роган'],
    heraldry: {
      emblem: 'eorl',
      title: 'Дім Еорла',
      blazon: 'Білий кінь на зеленому полі — на честь Феларофа, батька меарасів.',
    },
    summary: 'Вождь Еотеоду, перший король Рогану й автор вічної Клятви союзу з Ґондором.',
    retelling:
      'Очоливши народ Еотеоду в шістнадцять років після загибелі батька Леода, Еорл приборкав дикого жеребця Феларофа — першого з меарасів — і здобув ім\u2019я Юний, бо його волосся лишалося золотим до самої смерті. У 2510 році він відгукнувся на відчайдушний заклик намісника Кіріона й привів сім тисяч вершників на південь, переламавши [[celebrant|битву на Полі Келебрант]]. У нагороду Кіріон передав йому землі Каленардону, і на кургані Еленділа вони склали Клятву Еорла. Еорл заснував королівство Роган і поліг у 2545 році в бою проти східнян у Вольді.',
    timeline: [
      { date: at('TA', 2485), text: 'Народження на півночі в землях Еотеоду.' },
      { date: at('TA', 2501), text: 'Стає володарем Еотеоду й приборкає Феларофа.' },
      {
        date: at('TA', 2510),
        text: 'Рятує Ґондор у [[celebrant|битві на Полі Келебрант]], складає [[event-oath-of-eorl|Клятву Еорла]] й стає першим королем Рогану.',
        placeSlug: 'celebrant-field',
        battleSlug: 'celebrant',
        eventSlug: 'event-oath-of-eorl',
      },
      { date: at('TA', 2545), text: 'Гине в бою проти східнян у Вольді.' },
    ],
    battleSlugs: ['celebrant'],
    artifactSlugs: [],
    placeSlugs: ['celebrant-field', 'edoras'],
    sources: [
      {
        book: 'unfinished-tales',
        section: 'Част. III, розд. 2 «Кіріон і Еорл та дружба Ґондору й Рогану»',
      },
      { book: 'lotr-appendices', section: 'Додаток А, част. II «Дім Еорла»' },
    ],
  },
];
