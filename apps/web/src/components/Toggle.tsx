import { cn } from '@/lib/utils';

export interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Toggle({ label, checked, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn('toggle-track shrink-0 after:absolute after:-inset-x-px after:-inset-y-3', checked && 'active')}
    >
      <span className="toggle-thumb" />
    </button>
  );
}
