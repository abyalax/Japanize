import type { CommandRegistry } from '@japanize/shared';
import { outsideQuiz } from '../../../commands/guards.js';
import type { CliCtx } from '../../../commands/types.js';

export function registerSystemCommands(registry: CommandRegistry<CliCtx>): void {
  registry.register({
    name: 'version',
    summary: 'Tampilkan versi japanize',
    group: 'Sistem',
    when: outsideQuiz,
    handler: (ctx) => {
      ctx.log('japanize v0.1.0');
    },
  });

  registry.register({
    name: 'help',
    summary: 'Tampilkan daftar perintah atau detail satu perintah (mis. /help set dataDir)',
    usage: '/help [command]',
    group: 'Sistem',
    aliases: ['?'],
    when: outsideQuiz,
    handler: (ctx, args) => {
      if (args.length === 0) {
        ctx.setScreen('help');
        return;
      }
      const path = args.map((arg) => arg.replace(/^\//, '').toLowerCase());
      const cmd = registry.get(path);
      if (!cmd) {
        ctx.log(`Perintah tidak dikenal: ${path.join(' ')}. Ketik /help untuk daftar.`);
        return;
      }
      ctx.log(`${cmd.usage} — ${cmd.summary}`);
      if (cmd.aliases.length > 0) ctx.log(`Alias: ${cmd.aliases.join(', ')}`);
      if (cmd.subcommands.length > 0) ctx.log(`Subperintah: ${cmd.subcommands.map((s) => s.name).join(', ')}`);
      ctx.log(`Grup: ${cmd.group}`);
    },
  });

  registry.register({
    name: 'clear',
    summary: 'Bersihkan log layar',
    group: 'Sistem',
    when: outsideQuiz,
    handler: (ctx) => ctx.setScreen('dashboard'),
  });

  registry.register({
    name: 'exit',
    summary: 'Keluar dari japanize',
    group: 'Sistem',
    aliases: ['quit', 'q'],
    handler: (ctx) => ctx.exit(),
  });
}
