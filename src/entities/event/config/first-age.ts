import { NAMES } from '@shared/config';
import type { ArdaDate } from '@shared/lib';
import type { SourceRef } from '@shared/model';
import type { ChronicleEvent } from '../model/event.types';

const at = (year: number): ArdaDate => ({ era: 'FA', year });
const quenta = (section: string): SourceRef => ({
  book: 'silmarillion',
  section: `Квента Сильмариліон, ${section}`,
});

/** "Близько" in a summary marks a year that the books do not state. */
export const FIRST_AGE_EVENTS: readonly ChronicleEvent[] = [
  {
    slug: 'event-first-sunrise',
    name: NAMES['event-first-sunrise'],
    date: at(1),
    placeSlug: 'angband',
    summary:
      'Військо Фінґолфіна перейшло кригу Гелкараксе й ступило в Середзем’я з першим сходом Місяця. Коли зійшло Сонце, нолдори дійшли до брами [[angband|Анґбанда]] і засурмили, але ворог сховався під землею.',
    figures: [],
    sources: [quenta('розд. 13 «Про повернення нолдорів»')],
  },
  {
    slug: 'event-siege-of-angband',
    name: NAMES['event-siege-of-angband'],
    date: at(60),
    endDate: at(455),
    placeSlug: 'angband',
    summary:
      'Близько 60 року нолдори розбили військо Морґота в Дагор Аґлареб і замкнули [[angband|Анґбанд]] в облозі. Вона тривала майже чотириста років і стала часом розквіту Белеріанду.',
    figures: [],
    sources: [quenta('розд. 13 «Про повернення нолдорів»')],
  },
  {
    slug: 'event-gondolin-hidden',
    name: NAMES['event-gondolin-hidden'],
    date: at(116),
    placeSlug: 'gondolin',
    summary:
      'Близько 116 року, після п’ятдесяти двох років таємного будівництва, Турґон покинув [[vinyamar|Віньямар]] і вивів третину народу Фінґолфіна до [[gondolin|Ґондоліна]].',
    figures: [],
    sources: [quenta('розд. 15 «Про нолдорів у Белеріанді»')],
  },
  {
    slug: 'event-coming-of-men',
    name: NAMES['event-coming-of-men'],
    date: at(310),
    placeSlug: 'ossiriand',
    summary:
      'Понад триста років після приходу нолдорів Фінрод полював на сході й уночі натрапив на табір людей Беора в [[ossiriand|Оссіріанді]]. Він узяв арфу й заспівав їм. Так почалася дружба ельфів і едайн.',
    figures: [],
    sources: [quenta('розд. 17 «Про прихід людей на Захід»')],
  },
  {
    slug: 'event-dagor-bragollach',
    name: NAMES['event-dagor-bragollach'],
    date: at(455),
    placeSlug: 'angband',
    summary:
      'Узимку з [[angband|Анґбанда]] хлинули ріки вогню, а за ними вийшли Ґлаурунґ, балроги й орки. Зелена рівнина перетворилася на Анфауґліт, і облогу було прорвано. Фінґолфін сам викликав Морґота на двобій, сім разів поранив його й загинув.',
    figures: [],
    sources: [quenta('розд. 18 «Про руїну Белеріанду і загибель Фінґолфіна»')],
  },
  {
    slug: 'event-silmaril-taken',
    name: NAMES['event-silmaril-taken'],
    date: at(466),
    placeSlug: 'angband',
    summary:
      'Близько 466 року Лутієн приспала Морґота піснею, а Берен вирізав із його корони Сильмарил. Перед тим вони здолали [[sauron|Саурона]] на [[tol-sirion|Тол-Сіріоні]]. Камінь дістався Тінґолові, а разом із ним прийшла й біда для [[doriath|Доріату]].',
    figures: ['sauron'],
    sources: [quenta('розд. 19 «Про Берена і Лутієн»')],
  },
  {
    slug: 'event-nirnaeth',
    name: NAMES['event-nirnaeth'],
    date: at(472),
    placeSlug: 'haudh-en-nirnaeth',
    summary:
      'Союз Маедроса вийшов на Морґота з двох боків, але зрада людей зі сходу розколола військо. Король Фінґон загинув. Гурін лишився прикривати відступ Турґона, стояв останнім і потрапив у полон. Північ Белеріанду було втрачено.',
    figures: [],
    sources: [quenta('розд. 20 «Про п’яту битву: Нірнает Арноедіад»')],
  },
  {
    slug: 'event-fall-of-nargothrond',
    name: NAMES['event-fall-of-nargothrond'],
    date: at(495),
    placeSlug: 'nargothrond',
    summary:
      'Дракон Ґлаурунґ розбив військо Ородрета на полі Тумгалад і мостом, який порадив збудувати Турін, увійшов до [[nargothrond|Нарґотронда]]. Туріна він зачарував, а сам ліг на скарбах Фінрода.',
    figures: [],
    sources: [quenta('розд. 21 «Про Туріна Турамбара»')],
  },
  {
    slug: 'event-ruin-of-doriath',
    name: NAMES['event-ruin-of-doriath'],
    date: at(506),
    placeSlug: 'menegroth',
    summary:
      'Близько 506 року сини Феанора напали на [[menegroth|Менеґрот]], щоб забрати Сильмарил. Діор і троє з братів загинули. Камінь урятувала маленька Ельвінґ, яку вивели до [[havens-of-sirion|гирл Сіріону]].',
    figures: [],
    sources: [quenta('розд. 22 «Про загибель Доріату»')],
  },
  {
    slug: 'event-fall-of-gondolin',
    name: NAMES['event-fall-of-gondolin'],
    date: at(510),
    placeSlug: 'gondolin',
    summary:
      'Маеґлін видав місце потаємного міста, і військо Морґота перейшло гори з півночі, коли містяни вітали схід сонця на святі літа. Турґон загинув у своїй вежі. Туор та Ідріль вивели частину люду підземним ходом.',
    figures: [],
    sources: [quenta('розд. 23 «Про Туора і падіння Ґондоліна»')],
  },
  {
    slug: 'event-voyage-of-earendil',
    name: NAMES['event-voyage-of-earendil'],
    date: at(542),
    placeSlug: 'havens-of-sirion',
    summary:
      'Близько 542 року Еаренділ із Сильмарилом на чолі доплив до Аману й попросив у валар милосердя для ельфів і людей. Його прохання почули. Відтоді він плаває небом, і його камінь видно із землі як зорю.',
    figures: [],
    sources: [quenta('розд. 24 «Про плавання Еаренділа і Війну Гніву»')],
  },
  {
    slug: 'event-war-of-wrath',
    name: NAMES['event-war-of-wrath'],
    date: at(587),
    placeSlug: 'angband',
    summary:
      'Військо валар розбило Морґота. Еаренділ на своєму кораблі вразив Анкалаґона Чорного, і дракон, падаючи, розтрощив вежі Танґородріму. [[angband|Анґбанд]] знищено, Морґота викинуто за межі світу, а Белеріанд пішов під воду. За книжковим відліком війна скінчилася близько 587 року.',
    figures: [],
    sources: [quenta('розд. 24 «Про плавання Еаренділа і Війну Гніву»')],
  },
];
