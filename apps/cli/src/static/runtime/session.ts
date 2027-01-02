import { type Rng, seededRng } from '@japanize/core';
import type { LastQuiz } from '../../commands/types';
import type { DriveUnit } from '../../features/quiz/engine/types';
import type { RuntimeClock } from '../clock.js';

/** State yang hidup selama satu runtime (bukan milik database atau deck). */
export class RuntimeSession {
  seed: number;
  logs: string[] = [];
  lastQuiz: LastQuiz | null = null;
  /** data mentah sesi terakhir yang dijalankan driver (untuk memetakan hasil ke unit belajar) */
  lastUnit: DriveUnit | null = null;
  private _rng: Rng;

  constructor(
    readonly clock: RuntimeClock,
    seed: number,
  ) {
    this.seed = seed;
    this._rng = seededRng(seed);
  }

  get rng(): Rng {
    return this._rng;
  }

  setSeed(seed: number): void {
    this.seed = seed;
    this._rng = seededRng(seed);
  }

  beginRun(): void {
    this.logs = [];
  }
}
