export type EraId = 'YL' | 'YT' | 'FA' | 'SA' | 'TA' | 'FO';

export interface ArdaDate {
  era: EraId;
  year: number;
}

export interface Era {
  id: EraId;
  name: string;
  /** Genitive, for "рік 3019 Третьої епохи". */
  nameOf: string;
  short: string;
  /** Label on the time scale. */
  label: string;
  /** Years counted in the era; nominal where the books give no count. */
  length: number;
  /** Share of the time scale, in parts of 100. */
  weight: number;
  /** Year the scale jumps to when the era is picked. */
  defaultYear: number;
  approximate: boolean;
}
