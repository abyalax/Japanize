/**
 * Parsing pilihan pelajaran: "all", "1", "1,3", "2-4", "1-3,5".
 * Port 1:1 dari kosakata/core/selection.py.
 */

const ALL_WORDS = new Set(["", "all", "semua", "*"]);

export class LessonSelectionError extends Error {}

export function formatLessons(selection: Iterable<number> | null): string {
  if (selection === null) return "all";
  const nums = [...new Set(selection)].sort((a, b) => a - b);
  if (nums.length === 0) return "all";
  const runs: [number, number][] = [[nums[0], nums[0]]];
  for (const n of nums.slice(1)) {
    const last = runs[runs.length - 1];
    if (n === last[1] + 1) last[1] = n;
    else runs.push([n, n]);
  }
  return runs.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(",");
}

/**
 * Kembalikan array nomor pelajaran (terurut, unik), atau null bila artinya "semua".
 * Melempar LessonSelectionError (pesan Indonesia) bila format salah / pelajaran tidak ada.
 */
export function parseLessons(spec: string, available?: Iterable<number>): number[] | null {
  const text = spec.trim().toLowerCase();
  if (ALL_WORDS.has(text)) return null;

  const normalized = text.replace(/\s*[-–~]\s*/g, "-");
  const numbers = new Set<number>();
  for (const token of normalized.split(/[,\s;]+/)) {
    if (!token) continue;
    const match = /^(\d+)(?:-(\d+))?$/.exec(token);
    if (!match) {
      throw new LessonSelectionError(
        `Format pelajaran tidak valid: '${token}' (contoh: all, 1, 1,3, 2-4)`,
      );
    }
    let a = Number(match[1]);
    let b = match[2] !== undefined ? Number(match[2]) : a;
    if (b < a) [a, b] = [b, a];
    if (b - a > 999) throw new LessonSelectionError("Rentang pelajaran terlalu besar.");
    for (let n = a; n <= b; n++) numbers.add(n);
  }
  if (numbers.size === 0) return null;

  if (available) {
    const avail = new Set(available);
    const missing = [...numbers].filter((n) => !avail.has(n)).sort((a, b) => a - b);
    if (missing.length > 0) {
      throw new LessonSelectionError(
        `Pelajaran ${formatLessons(missing)} tidak tersedia. ` +
          `Tersedia: ${avail.size ? formatLessons([...avail]) : "-"} (lihat /lessons, /check)`,
      );
    }
  }
  return [...numbers].sort((a, b) => a - b);
}
