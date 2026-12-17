import type { TacticalArrow, TacticalMap, UnitPosition } from '../model/battle.types';

export interface TacticalPhaseData {
  positions: readonly UnitPosition[];
  arrows?: readonly TacticalArrow[];
}

export interface BattleTacticalSpec {
  map: TacticalMap;
  phases: readonly TacticalPhaseData[];
}

const W = 800;
const H = 480;

export const TACTICAL_SPECS: Readonly<Record<string, BattleTacticalSpec>> = {
  'gladden-fields': {
    map: {
      width: W,
      height: H,
      terrain: [
        {
          id: 'anduin',
          kind: 'river',
          d: 'M650 0 C630 140 675 280 640 480',
          label: 'Андуїн',
          labelPos: [680, 70],
        },
        {
          id: 'marsh',
          kind: 'marsh',
          d: 'M480 280 C530 250 610 260 630 330 C620 410 520 430 470 370 Z',
          label: 'Ірисні поля',
          labelPos: [545, 360],
        },
        {
          id: 'hill',
          kind: 'hill',
          d: 'M220 220 C270 165 390 165 430 225 C415 290 265 295 220 220 Z',
          label: 'Схил',
          labelPos: [325, 215],
        },
        {
          id: 'woods',
          kind: 'forest',
          d: 'M70 60 C160 40 240 80 230 155 C170 190 80 175 70 60 Z',
          label: 'Узлісся',
          labelPos: [145, 115],
        },
      ],
      units: [
        { id: 'isildur', label: 'Ісілдур', side: 'west', kind: 'hero' },
        { id: 'dunedain', label: 'Дунедайн', side: 'west', kind: 'infantry' },
        { id: 'ohtar', label: 'Охтар (Нарсіл)', side: 'west', kind: 'hero' },
        { id: 'orcs-n', label: 'Орки (північ)', side: 'foe', kind: 'infantry' },
        { id: 'orcs-s', label: 'Орки (південь)', side: 'foe', kind: 'archers' },
      ],
    },
    phases: [
      {
        positions: [
          { unitId: 'isildur', x: 370, y: 240 },
          { unitId: 'dunedain', x: 330, y: 270 },
          { unitId: 'ohtar', x: 300, y: 235 },
          { unitId: 'orcs-n', x: 210, y: 120 },
          { unitId: 'orcs-s', x: 230, y: 380 },
        ],
        arrows: [
          { d: 'M225 135 Q280 175 315 215', side: 'foe' },
          { d: 'M245 365 Q285 325 315 295', side: 'foe' },
        ],
      },
      {
        positions: [
          { unitId: 'isildur', x: 325, y: 225, status: 'engaged' },
          { unitId: 'dunedain', x: 325, y: 265, status: 'engaged' },
          { unitId: 'ohtar', x: 295, y: 225 },
          { unitId: 'orcs-n', x: 270, y: 165, status: 'engaged' },
          { unitId: 'orcs-s', x: 385, y: 295, status: 'engaged' },
        ],
        arrows: [{ d: 'M305 245 L265 185', side: 'west' }],
      },
      {
        positions: [
          { unitId: 'isildur', x: 345, y: 235, status: 'engaged' },
          { unitId: 'dunedain', x: 340, y: 270, status: 'engaged' },
          { unitId: 'ohtar', x: 110, y: 220 },
          { unitId: 'orcs-n', x: 300, y: 195, status: 'engaged' },
          { unitId: 'orcs-s', x: 400, y: 265, status: 'engaged' },
        ],
        arrows: [{ d: 'M290 225 L130 220', side: 'west', dashed: true }],
      },
      {
        positions: [
          { unitId: 'isildur', x: 645, y: 265, status: 'routed' },
          { unitId: 'dunedain', x: 355, y: 265, status: 'routed' },
          { unitId: 'ohtar', x: 80, y: 215, status: 'hidden' },
          { unitId: 'orcs-n', x: 485, y: 210 },
          { unitId: 'orcs-s', x: 560, y: 290, status: 'engaged' },
        ],
        arrows: [
          { d: 'M365 240 Q510 245 630 260', side: 'west', dashed: true },
          { d: 'M575 285 L630 268', side: 'foe' },
        ],
      },
    ],
  },

  'battle-of-fornost': {
    map: {
      width: W,
      height: H,
      terrain: [
        {
          id: 'nenuial',
          kind: 'marsh',
          d: 'M40 160 C110 130 160 190 150 290 C130 355 60 360 40 310 Z',
          label: 'Оз. Ненуїал',
          labelPos: [95, 250],
        },
        {
          id: 'hills',
          kind: 'hill',
          d: 'M290 60 C410 40 530 55 580 120 C510 155 340 155 290 60 Z',
          label: 'Північні схили',
          labelPos: [435, 105],
        },
        {
          id: 'fornost-wall',
          kind: 'wall',
          d: 'M610 165 L690 165 L690 245 L610 245 Z',
          label: 'Форност',
          labelPos: [650, 210],
        },
      ],
      units: [
        { id: 'cirdan', label: 'Кірдан і дунедайн', side: 'west', kind: 'infantry' },
        { id: 'earnur', label: 'Кіннота Еарнура', side: 'west', kind: 'cavalry' },
        { id: 'glorfindel', label: 'Ґлорфіндель', side: 'west', kind: 'cavalry' },
        { id: 'angmar', label: 'Військо Анґмара', side: 'foe', kind: 'infantry' },
        { id: 'witch-king', label: 'Король-чарівник', side: 'foe', kind: 'hero' },
      ],
    },
    phases: [
      {
        positions: [
          { unitId: 'cirdan', x: 200, y: 260 },
          { unitId: 'earnur', x: 200, y: 165 },
          { unitId: 'glorfindel', x: 720, y: 390, status: 'hidden' },
          { unitId: 'angmar', x: 560, y: 245 },
          { unitId: 'witch-king', x: 600, y: 205 },
        ],
        arrows: [
          { d: 'M225 255 L340 250', side: 'west' },
          { d: 'M540 245 L420 250', side: 'foe' },
        ],
      },
      {
        positions: [
          { unitId: 'cirdan', x: 345, y: 265, status: 'engaged' },
          { unitId: 'earnur', x: 330, y: 110 },
          { unitId: 'glorfindel', x: 700, y: 375, status: 'hidden' },
          { unitId: 'angmar', x: 430, y: 265, status: 'engaged' },
          { unitId: 'witch-king', x: 470, y: 225, status: 'engaged' },
        ],
        arrows: [{ d: 'M225 160 Q310 75 430 90', side: 'west' }],
      },
      {
        positions: [
          { unitId: 'cirdan', x: 390, y: 270, status: 'engaged' },
          { unitId: 'earnur', x: 485, y: 175, status: 'engaged' },
          { unitId: 'glorfindel', x: 625, y: 340 },
          { unitId: 'angmar', x: 495, y: 275, status: 'routed' },
          { unitId: 'witch-king', x: 540, y: 255, status: 'engaged' },
        ],
        arrows: [
          { d: 'M460 115 L485 165', side: 'west' },
          { d: 'M680 375 L575 305', side: 'west' },
        ],
      },
      {
        positions: [
          { unitId: 'cirdan', x: 470, y: 260 },
          { unitId: 'earnur', x: 535, y: 220 },
          { unitId: 'glorfindel', x: 575, y: 300 },
          { unitId: 'angmar', x: 610, y: 390, status: 'routed' },
          { unitId: 'witch-king', x: 540, y: 440, status: 'routed' },
        ],
        arrows: [{ d: 'M540 275 L540 425', side: 'foe', dashed: true }],
      },
    ],
  },

  celebrant: {
    map: {
      width: W,
      height: H,
      terrain: [
        {
          id: 'anduin',
          kind: 'river',
          d: 'M640 0 C660 160 620 320 650 480',
          label: 'Андуїн',
          labelPos: [685, 110],
        },
        {
          id: 'celebrant',
          kind: 'river',
          d: 'M80 90 C260 110 470 115 645 105',
          label: 'Срібложилка',
          labelPos: [300, 90],
        },
        {
          id: 'limlight',
          kind: 'river',
          d: 'M120 390 C310 365 490 360 635 375',
          label: 'Лімлайт',
          labelPos: [320, 405],
        },
        {
          id: 'misty',
          kind: 'hill',
          d: 'M0 120 L110 155 L95 340 L0 360 Z',
          label: 'Мглисті гори',
          labelPos: [55, 250],
        },
      ],
      units: [
        { id: 'cirion', label: 'Ґондор (Кіріон)', side: 'west', kind: 'infantry' },
        { id: 'eorl', label: 'Кіннота Еорла', side: 'west', kind: 'cavalry' },
        { id: 'balchoth', label: 'Балхоти', side: 'foe', kind: 'infantry' },
        { id: 'orcs', label: 'Орки гір', side: 'foe', kind: 'infantry' },
      ],
    },
    phases: [
      {
        positions: [
          { unitId: 'cirion', x: 375, y: 315 },
          { unitId: 'eorl', x: 390, y: 45, status: 'hidden' },
          { unitId: 'balchoth', x: 560, y: 245 },
          { unitId: 'orcs', x: 145, y: 235 },
        ],
        arrows: [
          { d: 'M655 240 L575 245', side: 'foe' },
          { d: 'M165 240 L290 275', side: 'foe' },
        ],
      },
      {
        positions: [
          { unitId: 'cirion', x: 380, y: 325, status: 'engaged' },
          { unitId: 'eorl', x: 400, y: 65 },
          { unitId: 'balchoth', x: 455, y: 265, status: 'engaged' },
          { unitId: 'orcs', x: 295, y: 280, status: 'engaged' },
        ],
        arrows: [
          { d: 'M400 75 L410 140', side: 'west' },
          { d: 'M435 280 L395 315', side: 'foe' },
        ],
      },
      {
        positions: [
          { unitId: 'cirion', x: 380, y: 315, status: 'engaged' },
          { unitId: 'eorl', x: 420, y: 205, status: 'engaged' },
          { unitId: 'balchoth', x: 485, y: 265, status: 'routed' },
          { unitId: 'orcs', x: 265, y: 265, status: 'routed' },
        ],
        arrows: [
          { d: 'M415 110 L420 195', side: 'west' },
          { d: 'M435 215 L485 255', side: 'west' },
        ],
      },
      {
        positions: [
          { unitId: 'cirion', x: 420, y: 285 },
          { unitId: 'eorl', x: 560, y: 250 },
          { unitId: 'balchoth', x: 705, y: 270, status: 'routed' },
          { unitId: 'orcs', x: 130, y: 225, status: 'routed' },
        ],
        arrows: [
          { d: 'M455 230 L610 255', side: 'west' },
          { d: 'M620 265 L695 270', side: 'foe', dashed: true },
        ],
      },
    ],
  },

  azanulbizar: {
    map: {
      width: W,
      height: H,
      terrain: [
        {
          id: 'moria-gate',
          kind: 'gate',
          d: 'M70 180 L130 180 L130 295 L70 295 Z',
          label: 'Брама Морії',
          labelPos: [100, 165],
        },
        {
          id: 'slopes',
          kind: 'hill',
          d: 'M135 80 C240 90 290 160 280 240 C290 330 230 390 135 400 Z',
          label: 'Схили',
          labelPos: [205, 130],
        },
        {
          id: 'mirrormere',
          kind: 'marsh',
          d: 'M360 355 C430 335 510 355 520 415 C480 455 370 450 360 355 Z',
          label: 'Келед-зарам',
          labelPos: [440, 405],
        },
      ],
      units: [
        { id: 'thrain', label: 'Траїн II', side: 'west', kind: 'infantry' },
        { id: 'thorin', label: 'Торін Дубощит', side: 'west', kind: 'hero' },
        { id: 'nain-dain', label: 'Залізні пагорби (Даїн)', side: 'west', kind: 'infantry' },
        { id: 'orcs', label: 'Орки Морії', side: 'foe', kind: 'infantry' },
        { id: 'azog', label: 'Азоґ', side: 'foe', kind: 'hero' },
      ],
    },
    phases: [
      {
        positions: [
          { unitId: 'thrain', x: 430, y: 185, status: 'engaged' },
          { unitId: 'thorin', x: 465, y: 260 },
          { unitId: 'nain-dain', x: 710, y: 240, status: 'hidden' },
          { unitId: 'orcs', x: 310, y: 225, status: 'engaged' },
          { unitId: 'azog', x: 185, y: 235 },
        ],
        arrows: [
          { d: 'M410 190 L335 215', side: 'west' },
          { d: 'M300 225 L395 205', side: 'foe' },
        ],
      },
      {
        positions: [
          { unitId: 'thrain', x: 515, y: 175, status: 'routed' },
          { unitId: 'thorin', x: 445, y: 255, status: 'engaged' },
          { unitId: 'nain-dain', x: 675, y: 255 },
          { unitId: 'orcs', x: 375, y: 245, status: 'engaged' },
          { unitId: 'azog', x: 225, y: 240 },
        ],
        arrows: [{ d: 'M715 255 L615 255', side: 'west' }],
      },
      {
        positions: [
          { unitId: 'thrain', x: 455, y: 175 },
          { unitId: 'thorin', x: 385, y: 235, status: 'engaged' },
          { unitId: 'nain-dain', x: 315, y: 255, status: 'engaged' },
          { unitId: 'orcs', x: 265, y: 240, status: 'routed' },
          { unitId: 'azog', x: 195, y: 240, status: 'engaged' },
        ],
        arrows: [{ d: 'M620 255 L345 255', side: 'west' }],
      },
      {
        positions: [
          { unitId: 'thrain', x: 345, y: 190 },
          { unitId: 'thorin', x: 295, y: 235 },
          { unitId: 'nain-dain', x: 185, y: 240, status: 'engaged' },
          { unitId: 'orcs', x: 240, y: 375, status: 'routed' },
          { unitId: 'azog', x: 150, y: 240, status: 'routed' },
        ],
        arrows: [
          { d: 'M295 245 L170 240', side: 'west' },
          { d: 'M245 280 L245 360', side: 'foe', dashed: true },
        ],
      },
    ],
  },

  'five-armies': {
    map: {
      width: W,
      height: H,
      terrain: [
        {
          id: 'erebor',
          kind: 'hill',
          d: 'M250 30 L550 30 L640 265 L490 200 L400 130 L310 200 L160 265 Z',
          label: 'Еребор',
          labelPos: [400, 90],
        },
        {
          id: 'gate',
          kind: 'gate',
          d: 'M375 135 L425 135 L425 170 L375 170 Z',
          label: 'Брама',
          labelPos: [400, 128],
        },
        {
          id: 'dale',
          kind: 'wall',
          d: 'M350 315 L450 315 L450 375 L350 375 Z',
          label: 'Дол',
          labelPos: [400, 350],
        },
      ],
      units: [
        { id: 'elves', label: 'Ельфи Трандуїла', side: 'west', kind: 'archers' },
        { id: 'men-dwarves', label: 'Бард і Даїн', side: 'west', kind: 'infantry' },
        { id: 'thorin', label: 'Загін Торіна', side: 'west', kind: 'hero' },
        { id: 'eagles-beorn', label: 'Орли й Беорн', side: 'west', kind: 'air' },
        { id: 'bolg', label: 'Орда Болґа', side: 'foe', kind: 'infantry' },
        { id: 'wargs', label: 'Орки й варґи', side: 'foe', kind: 'cavalry' },
      ],
    },
    phases: [
      {
        positions: [
          { unitId: 'elves', x: 245, y: 280 },
          { unitId: 'men-dwarves', x: 555, y: 280 },
          { unitId: 'thorin', x: 400, y: 160 },
          { unitId: 'eagles-beorn', x: 110, y: 95, status: 'hidden' },
          { unitId: 'bolg', x: 400, y: 425 },
          { unitId: 'wargs', x: 310, y: 405 },
        ],
        arrows: [
          { d: 'M400 405 L400 285', side: 'foe' },
          { d: 'M270 280 L360 280', side: 'west' },
          { d: 'M530 280 L440 280', side: 'west' },
        ],
      },
      {
        positions: [
          { unitId: 'elves', x: 235, y: 240, status: 'engaged' },
          { unitId: 'men-dwarves', x: 555, y: 245, status: 'engaged' },
          { unitId: 'thorin', x: 400, y: 165 },
          { unitId: 'eagles-beorn', x: 140, y: 110, status: 'hidden' },
          { unitId: 'bolg', x: 400, y: 280, status: 'engaged' },
          { unitId: 'wargs', x: 285, y: 195, status: 'engaged' },
        ],
        arrows: [{ d: 'M360 270 Q290 235 280 205', side: 'foe' }],
      },
      {
        positions: [
          { unitId: 'elves', x: 245, y: 255, status: 'engaged' },
          { unitId: 'men-dwarves', x: 530, y: 265, status: 'engaged' },
          { unitId: 'thorin', x: 400, y: 255, status: 'engaged' },
          { unitId: 'eagles-beorn', x: 215, y: 145 },
          { unitId: 'bolg', x: 400, y: 300, status: 'engaged' },
          { unitId: 'wargs', x: 345, y: 235, status: 'engaged' },
        ],
        arrows: [
          { d: 'M400 175 L400 245', side: 'west' },
          { d: 'M150 110 L265 185', side: 'west' },
        ],
      },
      {
        positions: [
          { unitId: 'elves', x: 295, y: 270 },
          { unitId: 'men-dwarves', x: 495, y: 285 },
          { unitId: 'thorin', x: 400, y: 265, status: 'routed' },
          { unitId: 'eagles-beorn', x: 395, y: 315, status: 'engaged' },
          { unitId: 'bolg', x: 400, y: 395, status: 'routed' },
          { unitId: 'wargs', x: 255, y: 425, status: 'routed' },
        ],
        arrows: [
          { d: 'M335 230 L395 305', side: 'west' },
          { d: 'M400 345 L400 420', side: 'foe', dashed: true },
        ],
      },
    ],
  },

  hornburg: {
    map: {
      width: W,
      height: H,
      terrain: [
        {
          id: 'gorge',
          kind: 'hill',
          d: 'M0 0 L240 0 L220 140 L0 180 Z M0 300 L220 340 L240 480 L0 480 Z',
          label: 'Гельмів Яр',
          labelPos: [95, 420],
        },
        {
          id: 'deep-wall',
          kind: 'wall',
          d: 'M240 130 L240 350',
          label: 'Глибока стіна',
          labelPos: [240, 112],
        },
        {
          id: 'hornburg',
          kind: 'gate',
          d: 'M125 155 L220 155 L220 250 L125 250 Z',
          label: 'Горнбург',
          labelPos: [172, 208],
        },
        {
          id: 'huorns',
          kind: 'forest',
          d: 'M610 110 C710 95 775 170 765 280 C755 375 660 400 610 340 Z',
          label: 'Гуорни',
          labelPos: [685, 250],
        },
      ],
      units: [
        { id: 'theoden', label: 'Теоден і Араґорн', side: 'west', kind: 'cavalry' },
        { id: 'defenders', label: 'Оборонці стіни', side: 'west', kind: 'archers' },
        { id: 'gandalf', label: 'Ґандальф і Еркенбранд', side: 'west', kind: 'cavalry' },
        { id: 'uruks', label: 'Урук-гаї Ізенґарду', side: 'foe', kind: 'infantry' },
        { id: 'dunlendings', label: 'Дунландці', side: 'foe', kind: 'infantry' },
      ],
    },
    phases: [
      {
        positions: [
          { unitId: 'theoden', x: 180, y: 205 },
          { unitId: 'defenders', x: 225, y: 275, status: 'engaged' },
          { unitId: 'gandalf', x: 560, y: 45, status: 'hidden' },
          { unitId: 'uruks', x: 355, y: 255, status: 'engaged' },
          { unitId: 'dunlendings', x: 390, y: 175, status: 'engaged' },
        ],
        arrows: [
          { d: 'M340 255 L260 270', side: 'foe' },
          { d: 'M370 185 L260 205', side: 'foe' },
        ],
      },
      {
        positions: [
          { unitId: 'theoden', x: 170, y: 205, status: 'engaged' },
          { unitId: 'defenders', x: 145, y: 285, status: 'engaged' },
          { unitId: 'gandalf', x: 530, y: 65, status: 'hidden' },
          { unitId: 'uruks', x: 265, y: 265, status: 'engaged' },
          { unitId: 'dunlendings', x: 295, y: 185, status: 'engaged' },
        ],
        arrows: [{ d: 'M285 265 L215 280', side: 'foe' }],
      },
      {
        positions: [
          { unitId: 'theoden', x: 345, y: 215, status: 'engaged' },
          { unitId: 'defenders', x: 255, y: 270 },
          { unitId: 'gandalf', x: 525, y: 95 },
          { unitId: 'uruks', x: 430, y: 260, status: 'routed' },
          { unitId: 'dunlendings', x: 455, y: 195, status: 'routed' },
        ],
        arrows: [
          { d: 'M210 205 L335 215', side: 'west' },
          { d: 'M525 105 L475 185', side: 'west' },
        ],
      },
      {
        positions: [
          { unitId: 'theoden', x: 445, y: 230 },
          { unitId: 'defenders', x: 340, y: 265 },
          { unitId: 'gandalf', x: 505, y: 195, status: 'engaged' },
          { unitId: 'uruks', x: 650, y: 255, status: 'routed' },
          { unitId: 'dunlendings', x: 545, y: 335, status: 'routed' },
        ],
        arrows: [
          { d: 'M470 230 L605 250', side: 'west' },
          { d: 'M540 250 L640 255', side: 'foe', dashed: true },
        ],
      },
    ],
  },

  pelennor: {
    map: {
      width: W,
      height: H,
      terrain: [
        {
          id: 'minas-tirith',
          kind: 'wall',
          d: 'M70 140 C150 140 190 190 190 245 C190 300 150 350 70 350 Z',
          label: 'Мінас-Тіріт',
          labelPos: [115, 250],
        },
        {
          id: 'rammas',
          kind: 'wall',
          d: 'M175 40 C400 30 570 95 620 240',
          label: 'Раммас Ехор',
          labelPos: [440, 60],
        },
        {
          id: 'anduin',
          kind: 'river',
          d: 'M680 0 C650 180 620 340 530 480',
          label: 'Андуїн',
          labelPos: [690, 95],
        },
        {
          id: 'harlond',
          kind: 'gate',
          d: 'M520 405 L585 405 L585 445 L520 445 Z',
          label: 'Гарлонд',
          labelPos: [552, 468],
        },
      ],
      units: [
        { id: 'gondor', label: 'Ґондор (Ґандальф)', side: 'west', kind: 'infantry' },
        { id: 'rohan', label: 'Рогірими (Теоден)', side: 'west', kind: 'cavalry' },
        { id: 'eowyn', label: 'Еовін і Мері', side: 'west', kind: 'hero' },
        { id: 'aragorn', label: 'Араґорн (Гарлонд)', side: 'west', kind: 'cavalry' },
        { id: 'witch-king', label: 'Король-чарівник', side: 'foe', kind: 'air' },
        { id: 'mordor', label: 'Мордор і Ґотмоґ', side: 'foe', kind: 'siege' },
      ],
    },
    phases: [
      {
        positions: [
          { unitId: 'gondor', x: 185, y: 245, status: 'engaged' },
          { unitId: 'rohan', x: 375, y: 78 },
          { unitId: 'eowyn', x: 245, y: 120 },
          { unitId: 'aragorn', x: 565, y: 455, status: 'hidden' },
          { unitId: 'witch-king', x: 315, y: 245, status: 'engaged' },
          { unitId: 'mordor', x: 475, y: 265, status: 'engaged' },
        ],
        arrows: [
          { d: 'M375 98 L405 185', side: 'west' },
          { d: 'M445 260 L345 248', side: 'foe' },
        ],
      },
      {
        positions: [
          { unitId: 'gondor', x: 215, y: 295 },
          { unitId: 'rohan', x: 420, y: 150, status: 'engaged' },
          { unitId: 'eowyn', x: 285, y: 210, status: 'engaged' },
          { unitId: 'aragorn', x: 555, y: 435, status: 'hidden' },
          { unitId: 'witch-king', x: 395, y: 245, status: 'routed' },
          { unitId: 'mordor', x: 525, y: 290, status: 'engaged' },
        ],
        arrows: [{ d: 'M385 110 L410 140', side: 'west' }],
      },
      {
        positions: [
          { unitId: 'gondor', x: 295, y: 250, status: 'engaged' },
          { unitId: 'rohan', x: 445, y: 315, status: 'engaged' },
          { unitId: 'eowyn', x: 245, y: 225, status: 'hidden' },
          { unitId: 'aragorn', x: 540, y: 410 },
          { unitId: 'witch-king', x: 355, y: 235, status: 'hidden' },
          { unitId: 'mordor', x: 495, y: 265, status: 'engaged' },
        ],
        arrows: [
          { d: 'M245 250 L365 255', side: 'west' },
          { d: 'M535 265 L470 305', side: 'foe' },
        ],
      },
      {
        positions: [
          { unitId: 'gondor', x: 375, y: 245 },
          { unitId: 'rohan', x: 465, y: 280 },
          { unitId: 'eowyn', x: 245, y: 225, status: 'hidden' },
          { unitId: 'aragorn', x: 495, y: 340, status: 'engaged' },
          { unitId: 'witch-king', x: 355, y: 235, status: 'hidden' },
          { unitId: 'mordor', x: 610, y: 225, status: 'routed' },
        ],
        arrows: [
          { d: 'M540 400 L500 350', side: 'west' },
          { d: 'M430 260 L580 230', side: 'west' },
        ],
      },
    ],
  },

  morannon: {
    map: {
      width: W,
      height: H,
      terrain: [
        {
          id: 'black-gate',
          kind: 'gate',
          d: 'M260 65 L540 65 L540 105 L260 105 Z',
          label: 'Чорна Брама (Мораннон)',
          labelPos: [400, 50],
        },
        {
          id: 'hill-w',
          kind: 'hill',
          d: 'M220 275 C255 235 340 235 365 280 C345 335 245 335 220 275 Z',
          label: 'Західний пагорб',
          labelPos: [292, 348],
        },
        {
          id: 'hill-e',
          kind: 'hill',
          d: 'M435 275 C470 235 555 235 580 280 C560 335 460 335 435 275 Z',
          label: 'Східний пагорб',
          labelPos: [508, 348],
        },
      ],
      units: [
        { id: 'aragorn', label: 'Араґорн і Ґандальф', side: 'west', kind: 'hero' },
        { id: 'eomer', label: 'Еомер і Ґондор', side: 'west', kind: 'infantry' },
        { id: 'eagles', label: 'Орли Півночі', side: 'west', kind: 'air' },
        { id: 'mordor-c', label: 'Тролі й орки', side: 'foe', kind: 'infantry' },
        { id: 'mordor-f', label: 'Східняни й назґули', side: 'foe', kind: 'cavalry' },
      ],
    },
    phases: [
      {
        positions: [
          { unitId: 'aragorn', x: 350, y: 215 },
          { unitId: 'eomer', x: 455, y: 270 },
          { unitId: 'eagles', x: 120, y: 95, status: 'hidden' },
          { unitId: 'mordor-c', x: 400, y: 120 },
          { unitId: 'mordor-f', x: 640, y: 175, status: 'hidden' },
        ],
        arrows: [{ d: 'M360 205 L385 150', side: 'west', dashed: true }],
      },
      {
        positions: [
          { unitId: 'aragorn', x: 292, y: 280, status: 'engaged' },
          { unitId: 'eomer', x: 508, y: 280, status: 'engaged' },
          { unitId: 'eagles', x: 145, y: 115, status: 'hidden' },
          { unitId: 'mordor-c', x: 400, y: 195, status: 'engaged' },
          { unitId: 'mordor-f', x: 575, y: 375, status: 'engaged' },
        ],
        arrows: [
          { d: 'M400 115 L315 245', side: 'foe' },
          { d: 'M400 115 L485 245', side: 'foe' },
          { d: 'M620 200 Q655 320 585 365', side: 'foe' },
        ],
      },
      {
        positions: [
          { unitId: 'aragorn', x: 292, y: 280, status: 'engaged' },
          { unitId: 'eomer', x: 508, y: 280, status: 'engaged' },
          { unitId: 'eagles', x: 345, y: 165, status: 'engaged' },
          { unitId: 'mordor-c', x: 370, y: 245, status: 'engaged' },
          { unitId: 'mordor-f', x: 515, y: 350, status: 'engaged' },
        ],
        arrows: [{ d: 'M155 110 L330 160', side: 'west' }],
      },
      {
        positions: [
          { unitId: 'aragorn', x: 335, y: 255 },
          { unitId: 'eomer', x: 475, y: 255 },
          { unitId: 'eagles', x: 400, y: 135 },
          { unitId: 'mordor-c', x: 225, y: 150, status: 'routed' },
          { unitId: 'mordor-f', x: 645, y: 390, status: 'routed' },
        ],
        arrows: [
          { d: 'M345 225 L245 160', side: 'foe', dashed: true },
          { d: 'M545 340 L635 385', side: 'foe', dashed: true },
        ],
      },
    ],
  },
};
