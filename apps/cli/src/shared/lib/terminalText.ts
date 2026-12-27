/** Lebar teks dalam sel terminal (bukan jumlah unit UTF-16). */
export function terminalWidth(value: string): number {
  let width = 0;
  for (const char of value) {
    if (/\p{Mark}/u.test(char) || char === '\u200d' || /[\uFE00-\uFE0F]/u.test(char)) continue;
    width +=
      /[\u1100-\u115f\u2329\u232a\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe10-\ufe19\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/u.test(
        char,
      )
        ? 2
        : 1;
  }
  return width;
}

export function padTerminal(value: string, width: number): string {
  return value + ' '.repeat(Math.max(0, width - terminalWidth(value)));
}

export function truncateTerminal(value: string, width: number): string {
  let result = '';
  let used = 0;
  for (const char of value) {
    const charWidth = terminalWidth(char);
    if (used + charWidth > width) break;
    result += char;
    used += charWidth;
  }
  return padTerminal(result, width);
}
