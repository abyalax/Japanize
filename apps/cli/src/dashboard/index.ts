/** Komposisi dashboard untuk CLI: adapter + preferensi tampilan (hanya granularity yang disimpan). */
import { createDashboard, type DashboardEngine, type Granularity, type ReportId } from '@japanize/dashboard';
import { type DB, getSettingValue, setSettingValue } from '@japanize/database';
import { createSources } from './adapters.js';

export const REPORT_NAMES = ['overview', 'kanji', 'vocabulary', 'grammar', 'review', 'history'] as const;
export const PERIODS: readonly Granularity[] = ['daily', 'weekly', 'monthly'];
const PERIOD_KEY = 'dashboard.granularity';

export interface CliDashboardOptions {
  db: DB;
  dataDir: string | null;
  appRoot: string;
  now?: () => Date;
  report?: ReportId;
  period?: string;
}

export const asPeriod = (value: string | undefined): Granularity | undefined => PERIODS.find((p) => p === value);

export function createCliDashboard({
  db,
  dataDir,
  appRoot,
  now = () => new Date(),
  report,
  period,
}: CliDashboardOptions): DashboardEngine {
  const tzOffsetMinutes = now().getTimezoneOffset();
  return createDashboard({
    sources: createSources({ db, dataDir, appRoot, tzOffsetMinutes }),
    now,
    tzOffsetMinutes,
    initial: { report, granularity: asPeriod(period) ?? asPeriod(getSettingValue(db, PERIOD_KEY)) },
  });
}

export function savePeriod(db: DB, period: Granularity): void {
  setSettingValue(db, PERIOD_KEY, period);
}
