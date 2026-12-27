import { buildQuestions } from '@japanize/core';
import { getCards, getLessonNumbers, loadSettings } from '@japanize/database';
import type { CommandRegistry } from '@japanize/shared';
import type { CliCtx } from '../../../commands';
import { outsideQuiz } from '../../../commands/guards';
import { parseQuizArgs, retryQuestions, UsageError } from '../../../shared/lib/quiz';

export function registerQuizCommands(registry: CommandRegistry<CliCtx>): void {
  /** Susun dan mulai quiz dari argumen perintah (dipakai /quiz dan /due). */
  function startQuizFromArgs(ctx: CliCtx, args: readonly string[]): void {
    const db = ctx.app.db;
    const cards = getCards(db);
    if (cards.length === 0) {
      throw new UsageError('Belum ada kata. Set JAPANIZE_DATA ke folder data atau tambah dengan /add.');
    }
    ctx.progress.refresh();
    const config = parseQuizArgs(args, loadSettings(db), getLessonNumbers(db));
    const questions = buildQuestions(cards, config, ctx.progress.stats, ctx.rng);
    ctx.startQuiz(config, questions);
  }

  registry.register({
    name: 'quiz',
    aliases: ['start', 'mulai'],
    summary: 'Mulai quiz dengan pengaturan aktif (bisa di-override)',
    usage: '/quiz [pelajaran] [-d arah] [-l pelajaran] [-m mode] [-n jumlah] [--weak | --due]',
    group: 'Quiz',
    when: outsideQuiz,
    handler: (ctx, args) => startQuizFromArgs(ctx, args),
  });

  registry.register({
    name: 'due',
    aliases: ['jatuh-tempo'],
    summary: 'Ulangi kata yang jatuh tempo menurut jadwal SRS (paling terlambat dulu)',
    usage: '/due [pelajaran] [-d arah] [-m mode] [-n jumlah]',
    group: 'Quiz',
    when: outsideQuiz,
    handler: (ctx, args) => startQuizFromArgs(ctx, [...args, '--due']),
  });

  registry.register({
    name: 'retry',
    aliases: ['ulang'],
    summary: 'Ulangi kata yang salah dari quiz terakhir',
    group: 'Quiz',
    when: outsideQuiz,
    handler: (ctx) => {
      const last = ctx.lastQuiz();
      if (!last || last.wrong.length === 0) {
        throw new UsageError('Belum ada kata salah dari quiz terakhir. Jalankan /quiz dulu.');
      }
      ctx.startQuiz(last.config, retryQuestions(last.wrong, last.config));
    },
  });
}
