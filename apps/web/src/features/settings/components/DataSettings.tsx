import { fill, SETTINGS_TEXT } from '@japanize/i18n';
import { type ChangeEvent, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Card, SectionHeading } from '@/components/Card';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useMessages } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDeckData } from '../hooks/useDeckData';

export function DataSettings({ customDeck, onDeckChanged }: { customDeck: boolean; onDeckChanged: () => void }) {
  const text = useMessages(SETTINGS_TEXT);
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
      <SectionHeading title={text.data} subtitle={text.dataHint} />
      <input ref={input} type="file" accept=".csv,text/csv" aria-label={text.deckFile} className="hidden" onChange={pick} />
      <Button variant="secondary" disabled={busy} onClick={() => input.current?.click()}>
        {text.importDeck}
      </Button>
      <Button variant="secondary" disabled={busy} onClick={() => void exportProgress()}>
        {text.exportProgress}
      </Button>
      {customDeck && (
        <Button variant="secondary" disabled={busy} onClick={() => void restore()}>
          {text.restoreBuiltIn}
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
          title={text.replaceTitle}
          message={fill(text.replaceMessage, { file: pending.name })}
          confirmLabel={text.importConfirm}
          cancelLabel={text.cancel}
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
