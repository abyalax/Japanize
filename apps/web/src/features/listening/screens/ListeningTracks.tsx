import type { useListening } from '@japanize/hooks';
import type { LISTENING_TEXT } from '@japanize/i18n';
import { type ListeningProgress, summarize, type Track } from '@japanize/listening';
import { Button } from '@/components/Button';
import { Card, ListRow } from '@/components/Card';
import { PillGroup } from '@/components/PillGroup';

const SPEEDS = ['0.75', '1', '1.25'].map((value) => ({ value, label: `${value}×` }));

export interface ListeningTracksProps {
  text: (typeof LISTENING_TEXT)['en'];
  name: (track: Track) => string;
  tracks: readonly Track[];
  lessons: readonly number[];
  lesson: number | undefined;
  onLesson: (lesson: number | undefined) => void;
  speed: string;
  onSpeed: (speed: string) => void;
  progress: ListeningProgress;
  player: ReturnType<typeof useListening>;
  onRemove: () => void;
}

/** Filter, playback options and the track list. */
export function ListeningTracks(props: ListeningTracksProps) {
  const { text, name, tracks, lessons, lesson, onLesson, speed, onSpeed, progress, player, onRemove } = props;
  const { heard, total } = summarize(tracks, progress);

  return (
    <>
      <Card>
        <label className="flex items-center justify-between gap-3 text-sm font-semibold">
          {text.lesson}
          <select
            className="pill-btn rounded-xl px-4 py-2 text-xs"
            value={lesson ?? ''}
            onChange={(e) => onLesson(Number(e.target.value) || undefined)}
          >
            <option value="">{text.all}</option>
            {lessons.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PillGroup label={text.speed} options={SPEEDS} value={speed} onChange={onSpeed} />
          <button type="button" className="pill-btn rounded-xl px-4 py-2 text-xs" onClick={player.cycleRepeat}>
            {text.repeat}: {{ off: text.repeatOff, one: text.repeatOne, all: text.repeatAll }[player.repeat]}
          </button>
        </div>
        <div className="space-y-2">
          <progress className="h-1.5 w-full accent-primary" value={heard} max={total || 1} />
          <p className="text-xs text-muted-foreground">
            {heard}/{total} {text.tracksHeard}
          </p>
        </div>
      </Card>
      <ul className="space-y-2">
        {tracks.map((t) => (
          <li key={t.id}>
            <ListRow
              title={name(t)}
              subtitle={t.lesson ? `${text.lesson} ${t.lesson}` : text.noLesson}
              trailing={player.current?.id === t.id ? text.playing : progress[t.id] ? `${progress[t.id].plays}×` : ''}
              onClick={() => player.play(t.id)}
            />
          </li>
        ))}
      </ul>
      <Button variant="secondary" onClick={onRemove}>
        {text.remove}
      </Button>
    </>
  );
}
