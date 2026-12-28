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
      'Військо [[fingolfin|Фінґолфіна]] перейшло кригу Гелкараксе й ступило в Середзем’я з першим сходом Місяця. Коли зійшло Сонце, нолдори дійшли до брами [[angband|Анґбанда]] і засурмили, але ворог сховався під землею.',
    figures: ['fingolfin'],
    sources: [quenta('розд. 13 «Про повернення нолдорів»')],
  },
  {
    slug: 'event-awakening-of-men',
    name: NAMES['event-awakening-of-men'],
    date: at(1),
    placeSlug: 'hildorien',
    summary:
      'З першим сходом Сонця на далекому сході, у [[hildorien|Гільдоріені]], пробудилися люди. Сонце тоді сходило на заході, і туди ж звернулися їхні очі.',
    figures: [],
    sources: [quenta('розд. 12 «Про людей»')],
  },
  {
    slug: 'event-siege-of-angband',
    name: NAMES['event-siege-of-angband'],
    date: at(60),
    endDate: at(455),
    placeSlug: 'angband',
    summary:
      'Близько 60 року нолдори розбили військо [[morgoth|Морґота]] в Дагор Аґлареб і замкнули [[angband|Анґбанд]] в облозі. Вона тривала майже чотириста років і стала часом розквіту Белеріанду.',
    figures: [],
    sources: [quenta('розд. 13 «Про повернення нолдорів»')],
  },
  {
    slug: 'event-gondolin-hidden',
    name: NAMES['event-gondolin-hidden'],
    date: at(116),
    placeSlug: 'gondolin',
    summary:
      'Близько 116 року, після п’ятдесяти двох років таємного будівництва, [[turgon|Турґон]] покинув [[vinyamar|Віньямар]] і вивів третину народу [[fingolfin|Фінґолфіна]] до [[gondolin|Ґондоліна]].',
    figures: ['turgon'],
    sources: [quenta('розд. 15 «Про нолдорів у Белеріанді»')],
  },
  {
    slug: 'event-coming-of-men',
    name: NAMES['event-coming-of-men'],
    date: at(310),
    placeSlug: 'ossiriand',
    summary:
      'Понад триста років після приходу нолдорів [[finrod|Фінрод]] полював на сході й уночі натрапив на табір людей Беора в [[ossiriand|Оссіріанді]]. Він узяв арфу й заспівав їм. Так почалася дружба ельфів і едайн.',
    figures: ['finrod'],
    sources: [quenta('розд. 17 «Про прихід людей на Захід»')],
  },
  {
    slug: 'event-dagor-bragollach',
    name: NAMES['event-dagor-bragollach'],
    date: at(455),
    placeSlug: 'angband',
    battleSlug: 'dagor-bragollach',
    summary:
      'Узимку з [[angband|Анґбанда]] хлинули ріки вогню, а за ними вийшли Ґлаурунґ, балроги й орки. Зелена рівнина перетворилася на Анфауґліт, і облогу було прорвано. Барагір урятував [[finrod|Фінрода]] серед [[fen-of-serech|боліт Сереху]]. [[fingolfin|Фінґолфін]] сам викликав [[morgoth|Морґота]] на двобій, сім разів поранив його й загинув.',
    figures: ['fingolfin', 'morgoth', 'finrod'],
    artifacts: ['ringil'],
    sources: [quenta('розд. 18 «Про руїну Белеріанду і загибель Фінґолфіна»')],
  },
  {
    slug: 'event-tol-sirion-taken',
    name: NAMES['event-tol-sirion-taken'],
    date: at(457),
    placeSlug: 'tol-sirion',
    summary:
      'Близько 457 року [[sauron|Саурон]] захопив сторожову твердиню Фінрода на [[tol-sirion|Тол-Сіріоні]]. Ородрет відступив до Нарґотронду, а острів отримав назву Тол-ін-Ґаурхот, Острів Перевертнів.',
    figures: ['sauron', 'finrod'],
    sources: [quenta('розд. 18 «Про руїну Белеріанду і загибель Фінґолфіна»')],
  },
  {
    slug: 'event-tol-sirion-freed',
    name: NAMES['event-tol-sirion-freed'],
    date: at(465),
    placeSlug: 'tol-sirion',
    summary:
      'Близько 465 року [[finrod|Фінрод]] загинув у темниці, обороняючи [[beren|Берена]]. [[luthien|Лутієн]] і Гуан примусили Саурона віддати владу над твердинею, звільнили полонених та зруйнували башту. Фінрода поховали на острові.',
    figures: ['finrod', 'beren', 'luthien', 'sauron'],
    sources: [quenta('розд. 19 «Про Берена і Лутієн»')],
  },
  {
    slug: 'event-silmaril-taken',
    name: NAMES['event-silmaril-taken'],
    date: at(466),
    placeSlug: 'angband',
    summary:
      'Близько 466 року [[luthien|Лутієн]] приспала [[morgoth|Морґота]] піснею, а [[beren|Берен]] вирізав із його корони [[silmarils|Сильмарил]]. Перед тим вони здолали [[sauron|Саурона]] на [[tol-sirion|Тол-Сіріоні]]. Камінь дістався [[thingol|Тінґолові]], а разом із ним прийшла й біда для [[doriath|Доріату]].',
    figures: ['beren', 'luthien', 'sauron', 'morgoth', 'thingol'],
    artifacts: ['silmarils', 'angrist'],
    sources: [quenta('розд. 19 «Про Берена і Лутієн»')],
  },
  {
    slug: 'event-nirnaeth',
    name: NAMES['event-nirnaeth'],
    date: at(472),
    placeSlug: 'haudh-en-nirnaeth',
    battleSlug: 'nirnaeth-arnoediad',
    summary:
      'Союз [[maedhros|Маедроса]] вийшов на [[morgoth|Морґота]] з двох боків, але зрада людей зі сходу розколола військо. Король Фінґон загинув. [[hurin|Гурін]] лишився прикривати відступ [[turgon|Турґона]], стояв останнім і потрапив у полон. Північ Белеріанду було втрачено.',
    figures: ['maedhros', 'hurin', 'turgon', 'morgoth'],
    sources: [quenta('розд. 20 «Про п’яту битву: Нірнает Арноедіад»')],
  },
  {
    slug: 'event-fall-of-nargothrond',
    name: NAMES['event-fall-of-nargothrond'],
    date: at(495),
    placeSlug: 'nargothrond',
    summary:
      'Дракон Ґлаурунґ осквернив води [[ivrin|Івріну]], розбив військо Ородрета на полі [[tumhalad|Тумгалад]] і мостом, який порадив збудувати [[turin|Турін]], увійшов до [[nargothrond|Нарґотронда]]. Туріна він зачарував, а сам ліг на скарбах [[finrod|Фінрода]].',
    figures: ['turin'],
    sources: [
      quenta('розд. 21 «Про Туріна Турамбара»'),
      {
        book: 'unfinished-tales',
        section: 'Част. I, розд. 1 «Про Туора і його прихід до Ґондоліна»',
      },
    ],
  },
  {
    slug: 'event-ruin-of-doriath',
    name: NAMES['event-ruin-of-doriath'],
    date: at(506),
    placeSlug: 'menegroth',
    summary:
      'Близько 506 року сини [[feanor|Феанора]] напали на [[menegroth|Менеґрот]], щоб забрати [[silmarils|Сильмарил]]. Діор і троє з братів загинули. Камінь урятувала маленька Ельвінґ, яку вивели до [[havens-of-sirion|гирл Сіріону]].',
    figures: ['maedhros'],
    artifacts: ['silmarils'],
    sources: [quenta('розд. 22 «Про загибель Доріату»')],
  },
  {
    slug: 'event-fall-of-gondolin',
    name: NAMES['event-fall-of-gondolin'],
    date: at(510),
    placeSlug: 'gondolin',
    battleSlug: 'fall-of-gondolin',
    summary:
      'Маеґлін видав місце потаємного міста, і військо [[morgoth|Морґота]] перейшло гори з півночі, коли містяни вітали схід сонця на святі літа. [[turgon|Турґон]] загинув у своїй вежі. [[tuor|Туор]] та Ідріль вивели частину люду підземним ходом.',
    figures: ['turgon', 'tuor', 'earendil'],
    sources: [quenta('розд. 23 «Про Туора і падіння Ґондоліна»')],
  },
  {
    slug: 'event-voyage-of-earendil',
    name: NAMES['event-voyage-of-earendil'],
    date: at(542),
    placeSlug: 'havens-of-sirion',
    summary:
      'Близько 542 року [[earendil|Еаренділ]] із [[silmarils|Сильмарилом]] на чолі доплив до Аману й попросив у валар милосердя для ельфів і людей. Його прохання почули. Відтоді він плаває небом, і його камінь видно із землі як зорю.',
    figures: ['earendil'],
    artifacts: ['silmarils'],
    sources: [quenta('розд. 24 «Про плавання Еаренділа і Війну Гніву»')],
  },
  {
    slug: 'event-war-of-wrath',
    name: NAMES['event-war-of-wrath'],
    date: at(587),
    placeSlug: 'angband',
    battleSlug: 'war-of-wrath',
    summary:
      'Військо валар розбило [[morgoth|Морґота]]. [[earendil|Еаренділ]] на своєму кораблі вразив Анкалаґона Чорного, і дракон, падаючи, розтрощив вежі Танґородріму. [[angband|Анґбанд]] знищено, Морґота викинуто за межі світу, а більша частина Белеріанду пішла під воду. Над морем збереглися [[himling|Гімлінґ]], [[tol-fuin|Тол-Фуїн]] і [[tol-morwen|Тол-Морвен]]. За книжковим відліком війна скінчилася близько 587 року.',
    figures: ['earendil', 'morgoth', 'maedhros'],
    artifacts: ['silmarils'],
    sources: [
      quenta('розд. 24 «Про плавання Еаренділа і Війну Гніву»'),
      quenta('розд. 21 «Про Туріна Турамбара»'),
      {
        book: 'unfinished-tales',
        section: 'Вступ Крістофера Толкіна, примітка до карти Середзем’я',
      },
    ],
  },
];
