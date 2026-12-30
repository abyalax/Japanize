import { type ChangeEvent, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Card, SectionHeading } from '@/components/Card';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { cn } from '@/lib/utils';
import { useDeckData } from '../hooks/useDeckData';

export function DataSettings({ customDeck, onDeckChanged }: { customDeck: boolean; onDeckChanged: () => void }) {
  const { notice, busy, importFile, restore, exportProgress } = useDeckData(onDeckChanged);
  const [pending, setPending] = useState<File | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    setPending(event.target.files?.[0] ?? null);
    // file yang sama boleh dipilih lagi setelah diperbaiki
    event.target.value = '';
  };

  return (
    <Card>
      <SectionHeading title="Data" subtitle="Your words and progress stay in this browser." />
      <input ref={input} type="file" accept=".csv,text/csv" aria-label="Deck file" className="hidden" onChange={pick} />
      <Button variant="secondary" disabled={busy} onClick={() => input.current?.click()}>
        Import deck
      </Button>
      <Button variant="secondary" disabled={busy} onClick={() => void exportProgress()}>
        Export progress
      </Button>
      {customDeck && (
        <Button variant="secondary" disabled={busy} onClick={() => void restore()}>
          Restore built-in words
        </Button>
      )}
      {notice && (
        <p
          role={notice.tone === 'error' ? 'alert' : 'status'}
          className={cn('text-sm', notice.tone === 'error' ? 'text-error' : 'text-success')}
        >
          {notice.text}
        </p>
      )}
      {pending && (
        <ConfirmDialog
          title="Replace lesson words?"
          message={`The words in ${pending.name} will replace the current lesson words. Words you added and your progress are kept.`}
          confirmLabel="Import"
          cancelLabel="Cancel"
          onCancel={() => setPending(null)}
          onConfirm={() => {
            setPending(null);
            void importFile(pending);
          }}
        />
      )}
    </Card>
  );
}
