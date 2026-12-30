/** 0 = semua kata, sama dengan `Settings.count`. */
export function lengthChoices(base: readonly number[], current: number): number[] {
  const all = new Set([...base, current]);
  // "All" selalu di urutan terakhir
  return [...all].sort((a, b) => (a || Infinity) - (b || Infinity));
}
