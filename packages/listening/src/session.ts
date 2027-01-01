import type { Track } from './types.js';

export type Repeat = 'off' | 'one' | 'all';

export interface Session {
  queue: readonly Track[];
  index: number;
  repeat: Repeat;
  finished: boolean;
  /** naik tiap kali host harus (mem)putar ulang, termasuk trek yang sama */
  playId: number;
}

export type Action =
  | { type: 'next' }
  | { type: 'prev' }
  | { type: 'ended' }
  | { type: 'jump'; id: string }
  | { type: 'repeat'; repeat: Repeat };

export function createSession(queue: readonly Track[], repeat: Repeat = 'off'): Session {
  return { queue, index: 0, repeat, finished: queue.length === 0, playId: 0 };
}

export function currentTrack(s: Session): Track | null {
  return s.finished ? null : (s.queue[s.index] ?? null);
}

const play = (s: Session, index: number): Session => ({ ...s, index, finished: false, playId: s.playId + 1 });

function step(s: Session, delta: 1 | -1): Session {
  const target = s.index + delta;
  if (target >= 0 && target < s.queue.length) return play(s, target);
  return s.repeat === 'all' ? play(s, (target + s.queue.length) % s.queue.length) : s;
}

export function reduce(s: Session, action: Action): Session {
  if (action.type === 'repeat') return { ...s, repeat: action.repeat };
  if (s.queue.length === 0) return s;
  switch (action.type) {
    case 'next':
      return step(s, 1);
    case 'prev':
      return step(s, -1);
    case 'jump': {
      const index = s.queue.findIndex((t) => t.id === action.id);
      return index < 0 ? s : play(s, index);
    }
    case 'ended': {
      if (s.finished) return s;
      if (s.repeat === 'one') return play(s, s.index);
      const moved = step(s, 1);
      return moved === s ? { ...s, finished: true } : moved;
    }
  }
}
