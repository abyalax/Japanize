/** shadcn Sheet (registry v3, new-york), dipangkas: panel dari kiri atau bawah. */
import * as Dialog from '@radix-ui/react-dialog';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const Sheet = Dialog.Root;
export const SheetTitle = Dialog.Title;

const SIDES = {
  left: 'inset-y-0 left-0 h-full data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left',
  bottom: 'inset-x-0 bottom-0 data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom',
};

export interface SheetContentProps extends ComponentProps<typeof Dialog.Content> {
  side?: keyof typeof SIDES;
}

export function SheetContent({ side = 'left', className, children, ...props }: SheetContentProps) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-[rgba(44,42,41,.4)] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:!animate-none" />
      <Dialog.Content
        aria-describedby={undefined}
        className={cn(
          'fixed z-50 data-[state=closed]:animate-out data-[state=open]:animate-in motion-reduce:!animate-none',
          SIDES[side],
          className,
        )}
        {...props}
      >
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  );
}
