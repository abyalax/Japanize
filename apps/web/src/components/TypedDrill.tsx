import { WEB_TEXT } from '@japanize/i18n';
import { useState } from 'react';
import { useMessages, useT, useWebUi } from '@/lib/i18n';
import { AnswerInput } from './AnswerInput';
import { Button } from './Button';
import { Card, SoftTile } from './Card';
import { BigPrompt, ProgressBar } from './Practice';
import { SessionGuard } from './SessionGuard';

export interface DrillItem {
  prompt: string;
  /** jawaban yang ditampilkan setelah dinilai */
  answer: string;
  check: (typed: string) => boolean;
}

export interface TypedDrillProps {
  items: readonly DrillItem[];
  note: string;
  label: string;
  onAgain: () => void;
  exitLabel: string;
  onExit: () => void;
}

/** Latihan ketik singkat: satu huruf, satu jawaban, lalu ringkasan. Tidak disimpan. */
export function TypedDrill({ items, note, label, onAgain, exitLabel, onExit }: TypedDrillProps) {
  const t = useT();
  const ui = useWebUi();
  const text = useMessages(WEB_TEXT);
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState('');
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [missed, setMissed] = useState<DrillItem[]>([]);
  const current = items[index];

  if (!current) {
    const correct = items.length - missed.length;
    return (
      <Card className="space-y-6 p-6 text-center">
        <h2 className="text-2xl font-bold text-primary">{text.sessionComplete}</h2>
        <div className="grid grid-cols-2 gap-3">
          <SoftTile label={ui.correct} value={`${correct} / ${items.length}`} />
          <SoftTile label={ui.accuracy} value={`${items.length ? Math.round((correct / items.length) * 100) : 0}%`} />
        </div>
        {missed.length > 0 && (
          <ul aria-label={ui.missed} className="space-y-2 text-left">
            {missed.map((item) => (
              <li key={item.prompt} className="surface-soft flex items-center justify-between gap-3 rounded-xl p-3">
                <span className="font-jp text-xl" lang="ja">
                  {item.prompt}
                </span>
                <span className="text-xs text-muted-foreground">{item.answer}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="space-y-3">
          <Button onClick={onAgain}>{text.practiceAgain}</Button>
          <Button variant="secondary" onClick={onExit}>
            {exitLabel}
          </Button>
        </div>
      </Card>
    );
  }

  // satu form untuk menilai lalu lanjut, supaya cukup menekan Enter
  const advance = () => {
    if (verdict === null) {
      if (!value.trim()) return;
      const ok = current.check(value);
      setVerdict(ok);
      if (!ok) setMissed((previous) => [...previous, current]);
      return;
    }
    setVerdict(null);
    setValue('');
    setIndex(index + 1);
  };

  return (
    <>
      <ProgressBar label={ui.sessionProgress} value={index + 1} max={items.length} />
      <Card>
        <BigPrompt prompt={current.prompt} note={note} />
        <AnswerInput
          aria-label={label}
          placeholder={label}
          readOnly={verdict !== null}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onEnter={advance}
        />
        {verdict !== null && (
          <output
            className={
              verdict
                ? 'block rounded-xl border border-success-border bg-success-bg p-4 text-sm text-success'
                : 'block rounded-xl border border-error-border bg-error-bg p-4 text-sm text-error'
            }
          >
            {verdict ? t('correctExclaim') : t('notQuiteAnswer', { answer: current.answer })}
          </output>
        )}
        <Button onClick={advance} disabled={verdict === null && !value.trim()}>
          {verdict === null ? t('check') : index + 1 === items.length ? t('seeResults') : t('next')}
        </Button>
      </Card>
      <SessionGuard active />
    </>
  );
}
