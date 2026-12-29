import { NAMES } from '@shared/config';
import type { ArdaDate, EraId, Interval } from '@shared/lib';
import type { SourceRef } from '@shared/model';
import type { PlaceEntry } from '../model/place.types';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });
const span = (from: ArdaDate, to: ArdaDate): readonly Interval[] => [{ from, to }];
const old = at('YT', 1);
const drowned = at('FA', 587);
const witnessed = at('FA', 495);
const tales: SourceRef = {
  book: 'unfinished-tales',
  section: 'Част. I, розд. 1 «Про Туора і його прихід до Ґондоліна»',
};
const quenta = (chapter: number): SourceRef => ({
  book: 'silmarillion',
  section: 'Квента Сильмариліон, розд. ' + chapter,
});

export const TUOR_JOURNEY_PLACES: readonly PlaceEntry[] = [
  {
    slug: 'androth',
    name: NAMES.androth,
    kind: 'region',
    coords: [-190, 303],
    labelSide: 'start',
    showOnMap: 'local',
    exists: span(at('FA', 472), drowned),
    summary: 'Печери в горах Мітріму, притулок сіндарів після Битви Незліченних Сліз.',
    retelling:
      'Аннаель і його народ знайшли тут притулок від загарбників Гітлуму та виховали [[tuor|Туора]], сина Гуора. Після спроби втечі з краю Туор потрапив у неволю, згодом вирвався та повернувся до печер, де кілька років жив як вигнанець.',
    note: 'Гірський район засвідчений, але точне місце печер невідоме. Рік 472 позначає описаний притулок, а не утворення печер.',
    sources: [tales, quenta(23)],
  },
  {
    slug: 'annon-in-gelydh',
    name: NAMES['annon-in-gelydh'],
    kind: 'region',
    coords: [-225, 298],
    labelSide: 'end',
    showOnMap: 'local',
    exists: span(witnessed, witnessed),
    summary: 'Забутий прохід нолдорів крізь Еред-Ломін до ущелини Кіріт-Нінніах.',
    retelling:
      'Аннаель знав про прихований шлях із Дор-Ломіну на захід. Біля кам’яного входу [[tuor|Туор]] зустрів Ґельміра й Армінаса, які показали йому дорогу крізь гори. Через підземний прохід та водоспади він вийшов у Кіріт-Нінніах, ущелину, що вела до [[drengist|Дренґісту]] й Великого моря.',
    note: 'Позначка умовно показує сухий підхід зі сходу, а не невідомі точні координати брами й ущелини. Рік 495 є описаним відвіданням, не датою будівництва чи руйнування.',
    sources: [tales, quenta(23)],
  },
  {
    slug: 'woods-of-nuath',
    name: NAMES['woods-of-nuath'],
    kind: 'forest',
    coords: [-219, 451],
    labelSide: 'end',
    showOnMap: false,
    exists: span(old, drowned),
    summary: 'Ліси поблизу південно-західних відрогів Еред-Ветрін.',
    retelling:
      'Покинувши [[vinyamar|Віньямар]], Воронве повів [[tuor|Туора]] на схід уздовж Тіньових гір. Через ліси Нуату вони йшли до [[ivrin|Івріну]], уникаючи відкритих шляхів, якими могли рухатися слуги Морґота.',
    note: 'Позначка узгоджена з наявним лісовим районом атласу; точні межі й стежки невідомі.',
    sources: [tales],
  },
  {
    slug: 'ivrin-north-bank',
    name: NAMES['ivrin-north-bank'],
    kind: 'region',
    coords: [-149, 402],
    labelSide: 'end',
    showOnMap: false,
    exists: span(old, drowned),
    summary: 'Умовна суходільна позначка біля джерел і озер Івріну.',
    retelling:
      'Туор і Воронве знайшли поблизу [[ivrin|вод Івріну]] сліди проходу Ґлаурунґа. Тут вони побачили скорботного [[turin|Туріна]], який мандрував на північ. Вони не впізнали один одного, хоча були двоюрідними братами.',
    note: 'Берег є сухою опорною точкою для маршруту навколо озер, а не окремою названою Толкіном місцевістю. Точний берег зустрічі невідомий.',
    sources: [tales, quenta(23)],
  },
  {
    slug: 'old-south-road',
    name: NAMES['old-south-road'],
    kind: 'region',
    coords: [-10, 343],
    labelSide: 'start',
    showOnMap: false,
    exists: span(witnessed, witnessed),
    summary: 'Давня дорога долиною Сіріону біля колишньої твердині Мінас-Тіріт.',
    retelling:
      'Дорога вела долиною Сіріону на південь від [[tol-sirion|Тол-Сіріону]]. Під час подорожі [[tuor|Туор]] і Воронве зустріли поблизу дороги загін орків та мусили переховуватися. Зрештою вони дісталися броду [[brithiach|Брітіах]].',
    note: 'Суха умовна позначка західніше річки, не точне місце засідки або відвідання зруйнованої вежі. Рік позначає описаний прохід.',
    sources: [tales],
  },
  {
    slug: 'brithiach',
    name: NAMES.brithiach,
    kind: 'river-crossing',
    coords: [27.64, 407.96],
    labelSide: 'end',
    showOnMap: 'local',
    exists: span(old, drowned),
    summary: 'Кам’янистий брід через Сіріон північніше Бретілю, біля гирла Сухої річки.',
    retelling:
      'За часів [[hurin|Гуріна]] й Гуора Улмо огорнув брід імлою, приховавши їх від переслідувачів. Пізніше [[tuor|Туор]] і Воронве перейшли тут холодний Сіріон та увійшли в сухе кам’янисте русло, яке вело крізь Оточні гори до потаємного [[gondolin|Ґондоліна]].',
    note: 'Позначка на наявному руслі Сіріону; положення броду реконструйовано відносно Бретілю й Оточних гір. Суха річка на той час не була водним рукавом Сіріону.',
    sources: [tales, quenta(18), quenta(23)],
  },
];
