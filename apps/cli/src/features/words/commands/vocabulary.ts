import { makeCard } from '@japanize/core';
import { addCard, deleteCard, updateCard } from '@japanize/database';
import type { CommandRegistry } from '@japanize/shared';
import type { CliCtx } from '../../../commands';
import { outsideQuiz } from '../../../commands/guards';
import { describe, parseLessonNumber, parseWordPair, wrap } from '../../../commands/helpers';

export function registerVocabularyCommands(registry: CommandRegistry<CliCtx>): void {
  registry.register({
    name: 'words',
    aliases: ['kata'],
    summary: 'Lihat kata: tanpa argumen = ringkasan pelajaran, /words all = semua kata, /words N = isi pelajaran N',
    usage: '/words [pelajaran|all]',
    group: 'Data',
    when: outsideQuiz,
    handler: (ctx, args) => {
      if (args.length === 0) {
        ctx.showWords(null);
      } else if (args[0] === 'all') {
        ctx.showWords(-1);
      } else {
        ctx.showWords(parseLessonNumber(args[0]));
      }
    },
  });

  registry.register({
    name: 'add',
    summary: 'Tambah kata ke pelajaran (romaji untuk teks Jepang otomatis jadi kana)',
    usage: '/add <pelajaran> <jepang> | <indonesia>',
    group: 'Data',
    when: outsideQuiz,
    handler: (ctx, args) => {
      const usage = '/add <pelajaran> <jepang> | <indonesia>';
      const lesson = parseLessonNumber(args[0]);
      const { ja, idn, converted } = parseWordPair(args.slice(1), usage);
      const card = wrap(() => addCard(ctx.app.db, makeCard(lesson, 0, ja, idn)));
      ctx.cardsChanged();
      ctx.log(`Ditambahkan: ${describe(card)}${converted ? '  (romaji → kana)' : ''}`);
    },
  });

  registry.register({
    name: 'edit',
    summary: 'Ubah kata buatan sendiri (nomor lihat di /words N)',
    usage: '/edit <pelajaran> <no> <jepang> | <indonesia>',
    group: 'Data',
    when: outsideQuiz,
    handler: (ctx, args) => {
      const usage = '/edit <pelajaran> <no> <jepang> | <indonesia>';
      const lesson = parseLessonNumber(args[0]);
      const index = parseLessonNumber(args[1]);
      const { ja, idn, converted } = parseWordPair(args.slice(2), usage);
      const card = wrap(() => updateCard(ctx.app.db, lesson, index, makeCard(lesson, index, ja, idn)));
      ctx.cardsChanged();
      ctx.log(`Diubah: ${describe(card)}${converted ? '  (romaji → kana)' : ''}`);
    },
  });

  registry.register({
    name: 'rm',
    aliases: ['del', 'hapus'],
    summary: 'Hapus kata buatan sendiri',
    usage: '/rm <pelajaran> <no>',
    group: 'Data',
    when: outsideQuiz,
    handler: (ctx, args) => {
      const lesson = parseLessonNumber(args[0]);
      const index = parseLessonNumber(args[1]);
      const card = wrap(() => deleteCard(ctx.app.db, lesson, index));
      ctx.cardsChanged();
      ctx.log(`Dihapus: ${describe(card)}`);
    },
  });
}
