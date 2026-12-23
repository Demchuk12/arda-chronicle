import { NAMES } from '@shared/config';
import type { ArdaDate } from '@shared/lib';
import type { SourceRef } from '@shared/model';
import type { Artifact } from '../model/artifact.types';

const fa = (year: number): ArdaDate => ({ era: 'FA', year });
const quenta = (section: string): SourceRef => ({
  book: 'silmarillion',
  section: `Квента Сильмариліон, ${section}`,
});
const narn: SourceRef = {
  book: 'unfinished-tales',
  section: 'Част. I, розд. 2 «Нарн і Гін Гурін»',
};

const RUIN = quenta('розд. 18 «Про руїну Белеріанду і загибель Фінґолфіна»');
const LEITHIAN = quenta('розд. 19 «Про Берена і Лутієн»');
const TURAMBAR = quenta('розд. 21 «Про Туріна Турамбара»');
const DORIATH = quenta('розд. 22 «Про загибель Доріату»');
const VOYAGE = quenta('розд. 24 «Про плавання Еаренділа і Війну Гніву»');

export const FIRST_AGE_ARTIFACTS: readonly Artifact[] = [
  {
    slug: 'silmarils',
    name: NAMES.silmarils,
    kind: 'jewel',
    createdNote: 'Створені у Валінорі за Років Дерев, точного року книги не дають.',
    fateNote:
      'Один сяє в небі на чолі Еаренділа, другий лежить у надрах землі, третій у глибині моря.',
    makerSlug: 'feanor',
    makerName: NAMES.feanor,
    summary: 'Три самоцвіти зі світлом Двох Дерев, через які точилися війни Першої епохи.',
    retelling:
      '[[feanor|Феанор]] замкнув у трьох каменях змішане світло Тельперіона й Лауреліна. Зовні вони скидалися на діаманти, але були міцніші за адамант, і ніяка сила в Арді не могла їх розбити. Вони світилися навіть у темній скарбниці. Варда освятила самоцвіти, тож вони обпікали кожного, хто торкався їх зі злим наміром. Коли Дерева загинули, світло лишилося тільки в Сильмарилах, але Феанор відмовився їх віддати. [[morgoth|Морґот]] викрав камені й вправив у залізну корону. Один із них здобули [[beren|Берен]] і [[luthien|Лутієн]]. Через нього загинули [[thingol|Тінґол]] і [[doriath|Доріат]], а потім він привів [[earendil|Еаренділа]] до Аману. Решту два валар забрали після [[event-war-of-wrath|Війни Гніву]]. [[maedhros|Маедрос]] і Маґлор викрали їх, але камені обпекли братам руки. Один кинувся зі своїм у вогняну прірву, другий жбурнув свій у море.',
    owners: [
      { ownerSlug: 'feanor', ownerName: NAMES.feanor, note: 'Творець; тримав їх у Форменосі.' },
      {
        ownerSlug: 'morgoth',
        ownerName: NAMES.morgoth,
        to: fa(587),
        note: 'Викрав усі три й носив у короні в [[angband|Анґбанді]].',
      },
      {
        ownerSlug: 'beren',
        ownerName: NAMES.beren,
        from: fa(466),
        to: fa(466),
        note: 'Вирізав один камінь [[angrist|Анґрістом]].',
      },
      {
        ownerSlug: 'thingol',
        ownerName: NAMES.thingol,
        from: fa(466),
        to: fa(503),
        note: 'Отримав камінь як викуп за доньку й звелів вправити в [[nauglamir|Наугламір]].',
      },
      {
        ownerSlug: 'luthien',
        ownerName: NAMES.luthien,
        note: 'Носила Сильмарил у намисті на [[tol-galen|Тол-Ґалені]].',
      },
      {
        ownerName: NAMES.dior,
        to: fa(506),
        note: 'Успадкував камінь від батьків і загинув через нього в [[menegroth|Менеґроті]].',
      },
      {
        ownerName: NAMES.elwing,
        from: fa(506),
        to: fa(538),
        note: 'Урятувала камінь із [[havens-of-sirion|Гаваней Сіріону]].',
      },
      {
        ownerSlug: 'earendil',
        ownerName: NAMES.earendil,
        from: fa(538),
        note: 'Носить його на чолі. Із землі камінь видно як Вечірню Зорю.',
      },
      {
        ownerSlug: 'maedhros',
        ownerName: NAMES.maedhros,
        from: fa(587),
        to: fa(587),
        note: 'Загинув разом із каменем у вогняній прірві.',
      },
      {
        ownerName: NAMES.maglor,
        from: fa(587),
        to: fa(587),
        note: 'Кинув камінь у море.',
      },
    ],
    placeSlugs: ['tirion', 'angband', 'menegroth', 'tol-galen', 'havens-of-sirion'],
    note: 'Роки переходу каменя від власника до власника наближені. Світло [[phial-of-galadriel|фіала Ґаладріелі]] походить саме від цієї зорі.',
    sources: [quenta('розд. 7 «Про Сильмарили і неспокій нолдорів»'), LEITHIAN, DORIATH, VOYAGE],
  },
  {
    slug: 'nauglamir',
    name: NAMES.nauglamir,
    kind: 'jewel',
    createdNote: 'Викуване для Фінрода в перші століття Першої епохи.',
    fateNote:
      'Ельвінґ винесла Сильмарил із Доріату. Що сталося із самим намистом далі, книга прямо не каже.',
    makerName: NAMES['blue-mountain-dwarves'],
    summary: 'Золоте намисто Фінрода, у яке згодом вправили Сильмарил.',
    retelling:
      'Ґноми Синіх гір зробили намисто для [[finrod|Фінрода]], коли допомагали будувати [[nargothrond|Нарґотронд]]. На золоті сиділо безліч каменів із Валінору, а на плечах воно здавалося легким, мов льон. Після падіння міста його забрав [[hurin|Гурін]] і кинув до ніг [[thingol|Тінґола]] як гірку плату за опіку над родиною. Король задумав поєднати його із [[silmarils|Сильмарилом]]. Майстри [[nogrod|Ноґрода]] виконали роботу, але зажадали річ собі, убили Тінґола і зрештою розграбували [[menegroth|Менеґрот]]. [[beren|Берен]] відбив намисто біля броду Сарн-Атрад. Коли його вдягла [[luthien|Лутієн]], краса намиста і її власна освітили [[tol-galen|Тол-Ґален]]. Після неї його носив Діор.',
    owners: [
      {
        ownerSlug: 'finrod',
        ownerName: NAMES.finrod,
        to: fa(466),
        note: 'Намисто зробили для нього.',
      },
      {
        ownerSlug: 'hurin',
        ownerName: NAMES.hurin,
        from: fa(501),
        to: fa(501),
        note: 'Виніс із зруйнованого [[nargothrond|Нарґотронда]].',
      },
      {
        ownerSlug: 'thingol',
        ownerName: NAMES.thingol,
        from: fa(501),
        to: fa(503),
        note: 'Звелів вправити в намисто Сильмарил.',
      },
      {
        ownerSlug: 'beren',
        ownerName: NAMES.beren,
        from: fa(503),
        note: 'Повернув намисто в бою з ґномами.',
      },
      { ownerSlug: 'luthien', ownerName: NAMES.luthien, note: 'Носила його до кінця життя.' },
      { ownerName: NAMES.dior, to: fa(506), note: 'Отримав намисто після смерті батьків.' },
    ],
    placeSlugs: ['nargothrond', 'menegroth', 'nogrod', 'tol-galen'],
    note: 'Роки наближені.',
    sources: [quenta('розд. 13 «Про повернення нолдорів»'), DORIATH],
  },
  {
    slug: 'gurthang',
    name: NAMES.gurthang,
    kind: 'weapon',
    createdNote: 'Рік створення невідомий. Перекутий у Нарґотронді після загибелі Белеґа.',
    destroyed: fa(499),
    fateNote: 'Зламався під Туріном, і уламки поклали до його могили. Рік наближений.',
    makerName: NAMES.eol,
    summary: 'Чорний меч Туріна з небесного заліза, леза якого світилися блідим вогнем.',
    retelling:
      'Темний ельф Еол викував Анґлахель із заліза, що впало з неба палаючою зорею, і меч розтинав будь-яке земне залізо. Він віддав його [[thingol|Тінґолові]] як плату за право жити в [[nan-elmoth|Нан-Ельмоті]]. [[melian|Меліан]] відчула в клинку злість коваля й сказала, що він недовго служитиме тому, хто його візьме. Меч обрав Белеґ, і саме ним [[turin|Турін]] у темряві вбив друга. У [[nargothrond|Нарґотронді]] почорнілий клинок перекували. Леза його засяяли блідим вогнем, і Турін дав йому ім’я Ґуртанґ, Залізо Смерті. Цією зброєю він поранив дракона Ґлаурунґа на смерть. Коли Турін вирішив померти, меч озвався до нього й погодився випити його кров, щоб забути кров Белеґа.',
    owners: [
      { ownerName: NAMES.eol, note: 'Викував і лишив собі другий такий самий меч, Анґвірель.' },
      { ownerSlug: 'thingol', ownerName: NAMES.thingol, note: 'Отримав від Еола як плату.' },
      { ownerName: NAMES.beleg, to: fa(489), note: 'Обрав меч, вирушаючи на пошуки Туріна.' },
      {
        ownerSlug: 'turin',
        ownerName: NAMES.turin,
        from: fa(489),
        to: fa(499),
        note: 'Через цей меч його прозвали Чорним Мечем [[nargothrond|Нарґотронда]].',
      },
    ],
    placeSlugs: ['nan-elmoth', 'menegroth', 'amon-rudh', 'nargothrond'],
    sources: [TURAMBAR, narn],
  },
  {
    slug: 'dragon-helm',
    name: NAMES['dragon-helm'],
    kind: 'armour',
    createdNote: 'Викуваний у Ноґроді до облоги Анґбанда або під час неї, року книги не дають.',
    fateNote: 'Подальша доля шолома в опублікованих текстах не з’ясована.',
    makerName: NAMES.telchar,
    summary: 'Сталевий шолом із позолоченим драконом на гребені, спадок володарів Дор-ломіну.',
    retelling:
      'Тельхар викував шолом із сірої сталі, оздобив золотом і рунами перемоги. На гребені зухвало здіймалася голова Ґлаурунґа, а личина лякала ворогів. Спершу річ належала Азаґгалові, володареві [[belegost|Белеґоста]]. Він подарував її [[maedhros|Маедросові]] за порятунок від орків, той передав Фінґонові, а король віддав Гадорові разом із землею Дор-ломін. [[hurin|Гурін]] шолома майже не носив, бо волів дивитися на ворога відкритим обличчям. Морвен відіслала спадок до [[thingol|Тінґола]] для малого [[turin|Туріна]]. Белеґ приніс шолом на [[amon-rudh|Амон-Руд]], і слава двох вождів, Шолома й Лука, розійшлася Белеріандом. Саме вона виказала Туріна [[morgoth|Морґотові]].',
    owners: [
      { ownerName: NAMES.azaghal, note: 'Перший власник, володар [[belegost|Белеґоста]].' },
      { ownerSlug: 'maedhros', ownerName: NAMES.maedhros, note: 'Дістав у подяку за порятунок.' },
      { ownerName: NAMES.fingon, note: 'Отримав від Маедроса на знак дружби.' },
      { ownerName: NAMES.hador, to: fa(455), note: 'Одержав разом із владою над Дор-ломіном.' },
      { ownerSlug: 'hurin', ownerName: NAMES.hurin, to: fa(472), note: 'Успадкував від батька.' },
      { ownerSlug: 'turin', ownerName: NAMES.turin, from: fa(473), note: 'Носив на прикордонні.' },
    ],
    placeSlugs: ['nogrod', 'belegost', 'himring', 'menegroth', 'amon-rudh'],
    note: 'Історію шолома до Гадора розповідають лише «Незакінчені оповіді».',
    sources: [narn, TURAMBAR],
  },
  {
    slug: 'ring-of-barahir',
    name: NAMES['ring-of-barahir'],
    kind: 'heirloom',
    createdNote: 'Зроблений нолдорами у Валінорі ще до їхнього вигнання.',
    fateNote: 'У Третю епоху лишався спадком королів Арнору й дістався Араґорнові.',
    makerName: NAMES['valinor-noldor'],
    summary: 'Перстень Фінрода з двома зміями, пам’ять про дружбу ельфів і людей.',
    retelling:
      'Дві змії зі смарагдовими очима сплелися під вінцем із золотих квітів: одна його тримає, друга поглинає. Це був знак дому Фінарфіна. [[finrod|Фінрод]] віддав перстень Барагірові, який урятував його в [[event-dagor-bragollach|Дагор Браґоллах]], і заприсягся допомагати його родові. Після загибелі Барагіра орк відтяв йому руку з перснем, але [[beren|Берен]] відбив її. Перстень підтвердив його слова перед [[thingol|Тінґолом]], а згодом нагадав Фінродові про обіцянку. Річ пережила затоплення Белеріанду й Нуменору. Арведуї, останній король Артедайну, віддав її людям Форохелю за допомогу, а дунадани потім викупили. Перстень зберігали в [[rivendell|Рівенделі]], доки [[elrond|Елронд]] не вручив його молодому [[aragorn|Араґорнові]].',
    owners: [
      {
        ownerSlug: 'finrod',
        ownerName: NAMES.finrod,
        to: fa(455),
        note: 'Привіз із Валінору.',
      },
      {
        ownerName: NAMES.barahir,
        from: fa(455),
        to: fa(460),
        note: 'Дістав перстень за порятунок короля.',
      },
      {
        ownerSlug: 'beren',
        ownerName: NAMES.beren,
        from: fa(460),
        note: 'Повернув батьків перстень і показав його в [[menegroth|Менеґроті]].',
      },
      {
        ownerName: NAMES.arvedui,
        to: { era: 'TA', year: 1975 },
        note: 'Віддав лоссотам із Форохелю.',
      },
      {
        ownerSlug: 'aragorn',
        ownerName: NAMES.aragorn,
        from: { era: 'TA', year: 2951 },
        note: 'Отримав від Елронда разом з уламками [[narsil-anduril|Нарсіла]].',
      },
    ],
    placeSlugs: ['tirion', 'menegroth', 'nargothrond', 'rivendell'],
    sources: [
      RUIN,
      LEITHIAN,
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (iii) «Еріадор, Арнор і спадкоємці Ісілдура»',
      },
    ],
  },
  {
    slug: 'angrist',
    name: NAMES.angrist,
    kind: 'weapon',
    createdNote: 'Викуваний у Ноґроді, рік невідомий.',
    destroyed: fa(466),
    fateNote: 'Лезо зламалося в тронній залі Анґбанда. Рік наближений.',
    makerName: NAMES.telchar,
    summary: 'Ніж Тельхара, яким Берен вирізав Сильмарил із корони Морґота.',
    retelling:
      'Анґріст розтинав залізо, мов зелену деревину. Ніж висів без піхов на поясі в Куруфіна, сина [[feanor|Феанора]]. Коли брати Келеґорм і Куруфін напали в лісі на [[beren|Берена]] й [[luthien|Лутієн]], Берен переміг і забрав зброю собі. У [[angband|Анґбанді]], поки [[morgoth|Морґот]] спав, він вирізав ним один [[silmarils|Сильмарил]] і наважився взяти другий. Тут клинок тріснув, і уламок черкнув Морґота по щоці. Той застогнав, усе військо заворушилося, і Берен із Лутієн кинулися тікати.',
    owners: [
      { ownerName: NAMES.curufin, to: fa(466), note: 'Утратив ніж у сутичці з Береном.' },
      {
        ownerSlug: 'beren',
        ownerName: NAMES.beren,
        from: fa(466),
        to: fa(466),
        note: 'Забрав ніж у Куруфіна й зламав його в [[angband|Анґбанді]].',
      },
    ],
    placeSlugs: ['nogrod', 'angband'],
    note: 'Той самий коваль зробив [[narsil-anduril|Нарсіл]] і [[dragon-helm|Драконячий Шолом]].',
    sources: [LEITHIAN],
  },
  {
    slug: 'ringil',
    name: NAMES.ringil,
    kind: 'weapon',
    createdNote: 'Час і місце створення книги не називають.',
    fateNote: 'Про долю меча після загибелі Фінґолфіна книга не говорить.',
    makerName: NAMES['unknown-maker'],
    summary: 'Меч Фінґолфіна, що блищав, як лід, і завдав Морґотові семи ран.',
    retelling:
      'Із Рінґілем [[fingolfin|Фінґолфін]] прискакав до брами [[angband|Анґбанда]] після [[event-dagor-bragollach|Дагор Браґоллах]]. [[morgoth|Морґот]] вийшов до нього у чорному обладунку й бив молотом Ґрондом. Король ухилявся, і за кожним разом меч діставав ворога, а військо Анґбанда скрикувало від жаху. Зрештою Фінґолфін утомився й тричі падав на коліна. Останнім ударом він розтяв Морґотові стопу, і чорна кров залила ями, вибиті Ґрондом. Відтоді Морґот кульгав, а рани так і не загоїлися.',
    owners: [
      {
        ownerSlug: 'fingolfin',
        ownerName: NAMES.fingolfin,
        to: fa(455),
        note: 'Бився цим мечем в останньому двобої.',
      },
    ],
    placeSlugs: ['barad-eithel', 'angband'],
    sources: [RUIN],
  },
];
