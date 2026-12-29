import { NAMES } from '@shared/config';
import type { PlaceEntry } from '../model/place.types';

const kingdom = [{ from: { era: 'TA' as const, year: 1999 } }];
const doorstep = { book: 'hobbit', section: 'Розд. 11 «On the Doorstep»' } as const;
const inside = { book: 'hobbit', section: 'Розд. 12 «Inside Information»' } as const;
const thror = { book: 'hobbit', section: 'Мапа Трора' } as const;
const note =
  'Взаємне положення відповідає опису й мапі Трора; точні координати, відстані та розміри на атласі реконструйовано.';

export const EREBOR_HIGHLAND_PLACES: readonly PlaceEntry[] = [
  {
    slug: 'erebor-front-gate',
    name: NAMES['erebor-front-gate'],
    kind: 'fortress',
    coords: [1544.1, 145.6],
    labelSide: 'start',
    showOnMap: 'local',
    exists: kingdom,
    summary: 'Головний південний вхід до Підгірного королівства, звідки витікає Бистра річка.',
    retelling:
      'Між двома південними відрогами [[erebor|Самотньої гори]] розташовано велику браму ґномів. З-під гори через неї виходить потік, що утворює водоспад, прямує до [[dale|Долу]] й стає Бистрою річкою. Під час пошуків 2941 року частина загону оглянула браму, перш ніж шукати [[erebor-secret-door|потаємний вхід]].',
    note,
    sources: [doorstep, inside, thror],
  },
  {
    slug: 'ravenhill',
    name: NAMES.ravenhill,
    kind: 'mountain',
    coords: [1532, 169],
    labelSide: 'end',
    showOnMap: 'local',
    exists: kingdom,
    summary: 'Південно-західний відріг Самотньої гори з ґномською сторожівнею.',
    retelling:
      'Воронячий пагорб височить над долиною [[dale|Долу]] та Бистрою річкою. Ґноми мали тут дозорний пост, а поряд жили ворони. У 2941 році загін Торіна використовував околиці пагорба як табір, а пізніше сюди звернувся по звістки від воронів.',
    note:
      'Рік створення сторожівні невідомий; позначено від заснування Підгірного королівства як умовну історичну межу. ' +
      note,
    sources: [
      doorstep,
      {
        book: 'hobbit',
        section: 'Розд. 15 «The Gathering of the Clouds», розд. 17 «The Clouds Burst»',
      },
      thror,
    ],
  },
  {
    slug: 'erebor-secret-door',
    name: NAMES['erebor-secret-door'],
    kind: 'region',
    coords: [1533, 139],
    labelSide: 'end',
    showOnMap: false,
    exists: kingdom,
    summary: 'Прихована брама на західному схилі Еребору, до якої веде гірська стежка.',
    retelling:
      'Між західними відрогами [[erebor|Самотньої гори]] під скельним навісом містився потаємний вхід. Мапа Трора допомогла [[bilbo|Більбо]] й загону Торіна знайти стежку; світло показало замкову шпарину в належний день. За дверима йшов хід у глибину гори, а не відкритий шлях на поверхні.',
    note:
      'Точний рік створення дверей невідомий. Маркер приблизний, підземний прохід не намальовано як дорогу. ' +
      note,
    sources: [doorstep, inside, thror],
  },
  {
    slug: 'long-lake',
    name: NAMES['long-lake'],
    kind: 'region',
    coords: [1548, 239],
    labelSide: 'end',
    showOnMap: 'local',
    summary: 'Довге озеро на Бистрій річці, біля якого лежить Озерне місто.',
    retelling:
      'Бистра річка з [[erebor|Еребору]] впадає у Довге озеро, куди з іншого боку приходить Лісова річка. На озері стоїть [[esgaroth|Есґарот]], торговий зв’язок між людьми, ельфами й ґномами. Після 2941 року нове поселення збудували на озері в іншому місці.',
    note,
    sources: [
      { book: 'hobbit', section: 'Розд. 10 «A Warm Welcome», розд. 14 «Fire and Water»' },
      thror,
    ],
  },
  {
    slug: 'desolation-of-smaug',
    name: NAMES['desolation-of-smaug'],
    kind: 'region',
    coords: [1564, 168],
    labelSide: 'start',
    showOnMap: false,
    exists: [{ from: { era: 'TA', year: 2770 }, to: { era: 'TA', year: 2941 } }],
    summary: 'Розорені драконом околиці Еребору й Долу під час влади Смоґа.',
    retelling:
      'Захоплення [[erebor|Еребору]] й руйнація [[dale|Долу]] перетворили колись населену місцевість на спустошений край. У 2941 році загін Торіна перетнув цю землю, шукаючи шлях до гори. Після загибелі Смоґа й відбудови Долу її історичний стан змінився.',
    note: 'Маркер позначає умовну історичну область, а не точний контур масштабів розорення.',
    sources: [
      doorstep,
      { book: 'hobbit', section: 'Розд. 19 «The Last Stage»' },
      { book: 'lotr-appendices', section: 'Додаток Б (ТЕ 2770, 2941)' },
    ],
  },
];
