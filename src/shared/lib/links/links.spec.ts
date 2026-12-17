import { extractSlugLinks, parseChronicleText } from './links';

describe('extractSlugLinks', () => {
  it('extracts bare and aliased slug links in order', () => {
    const text = '[[aragorn]] вирушив із [[rivendell|Рівендела]] до [[minas-tirith|Мінас-Тіріта]].';
    expect(extractSlugLinks(text)).toEqual(['aragorn', 'rivendell', 'minas-tirith']);
  });

  it('returns an empty list when no links are present', () => {
    expect(extractSlugLinks('Звичайний текст без посилань.')).toEqual([]);
  });
});

describe('parseChronicleText', () => {
  it('splits prose into alternating text and link segments', () => {
    expect(parseChronicleText('До [[minas-tirith|Мінас-Тіріта]] прибув [[aragorn]].')).toEqual([
      { kind: 'text', value: 'До ' },
      { kind: 'link', slug: 'minas-tirith', label: 'Мінас-Тіріта' },
      { kind: 'text', value: ' прибув ' },
      { kind: 'link', slug: 'aragorn', label: undefined },
      { kind: 'text', value: '.' },
    ]);
  });
});
