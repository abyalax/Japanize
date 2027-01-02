import type { LISTENING_TEXT } from '@japanize/i18n';
import { Card } from '@/components/Card';

const FOLDER = { webkitdirectory: '' };

export interface ListeningPickerProps {
  text: (typeof LISTENING_TEXT)['en'];
  /** true when the picked files hold no recognised track */
  empty: boolean;
  onPick: (list: FileList | null) => void;
}

export function ListeningPicker({ text, empty, onPick }: ListeningPickerProps) {
  return (
    <>
      <p className="text-sm text-muted-foreground">{text.intro}</p>
      <Card>
        <label className="block text-sm font-semibold">
          {text.folder}
          <input type="file" {...FOLDER} className="mt-1 block w-full text-xs" onChange={(e) => onPick(e.target.files)} />
        </label>
        <label className="block text-sm font-semibold">
          {text.files}
          <input
            type="file"
            multiple
            accept="audio/*,.json,.txt"
            className="mt-1 block w-full text-xs"
            onChange={(e) => onPick(e.target.files)}
          />
        </label>
        {empty && (
          <p role="alert" className="text-xs text-error">
            {text.noTracks}
          </p>
        )}
      </Card>
    </>
  );
}
