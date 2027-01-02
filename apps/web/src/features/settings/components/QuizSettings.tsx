import { SETTINGS_TEXT } from '@japanize/i18n';
import type { Direction, Mode, Settings } from '@japanize/shared';
import type { ReactNode } from 'react';
import { Card, SectionHeading } from '@/components/Card';
import { PillGroup, type PillOption } from '@/components/PillGroup';
import { useMessages } from '@/lib/i18n';
import { lengthChoices } from '@/lib/sessionLength';

const LENGTHS = [5, 10, 20, 0];
const CHOICES = [3, 4, 5];

function Field({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <SectionHeading title={title} />
      {children}
    </>
  );
}

export interface QuizSettingsProps {
  settings: Settings;
  /** nomor pelajaran yang tersedia */
  lessons: readonly number[];
  onChange: (patch: Partial<Settings>) => void;
}

export function QuizSettings({ settings, lessons, onChange }: QuizSettingsProps) {
  const text = useMessages(SETTINGS_TEXT);
  const directions: readonly PillOption<Direction>[] = [
    { value: 'meaning-ja', label: 'Arti → JA' },
    { value: 'ja-meaning', label: 'JA → Arti' },
    { value: 'mixed', label: text.mixed },
  ];
  const modes: readonly PillOption<Mode>[] = [
    { value: 'type', label: text.modeType },
    { value: 'choice', label: text.modeChoice },
    { value: 'flash', label: text.modeFlash },
  ];
  const numberOptions = (values: readonly number[]) =>
    values.map((value) => ({ value: String(value), label: value === 0 ? text.all : String(value) }));
  const lessonOptions = [
    { value: 'all', label: text.all },
    ...lessons.map((number) => ({ value: String(number), label: String(number) })),
  ];
  return (
    <Card>
      <Field title={text.quizDirection}>
        <PillGroup
          label={text.quizDirection}
          options={directions}
          value={settings.direction}
          onChange={(direction) => onChange({ direction })}
        />
      </Field>
      <Field title={text.answerMode}>
        <PillGroup label={text.answerMode} options={modes} value={settings.mode} onChange={(mode) => onChange({ mode })} />
      </Field>
      <Field title={text.lessons}>
        <PillGroup
          label={text.lessons}
          options={lessonOptions}
          value={settings.lessons}
          onChange={(value) => onChange({ lessons: value })}
        />
      </Field>
      <Field title={text.questionsPerSession}>
        <PillGroup
          label={text.questionsPerSession}
          options={numberOptions(lengthChoices(LENGTHS, settings.count))}
          value={String(settings.count)}
          onChange={(value) => onChange({ count: Number(value) })}
        />
      </Field>
      <Field title={text.choicesPerQuestion}>
        <PillGroup
          label={text.choicesPerQuestion}
          options={numberOptions(CHOICES)}
          value={String(settings.choices)}
          onChange={(value) => onChange({ choices: Number(value) })}
        />
      </Field>
    </Card>
  );
}
