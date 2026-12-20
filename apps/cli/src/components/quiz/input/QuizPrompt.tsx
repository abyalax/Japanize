import { AnchoredPrompt } from '../../AnchoredPrompt';

export function QuizPrompt({
  label,
  value,
  onChange,
  onSubmit,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit: (v: string) => void;
}): React.JSX.Element {
  return (
    <AnchoredPrompt
      prefix={`${label} \u276F `}
      value={value}
      onChange={onChange}
      onSubmit={onSubmit}
      statusBarOnly
      trailingLines={2}
    />
  );
}
