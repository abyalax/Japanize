import type { TrackId, UnitInfo, UnitProgress, UnitRef } from '../model';

export interface LaunchSpec {
  /** Palette-equivalent command, e.g. "/quiz 1 -m type -n 10". */
  command: string;
  /** Mode this command runs in. */
  mode?: string;
  /** Alternatives the user may switch to in briefing. */
  modes?: string[];
  /** Lighter mode offered after repeated failures (e.g. multiple choice). */
  easierMode?: string;
}

export interface LaunchOptions {
  mode?: string;
  /** Question count the engine expects, so the command's `-n` matches the pass policy. */
  questions?: number;
}

/** One per content track. Implemented in apps/cli (adapters), not in this package. */
export interface TrackProvider {
  id: TrackId;
  label: string;
  /** Called on every engine read: adapters should keep it cheap (memoize if needed). */
  listUnits(): UnitInfo[];
  launch(ref: UnitRef, opts?: LaunchOptions): LaunchSpec;
  /** Latihan menyimak pendamping unit ini; null/tidak ada bila kontennya tidak tersedia. */
  listening?(ref: UnitRef): LaunchSpec | null;
}

export interface ProgressStore {
  get(ref: UnitRef): UnitProgress | undefined;
  save(progress: UnitProgress): void;
  all(): UnitProgress[];
  /** "seen", "strategy", "startLevel", "failures.<track>.<n>" ... */
  flag(key: string): string | undefined;
  setFlag(key: string, value: string): void;
  reset(): void;
}

/** Injectable clock for tests and `--now`. */
export type Clock = () => Date;
