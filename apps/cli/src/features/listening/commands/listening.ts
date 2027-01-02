import type { CommandRegistry } from '@japanize/shared';
import { outsideQuiz } from '../../../commands/guards.js';
import { parseLessonNumber } from '../../../commands/helpers.js';
import type { CliCtx } from '../../../commands/types.js';

export function registerListeningCommand(registry: CommandRegistry<CliCtx>): void {
  registry.register({
    name: 'listening',
    aliases: ['dengar'],
    summary: 'Latihan menyimak: putar audio per pelajaran dengan transkrip',
    usage: '/listening [pelajaran]',
    group: 'Sistem',
    when: outsideQuiz,
    handler: (ctx, args) => {
      ctx.showListening(args[0] === undefined ? undefined : parseLessonNumber(args[0]));
    },
  });
}
