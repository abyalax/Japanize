import type { GrammarGrade } from '@japanize/grammar';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/Button';
import { cn } from '@/lib/utils';

const TITLES: Record<GrammarGrade['verdict'], string> = {
  correct: 'Correct!',
  close: 'Almost.',
  wrong: 'Not quite.',
  skipped: 'Skipped.',
};

/** Pesan dari engine berbahasa Indonesia; teks UI web berbahasa Inggris, jadi disusun dari jenis kesalahan. */
function detail({ mistakeKind }: GrammarGrade, formula: string | undefined): string | null {
  if (mistakeKind === 'typo') return 'Check your spelling.';
  if (mistakeKind === 'vocabulary') return 'Some words do not match.';
  if ((mistakeKind === 'order' || mistakeKind === 'pattern') && formula) return `Formula: ${formula}`;
  return null;
}

export interface GrammarFeedbackProps {
  grade: GrammarGrade;
  formula?: string;
  last: boolean;
  onNext: () => void;
}

export function GrammarFeedback({ grade, formula, last, onNext }: GrammarFeedbackProps) {
  const ok = grade.verdict === 'correct';
  const note = detail(grade, formula);
  const next = useRef<HTMLDivElement>(null);
  // Enter berikutnya langsung lanjut
  useEffect(() => {
    next.current?.querySelector('button')?.focus();
  }, []);

  return (
    <div className="space-y-3">
      <output
        className={cn(
          'block space-y-1.5 break-words rounded-xl border p-4',
          ok ? 'border-success-border bg-success-bg text-success' : 'border-error-border bg-error-bg text-error',
        )}
      >
        <span className="block text-sm font-semibold">{TITLES[grade.verdict]}</span>
        <span className="block text-xs">
          Answer: <span className="font-jp">{grade.expected}</span>
        </span>
        {note && <span className="block text-xs">{note}</span>}
      </output>
      <div ref={next}>
        <Button onClick={onNext}>{last ? 'See Results' : 'Next'}</Button>
      </div>
    </div>
  );
}
