import type { NameEntry } from '../model/chronicle.types';

/**
 * Single dictionary of canonical names across the chronicle.
 * Elvish names are transliterated from the original; English/Mannish names use their most common
 * Ukrainian form; the original Tolkien spelling is kept for tooltips and fact tables.
 */
export const NAMES = {
  // Eras
  'years-of-the-lamps': { uk: 'Роки Світильників', original: 'Years of the Lamps' },
  'years-of-the-trees': { uk: 'Роки Дерев', original: 'Years of the Trees' },
  'first-age': { uk: 'Перша епоха', original: 'First Age' },
  'second-age': { uk: 'Друга епоха', original: 'Second Age' },
  'third-age': { uk: 'Третя епоха', original: 'Third Age' },
  'fourth-age': { uk: 'Четверта епоха', original: 'Fourth Age' },

  // Places
  'dark-land': { uk: 'Темна Земля', original: 'Dark Land' },
  'lands-of-sun': { uk: 'Землі Сонця', original: 'Lands of the Sun' },
  forochel: { uk: 'Форохель', original: 'Forochel' },
  andram: { uk: 'Андрам', original: 'Andram' },
  'aelin-uial': { uk: 'Аелін-Уіал', original: 'Aelin-uial' },
  'sirion-gates': { uk: 'Ворота Сіріону', original: 'Gates of Sirion' },
  'sirion-falls': { uk: 'Водоспад Сіріону', original: 'Falls of Sirion' },
  himring: { uk: 'Гімрінґ', original: 'Himring' },
  himling: { uk: 'Гімлінґ', original: 'Himling' },
  'tol-fuin': { uk: 'Тол-Фуїн', original: 'Tol Fuin' },
  'tol-morwen': { uk: 'Тол-Морвен', original: 'Tol Morwen' },
  drengist: { uk: 'Дренґіст', original: 'Drengist' },
  alqualonde: { uk: 'Альквалонде', original: 'Alqualondë' },
  tirion: { uk: 'Тіріон', original: 'Tirion' },
  helcaraxe: { uk: 'Гелкараксе', original: 'Helcaraxë' },
  angband: { uk: 'Анґбанд', original: 'Angband' },
  nargothrond: { uk: 'Нарґотронд', original: 'Nargothrond' },
  gondolin: { uk: 'Ґондолін', original: 'Gondolin' },
  lindon: { uk: 'Ліндон', original: 'Lindon' },
  umbar: { uk: 'Умбар', original: 'Umbar' },
  harad: { uk: 'Гарад', original: 'Harad' },
  rhun: { uk: 'Рун', original: 'Rhûn' },
  almaren: { uk: 'Альмарен', original: 'Almaren' },
  ormal: { uk: 'Ормал', original: 'Ormal' },
  illuin: { uk: 'Іллуїн', original: 'Illuin' },
  utumno: { uk: 'Утумно', original: 'Utumno', aliases: [{ uk: 'Удун', original: 'Udûn' }] },
  cuivienen: { uk: 'Куівіенен', original: 'Cuiviénen' },
  helcar: { uk: 'Море Гелкар', original: 'Sea of Helcar' },
  'tower-hills': {
    uk: 'Вежові пагорби',
    original: 'Tower Hills',
    aliases: [{ uk: 'Емін-Берайд', original: 'Emyn Beraid' }],
  },
  aglarond: {
    uk: 'Сяючі печери',
    original: 'Glittering Caves',
    aliases: [{ uk: 'Аґларонд', original: 'Aglarond' }],
  },
  'emyn-arnen': { uk: 'Емін-Арнен', original: 'Emyn Arnen' },
  beleriand: { uk: 'Белеріанд', original: 'Beleriand' },
  menegroth: {
    uk: 'Менеґрот',
    original: 'Menegroth',
    aliases: [{ uk: 'Тисяча Печер', original: 'The Thousand Caves' }],
  },
  'tol-sirion': {
    uk: 'Тол-Сіріон',
    original: 'Tol Sirion',
    aliases: [
      { uk: 'Мінас-Тіріт', original: 'Minas Tirith' },
      { uk: 'Тол-ін-Ґаурхот', original: 'Tol-in-Gaurhoth' },
    ],
  },
  'barad-eithel': { uk: 'Барад-Ейтель', original: 'Barad Eithel' },
  vinyamar: { uk: 'Віньямар', original: 'Vinyamar' },
  brithombar: { uk: 'Брітомбар', original: 'Brithombar' },
  eglarest: { uk: 'Еґларест', original: 'Eglarest' },
  'havens-of-sirion': { uk: 'Гавані Сіріону', original: 'Havens of Sirion' },
  belegost: {
    uk: 'Белеґост',
    original: 'Belegost',
    aliases: [{ uk: 'Ґабілґатгол', original: 'Gabilgathol' }],
  },
  nogrod: {
    uk: 'Ноґрод',
    original: 'Nogrod',
    aliases: [{ uk: 'Тумунзагар', original: 'Tumunzahar' }],
  },
  'amon-rudh': { uk: 'Амон-Руд', original: 'Amon Rûdh' },
  ivrin: { uk: 'Іврін', original: 'Ivrin' },
  'nan-elmoth': { uk: 'Нан-Ельмот', original: 'Nan Elmoth' },
  'haudh-en-nirnaeth': {
    uk: 'Гауд-ен-Нірнает',
    original: 'Haudh-en-Nirnaeth',
    aliases: [{ uk: 'Гауд-ен-Нденґін', original: 'Haudh-en-Ndengin' }],
  },
  'tol-galen': { uk: 'Тол-Ґален', original: 'Tol Galen' },
  doriath: { uk: 'Доріат', original: 'Doriath' },
  ossiriand: { uk: 'Оссіріанд', original: 'Ossiriand' },
  falas: { uk: 'Фалас', original: 'Falas' },
  balar: { uk: 'Острів Балар', original: 'Isle of Balar' },
  dorthonion: { uk: 'Дортоніон', original: 'Dorthonion' },
  sirion: { uk: 'Сіріон', original: 'Sirion' },
  narog: { uk: 'Нароґ', original: 'Narog' },
  gelion: { uk: 'Ґеліон', original: 'Gelion' },
  meneltarma: { uk: 'Менельтарма', original: 'Meneltarma' },
  taniquetil: { uk: 'Танікветіл', original: 'Taniquetil' },
  valimar: { uk: 'Валімар', original: 'Valimar', aliases: [{ uk: 'Валмар', original: 'Valmar' }] },
  ezellohar: {
    uk: 'Езеллохар',
    original: 'Ezellohar',
    aliases: [{ uk: 'Короллаіре', original: 'Corollairë' }],
  },
  'lorien-aman': { uk: 'Сади Лорієну', original: 'Gardens of Lórien' },
  mandos: { uk: 'Чертоги Мандоса', original: 'Halls of Mandos' },
  formenos: { uk: 'Форменос', original: 'Formenos' },
  avallone: { uk: 'Аваллоне', original: 'Avallónë' },
  eldalonde: { uk: 'Ельдалонде', original: 'Eldalondë' },
  nindamos: { uk: 'Ніндамос', original: 'Nindamos' },
  'crossings-of-poros': { uk: 'Броди Поросу', original: 'Crossings of Poros' },
  'near-harad': { uk: 'Ближній Гарад', original: 'Near Harad' },
  khand: { uk: 'Кганд', original: 'Khand' },
  'shores-of-rhun': { uk: 'Береги моря Рун', original: 'Sea of Rhûn' },
  armenelos: { uk: 'Арменелос', original: 'Armenelos' },
  aman: { uk: 'Аман', original: 'Aman' },
  valinor: { uk: 'Валінор', original: 'Valinor' },
  pelori: { uk: 'Пелорі', original: 'Pelóri' },
  eldamar: { uk: 'Ельдамар', original: 'Eldamar' },
  'tol-eressea': { uk: 'Тол Ерессеа', original: 'Tol Eressëa' },
  numenor: { uk: 'Нуменор', original: 'Númenor' },
  shire: {
    uk: 'Гобітанія',
    original: 'The Shire',
    aliases: [{ uk: 'Шир', original: 'Sûza' }],
  },
  bywater: { uk: 'Приводдя', original: 'Bywater' },
  bree: { uk: 'Брі', original: 'Bree' },
  weathertop: {
    uk: 'Буревій',
    original: 'Weathertop',
    aliases: [{ uk: 'Амон Сул', original: 'Amon Sûl' }],
  },
  fornost: {
    uk: 'Форност',
    original: 'Fornost',
    aliases: [{ uk: 'Форност Ерайн', original: 'Fornost Erain' }],
  },
  'grey-havens': {
    uk: 'Сірі Гавані',
    original: 'Grey Havens',
    aliases: [{ uk: 'Мітлонд', original: 'Mithlond' }],
  },
  rivendell: {
    uk: 'Рівендел',
    original: 'Rivendell',
    aliases: [{ uk: 'Імладріс', original: 'Imladris' }],
  },
  moria: {
    uk: 'Морія',
    original: 'Moria',
    aliases: [{ uk: 'Кгазад-дум', original: 'Khazad-dûm' }],
  },
  'dimrill-dale': {
    uk: 'Дімрільська долина',
    original: 'Dimrill Dale',
    aliases: [
      { uk: 'Азанулбізар', original: 'Azanulbizar' },
      { uk: 'Нандугіріон', original: 'Nanduhirion' },
    ],
  },
  lorien: {
    uk: 'Лотлорієн',
    original: 'Lothlórien',
    aliases: [{ uk: 'Лауреліндоренан', original: 'Laurelindórenan' }],
  },
  'gladden-fields-vale': {
    uk: 'Ірисні поля',
    original: 'Gladden Fields',
    aliases: [{ uk: 'Лоеґ Нінґлорон', original: 'Loeg Ningloron' }],
  },
  'celebrant-field': {
    uk: 'Поле Келебрант',
    original: 'Field of Celebrant',
    aliases: [{ uk: 'Парт Келебрант', original: 'Parth Celebrant' }],
  },
  'dol-guldur': { uk: 'Дол Ґулдур', original: 'Dol Guldur' },
  fangorn: { uk: 'Фанґорн', original: 'Fangorn' },
  isengard: {
    uk: 'Ізенґард',
    original: 'Isengard',
    aliases: [
      { uk: 'Анґреност', original: 'Angrenost' },
      { uk: 'Ортанк', original: 'Orthanc' },
    ],
  },
  'fords-of-isen': { uk: 'Броди Ізену', original: 'Fords of Isen' },
  'helms-deep': {
    uk: 'Гельмів Яр',
    original: "Helm's Deep",
    aliases: [{ uk: 'Горнбург', original: 'Hornburg' }],
  },
  edoras: {
    uk: 'Едорас',
    original: 'Edoras',
    aliases: [{ uk: 'Медусельд', original: 'Meduseld' }],
  },
  'minas-tirith': {
    uk: 'Мінас-Тіріт',
    original: 'Minas Tirith',
    aliases: [{ uk: 'Мінас Анор', original: 'Minas Anor' }],
  },
  osgiliath: { uk: 'Осґіліат', original: 'Osgiliath' },
  'minas-morgul': {
    uk: 'Мінас-Морґул',
    original: 'Minas Morgul',
    aliases: [{ uk: 'Мінас Ітіль', original: 'Minas Ithil' }],
  },
  'black-gate': {
    uk: 'Чорна Брама',
    original: 'Black Gate',
    aliases: [{ uk: 'Мораннон', original: 'Morannon' }],
  },
  orodruin: {
    uk: 'Ородруїн',
    original: 'Orodruin',
    aliases: [
      { uk: 'Судна гора', original: 'Mount Doom' },
      { uk: 'Амон Амарт', original: 'Amon Amarth' },
    ],
  },
  'barad-dur': {
    uk: 'Барад-дур',
    original: 'Barad-dûr',
    aliases: [{ uk: 'Темна Вежа', original: 'Dark Tower' }],
  },
  erebor: {
    uk: 'Еребор',
    original: 'Erebor',
    aliases: [{ uk: 'Самотня гора', original: 'Lonely Mountain' }],
  },
  dale: { uk: 'Дол', original: 'Dale' },
  esgaroth: {
    uk: 'Озерне місто',
    original: 'Lake-town',
    aliases: [{ uk: 'Есґарот', original: 'Esgaroth' }],
  },
  'iron-hills': { uk: 'Залізні пагорби', original: 'Iron Hills' },
  'woodland-realm': {
    uk: 'Лісове королівство',
    original: 'Woodland Realm',
    aliases: [{ uk: 'Північне Лихолісся', original: 'Northern Mirkwood' }],
  },

  'ost-in-edhil': {
    uk: 'Ост-ін-Еділ',
    original: 'Ost-in-Edhil',
    aliases: [{ uk: 'Ереґіон', original: 'Eregion' }],
  },
  romenna: { uk: 'Роменна', original: 'Rómenna' },
  andunie: { uk: 'Андуніє', original: 'Andúnië' },
  pelargir: { uk: 'Пеларґір', original: 'Pelargir' },
  dagorlad: {
    uk: 'Даґорлад',
    original: 'Dagorlad',
    aliases: [{ uk: 'Поле Битви', original: 'Battle Plain' }],
  },
  annuminas: { uk: 'Аннумінас', original: 'Annúminas' },
  tharbad: { uk: 'Тарбад', original: 'Tharbad' },

  // Battles (8 Third Age and 4 Second Age battles + 2 map-only markers)
  'gladden-fields': {
    uk: 'Ірисні поля',
    original: 'Disaster of the Gladden Fields',
  },
  'battle-of-fornost': {
    uk: 'Форност',
    original: 'Battle of Fornost',
  },
  celebrant: {
    uk: 'Поле Келебрант',
    original: 'Battle of the Field of Celebrant',
  },
  azanulbizar: {
    uk: 'Азанулбізар',
    original: 'Battle of Azanulbizar',
    aliases: [{ uk: 'Битва в Нандугіріоні', original: 'Battle of Nanduhirion' }],
  },
  'five-armies': {
    uk: 'П\u2019ять воїнств',
    original: 'Battle of Five Armies',
  },
  hornburg: {
    uk: 'Горнбург',
    original: 'Battle of the Hornburg',
    aliases: [{ uk: 'Битва в Гельмовому Яру', original: "Battle of Helm's Deep" }],
  },
  pelennor: {
    uk: 'Пеленнор',
    original: 'Battle of the Pelennor Fields',
  },
  morannon: {
    uk: 'Мораннон',
    original: 'Battle of the Morannon',
    aliases: [{ uk: 'Битва при Чорній Брамі', original: 'Battle of the Black Gate' }],
  },
  'fords-of-isen-battle': {
    uk: 'Броди Ізену',
    original: 'Battles of the Fords of Isen',
  },
  'bywater-battle': {
    uk: 'Приводдя',
    original: 'Battle of Bywater',
  },

  'sack-of-eregion': { uk: 'Розорення Ереґіону', original: 'Sack of Eregion' },
  'battle-of-the-gwathlo': { uk: 'Битва на Ґватло', original: 'Battle of the Gwathló' },
  'battle-of-dagorlad': { uk: 'Битва на Даґорладі', original: 'Battle of Dagorlad' },
  'siege-of-barad-dur': { uk: 'Облога Барад-дура', original: 'Siege of Barad-dûr' },

  // Events
  'event-raising-of-the-lamps': {
    uk: 'Спорудження Світильників',
    original: 'Raising of the Lamps',
  },
  'event-spring-of-arda': { uk: 'Весна Арди', original: 'Spring of Arda' },
  'event-utumno-delved': { uk: 'Заснування Утумно', original: 'Delving of Utumno' },
  'event-fall-of-the-lamps': { uk: 'Падіння Світильників', original: 'Fall of the Lamps' },
  'event-two-trees': { uk: 'Поява Двох Дерев', original: 'Birth of the Two Trees' },
  'event-awakening-of-the-elves': { uk: 'Пробудження ельфів', original: 'Awakening of the Elves' },
  'event-chaining-of-melkor': { uk: 'Полон Мелькора', original: 'Chaining of Melkor' },
  'event-great-journey': { uk: 'Великий похід', original: 'Great Journey' },
  'event-tirion-built': { uk: 'Заснування Тіріона', original: 'Building of Tirion' },
  'event-silmarils-made': { uk: 'Створення Сильмарилів', original: 'Making of the Silmarils' },
  'event-darkening-of-valinor': { uk: 'Затьмарення Валінору', original: 'Darkening of Valinor' },
  'event-kinslaying': { uk: 'Братовбивство в Альквалонде', original: 'Kinslaying at Alqualondë' },
  'event-aglarond-settled': {
    uk: 'Нові оселі ґномів та ельфів',
    original: 'Settling of Aglarond and Ithilien',
  },
  'event-shire-free-land': { uk: 'Вільна земля Гобітанії', original: 'The Shire a Free Land' },
  'event-north-counsellors': {
    uk: 'Радники Північного королівства',
    original: 'Counsellors of the North-kingdom',
  },
  'event-king-in-the-north': { uk: 'Приїзд короля на північ', original: 'The King rides north' },
  'event-westmarch': { uk: 'Дар Західної Марки', original: 'Gift of the Westmarch' },
  'event-sam-departs': { uk: 'Відплиття Сема', original: 'Departure of Samwise' },
  'event-last-ride': {
    uk: 'Остання поїздка Мері й Піпіна',
    original: 'Last ride of Merry and Pippin',
  },
  'event-passing-of-elessar': { uk: 'Смерть короля Елессара', original: 'Passing of King Elessar' },
  'event-last-ship': { uk: 'Сірий корабель Леґоласа', original: 'Grey ship of Legolas' },
  'event-red-book-copied': { uk: 'Копія Книги Тана', original: 'Copy of the Thain’s Book' },
  'event-first-sunrise': { uk: 'Перший схід Сонця', original: 'First Rising of the Sun' },
  'event-siege-of-angband': { uk: 'Облога Анґбанда', original: 'Siege of Angband' },
  'event-gondolin-hidden': { uk: 'Заселення Ґондоліна', original: 'Settling of Gondolin' },
  'event-coming-of-men': { uk: 'Прихід людей на Захід', original: 'Coming of Men into the West' },
  'event-dagor-bragollach': {
    uk: 'Дагор Браґоллах',
    original: 'Dagor Bragollach',
    aliases: [{ uk: 'Битва Раптового Полум’я', original: 'Battle of Sudden Flame' }],
  },
  'event-silmaril-taken': { uk: 'Здобуття Сильмарила', original: 'Quest for the Silmaril' },
  'event-nirnaeth': {
    uk: 'Нірнает Арноедіад',
    original: 'Nirnaeth Arnoediad',
    aliases: [{ uk: 'Битва Незліченних Сліз', original: 'Battle of Unnumbered Tears' }],
  },
  'event-fall-of-nargothrond': { uk: 'Падіння Нарґотронда', original: 'Fall of Nargothrond' },
  'event-ruin-of-doriath': { uk: 'Загибель Доріату', original: 'Ruin of Doriath' },
  'event-fall-of-gondolin': { uk: 'Падіння Ґондоліна', original: 'Fall of Gondolin' },
  'event-voyage-of-earendil': { uk: 'Плавання Еаренділа', original: 'Voyage of Eärendil' },
  'event-war-of-wrath': { uk: 'Війна Гніву', original: 'War of Wrath' },
  'event-numenor-settled': {
    uk: 'Едайн прибувають до Нуменору',
    original: 'Settlement of Númenor',
  },
  'event-ring-forged': { uk: 'Викування Єдиного Персня', original: 'Forging of the One Ring' },
  'event-eregion-falls': { uk: 'Падіння Ереґіону', original: 'Fall of Eregion' },
  'event-downfall': { uk: 'Загибель Нуменору', original: 'Downfall of Númenor' },
  'event-realms-in-exile': { uk: 'Королівства у вигнанні', original: 'Realms in Exile' },
  'event-last-alliance': {
    uk: 'Перемога Останнього Союзу',
    original: 'Victory of the Last Alliance',
  },
  'event-gladden-fields': {
    uk: 'Загибель Ісілдура на Ірисних полях',
    original: 'Disaster of the Gladden Fields',
  },
  'event-istari-arrival': {
    uk: 'Прибуття Істарі до Середзем\u2019я',
    original: 'Arrival of the Istari',
  },
  'event-shire-founding': { uk: 'Заснування Гобітанії', original: 'Founding of the Shire' },
  'event-fall-of-angmar': { uk: 'Падіння Анґмара', original: 'Fall of Angmar' },
  'event-loss-of-earnur': { uk: 'Зникнення короля Еарнура', original: 'Disappearance of Eärnur' },
  'event-oath-of-eorl': { uk: 'Клятва Еорла і заснування Рогану', original: 'Oath of Eorl' },
  'event-quest-of-erebor': { uk: 'Похід до Еребору', original: 'Quest of Erebor' },
  'event-council-of-elrond': { uk: 'Рада в Елронда', original: 'Council of Elrond' },
  'event-ring-destroyed': {
    uk: 'Знищення Єдиного Персня',
    original: 'Destruction of the One Ring',
  },
  'event-coronation-elessar': {
    uk: 'Коронація короля Елессара',
    original: 'Coronation of King Elessar',
  },
  'event-grey-havens-departure': {
    uk: 'Відплиття Хранителів із Сірих Гаваней',
    original: 'Departure from the Grey Havens',
  },

  'event-lindon-founded': {
    uk: 'Заснування Сірих Гаваней',
    original: 'Founding of the Grey Havens',
  },
  'event-eregion-founded': { uk: 'Заснування Ереґіону', original: 'Founding of Eregion' },
  'event-barad-dur-begun': {
    uk: 'Початок будівництва Барад-дура',
    original: 'Barad-dûr begun',
  },
  'event-annatar': { uk: 'Саурон як Аннатар', original: 'Sauron as Annatar' },
  'event-three-rings': {
    uk: 'Викування Трьох Перснів',
    original: 'The Three Rings completed',
  },
  'event-nazgul-appear': { uk: 'Поява Назґулів', original: 'The Nazgûl appear' },
  'event-pelargir-built': { uk: 'Будівництво Пеларґіра', original: 'Pelargir built' },
  'event-sauron-captive': {
    uk: 'Саурон бранцем у Нуменорі',
    original: 'Sauron taken to Númenor',
  },
  'event-minas-ithil-taken': { uk: 'Падіння Мінас-Ітіла', original: 'Minas Ithil taken' },
  'event-alliance-formed': {
    uk: 'Створення Останнього Союзу',
    original: 'The Last Alliance formed',
  },

  // Figures (27 Third Age MVP figures)
  frodo: {
    uk: 'Фродо Торбин',
    original: 'Frodo Baggins',
    aliases: [
      { uk: 'Хранитель Персня', original: 'Ring-bearer' },
      { uk: 'Дев\u2019ятипалий Фродо', original: 'Frodo of the Nine Fingers' },
    ],
  },
  sam: {
    uk: 'Семвайз Ґемджі',
    original: 'Samwise Gamgee',
    aliases: [{ uk: 'Сем Хоробрий', original: 'Samwise the Stouthearted' }],
  },
  merry: {
    uk: 'Меріадок Брендібак',
    original: 'Meriadoc Brandybuck',
    aliases: [{ uk: 'Мері Величний', original: 'Meriadoc the Magnificent' }],
  },
  pippin: {
    uk: 'Переґрін Тук',
    original: 'Peregrin Took',
    aliases: [{ uk: 'Ерніль і Феріаннат', original: 'Ernil i Pheriannath' }],
  },
  bilbo: {
    uk: 'Більбо Торбин',
    original: 'Bilbo Baggins',
    aliases: [{ uk: 'Зламувач', original: 'Burglar' }],
  },
  gandalf: {
    uk: 'Ґандальф',
    original: 'Gandalf',
    aliases: [
      { uk: 'Мітрандір', original: 'Mithrandir' },
      { uk: 'Олорін', original: 'Olórin' },
      { uk: 'Ґандальф Сірий / Білий', original: 'Gandalf the Grey / White' },
    ],
  },
  aragorn: {
    uk: 'Араґорн II',
    original: 'Aragorn II',
    aliases: [
      { uk: 'Елессар Телконтар', original: 'Elessar Telcontar' },
      { uk: 'Блукач', original: 'Strider' },
      { uk: 'Естель', original: 'Estel' },
      { uk: 'Торонґіль', original: 'Thorongil' },
    ],
  },
  boromir: {
    uk: 'Боромир',
    original: 'Boromir',
    aliases: [{ uk: 'Воєвода Білої Вежі', original: 'Captain of the White Tower' }],
  },
  faramir: {
    uk: 'Фарамир',
    original: 'Faramir',
    aliases: [{ uk: 'Князь Ітілієну', original: 'Prince of Ithilien' }],
  },
  denethor: {
    uk: 'Денетор II',
    original: 'Denethor II',
    aliases: [{ uk: 'Намісник Ґондору', original: 'Steward of Gondor' }],
  },
  theoden: {
    uk: 'Теоден',
    original: 'Théoden',
    aliases: [{ uk: 'Теоден Еднев', original: 'Théoden Ednew' }],
  },
  eowyn: {
    uk: 'Еовін',
    original: 'Éowyn',
    aliases: [
      { uk: 'Дернгельм', original: 'Dernhelm' },
      { uk: 'Біла Пані Рогану', original: 'White Lady of Rohan' },
    ],
  },
  eomer: {
    uk: 'Еомер',
    original: 'Éomer',
    aliases: [{ uk: 'Еомер Еадіґ', original: 'Éomer Éadig' }],
  },
  legolas: {
    uk: 'Леґолас',
    original: 'Legolas',
    aliases: [{ uk: 'Леґолас Зеленолист', original: 'Legolas Greenleaf' }],
  },
  gimli: {
    uk: 'Ґімлі',
    original: 'Gimli',
    aliases: [{ uk: 'Друг Ельфів', original: 'Elf-friend' }],
  },
  gollum: {
    uk: 'Ґолум',
    original: 'Gollum',
    aliases: [{ uk: 'Смеаґол', original: 'Sméagol' }],
  },
  thorin: {
    uk: 'Торін II Дубощит',
    original: 'Thorin II Oakenshield',
  },
  dain: {
    uk: 'Даїн II Залізноступ',
    original: 'Dáin II Ironfoot',
  },
  bard: {
    uk: 'Бард Лучник',
    original: 'Bard the Bowman',
    aliases: [{ uk: 'Король Долу', original: 'King of Dale' }],
  },
  elrond: {
    uk: 'Елронд',
    original: 'Elrond',
    aliases: [{ uk: 'Елронд Напівельф', original: 'Elrond Half-elven' }],
  },
  galadriel: {
    uk: 'Ґаладріель',
    original: 'Galadriel',
    aliases: [
      { uk: 'Артаніс', original: 'Artanis' },
      { uk: 'Нервен', original: 'Nerwen' },
      { uk: 'Володарка Лорієну', original: 'Lady of Lórien' },
    ],
  },
  saruman: {
    uk: 'Саруман',
    original: 'Saruman',
    aliases: [
      { uk: 'Курунір', original: 'Curunír' },
      { uk: 'Курумо', original: 'Curumo' },
      { uk: 'Шаркі', original: 'Sharkey' },
    ],
  },
  sauron: {
    uk: 'Саурон',
    original: 'Sauron',
    aliases: [
      { uk: 'Ґортаур', original: 'Gorthaur' },
      { uk: 'Аннатар', original: 'Annatar' },
      { uk: 'Некромант', original: 'The Necromancer' },
    ],
  },
  'witch-king': {
    uk: 'Король-чарівник Анґмара',
    original: 'The Witch-king of Angmar',
    aliases: [{ uk: 'Володар назґулів', original: 'Lord of the Nazgûl' }],
  },
  isildur: {
    uk: 'Ісілдур',
    original: 'Isildur',
  },
  earnur: {
    uk: 'Еарнур',
    original: 'Eärnur',
  },
  eorl: {
    uk: 'Еорл Юний',
    original: 'Eorl the Young',
  },

  // Figures (10 Second Age MVP figures)
  elros: { uk: 'Елрос Тар-Мінйатур', original: 'Elros Tar-Minyatur' },
  'tar-aldarion': { uk: 'Тар-Алдаріон', original: 'Tar-Aldarion' },
  'gil-galad': {
    uk: 'Ґіл-ґалад',
    original: 'Gil-galad',
    aliases: [{ uk: 'Ереініон', original: 'Ereinion' }],
  },
  celebrimbor: { uk: 'Келебрімбор', original: 'Celebrimbor' },
  cirdan: { uk: 'Кірдан Корабел', original: 'Círdan the Shipwright' },
  'ar-pharazon': {
    uk: 'Ар-Фаразон Золотий',
    original: 'Ar-Pharazôn the Golden',
    aliases: [{ uk: 'Тар-Каліон', original: 'Tar-Calion' }],
  },
  'tar-miriel': {
    uk: 'Тар-Міріель',
    original: 'Tar-Míriel',
    aliases: [{ uk: 'Ар-Зімрафель', original: 'Ar-Zimraphel' }],
  },
  amandil: { uk: 'Аманділ', original: 'Amandil' },
  elendil: {
    uk: 'Еленділ',
    original: 'Elendil',
    aliases: [{ uk: 'Еленділ Високий', original: 'Elendil the Tall' }],
  },
  anarion: { uk: 'Анаріон', original: 'Anárion' },

  // Figures of the First Age
  feanor: {
    uk: 'Феанор',
    original: 'Fëanor',
    aliases: [{ uk: 'Куруфінве', original: 'Curufinwë' }],
  },
  maedhros: { uk: 'Маедрос', original: 'Maedhros' },
  fingolfin: { uk: 'Фінґолфін', original: 'Fingolfin' },
  turgon: { uk: 'Турґон', original: 'Turgon' },
  finrod: {
    uk: 'Фінрод Фелаґунд',
    original: 'Finrod Felagund',
    aliases: [{ uk: 'Ном', original: 'Nóm' }],
  },
  thingol: {
    uk: 'Тінґол',
    original: 'Thingol',
    aliases: [
      { uk: 'Ельве Синґолло', original: 'Elwë Singollo' },
      { uk: 'Елу Тінґол', original: 'Elu Thingol' },
    ],
  },
  melian: { uk: 'Меліан', original: 'Melian' },
  beren: {
    uk: 'Берен',
    original: 'Beren',
    aliases: [
      { uk: 'Ерхаміон, Однорукий', original: 'Erchamion, the One-handed' },
      { uk: 'Камлост, Порожньорукий', original: 'Camlost, the Empty-handed' },
    ],
  },
  luthien: { uk: 'Лутієн Тінувіель', original: 'Lúthien Tinúviel' },
  hurin: {
    uk: 'Гурін Таліон',
    original: 'Húrin Thalion',
    aliases: [{ uk: 'Гурін Стійкий', original: 'Húrin the Steadfast' }],
  },
  turin: {
    uk: 'Турін Турамбар',
    original: 'Túrin Turambar',
    aliases: [
      { uk: 'Нейтан', original: 'Neithan' },
      { uk: 'Мормеґіль, Чорний Меч', original: 'Mormegil, the Black Sword' },
    ],
  },
  tuor: { uk: 'Туор', original: 'Tuor' },
  earendil: {
    uk: 'Еаренділ',
    original: 'Eärendil',
    aliases: [{ uk: 'Еаренділ Мореплавець', original: 'Eärendil the Mariner' }],
  },
  morgoth: {
    uk: 'Морґот',
    original: 'Morgoth',
    aliases: [
      { uk: 'Мелькор', original: 'Melkor' },
      { uk: 'Бауґлір', original: 'Bauglir' },
    ],
  },

  // Artifacts of the First Age
  silmarils: { uk: 'Сильмарили', original: 'The Silmarils' },
  nauglamir: {
    uk: 'Наугламір',
    original: 'Nauglamír',
    aliases: [{ uk: 'Намисто ґномів', original: 'The Necklace of the Dwarves' }],
  },
  gurthang: {
    uk: 'Ґуртанґ',
    original: 'Gurthang',
    aliases: [
      { uk: 'Анґлахель', original: 'Anglachel' },
      { uk: 'Залізо Смерті', original: 'Iron of Death' },
    ],
  },
  'dragon-helm': {
    uk: 'Драконячий Шолом',
    original: 'The Dragon-helm of Dor-lómin',
    aliases: [{ uk: 'Шолом Гадора', original: 'The Helm of Hador' }],
  },
  'ring-of-barahir': { uk: 'Перстень Барагіра', original: 'The Ring of Barahir' },
  angrist: { uk: 'Анґріст', original: 'Angrist' },
  ringil: { uk: 'Рінґіль', original: 'Ringil' },

  // Artifacts (10 Third Age MVP artifacts)
  'one-ring': {
    uk: 'Єдиний Перстень',
    original: 'The One Ring',
    aliases: [
      { uk: 'Перстень Всевладдя', original: 'The Ruling Ring' },
      { uk: 'Прокляття Ісілдура', original: "Isildur's Bane" },
    ],
  },
  'narsil-anduril': {
    uk: 'Нарсіл / Андуріл',
    original: 'Narsil / Andúril',
    aliases: [{ uk: 'Полум\u2019я Заходу', original: 'Flame of the West' }],
  },
  'orthanc-palantir': {
    uk: 'Палантір Ортанка',
    original: 'The Orthanc-stone',
    aliases: [{ uk: 'Камінь Ортанка', original: 'Palantír of Orthanc' }],
  },
  'phial-of-galadriel': {
    uk: 'Фіал Ґаладріель',
    original: 'The Phial of Galadriel',
  },
  sting: {
    uk: 'Жало',
    original: 'Sting',
  },
  'mithril-coat': {
    uk: 'Мітрилова кольчуга',
    original: 'The Mithril Coat',
  },
  'horn-of-boromir': {
    uk: 'Ріг Боромира',
    original: 'The Horn of Boromir',
    aliases: [{ uk: 'Великий Ріг Ґондору', original: 'Great Horn of Gondor' }],
  },
  arkenstone: {
    uk: 'Аркенстон',
    original: 'The Arkenstone',
    aliases: [{ uk: 'Серце Гори', original: 'Heart of the Mountain' }],
  },
  elessar: {
    uk: 'Елессар',
    original: 'The Elessar',
    aliases: [{ uk: 'Ельфійський камінь', original: 'Elfstone' }],
  },
  narya: {
    uk: 'Нар\u2019я',
    original: 'Narya',
    aliases: [
      { uk: 'Перстень Вогню', original: 'Ring of Fire' },
      { uk: 'Червоний Перстень', original: 'The Red Ring' },
    ],
  },

  // Artifacts (6 Second Age MVP artifacts)
  nenya: {
    uk: 'Ненья',
    original: 'Nenya',
    aliases: [{ uk: 'Перстень Адаманту', original: 'Ring of Adamant' }],
  },
  vilya: {
    uk: 'Вілья',
    original: 'Vilya',
    aliases: [{ uk: 'Перстень Повітря', original: 'Ring of Air' }],
  },
  'seven-rings': { uk: 'Сім Перснів', original: 'The Seven Rings' },
  'nine-rings': { uk: 'Дев\u2019ять Перснів', original: 'The Nine Rings' },
  aiglos: {
    uk: 'Айґлос',
    original: 'Aiglos',
    aliases: [{ uk: 'Аеґлос', original: 'Aeglos' }],
  },
  elendilmir: {
    uk: 'Еленділмір',
    original: 'Elendilmir',
    aliases: [{ uk: 'Зірка Еленділа', original: 'Star of Elendil' }],
  },

  // Secondary figures referenced as commanders, makers, or owners (not in the 27 MVP figures)
  glorfindel: { uk: 'Ґлорфіндель', original: 'Glorfindel' },
  cirion: { uk: 'Кіріон', original: 'Cirion' },
  thrain: { uk: 'Траїн II', original: 'Thráin II' },
  thror: { uk: 'Трор', original: 'Thrór' },
  nain: { uk: 'Наїн', original: 'Náin' },
  azog: { uk: 'Азоґ', original: 'Azog' },
  bolg: { uk: 'Болґ', original: 'Bolg' },
  thranduil: { uk: 'Трандуїл', original: 'Thranduil' },
  beorn: { uk: 'Беорн', original: 'Beorn' },
  erkenbrand: { uk: 'Еркенбранд', original: 'Erkenbrand' },
  imrahil: { uk: 'Імрагіль', original: 'Imrahil' },
  gothmog: { uk: 'Ґотмоґ', original: 'Gothmog' },
  'mouth-of-sauron': { uk: 'Вуста Саурона', original: 'Mouth of Sauron' },
  telchar: { uk: 'Тельхар із Ноґрода', original: 'Telchar of Nogrod' },
  // Commanders of the great battles of Beleriand
  aegnor: { uk: 'Аегнор', original: 'Aegnor' },
  ancalagon: { uk: 'Анкалаґон Чорний', original: 'Ancalagon the Black' },
  angrod: { uk: 'Анґрод', original: 'Angrod' },
  ecthelion: { uk: 'Ектеліон із Джерела', original: 'Ecthelion of the Fountain' },
  eonwe: { uk: 'Еонве', original: 'Eönwë' },
  finarfin: { uk: 'Фінарфін', original: 'Finarfin' },
  glaurung: { uk: 'Ґлаурунґ', original: 'Glaurung' },
  'gothmog-balrog': { uk: 'Ґотмоґ, князь балрогів', original: 'Gothmog, Lord of Balrogs' },
  gwindor: { uk: 'Ґвіндор', original: 'Gwindor' },
  huor: { uk: 'Гуор', original: 'Huor' },
  maeglin: { uk: 'Маеґлін', original: 'Maeglin' },
  uldor: { uk: 'Улдор Проклятий', original: 'Uldor the Accursed' },
  // Makers and owners of the First Age treasures
  barahir: { uk: 'Барагір', original: 'Barahir' },
  beleg: { uk: 'Белеґ Тугий Лук', original: 'Beleg Strongbow' },
  eol: { uk: 'Еол', original: 'Eöl' },
  dior: { uk: 'Діор', original: 'Dior' },
  elwing: { uk: 'Ельвінґ', original: 'Elwing' },
  curufin: { uk: 'Куруфін', original: 'Curufin' },
  maglor: { uk: 'Маґлор', original: 'Maglor' },
  azaghal: { uk: 'Азаґгал', original: 'Azaghâl' },
  fingon: { uk: 'Фінґон', original: 'Fingon' },
  hador: { uk: 'Гадор Золотоволосий', original: 'Hador the Golden-haired' },
  'valinor-noldor': { uk: 'Нолдори Валінору', original: 'Noldor of Valinor' },
  'blue-mountain-dwarves': { uk: 'Ґноми Синіх гір', original: 'Dwarves of the Blue Mountains' },
  enerdhil: { uk: 'Енерділь', original: 'Enerdhil' },
  vorondil: { uk: 'Воронділь Мисливець', original: 'Vorondil the Hunter' },
  deagol: { uk: 'Деаґол', original: 'Déagol' },
  arvedui: { uk: 'Арведуї', original: 'Arvedui' },
  earnil: { uk: 'Еарніль II', original: 'Eärnil II' },
  celeborn: { uk: 'Келеборн', original: 'Celeborn' },
  arwen: { uk: 'Арвен Ундоміель', original: 'Arwen Undómiel' },
  'gondolin-smiths': { uk: 'Ковалі Ґондоліна', original: 'Smiths of Gondolin' },
  'erebor-dwarves': { uk: 'Ґноми Еребору', original: 'Dwarves of Erebor' },
  'thrain-i': { uk: 'Траїн I', original: 'Thráin I' },
  'unknown-maker': { uk: 'Невідомий майстер', original: 'Unknown maker' },
} as const satisfies Record<string, NameEntry>;

export type NameKey = keyof typeof NAMES;
