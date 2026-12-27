import type { CommandRegistry } from '@japanize/shared';
import type { CliCtx } from '../../../commands';
import { outsideQuiz } from '../../../commands/guards';

/** `/kanaquiz` opens the kana quiz: a kana is shown and the user types its romaji. */
export function registerKanaQuizCommand(registry: CommandRegistry<CliCtx>): void {
  registry.register({
    name: 'kanaquiz',
    summary: 'Kuis kana: tebak romaji dari hiragana & katakana',
    group: 'Sistem',
    when: outsideQuiz,
    handler: (ctx) => {
      ctx.log('Kuis kana dibuka · Enter kirim · Tab ganti cakupan · Esc selesai');
      ctx.setScreen('kanaquiz');
    },
  });
}
