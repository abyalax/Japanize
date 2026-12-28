import { kana, type Question } from '@japanize/core';
import { cn } from '@/lib/utils';

export function Feedback({ question, correct, showRomaji }: { question: Question; correct: boolean; showRomaji: boolean }) {
  const words = question.cards.map((card) => {
    const romaji = showRomaji ? kana.toRomaji(card.ja) : null;
    return `${card.ja}${romaji ? ` (${romaji})` : ''} means ${card.idn}`;
  });
  return (
    <output
      className={cn(
        'block space-y-1.5 rounded-xl border p-4',
        correct ? 'border-success-border bg-success-bg text-success' : 'border-error-border bg-error-bg text-error',
      )}
    >
      <p className="text-sm font-semibold">{correct ? 'Correct!' : 'Not quite.'}</p>
      <p className="break-words text-xs leading-relaxed">{words.join('; ')}</p>
    </output>
  );
}
