import type { DashboardPolicy, Granularity, Labels, LaunchSpec, ReportId } from '../model';
import type { DashboardSources } from '../ports';
import type { ReportView } from '../view/types';

export interface ReportContext {
  sources: DashboardSources;
  policy: DashboardPolicy;
  labels: Labels;
  /** waktu snapshot; seluruh angka dihitung terhadap waktu ini */
  asOf: Date;
  tzOffsetMinutes: number;
  granularity: Granularity;
  /** halaman History, mulai dari 0 */
  page: number;
}

/** Satu per tab. */
export interface ReportProvider {
  id: ReportId;
  label: string;
  hotkey?: string;
  available(sources: DashboardSources): boolean;
  build(ctx: ReportContext): ReportView;
  /** jumlah baris yang bisa dipilih dengan ↑↓ */
  rows?(view: ReportView): number;
  /** perintah palette untuk Enter pada baris `index` */
  launch?(view: ReportView, index: number): LaunchSpec | null;
}
