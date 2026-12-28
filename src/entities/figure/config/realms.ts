import { NAMES } from '@shared/config';
import type { ArdaDate, EraId } from '@shared/lib';
import type { Figure } from '../model/figure.types';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });

export const REALMS_FIGURES: readonly Figure[] = [
  {
    slug: 'boromir',
    name: NAMES.boromir,
    race: 'man',
    born: at('TA', 2978),
    died: at('TA', 3019),
    allegiance: ['Ґондор', 'Братство Персня'],
    heraldry: {
      emblem: 'stewards',
      title: 'Стяг Намісників Ґондору',
      blazon: 'Чисте біле полотнище без гербів і написів — знак очікування повернення короля.',
    },
    summary:
      'Старший син Денетора II, воєвода Білої Вежі, який спокутував хвилинну слабкість героїчною загибеллю.',
    retelling:
      'Доблесний полководець Ґондору, Боромир відбив атаку на [[osgiliath|Осґіліат]] у 3018 році й вирушив до [[rivendell|Рівендела]] розтлумачити віщий сон про перекутий меч. Увійшовши до Братства Персня, він довго вірив, що [[one-ring|Перстень]] слід використати для порятунку [[minas-tirith|Мінас-Тіріта]]. Біля [[amon-hen|Амон Гену]] жага захистити батьківщину штовхнула його спробувати відібрати Перстень у [[frodo|Фродо]]. Миттєво схаменувшись, Боромир спокутував провину, сам ставши проти орди урук-гаїв, щоб захистити [[merry|Мері]] й [[pippin|Піпіна]], і перед смертю визнав [[aragorn|Араґорна]] своїм королем.',
    timeline: [
      {
        date: at('TA', 2978),
        text: 'Народження в [[minas-tirith|Мінас-Тіріті]].',
        placeSlug: 'minas-tirith',
      },
      {
        date: at('TA', 3018),
        text: 'Боронить [[osgiliath|Осґіліат]] і вирушає на [[event-council-of-elrond|Раду в Елронда]].',
        placeSlug: 'rivendell',
        eventSlug: 'event-council-of-elrond',
      },
      {
        date: at('TA', 3019),
        text: 'Гине 26 лютого біля [[amon-hen|Амон Гену]], захищаючи [[merry|Мері]] й [[pippin|Піпіна]].',
        placeSlug: 'amon-hen',
        eventSlug: 'event-breaking-fellowship',
      },
    ],
    battleSlugs: [],
    artifactSlugs: ['horn-of-boromir'],
    placeSlugs: [
      'minas-tirith',
      'osgiliath',
      'rivendell',
      'moria',
      'lorien',
      'parth-galen',
      'amon-hen',
    ],
    sources: [
      { book: 'lotr-fotr', section: 'кн. II, розд. 2, 10' },
      { book: 'lotr-tt', section: 'кн. III, розд. 1 «Відхід Боромира»' },
    ],
  },
  {
    slug: 'faramir',
    name: NAMES.faramir,
    race: 'man',
    born: at('TA', 2983),
    died: at('FO', 82),
    allegiance: ['Ґондор', 'Слідопити Ітілієну'],
    heraldry: {
      emblem: 'stewards',
      title: 'Стяг Намісників Ґондору',
      blazon: 'Чисте біле полотнище; як Князь Ітілієну зберігав вірність Білому Дереву.',
    },
    summary:
      'Молодший син Денетора II, ватажок слідопитів Ітілієну й останній правлячий намісник Ґондору.',
    retelling:
      'Учень [[gandalf|Ґандальфа]] й поціновувач давніх знань, Фарамир керував слідопитами в Ітілієні, стримуючи загони Мордору. У березні 3019 року він перехопив [[frodo|Фродо]] та [[sam|Сема]] й виявив рідкісну силу духу: дізнавшись про [[one-ring|Єдиний Перстень]], не піддався спокусі й відпустив Хранителя в дорогу. Важко поранений під час відступу з [[osgiliath|Осґіліата]], Фарамир дивом уник смерті на вогнищі збожеволілого батька завдяки [[pippin|Піпіну]] й [[gandalf|Ґандальфу]]. У Домах Зцілення він зустрів [[eowyn|Еовін]], з якою одружився після війни, ставши Князем Ітілієну.',
    timeline: [
      {
        date: at('TA', 2983),
        text: 'Народження в [[minas-tirith|Мінас-Тіріті]].',
        placeSlug: 'minas-tirith',
      },
      {
        date: at('TA', 3019),
        text: 'Відпускає [[frodo|Фродо]] в Ітілієні; поранений при обороні [[osgiliath|Осґіліата]]; передає владу [[aragorn|Араґорну]].',
        placeSlug: 'minas-tirith',
        eventSlug: 'event-coronation-elessar',
      },
      {
        date: at('FO', 82),
        text: 'Помирає в Емін Арнені у віці 120 років.',
        placeSlug: 'minas-tirith',
      },
    ],
    battleSlugs: [],
    artifactSlugs: [],
    placeSlugs: ['minas-tirith', 'osgiliath'],
    sources: [
      { book: 'lotr-tt', section: 'кн. IV, розд. 5 «Вікно на Захід»' },
      { book: 'lotr-rotk', section: 'кн. VI, розд. 5 «Намісник і король»' },
    ],
  },
  {
    slug: 'denethor',
    name: NAMES.denethor,
    race: 'man',
    born: at('TA', 2930),
    died: at('TA', 3019),
    allegiance: ['Ґондор'],
    heraldry: {
      emblem: 'stewards',
      title: 'Стяг Намісників Ґондору',
      blazon: 'Чисте біле полотнище без знаків, символ влади, що чекає на повернення короля.',
    },
    summary:
      'Двадцять шостий правлячий намісник Ґондору, чия гордість і палантір звели його у відчай.',
    retelling:
      'Проникливий і суворий правитель, у якому майже в повній силі збереглася кров Нуменору, Денетор роками готував [[minas-tirith|Мінас-Тіріт]] до неминучого удару Мордору. У прагненні випередити ворога він наважився зазирати в палантір Білої Вежі; [[sauron]] не зміг зламати його волю, та показував лише свою безмежну міць, поступово отруюючи розум намісника безнадією. Загибель улюбленого [[boromir|Боромира]] й уявна смерть [[faramir|Фарамира]] остаточно зламали його: під час облоги 15 березня 3019 року Денетор спалив себе на погребальному вогнищі в Рат Дінені, тримаючи в руках палантір.',
    timeline: [
      {
        date: at('TA', 2930),
        text: 'Народження в [[minas-tirith|Мінас-Тіріті]].',
        placeSlug: 'minas-tirith',
      },
      {
        date: at('TA', 2984),
        text: 'Стає двадцять шостим правлячим намісником Ґондору.',
        placeSlug: 'minas-tirith',
      },
      {
        date: at('TA', 3019),
        text: 'Запалює сигнальні вогні для Рогану; гине у вогні під час облоги [[minas-tirith|Мінас-Тіріта]].',
        placeSlug: 'minas-tirith',
      },
    ],
    battleSlugs: [],
    artifactSlugs: [],
    placeSlugs: ['minas-tirith'],
    sources: [
      { book: 'lotr-rotk', section: 'кн. V, розд. 1, 4, 7 «Вогнище Денетора»' },
      { book: 'lotr-appendices', section: 'Додаток А, част. I (iv) «Намісники»' },
    ],
  },
  {
    slug: 'theoden',
    name: NAMES.theoden,
    race: 'man',
    born: at('TA', 2948),
    died: at('TA', 3019),
    allegiance: ['Роган'],
    heraldry: {
      emblem: 'eorl',
      title: 'Стяг Дому Еорла',
      blazon: 'Білий кінь у бігу на зеленому полі.',
    },
    summary:
      'Сімнадцятий король Рогану, який пробудився від чарів Сарумана й поліг у славі на Пеленнорі.',
    retelling:
      'У старості Теоден потрапив під отруйний вплив радника Ґріми та чарів [[saruman|Сарумана]], втративши волю до опору. 2 березня 3019 року [[gandalf]] зняв закляття в [[edoras|Едорасі]], і король, знову взявши меч Геруґрім, повів народ до [[helms-deep|Гельмового Яру]], де здобув перемогу в [[hornburg|битві при Горнбурзі]]. Відгукнувшись на заклик Ґондору, Теоден зібрав шість тисяч вершників і на світанку 15 березня повів їх у нищівну атаку в [[pelennor|битві на Пеленнорі]]. Скинутий із коня Сніжногрива нападом [[witch-king|Короля-чарівника]], він помер на полі бою, передавши корону [[eomer|Еомеру]].',
    timeline: [
      {
        date: at('TA', 2948),
        text: 'Народження в Ґондорі (де мешкав його батько Тенґель).',
        placeSlug: 'edoras',
      },
      {
        date: at('TA', 2980),
        text: 'Стає сімнадцятим королем Рогану в [[edoras|Едорасі]].',
        placeSlug: 'edoras',
      },
      {
        date: at('TA', 3019),
        text: 'Перемагає при [[hornburg|Горнбурзі]] й гине на [[pelennor|Пеленнорських полях]].',
        placeSlug: 'minas-tirith',
        battleSlug: 'pelennor',
      },
    ],
    battleSlugs: ['hornburg', 'pelennor'],
    artifactSlugs: [],
    placeSlugs: ['edoras', 'helms-deep', 'isengard', 'minas-tirith'],
    sources: [
      { book: 'lotr-tt', section: 'кн. III, розд. 6–7' },
      { book: 'lotr-rotk', section: 'кн. V, розд. 5–6' },
    ],
  },
  {
    slug: 'eowyn',
    name: NAMES.eowyn,
    race: 'man',
    born: at('TA', 2995),
    lifeNote:
      'Рік смерті в книгах не зазначено; прожила довге життя в Ітілієні як дружина Фарамира.',
    allegiance: ['Роган', 'Ґондор'],
    heraldry: {
      emblem: 'eorl',
      title: 'Дім Еорла',
      blazon: 'Білий кінь на зеленому полі.',
    },
    summary:
      'Воїтелька Рогану, яка під іменем Дернгельма вразила Короля-чарівника на Пеленнорських полях.',
    retelling:
      'Племінниця [[theoden|Теодена]] й сестра [[eomer|Еомера]], Еовін роками доглядала згасаючого дядька в [[edoras|Едорасі]], страждаючи від безсилля перед насуваючоюся війною. Коли король рушив на допомогу [[minas-tirith|Мінас-Тіріту]], вона таємно приєдналася до війська під іменем воїна Дернгельма, узявши на коня [[merry|Мері]]. У [[pelennor|битві на Пеленнорі]] Еовін стала між пораненим [[theoden|Теоденом]] і [[witch-king|Королем-чарівником]], стяла голову його крилатій потворі й за допомогою удару [[merry|Мері]] пронизала Володаря назґулів, справдивши давнє пророцтво Ґлорфінделя. Зцілена [[aragorn|Араґорном]], вона знайшла спокій і любов поруч із [[faramir|Фарамиром]].',
    timeline: [
      { date: at('TA', 2995), text: 'Народження в Рогані.', placeSlug: 'edoras' },
      {
        date: at('TA', 3019),
        text: 'Знищує [[witch-king|Короля-чарівника]] в [[pelennor|битві на Пеленнорі]].',
        placeSlug: 'minas-tirith',
        battleSlug: 'pelennor',
      },
      {
        date: at('TA', 3019),
        text: 'Після війни одружується з [[faramir|Фарамиром]] і стає Пані Ітілієну.',
        placeSlug: 'minas-tirith',
      },
    ],
    battleSlugs: ['pelennor'],
    artifactSlugs: [],
    placeSlugs: ['edoras', 'minas-tirith'],
    sources: [
      {
        book: 'lotr-rotk',
        section: 'кн. V, розд. 6 «Битва на Пеленнорських полях»; кн. VI, розд. 5',
      },
    ],
  },
  {
    slug: 'eomer',
    name: NAMES.eomer,
    race: 'man',
    born: at('TA', 2991),
    died: at('FO', 63),
    allegiance: ['Роган'],
    heraldry: {
      emblem: 'eorl',
      title: 'Стяг Дому Еорла',
      blazon: 'Білий кінь у бігу на зеленому полі.',
    },
    summary: 'Третій маршал Марки, вісімнадцятий король Рогану й вірний побратим Араґорна.',
    retelling:
      'Племінник [[theoden|Теодена]], Еомер без вагань винищив загін урук-гаїв, що викрали [[merry|Мері]] та [[pippin|Піпіна]], за що потрапив у немилість через інтриги Ґріми. Звільнений після зцілення короля, він пліч-о-пліч з [[aragorn|Араґорном]] боронив [[hornburg|Горнбург]]. Після загибелі [[theoden|Теодена]] на [[pelennor|Пеленнорі]] Еомер став королем прямо на полі бою, а згодом повів рогіримів під [[morannon|Мораннон]]. Його шістдесятип\u2019ятирічне правління оновило силу Рогану й скріпило союз із Возз\u2019єднаним королівством.',
    timeline: [
      { date: at('TA', 2991), text: 'Народження в Рогані.', placeSlug: 'edoras' },
      {
        date: at('TA', 3019),
        text: 'Б’ється при [[hornburg|Горнбурзі]], приймає корону на [[pelennor|Пеленнорі]] й іде під [[morannon|Мораннон]].',
        placeSlug: 'minas-tirith',
        battleSlug: 'pelennor',
      },
      {
        date: at('FO', 63),
        text: 'Помирає в [[edoras|Едорасі]] після прощання з [[merry|Мері]] та [[pippin|Піпіном]].',
        placeSlug: 'edoras',
      },
    ],
    battleSlugs: ['hornburg', 'pelennor', 'morannon'],
    artifactSlugs: [],
    placeSlugs: ['edoras', 'helms-deep', 'minas-tirith', 'black-gate'],
    sources: [
      { book: 'lotr-tt', section: 'кн. III, розд. 2, 7' },
      { book: 'lotr-appendices', section: 'Додаток А, част. II «Дім Еорла»' },
    ],
  },
  {
    slug: 'thorin',
    name: NAMES.thorin,
    race: 'dwarf',
    born: at('TA', 2746),
    died: at('TA', 2941),
    allegiance: ['Дім Дюріна', 'Еребор'],
    heraldry: {
      emblem: 'durin',
      title: 'Знак Дому Дюріна',
      blazon: 'Ковадло й молот під короною та сімома зорями.',
    },
    summary: 'Король Підгірного народу у вигнанні, провідник походу до Еребору.',
    retelling:
      'Онук Трора, Торін уцілів під час нападу Смоґа на [[erebor|Еребор]] у 2770 році й здобув прізвисько Дубощит у [[azanulbizar|битві при Азанулбізарі]], коли відбивався дубовою гілкою. У 2941 році за порадою [[gandalf|Ґандальфа]] він очолив дванадцятьох ґномів і [[bilbo|Більбо]] в [[event-quest-of-erebor|поході до Еребору]]. Повернувши чертоги, Торін піддався драконовій недузі жадібності, відмовившись ділитися скарбом і розгнівавшись на [[bilbo|Більбо]] за [[arkenstone|Аркенстон]]. Та напад орків пробудив його справжню велич: у [[five-armies|битві П\u2019яти воїнств]] він повів відчайдушну вилазку, дістав смертельні рани й перед смертю примирився з [[bilbo|Більбо]]. Похований глибоко під горою з [[arkenstone|Аркенстоном]] на грудях.',
    timeline: [
      { date: at('TA', 2746), text: 'Народження в [[erebor|Ереборі]].', placeSlug: 'erebor' },
      {
        date: at('TA', 2799),
        text: 'Здобуває ім’я Дубощит у [[azanulbizar|битві при Азанулбізарі]].',
        placeSlug: 'dimrill-dale',
        battleSlug: 'azanulbizar',
      },
      {
        date: at('TA', 2941),
        text: 'Повертає [[erebor|Еребор]] і гине у [[five-armies|битві П\u2019яти воїнств]].',
        placeSlug: 'erebor',
        battleSlug: 'five-armies',
        eventSlug: 'event-quest-of-erebor',
      },
    ],
    battleSlugs: ['azanulbizar', 'five-armies'],
    artifactSlugs: ['arkenstone', 'mithril-coat'],
    placeSlugs: ['erebor', 'dimrill-dale', 'shire', 'rivendell', 'esgaroth'],
    sources: [
      { book: 'hobbit', section: 'Розд. 1, 16–18' },
      { book: 'lotr-appendices', section: 'Додаток А, част. III «Народ Дюріна»' },
    ],
  },
  {
    slug: 'dain',
    name: NAMES.dain,
    race: 'dwarf',
    born: at('TA', 2767),
    died: at('TA', 3019),
    allegiance: ['Залізні пагорби', 'Еребор'],
    heraldry: {
      emblem: 'durin',
      title: 'Дім Дюріна',
      blazon: 'Ковадло й молот під короною та сімома зорями.',
    },
    summary:
      'Володар Залізних пагорбів, переможець Азоґа й король Еребору, який поліг у Війні Персня.',
    retelling:
      'Ще зовсім юним у [[azanulbizar|битві при Азанулбізарі]] Даїн помстився за батька Наїна, відтявши голову Азоґу біля брами [[moria|Морії]], і мудро стримав ґномів від входу в темряву балроґа. У 2941 році він привів п\u2019ять сотень воїнів із [[iron-hills|Залізних пагорбів]] на поклик [[thorin|Торіна]] й після загибелі родича став королем Під Горою, справедливо поділивши скарби з [[bard|Бардом]] та ельфами. Перед Війною Персня Даїн відкинув підступні обіцянки посланців [[sauron|Саурона]], а в березні 3019 року, вже глибоким старцем, поліг із сокирою в руках перед брамою [[erebor|Еребору]], боронячи тіло короля Бранда.',
    timeline: [
      {
        date: at('TA', 2767),
        text: 'Народження в [[iron-hills|Залізних пагорбах]].',
        placeSlug: 'iron-hills',
      },
      {
        date: at('TA', 2799),
        text: 'Вбиває Азоґа в [[azanulbizar|битві при Азанулбізарі]].',
        placeSlug: 'dimrill-dale',
        battleSlug: 'azanulbizar',
      },
      {
        date: at('TA', 2941),
        text: 'Приводить військо в [[five-armies|битву П\u2019яти воїнств]] і стає королем [[erebor|Еребору]].',
        placeSlug: 'erebor',
        battleSlug: 'five-armies',
      },
      {
        date: at('TA', 3019),
        text: 'Гине 17 березня в бою проти східнян перед брамою [[erebor|Еребору]].',
        placeSlug: 'erebor',
      },
    ],
    battleSlugs: ['azanulbizar', 'five-armies'],
    artifactSlugs: [],
    placeSlugs: ['iron-hills', 'dimrill-dale', 'erebor', 'dale'],
    sources: [
      { book: 'hobbit', section: 'Розд. 17–18' },
      { book: 'lotr-appendices', section: 'Додаток А, част. III; Додаток Б (ТЕ 3019)' },
    ],
  },
  {
    slug: 'bard',
    name: NAMES.bard,
    race: 'man',
    died: at('TA', 2977),
    lifeNote: 'Рік народження не зазначено; нащадок Ґіріона, володаря Долу.',
    allegiance: ['Озерне місто', 'Дол'],
    summary: 'Лучник Есґароту, переможець дракона Смоґа й відновлювач королівства Дол.',
    retelling:
      'Похмурий, але далекоглядний сотник лучників [[esgaroth|Озерного міста]] й нащадок давніх правителів [[dale|Долу]], Бард очолив оборону, коли розлючений Смоґ спалив місто восени 2941 року. Почувши від старого дрозда про незахищену пляму на грудях дракона, він пустив останню Чорну стрілу й вразив чудовисько на смерть. Згодом Бард очолив людей у переговорах із [[thorin|Торіном]] і в [[five-armies|битві П\u2019яти воїнств]], відбудував [[dale|Дол]] і тридцять шість років мудро правив відродженим королівством у дружбі з ґномами [[dain|Даїна II]].',
    timeline: [
      {
        date: at('TA', 2941),
        text: 'Вбиває дракона Смоґа над [[esgaroth|Озерним містом]] і командує людьми в [[five-armies|битві П\u2019яти воїнств]].',
        placeSlug: 'esgaroth',
        battleSlug: 'five-armies',
      },
      {
        date: at('TA', 2944),
        text: 'Відбудовує [[dale|Дол]] і стає його королем.',
        placeSlug: 'dale',
      },
      {
        date: at('TA', 2977),
        text: 'Помирає в [[dale|Долі]], передавши престол синові Баїну.',
        placeSlug: 'dale',
      },
    ],
    battleSlugs: ['five-armies'],
    artifactSlugs: ['arkenstone'],
    placeSlugs: ['esgaroth', 'dale', 'erebor'],
    sources: [
      { book: 'hobbit', section: 'Розд. 14 «Вогонь і вода», розд. 17–19' },
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 2941, 2977)' },
    ],
  },
];
