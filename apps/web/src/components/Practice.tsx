import type { ReactNode } from 'react';
import { useT } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export function ProgressBar({ label, value, max }: { label: string; value: number; max: number }) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className="progress-track h-2"
    >
      <div className="progress-fill" style={{ width: `${percent}%` }} />
    </div>
  );
}

/** Prompt Jepang pendek tampil besar (artboard `Quiz`); frasa panjang diperkecil agar tidak memakan layar. */
const SHORT_PROMPT = 6;

export function BigPrompt({ prompt, note, lang = 'ja' }: { prompt: string; note?: string; lang?: 'ja' | 'id' }) {
  const size = lang === 'ja' && [...prompt].length <= SHORT_PROMPT ? 'text-5xl' : 'text-3xl';
  return (
    <div className="space-y-2.5 break-words py-6 text-center">
      <p className={cn('font-jp font-semibold leading-tight text-primary', size)} lang={lang}>
        {prompt}
      </p>
      {note && <p className="text-sm font-medium text-muted-foreground">{note}</p>}
    </div>
  );
}

export function CharGrid({ items }: { items: readonly { char: string; reading: string }[] }) {
  return (
    <ul className="grid grid-cols-5 gap-2">
      {items.map((item) => (
        <li key={item.char} className="surface-card rounded-xl py-2 text-center">
          <p className="font-jp text-2xl text-primary" lang="ja">
            {item.char}
          </p>
          <p className="break-words px-0.5 text-xs text-muted-foreground">{item.reading}</p>
        </li>
      ))}
    </ul>
  );
}

export type AnswerState = 'idle' | 'correct' | 'incorrect' | 'dimmed';

/** Teks hasil, supaya benar/salah tidak hanya dibedakan lewat warna. */

export interface AnswerButtonProps {
  number: number;
  children: ReactNode;
  state?: AnswerState;
  onClick?: () => void;
}

export function AnswerButton({ number, children, state = 'idle', onClick }: AnswerButtonProps) {
  const t = useT();
  return (
    <button
      type="button"
      disabled={state !== 'idle'}
      onClick={onClick}
      className={cn(
        'answer-btn flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium',
        state !== 'idle' && state,
      )}
    >
      <span className="surface-soft flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-semibold text-muted-foreground">
        {number}
      </span>
      <span className="min-w-0 flex-1 break-words">{children}</span>
      {(state === 'correct' || state === 'incorrect') && (
        <span className="text-xs font-semibold">{t(state === 'correct' ? 'verdictCorrect' : 'verdictIncorrect')}</span>
      )}
    </button>
  );
}

export interface CategoryCardProps {
  glyph: string;
  title: string;
  description: string;
  selected?: boolean;
  onClick?: () => void;
}

export function CategoryCard({ glyph, title, description, selected = false, onClick }: CategoryCardProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn('category-card flex w-full items-center gap-4 rounded-xl p-4 text-left', selected && 'selected')}
    >
      <span className="surface-soft flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-jp text-xl font-semibold text-primary">
        {glyph}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-primary">{title}</span>
        <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{description}</span>
      </span>
    </button>
  );
}
