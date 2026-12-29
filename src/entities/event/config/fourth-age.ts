import { NAMES } from '@shared/config';
import type { ArdaDate } from '@shared/lib';
import type { SourceRef } from '@shared/model';
import type { ChronicleEvent } from '../model/event.types';

const at = (year: number): ArdaDate => ({ era: 'FO', year });
const later = (years: string): SourceRef => ({
  book: 'lotr-appendices',
  section: `Додаток Б (${years})`,
});
const DURIN: SourceRef = {
  book: 'lotr-appendices',
  section: 'Додаток А, част. III «Народ Дюріна»',
};

/** The first year of the Fourth Age is 1422 of the Shire reckoning. */
export const FOURTH_AGE_EVENTS: readonly ChronicleEvent[] = [
  {
    slug: 'event-aglarond-settled',
    name: NAMES['event-aglarond-settled'],
    date: at(1),
    placeSlug: 'aglarond',
    summary:
      '[[gimli|Ґімлі]] привів частину ґномів [[erebor|Еребору]] до [[aglarond|Сяючих печер]], а [[legolas|Леґолас]] поселив лісових ельфів в Ітілієні. Рік наближений: книга каже лише, що це сталося після падіння [[sauron|Саурона]].',
    figures: ['gimli', 'legolas'],
    sources: [DURIN],
  },
  {
    slug: 'event-shire-free-land',
    name: NAMES['event-shire-free-land'],
    date: at(6),
    placeSlug: 'shire',
    summary:
      '[[sam|Сема]] вперше обрали мером. Того ж року король [[aragorn|Елессар]] оголосив [[shire|Гобітанію]] Вільною землею під захистом Північного скіпетра й заборонив великим людям входити до неї.',
    figures: ['sam', 'aragorn'],
    sources: [later('ЧЕ 6')],
  },
  {
    slug: 'event-north-counsellors',
    name: NAMES['event-north-counsellors'],
    date: at(13),
    placeSlug: 'shire',
    summary:
      '[[pippin|Піпін]] став Таном. Король призначив Тана, Володаря Забоччя [[merry|Мері]] та мера [[sam|Сема]] радниками Північного королівства.',
    figures: ['pippin', 'merry', 'sam', 'aragorn'],
    sources: [later('ЧЕ 13')],
  },
  {
    slug: 'event-king-in-the-north',
    name: NAMES['event-king-in-the-north'],
    date: at(15),
    placeSlug: 'annuminas',
    summary:
      'Король [[aragorn|Елессар]] приїхав на північ і оселився на якийсь час біля озера Евендім, де відбудували [[annuminas|Аннумінас]]. На Брендівинському мості він зустрівся з друзями й подарував [[sam|Семові]] Зірку дунедайнів.',
    figures: ['aragorn', 'sam', 'merry', 'pippin'],
    sources: [
      later('ЧЕ 15'),
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (iii) «Еріадор, Арнор і спадкоємці Ісілдура»',
      },
    ],
  },
  {
    slug: 'event-westmarch',
    name: NAMES['event-westmarch'],
    date: at(31),
    placeSlug: 'tower-hills',
    summary:
      'Король додав до [[shire|Гобітанії]] Західну Марку, землі від Далеких пагорбів до [[tower-hills|Вежових пагорбів]]. Невдовзі там оселилася Еланор, донька [[sam|Сема]].',
    figures: ['aragorn', 'sam'],
    sources: [later('ЧЕ 31, 34')],
  },
  {
    slug: 'event-sam-departs',
    name: NAMES['event-sam-departs'],
    date: at(61),
    placeSlug: 'grey-havens',
    summary:
      'Після смерті Розі [[sam|Сем]] віддав Червону книгу Еланор, поїхав до [[grey-havens|Сірих Гаваней]] і відплив за Море, останній із тих, хто ніс [[one-ring|Перстень]].',
    figures: ['sam'],
    sources: [later('ЧЕ 61')],
  },
  {
    slug: 'event-last-ride',
    name: NAMES['event-last-ride'],
    date: at(63),
    placeSlug: 'edoras',
    summary:
      '[[merry|Мері]] й [[pippin|Піпін]] передали дітям свої посади й поїхали до [[edoras|Едораса]], щоб іще раз побачити [[eomer|Еомера]]. Король помер тієї ж осені, а вони дожили віку в Ґондорі.',
    figures: ['merry', 'pippin', 'eomer'],
    sources: [later('ЧЕ 63')],
  },
  {
    slug: 'event-passing-of-elessar',
    name: NAMES['event-passing-of-elessar'],
    date: at(120),
    placeSlug: 'minas-tirith',
    summary:
      '1 березня король [[aragorn|Елессар]] добровільно пішов із життя, і трон перейшов до його сина Елдаріона. Арвен поїхала до спорожнілого [[lorien|Лотлорієну]].',
    figures: ['aragorn'],
    sources: [
      later('ЧЕ 120'),
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (v) «Уривок з оповіді про Араґорна й Арвен»',
      },
    ],
  },
  {
    slug: 'event-last-ship',
    name: NAMES['event-last-ship'],
    date: at(120),
    placeSlug: 'emyn-arnen',
    summary:
      'Після смерті короля [[legolas|Леґолас]] збудував в Ітілієні сірий корабель, спустився Андуїном і відплив за Море. За переказом, із ним був [[gimli|Ґімлі]]. Так у Середзем’ї не лишилося нікого з Братства Персня.',
    figures: ['legolas', 'gimli'],
    sources: [later('ЧЕ 120'), DURIN],
  },
  {
    slug: 'event-arwen-cerin-amroth',
    name: NAMES['event-arwen-cerin-amroth'],
    date: at(121),
    placeSlug: 'cerin-amroth',
    summary:
      'Після смерті Араґорна Арвен провела останні місяці у спорожнілому Лотлорієні. Перед весною вона пішла з життя на Керін-Амроті; точний день невідомий.',
    figures: [],
    sources: [
      {
        book: 'lotr-appendices',
        section: 'Додаток А, част. I (v) «Уривок з оповіді про Араґорна й Арвен»',
      },
    ],
  },
  {
    slug: 'event-red-book-copied',
    name: NAMES['event-red-book-copied'],
    date: at(172),
    placeSlug: 'minas-tirith',
    summary:
      'Королівський писар Фіндеґіл закінчив у Ґондорі точну копію Книги Тана, списаної з Червоної книги. Вона єдина зберегла Більбові переклади з ельфійської повністю.',
    figures: ['bilbo'],
    sources: [{ book: 'lotr-fotr', section: 'Пролог' }],
  },
];
