import type { CommandRegistry } from '@japanize/shared';
import type { CliCtx } from '../../../commands';
import { onlyInQuiz, requireActiveQuiz } from '../../../commands/guards';

export function registerQuizControlsCommands(registry: CommandRegistry<CliCtx>): void {
  registry.register({
    name: 'hint',
    aliases: ['petunjuk'],
    summary: 'Tampilkan hint untuk soal aktif',
    group: 'Quiz',
    when: onlyInQuiz,
    handler: (ctx) => {
      requireActiveQuiz(ctx);
      const hint = ctx.quiz.current.hint();
      if (hint === null) {
        ctx.log('Hint tidak tersedia untuk soal ini atau fitur hint dimatikan.');
      } else {
        ctx.log(`Hint: ${hint}`);
      }
    },
  });

  registry.register({
    name: 'skip',
    aliases: ['lewati'],
    summary: 'Lewati soal aktif',
    group: 'Quiz',
    when: onlyInQuiz,
    handler: (ctx) => {
      requireActiveQuiz(ctx);
      ctx.quiz.current.skip();
      ctx.log('Soal dilewati.');
    },
  });

  registry.register({
    name: 'stop',
    aliases: ['selesai', 'berhenti'],
    summary: 'Hentikan quiz dan lihat ringkasan',
    group: 'Quiz',
    when: onlyInQuiz,
    handler: (ctx) => {
      requireActiveQuiz(ctx, true);
      ctx.quiz.current.stop();
      ctx.log('Quiz dihentikan.');
    },
  });

  registry.register({
    name: 'pause',
    aliases: ['jeda'],
    summary: 'Pause quiz (bekukan timer dan state)',
    group: 'Quiz',
    when: onlyInQuiz,
    handler: (ctx) => {
      requireActiveQuiz(ctx, true);
      if (ctx.quiz.current.isPaused()) {
        ctx.log('Quiz sudah di-pause.');
        return;
      }
      ctx.quiz.current.pause();
      ctx.log('Quiz di-pause. Gunakan /resume untuk melanjutkan.');
    },
  });

  registry.register({
    name: 'resume',
    aliases: ['lanjut'],
    summary: 'Lanjutkan quiz yang di-pause',
    group: 'Quiz',
    when: onlyInQuiz,
    handler: (ctx) => {
      requireActiveQuiz(ctx, true);
      if (!ctx.quiz.current.isPaused()) {
        ctx.log('Quiz tidak sedang di-pause.');
        return;
      }
      ctx.quiz.current.resume();
      ctx.log('Quiz dilanjutkan.');
    },
  });
}
