import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { Icon, type IconName } from './icons';

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: 'primary' | 'secondary';
}

export function Button({ variant = 'primary', className, type = 'button', ...props }: ButtonProps) {
  return (
    <button type={type} className={cn(`btn-${variant} w-full rounded-xl py-3 text-sm font-semibold`, className)} {...props} />
  );
}

export interface IconButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  icon: IconName;
  label: string;
}

export function IconButton({ icon, label, className, type = 'button', ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn('btn-secondary flex h-11 w-11 items-center justify-center rounded-xl', className)}
      {...props}
    >
      <Icon name={icon} />
    </button>
  );
}
