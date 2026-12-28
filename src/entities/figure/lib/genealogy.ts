import type { SourceRef } from '@shared/model';

/** A selected family relationship, not an exhaustive catalogue of people. */
export interface FamilyPerson {
  readonly name: string;
  readonly original: string;
  readonly slug?: string;
}

export interface FamilyNode extends FamilyPerson {
  readonly partner?: FamilyPerson;
  readonly connection?: 'descendant';
  readonly note?: string;
  readonly children?: readonly FamilyNode[];
}

export interface FamilyTree {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly root: FamilyNode;
  readonly sources: readonly SourceRef[];
}

const quenta = (section: string): SourceRef => ({
  book: 'silmarillion',
  section: 'Квента Сильмариліон, ' + section,
});
const lineOfElros: SourceRef = {
  book: 'unfinished-tales',
  section: 'Част. II, розд. 3 «Рід Елроса»',
};
const annals: SourceRef = {
  book: 'lotr-appendices',
  section: 'Додаток А, I «Королі нуменорців»',
};

export const FAMILY_TREES: readonly FamilyTree[] = [
  {
    id: 'finwe',
    title: 'Дім Фінве',
    summary:
      'Три гілки нащадків першого короля нолдорів. Спорідненість Фінґолфіна й Феанора проходить через батька; їхні матері різні.',
    root: {
      name: 'Фінве',
      original: 'Finwë',
      children: [
        {
          name: 'Феанор',
          original: 'Fëanor',
          slug: 'feanor',
          partner: { name: 'Нерданель', original: 'Nerdanel' },
          note: 'Син Міріель (Míriel).',
          children: [
            { name: 'Маедрос', original: 'Maedhros', slug: 'maedhros' },
            { name: 'Маґлор', original: 'Maglor' },
            { name: 'Келеґорм', original: 'Celegorm' },
            { name: 'Карантір', original: 'Caranthir' },
            {
              name: 'Куруфін',
              original: 'Curufin',
              children: [
                {
                  name: 'Келебрімбор',
                  original: 'Celebrimbor',
                  slug: 'celebrimbor',
                  note: 'За родоводом у «Сильмариліоні». Існують інші авторські версії походження.',
                },
              ],
            },
            { name: 'Амрод', original: 'Amrod' },
            { name: 'Амрас', original: 'Amras' },
          ],
        },
        {
          name: 'Фінґолфін',
          original: 'Fingolfin',
          slug: 'fingolfin',
          note: 'Син Індіс (Indis).',
          children: [
            { name: 'Фінґон', original: 'Fingon' },
            {
              name: 'Турґон',
              original: 'Turgon',
              slug: 'turgon',
              partner: { name: 'Еленве', original: 'Elenwë' },
              children: [
                {
                  name: 'Ідріль',
                  original: 'Idril',
                  partner: { name: 'Туор', original: 'Tuor', slug: 'tuor' },
                  children: [{ name: 'Еаренділ', original: 'Eärendil', slug: 'earendil' }],
                },
              ],
            },
            {
              name: 'Аредел',
              original: 'Aredhel',
              partner: { name: 'Еол', original: 'Eöl' },
              children: [{ name: 'Маеґлін', original: 'Maeglin' }],
            },
          ],
        },
        {
          name: 'Фінарфін',
          original: 'Finarfin',
          partner: { name: 'Еарвен', original: 'Eärwen' },
          note: 'Син Індіс (Indis).',
          children: [
            { name: 'Фінрод', original: 'Finrod', slug: 'finrod' },
            { name: 'Анґрод', original: 'Angrod' },
            { name: 'Аеґнор', original: 'Aegnor' },
            {
              name: 'Ґаладріель',
              original: 'Galadriel',
              slug: 'galadriel',
              partner: { name: 'Келеборн', original: 'Celeborn' },
              children: [
                {
                  name: 'Келебріан',
                  original: 'Celebrían',
                  partner: { name: 'Елронд', original: 'Elrond', slug: 'elrond' },
                },
              ],
            },
          ],
        },
      ],
    },
    sources: [
      quenta('розд. 5 «Про Ельдамар і князів ельдаліє»'),
      quenta('розд. 6 «Про Феанора і звільнення Мелькора»'),
      quenta('розд. 16 «Про Маеґліна»'),
      quenta('розд. 19 «Про Берена і Лутієн»'),
      quenta('розд. 23 «Про Туора і падіння Ґондоліна»'),
      { book: 'lotr-appendices', section: 'Додаток А, I (v) «Повість про Араґорна й Арвен»' },
      {
        book: 'unfinished-tales',
        section: 'Част. II, розд. 4 «Історія Ґаладріель і Келеборна»',
      },
    ],
  },
  {
    id: 'half-elven',
    title: 'Дім Напівельфів',
    summary:
      'Лінія від Тінґола й Меліан до дітей Еаренділа та Ельвінґ; через Елроса вона поєднується з Нуменором.',
    root: {
      name: 'Тінґол',
      original: 'Thingol',
      slug: 'thingol',
      partner: { name: 'Меліан', original: 'Melian', slug: 'melian' },
      children: [
        {
          name: 'Лутієн',
          original: 'Lúthien',
          slug: 'luthien',
          partner: { name: 'Берен', original: 'Beren', slug: 'beren' },
          children: [
            {
              name: 'Діор',
              original: 'Dior',
              partner: { name: 'Німлот', original: 'Nimloth' },
              children: [
                {
                  name: 'Ельвінґ',
                  original: 'Elwing',
                  partner: { name: 'Еаренділ', original: 'Eärendil', slug: 'earendil' },
                  note: 'Еаренділ — син Туора й Ідрілі.',
                  children: [
                    {
                      name: 'Елронд',
                      original: 'Elrond',
                      slug: 'elrond',
                      partner: { name: 'Келебріан', original: 'Celebrían' },
                      children: [
                        { name: 'Елладан', original: 'Elladan' },
                        { name: 'Елрогір', original: 'Elrohir' },
                        {
                          name: 'Арвен',
                          original: 'Arwen',
                          partner: { name: 'Араґорн', original: 'Aragorn', slug: 'aragorn' },
                        },
                      ],
                    },
                    { name: 'Елрос', original: 'Elros', slug: 'elros' },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    sources: [
      quenta('розд. 19 «Про Берена і Лутієн»'),
      quenta('розд. 22 «Про загибель Доріату»'),
      quenta('розд. 24 «Про плавання Еаренділа і Війну Гніву»'),
      { book: 'lotr-appendices', section: 'Додаток А, I (v) «Повість про Араґорна й Арвен»' },
    ],
  },
  {
    id: 'numenor',
    title: 'Нуменор і дім Еленділа',
    summary:
      'Вибрані гілки роду Елроса: королі Нуменору та володарі Андуніє, від яких походять королі держав у вигнанні.',
    root: {
      name: 'Елрос',
      original: 'Elros',
      slug: 'elros',
      children: [
        {
          name: 'Вардамір',
          original: 'Vardamir',
          children: [
            {
              name: 'Тар-Аманділ',
              original: 'Tar-Amandil',
              children: [
                {
                  name: 'Тар-Еленділ',
                  original: 'Tar-Elendil',
                  children: [
                    {
                      name: 'Сільмарієн',
                      original: 'Silmariën',
                      partner: { name: 'Елатан', original: 'Elatan' },
                      children: [
                        {
                          name: 'Валанділ',
                          original: 'Valandil',
                          note: 'Перший володар Андуніє.',
                          children: [
                            {
                              name: 'Аманділ',
                              original: 'Amandil',
                              slug: 'amandil',
                              connection: 'descendant',
                              note: 'Останній володар Андуніє; проміжні покоління не показані.',
                              children: [
                                {
                                  name: 'Еленділ',
                                  original: 'Elendil',
                                  slug: 'elendil',
                                  children: [
                                    {
                                      name: 'Ісілдур',
                                      original: 'Isildur',
                                      slug: 'isildur',
                                      children: [
                                        {
                                          name: 'Араґорн II',
                                          original: 'Aragorn II',
                                          slug: 'aragorn',
                                          connection: 'descendant',
                                          note: 'Нащадок через лінію північних королів і вождів дунедайн.',
                                        },
                                      ],
                                    },
                                    {
                                      name: 'Анаріон',
                                      original: 'Anárion',
                                      slug: 'anarion',
                                      children: [{ name: 'Менелділ', original: 'Meneldil' }],
                                    },
                                  ],
                                },
                              ],
                            },
                          ],
                        },
                      ],
                    },
                    {
                      name: 'Тар-Менельдур',
                      original: 'Tar-Meneldur',
                      children: [
                        {
                          name: 'Тар-Алдаріон',
                          original: 'Tar-Aldarion',
                          slug: 'tar-aldarion',
                          partner: { name: 'Ерендіс', original: 'Erendis' },
                          children: [
                            {
                              name: 'Тар-Анкаліме',
                              original: 'Tar-Ancalimë',
                              note: 'Перша правляча королева Нуменору.',
                              children: [
                                {
                                  name: 'Ар-Ґімілзор',
                                  original: 'Ar-Gimilzôr',
                                  connection: 'descendant',
                                  note: 'Проміжні покоління не показані.',
                                  children: [
                                    {
                                      name: 'Тар-Палантір',
                                      original: 'Tar-Palantir',
                                      children: [
                                        {
                                          name: 'Тар-Міріель',
                                          original: 'Tar-Míriel',
                                          slug: 'tar-miriel',
                                        },
                                      ],
                                    },
                                    {
                                      name: 'Ґімілхад',
                                      original: 'Gimilkhâd',
                                      children: [
                                        {
                                          name: 'Ар-Фаразон',
                                          original: 'Ar-Pharazôn',
                                          slug: 'ar-pharazon',
                                          note: 'Змусив двоюрідну сестру Тар-Міріель вийти за нього й захопив скіпетр.',
                                        },
                                      ],
                                    },
                                  ],
                                },
                              ],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    sources: [lineOfElros, annals, { book: 'silmarillion', section: 'Акаллабет' }],
  },
];

/** Include a spouse with a catalogue page in the index, even if shown as the second name. */
export function familyMembers(node: FamilyNode): readonly string[] {
  return [
    ...(node.slug ? [node.slug] : []),
    ...(node.partner?.slug ? [node.partner.slug] : []),
    ...(node.children?.flatMap(familyMembers) ?? []),
  ];
}

export function familyTreesFor(slug: string): readonly FamilyTree[] {
  return FAMILY_TREES.filter((tree) => familyMembers(tree.root).includes(slug));
}
