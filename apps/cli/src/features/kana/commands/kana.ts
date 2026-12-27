import type { CommandRegistry } from '@japanize/shared';
import { outsideQuiz } from '../../../commands/guards.js';
import type { CliCtx } from '../../../commands/types.js';

/** `/kana` opens the kana chart (hiragana and katakana with romaji). */
export function registerKanaCommand(registry: CommandRegistry<CliCtx>): void {
  registry.register({
    name: 'kana',
    summary: 'Tabel kana: hiragana & katakana dengan romaji',
    group: 'Sistem',
    when: outsideQuiz,
    handler: (ctx) => {
      ctx.log('Tabel kana dibuka · Tab: hiragana/katakana · Ctrl+R: sembunyikan/tampilkan romaji');
      ctx.setScreen('kana');
    },
  });
}
