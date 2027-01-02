import { kana, type Question, type Result } from '@japanize/core';
import type { WebStringKey } from '@japanize/i18n';
import { useT } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const TITLE_KEY = {
  correct: 'correctExclaim',
  close: 'closeTypo',
  wrong: 'notQuite',
  skipped: 'skippedDot',
} as const satisfies Record<Result['verdict'], WebStringKey>;

export function Feedback({ question, result, showRomaji }: { question: Question; result: Result; showRomaji: boolean }) {
  const t = useT();
  const words = question.cards.map((card) => {
    const romaji = showRomaji ? kana.toRomaji(card.ja) : null;
    return `${card.ja}${romaji ? ` (${romaji})` : ''} ${t('means')} ${card.idn}`;
  });
  const ok = result.verdict === 'correct' || result.verdict === 'close';
  // konversi setengah jadi (masih ada huruf latin) tidak membantu, jadi disembunyikan
  const readAs = !ok && !/[a-z]/i.test(result.interpreted) ? result.interpreted : '';
  return (
    <output
      className={cn(
        'block space-y-1.5 rounded-xl border p-4',
        ok ? 'border-success-border bg-success-bg text-success' : 'border-error-border bg-error-bg text-error',
      )}
    >
      <p className="text-sm font-semibold">{t(TITLE_KEY[result.verdict])}</p>
      {readAs && <p className="break-words text-xs">{t('romajiReadsAs', { readAs })}</p>}
      <p className="break-words text-xs leading-relaxed">{words.join('; ')}</p>
    </output>
  );
}
