import { AnchoredPrompt } from '../../../../components/ui/AnchoredPrompt';
import { isPaletteKey } from '.';

export function QuizPrompt({
  label,
  value,
  onChange,
  onSubmit,
  active,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit: (v: string) => void;
  active: boolean;
}): React.JSX.Element {
  return (
    <AnchoredPrompt
      prefix={`${label} \u276F `}
      value={value}
      onChange={(next) => {
        if (!isPaletteKey(value, next)) onChange(next);
      }}
      focus={active}
      onSubmit={onSubmit}
    />
  );
}
