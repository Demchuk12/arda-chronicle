import type { ArdaDate } from '@shared/lib';

export type RingilTopology = 'inland' | 'connected';

/** The Ambarkanta describes the before/after topology; the Annals of Aman
 * supply the approximate duration of the War of the Powers. The date of the
 * actual split is not recorded. Use its conventional end, not an exact day. */
export function ringilTopologyAt(date?: ArdaDate): RingilTopology {
  if (!date) return 'connected';
  if (date.era === 'YL') return 'inland';
  return date.era === 'YT' && date.year < 1099 ? 'inland' : 'connected';
}

export function showsOuterWorldSchema(slug: string): boolean {
  return ['dark-land', 'lands-of-sun', 'walls-of-sun', 'sea-of-ringil', 'east-sea'].includes(slug);
}

export function topologyWarning(date?: ArdaDate): string {
  if (!date) return '';
  if (date.era === 'YL')
    return 'Мапа IV описує світ уже після падіння Світильників, а не Роки Світильників.';
  if (date.era === 'YT' && date.year >= 1090 && date.year <= 1099)
    return 'Війна Сил тривала приблизно у 1090–1099 роках Дерев. Коли саме розширилося море, невідомо.';
  if (date.era === 'TA' || date.era === 'FO' || (date.era === 'SA' && date.year >= 3320))
    return 'Після загибелі Нуменору дальша доля цих земель невідома. Нижче — реконструкція давньої космографії, а не карта обраного пізнього року.';
  return '';
}
