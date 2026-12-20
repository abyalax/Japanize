/**
 * Locale-agnostic: tidak bergantung `Intl`/locale runtime, selalu memakai konvensi yang sama di mana pun
 * paket ini dijalankan (lihat docs/dashboard/dashboard-plan.md §6.1).
 */

/** Integer berkelompok ribuan, mis. 1240 -> "1,240". */
export function formatInt(value: number): string {
  const sign = value < 0 ? '-' : '';
  const digits = Math.trunc(Math.abs(value)).toString();
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return sign + grouped;
}

/** Persentase dengan desimal tetap, mis. (86.5, 1) -> "86.5%". */
export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}
