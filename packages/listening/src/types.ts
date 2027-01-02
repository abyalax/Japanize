export const SECTIONS = ['vocabulary', 'sentence-pattern', 'example', 'conversation', 'drill', 'exercise'] as const;
export type Section = (typeof SECTIONS)[number];

/** `ja` ditulis dengan kana. */
export type LocalizedTitle = Partial<Record<'id' | 'en' | 'ja', string>>;

/** A true/false statement heard at the end of an exercise dialogue. */
export interface Question {
  text: string;
  answer: boolean;
}

export interface TrackMeta {
  lesson?: number;
  section?: Section;
  title?: LocalizedTitle;
  transcript?: string;
  /** transkrip dalam kana */
  reading?: string;
  questions?: Question[];
}

export interface Track extends TrackMeta {
  /** nama file tanpa ekstensi, mis. `minna_shokyu_1_001` */
  id: string;
  /** path relatif terhadap folder audio, pemisah `/` */
  file: string;
  book: number;
  number: number;
}

export interface Manifest {
  version: 1;
  tracks: Record<string, TrackMeta>;
}

export interface Catalog {
  tracks: Track[];
  warnings: string[];
}

export class ListeningError extends Error {}
