import { useId, useState } from 'react';
import { Button } from '@/components/Button';
import { TextInput } from '@/components/TextInput';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useT, useWebUi } from '@/lib/i18n';
import { useWordForm, type WordFormOptions } from '../hooks/useWordForm';

export interface WordSheetProps extends WordFormOptions {
  onClose: () => void;
}

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onEnter: () => void;
  lang?: string;
  inputMode?: 'numeric';
  disabled?: boolean;
}

function Field({ label, onChange, ...props }: FieldProps) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-primary">
        {label}
      </label>
      <TextInput id={id} aria-label={label} autoComplete="off" onChange={(event) => onChange(event.target.value)} {...props} />
    </div>
  );
}

/** Bottom sheet tambah / edit kata buatan sendiri. Pasang hanya saat terbuka supaya form mulai bersih. */
export function WordSheet({ onClose, ...options }: WordSheetProps) {
  const t = useT();
  const ui = useWebUi();
  const form = useWordForm(options);
  const [confirming, setConfirming] = useState(false);
  const editing = options.record !== undefined;

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[90dvh] max-w-md space-y-4 overflow-y-auto rounded-t-2xl border-t border-border bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
      >
        <SheetTitle className="text-lg font-bold text-primary">{editing ? t('editWordTitle') : t('addWordTitle')}</SheetTitle>
        <Field label={ui.japanese} lang="ja" value={form.ja} onChange={form.setJa} onEnter={form.save} />
        <Field label={ui.meaning} lang="id" value={form.idn} onChange={form.setIdn} onEnter={form.save} />
        <Field
          label={ui.lesson}
          inputMode="numeric"
          value={form.lesson}
          onChange={form.setLesson}
          onEnter={form.save}
          disabled={editing}
        />
        {form.error && (
          <p role="alert" className="text-xs text-error">
            {form.error}
          </p>
        )}
        <div className="space-y-2">
          <Button onClick={form.save} disabled={!form.valid || form.busy}>
            {t('saveWord')}
          </Button>
          {editing &&
            (confirming ? (
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setConfirming(false)}>
                  {t('keepIt')}
                </Button>
                <Button
                  variant="secondary"
                  className="border-error-border bg-error-bg text-error"
                  onClick={form.remove}
                  disabled={form.busy}
                >
                  {t('confirmDelete')}
                </Button>
              </div>
            ) : (
              <Button variant="secondary" onClick={() => setConfirming(true)}>
                {t('deleteWord')}
              </Button>
            ))}
          <Button variant="secondary" onClick={onClose}>
            {t('cancel')}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
