import { NAMES } from '@shared/config';
import type { Existence, Forest, MapLabel, MountainRange, River } from '../model/atlas.types';

export const BELERIAND: Existence = [
  { from: { era: 'YT', year: 1 }, to: { era: 'FA', year: 587 } },
];

export const BELERIAND_SHORE =
  ' Q463 1197 437 1200 L421 1212 401 1204 379 1182 355 1178 337 1162 323 1154 310 1129 287 1127 271 1117 251 1091 244 1082 ' +
  'L221 1087 215 1068 Q170 1049 160 1009 L138 995 126 967 143 973 153 952 141 931 145 915 126 894 139 886 147 880 ' +
  'Q121 838 91 845 L85 836 80 840 72 827 64 842 58 840 47 850 35 835 24 853 3 861 -14 886 ' +
  'L-32 892 -49 912 -71 919 -54 895 -39 877 Q-59 883 -53 855 L-71 851 -63 841 Q-91 839 -91 816 L-113 804 -108 795 -128 773 ' +
  'L-150 765 -138 747 -154 730 -169 734 -179 709 -177 691 -172 679 -191 670 -202 661 -199 648 -206 640 -238 625 ' +
  'L-230 613 -224 592 -243 590 -259 572 -253 552 -282 534 -307 546 -320 540 -347 538 -325 524 -310 515 ' +
  'Q-290 493 -301 470 L-342 448 -352 418 -386 404 -389 359 -423 339 ' +
  'Q-405 325 -377 330 L-349 315 -323 321 -306 311 -283 316 -272 304 -250 301 -236 291 ' +
  'L-259 293 -275 296 -295 289 -316 300 -342 293 -367 307 -387 301 ' +
  'L-419 296 -443 272 -422 253 -416 212 -377 205 -373 178 -344 173 ' +
  'L-318 147 -330 123 -296 103 -307 84 -284 68 -264 19 -279 -58 Z ' +
  'M32 628 Q40 621 46 626 L52 621 58 629 Q63 628 72 622 L68 636 Q76 643 65 646 L56 643 53 636 47 641 41 637 38 642Z ' +
  'M23 642 Q27 639 32 645 T38 649 Q33 656 30 651 T23 642Z M69 611 Q76 612 80 605 Q86 616 74 618Z ' +
  // Balar and Ened belong only to the pre-inundation coast.
  'M-28 953 L-17 934 -4 930 1 920 19 920 31 907 41 913 55 912 65 928 60 940 ' +
  'L45 946 32 943 21 951 10 948 -2 961 -17 956 Z ' +
  'M-465 319 L-454 308 -439 312 -445 323 -458 327 Z';

export const BELERIAND_RIVERS: River[] = [
  {
    id: 'sirion',
    width: 4.2,
    exists: BELERIAND,
    d: 'M-37 287 Q-12 294 -4 329 T22 377 Q18 404 43 427 T52 491 Q28 519 49 552 T54 604 Q73 636 62 661 M64 689 Q85 719 67 747 T72 793 L72 827 M72 793 Q62 815 58 840 M72 807 L91 845',
  },
  {
    id: 'meres',
    exists: BELERIAND,
    width: 1.6,
    d: 'M54 604 Q55 615 42 616 T32 628 M40 642 Q49 656 62 661 M69 628 Q74 623 77 614 M68 637 Q77 654 62 661 M24 641 Q35 625 54 622',
  },
  {
    id: 'sirion-delta',
    exists: BELERIAND,
    width: 1.5,
    d: 'M70 775 Q59 784 54 798 T35 835 M54 798 Q48 810 58 840 M79 816 Q94 818 91 845 M64 810 Q60 823 47 850',
  },
  {
    id: 'ginglith',
    exists: BELERIAND,
    width: 1.8,
    d: 'M-91 427 Q-93 457 -77 478 T-90 539 M-139 565 Q-123 578 -94 571',
  },
  {
    id: 'mindeb',
    exists: BELERIAND,
    width: 1.8,
    d: 'M119 361 Q92 383 89 416 T49 483',
  },
  {
    id: 'celon',
    exists: BELERIAND,
    width: 1.8,
    d: 'M246 350 Q219 384 230 423 T209 463',
  },
  {
    id: 'narog',
    width: 3,
    exists: BELERIAND,
    d: 'M-149 418 Q-117 442 -121 478 T-90 539 Q-107 577 -78 598 T-59 649 Q-76 691 -31 705 T67 747',
  },
  {
    id: 'taeglin',
    width: 2.4,
    exists: BELERIAND,
    d: 'M-101 375 Q-67 395 -61 437 T-13 510 Q-5 537 49 552',
  },
  {
    id: 'esgalduin',
    width: 2.3,
    exists: BELERIAND,
    d: 'M159 358 Q124 385 151 432 T128 491 Q87 485 41 521',
  },
  {
    id: 'aros',
    width: 2.5,
    exists: BELERIAND,
    d: 'M192 374 Q224 404 209 463 T180 545 Q166 584 129 578 T54 604',
  },
  {
    id: 'gelion',
    width: 3.8,
    exists: BELERIAND,
    d: 'M267 313 Q293 334 277 375 T274 439 Q244 476 264 510 T253 569 Q270 599 243 638 T237 707 Q210 743 231 787 T220 870 Q249 912 240 966 T244 1082 M389 298 Q319 310 309 348 T277 375',
  },
  {
    id: 'ossiriand',
    width: 2.2,
    exists: BELERIAND,
    d: 'M388 357 Q350 399 328 396 T274 439 M397 420 Q360 440 334 438 T264 510 M388 469 Q350 487 343 521 T253 569 M383 527 Q367 561 323 569 T243 638 M401 581 Q341 590 324 632 T237 707 M415 666 Q385 699 350 691 T231 787',
  },
  {
    id: 'falas',
    width: 2.1,
    exists: BELERIAND,
    d: 'M-157 504 Q-180 535 -174 565 T-206 640 M-119 566 Q-144 588 -125 627 T-172 679',
  },
];

export const BELERIAND_RANGES: MountainRange[] = [
  {
    id: 'andram',
    exists: BELERIAND,
    size: 7,
    points: [
      [-124, 635],
      [-101, 641],
      [-81, 636],
      [-64, 661],
      [-36, 667],
      [-10, 660],
      [22, 672],
      [48, 670],
      [65, 674],
      [101, 676],
      [123, 666],
      [162, 675],
      [197, 680],
    ],
  },
  { id: 'himring', exists: BELERIAND, size: 12, points: [[251, 336]] },
  { id: 'amon-rudh', exists: BELERIAND, size: 8, points: [[-24, 588]] },
  {
    id: 'thangorodrim',
    exists: BELERIAND,
    size: 26,
    points: [
      [50, 126],
      [64, 122],
      [78, 128],
    ],
  },
  {
    id: 'dorthonion',
    exists: BELERIAND,
    size: 11,
    points: [
      [103, 269],
      [123, 263],
      [143, 280],
      [173, 265],
      [191, 271],
      [203, 291],
    ],
  },
  {
    id: 'falas-hills',
    exists: BELERIAND,
    size: 6,
    points: [
      [-267, 479],
      [-241, 482],
      [-215, 504],
      [-202, 524],
    ],
  },
  {
    id: 'west-hithlum',
    exists: BELERIAND,
    size: 14,
    points: [
      [-323, 183],
      [-311, 216],
      [-326, 237],
      [-319, 264],
      [-293, 283],
    ],
  },
  {
    id: 'nevrast',
    exists: BELERIAND,
    size: 12,
    points: [
      [-313, 341],
      [-286, 362],
      [-284, 404],
      [-243, 436],
    ],
  },
  {
    id: 'ered-wethrin',
    exists: BELERIAND,
    size: 18,
    points: [
      [-285, 190],
      [-215, 181],
      [-144, 218],
      [-74, 224],
      [-40, 274],
      [-62, 309],
      [-96, 364],
      [-155, 393],
      [-176, 438],
    ],
  },
  {
    id: 'echoriath',
    exists: BELERIAND,
    size: 12,
    points: [
      [50, 315],
      [77, 300],
      [109, 310],
      [120, 341],
      [91, 365],
      [61, 353],
      [50, 315],
    ],
  },
  {
    id: 'ered-gorgoroth',
    exists: BELERIAND,
    size: 13,
    points: [
      [121, 338],
      [165, 346],
      [192, 331],
      [229, 345],
    ],
  },
  {
    id: 'ered-luin-pass',
    exists: BELERIAND,
    size: 15,
    points: [
      [395, 500],
      [387, 528],
    ],
  },
  {
    id: 'ered-engrin',
    exists: BELERIAND,
    size: 19,
    points: [
      [-96, 105],
      [-41, 86],
      [14, 105],
      [73, 83],
      [156, 100],
      [228, 76],
      [307, 92],
    ],
  },
];

export const BELERIAND_FORESTS: Forest[] = [
  {
    id: 'nimbrethil',
    exists: BELERIAND,
    points: [
      [-85, 783],
      [-67, 800],
      [-48, 787],
      [-29, 807],
      [-9, 796],
      [11, 811],
      [-46, 826],
      [-16, 840],
    ],
  },
  {
    id: 'region',
    exists: BELERIAND,
    points: [
      [82, 558],
      [105, 562],
      [140, 539],
      [167, 517],
      [125, 495],
      [180, 476],
      [144, 449],
      [150, 409],
      [170, 399],
      [106, 380],
    ],
  },
  {
    id: 'nan-elmoth',
    exists: BELERIAND,
    points: [
      [223, 482],
      [241, 475],
      [237, 496],
      [219, 506],
    ],
  },
  {
    id: 'ossiriand-woods',
    exists: BELERIAND,
    points: [
      [316, 446],
      [345, 463],
      [362, 446],
      [308, 470],
      [327, 482],
      [288, 492],
      [291, 526],
      [313, 515],
      [334, 545],
      [305, 556],
      [295, 577],
      [352, 621],
      [367, 601],
      [389, 618],
      [326, 655],
      [302, 680],
      [317, 703],
      [278, 696],
      [357, 659],
      [333, 675],
      [282, 731],
      [249, 759],
      [291, 761],
      [316, 739],
    ],
  },
  {
    id: 'doriath-north',
    exists: BELERIAND,
    points: [
      [61, 410],
      [76, 390],
      [102, 367],
      [124, 386],
      [68, 427],
      [104, 445],
      [140, 433],
      [158, 453],
      [94, 480],
      [111, 499],
      [62, 521],
      [92, 523],
    ],
  },
  {
    id: 'doriath',
    exists: BELERIAND,
    points: [
      [82, 416],
      [102, 403],
      [127, 414],
      [171, 434],
      [188, 458],
      [80, 441],
      [103, 431],
      [126, 455],
      [160, 469],
      [72, 468],
      [93, 462],
      [113, 474],
      [75, 495],
      [158, 503],
      [181, 490],
      [105, 518],
      [131, 515],
      [165, 530],
      [84, 534],
      [124, 547],
      [149, 557],
    ],
  },
  {
    id: 'brethil',
    exists: BELERIAND,
    points: [
      [-22, 441],
      [1, 435],
      [22, 454],
      [-14, 469],
      [4, 482],
      [22, 501],
    ],
  },
  {
    id: 'taur-im-duinath',
    exists: BELERIAND,
    points: [
      [127, 686],
      [150, 701],
      [184, 693],
      [204, 720],
      [111, 718],
      [137, 742],
      [172, 732],
      [194, 755],
      [105, 759],
      [156, 772],
      [183, 778],
      [199, 806],
      [155, 809],
      [130, 787],
      [164, 843],
      [191, 835],
      [179, 879],
      [206, 891],
    ],
  },
];

export const BELERIAND_LABELS: MapLabel[] = [
  {
    id: 'beleriand',
    text: NAMES.beleriand.uk.toUpperCase(),
    x: 120,
    y: 600,
    kind: 'region',
    exists: BELERIAND,
  },
  { id: 'doriath', text: NAMES.doriath.uk, x: 134, y: 474, kind: 'detail', exists: BELERIAND },
  { id: 'hithlum', text: 'Гітлум', x: -195, y: 280, kind: 'detail', exists: BELERIAND },
  // The green plain burnt in the Dagor Bragollach and took a new name.
  {
    id: 'ard-galen',
    text: 'Ард-ґален',
    x: 82,
    y: 205,
    kind: 'detail',
    exists: [{ from: { era: 'FA', year: 1 }, to: { era: 'FA', year: 454 } }],
  },
  {
    id: 'anfauglith',
    text: 'Анфауґліт',
    x: 82,
    y: 205,
    kind: 'detail',
    exists: [{ from: { era: 'FA', year: 455 }, to: { era: 'FA', year: 587 } }],
  },
  { id: 'thangorodrim', text: 'Танґородрім', x: 64, y: 112, kind: 'local', exists: BELERIAND },
  { id: 'tumladen', text: 'Тумладен', x: 84, y: 326, kind: 'local', exists: BELERIAND },
  { id: 'ossiriand', text: NAMES.ossiriand.uk, x: 330, y: 601, kind: 'detail', exists: BELERIAND },
  { id: 'drengist', text: NAMES.drengist.uk, x: -343, y: 347, kind: 'detail', exists: BELERIAND },
  { id: 'falas', text: NAMES.falas.uk, x: -158, y: 592, kind: 'detail', exists: BELERIAND },
  {
    id: 'dorthonion',
    text: NAMES.dorthonion.uk,
    x: 175,
    y: 283,
    kind: 'detail',
    exists: BELERIAND,
  },
  { id: 'andram', text: NAMES.andram.uk, x: 155, y: 676, kind: 'local', exists: BELERIAND },
  {
    id: 'aelin-uial',
    text: NAMES['aelin-uial'].uk,
    x: 32,
    y: 611,
    kind: 'local',
    exists: BELERIAND,
  },
  {
    id: 'sirion-falls',
    text: NAMES['sirion-falls'].uk,
    x: 48,
    y: 659,
    kind: 'local',
    exists: BELERIAND,
  },
  {
    id: 'sirion-gates',
    text: NAMES['sirion-gates'].uk,
    x: 80,
    y: 708,
    kind: 'local',
    exists: BELERIAND,
  },
  { id: 'sirion', text: NAMES.sirion.uk, x: 44, y: 763, kind: 'detail', exists: BELERIAND },
  { id: 'narog', text: NAMES.narog.uk, x: -105, y: 548, kind: 'detail', exists: BELERIAND },
  { id: 'gelion', text: NAMES.gelion.uk, x: 254, y: 743, kind: 'detail', exists: BELERIAND },
];
