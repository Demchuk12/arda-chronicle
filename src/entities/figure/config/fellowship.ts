import { NAMES } from '@shared/config';
import type { ArdaDate, EraId } from '@shared/lib';
import type { Figure } from '../model/figure.types';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });

export const FELLOWSHIP_AND_HOBBITS: readonly Figure[] = [
  {
    slug: 'frodo',
    name: NAMES.frodo,
    race: 'hobbit',
    born: at('TA', 2968),
    departed: at('TA', 3021),
    allegiance: ['Гобітанія', 'Братство Персня'],
    summary: 'Хранитель Єдиного Персня, який пройшов шлях від Гобітанії до Ородруїну.',
    retelling:
      'Племінник і спадкоємець [[bilbo|Більбо Торбина]], Фродо успадкував [[one-ring|Єдиний Перстень]] у 3001 році й сімнадцять років потому дізнався від [[gandalf|Ґандальфа]] його справжню природу. На [[event-council-of-elrond|Раді в Елронда]] він добровільно взяв на себе тягар донести Перстень до [[orodruin|Ородруїну]]. Поранений на [[weathertop|Буревії]] клинком [[witch-king|Короля-чарівника]], він дійшов до Тріщини Долі разом із [[sam|Семом]] і [[gollum|Ґолумом]]. Хоч на самому краю воля Персня здолала його, милосердя до [[gollum|Ґолума]] забезпечило знищення зла. Рани від клинка й Персня не загоїлися повністю, тож у 3021 році Фродо відплив із [[grey-havens|Сірих Гаваней]] на Захід.',
    timeline: [
      { date: at('TA', 2968), text: 'Народження в [[shire|Гобітанії]].', placeSlug: 'shire' },
      {
        date: at('TA', 3001),
        text: 'Успадковує Торбин Кут і [[one-ring|Перстень]] від [[bilbo|Більбо]].',
        placeSlug: 'shire',
      },
      {
        date: at('TA', 3018),
        text: 'Поранений на [[weathertop|Буревії]]; бере місію на [[event-council-of-elrond|Раді в Елронда]].',
        placeSlug: 'rivendell',
        eventSlug: 'event-council-of-elrond',
      },
      {
        date: at('TA', 3019),
        text: 'Досягає [[orodruin|Ородруїну]]; знищення [[one-ring|Єдиного Персня]].',
        placeSlug: 'orodruin',
        eventSlug: 'event-ring-destroyed',
      },
      {
        date: at('TA', 3021),
        text: 'Відпливає за Море із [[grey-havens|Сірих Гаваней]].',
        placeSlug: 'grey-havens',
        eventSlug: 'event-grey-havens-departure',
      },
    ],
    battleSlugs: [],
    artifactSlugs: ['one-ring', 'sting', 'mithril-coat', 'phial-of-galadriel'],
    placeSlugs: [
      'shire',
      'bree',
      'weathertop',
      'rivendell',
      'moria',
      'lorien',
      'orodruin',
      'grey-havens',
    ],
    sources: [
      { book: 'lotr-fotr', section: 'кн. I–II' },
      { book: 'lotr-rotk', section: 'кн. VI, розд. 3 «Судна гора», розд. 9 «Сірі Гавані»' },
    ],
  },
  {
    slug: 'sam',
    name: NAMES.sam,
    race: 'hobbit',
    born: at('TA', 2980),
    departed: at('FO', 61),
    allegiance: ['Гобітанія', 'Братство Персня'],
    summary:
      'Садівник і найвірніший супутник Фродо, рятівник походу в Мордорі та семиразовий мер Гобітанії.',
    retelling:
      'Семвайз вирушив із [[frodo|Фродо]] спершу як слуга й друг, але в Мордорі став опорою всього походу. Він бився з Шелоб за допомогою [[sting|Жала]] і [[phial-of-galadriel|Фіала Ґаладріель]], визволив [[frodo|Фродо]] з вежі Кіріт Унґол, ненадовго сам ніс [[one-ring|Єдиний Перстень]] і відмовився від його спокус, а на схилах [[orodruin|Ородруїну]] виніс знесиленого друга на плечах. Після війни Сем відновив сади [[shire|Гобітанії]] даром [[galadriel|Ґаладріель]], сім разів обирався мером, а після смерті дружини Розі у 61 році Четвертої епохи відплив на Захід як останній із Хранителів Персня.',
    timeline: [
      { date: at('TA', 2980), text: 'Народження в [[shire|Гобітанії]].', placeSlug: 'shire' },
      {
        date: at('TA', 3018),
        text: 'Входить до Братства Персня в [[rivendell|Рівенделі]].',
        placeSlug: 'rivendell',
        eventSlug: 'event-council-of-elrond',
      },
      {
        date: at('TA', 3019),
        text: 'Рятує [[frodo|Фродо]] від Шелоб і доводить його до [[orodruin|Ородруїну]].',
        placeSlug: 'orodruin',
        eventSlug: 'event-ring-destroyed',
      },
      {
        date: at('FO', 61),
        text: 'Залишає Червону книгу доньці й відпливає із [[grey-havens|Сірих Гаваней]].',
        placeSlug: 'grey-havens',
      },
    ],
    battleSlugs: [],
    artifactSlugs: ['one-ring', 'sting', 'phial-of-galadriel'],
    placeSlugs: ['shire', 'rivendell', 'lorien', 'orodruin', 'grey-havens'],
    sources: [
      { book: 'lotr-tt', section: 'кн. IV, розд. 10 «Вибір пана Семвайза»' },
      { book: 'lotr-rotk', section: 'кн. VI, розд. 1–3; Додаток Б (ЧЕ 61)' },
    ],
  },
  {
    slug: 'merry',
    name: NAMES.merry,
    race: 'hobbit',
    born: at('TA', 2982),
    lifeNote:
      'Рік смерті не зафіксовано; у ЧЕ 63 вирушив із Піпіном до Рогану й Ґондору, де й спочив.',
    allegiance: ['Гобітанія', 'Братство Персня', 'Роган'],
    summary: 'Гобіт із Бакленду, лицар Рогану, який допоміг Еовін знищити Короля-чарівника.',
    retelling:
      'Кмітливий і рішучий Меріадок допоміг організувати втечу [[frodo|Фродо]] з [[shire|Гобітанії]] й пройшов із Братством до Амон Гену. Потрапивши в полон до урук-гаїв разом із [[pippin|Піпіном]], він утік у [[fangorn|Фанґорн]], де гобіти розбудили ентів на похід проти [[isengard|Ізенґарду]]. Згодом Мері присягнув на службу королю [[theoden|Теодену]], таємно поїхав із [[eowyn|Еовін]] на [[pelennor|Пеленнорські поля]] й ударом давнім арнорським клинком зруйнував чари [[witch-king|Короля-чарівника]], відкривши [[eowyn|Еовін]] шлях до смертельного удару. Повернувшись додому, очолив гобітів у битві при [[bywater|Приводді]].',
    timeline: [
      { date: at('TA', 2982), text: 'Народження в Бакленді.', placeSlug: 'shire' },
      {
        date: at('TA', 3019),
        text: 'Втеча у [[fangorn|Фанґорн]] і падіння [[isengard|Ізенґарду]].',
        placeSlug: 'fangorn',
      },
      {
        date: at('TA', 3019),
        text: 'Бере участь у знищенні [[witch-king|Короля-чарівника]] в [[pelennor|битві на Пеленнорі]].',
        placeSlug: 'minas-tirith',
        battleSlug: 'pelennor',
      },
      {
        date: at('TA', 3019),
        text: 'Керує гобітами в битві при [[bywater|Приводді]].',
        placeSlug: 'bywater',
      },
    ],
    battleSlugs: ['pelennor'],
    artifactSlugs: [],
    placeSlugs: ['shire', 'rivendell', 'fangorn', 'isengard', 'edoras', 'minas-tirith', 'bywater'],
    sources: [
      {
        book: 'lotr-rotk',
        section: 'кн. V, розд. 6 «Битва на Пеленнорських полях», кн. VI, розд. 8',
      },
      { book: 'lotr-appendices', section: 'Додаток Б (ЧЕ 63)' },
    ],
  },
  {
    slug: 'pippin',
    name: NAMES.pippin,
    race: 'hobbit',
    born: at('TA', 2990),
    lifeNote:
      'Рік смерті не зафіксовано; у ЧЕ 63 вирушив із Мері до Ґондору й похований біля короля Елессара.',
    allegiance: ['Гобітанія', 'Братство Персня', 'Ґондор'],
    summary:
      'Наймолодший учасник Братства Персня, вартовий Цитаделі Ґондору й згодом Тан Гобітанії.',
    retelling:
      'Переґрін Тук вирушив у похід наймолодшим і найбезтурботнішим, але війна загартувала його. Після полону в орків і походу ентів на [[isengard|Ізенґард]] він зазирнув у [[orthanc-palantir|палантір Ортанка]], ненавмисно переконавши [[sauron|Саурона]], що Перстень — у руках [[saruman|Сарумана]]. [[gandalf]] відвіз його до [[minas-tirith|Мінас-Тіріта]], де Піпін присягнув [[denethor|Денетору II]] за жертву [[boromir|Боромира]], врятував [[faramir|Фарамира]] від вогнища й бився з тролем при [[morannon|Моранноні]]. Після повернення підняв Туків проти розбійників у [[bywater|Приводді]].',
    timeline: [
      { date: at('TA', 2990), text: 'Народження в [[shire|Гобітанії]].', placeSlug: 'shire' },
      {
        date: at('TA', 3019),
        text: 'Зазирає в [[orthanc-palantir|палантір Ортанка]]; їде з [[gandalf|Ґандальфом]] до [[minas-tirith|Мінас-Тіріта]].',
        placeSlug: 'minas-tirith',
      },
      {
        date: at('TA', 3019),
        text: 'Б’ється в лавах Ґондору у [[morannon|битві при Моранноні]].',
        placeSlug: 'black-gate',
        battleSlug: 'morannon',
      },
      {
        date: at('TA', 3019),
        text: 'Приводить підкріплення Туків до [[bywater|Приводдя]].',
        placeSlug: 'bywater',
      },
    ],
    battleSlugs: ['morannon'],
    artifactSlugs: ['orthanc-palantir'],
    placeSlugs: [
      'shire',
      'rivendell',
      'fangorn',
      'isengard',
      'minas-tirith',
      'black-gate',
      'bywater',
    ],
    sources: [
      { book: 'lotr-rotk', section: 'кн. V, розд. 1, 7, 10; кн. VI, розд. 8' },
      { book: 'lotr-appendices', section: 'Додаток Б (ЧЕ 63)' },
    ],
  },
  {
    slug: 'bilbo',
    name: NAMES.bilbo,
    race: 'hobbit',
    born: at('TA', 2890),
    departed: at('TA', 3021),
    allegiance: ['Гобітанія', 'Загін Торіна'],
    summary:
      'Зламувач походу до Еребору, знахідник Єдиного Персня й автор Червоної книги Західного Порубіжжя.',
    retelling:
      'За наполяганням [[gandalf|Ґандальфа]] шанований гобіт із Торбиного Кута приєднався до загону [[thorin|Торіна Дубощита]] в поході до [[erebor|Еребору]]. У тунелях під Мглистими горами Більбо знайшов [[one-ring|Єдиний Перстень]] і в грі в загадки перехитрив [[gollum|Ґолума]], пожалівши його життя. З [[sting|Жалом]] і [[mithril-coat|мітриловою кольчугою]] він визволив ґномів у Лихоліссі, розвідав слабке місце Смоґа й передав [[arkenstone|Аркенстон]] [[bard|Барду]], намагаючись відвернути війну. У 3001 році він добровільно залишив Перстень [[frodo|Фродо]] й оселився в [[rivendell|Рівенделі]], де перекладав ельфійські перекази до відплиття за Море у 3021 році.',
    timeline: [
      { date: at('TA', 2890), text: 'Народження в [[shire|Гобітанії]].', placeSlug: 'shire' },
      {
        date: at('TA', 2941),
        text: 'Похід до [[erebor|Еребору]], знахідка [[one-ring|Персня]] та [[five-armies|битва П\u2019яти воїнств]].',
        placeSlug: 'erebor',
        battleSlug: 'five-armies',
        eventSlug: 'event-quest-of-erebor',
      },
      {
        date: at('TA', 3001),
        text: 'Залишає Перстень [[frodo|Фродо]] і переїздить до [[rivendell|Рівендела]].',
        placeSlug: 'rivendell',
      },
      {
        date: at('TA', 3021),
        text: 'Відпливає на Захід із [[grey-havens|Сірих Гаваней]].',
        placeSlug: 'grey-havens',
        eventSlug: 'event-grey-havens-departure',
      },
    ],
    battleSlugs: ['five-armies'],
    artifactSlugs: ['one-ring', 'sting', 'mithril-coat', 'arkenstone'],
    placeSlugs: ['shire', 'rivendell', 'woodland-realm', 'esgaroth', 'erebor', 'grey-havens'],
    sources: [
      { book: 'hobbit', section: 'Розд. 1–19' },
      { book: 'lotr-fotr', section: 'кн. I, розд. 1 «Довгоочікувана гостина»' },
    ],
  },
  {
    slug: 'gandalf',
    name: NAMES.gandalf,
    race: 'maia',
    departed: at('TA', 3021),
    lifeNote: 'Мая Олорін, створений до постання Арди; прибув у Середзем\u2019я бл. ТЕ 1000.',
    allegiance: ['Істарі', 'Біла Рада', 'Братство Персня'],
    summary: 'Наймудріший з Істарі, хранитель персня Нар’я і натхненник опору проти Саурона.',
    retelling:
      'Посланий Валар у Середзем\u2019я близько 1000 року Третьої епохи, Олорін отримав від Кірдана у [[grey-havens|Сірих Гаванях]] перстень [[narya|Нар\u2019ю]], щоб розпалювати відвагу в серцях вільних народів. Дві тисячі років він мандрував під іменем Ґандальфа Сірого, викрив присутність [[sauron|Саурона]] в [[dol-guldur|Дол Ґулдурі]] й підготував [[event-quest-of-erebor|похід до Еребору]]. У [[moria|Морії]] він пожертвував собою в бою з балроґом, але повернувся як Ґандальф Білий, зламав владу [[saruman|Сарумана]] в [[edoras|Едорасі]] й [[isengard|Ізенґарді]], очолив оборону [[minas-tirith|Мінас-Тіріта]] й провів військо Заходу під [[black-gate|Чорну Браму]]. Виконавши місію, відплив на Захід у 3021 році.',
    timeline: [
      {
        date: at('TA', 1000),
        text: 'Прибуває до [[grey-havens|Сірих Гаваней]] і отримує [[narya|Нар\u2019ю]].',
        placeSlug: 'grey-havens',
        eventSlug: 'event-istari-arrival',
      },
      {
        date: at('TA', 2941),
        text: 'Сприяє вигнанню [[sauron|Саурона]] з [[dol-guldur|Дол Ґулдуру]] й бере участь у [[five-armies|битві П\u2019яти воїнств]].',
        placeSlug: 'erebor',
        battleSlug: 'five-armies',
      },
      {
        date: at('TA', 3019),
        text: 'Перемагає балроґа в [[moria|Морії]], приводить підмогу до [[hornburg|Горнбурга]], боронить [[minas-tirith|Мінас-Тіріт]] і б\u2019ється при [[morannon|Моранноні]].',
        placeSlug: 'minas-tirith',
        battleSlug: 'pelennor',
      },
      {
        date: at('TA', 3021),
        text: 'Відпливає за Море із [[grey-havens|Сірих Гаваней]].',
        placeSlug: 'grey-havens',
        eventSlug: 'event-grey-havens-departure',
      },
    ],
    battleSlugs: ['five-armies', 'hornburg', 'pelennor', 'morannon'],
    artifactSlugs: ['narya'],
    placeSlugs: [
      'grey-havens',
      'shire',
      'rivendell',
      'moria',
      'dol-guldur',
      'edoras',
      'helms-deep',
      'isengard',
      'minas-tirith',
      'black-gate',
      'erebor',
    ],
    sources: [
      { book: 'lotr-tt', section: 'кн. III, розд. 5 «Білий вершник»' },
      { book: 'unfinished-tales', section: 'Част. IV, розд. 2 «Істарі»' },
    ],
  },
  {
    slug: 'aragorn',
    name: NAMES.aragorn,
    race: 'man',
    born: at('TA', 2931),
    died: at('FO', 120),
    allegiance: [
      'Слідопити Півночі',
      'Братство Персня',
      'Возз\u2019єднане королівство Арнору і Ґондору',
    ],
    heraldry: {
      emblem: 'elendil',
      title: 'Стяг Еленділа',
      blazon:
        'На чорному полі — Біле Дерево у цвіті під сімома семипроменевими зорями й срібною крилатою короною.',
    },
    summary:
      'Спадкоємець Ісілдура, вождь слідопитів Півночі й король Елессар Возз\u2019єднаного королівства.',
    retelling:
      'Вихований у [[rivendell|Рівенделі]] під іменем Естель, Араґорн дізнався про своє походження у двадцять років, отримав уламки [[narsil-anduril|Нарсіла]] й полюбив Арвен, доньку [[elrond|Елронда]]. Десятиліттями він служив Рогану й Ґондору під іменем Торонґіля, охороняв кордони [[shire|Гобітанії]] й вистежував [[gollum|Ґолума]]. У 3018 році він провів гобітів із [[bree|Брі]] до [[rivendell|Рівендела]], з перекутим мечем [[narsil-anduril|Андурілом]] очолив Братство після падіння [[gandalf|Ґандальфа]], бився при [[hornburg|Горнбурзі]], пройшов Стежкою Мертвих, переломив [[pelennor|битву на Пеленнорі]] й повів військо під [[morannon|Мораннон]]. Коронований 1 травня 3019 року, він правив 122 роки в мирі та злагоді.',
    timeline: [
      {
        date: at('TA', 2931),
        text: 'Народження; згодом переховується в [[rivendell|Рівенделі]].',
        placeSlug: 'rivendell',
      },
      {
        date: at('TA', 3018),
        text: 'Зустрічає [[frodo|Фродо]] у [[bree|Брі]]; бере участь у [[event-council-of-elrond|Раді в Елронда]].',
        placeSlug: 'bree',
        eventSlug: 'event-council-of-elrond',
      },
      {
        date: at('TA', 3019),
        text: 'Б’ється при [[hornburg|Горнбурзі]], прибуває на [[pelennor|Пеленнор]], командує при [[morannon|Моранноні]] й коронується в [[minas-tirith|Мінас-Тіріті]].',
        placeSlug: 'minas-tirith',
        eventSlug: 'event-coronation-elessar',
      },
      {
        date: at('FO', 120),
        text: 'Добровільно відходить із життя в [[minas-tirith|Мінас-Тіріті]] у віці 210 років.',
        placeSlug: 'minas-tirith',
      },
    ],
    battleSlugs: ['hornburg', 'pelennor', 'morannon'],
    artifactSlugs: ['narsil-anduril', 'orthanc-palantir', 'elessar'],
    placeSlugs: [
      'rivendell',
      'bree',
      'weathertop',
      'moria',
      'lorien',
      'edoras',
      'helms-deep',
      'minas-tirith',
      'black-gate',
    ],
    sources: [
      { book: 'lotr-rotk', section: 'кн. V–VI' },
      { book: 'lotr-appendices', section: 'Додаток А, част. I (v) «Повість про Араґорна й Арвен»' },
    ],
  },
  {
    slug: 'legolas',
    name: NAMES.legolas,
    race: 'elf',
    departed: at('FO', 120),
    lifeNote: 'Рік народження в книгах не вказано; походив із синдарів Лісового королівства.',
    allegiance: ['Лісове королівство', 'Братство Персня'],
    summary: 'Син короля Трандуїла, лучник Братства Персня й нерозлучний друг Ґімлі.',
    retelling:
      'Посланий батьком до [[rivendell|Рівендела]] зі звісткою про втечу [[gollum|Ґолума]], Леґолас увійшов до Братства Персня як представник ельфів. Його гострий зір і безпомильний лук не раз рятували супутників від [[moria|Морії]] до [[black-gate|Чорної Брами]]. Під час походу зародилася його нечувана дружба з ґномом [[gimli|Ґімлі]], що зцілила давню ворожнечу їхніх народів. Після війни Леґолас оселив колонію лісових ельфів в Ітілієні, а після смерті короля [[aragorn|Елессара]] у 120 році Четвертої епохи збудував сірий корабель і відплив на Захід, узявши із собою [[gimli|Ґімлі]].',
    timeline: [
      {
        date: at('TA', 3018),
        text: 'Прибуває з [[woodland-realm|Лісового королівства]] на [[event-council-of-elrond|Раду в Елронда]].',
        placeSlug: 'rivendell',
        eventSlug: 'event-council-of-elrond',
      },
      {
        date: at('TA', 3019),
        text: 'Б’ється при [[hornburg|Горнбурзі]], проходить Стежкою Мертвих, воює на [[pelennor|Пеленнорі]] й при [[morannon|Моранноні]].',
        placeSlug: 'helms-deep',
        battleSlug: 'hornburg',
      },
      {
        date: at('FO', 120),
        text: 'Відпливає за Море разом із [[gimli|Ґімлі]].',
        placeSlug: 'grey-havens',
      },
    ],
    battleSlugs: ['hornburg', 'pelennor', 'morannon'],
    artifactSlugs: [],
    placeSlugs: [
      'woodland-realm',
      'rivendell',
      'moria',
      'lorien',
      'helms-deep',
      'minas-tirith',
      'black-gate',
    ],
    sources: [
      { book: 'lotr-fotr', section: 'кн. II, розд. 2–3' },
      { book: 'lotr-appendices', section: 'Додаток А, част. III; Додаток Б (ЧЕ 120)' },
    ],
  },
  {
    slug: 'gimli',
    name: NAMES.gimli,
    race: 'dwarf',
    born: at('TA', 2879),
    departed: at('FO', 120),
    lifeNote:
      'За переказом, у ЧЕ 120 відплив на Захід із Леґоласом — єдиний ґном, удостоєний такої честі.',
    allegiance: ['Еребор', 'Братство Персня'],
    summary: 'Син Ґлоїна, воїн Братства Персня, Друг Ельфів і володар Сяючих печер Аґларонду.',
    retelling:
      'Нащадок Дому Дюріна з [[erebor|Еребору]], Ґімлі прибув до [[rivendell|Рівендела]] разом із батьком Ґлоїном і став представником ґномів у Братстві Персня. Вражений мудрістю й красою [[galadriel|Ґаладріель]] у [[lorien|Лотлорієні]], він попросив лише одну волосину й отримав три, ставши другом ельфів і побратимом [[legolas|Леґоласа]]. Ґімлі проявив виняткову доблесть при [[hornburg|Горнбурзі]], на [[pelennor|Пеленнорі]] та при [[morannon|Моранноні]]. У Четверту епоху він заснував володіння в Сяючих печерах [[helms-deep|Гельмового Яру]] й викував для [[minas-tirith|Мінас-Тіріта]] нову браму з мітрилу й сталі.',
    timeline: [
      {
        date: at('TA', 2879),
        text: 'Народження в Синіх горах; згодом переселяється до [[erebor|Еребору]].',
        placeSlug: 'erebor',
      },
      {
        date: at('TA', 3018),
        text: 'Входить до Братства Персня на [[event-council-of-elrond|Раді в Елронда]].',
        placeSlug: 'rivendell',
        eventSlug: 'event-council-of-elrond',
      },
      {
        date: at('TA', 3019),
        text: 'Отримує три волосини [[galadriel|Ґаладріель]]; б\u2019ється при [[hornburg|Горнбурзі]], [[pelennor|Пеленнорі]] та [[morannon|Моранноні]].',
        placeSlug: 'helms-deep',
        battleSlug: 'hornburg',
      },
      {
        date: at('FO', 120),
        text: 'За переказом, вирушає за Море з [[legolas|Леґоласом]].',
        placeSlug: 'grey-havens',
      },
    ],
    battleSlugs: ['hornburg', 'pelennor', 'morannon'],
    artifactSlugs: [],
    placeSlugs: [
      'erebor',
      'rivendell',
      'moria',
      'lorien',
      'helms-deep',
      'minas-tirith',
      'black-gate',
    ],
    sources: [
      { book: 'lotr-fotr', section: 'кн. II, розд. 8 «Прощання з Лорієном»' },
      { book: 'lotr-appendices', section: 'Додаток А, част. III «Народ Дюріна»' },
    ],
  },
  {
    slug: 'gollum',
    name: NAMES.gollum,
    race: 'hobbit',
    born: at('TA', 2430),
    died: at('TA', 3019),
    lifeNote:
      'Рік народження приблизний (за оцінкою, бл. ТЕ 2430); належав до річкового племені стуорів, спорідненого з гобітами.',
    allegiance: ['Жодної (підвладний Єдиному Персню)'],
    summary:
      'Колишній гобіт Смеаґол, спотворений п\u2019ятьма століттями володіння Єдиним Перснем.',
    retelling:
      'Близько 2463 року Смеаґол убив свого родича Деаґола на [[gladden-fields-vale|Ірисних полях]], щоб заволодіти знайденим у річці [[one-ring|Єдиним Перснем]]. Вигнаний ріднею, він сховався під Мглистими горами, де Перстень неприродно подовжив його життя й розколов розум. Втративши скарб у 2941 році через [[bilbo|Більбо]], Ґолум вийшов на пошуки, потрапив у полон до [[sauron|Саурона]] й виказав назву [[shire|Гобітанії]]. Згодом він став провідником [[frodo|Фродо]] та [[sam|Сема]] до Мордору; вагаючись між каяттям і жагою, він завів їх до Шелоб, а 25 березня 3019 року відкусив Перстень у [[frodo|Фродо]] на краю [[orodruin|Ородруїну]] й у нестямі радості зірвався у вогонь, мимоволі звершивши долю Персня.',
    timeline: [
      {
        date: at('TA', 2463),
        text: 'Забирає [[one-ring|Єдиний Перстень]] у Деаґола на [[gladden-fields-vale|Ірисних полях]].',
        placeSlug: 'gladden-fields-vale',
      },
      {
        date: at('TA', 2941),
        text: 'Втрачає Перстень у печерах під Мглистими горами через [[bilbo|Більбо]].',
        placeSlug: 'moria',
      },
      {
        date: at('TA', 3017),
        text: 'Витримавши тортури в [[barad-dur|Барад-дурі]], потрапляє до рук [[aragorn|Араґорна]] й ельфів [[woodland-realm|Лихолісся]].',
        placeSlug: 'barad-dur',
      },
      {
        date: at('TA', 3019),
        text: 'Гине разом із [[one-ring|Перснем]] у вогні [[orodruin|Ородруїну]].',
        placeSlug: 'orodruin',
        eventSlug: 'event-ring-destroyed',
      },
    ],
    battleSlugs: [],
    artifactSlugs: ['one-ring'],
    placeSlugs: ['gladden-fields-vale', 'woodland-realm', 'moria', 'barad-dur', 'orodruin'],
    sources: [
      { book: 'hobbit', section: 'Розд. 5 «Загадки в темряві»' },
      { book: 'lotr-fotr', section: 'кн. I, розд. 2 «Тінь минулого»' },
      { book: 'lotr-rotk', section: 'кн. VI, розд. 3 «Судна гора»' },
    ],
  },
];
