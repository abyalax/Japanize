/**
 * Satu tab laporan. Union terbuka: report baru (mis. `kanji`, `sentences`) bisa didaftarkan lewat
 * `providers` di `createDashboard` tanpa mengubah engine.
 */
export type ReportId = 'overview' | 'vocabulary' | 'grammar' | 'review' | 'history' | (string & {});

/** Satuan grafik aktivitas pada Overview. */
export type Granularity = 'daily' | 'weekly' | 'monthly';
