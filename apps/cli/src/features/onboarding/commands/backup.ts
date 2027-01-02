import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadDeck } from '@japanize/core/node';
import { backupDatabaseFile, exportProgress, importDeck, importProgress } from '@japanize/database';
import { type CommandRegistry, deckSize } from '@japanize/shared';
import { outsideQuiz } from '../../../commands/guards.js';
import { wrap } from '../../../commands/helpers.js';
import type { CliCtx } from '../../../commands/types.js';
import { resolveDbPath, resolveHome } from '../../../shared/lib/db.js';
import { UsageError } from '../../../shared/lib/quiz.js';

export function registerBackupCommands(registry: CommandRegistry<CliCtx>): void {
  registry.register({
    name: 'import',
    summary: 'Impor deck kosakata kustom (folder berisi kosakata.csv) dan gabungkan ke database',
    usage: '/import <folder>',
    group: 'Data',
    when: outsideQuiz,
    handler: (ctx, args) => {
      if (args.length === 0) throw new UsageError('Pemakaian: /import <folder>');
      const path = args.join(' ');
      if (!existsSync(path)) throw new UsageError(`Folder tidak ditemukan: ${path}`);
      const deck = wrap(() => loadDeck(path));
      importDeck(ctx.app.db, deck);
      ctx.cardsChanged();
      ctx.log(`Diimpor: ${deckSize(deck)} kata dari ${path}`);
    },
  });

  registry.register({
    name: 'export',
    summary: 'Ekspor progres (statistik kata/grammar, sesi quiz, pengaturan) ke CSV/JSON',
    usage: '/export [folder]',
    group: 'Backup',
    when: outsideQuiz,
    handler: async (ctx, args) => {
      const dir =
        args.length > 0 ? args.join(' ') : join(resolveHome(), 'exports', new Date().toISOString().replace(/[:.]/g, '-'));
      const manifest = await exportProgress(ctx.app.db, dir);
      ctx.log(
        `Diekspor ke ${dir}: ${manifest.counts.wordStats} statistik kata, ${manifest.counts.grammarStats} statistik grammar, ` +
          `${manifest.counts.quizSessions} sesi quiz, ${manifest.counts.grammarMistakes} kesalahan grammar, ${manifest.counts.grammarAttempts} percobaan grammar, ${manifest.counts.unitProgress} progres unit belajar, ${manifest.counts.listening} progres listening.`,
      );
    },
  });

  registry.register({
    name: 'import-progress',
    summary: 'Gabungkan progres dari folder hasil /export (upsert, tidak menimpa data lain)',
    usage: '/import-progress <folder>',
    group: 'Backup',
    when: outsideQuiz,
    handler: (ctx, args) => {
      if (args.length === 0) throw new UsageError('Pemakaian: /import-progress <folder>');
      const dir = args.join(' ');
      const summary = wrap(() => importProgress(ctx.app.db, dir));
      ctx.progress.refresh();
      ctx.log(
        `Digabungkan dari ${dir}: ${summary.wordStats} statistik kata, ${summary.grammarStats} statistik grammar, ` +
          `${summary.quizSessions} sesi quiz baru, ${summary.grammarMistakes} kesalahan grammar baru, ${summary.unitProgress} progres unit belajar, ${summary.listening} progres listening.`,
      );
    },
  });

  registry.register({
    name: 'backup',
    summary: 'Salin file database saat ini ke folder backup',
    usage: '/backup [folder]',
    group: 'Backup',
    when: outsideQuiz,
    handler: (ctx, args) => {
      const dir = args.length > 0 ? args.join(' ') : join(resolveHome(), 'backups');
      const target = backupDatabaseFile(ctx.app.db, resolveDbPath(), dir);
      ctx.log(`Database disalin ke: ${target}`);
    },
  });

  registry.register({
    name: 'restore',
    summary: 'Pulihkan database dari file backup (lihat pesan untuk cara restart)',
    usage: '/restore <file-backup>',
    group: 'Backup',
    when: outsideQuiz,
    handler: (ctx, args) => {
      if (args.length === 0) throw new UsageError('Pemakaian: /restore <file-backup>');
      ctx.log(
        `Database sedang dipakai dan tidak bisa dipulihkan sambil berjalan. Keluar lalu jalankan: japanize --restore ${args.join(' ')}`,
      );
    },
  });
}
