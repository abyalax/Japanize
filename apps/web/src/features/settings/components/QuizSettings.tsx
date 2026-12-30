import type { Direction, Mode, Settings } from '@japanize/shared';
import type { ReactNode } from 'react';
import { Card, SectionHeading } from '@/components/Card';
import { PillGroup, type PillOption } from '@/components/PillGroup';
import { lengthChoices } from '@/lib/sessionLength';

const DIRECTIONS: readonly PillOption<Direction>[] = [
  { value: 'id-ja', label: 'ID → JA' },
  { value: 'ja-id', label: 'JA → ID' },
  { value: 'mixed', label: 'Mixed' },
];
const MODES: readonly PillOption<Mode>[] = [
  { value: 'type', label: 'Type' },
  { value: 'choice', label: 'Choice' },
  { value: 'flash', label: 'Flashcard' },
];
const LENGTHS = [5, 10, 20, 0];
const CHOICES = [3, 4, 5];

const numberOptions = (values: readonly number[]) =>
  values.map((value) => ({ value: String(value), label: value === 0 ? 'All' : String(value) }));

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
  const lessonOptions = [
    { value: 'all', label: 'All' },
    ...lessons.map((number) => ({ value: String(number), label: String(number) })),
  ];
  return (
    <Card>
      <Field title="Quiz direction">
        <PillGroup
          label="Quiz direction"
          options={DIRECTIONS}
          value={settings.direction}
          onChange={(direction) => onChange({ direction })}
        />
      </Field>
      <Field title="Answer mode">
        <PillGroup label="Answer mode" options={MODES} value={settings.mode} onChange={(mode) => onChange({ mode })} />
      </Field>
      <Field title="Lessons">
        <PillGroup
          label="Lessons"
          options={lessonOptions}
          value={settings.lessons}
          onChange={(value) => onChange({ lessons: value })}
        />
      </Field>
      <Field title="Questions per session">
        <PillGroup
          label="Questions per session"
          options={numberOptions(lengthChoices(LENGTHS, settings.count))}
          value={String(settings.count)}
          onChange={(value) => onChange({ count: Number(value) })}
        />
      </Field>
      <Field title="Choices per question">
        <PillGroup
          label="Choices per question"
          options={numberOptions(CHOICES)}
          value={String(settings.choices)}
          onChange={(value) => onChange({ choices: Number(value) })}
        />
      </Field>
    </Card>
  );
}
