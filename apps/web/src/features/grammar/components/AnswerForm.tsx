import { useState } from 'react';
import { AnswerInput } from '@/components/AnswerInput';
import { Button } from '@/components/Button';
import { useT } from '@/lib/i18n';

export interface AnswerFormProps {
  label: string;
  lang: 'ja' | 'id';
  answered: boolean;
  onSubmit: (text: string) => void;
  onSkip: () => void;
}

/** Beri `key` per soal supaya isiannya kosong lagi. */
export function AnswerForm({ label, lang, answered, onSubmit, onSkip }: AnswerFormProps) {
  const t = useT();
  const [value, setValue] = useState('');
  const submit = () => {
    if (!answered && value.trim()) onSubmit(value);
  };

  return (
    <div className="space-y-3">
      <AnswerInput
        aria-label={label}
        placeholder={label}
        lang={lang}
        readOnly={answered}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onEnter={submit}
      />
      {!answered && (
        <>
          <Button onClick={submit} disabled={!value.trim()}>
            {t('checkAnswer')}
          </Button>
          <Button variant="secondary" onClick={onSkip}>
            {t('skip')}
          </Button>
        </>
      )}
    </div>
  );
}
