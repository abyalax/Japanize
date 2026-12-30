import { cn } from '@/lib/utils';

export interface PillOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface PillGroupProps<T extends string> {
  label: string;
  options: readonly PillOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function PillGroup<T extends string>({ label, options, value, onChange }: PillGroupProps<T>) {
  return (
    <fieldset className="flex flex-wrap gap-x-2 gap-y-3">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          disabled={option.disabled}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          // after: memperbesar area klik ke 44px tanpa mengubah tampilan
          className={cn(
            'pill-btn relative min-w-11 rounded-xl px-4 py-2 text-xs after:absolute after:inset-x-0 after:-inset-y-1.5 disabled:pointer-events-none disabled:opacity-50',
            option.value === value && 'selected',
          )}
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  );
}
