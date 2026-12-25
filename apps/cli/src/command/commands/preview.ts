/**
 * Fitur yang sudah ada di navigasi (sidebar) tetapi belum diimplementasi. Perintahnya tetap bisa
 * dijalankan dan memberi info jelas, bukan diam atau error "tidak dikenal".
 */
import type { CommandRegistry } from '@japanize/shared';
import { outsideQuiz } from '../shared/guards.js';
import type { CliCtx, Screen } from '../types.js';

export const PREVIEW_COMMANDS: readonly { name: string; title: string; screen: Screen }[] = [
  { name: 'kana', title: 'Kana Practice', screen: 'kana' },
  { name: 'kanji', title: 'Kanji', screen: 'kanji' },
  { name: 'review', title: 'Review', screen: 'review' },
  { name: 'sentences', title: 'Sentences', screen: 'sentences' },
];

/** Pesan info untuk satu fitur preview (dipisah agar bisa diuji). */
export function previewMessage(title: string): string {
  return `${title} belum diimplementasi (preview). Fitur ini segera hadir.`;
}

export function registerPreviewCommands(registry: CommandRegistry<CliCtx>): void {
  for (const { name, title, screen } of PREVIEW_COMMANDS) {
    registry.register({
      name,
      summary: `${title} (segera hadir, preview)`,
      group: 'Sistem',
      when: outsideQuiz,
      handler: (ctx) => {
        ctx.log(previewMessage(title));
        ctx.setScreen(screen);
      },
    });
  }
}
