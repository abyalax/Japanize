import { kana } from '@japanize/core';
import type { GrammarGrade } from '@japanize/grammar';
import type { WebStringKey } from '@japanize/i18n';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/Button';
import { type T, useT, useWebUi } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const TITLE_KEY = {
  correct: 'correctExclaim',
  close: 'almost',
  wrong: 'notQuite',
  skipped: 'skippedDot',
} as const satisfies Record<GrammarGrade['verdict'], WebStringKey>;

/** Pesan dari engine berbahasa Indonesia; teks UI mengikuti locale, jadi disusun dari jenis kesalahan. */
function detail({ mistakeKind }: GrammarGrade, formula: string | undefined, t: T): string | null {
  if (mistakeKind === 'typo') return t('checkSpelling');
  if (mistakeKind === 'vocabulary') return t('wordsNoMatch');
  if ((mistakeKind === 'order' || mistakeKind === 'pattern') && formula) return t('formulaLabel', { formula });
  return null;
}

const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/u;

/** Hanya untuk jawaban Jepang yang dinilai belum benar; kunci berbahasa Indonesia tidak disorot. */
function compare({ verdict, given, expected }: GrammarGrade) {
  if (verdict === 'correct' || verdict === 'skipped' || !KANA.test(expected)) return null;
  return kana.diffJa(given, expected);
}

/** Garis bawah dan tebal, supaya bedanya terlihat tanpa mengandalkan warna. */
function Compared({ label, parts }: { label: string; parts: readonly kana.DiffPart[] }) {
  return (
    <span className="block text-xs">
      {label}:{' '}
      <span className="font-jp text-lg" lang="ja">
        {parts.map((part, index) =>
          part.differs ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: potongan statis, tidak pernah berubah urutan
            <mark key={index} className="rounded-sm bg-surface font-bold text-error underline decoration-2 underline-offset-4">
              {part.text}
            </mark>
          ) : (
            part.text
          ),
        )}
      </span>
    </span>
  );
}

export interface GrammarFeedbackProps {
  grade: GrammarGrade;
  formula?: string;
  last: boolean;
  onNext: () => void;
}

export function GrammarFeedback({ grade, formula, last, onNext }: GrammarFeedbackProps) {
  const t = useT();
  const ui = useWebUi();
  const ok = grade.verdict === 'correct';
  const note = detail(grade, formula, t);
  const diff = compare(grade);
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
        <span className="block text-sm font-semibold">{t(TITLE_KEY[grade.verdict])}</span>
        {diff ? (
          <>
            <Compared label={ui.yourAnswer} parts={diff.given} />
            <Compared label={ui.answer} parts={diff.expected} />
          </>
        ) : (
          <span className="block text-xs">
            {t('answerLabel')}: <span className="font-jp">{grade.expected}</span>
          </span>
        )}
        {note && <span className="block text-xs">{note}</span>}
      </output>
      <div ref={next}>
        <Button onClick={onNext}>{last ? t('seeResults') : t('next')}</Button>
      </div>
    </div>
  );
}
