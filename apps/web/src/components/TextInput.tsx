import type { ComponentProps, KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';

export interface TextInputProps extends ComponentProps<'input'> {
  'aria-label': string;
  /** Enter di luar konversi IME. */
  onEnter?: (value: string) => void;
}

export function TextInput({ onEnter, onKeyDown, className, ...props }: TextInputProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    // Enter yang mengonfirmasi konversi IME Jepang bukan pengiriman jawaban
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) onEnter?.(event.currentTarget.value);
  };
  return (
    <input className={cn('surface-card w-full rounded-xl px-4 py-3 text-sm', className)} onKeyDown={handleKeyDown} {...props} />
  );
}
