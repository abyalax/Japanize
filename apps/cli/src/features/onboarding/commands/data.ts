import { kana } from '@japanize/core';
import { getAllWordStats, getCards } from '@japanize/database';
import type { CommandRegistry } from '@japanize/shared';
import { outsideQuiz } from '../../../commands/guards.js';
import type { CliCtx } from '../../../commands/types.js';
import { UsageError } from '../../../shared/lib/quiz.js';

export function registerDataCommands(registry: CommandRegistry<CliCtx>): void {
  registry.register({
    name: 'search',
    summary: 'Cari kata lintas Indonesia/Jepang/romaji',
    usage: '/search <kata>',
    group: 'Data',
    when: outsideQuiz,
    handler: (ctx, args) => {
      if (args.length === 0) throw new UsageError('Pemakaian: /search <kata>');
      const query = args.join(' ').toLowerCase();
      // Bentuk kanonik (hiragana polos): "watashi", "ワタシ", dan "わたし" semuanya menemukan わたし.
      const canonQuery = kana.canonJa(query, { romaji: true });
      const cards = getCards(ctx.app.db);
      const results = cards.filter((c) => {
        const idMatch = c.idn.toLowerCase().includes(query);
        const jaMatch = c.ja.toLowerCase().includes(query);
        const kanaMatch = canonQuery !== '' && kana.canonJa(c.ja).includes(canonQuery);
        return idMatch || jaMatch || kanaMatch;
      });
      if (results.length === 0) {
        ctx.log(`Tidak ditemukan: "${query}"`);
        return;
      }
      ctx.log(`Ditemukan ${results.length} kata untuk "${query}":`);
      for (const card of results.slice(0, 20)) {
        ctx.log(`  P${card.lesson} ${card.ja} = ${card.idn}`);
      }
      if (results.length > 20) ctx.log(`  ... dan ${results.length - 20} lainnya`);
    },
  });

  registry.register({
    name: 'check',
    summary: 'Validasi sinkronisasi data',
    group: 'Data',
    when: outsideQuiz,
    handler: (ctx) => {
      const cards = getCards(ctx.app.db);
      const wordStats = getAllWordStats(ctx.app.db);
      const cardKeys = new Set(cards.map((c) => `${c.lesson}|${c.ja.replace(/\s+/g, '')}`));
      const orphanStats = wordStats.filter((s) => !cardKeys.has(s.cardKey));
      if (orphanStats.length === 0) {
        ctx.log('Sinkronisasi data OK. Semua statistik merujuk ke kata yang ada.');
      } else {
        ctx.log(`Peringatan: ${orphanStats.length} statistik merujuk ke kata yang tidak ada.`);
      }
    },
  });

  registry.register({
    name: 'reload',
    summary: 'Muat ulang data dari disk',
    group: 'Data',
    when: outsideQuiz,
    handler: (ctx) => {
      ctx.reloadDeck();
      ctx.log('Data dimuat ulang dari disk.');
    },
  });
}
