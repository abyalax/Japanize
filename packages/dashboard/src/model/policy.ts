/**
 * Kebijakan default yang dipakai agregat dan report. Semua bisa ditimpa sebagian lewat
 * `createDashboard({ policy })`. Lihat docs/dashboard/dashboard-plan.md §6.2 dan §7.
 */
export interface DashboardPolicy {
  /** Lebar jendela aktivitas (heatmap, streak, accuracy headline). */
  activityWindowMonths: number;
  /** Ambang "fast recall": jawaban benar tanpa hint dalam N detik ini. */
  recallSeconds: number;
  /** Jumlah hari bolong berturut-turut yang masih ditoleransi sebelum streak dianggap putus. */
  streakGraceDays: number;
  /** Jumlah deck di "Most practiced decks". */
  topDecks: number;
  /** Jumlah baris di "Weakest words". */
  weakItemsLimit: number;
  /** Panjang jendela forecast review (hari). */
  forecastDays: number;
  /** Baris per halaman di History. */
  historyPageSize: number;
  /** Snapshot dianggap basi setelah sekian menit (label "as of" ditebalkan). */
  staleAfterMinutes: number;
}

export const DEFAULT_POLICY: DashboardPolicy = {
  activityWindowMonths: 12,
  recallSeconds: 3,
  streakGraceDays: 0,
  topDecks: 3,
  weakItemsLimit: 5,
  forecastDays: 7,
  historyPageSize: 10,
  staleAfterMinutes: 5,
};
