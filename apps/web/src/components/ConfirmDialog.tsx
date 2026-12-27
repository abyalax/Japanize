import { type KeyboardEvent, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './Button';
import { Card } from './Card';

export interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Dialog modal: fokus awal di tombol batal, Tab terkurung, Esc membatalkan. */
export function ConfirmDialog({ title, message, confirmLabel, cancelLabel, onConfirm, onCancel }: ConfirmDialogProps) {
  const titleId = useId();
  const messageId = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const opener = document.activeElement;
    panel.current?.querySelector('button')?.focus();
    return () => {
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onCancel();
    if (event.key !== 'Tab') return;
    const buttons = [...(panel.current?.querySelectorAll('button') ?? [])];
    const step = event.shiftKey ? -1 : 1;
    const next = (buttons.indexOf(document.activeElement as HTMLButtonElement) + step + buttons.length) % buttons.length;
    event.preventDefault();
    buttons[next]?.focus();
  };

  // portal: margin induk (mis. space-y-4) tidak boleh menggeser overlay
  return createPortal(
    <div data-testid="dialog-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* hitam di kedua theme: warna token `ink` jadi terang saat dark */}
      <div className="absolute inset-0 bg-black opacity-50" aria-hidden="true" />
      <div
        ref={panel}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        onKeyDown={handleKeyDown}
        className="relative w-full max-w-xs"
      >
        <Card>
          <h2 id={titleId} className="text-lg font-bold text-primary">
            {title}
          </h2>
          <p id={messageId} className="text-sm text-muted-foreground">
            {message}
          </p>
          <div className="space-y-2">
            <Button onClick={onCancel}>{cancelLabel}</Button>
            <Button variant="secondary" onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        </Card>
      </div>
    </div>,
    document.body,
  );
}
