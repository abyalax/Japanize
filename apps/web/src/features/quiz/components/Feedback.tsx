import { kana, type Question, type Result } from '@japanize/core';
import { cn } from '@/lib/utils';

const TITLES: Record<Result['verdict'], string> = {
  correct: 'Correct!',
  close: 'Almost — small typo.',
  wrong: 'Not quite.',
  skipped: 'Skipped.',
};

export function Feedback({ question, result, showRomaji }: { question: Question; result: Result; showRomaji: boolean }) {
  const words = question.cards.map((card) => {
    const romaji = showRomaji ? kana.toRomaji(card.ja) : null;
    return `${card.ja}${romaji ? ` (${romaji})` : ''} means ${card.idn}`;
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
      <p className="text-sm font-semibold">{TITLES[result.verdict]}</p>
      {readAs && <p className="break-words text-xs">Your romaji reads as {readAs}</p>}
      <p className="break-words text-xs leading-relaxed">{words.join('; ')}</p>
    </output>
  );
}
