import { type ListeningAudio, useListening } from '@japanize/hooks';
import { LISTENING_TEXT } from '@japanize/i18n';
import { filterTracks, type ListeningProgress, summarize, type Track } from '@japanize/listening';
import { useRouteParams } from '@japanize/router';
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Card, ListRow } from '@/components/Card';
import { useRepositories } from '@/data/context';
import { forgetListeningFiles, type ListeningFiles, pickedListening, readListeningFiles } from '@/data/listeningFiles';
import { keepListeningFiles, keptListeningFiles } from '@/data/listeningStore';
import { useLocale, useMessages, useWebUi } from '@/lib/i18n';

const SPEEDS = [0.75, 1, 1.25];
const FOLDER = { webkitdirectory: '' };

function elementAudio(
  element: RefObject<HTMLAudioElement | null>,
  files: () => ListeningFiles | null,
  text: () => { notFound: string; notPlayable: string },
): ListeningAudio {
  let url: string | null = null;
  const stop = () => {
    const player = element.current;
    if (player) {
      player.onended = null;
      player.onerror = null;
      player.pause();
      player.removeAttribute('src');
    }
    if (url) URL.revokeObjectURL(url);
    url = null;
  };
  return {
    stop,
    play(track, { onEnded, onError }) {
      stop();
      const player = element.current;
      const file = files()?.audio.get(track.file);
      if (!player || !file) return onError(`${text().notFound}: ${track.file}`);
      url = URL.createObjectURL(file);
      player.src = url;
      player.onended = onEnded;
      player.onerror = () => onError(`${text().notPlayable}: ${track.file}`);
      player.play()?.catch((error: unknown) => {
        // AbortError: diganti trek lain; NotAllowedError: pengguna masih bisa menekan tombol putar bawaan
        if (error instanceof Error && !['AbortError', 'NotAllowedError'].includes(error.name)) onError(error.message);
      });
    },
  };
}

export function Listening() {
  const ui = useWebUi();
  const text = useMessages(LISTENING_TEXT);
  const locale = useLocale();
  const textRef = useRef(text);
  textRef.current = text;
  const name = (t: Track) => `${String(t.number).padStart(3, '0')} · ${t.title?.[locale] ?? t.title?.ja ?? t.id}`;
  const load = useRepositories();
  const [library, setLibrary] = useState(pickedListening);
  const [lesson, setLesson] = useState(useRouteParams('listening')?.lesson);
  const [progress, setProgress] = useState<ListeningProgress>({});
  const [speed, setSpeed] = useState(1);
  const [showText, setShowText] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const element = useRef<HTMLAudioElement>(null);
  const audio = useMemo(() => elementAudio(element, pickedListening, () => textRef.current), []);
  const tracks = useMemo(() => filterTracks(library?.tracks ?? [], { lesson }), [library, lesson]);
  const pickedProgress = async () => (await load()).listening.progress();

  const report = (error: unknown) => {
    console.error(error);
    setFailure(error instanceof Error ? error.message : textRef.current.failed);
  };
  const player = useListening(tracks, audio, (id) => {
    load()
      .then((repositories) => repositories.listening.record(id))
      .then(pickedProgress)
      .then(setProgress)
      .catch(report);
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: cukup sekali saat dibuka
  useEffect(() => {
    pickedProgress().then(setProgress, report);
    if (pickedListening()) return;
    keptListeningFiles()
      .then(async (files) => {
        // a folder picked while this was loading wins
        if (files.length > 0 && !pickedListening()) setLibrary(await readListeningFiles(files));
      })
      .catch(report);
  }, []);
  useEffect(() => {
    if (element.current) element.current.playbackRate = element.current.defaultPlaybackRate = speed;
  }, [speed]);
  const pick = (list: FileList | null) => {
    if (!list?.length) return;
    setFailure(null);
    readListeningFiles([...list])
      .then(async (next) => {
        setLibrary(next);
        await (await load()).listening.saveIndex(next.tracks);
        if (next.tracks.length === 0) return;
        await keepListeningFiles([...list]).catch((error: unknown) => {
          console.error(error);
          setFailure(textRef.current.notSaved);
        });
      })
      .catch(report);
  };

  const remove = () => {
    player.stop();
    keepListeningFiles([])
      .then(() => {
        forgetListeningFiles();
        setLibrary(null);
      })
      .catch(report);
  };

  const lessons = [...new Set(library?.tracks.flatMap((t) => (t.lesson ? [t.lesson] : [])) ?? [])].sort((a, b) => a - b);
  const { heard, total } = summarize(tracks, progress);
  const message = failure ?? player.error;

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <Card>
        <p className="text-sm text-muted-foreground">{text.intro}</p>
        <label className="block text-sm font-semibold">
          {text.folder}
          <input type="file" {...FOLDER} className="mt-1 block w-full text-xs" onChange={(e) => pick(e.target.files)} />
        </label>
        <label className="block text-sm font-semibold">
          {text.files}
          <input
            type="file"
            multiple
            accept="audio/*,.json,.txt"
            className="mt-1 block w-full text-xs"
            onChange={(e) => pick(e.target.files)}
          />
        </label>
        {library && library.tracks.length === 0 && (
          <p role="alert" className="text-xs text-error">
            {text.noTracks}
          </p>
        )}
      </Card>
      {message && (
        <p role="alert" className="text-xs text-error">
          {message}
        </p>
      )}
      {/* selalu dirender: elemen ini yang memutar */}
      <div className={player.current ? 'space-y-2' : 'hidden'}>
        <p className="text-sm font-semibold">{player.current && name(player.current)}</p>
        <audio ref={element} controls className="w-full">
          <track
            kind="captions"
            label={ui.transcript}
            src={`data:text/vtt;charset=utf-8,${encodeURIComponent(
              `WEBVTT\n\n00:00:00.000 --> 99:59:59.999\n${player.current?.transcript}`,
            )}`}
            default
          />
        </audio>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={player.prev}>
            {text.previous}
          </Button>
          <Button variant="secondary" onClick={player.stop}>
            {text.stop}
          </Button>
          <Button variant="secondary" onClick={player.next}>
            {text.next}
          </Button>
        </div>
        <Button variant="secondary" aria-expanded={showText} onClick={() => setShowText((value) => !value)}>
          {showText ? text.hideTranscript : text.showTranscript}
        </Button>
        {showText && (
          <div lang="ja" className="surface-soft space-y-3 whitespace-pre-line rounded-xl p-4 text-sm">
            <p>{player.current?.transcript ?? text.noTranscript}</p>
            {player.current?.reading && <p className="text-muted-foreground">{player.current.reading}</p>}
          </div>
        )}
      </div>
      {library && library.tracks.length > 0 && (
        <>
          <div className="flex flex-wrap items-end gap-3 text-sm">
            <label>
              {text.lesson}{' '}
              <select value={lesson ?? ''} onChange={(e) => setLesson(Number(e.target.value) || undefined)}>
                <option value="">{text.all}</option>
                {lessons.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {text.speed}{' '}
              <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
                {SPEEDS.map((value) => (
                  <option key={value} value={value}>
                    {value}×
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="underline" onClick={player.cycleRepeat}>
              {text.repeat}: {{ off: text.repeatOff, one: text.repeatOne, all: text.repeatAll }[player.repeat]}
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            {heard}/{total} {text.tracksHeard}
          </p>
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
          <Button variant="secondary" onClick={remove}>
            {text.remove}
          </Button>
        </>
      )}
    </div>
  );
}
