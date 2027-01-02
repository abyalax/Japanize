import { createSession, currentTrack, type Repeat, reduce, type Track } from '@japanize/listening';
import { useEffect, useRef, useState } from 'react';

/** Diimplementasikan host: proses pemutar (CLI) atau HTMLAudioElement (web). */
export interface ListeningAudio {
  play(track: Track, events: { onEnded: () => void; onError: (message: string) => void }): void;
  /** tidak boleh memicu onEnded */
  stop(): void;
}

const REPEATS: readonly Repeat[] = ['off', 'one', 'all'];

/** Antrean putar bersama CLI dan web. `tracks` harus di-memo oleh pemanggil. */
export function useListening(tracks: readonly Track[], audio: ListeningAudio, onCompleted: (id: string) => void) {
  const [session, setSession] = useState(() => createSession(tracks));
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const completed = useRef(onCompleted);
  completed.current = onCompleted;

  if (session.queue !== tracks) {
    setSession(createSession(tracks, session.repeat));
    setPlaying(false);
  }

  const track = playing ? currentTrack(session) : null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: playId juga memicu putar ulang trek yang sama
  useEffect(() => {
    if (!track) return;
    let live = true;
    setError(null);
    audio.play(track, {
      onEnded: () => {
        if (!live) return;
        live = false;
        completed.current(track.id);
        setSession((s) => reduce(s, { type: 'ended' }));
      },
      onError: (message) => {
        if (!live) return;
        setError(message);
        setPlaying(false);
      },
    });
    return () => {
      live = false;
      audio.stop();
    };
  }, [track, session.playId, audio]);

  useEffect(() => {
    if (session.finished) setPlaying(false);
  }, [session.finished]);

  const start = (action: { type: 'next' } | { type: 'prev' } | { type: 'jump'; id: string }) => {
    setSession((s) => reduce(s, action));
    setPlaying(true);
  };

  return {
    current: track,
    repeat: session.repeat,
    error,
    play: (id: string) => start({ type: 'jump', id }),
    next: () => start({ type: 'next' }),
    prev: () => start({ type: 'prev' }),
    stop: () => setPlaying(false),
    cycleRepeat: () =>
      setSession((s) => reduce(s, { type: 'repeat', repeat: REPEATS[(REPEATS.indexOf(s.repeat) + 1) % REPEATS.length] })),
  };
}
