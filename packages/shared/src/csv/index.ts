/**
 * Generic CSV encode/decode helpers (RFC-4180-ish quoting), used for data export/import (P4.1).
 * Pure string functions — no filesystem access; callers in @japanize/database and @japanize/core
 * handle reading/writing the actual files.
 */

type CsvValue = string | number | boolean | null | undefined;

function escapeField(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

/** Encode rows into CSV text (header row first, trailing newline). */
export function toCsv(headers: readonly string[], rows: ReadonlyArray<Record<string, CsvValue>>): string {
  const lines = [headers.map(escapeField).join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => escapeField(row[h] === null || row[h] === undefined ? '' : String(row[h]))).join(','));
  }
  return `${lines.join('\n')}\n`;
}

/** Split one CSV line into raw (untrimmed) fields, honouring RFC-4180 double-quote escaping. */
export function parseCsvLine(line: string): string[] {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      values.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  values.push(current);
  return values;
}

/** Decode CSV text (header row first) into string-keyed records. Missing trailing columns become ''. */
export function fromCsv(text: string): Record<string, string>[] {
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/^\uFEFF/, '')
    .split('\n')
    .filter((l) => l.length > 0);
  if (lines.length === 0) return [];
  const headers = parseCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    return Object.fromEntries(headers.map((h, i) => [h, values[i] ?? '']));
  });
}
