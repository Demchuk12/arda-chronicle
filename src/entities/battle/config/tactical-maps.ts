import type { TacticalArrow, TacticalMap, UnitPosition } from '../model/battle.types';
import { FIRST_AGE_SPECS } from './first-age-maps';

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
  ...FIRST_AGE_SPECS,
  'sack-of-eregion': {
    map: {
      width: W,
      height: H,
      terrain: [
        {
          id: 'glanduin',
          kind: 'river',
          d: 'M800 379 C690 340 597 435 451 400 S214 359 0 449',
          label: 'Ґландуїн',
          labelPos: [130, 395],
        },
        {
          id: 'city',
          kind: 'wall',
          d: 'M180 304 L154 230 224 159 314 176 345 231 M350 270 L304 331 180 304',
          label: 'Ост-ін-Еділ',
          labelPos: [242, 142],
        },
        {
          id: 'hall',
          kind: 'gate',
          d: 'M196 213 H273 V267 H196 Z',
          label: 'Дім ковалів',
          labelPos: [237, 297],
        },
        {
          id: 'mountains',
          kind: 'hill',
          d: 'M624 0 L671 67 638 126 715 174 672 233 711 333 800 350 V0 Z',
          label: 'Мглисті гори',
          labelPos: [716, 50],
        },
        {
          id: 'doors',
          kind: 'gate',
          d: 'M664 247 L701 235 718 278 680 292 Z',
          label: 'Кгазад-дум',
          labelPos: [720, 317],
        },
        {
          id: 'valley',
          kind: 'hill',
          d: 'M223 0 Q285 94 402 48 L486 0 Z',
          label: 'До Рівендела',
          labelPos: [352, 30],
        },
      ],
      units: [
        { id: 'smith', label: 'Келебрімбор', side: 'west', kind: 'hero' },
        { id: 'elves', label: 'Елронд', side: 'west', kind: 'infantry' },
        { id: 'celeborn', label: 'Келеборн', side: 'west', kind: 'hero' },
        { id: 'allies', label: 'Союзники', side: 'west', kind: 'infantry' },
        { id: 'host', label: 'Мордор', side: 'foe', kind: 'infantry' },
        { id: 'sauron', label: 'Саурон', side: 'foe', kind: 'hero' },
      ],
    },
    phases: [
      {
        positions: [
          { unitId: 'smith', x: 232, y: 237 },
          { unitId: 'elves', x: 380, y: 64 },
          { unitId: 'celeborn', x: 382, y: 153, status: 'engaged' },
          { unitId: 'allies', x: 690, y: 264, status: 'hidden' },
          { unitId: 'host', x: 484, y: 159, status: 'routed' },
          { unitId: 'sauron', x: 467, y: 303 },
        ],
        arrows: [
          { d: 'M412 148 L453 156', side: 'west' },
          { d: 'M354 142 Q330 100 354 76', side: 'west' },
          { d: 'M440 296 L350 253', side: 'foe' },
        ],
      },
      {
        positions: [
          { unitId: 'smith', x: 232, y: 237, status: 'engaged' },
          { unitId: 'elves', x: 383, y: 62 },
          { unitId: 'celeborn', x: 490, y: 80 },
          { unitId: 'allies', x: 690, y: 264, status: 'hidden' },
          { unitId: 'host', x: 393, y: 169 },
          { unitId: 'sauron', x: 319, y: 237, status: 'engaged' },
        ],
        arrows: [
          { d: 'M372 186 L340 218', side: 'foe' },
          { d: 'M295 237 H259', side: 'foe' },
        ],
      },
      {
        positions: [
          { unitId: 'smith', x: 232, y: 237, status: 'hidden' },
          { unitId: 'elves', x: 385, y: 64, status: 'engaged' },
          { unitId: 'celeborn', x: 488, y: 82 },
          { unitId: 'allies', x: 559, y: 264, status: 'engaged' },
          { unitId: 'host', x: 402, y: 148, status: 'engaged' },
          { unitId: 'sauron', x: 421, y: 236 },
        ],
        arrows: [
          { d: 'M402 120 L396 101', side: 'foe' },
          { d: 'M660 263 H585', side: 'west' },
          { d: 'M535 257 L450 238', side: 'west' },
        ],
      },
      {
        positions: [
          { unitId: 'smith', x: 232, y: 237, status: 'hidden' },
          { unitId: 'elves', x: 422, y: 35 },
          { unitId: 'celeborn', x: 525, y: 38 },
          { unitId: 'allies', x: 648, y: 260 },
          { unitId: 'host', x: 512, y: 201 },
          { unitId: 'sauron', x: 451, y: 278 },
        ],
        arrows: [
          { d: 'M370 112 L407 54', side: 'west', dashed: true },
          { d: 'M553 251 L620 260', side: 'west', dashed: true },
          { d: 'M537 208 L618 247', side: 'foe' },
        ],
      },
    ],
  },

  'battle-of-the-gwathlo': {
    map: {
      width: W,
      height: H,
      terrain: [
        {
          id: 'lhun',
          kind: 'river',
          d: 'M196 0 Q151 66 182 106 T0 174',
          label: 'Лун',
          labelPos: [142, 36],
        },
        {
          id: 'baranduin',
          kind: 'river',
          d: 'M402 0 C489 86 323 121 363 195 S285 278 232 313',
          label: 'Барандуїн',
          labelPos: [317, 91],
        },
        {
          id: 'ford',
          kind: 'gate',
          d: 'M340 185 L351 174 380 202 369 213 Z',
          label: 'Сарнський брід',
          labelPos: [267, 245],
        },
        {
          id: 'gwathlo',
          kind: 'river',
          d: 'M800 187 C699 196 671 273 589 294 S414 376 273 480',
          label: 'Ґватло',
          labelPos: [449, 414],
        },
        {
          id: 'haven',
          kind: 'gate',
          d: 'M279 429 L311 414 330 443 300 461 Z',
          label: 'Лонд Даер',
          labelPos: [233, 447],
        },
        {
          id: 'tharbad',
          kind: 'wall',
          d: 'M555 305 L583 266 633 273 646 312 606 330 Z',
          label: 'Тарбад',
          labelPos: [659, 323],
        },
      ],
      units: [
        { id: 'lindon', label: 'Ельфи Ліндону', side: 'west', kind: 'infantry' },
        { id: 'fleet', label: 'Нуменорці', side: 'west', kind: 'infantry' },
        { id: 'rear', label: 'Кіріатур', side: 'west', kind: 'infantry' },
        { id: 'sauron', label: 'Саурон', side: 'foe', kind: 'hero' },
        { id: 'army', label: 'Мордор', side: 'foe', kind: 'infantry' },
      ],
    },
    phases: [
      {
        positions: [
          { unitId: 'lindon', x: 202, y: 86, status: 'engaged' },
          { unitId: 'fleet', x: 65, y: 149 },
          { unitId: 'rear', x: 305, y: 438, status: 'hidden' },
          { unitId: 'sauron', x: 369, y: 115 },
          { unitId: 'army', x: 286, y: 86, status: 'engaged' },
        ],
        arrows: [
          { d: 'M91 143 Q146 136 173 108', side: 'west' },
          { d: 'M231 85 H258', side: 'west' },
        ],
      },
      {
        positions: [
          { unitId: 'lindon', x: 272, y: 142, status: 'engaged' },
          { unitId: 'fleet', x: 192, y: 200 },
          { unitId: 'rear', x: 305, y: 438, status: 'hidden' },
          { unitId: 'sauron', x: 465, y: 211 },
          { unitId: 'army', x: 367, y: 190, status: 'engaged' },
        ],
        arrows: [
          { d: 'M298 148 L340 178', side: 'west' },
          { d: 'M219 198 L335 192', side: 'west' },
          { d: 'M491 220 L564 268', side: 'foe', dashed: true },
        ],
      },
      {
        positions: [
          { unitId: 'lindon', x: 392, y: 176 },
          { unitId: 'fleet', x: 340, y: 270 },
          { unitId: 'rear', x: 350, y: 413 },
          { unitId: 'sauron', x: 599, y: 241 },
          { unitId: 'army', x: 531, y: 295 },
        ],
        arrows: [
          { d: 'M367 395 Q400 358 487 337', side: 'west' },
          { d: 'M417 182 L508 244', side: 'west' },
          { d: 'M730 399 Q737 311 619 267', side: 'foe' },
        ],
      },
      {
        positions: [
          { unitId: 'lindon', x: 452, y: 195, status: 'engaged' },
          { unitId: 'fleet', x: 382, y: 281, status: 'engaged' },
          { unitId: 'rear', x: 589, y: 355, status: 'engaged' },
          { unitId: 'sauron', x: 564, y: 242, status: 'engaged' },
          { unitId: 'army', x: 482, y: 282, status: 'engaged' },
        ],
        arrows: [
          { d: 'M481 206 L536 232', side: 'west' },
          { d: 'M409 280 H453', side: 'west' },
          { d: 'M583 332 L565 281', side: 'west' },
        ],
      },
      {
        positions: [
          { unitId: 'lindon', x: 537, y: 223 },
          { unitId: 'fleet', x: 462, y: 290 },
          { unitId: 'rear', x: 573, y: 305 },
          { unitId: 'sauron', x: 726, y: 405, status: 'routed' },
          { unitId: 'army', x: 661, y: 237, status: 'routed' },
        ],
        arrows: [
          { d: 'M622 281 Q742 274 725 377', side: 'foe', dashed: true },
          { d: 'M562 226 L632 234', side: 'west' },
        ],
      },
    ],
  },

  'battle-of-dagorlad': {
    map: {
      width: W,
      height: H,
      terrain: [
        {
          id: 'marshes',
          kind: 'marsh',
          d: 'M0 0 H190 Q159 60 221 85 T193 184 Q117 151 106 214 L0 247 Z',
          label: 'Болота',
          labelPos: [85, 45],
        },
        {
          id: 'plain',
          kind: 'hill',
          d: 'M495 26 Q627 78 758 28 L800 109 Q669 156 495 26 Z',
          label: 'Даґорлад',
          labelPos: [651, 84],
        },
        {
          id: 'mountains',
          kind: 'hill',
          d: 'M151 480 L280 402 339 425 438 361 493 401 551 373 579 480 Z M627 480 L626 351 685 299 723 310 800 230 V480 Z',
          label: 'Гори Тіні',
          labelPos: [384, 455],
        },
        {
          id: 'gate',
          kind: 'gate',
          d: 'M537 370 H645 V394 H537 Z',
          label: 'Чорна Брама',
          labelPos: [591, 431],
        },
      ],
      units: [
        { id: 'gil', label: 'Ґіл-ґалад', side: 'west', kind: 'hero' },
        { id: 'king', label: 'Еленділ', side: 'west', kind: 'hero' },
        { id: 'lorien', label: 'Лорієн', side: 'west', kind: 'infantry' },
        { id: 'army', label: 'Мордор', side: 'foe', kind: 'infantry' },
        { id: 'orcs', label: 'Орки', side: 'foe', kind: 'infantry' },
      ],
    },
    phases: [
      {
        positions: [
          { unitId: 'gil', x: 317, y: 99 },
          { unitId: 'king', x: 189, y: 243 },
          { unitId: 'lorien', x: 256, y: 158 },
          { unitId: 'army', x: 561, y: 268 },
          { unitId: 'orcs', x: 393, y: 264 },
        ],
        arrows: [
          { d: 'M342 113 L461 196', side: 'west' },
          { d: 'M217 245 L340 261', side: 'west' },
          { d: 'M535 256 L483 223', side: 'foe' },
        ],
      },
      {
        positions: [
          { unitId: 'gil', x: 373, y: 125 },
          { unitId: 'king', x: 253, y: 273 },
          { unitId: 'lorien', x: 144, y: 118, status: 'routed' },
          { unitId: 'army', x: 538, y: 264 },
          { unitId: 'orcs', x: 244, y: 163, status: 'engaged' },
        ],
        arrows: [
          { d: 'M219 157 L170 126', side: 'foe', dashed: true },
          { d: 'M512 246 L422 168', side: 'foe' },
        ],
      },
      {
        positions: [
          { unitId: 'gil', x: 450, y: 194, status: 'engaged' },
          { unitId: 'king', x: 354, y: 293, status: 'engaged' },
          { unitId: 'lorien', x: 144, y: 118, status: 'hidden' },
          { unitId: 'army', x: 533, y: 245, status: 'engaged' },
          { unitId: 'orcs', x: 444, y: 302, status: 'engaged' },
        ],
        arrows: [
          { d: 'M476 205 L508 231', side: 'west' },
          { d: 'M382 294 L416 301', side: 'west' },
        ],
      },
      {
        positions: [
          { unitId: 'gil', x: 552, y: 288 },
          { unitId: 'king', x: 446, y: 339 },
          { unitId: 'lorien', x: 144, y: 118, status: 'hidden' },
          { unitId: 'army', x: 713, y: 391, status: 'routed' },
          { unitId: 'orcs', x: 599, y: 442, status: 'hidden' },
        ],
        arrows: [
          { d: 'M567 322 L588 374', side: 'west' },
          { d: 'M470 347 L549 379', side: 'west' },
          { d: 'M616 317 L690 377', side: 'foe', dashed: true },
        ],
      },
    ],
  },

  'siege-of-barad-dur': {
    map: {
      width: W,
      height: H,
      terrain: [
        {
          id: 'spur',
          kind: 'hill',
          d: 'M800 0 H521 L537 69 614 121 678 126 746 223 800 204 Z',
          label: 'Попелясті гори',
          labelPos: [675, 46],
        },
        {
          id: 'tower',
          kind: 'wall',
          d: 'M531 207 V143 L570 109 672 123 709 182 688 254 597 279 535 247 M567 191 L606 148 654 168 656 219 596 240 Z',
          label: 'Барад-дур',
          labelPos: [615, 92],
        },
        {
          id: 'gate',
          kind: 'gate',
          d: 'M519 207 H549 V245 H519 Z',
          label: 'Брама',
          labelPos: [547, 282],
        },
        {
          id: 'volcano',
          kind: 'hill',
          d: 'M0 480 V242 L69 196 119 226 180 188 282 250 340 366 272 445 242 480 Z M57 358 Q114 283 172 349 Q121 425 57 358 Z',
          label: 'Ородруїн',
          labelPos: [124, 431],
        },
      ],
      units: [
        { id: 'gil', label: 'Ґіл-ґалад', side: 'west', kind: 'hero' },
        { id: 'king', label: 'Еленділ', side: 'west', kind: 'hero' },
        { id: 'anarion', label: 'Анаріон', side: 'west', kind: 'hero' },
        { id: 'heir', label: 'Ісілдур', side: 'west', kind: 'hero' },
        { id: 'tower', label: 'Залога', side: 'foe', kind: 'infantry' },
        { id: 'sauron', label: 'Саурон', side: 'foe', kind: 'hero' },
      ],
    },
    phases: [
      {
        positions: [
          { unitId: 'gil', x: 440, y: 99 },
          { unitId: 'king', x: 382, y: 245, status: 'engaged' },
          { unitId: 'anarion', x: 613, y: 360 },
          { unitId: 'heir', x: 457, y: 378 },
          { unitId: 'tower', x: 493, y: 220, status: 'engaged' },
          { unitId: 'sauron', x: 615, y: 188 },
        ],
        arrows: [
          { d: 'M466 224 L410 239', side: 'foe' },
          { d: 'M464 109 L513 145', side: 'west' },
          { d: 'M612 338 L610 292', side: 'west' },
        ],
      },
      {
        positions: [
          { unitId: 'gil', x: 437, y: 104 },
          { unitId: 'king', x: 376, y: 241 },
          { unitId: 'anarion', x: 608, y: 317, status: 'routed' },
          { unitId: 'heir', x: 471, y: 395 },
          { unitId: 'tower', x: 663, y: 235 },
          { unitId: 'sauron', x: 615, y: 166 },
        ],
        arrows: [{ d: 'M648 254 L620 294', side: 'foe' }],
      },
      {
        positions: [
          { unitId: 'gil', x: 348, y: 143 },
          { unitId: 'king', x: 288, y: 309 },
          { unitId: 'anarion', x: 608, y: 317, status: 'hidden' },
          { unitId: 'heir', x: 460, y: 389 },
          { unitId: 'tower', x: 632, y: 184 },
          { unitId: 'sauron', x: 446, y: 225 },
        ],
        arrows: [
          { d: 'M535 223 H475', side: 'foe' },
          { d: 'M418 226 Q363 219 299 255', side: 'foe' },
          { d: 'M337 176 L302 225', side: 'west' },
        ],
      },
      {
        positions: [
          { unitId: 'gil', x: 199, y: 210, status: 'engaged' },
          { unitId: 'king', x: 208, y: 329, status: 'engaged' },
          { unitId: 'anarion', x: 608, y: 317, status: 'hidden' },
          { unitId: 'heir', x: 395, y: 352 },
          { unitId: 'tower', x: 632, y: 184 },
          { unitId: 'sauron', x: 280, y: 268, status: 'engaged' },
        ],
        arrows: [
          { d: 'M225 224 L254 249', side: 'west' },
          { d: 'M234 315 L257 286', side: 'west' },
        ],
      },
      {
        positions: [
          { unitId: 'gil', x: 199, y: 210, status: 'routed' },
          { unitId: 'king', x: 208, y: 329, status: 'routed' },
          { unitId: 'anarion', x: 608, y: 317, status: 'hidden' },
          { unitId: 'heir', x: 355, y: 268 },
          { unitId: 'tower', x: 632, y: 184, status: 'hidden' },
          { unitId: 'sauron', x: 280, y: 268, status: 'routed' },
        ],
        arrows: [{ d: 'M330 268 H307', side: 'west' }],
      },
    ],
  },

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
