import { SETTINGS_TEXT } from '@japanize/i18n';
import { useState } from 'react';
import { Button, IconButton } from '@/components/Button';
import { Card, ListRow, SectionHeading, SoftTile } from '@/components/Card';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ICON_NAMES } from '@/components/icons';
import { PillGroup } from '@/components/PillGroup';
import { AnswerButton, BigPrompt, CategoryCard, CharGrid, ProgressBar } from '@/components/Practice';
import { EmptyState, ErrorState, LoadingRows } from '@/components/States';
import { TextInput } from '@/components/TextInput';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Toggle } from '@/components/Toggle';
import { useMessages } from '@/lib/i18n';

const KANA = ['a', 'i', 'u', 'e', 'o'].map((reading, i) => ({ reading, char: 'あいうえお'[i] as string }));
const noop = () => {};

/** Galeri semua varian, hanya ada di mode dev (/dev/components). */
export function ComponentsPage() {
  const settingsText = useMessages(SETTINGS_TEXT);
  const [pill, setPill] = useState('all');
  const [checked, setChecked] = useState(true);
  const [category, setCategory] = useState('hiragana');
  const [dialog, setDialog] = useState(false);
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <SectionHeading title="Components" subtitle="Every variant, in light and dark." />
      <ThemeToggle />
      <Button>Primary</Button>
      <Button disabled>Primary disabled</Button>
      <Button variant="secondary" onClick={() => setDialog(true)}>
        Secondary (open dialog)
      </Button>
      <div className="flex flex-wrap gap-2">
        {ICON_NAMES.map((name) => (
          <IconButton key={name} icon={name} label={name} />
        ))}
      </div>
      <TextInput aria-label="Filter words" placeholder="Filter words" />
      <PillGroup
        label="Lessons"
        value={pill}
        onChange={setPill}
        options={[
          { value: 'all', label: 'All' },
          { value: '1', label: 'Lesson 1' },
          { value: '2', label: 'Lesson 2' },
        ]}
      />
      <Toggle label={settingsText.shuffle} checked={checked} onChange={setChecked} />
      <Card>
        <SectionHeading title="Card" subtitle="With soft tiles" />
        <div className="grid grid-cols-3 gap-3">
          <SoftTile label="Answers" value={248} />
          <SoftTile label="Accuracy" value="76%" />
          <SoftTile label="Weak" value={9} />
        </div>
        <ProgressBar label="Session" value={1} max={5} />
      </Card>
      <ListRow title="図書館" subtitle="perpustakaan" trailing="L2" />
      <BigPrompt prompt="あ" note="a" />
      <CharGrid items={KANA} />
      <AnswerButton number={1}>idle</AnswerButton>
      <AnswerButton number={2} state="correct">
        correct
      </AnswerButton>
      <AnswerButton number={3} state="incorrect">
        incorrect
      </AnswerButton>
      <AnswerButton number={4} state="dimmed">
        dimmed
      </AnswerButton>
      {['hiragana', 'katakana'].map((id) => (
        <CategoryCard
          key={id}
          glyph={id === 'hiragana' ? 'あ' : 'ア'}
          title={id}
          description="Phonetic syllabary."
          selected={category === id}
          onClick={() => setCategory(id)}
        />
      ))}
      <EmptyState message="No weak words yet" actionLabel="Start quiz" onAction={noop} />
      <LoadingRows count={2} />
      <ErrorState message="Could not load words." onRetry={noop} />
      {dialog && (
        <ConfirmDialog
          title="Leave this session?"
          message="Your progress in this session will end."
          cancelLabel="Keep practicing"
          confirmLabel="Leave"
          onCancel={() => setDialog(false)}
          onConfirm={() => setDialog(false)}
        />
      )}
    </div>
  );
}
