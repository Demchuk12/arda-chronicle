import { NAMES } from '@shared/config';
import type { ArdaDate, EraId } from '@shared/lib';
import type { Artifact } from '../model/artifact.types';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });

export const ARTIFACTS: readonly Artifact[] = [
  {
    slug: 'one-ring',
    name: NAMES['one-ring'],
    kind: 'ring',
    created: at('SA', 1600),
    destroyed: at('TA', 3019),
    makerSlug: 'sauron',
    makerName: NAMES.sauron,
    summary:
      'Головний Перстень Влади, викуваний Сауроном в Ородруїні для підкорення всіх інших Перснів.',
    retelling:
      'Близько 1600 року Другої епохи [[sauron]] вклав у золотий обруч більшу частину власної сили, щоб панувати над носіями інших Перснів Влади. На ньому вогняним тенгваром проступало закляття Чорною говіркою, а смертним він давав невидимість ціною поступового розчинення в тіні. Відтятий [[isildur|Ісілдуром]] у 3441 році Другої епохи, Перстень пролежав на дні Андуїну майже дві з половиною тисячі років, аж поки не потрапив до [[gollum|Ґолума]], згодом до [[bilbo|Більбо]], а від нього — до [[frodo|Фродо]]. 25 березня 3019 року він згорів у Тріщині Долі в [[orodruin|Ородруїні]], поклавши край владі [[sauron|Саурона]].',
    owners: [
      {
        ownerSlug: 'sauron',
        ownerName: NAMES.sauron,
        from: at('SA', 1600),
        to: at('SA', 3441),
        note: 'Творець і справжній володар Персня.',
      },
      {
        ownerSlug: 'isildur',
        ownerName: NAMES.isildur,
        from: at('SA', 3441),
        to: at('TA', 2),
        note: 'Відтяв Перстень із руки Саурона; втратив його на [[gladden-fields-vale|Ірисних полях]].',
      },
      {
        ownerName: NAMES.deagol,
        from: at('TA', 2463),
        to: at('TA', 2463),
        note: 'Знайшов Перстень на дні Андуїну й одразу загинув від руки Смеаґола.',
      },
      {
        ownerSlug: 'gollum',
        ownerName: NAMES.gollum,
        from: at('TA', 2463),
        to: at('TA', 2941),
        note: 'Ховав Перстень під Мглистими горами майже п\u2019ять століть.',
      },
      {
        ownerSlug: 'bilbo',
        ownerName: NAMES.bilbo,
        from: at('TA', 2941),
        to: at('TA', 3001),
        note: 'Знайшов у печерах і першим добровільно віддав іншому.',
      },
      {
        ownerSlug: 'frodo',
        ownerName: NAMES.frodo,
        from: at('TA', 3001),
        to: at('TA', 3019),
        note: 'Проніс від [[shire|Гобітанії]] до [[orodruin|Ородруїну]].',
      },
      {
        ownerSlug: 'sam',
        ownerName: NAMES.sam,
        from: at('TA', 3019),
        to: at('TA', 3019),
        note: 'Ненадовго зберігав Перстень у Кіріт Унґолі й повернув його [[frodo|Фродо]].',
      },
    ],
    placeSlugs: ['orodruin', 'gladden-fields-vale', 'shire', 'rivendell'],
    sources: [
      { book: 'lotr-fotr', section: 'кн. I, розд. 2 «Тінь минулого»' },
      { book: 'lotr-rotk', section: 'кн. VI, розд. 3 «Судна гора»' },
    ],
  },
  {
    slug: 'narsil-anduril',
    name: NAMES['narsil-anduril'],
    kind: 'weapon',
    createdNote: 'Викуваний у Першу епоху майстром Тельхаром із Ноґрода; перекутий у ТЕ 3018.',
    makerName: NAMES.telchar,
    summary:
      'Меч Еленділа, розбитий у двобої з Сауроном і перекутий у Рівенделі як Андуріл для Араґорна.',
    retelling:
      'Створений у Першу епоху знаменитим ґномом Тельхаром із Ноґрода, Нарсіл сяяв світлом Сонця й Місяця. Еленділ приніс його з Нуменору, та в останньому бою Останнього Союзу меч переломився під полеглим королем; його уламком [[isildur]] відтяв [[one-ring|Єдиний Перстень]] у [[sauron|Саурона]]. Після [[gladden-fields|битви на Ірисних полях]] Охтар врятував уламки й доправив їх до [[rivendell|Рівендела]], де вони зберігалися як знак королівської спадщини Півночі. У грудні 3018 року ковалі [[elrond|Елронда]] перекували клинок, і [[aragorn]] нарік його Андурілом — Полум\u2019ям Заходу, пройшовши з ним від [[hornburg|Горнбурга]] до [[morannon|Мораннону]].',
    owners: [
      {
        ownerName: NAMES.elendil,
        from: at('SA', 3320),
        to: at('SA', 3441),
        note: 'Виніс меч із Нуменору; клинок зламався під ним у бою з [[sauron|Сауроном]].',
      },
      {
        ownerSlug: 'isildur',
        ownerName: NAMES.isildur,
        from: at('SA', 3441),
        to: at('TA', 2),
        note: 'Уламком меча відтяв Перстень; перед смертю передав уламки Охтару.',
      },
      {
        ownerSlug: 'elrond',
        ownerName: NAMES.elrond,
        from: at('TA', 3),
        to: at('TA', 2951),
        note: 'Беріг уламки Нарсіла в [[rivendell|Рівенделі]] для спадкоємців Ісілдура.',
      },
      {
        ownerSlug: 'aragorn',
        ownerName: NAMES.aragorn,
        from: at('TA', 2951),
        to: at('FO', 120),
        note: 'Перекував меч на Андуріл перед виходом Братства Персня.',
      },
    ],
    placeSlugs: ['rivendell', 'gladden-fields-vale', 'helms-deep', 'minas-tirith', 'black-gate'],
    sources: [
      { book: 'lotr-fotr', section: 'кн. II, розд. 2–3' },
      { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' },
    ],
  },
  {
    slug: 'orthanc-palantir',
    name: NAMES['orthanc-palantir'],
    kind: 'palantir',
    createdNote: 'Створений у Валінорі за Років Дерев, ймовірно Феанором.',
    makerName: NAMES.feanor,
    summary: 'Один із семи Віщих каменів, встановлений у вежі Ортанк в Ізенґарді.',
    retelling:
      'Подарований ельфами Вірним нуменорцям, Камінь Ортанка був привезений Еленділом до Середзем\u2019я й покладений у чорній вежі [[isengard|Ізенґарду]]. Коли [[saruman]] оселився в Ортанку, він використав камінь для споглядання далеких земель і потрапив у пастку [[sauron|Саурона]], який володів каменем [[minas-morgul|Мінас Ітіля]]. Після падіння Ізенґарду Ґріма жбурнув кулю з вікна вежі; у неї зазирнув [[pippin]], а згодом [[aragorn]], законний спадкоємець каменів, силою волі відвоював палантір у [[sauron|Саурона]] й показав йому [[narsil-anduril|Андуріл]]. У Четверту епоху камінь знову служив королю Возз\u2019єднаного королівства.',
    owners: [
      {
        ownerSlug: 'saruman',
        ownerName: NAMES.saruman,
        from: at('TA', 2759),
        to: at('TA', 3019),
        note: 'Користувався каменем в Ортанку, поки не потрапив під вплив [[sauron|Саурона]].',
      },
      {
        ownerSlug: 'pippin',
        ownerName: NAMES.pippin,
        from: at('TA', 3019),
        to: at('TA', 3019),
        note: 'Підібрав камінь біля Ортанка й мимоволі зв\u2019язався з [[sauron|Сауроном]].',
      },
      {
        ownerSlug: 'aragorn',
        ownerName: NAMES.aragorn,
        from: at('TA', 3019),
        to: at('FO', 120),
        note: 'Як законний володар підкорив камінь і кинув виклик Мордору.',
      },
    ],
    placeSlugs: ['isengard', 'helms-deep', 'minas-tirith'],
    sources: [
      { book: 'lotr-tt', section: 'кн. III, розд. 11 «Палантір»' },
      { book: 'unfinished-tales', section: 'Част. IV, розд. 3 «Палантіри»' },
    ],
  },
  {
    slug: 'phial-of-galadriel',
    name: NAMES['phial-of-galadriel'],
    kind: 'heirloom',
    created: at('TA', 3019),
    fateNote: 'Унесений Фродо за Море у ТЕ 3021.',
    makerSlug: 'galadriel',
    makerName: NAMES.galadriel,
    summary: 'Кришталева посудина з водою фонтану Лорієну, у якій схоплено світло зорі Еаренділа.',
    retelling:
      'Прощаючись із Братством у [[lorien|Лотлорієні]], [[galadriel]] подарувала [[frodo|Фродо]] маленький кришталевий фіал зі світлом зорі Еаренділа — відблиском останнього Сильмарила. Посудина мала світити в найтемніших місцях, коли згасали всі інші вогні. Її сяйво допомогло [[frodo|Фродо]] та [[sam|Сему]] відбитися від Шелоб у темряві Торех Унґолу й здолати закляття Сторожів біля воріт Кіріт Унґолу. У самому серці [[orodruin|Ородруїну]] світло фіала згасло перед тінню Мордору, але згодом повернулося; [[frodo]] забрав його із собою на Захід.',
    owners: [
      {
        ownerSlug: 'galadriel',
        ownerName: NAMES.galadriel,
        from: at('TA', 3019),
        to: at('TA', 3019),
        note: 'Створила фіал у [[lorien|Лотлорієні]] для Хранителя Персня.',
      },
      {
        ownerSlug: 'frodo',
        ownerName: NAMES.frodo,
        from: at('TA', 3019),
        to: at('TA', 3021),
        note: 'Ніс у Мордор і взяв із собою на Білий Корабель.',
      },
      {
        ownerSlug: 'sam',
        ownerName: NAMES.sam,
        from: at('TA', 3019),
        to: at('TA', 3019),
        note: 'Застосував фіал у поєдинку з Шелоб і біля вежі Кіріт Унґол.',
      },
    ],
    placeSlugs: ['lorien', 'minas-morgul', 'orodruin', 'grey-havens'],
    sources: [
      { book: 'lotr-fotr', section: 'кн. II, розд. 8 «Прощання з Лорієном»' },
      { book: 'lotr-tt', section: 'кн. IV, розд. 9–10' },
    ],
  },
  {
    slug: 'sting',
    name: NAMES.sting,
    kind: 'weapon',
    createdNote: 'Викуваний ельфами Ґондоліна в Першу епоху.',
    makerName: NAMES['gondolin-smiths'],
    summary:
      'Ельфійський кинджал із Ґондоліна, що став мечем для гобітів і сяяв синім при наближенні орків.',
    retelling:
      'Викуваний ковалями прихованого міста Ґондоліна в Першу епоху, цей довгий ельфійський ніж пролежав тисячоліття, доки [[bilbo]] не знайшов його в печері тролів у 2941 році. Для гобіта він став ідеальним мечем, а синій відблиск леза попереджав про близькість орків. Більбо нарік його Жалом після бою з гігантськими павуками Лихолісся, а у 3018 році в [[rivendell|Рівенделі]] подарував [[frodo|Фродо]]. У Мордорі саме [[sam]] пронизав Жалом павучиху Шелоб, врятувавши життя свого друга; згодом [[frodo]] залишив меч [[sam|Сему]].',
    owners: [
      {
        ownerSlug: 'bilbo',
        ownerName: NAMES.bilbo,
        from: at('TA', 2941),
        to: at('TA', 3018),
        note: 'Знайшов у печері тролів і назвав Жалом у Лихоліссі.',
      },
      {
        ownerSlug: 'frodo',
        ownerName: NAMES.frodo,
        from: at('TA', 3018),
        to: at('TA', 3019),
        note: 'Отримав у [[rivendell|Рівенделі]] перед походом Братства.',
      },
      {
        ownerSlug: 'sam',
        ownerName: NAMES.sam,
        from: at('TA', 3019),
        to: at('FO', 61),
        note: 'Здолав Жалом Шелоб; успадкував клинок від [[frodo|Фродо]].',
      },
    ],
    placeSlugs: ['rivendell', 'woodland-realm', 'moria', 'orodruin', 'shire'],
    sources: [
      { book: 'hobbit', section: 'Розд. 2 «Бараняча печеня», розд. 8 «Мухи й павуки»' },
      { book: 'lotr-fotr', section: 'кн. II, розд. 3 «Перстень іде на південь»' },
    ],
  },
  {
    slug: 'mithril-coat',
    name: NAMES['mithril-coat'],
    kind: 'armour',
    createdNote: 'Викувана ґномами Еребору до ТЕ 2770 для юного ельфійського княжича.',
    makerName: NAMES['erebor-dwarves'],
    summary: 'Кольчуга зі справжнього срібла-мітрилу, дорожча за всю Гобітанію.',
    retelling:
      'Виготовлена з кілець мітрилу — найціннішого металу [[moria|Морії]] — легка, мов лляна сорочка, і твердіша за драконову луску, ця кольчуга лежала серед скарбів [[erebor|Еребору]]. У 2941 році [[thorin]] подарував її [[bilbo|Більбо]] як першу частку нагороди. Згодом Більбо виставив її в музеї Мічел Делвінґа, але забрав із собою й у [[rivendell|Рівенделі]] віддав [[frodo|Фродо]]. У [[moria|Морії]] кольчуга врятувала [[frodo|Фродо]] від списа ватажка орків, а в Кіріт Унґолі через неї орки перебили одне одного, після чого її виніс Вуста Саурона перед [[black-gate|Чорною Брамою]] і повернув [[gandalf]].',
    owners: [
      {
        ownerSlug: 'thorin',
        ownerName: NAMES.thorin,
        from: at('TA', 2941),
        to: at('TA', 2941),
        note: 'Подарував кольчугу [[bilbo|Більбо]] зі скарбниці [[erebor|Еребору]].',
      },
      {
        ownerSlug: 'bilbo',
        ownerName: NAMES.bilbo,
        from: at('TA', 2941),
        to: at('TA', 3018),
        note: 'Приніс до [[shire|Гобітанії]], а згодом передав [[frodo|Фродо]].',
      },
      {
        ownerSlug: 'frodo',
        ownerName: NAMES.frodo,
        from: at('TA', 3018),
        to: at('TA', 3021),
        note: 'Врятований нею в [[moria|Морії]]; повернув кольчугу після [[morannon|Мораннону]].',
      },
    ],
    placeSlugs: ['erebor', 'shire', 'rivendell', 'moria', 'black-gate'],
    sources: [
      { book: 'hobbit', section: 'Розд. 13 «Нікого немає вдома»' },
      { book: 'lotr-fotr', section: 'кн. II, розд. 3–5' },
    ],
  },
  {
    slug: 'horn-of-boromir',
    name: NAMES['horn-of-boromir'],
    kind: 'heirloom',
    createdNote:
      'Зроблений за намісника Воронділя Мисливця (бл. ТЕ 2000) із рогу дикого тура Руну.',
    destroyed: at('TA', 3019),
    fateNote: 'Розколотий навпіл у останньому бою Боромира; уламки принесло Андуїном до Ґондору.',
    makerName: NAMES.vorondil,
    summary:
      'Сріблом окований ріг спадкоємців намісників Ґондору, чий поклик лунав по всій країні.',
    retelling:
      'Виготовлений із рогу велетенського білого бика Арава, якого вполював Воронділь Мисливець на далекому сході, Великий Ріг передавався старшому синові кожного намісника Ґондору. Вважалося, що якщо просурмити в нього в межах Ґондору, поклик почують і прийдуть на поміч. [[boromir]] просурмив у ріг перед виходом Братства з [[rivendell|Рівендела]] й востаннє — 26 лютого 3019 року біля Амон Гену, відбиваючись від урук-гаїв; той звук долинув аж до [[minas-tirith|Мінас-Тіріта]]. У бою ріг розколовся навпіл, і його уламки течія принесла до [[denethor|Денетора]] й [[faramir|Фарамира]] як звістку про смерть Боромира.',
    owners: [
      {
        ownerName: NAMES.vorondil,
        from: at('TA', 2000),
        to: at('TA', 2029),
        note: 'Перший власник, що здобув ріг дикого тура в землях Руну.',
      },
      {
        ownerSlug: 'boromir',
        ownerName: NAMES.boromir,
        from: at('TA', 2984),
        to: at('TA', 3019),
        note: 'Останній носій; сурмив у нього в останньому бою біля Амон Гену.',
      },
    ],
    placeSlugs: ['minas-tirith', 'rivendell'],
    sources: [
      { book: 'lotr-tt', section: 'кн. III, розд. 1 «Відхід Боромира»' },
      { book: 'lotr-rotk', section: 'кн. V, розд. 1 «Мінас-Тіріт»' },
    ],
  },
  {
    slug: 'arkenstone',
    name: NAMES.arkenstone,
    kind: 'jewel',
    createdNote: 'Знайдений глибоко під Еребором за Траїна I після ТЕ 1999 й огранований ґномами.',
    fateNote: 'Покладений на груди Торіна II у його гробниці під Самотньою горою.',
    makerName: NAMES['thrain-i'],
    summary: 'Серце Гори — самоцвіт-самород із надр Еребору, королівська реліквія Дому Дюріна.',
    retelling:
      'Білий самоцвіт, що вбирав будь-яке світло й повертав його тисячами іскор, Аркенстон став символом влади королів Під Горою. Втрачений під час навали Смоґа у 2770 році, він став головною метою [[thorin|Торіна Дубощита]]. Та першим камінь знайшов [[bilbo]], який таємно передав його [[bard|Барду]] й Трандуїлу, аби змусити засліпленого жадібністю [[thorin|Торіна]] до миру. Після загибелі [[thorin|Торіна]] в [[five-armies|битві П\u2019яти воїнств]] [[bard]] поклав Серце Гори на груди полеглого короля в глибокій гробниці під [[erebor|Еребором]].',
    owners: [
      {
        ownerName: NAMES['thrain-i'],
        from: at('TA', 1999),
        to: at('TA', 2190),
        note: 'Знайшов камінь у коренях Самотньої гори.',
      },
      {
        ownerSlug: 'bilbo',
        ownerName: NAMES.bilbo,
        from: at('TA', 2941),
        to: at('TA', 2941),
        note: 'Знайшов у купі скарбів Смоґа й передав [[bard|Барду]] заради миру.',
      },
      {
        ownerSlug: 'bard',
        ownerName: NAMES.bard,
        from: at('TA', 2941),
        to: at('TA', 2941),
        note: 'Використав як заставу на переговорах і повернув у гробницю [[thorin|Торіна]].',
      },
      {
        ownerSlug: 'thorin',
        ownerName: NAMES.thorin,
        from: at('TA', 2941),
        to: at('TA', 2941),
        note: 'Похований із Серцем Гори на грудях.',
      },
    ],
    placeSlugs: ['erebor', 'dale'],
    sources: [{ book: 'hobbit', section: 'Розд. 13, 16 «Злодій уночі», 18' }],
  },
  {
    slug: 'elessar',
    name: NAMES.elessar,
    kind: 'jewel',
    createdNote:
      'За переказами — творіння Енерділя в Ґондоліні (ПЕ) або Келебрімбора в Ереґіоні (ДЕ).',
    makerName: NAMES.celebrimbor,
    summary: 'Зелений Ельфійський камінь у срібній оправі у формі орла — дар Ґаладріель Араґорну.',
    retelling:
      'Чистий зелений самоцвіт, оправлений у срібну брошку у вигляді орла з розпростертими крилами, дарував зцілення й оновлення всьому, на що дивився його власник. [[galadriel]] зберігала камінь для нареченого своєї онуки Арвен і в лютому 3019 року в [[lorien|Лотлорієні]] вручила його [[aragorn|Араґорну]] як знак надії. Коли [[aragorn]] увійшов до [[minas-tirith|Мінас-Тіріта]] після [[pelennor|битви на Пеленнорі]], мешканці міста нарекли його Елессаром — Ельфійським каменем, і це ім\u2019я стало його королівським титулом.',
    owners: [
      {
        ownerSlug: 'galadriel',
        ownerName: NAMES.galadriel,
        from: at('SA', 1200),
        to: at('TA', 3019),
        note: 'Зберігала камінь і передала його [[aragorn|Араґорну]] в [[lorien|Лотлорієні]].',
      },
      {
        ownerSlug: 'aragorn',
        ownerName: NAMES.aragorn,
        from: at('TA', 3019),
        to: at('FO', 120),
        note: 'Носив камінь на грудях і прийняв його ім\u2019я як королівське.',
      },
    ],
    placeSlugs: ['lorien', 'minas-tirith'],
    note: 'У «Незакінчених оповідях» наведено дві суперечливі версії походження Елессара: в одній камінь створив Енерділь у Ґондоліні, а Олорін (Ґандальф) приніс його Ґаладріель із Валінору; в іншій Келебрімбор викував другий, менш сяйний камінь в Ереґіоні спеціально для Ґаладріель.',
    sources: [
      { book: 'lotr-fotr', section: 'кн. II, розд. 8 «Прощання з Лорієном»' },
      { book: 'unfinished-tales', section: 'Част. II, розд. 4 «Елессар»' },
    ],
  },
  {
    slug: 'narya',
    name: NAMES.narya,
    kind: 'ring',
    created: at('SA', 1590),
    fateNote: 'Утратив силу після знищення Єдиного Персня; унесений Ґандальфом за Море у ТЕ 3021.',
    makerName: NAMES.celebrimbor,
    summary: 'Перстень Вогню, один із Трьох Ельфійських перснів, таємний дар Кірдана Ґандальфу.',
    retelling:
      'Викуваний Келебрімбором в Ереґіоні без участі [[sauron|Саурона]], Нар\u2019я — Червоний перстень із рубіном — мав силу запалювати серця відвагою й берегти від зневіри та втоми світу. Спершу його носив Ґіл-ґалад, який перед Війною Останнього Союзу передав перстень Кірдану Корабелу. Коли близько 1000 року Третьої епохи до [[grey-havens|Сірих Гаваней]] прибув [[gandalf]], Кірдан провидів його справжню велич і віддав йому Нар\u2019ю на підмогу в нелегких трудах. [[gandalf]] тримав перстень у таємниці до самого кінця Війни Персня й відкрито носив його лише на шляху до [[grey-havens|Сірих Гаваней]].',
    owners: [
      {
        ownerName: NAMES['gil-galad'],
        from: at('SA', 1693),
        to: at('SA', 3430),
        note: 'Отримав перстень від Келебрімбора напередодні війни в Ереґіоні.',
      },
      {
        ownerName: NAMES.cirdan,
        from: at('SA', 3430),
        to: at('TA', 1000),
        note: 'Зберігав у [[grey-havens|Сірих Гаванях]] і передав [[gandalf|Ґандальфу]].',
      },
      {
        ownerSlug: 'gandalf',
        ownerName: NAMES.gandalf,
        from: at('TA', 1000),
        to: at('TA', 3021),
        note: 'Таємно носив упродовж двох тисячоліть і відвіз за Море.',
      },
    ],
    placeSlugs: ['grey-havens', 'minas-tirith'],
    sources: [
      { book: 'lotr-rotk', section: 'кн. VI, розд. 9 «Сірі Гавані»' },
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 1000)' },
      { book: 'silmarillion', section: 'Про Персні Влади і Третю епоху' },
    ],
  },
];

const bySlug = new Map(ARTIFACTS.map((a) => [a.slug, a]));

export function artifactBySlug(slug: string): Artifact | undefined {
  return bySlug.get(slug);
}
