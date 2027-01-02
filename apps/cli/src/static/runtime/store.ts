import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDeck } from '@japanize/core/node';
import { type DB, importDeck, openDatabase, restoreDatabaseFile } from '@japanize/database';
import type { ProgressState } from '@japanize/hooks';
import type { Deck } from '@japanize/shared';
import { initContext, resolveDbPath } from '../../shared/lib/db';
import { UsageError } from '../../shared/lib/quiz';
import type { RuntimeClock } from '../clock.js';
import { createHeadlessProgress } from '../progress.js';

/** Folder data bawaan repo (fallback bila cwd bukan root repo dan tidak ada --data / env). */
const BUNDLED_DATA = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../data');

/** Pemilik database, progres, dan deck: satu-satunya tempat yang membuka/menutup/memulihkan DB. */
export class RuntimeStore {
  db!: DB;
  progress!: ProgressState;
  deck: Deck | null = null;
  deckError: string | null = null;
  dataDir: string | null;

  constructor(
    data: string | undefined,
    private readonly now: RuntimeClock['now'],
  ) {
    const app = initContext(data);
    this.db = app.db;
    this.dataDir = app.dataDir ?? (existsSync(BUNDLED_DATA) ? BUNDLED_DATA : null);
    this.importDeckFrom(this.dataDir);
    this.progress = createHeadlessProgress(this.db, this.now);
  }

  /** Muat folder data lalu gabungkan ke database (sama dengan yang dilakukan App.tsx saat start). */
  private importDeckFrom(dir: string | null): void {
    if (!dir) return;
    try {
      const deck = loadDeck(dir);
      importDeck(this.db, deck);
      this.deck = deck;
      this.deckError = null;
    } catch (err) {
      this.deck = null;
      this.deckError = (err as Error).message;
    }
  }

  /** Muat ulang deck. Mengembalikan pesan log bila gagal, atau null bila berhasil. */
  reload(dir?: string): string | null {
    if (dir) this.dataDir = resolve(dir);
    this.importDeckFrom(this.dataDir);
    this.progress.refresh();
    return this.deckError ? `Gagal memuat deck: ${this.deckError}` : null;
  }

  /**
   * /restore di mode interaktif hanya menampilkan petunjuk (DB sedang terbuka). Runner statis
   * benar-benar memulihkan: tutup koneksi, salin backup, buka lagi, lalu muat ulang deck.
   * Mengembalikan path sumber backup yang sudah di-resolve.
   */
  restore(path: string): string {
    const dbPath = resolveDbPath();
    const source = resolve(path);
    if (!existsSync(source)) throw new UsageError(`Backup tidak ditemukan: ${source}`);
    this.db.close();
    try {
      restoreDatabaseFile(source, dbPath);
    } finally {
      this.db = openDatabase(dbPath);
    }
    this.progress = createHeadlessProgress(this.db, this.now);
    this.importDeckFrom(this.dataDir);
    this.progress.refresh();
    return source;
  }

  close(): void {
    try {
      this.db.close();
    } catch {
      // sudah tertutup
    }
  }
}
