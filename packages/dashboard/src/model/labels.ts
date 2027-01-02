/**
 * Teks UI adalah data, bukan hard-coded (lihat keputusan §10.2 di dashboard-plan.md): host boleh menimpa
 * sebagian lewat `createDashboard({ labels })`. Rancangan awal berbahasa Inggris; itu yang dipakai di sini
 * sebagai default, dan tetap bisa diganti seluruhnya.
 */
export type Labels = Record<string, string>;

export const DEFAULT_LABELS: Labels = {
  // Tab bawaan (lihat reports/registry.ts)
  overview: 'Overview',
  vocabulary: 'Vocabulary',
  grammar: 'Grammar',
  review: 'Review',
  history: 'History',

  // Overview — headline
  totalCards: 'Total Cards',
  accuracy: 'Accuracy',
  longestSession: 'Longest session',
  currentStreak: 'Current streak',
  longestStreak: 'Longest streak',

  // Overview — insights
  fastRecall: 'Fast recall mode',
  mostUsedMode: 'Most used mode',
  decksExplored: 'Decks explored',
  cardsDue: 'Cards due for review',
  totalSessions: 'Total sessions',
  listeningHeard: 'Listening tracks heard',

  // Judul seksi
  studyActivity: 'Study activity',
  quizInsights: 'Quiz insights',
  mostPracticedDecks: 'Most practiced decks',
  progressPerDeck: 'Progress per deck',
  weakestWords: 'Weakest words',
  patternAccuracy: 'Pattern accuracy, weakest first',
  mistakeTypes: 'Mistake types',
  forecastHeader: 'Forecast',
  retentionRate: 'Retention rate',

  // State kosong / tidak tersedia
  emptyTitle: 'No study activity yet.',
  emptyBody: 'Start with /learn or /quiz 1, your activity appears here.',
  comingSoon: 'Coming soon',
};
