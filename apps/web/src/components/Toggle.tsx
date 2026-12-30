import { cn } from '@/lib/utils';

export interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function Toggle({ label, checked, onChange, disabled }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'toggle-track shrink-0 after:absolute after:-inset-x-0.5 after:-inset-y-[11px] disabled:pointer-events-none disabled:opacity-50',
        checked && 'active',
      )}
    >
      <span className="toggle-thumb" />
    </button>
  );
}
