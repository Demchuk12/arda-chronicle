export type ChronicleSegment =
  | { readonly kind: 'text'; readonly value: string }
  | { readonly kind: 'link'; readonly slug: string; readonly label?: string };

const LINK_PATTERN = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g;

/** Extracts entity slugs from `[[slug]]` and `[[slug|label]]` links in chronicle prose. */
export function extractSlugLinks(text: string): string[] {
  const slugs: string[] = [];
  for (const match of text.matchAll(LINK_PATTERN)) {
    slugs.push(match[1]);
  }
  return slugs;
}

/** Splits chronicle prose into plain text and typed slug link segments without HTML parsing. */
export function parseChronicleText(text: string): readonly ChronicleSegment[] {
  const segments: ChronicleSegment[] = [];
  let cursor = 0;
  for (const match of text.matchAll(LINK_PATTERN)) {
    const start = match.index ?? 0;
    if (start > cursor) {
      segments.push({ kind: 'text', value: text.slice(cursor, start) });
    }
    segments.push({ kind: 'link', slug: match[1], label: match[2] });
    cursor = start + match[0].length;
  }
  if (cursor < text.length) {
    segments.push({ kind: 'text', value: text.slice(cursor) });
  }
  return segments;
}
