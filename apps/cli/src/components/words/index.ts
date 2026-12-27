import type { CardRecord, DB } from '@japanize/database';
import type Fuse from 'fuse.js';

export type { CardRecord };

export interface WordsProps {
  db: DB;
  /** null = ringkasan semua pelajaran */
  lesson: number | null;
  /** naik tiap isi tabel cards berubah, supaya daftar dimuat ulang */
  version: number;
  /** false saat command palette terbuka */
  active: boolean;
  contentWidth: number;
  setInputFocused: (focused: boolean) => void;
}

export interface WordsData {
  summaries: ReturnType<typeof import('@japanize/database').getLessonSummaries>;
  records: CardRecord[];
  fuse: Fuse<CardRecord>;
  filteredRecords: CardRecord[];
}

export interface WordsSearchState {
  query: string;
  searchOpen: boolean;
}

export interface WordsNavigationState {
  page: number;
  scrollOffset: number;
  showAll: boolean | null;
}

export interface WordsNavigationCalculated {
  fullList: boolean;
  pages: number;
  current: number;
  fullListRows: number;
  maxScrollOffset: number;
}

export const WORDS_PAGE_SIZE = 15;
export const WORDS_CHROME_ROWS = 11;
