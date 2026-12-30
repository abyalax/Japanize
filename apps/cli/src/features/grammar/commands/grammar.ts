import type { CommandRegistry } from '@japanize/shared';
import type { CliCtx } from '../../../commands';
import { onlyInBuild, outsideQuiz, requireBuild } from '../../../commands/guards';
import { bundledGrammar, loadGrammar, parseGrammarArgs } from '../../../shared/lib/grammar';
import { buildPolaSession, loadPolaBank, PolaError, parsePolaArgs } from '../../../shared/lib/pola';
import { UsageError } from '../../../shared/lib/quiz';

/** Ubah galat pola (PolaError) menjadi UsageError agar tampil sebagai pesan biasa di CLI. */
function toUsageError<T>(fn: () => T): T {
  try {
    return fn();
  } catch (err) {
    if (err instanceof PolaError) throw new UsageError(err.message);
    throw err;
  }
}

export function registerGrammarCommands(registry: CommandRegistry<CliCtx>): void {
  registry.register({
    name: 'patterns',
    summary: 'Daftar pola grammar, atau detail satu pola',
    usage: '/patterns [id-pola]',
    group: 'Grammar',
    aliases: ['pola'],
    when: outsideQuiz,
    handler: (ctx, args) => {
      const patterns = loadGrammar(ctx.app.db, ctx.app.dataDir);
      const { patternId } = args[0] ? parseGrammarArgs([args[0]], patterns) : { patternId: undefined };
      ctx.openGrammar('patterns', { patternId });
    },
    subcommands: bundledGrammar().map((pattern) => ({
      name: pattern.id,
      summary: pattern.title,
      usage: `/patterns ${pattern.id}`,
      handler: (ctx: CliCtx) => ctx.openGrammar('patterns', { patternId: pattern.id }),
    })),
  });

  registry.register({
    name: 'build',
    summary: 'Latihan susun kalimat dari potongan kata',
    usage: '/build [id-pola] [jumlah]',
    group: 'Grammar',
    aliases: ['susun'],
    when: outsideQuiz,
    handler: (ctx, args) => {
      ctx.openGrammar('build', parseGrammarArgs(args, loadGrammar(ctx.app.db, ctx.app.dataDir)));
    },
    subcommands: [
      {
        name: 'hint',
        aliases: ['petunjuk'],
        summary: 'Tandai potongan berikutnya yang benar',
        when: onlyInBuild,
        handler: (ctx) => {
          requireBuild(ctx).hint();
          ctx.log('Petunjuk ditampilkan.');
        },
      },
      {
        name: 'skip',
        aliases: ['lewati'],
        summary: 'Lewati kalimat ini',
        when: onlyInBuild,
        handler: (ctx) => {
          requireBuild(ctx).skip();
        },
      },
      {
        name: 'undo',
        summary: 'Batalkan potongan terakhir',
        when: onlyInBuild,
        handler: (ctx) => {
          requireBuild(ctx).undo();
        },
      },
      {
        name: 'clear',
        aliases: ['kosongkan'],
        summary: 'Kosongkan susunan kalimat',
        when: onlyInBuild,
        handler: (ctx) => {
          requireBuild(ctx).clear();
        },
      },
    ],
  });

  registry.register({
    name: 'translate',
    summary: 'Latihan terjemahan kalimat (id-ja atau ja-id)',
    usage: '/translate [id-ja|ja-id] [id-pola] [jumlah] [--cooked]',
    group: 'Grammar',
    aliases: ['terjemah'],
    when: outsideQuiz,
    handler: (ctx, args) => {
      const first = args[0]?.toLowerCase();
      const direction = first === 'ja-id' ? 'ja-id' : 'id-ja';
      const rest = first === 'id-ja' || first === 'ja-id' ? args.slice(1) : args;
      const params = parseGrammarArgs(rest, loadGrammar(ctx.app.db, ctx.app.dataDir));
      ctx.openGrammar('translate', { ...params, direction });
    },
  });

  registry.register({
    name: 'kalimat',
    options: (ctx, args) => {
      // Sesudah -l/-n yang diketik adalah nilainya: jangan menyarankan apa pun.
      if (args.at(-1)?.startsWith('-')) return [];
      const flags = [
        { value: '-l', summary: 'Filter pelajaran: -l <nomor>' },
        { value: '-n', summary: 'Jumlah soal: -n <angka>' },
      ];
      if (args.length > 0) return flags;
      try {
        const ids = loadPolaBank(ctx.app.dataDir).pola.map((p) => ({ value: String(p.id), summary: `Pola ${p.id}` }));
        return [...flags, ...ids];
      } catch {
        return flags;
      }
    },
    aliases: ['sentence'],
    summary: 'Latihan ketik kalimat dari pola (lesson.json) dengan kosakata kosakata.csv',
    usage: '/kalimat [id-pola] [jumlah] [-l pelajaran] [-n jumlah]',
    group: 'Grammar',
    when: outsideQuiz,
    handler: (ctx, args) => {
      const parsed = toUsageError(() => parsePolaArgs(args));
      // Validasi data sebelum layar dibuka, supaya galat tampil sebagai pesan biasa.
      toUsageError(() => buildPolaSession(loadPolaBank(ctx.app.dataDir), parsed));
      ctx.openGrammar('pola', {
        patternId: parsed.polaId === undefined ? undefined : String(parsed.polaId),
        count: parsed.count,
        lesson: parsed.lesson,
      });
    },
  });

  registry.register({
    name: 'gstats',
    summary: 'Statistik grammar: akurasi per pola dan kesalahan terakhir',
    group: 'Grammar',
    aliases: ['grammar-stats'],
    when: outsideQuiz,
    handler: (ctx) => ctx.openGrammar('gstats'),
  });
}
