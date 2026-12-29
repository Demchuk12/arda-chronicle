import { NAMES } from '@shared/config';
import type { PlaceEntry } from '../model/place.types';

const dwarven = [{ from: { era: 'YT' as const, year: 1250 } }];
const eregion = [{ from: { era: 'SA' as const, year: 750 } }];
const journey = { book: 'lotr-fotr', section: 'кн. II, розд. 4 «A Journey in the Dark»' } as const;
const bridge = {
  book: 'lotr-fotr',
  section: 'кн. II, розд. 5 «The Bridge of Khazad-dûm»',
} as const;
const lorien = { book: 'lotr-fotr', section: 'кн. II, розд. 6 «Lothlórien»' } as const;
const note =
  'Відоме взаємне положення брами й долини. Точні координати, розміри й відстані на атласі умовні.';
export const MORIA_PASSAGE_PLACES: readonly PlaceEntry[] = [
  {
    slug: 'doors-of-durin',
    name: NAMES['doors-of-durin'],
    kind: 'fortress',
    coords: [938, 560],
    labelSide: 'end',
    showOnMap: 'local',
    exists: eregion,
    summary: 'Західний вхід до Кгазад-думу на боці Ереґіону, створений Нарві й Келебрімбором.',
    retelling:
      'У Другу епоху дружба ґномів і ельфів [[ost-in-edhil|Остін-Еділю]] привела до створення Західної брами Морії. Нарві виконав кам’яні двері, а [[celebrimbor|Келебрімбор]] прикрасив їх написом. Зовні біля брами протікав [[sirannon|Сіраннон]]; у 3019 році Братство підійшло до неї повз [[watcher-pool|темне озеро]].',
    note:
      'Року створення дверей не наведено. Показ умовно від заснування Ереґіону у ДЕ 750. ' + note,
    sources: [journey, { book: 'lotr-appendices', section: 'Додаток Б (ДЕ 750)' }],
  },
  {
    slug: 'great-gates-moria',
    name: NAMES['great-gates-moria'],
    kind: 'fortress',
    coords: [998, 559],
    labelSide: 'end',
    showOnMap: 'local',
    exists: dwarven,
    summary: 'Початковий східний вхід до Морії з Дімрільської долини.',
    retelling:
      'Східна брама Кгазад-думу відкривається в [[dimrill-dale|Дімрільську долину]], трохи північніше [[mirrormere|Дзеркального озера]]. Біля цього входу в 2799 році завершилася війна ґномів і орків, а в 3019 році звідси вийшли члени Братства після подій біля [[bridge-of-khazad-dum|мосту]].',
    note: 'Початок історії східного входу умовно прив’язаний до заснування Кгазад-думу. ' + note,
    sources: [
      bridge,
      lorien,
      { book: 'lotr-appendices', section: 'Додаток А, част. III «Народ Дюріна»' },
    ],
  },
  {
    slug: 'sirannon',
    name: NAMES.sirannon,
    kind: 'region',
    coords: [918, 566],
    labelSide: 'end',
    showOnMap: 'local',
    summary: 'Брамний потік, що тече західним схилом Мглистих гір у бік Ереґіону.',
    retelling:
      'Від західного схилу гір Сіраннон збігав порожистим руслом і падав із [[stair-falls|Східчастого водоспаду]] біля підступів до [[doors-of-durin|Брами Дюріна]]. У пізні роки Третьої епохи перегата утворила [[watcher-pool|озеро]], і вода нижче водоспаду майже вичерпалася.',
    note: 'На карті показано приблизний коридор русла, не гарантований стан течії в усі роки. Точне гирло не засвідчене, тому потік не з’єднано з вигаданим притоком.',
    sources: [journey],
  },
  {
    slug: 'stair-falls',
    name: NAMES['stair-falls'],
    kind: 'region',
    coords: [929, 561],
    labelSide: 'end',
    showOnMap: 'local',
    summary: 'Водоспад Брамного потоку біля західного підходу до Морії.',
    retelling:
      'Водоспад Сіраннону спускався з кам’яного уступу над Ереґіоном. Братство у січні 3019 року побачило, що вода майже не тече через перегату вище. Шлях далі вів повз [[watcher-pool|озеро]] до [[doors-of-durin|Західної брами]].',
    note,
    sources: [journey],
  },
  {
    slug: 'watcher-pool',
    name: NAMES['watcher-pool'],
    kind: 'region',
    coords: [934, 560],
    labelSide: 'end',
    showOnMap: false,
    exists: [{ from: { era: 'TA', year: 2994 } }],
    summary: 'Темне застійне озеро перед Західною брамою Морії, де мешкав Водяний Сторож.',
    retelling:
      'Русло [[sirannon|Сіраннону]] було перегороджено, й вода затопила підхід до [[doors-of-durin|Брами Дюріна]]. Запис про кінець колонії Баліна засвідчує воду біля брами в 2994 році. У 3019 році тут на Братство напала істота з води. Хто саме перегородив потік, остаточно не встановлено.',
    note: 'Показ з першого певного свідчення 2994 року, а не заявлений рік утворення озера. Межі водойми не вигадано.',
    sources: [journey, bridge],
  },
  {
    slug: 'bridge-of-khazad-dum',
    name: NAMES['bridge-of-khazad-dum'],
    kind: 'region',
    coords: [960, 560],
    labelSide: 'end',
    showOnMap: false,
    exists: dwarven,
    summary: 'Вузький кам’яний міст над безоднею в Другій залі Морії, поблизу східного виходу.',
    retelling:
      'Останній відтинок шляху Братства пролягав через вузький кам’яний міст над глибиною. Тут [[gandalf|Ґандальф]] зупинив балроґа; після його падіння решта Братства дісталася [[great-gates-moria|Східної брами]].',
    note: 'Підземний об’єкт позначено координатами Морії; точного положення всередині гори на поверхневій мапі не вигадано.',
    sources: [bridge],
  },
  {
    slug: 'chamber-of-mazarbul',
    name: NAMES['chamber-of-mazarbul'],
    kind: 'region',
    coords: [960, 560],
    labelSide: 'end',
    showOnMap: false,
    exists: dwarven,
    summary: 'Зала Літописів у Морії, де Братство знайшло гробницю Баліна та книгу колонії.',
    retelling:
      'У світлі вузького отвору зверху Братство оглянуло залу з гробницею Баліна. Знайдені літописи розповіли про останні дні колонії, заблокований шлях через [[doors-of-durin|Західну браму]] й напад на ґномів. Далі мандрівники поспішили до [[bridge-of-khazad-dum|мосту Кгазад-думу]].',
    note: 'Підземний об’єкт позначено координатами Морії; точного плану зали й часу її створення не наведено.',
    sources: [bridge],
  },
];
