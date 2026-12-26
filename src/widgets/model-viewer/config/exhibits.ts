import { GEAR_ON_SHOW } from './exhibits-gear';
import { GEMS_ON_SHOW } from './exhibits-gems';
import { RINGS_ON_SHOW } from './exhibits-rings';

/** One stop of the viewer: a place on the model and the side it is seen from. */
export interface ExhibitView {
  id: string;
  label: string;
  note: string;
  /** Height on the model that stays in the middle, in decimetres from the root of the blade. */
  focus: number;
  /** Length of the model that fits the frame, in decimetres. */
  span: number;
  /** Turn around the long axis and lean of its top towards the eye, in radians. */
  turn: number;
  lean: number;
}

export interface Exhibit {
  kind: 'exhibit';
  slug: string;
  /** Read out in place of the picture. */
  description: string;
  /** Stands as it is. A long model without this lies down in a wide frame. */
  upright?: boolean;
  views: readonly ExhibitView[];
}

const EXHIBITS: readonly Exhibit[] = [
  {
    kind: 'exhibit',
    slug: 'narsil-anduril',
    description:
      'Тривимірна модель Андуріла: довгий прямий меч із сонцем, сімома зірками, півмісяцем і рунами на клинку',
    views: [
      {
        id: 'whole',
        label: 'Увесь меч',
        note: 'Книга описує лише клинок: сім зірок між півмісяцем і променистим сонцем та багато рун довкола. Руків’я й пропорції — наша реконструкція.',
        focus: 3.3,
        span: 13.2,
        turn: 0.5,
        lean: 0.12,
      },
      {
        id: 'hilt',
        label: 'Руків’я',
        note: 'Перехрестя, обмотане шкірою руків’я на півтори руки та гранована головка. У книзі їх не описано, тож форма наша.',
        focus: -0.75,
        span: 4.6,
        turn: 0.42,
        lean: 0.2,
      },
      {
        id: 'signs',
        label: 'Знаки на клинку',
        note: 'Сонце, сім зірок і півмісяць вирізьбили ельфійські ковалі Рівендела. Тексту рун книга не наводить, тому на моделі вони лише орнамент.',
        focus: 3,
        span: 5.4,
        turn: 0.16,
        lean: 0.1,
      },
      {
        id: 'point',
        label: 'Вістря',
        note: 'Перекований клинок був гострий і твердий: сонце відбивалося в ньому червоним, місяць — холодним світлом.',
        focus: 8.1,
        span: 3,
        turn: 0.6,
        lean: 0.25,
      },
    ],
  },
  {
    kind: 'exhibit',
    slug: 'silmarils',
    description:
      'Тривимірна модель трьох Сильмарилів: гранені самоцвіти зі срібним і золотим сяйвом',
    views: [
      {
        id: 'all',
        label: 'Три Сильмарили',
        note: 'Книга порівнює їх із діамантами, у яких живе змішане світло Двох Дерев. Огранювання й розміри наші.',
        focus: 0.2,
        span: 10,
        turn: 0.2,
        lean: 0.2,
      },
      {
        id: 'stone',
        label: 'Один камінь',
        note: 'Навіть у найглибшій скарбниці самоцвіти сяяли власним світлом, мов зорі Варди.',
        focus: 1.4,
        span: 4.2,
        turn: 0.5,
        lean: 0.35,
      },
    ],
  },
  {
    kind: 'exhibit',
    slug: 'gurthang',
    description: 'Тривимірна модель Ґуртанґа: чорний меч, леза якого світяться блідим вогнем',
    views: [
      {
        id: 'whole',
        label: 'Увесь меч',
        note: 'Книга описує чорний клинок із заліза, що впало з неба, і блідий вогонь на лезах. Обриси меча наші.',
        focus: 3.3,
        span: 13.4,
        turn: 0.5,
        lean: 0.12,
      },
      {
        id: 'hilt',
        label: 'Руків’я',
        note: 'Руків’я в книзі не описано, тож крилате перехрестя, срібний дріт і темний камінь ми додумали.',
        focus: -0.85,
        span: 4.7,
        turn: 0.42,
        lean: 0.2,
      },
      {
        id: 'edge',
        label: 'Клинок',
        note: 'Після перекування леза засяяли блідим вогнем. Смуги на металі взято зі справжнього метеоритного заліза.',
        focus: 6.6,
        span: 4.4,
        turn: 0.35,
        lean: 0.2,
      },
    ],
  },
  ...RINGS_ON_SHOW,
  ...GEMS_ON_SHOW,
  ...GEAR_ON_SHOW,
];

export const exhibitBySlug = (slug: string): Exhibit | undefined =>
  EXHIBITS.find((exhibit) => exhibit.slug === slug);
