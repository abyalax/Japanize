/**
 * Konstanta layout bersama. Dari bawah: StatusBar (3 baris, border round) lalu slot log (2 baris).
 * BOTTOM_RESERVED_LINES hanya dipakai CookedTextInput bila posisinya tidak terukur.
 */
export const STATUS_BAR_LINES = 3;
export const LOG_SLOT_LINES = 2;
export const BOTTOM_RESERVED_LINES = STATUS_BAR_LINES + LOG_SLOT_LINES;
export function sidebarWidthFor(columns: number): number {
  if (columns >= 72) return 25;
  return columns >= 50 ? 19 : 14;
}
