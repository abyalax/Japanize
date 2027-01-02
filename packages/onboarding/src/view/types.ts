import type { JlptLevel, PathStrategy, Step, TrackId, UnitRef, WeakItem } from '../model';
import type { AttemptOutcome, GateResult, RecommendReason, TrackProgress } from '../policy';
import type { LaunchSpec } from '../ports';

/** View-models are plain data: renderers (Ink, static text, React DOM) read these, never engine internals. */

// ---- Welcome ----------------------------------------------------------------------------------

export interface TrackSummary {
  track: TrackId;
  label: string;
  units: number;
  ready: number;
}

export interface DataSummary {
  /** No provider lists any unit: show the data guidance (JAPANIZE_DATA). */
  empty: boolean;
  /** Units exist but none is ready yet. */
  noneReady: boolean;
  tracks: TrackSummary[];
  totalUnits: number;
  readyUnits: number;
  readyLevels: JlptLevel[];
}

export interface LevelOption {
  level: JlptLevel;
  unitCount: number;
  readyCount: number;
  /** Has at least one ready unit. */
  ready: boolean;
  /** The suggested pick (policy start level, or the nearest ready level). */
  recommended: boolean;
}

export interface WelcomeView {
  data: DataSummary;
  levels: LevelOption[];
  recommendedLevel: JlptLevel;
}

// ---- Roadmap ----------------------------------------------------------------------------------

export type StepHint =
  | { kind: 'next' }
  | { kind: 'after'; ref: UnitRef }
  | { kind: 'coming-soon' }
  | { kind: 'skipped-by-level' };

export interface RoadmapRow {
  step: Step;
  hint?: StepHint;
}

export interface RoadmapBlock {
  /** 'round' = "Unit N" (interleaved); 'track' = one block per track (by-track). */
  kind: 'round' | 'track';
  round?: number;
  track?: TrackId;
  label?: string;
  rows: RoadmapRow[];
}

export interface LevelSection {
  level: JlptLevel;
  hasUnits: boolean;
  /** Has at least one ready unit. false + no units => "segera hadir". */
  ready: boolean;
  /** Below the effective start level: all its units show as skipped. */
  skipped: boolean;
  /** The effective start level ("level awal"). */
  isStart: boolean;
  blocks: RoadmapBlock[];
}

export interface StartLevelInfo {
  requested: JlptLevel;
  effective: JlptLevel;
}

export interface RoadmapView {
  strategy: PathStrategy;
  /** No content at all: show the data guidance. */
  empty: boolean;
  completed: boolean;
  startLevel: StartLevelInfo;
  sections: LevelSection[];
  next: Step | null;
}

// ---- Dashboard card ----------------------------------------------------------------------------

export interface NextCard {
  step: Step;
  launch: LaunchSpec;
  listening?: LaunchSpec;
  questions: number;
  estMinutes: number;
  passAccuracy: number;
  reason: RecommendReason;
}

export interface DashboardView {
  empty: boolean;
  completed: boolean;
  strategy: PathStrategy;
  next: NextCard | null;
  progress: TrackProgress[];
}

// ---- Briefing ----------------------------------------------------------------------------------

export interface BriefingView {
  step: Step;
  questions: number;
  estMinutes: number;
  passAccuracy: number;
  /** Mode the launch command runs in (undefined = provider default). */
  mode?: string;
  modes: string[];
  launch: LaunchSpec;
  listening?: LaunchSpec;
  gate: GateResult;
  /** false when the gate is 'blocked' or 'unavailable'. */
  canStart: boolean;
}

// ---- Result ------------------------------------------------------------------------------------

export type ResultOptionId = 'continue' | 'retry-weak' | 'retry' | 'easier-mode' | 'continue-anyway' | 'resume' | 'map';

export interface ResultOption {
  id: ResultOptionId;
  /** The suggested action (first in the list unless noted). */
  recommended?: boolean;
  /** Shown but not advised ("Lanjut tanpa lulus"). */
  discouraged?: boolean;
  /** Palette-equivalent command, when the option launches something. */
  command?: string;
  mode?: string;
}

export interface ResultView {
  ref: UnitRef;
  step: Step;
  outcome: AttemptOutcome;
  total: number;
  correct: number;
  accuracy: number;
  targetAccuracy: number;
  /** Counted attempts so far (an 'incomplete' result does not add one). */
  attempt: number;
  failuresInRow: number;
  bestStreak?: number;
  weak: WeakItem[];
  /** Mode of the session that produced this result. */
  mode?: string;
  /** Step recommended after applying this result; null when the journey is finished. */
  next: Step | null;
  options: ResultOption[];
}
