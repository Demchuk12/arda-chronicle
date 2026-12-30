import { NAMES } from '@shared/config';
import type { PlaceEntry } from '../model/place.types';

const witness = [{ from: { era: 'TA' as const, year: 3019 } }];
const note =
  'Відносне положення засвідчене в тексті; точні координати, обриси та масштаб — схематична авторська реконструкція. Відлік від ТЕ 3019 означає датований опис, а не рік виникнення.';
const map = { book: 'lotr-rotk', section: 'Карта Рогану, Ґондору й Мордору' } as const;
const appendix = { book: 'lotr-appendices', section: 'Додаток Б, ТЕ 3019' } as const;

export const ITHILIEN_PLACES: readonly PlaceEntry[] = [
  {
    slug: 'henneth-annun',
    name: NAMES['henneth-annun'],
    kind: 'region',
    coords: [1327, 872],
    labelSide: 'end',
    showOnMap: 'near',
    exists: witness,
    dateWindowKind: 'reconstruction',
    summary: 'Прихований притулок слідопитів Ґондору в Північному Ітілієні, за водоспадом.',
    retelling:
      'Фарамир привів [[frodo|Фродо]] й [[sam|Сема]] до схованки 7 березня 3019 року. Її печера мала прихований вхід і отвір за падаючою водою; під водоспадом лежав ставок, у якому Ґолум ловив рибу. На світанку 8 березня подорожні вирушили до [[ithilien-crossroads|Перехрестя]].',
    note:
      note +
      ' Показано лише місцеву ділянку неназваного потоку; його точне русло та гирло невідомі.',
    sources: [
      { book: 'lotr-tt', section: 'Кн. IV, розд. 5–6 «Вікно на Захід», «Заборонений ставок»' },
      map,
      appendix,
    ],
  },
  {
    slug: 'ithilien-crossroads',
    name: NAMES['ithilien-crossroads'],
    kind: 'region',
    coords: [1335, 945],
    labelSide: 'end',
    showOnMap: 'near',
    exists: witness,
    dateWindowKind: 'reconstruction',
    summary: 'Перетин дороги Осґіліат — Мінас Ітіль та дороги від Мораннона до Гараду.',
    retelling:
      '10 березня 3019 року Фродо, Сем і Ґолум дісталися перехрестя. Біля західної дороги лежала відбита голова старої статуї короля Ґондору; квіти, що виросли довкола неї, повернули Фродо надію. Звідси вони повернули до [[minas-morgul|Мінас-Морґула]], а пізніше військо Заходу вирушило на північ до [[black-gate|Чорної Брами]].',
    note,
    sources: [
      { book: 'lotr-tt', section: 'Кн. IV, розд. 7 «Дорога до Перехрестя»' },
      { book: 'lotr-rotk', section: 'Кн. V, розд. 10 «Чорна Брама відчиняється»' },
      map,
      appendix,
    ],
  },
  {
    slug: 'morgulduin',
    name: NAMES.morgulduin,
    kind: 'region',
    coords: [1318, 956],
    labelSide: 'start',
    showOnMap: false,
    exists: [{ from: { era: 'TA', year: 2002 } }],
    dateWindowKind: 'reconstruction',
    summary: 'Потік із Морґульської долини; впадає в Андуїн південніше Осґіліата.',
    retelling:
      'Морґулдуїн спускається з Гір Тіні, минає [[minas-morgul|Мінас-Морґул]] і тече на захід повз [[ithilien-crossroads|Перехрестя]], далі повертає на південний захід до Андуїну. Від міста через річку вів білий міст. Фарамир попереджав подорожніх не пити води, що витікала з Морґульської долини.',
    note: 'Річка існувала до захоплення Мінас Ітіля в 2002 році Третьої епохи; цю дату взято умовно для пізньої назви. Точне русло й ширина є реконструкцією.',
    sources: [
      {
        book: 'lotr-tt',
        section: 'Кн. IV, розд. 7–8 «Дорога до Перехрестя», «Сходи Кіріт Унґолу»',
      },
      map,
    ],
  },
];
