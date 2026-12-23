import { NAMES } from '@shared/config';
import type { ArdaDate } from '@shared/lib';
import type { SourceRef } from '@shared/model';
import type { ChronicleEvent } from '../model/event.types';

const lamps = (year: number): ArdaDate => ({ era: 'YL', year });
const trees = (year: number): ArdaDate => ({ era: 'YT', year });
const quenta = (section: string): SourceRef => ({
  book: 'silmarillion',
  section: `Квента Сильмариліон, ${section}`,
});
const BEGINNING = quenta('розд. 1 «Про початок днів»');
const COMING = quenta('розд. 3 «Про прихід ельфів і полон Мелькора»');
const DARKENING = quenta('розд. 8 «Про затьмарення Валінору»');

/** The books give an order here, not years. Every date is a place on our approximate scale. */
export const BEFORE_THE_SUN_EVENTS: readonly ChronicleEvent[] = [
  {
    slug: 'event-raising-of-the-lamps',
    name: NAMES['event-raising-of-the-lamps'],
    date: lamps(1),
    placeSlug: 'illuin',
    summary:
      'Ауле викував два велетенські Світильники, Варда наповнила їх світлом, а Манве освятив. [[illuin|Іллуїн]] поставили на півночі, [[ormal|Ормал]] на півдні.',
    figures: [],
    sources: [BEGINNING],
  },
  {
    slug: 'event-spring-of-arda',
    name: NAMES['event-spring-of-arda'],
    date: lamps(100),
    endDate: lamps(900),
    placeSlug: 'almaren',
    summary:
      'Під незмінним світлом зійшло насіння Яванни, виросли перші ліси й з’явилися звірі. Валар оселилися на острові [[almaren|Альмарен]].',
    figures: [],
    sources: [BEGINNING],
  },
  {
    slug: 'event-utumno-delved',
    name: NAMES['event-utumno-delved'],
    date: lamps(900),
    placeSlug: 'utumno',
    summary:
      'Поки валар святкували, [[morgoth|Мелькор]] потай повернувся в Арду й викопав на далекій півночі твердиню [[utumno|Утумно]]. Від його ненависті почала в’янути Весна Арди.',
    figures: ['morgoth'],
    sources: [BEGINNING],
  },
  {
    slug: 'event-fall-of-the-lamps',
    name: NAMES['event-fall-of-the-lamps'],
    date: lamps(1000),
    placeSlug: 'almaren',
    summary:
      '[[morgoth|Мелькор]] ударив раптово й повалив обидва стовпи. Земля розкололася, моря піднялися, а полум’я зі Світильників випалило все довкола. Обриси світу змінилися назавжди.',
    figures: ['morgoth'],
    sources: [BEGINNING],
  },
  {
    slug: 'event-two-trees',
    name: NAMES['event-two-trees'],
    date: trees(1),
    placeSlug: 'ezellohar',
    summary:
      'Валар відгородили Аман горами Пелорі. На пагорбі [[ezellohar|Езеллохар]] Яванна виспівала з землі Тельперіон і Лауреліну, і від їхнього світла почався лік часу.',
    figures: [],
    sources: [BEGINNING],
  },
  {
    slug: 'event-awakening-of-the-elves',
    name: NAMES['event-awakening-of-the-elves'],
    date: trees(1050),
    placeSlug: 'cuivienen',
    summary:
      'Варда запалила нові зорі, і під ними біля затоки [[cuivienen|Куівіенен]] пробудилися перші ельфи.',
    figures: [],
    sources: [COMING],
  },
  {
    slug: 'event-chaining-of-melkor',
    name: NAMES['event-chaining-of-melkor'],
    date: trees(1090),
    endDate: trees(1100),
    placeSlug: 'utumno',
    summary:
      'Щоб захистити ельфів, валар пішли війною на північ, зруйнували [[utumno|Утумно]] й скували [[morgoth|Мелькора]]. Його ув’язнили в чертогах [[mandos|Мандоса]] на три віки.',
    figures: ['morgoth'],
    sources: [COMING],
  },
  {
    slug: 'event-great-journey',
    name: NAMES['event-great-journey'],
    date: trees(1105),
    endDate: trees(1140),
    placeSlug: 'cuivienen',
    summary:
      'На запрошення валар три ельфійські роди рушили з [[cuivienen|Куівіенену]] на захід. Дорогою частина відстала. [[thingol|Елве]] зустрів у лісі [[melian|Меліан]] і лишився в Белеріанді.',
    figures: ['thingol', 'melian'],
    sources: [COMING, quenta('розд. 4 «Про Тінґола і Меліан»')],
  },
  {
    slug: 'event-tirion-built',
    name: NAMES['event-tirion-built'],
    date: trees(1140),
    placeSlug: 'tirion',
    summary:
      'У проході крізь Пелорі ваньяр і нолдори збудували на пагорбі біле місто [[tirion|Тіріон]]. Телері згодом осіли біля моря, в [[alqualonde|Альквалонде]].',
    figures: [],
    sources: [quenta('розд. 5 «Про Ельдамар і князів ельдаліе»')],
  },
  {
    slug: 'event-silmarils-made',
    name: NAMES['event-silmarils-made'],
    date: trees(1450),
    placeSlug: 'tirion',
    summary:
      '[[feanor|Феанор]] замкнув світло Двох Дерев у трьох [[silmarils|Сильмарилах]]. [[morgoth|Мелькор]], уже відпущений на волю, забажав їх і почав сварити князів нолдорів між собою.',
    figures: ['feanor', 'morgoth'],
    artifacts: ['silmarils'],
    sources: [quenta('розд. 7 «Про Сильмарили і неспокій нолдорів»')],
  },
  {
    slug: 'event-darkening-of-valinor',
    name: NAMES['event-darkening-of-valinor'],
    date: trees(1495),
    placeSlug: 'ezellohar',
    summary:
      'Під час свята [[morgoth|Мелькор]] привів на [[ezellohar|Езеллохар]] Унґоліант. Він пробив стовбури Дерев, вона випила їхнє світло. Потім він убив Фінве у [[formenos|Форменосі]] й забрав [[silmarils|Сильмарили]].',
    figures: ['morgoth', 'feanor'],
    artifacts: ['silmarils'],
    sources: [DARKENING, quenta('розд. 9 «Про втечу нолдорів»')],
  },
  {
    slug: 'event-kinslaying',
    name: NAMES['event-kinslaying'],
    date: trees(1495),
    placeSlug: 'alqualonde',
    summary:
      '[[feanor|Феанор]] із синами заприсягся повернути [[silmarils|Сильмарили]] й повів нолдорів у вигнання. Телері не віддали їм кораблів, і в [[alqualonde|Альквалонде]] ельфи вперше пролили кров ельфів.',
    figures: ['feanor', 'maedhros', 'fingolfin'],
    sources: [quenta('розд. 9 «Про втечу нолдорів»')],
  },
];
