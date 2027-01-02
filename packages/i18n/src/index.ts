/**
 * Katalog pesan antarmuka (interface messages).
 * Key yang hilang akan gagal saat typecheck karena tipe MessageKey adalah keyof typeof id.
 */

export type Locale = 'id' | 'en';

export type Localized = { id: string; en: string; ja: string };

/** Katalog pesan bahasa Indonesia (default) */
export const id = {
  // General
  welcome: 'Selamat datang di Japanize',
  loading: 'Memuat...',
  error: 'Terjadi kesalahan',
  success: 'Berhasil',
  cancel: 'Batal',
  save: 'Simpan',
  delete: 'Hapus',
  edit: 'Edit',
  close: 'Tutup',
  back: 'Kembali',
  next: 'Lanjut',
  previous: 'Sebelumnya',
  search: 'Cari',
  filter: 'Filter',
  clear: 'Hapus',
  confirm: 'Konfirmasi',
  yes: 'Ya',
  no: 'Tidak',

  // Settings
  settings: 'Pengaturan',
  settingsTitle: 'Pengaturan Aplikasi',
  locale: 'Bahasa',
  localeDescription: 'Pilih bahasa antarmuka',
  localeId: 'Indonesia',
  localeEn: 'English',

  // Quiz
  quiz: 'Kuis',
  startQuiz: 'Mulai Kuis',
  endQuiz: 'Selesai',
  correct: 'Benar',
  wrong: 'Salah',
  skipped: 'Dilewati',
  points: 'Poin',
  streak: 'Beruntun',
  accuracy: 'Akurasi',
  time: 'Waktu',
  question: 'Soal',
  answer: 'Jawaban',
  hint: 'Petunjuk',
  showHint: 'Tampilkan Petunjuk',
  submit: 'Kirim',
  skip: 'Lewati',

  // Vocabulary
  vocabulary: 'Kosakata',
  word: 'Kata',
  meaning: 'Arti',
  lesson: 'Pelajaran',
  lessons: 'Pelajaran',
  allLessons: 'Semua Pelajaran',
  addWord: 'Tambah Kata',
  editWord: 'Edit Kata',
  deleteWord: 'Hapus Kata',

  // Grammar
  grammar: 'Tata Bahasa',
  pattern: 'Pola',
  formula: 'Rumus',
  explanation: 'Penjelasan',
  example: 'Contoh',
  examples: 'Contoh',
  practice: 'Latihan',

  // Progress
  progress: 'Kemajuan',
  statistics: 'Statistik',
  history: 'Riwayat',
  overview: 'Ringkasan',
  total: 'Total',
  completed: 'Selesai',
  remaining: 'Sisa',

  // Audio
  audio: 'Audio',
  play: 'Putar',
  pause: 'Jeda',
  pronunciation: 'Pelafalan',

  // Data
  data: 'Data',
  dataDirectory: 'Folder Data',
  import: 'Impor',
  export: 'Ekspor',
  backup: 'Backup',
  restore: 'Pulihkan',

  // Theme
  theme: 'Tema',
  themeDefault: 'Default',
  themeColorize: 'Colorize',
  themeAgentic: 'Agentic',
  darkMode: 'Mode Gelap',
  lightMode: 'Mode Terang',

  // Directions
  direction: 'Arah',
  directionIdJa: 'Indonesia → Jepang',
  directionJaId: 'Jepang → Indonesia',
  directionMixed: 'Campur',

  // Modes
  mode: 'Mode',
  modeType: 'Ketik',
  modeChoice: 'Pilihan Ganda',
  modeFlash: 'Flashcard',

  // Validation
  invalidInput: 'Input tidak valid',
  required: 'Wajib diisi',
  minLength: 'Minimal {n} karakter',
  maxLength: 'Maksimal {n} karakter',
  numeric: 'Harus berupa angka',
  email: 'Format email tidak valid',

  // Common
  of: 'dari',
  and: 'dan',
  or: 'atau',
  with: 'dengan',
  without: 'tanpa',
} as const;

/** Katalog pesan bahasa Inggris (harus punya key yang sama dengan id) */
export const en: Record<keyof typeof id, string> = {
  // General
  welcome: 'Welcome to Japanize',
  loading: 'Loading...',
  error: 'An error occurred',
  success: 'Success',
  cancel: 'Cancel',
  save: 'Save',
  delete: 'Delete',
  edit: 'Edit',
  close: 'Close',
  back: 'Back',
  next: 'Next',
  previous: 'Previous',
  search: 'Search',
  filter: 'Filter',
  clear: 'Clear',
  confirm: 'Confirm',
  yes: 'Yes',
  no: 'No',

  // Settings
  settings: 'Settings',
  settingsTitle: 'Application Settings',
  locale: 'Language',
  localeDescription: 'Select interface language',
  localeId: 'Indonesia',
  localeEn: 'English',

  // Quiz
  quiz: 'Quiz',
  startQuiz: 'Start Quiz',
  endQuiz: 'Finish',
  correct: 'Correct',
  wrong: 'Wrong',
  skipped: 'Skipped',
  points: 'Points',
  streak: 'Streak',
  accuracy: 'Accuracy',
  time: 'Time',
  question: 'Question',
  answer: 'Answer',
  hint: 'Hint',
  showHint: 'Show Hint',
  submit: 'Submit',
  skip: 'Skip',

  // Vocabulary
  vocabulary: 'Vocabulary',
  word: 'Word',
  meaning: 'Meaning',
  lesson: 'Lesson',
  lessons: 'Lessons',
  allLessons: 'All Lessons',
  addWord: 'Add Word',
  editWord: 'Edit Word',
  deleteWord: 'Delete Word',

  // Grammar
  grammar: 'Grammar',
  pattern: 'Pattern',
  formula: 'Formula',
  explanation: 'Explanation',
  example: 'Example',
  examples: 'Examples',
  practice: 'Practice',

  // Progress
  progress: 'Progress',
  statistics: 'Statistics',
  history: 'History',
  overview: 'Overview',
  total: 'Total',
  completed: 'Completed',
  remaining: 'Remaining',

  // Audio
  audio: 'Audio',
  play: 'Play',
  pause: 'Pause',
  pronunciation: 'Pronunciation',

  // Data
  data: 'Data',
  dataDirectory: 'Data Directory',
  import: 'Import',
  export: 'Export',
  backup: 'Backup',
  restore: 'Restore',

  // Theme
  theme: 'Theme',
  themeDefault: 'Default',
  themeColorize: 'Colorize',
  themeAgentic: 'Agentic',
  darkMode: 'Dark Mode',
  lightMode: 'Light Mode',

  // Directions
  direction: 'Direction',
  directionIdJa: 'Indonesian → Japanese',
  directionJaId: 'Japanese → Indonesian',
  directionMixed: 'Mixed',

  // Modes
  mode: 'Mode',
  modeType: 'Type',
  modeChoice: 'Multiple Choice',
  modeFlash: 'Flashcard',

  // Validation
  invalidInput: 'Invalid input',
  required: 'Required',
  minLength: 'Minimum {n} characters',
  maxLength: 'Maximum {n} characters',
  numeric: 'Must be a number',
  email: 'Invalid email format',

  // Common
  of: 'of',
  and: 'and',
  or: 'or',
  with: 'with',
  without: 'without',
};

export type MessageKey = keyof typeof id;

/**
 * Buat fungsi terjemahan untuk locale tertentu.
 * Mendukung parameter dengan sintaks {n}, misalnya: t('minLength', { n: 5 })
 */
export function createT(locale: Locale): (key: MessageKey, params?: Record<string, string | number>) => string {
  const catalog = locale === 'id' ? id : en;
  return (key: MessageKey, params?: Record<string, string | number>): string => {
    let text = catalog[key];
    if (params) {
      for (const [param, value] of Object.entries(params)) {
        text = text.replace(`{${param}}`, String(value));
      }
    }
    return text;
  };
}

/**
 * Pilih teks dari objek Localized berdasarkan locale.
 * Locale 'ja' tidak dikerjakan sekarang, tetapi tipe tidak menghalanginya.
 */
export function pick(text: Localized, locale: Locale | 'ja'): string {
  return text[locale];
}

export { CLI_TEXT, type CliText } from './cli.js';
export * from './locale.js';
export { QUIZ_TEXT, type QuizText } from './quiz.js';
export { SCREEN_TEXT } from './screens.js';
export { SETTINGS_TEXT, type SettingsText } from './settings.js';
export { ROUTE_TITLES_EN, SHELL } from './shell.js';
export { LISTENING_TEXT, WEB_TEXT, type WebText } from './web.js';
export { WEB_STRINGS, type WebStringKey, type WebStrings } from './webStrings.js';
export { WEB_UI, type WebUi } from './webUi.js';
/** Ganti {key} dengan nilai parameter. */
export function fill(text: string, params: Record<string, string | number>): string {
  return Object.entries(params).reduce((out, [key, value]) => out.replace(`{${key}}`, String(value)), text);
}
