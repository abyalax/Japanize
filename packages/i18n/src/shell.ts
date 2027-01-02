import type { Locale } from './index.js';

const en = {
  titles: {
    dashboard: 'Japanize',
    words: 'Words',
    sentences: 'Sentences',
    kana: 'Kana chart',
    kanaquiz: 'Kana quiz',
    kanji: 'Kanji',
    grammar: 'Grammar',
    review: 'Review',
    stats: 'Stats',
    settings: 'Settings',
    help: 'Help',
    quiz: 'Quiz',
    weak: 'Weak words',
    history: 'History',
    patterns: 'Patterns',
    build: 'Build a sentence',
    translate: 'Translate',
    gstats: 'Grammar stats',
    pola: 'Pattern drill',
    learn: 'Guided learning',
    search: 'Search',
    listening: 'Listening',
  },
  short: { dashboard: 'Home', learn: 'Learn', build: 'Build', kana: 'Kana' },
  groups: { Study: 'Study', Characters: 'Characters', Progress: 'Progress', More: 'More' },
  header: {
    mode: 'Mode',
    dataset: 'Dataset',
    level: 'Difficulty',
    input: 'Input Type',
    all: 'All',
    lessons: 'lessons',
    words: 'words',
  },
};

const id: typeof en = {
  titles: {
    dashboard: 'Japanize',
    words: 'Kosakata',
    sentences: 'Kalimat',
    kana: 'Tabel kana',
    kanaquiz: 'Kuis kana',
    kanji: 'Kanji',
    grammar: 'Tata bahasa',
    review: 'Ulasan',
    stats: 'Statistik',
    settings: 'Pengaturan',
    help: 'Bantuan',
    quiz: 'Kuis',
    weak: 'Kata lemah',
    history: 'Riwayat',
    patterns: 'Pola kalimat',
    build: 'Susun kalimat',
    translate: 'Terjemahan',
    gstats: 'Statistik grammar',
    pola: 'Latihan pola',
    learn: 'Belajar terpandu',
    search: 'Cari',
    listening: 'Menyimak',
  },
  short: { dashboard: 'Beranda', learn: 'Belajar', build: 'Susun', kana: 'Kana' },
  groups: { Study: 'Belajar', Characters: 'Huruf', Progress: 'Kemajuan', More: 'Lainnya' },
  header: {
    mode: 'Mode',
    dataset: 'Dataset',
    level: 'Difficulty',
    input: 'Input Type',
    all: 'Semua',
    lessons: 'pelajaran',
    words: 'kata',
  },
};

export const SHELL: Record<Locale, typeof en> = { id, en };

/** Judul halaman dalam bahasa Inggris (default). */
export const ROUTE_TITLES_EN = en.titles;
