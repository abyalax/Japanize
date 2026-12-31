import { deleteAllStats } from '@japanize/database';
import type { CommandRegistry } from '@japanize/shared';
import { outsideQuiz } from '../../../commands/guards';
import { parseLessonNumber } from '../../../commands/helpers';
import type { CliCtx, StatsRequest } from '../../../commands/types';
import { asPeriod, PERIODS, REPORT_NAMES } from '../../../dashboard';
import { UsageError } from '../../../shared/lib/quiz';

const STATS_USAGE = `/stats [${REPORT_NAMES.join('|')}] [--period ${PERIODS.join('|')}]`;

function parseStatsArgs(args: readonly string[]): StatsRequest {
  if (args.length === 0) return {};
  const [flag, inline] = args[0].split('=');
  const period = asPeriod(inline ?? args[1]);
  if (flag !== '--period' || !period || args.length !== (inline === undefined ? 2 : 1)) {
    throw new UsageError(`Pemakaian: ${STATS_USAGE}`);
  }
  return { period };
}

export function registerStatisticsCommands(registry: CommandRegistry<CliCtx>): void {
  registry.register({
    name: 'stats',
    aliases: ['statistik'],
    summary: 'Dashboard statistik: overview, vocabulary, grammar, review, history',
    usage: '/stats [report] [--period daily|weekly|monthly]',
    group: 'Statistik',
    when: outsideQuiz,
    handler: (ctx, args) => ctx.showStats(parseStatsArgs(args)),
    subcommands: REPORT_NAMES.map((report) => ({
      name: report,
      summary: `Tab ${report}`,
      usage: `/stats ${report}`,
      handler: (ctx: CliCtx, args: string[]) => ctx.showStats({ ...parseStatsArgs(args), report }),
    })),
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
