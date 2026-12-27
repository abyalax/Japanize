import { deleteAllStats } from '@japanize/database';
import type { CommandRegistry } from '@japanize/shared';
import type { CliCtx } from '../../../commands';
import { outsideQuiz } from '../../../commands/guards';
import { parseLessonNumber } from '../../../commands/helpers';

export function registerStatisticsCommands(registry: CommandRegistry<CliCtx>): void {
  registry.register({
    name: 'stats',
    aliases: ['statistik'],
    summary: 'Lihat statistik: total jawaban, kata lemah, sesi terakhir',
    group: 'Statistik',
    when: outsideQuiz,
    handler: (ctx) => ctx.showStats(),
  });

  registry.register({
    name: 'weak',
    summary: 'Lihat kata lemah (tanpa statistik lain)',
    usage: '/weak [N]',
    group: 'Statistik',
    when: outsideQuiz,
    handler: (ctx, args) => {
      const limit = args.length > 0 ? parseLessonNumber(args[0]) : 10;
      ctx.showWeak(limit);
    },
  });

  registry.register({
    name: 'history',
    summary: 'Lihat riwayat sesi quiz',
    usage: '/history [N]',
    group: 'Statistik',
    when: outsideQuiz,
    handler: (ctx, args) => {
      const limit = args.length > 0 ? parseLessonNumber(args[0]) : 10;
      ctx.showHistory(limit);
    },
  });

  registry.register({
    name: 'reset-stats',
    summary: 'Hapus semua statistik (kata lemah, sesi, riwayat)',
    group: 'Statistik',
    when: outsideQuiz,
    handler: (ctx) => {
      deleteAllStats(ctx.app.db);
      ctx.progress.refresh();
      ctx.log('Semua statistik telah dihapus.');
    },
  });

  registry.register({
    name: 'settings',
    summary: 'Tampilkan semua pengaturan',
    group: 'Pengaturan',
    when: outsideQuiz,
    handler: (ctx) => ctx.showSettings(),
  });
}
