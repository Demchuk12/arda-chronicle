import { NAMES } from '@shared/config';
import type { PlaceEntry } from '../model/place.types';

const early = [{ from: { era: 'TA' as const, year: 1 } }];
const rohan = [{ from: { era: 'TA' as const, year: 2510 } }];
const chapter = { book: 'lotr-tt', section: 'кн. III, розд. 7 «Helm’s Deep»' } as const;
const road = { book: 'lotr-tt', section: 'кн. III, розд. 8 «The Road to Isengard»' } as const;
const map = { book: 'lotr-rotk', section: 'Мапа Рогану, Ґондору й Мордору' } as const;
const note =
  'Відносне розташування взято з опису; позначки й відстані збільшено для читабельності на атласі. Початковий рік показу умовний, а не дата утворення чи спорудження.';

/** The gorge opens north into the wider coomb; the Hornburg is on the
 * rock of the northern side of its gate. Small related points share one
 * source-backed route rather than pretending to be surveyed locations. */
export const HELM_HIGHLAND_PLACES: readonly PlaceEntry[] = [
  {
    slug: 'deeping-coomb',
    name: NAMES['deeping-coomb'],
    kind: 'region',
    coords: [886, 879],
    labelSide: 'start',
    showOnMap: 'local',
    exists: rohan,
    summary: 'Зелена долина Вестфолду на північ від ущелини Гельмового Яру.',
    retelling:
      'Із боку рівнини Вестфолду шлях піднімається долиною в напрямку [[helms-dike|Гельмового валу]] й [[helms-deep|Гельмового Яру]]. На південному кінці вона звужується між скелями під [[thrihyrne|Трігірном]], а [[deeping-stream|потік]] спускається в протилежному напрямку.',
    note,
    sources: [chapter, road, map],
  },
  {
    slug: 'helms-dike',
    name: NAMES['helms-dike'],
    kind: 'fortress',
    coords: [882, 888],
    labelSide: 'end',
    showOnMap: 'local',
    exists: rohan,
    summary: 'Давній земляний вал із ровом, який перетинав долину нижче Горнбурга.',
    retelling:
      'Вал простягався від одного схилу [[deeping-coomb|долини]] до іншого; [[deeping-stream|потік]] проходив крізь широкий розрив. Він захищав підступи до [[helms-deep|Горнбурга]], не будучи частиною його кам’яних мурів.',
    note: 'Не відомо, коли саме споруджено вал: початок показу прив’язано до Рогану. На карті відстань до фортеці схематична.',
    sources: [chapter, road],
  },
  {
    slug: 'hornrock',
    name: NAMES.hornrock,
    kind: 'mountain',
    coords: [879, 895],
    labelSide: 'end',
    showOnMap: false,
    exists: early,
    summary: 'Відріг скелі біля північної стіни ущелини, на якому стояв Горнбург.',
    retelling:
      'Кам’яний відріг є частиною природного рельєфу. На ньому спорудили твердиню [[helms-deep|Горнбург]]; підніжжя скелі огинав [[deeping-stream|потік]], що виходив з ущелини.',
    note,
    sources: [chapter],
  },
  {
    slug: 'helms-gate',
    name: NAMES['helms-gate'],
    kind: 'region',
    coords: [881, 898],
    labelSide: 'start',
    showOnMap: false,
    exists: rohan,
    summary: 'Вузький вхід у Гельмів Яр, замкнений природними скелями й Глибокою стіною.',
    retelling:
      'Вхід до ущелини [[helms-deep|Гельмового Яру]] обмежували скелі, [[hornrock|Рогова скеля]] з Горнбургом і [[deeping-wall|Глибока стіна]]. Це назва проходу в горах, а не окремих дверей твердині.',
    note,
    sources: [chapter],
  },
  {
    slug: 'deeping-wall',
    name: NAMES['deeping-wall'],
    kind: 'fortress',
    coords: [878, 898],
    labelSide: 'start',
    showOnMap: false,
    exists: rohan,
    summary: 'Кам’яна стіна між Горнбургом і протилежним схилом ущелини.',
    retelling:
      'Стіна перекривала вхід до ущелини з південного боку до [[helms-deep|Горнбурга]]. [[deeping-stream|Потік]] проходив крізь водовід у її підніжжі, а позаду лежав шлях до [[aglarond|Сяючих печер]].',
    note: 'Точний час спорудження невідомий; початок історії Рогану визначає умовний період показу, не заявляє точного року.',
    sources: [chapter],
  },
  {
    slug: 'thrihyrne',
    name: NAMES.thrihyrne,
    kind: 'mountain',
    coords: [876, 914],
    labelSide: 'end',
    showOnMap: 'local',
    exists: early,
    summary: 'Тривершинний гірський масив Білих гір над Гельмовим Яром.',
    retelling:
      'Під тінню Трігірну ущелина [[helms-deep|Гельмового Яру]] поступово звужується, а круті скелі закривають її від світла. Біля входу підноситься [[hornrock|Рогова скеля]] з кам’яною твердинею.',
    note,
    sources: [chapter, map],
  },
  {
    slug: 'deeping-stream',
    name: NAMES['deeping-stream'],
    kind: 'region',
    coords: [894, 873],
    labelSide: 'start',
    showOnMap: false,
    exists: early,
    summary: 'Потік із гірської ущелини, що огинає Горнбург і виходить на рівнину Вестфолду.',
    retelling:
      'Вода витікає з глибини [[helms-deep|Яру]], проходить крізь водовід під [[deeping-wall|Глибокою стіною]], біля [[hornrock|Рогової скелі]] та через прохід у [[helms-dike|Гельмовому валу]]. Далі течія прямує на північ через [[deeping-coomb|долину]].',
    note: 'Кінцеве гирло потоку не наведено в книгах. На атласі нижня течія не приєднана до вигаданої річки чи відомого Ізену.',
    sources: [chapter, road],
  },
];
