import type { DB } from '@japanize/database';

/** Riwayat perintah palette, disimpan di tabel `settings` supaya bertahan antar sesi. */
const KEY = 'cli.history';
const LIMIT = 100;

export function loadHistory(db: DB): string[] {
  try {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(KEY) as { value: string } | undefined;
    const parsed: unknown = JSON.parse(row?.value ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

/** Tambah satu baris (dengan awalan "/"); duplikat lama dipindah ke akhir. */
export function addHistory(db: DB, line: string): string[] {
  const command = `/${line.trim().replace(/^[/:]/, '')}`;
  const previous = loadHistory(db);
  if (command === '/') return previous;
  const next = [...previous.filter((item) => item !== command), command].slice(-LIMIT);
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(
    KEY,
    JSON.stringify(next),
  );
  return next;
}
