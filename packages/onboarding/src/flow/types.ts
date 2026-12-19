import type { JlptLevel, Step, UnitRef } from '../model';
import type { GateResult } from '../policy';
import type { LaunchSpec } from '../ports';
import type { ResultOptionId, ResultView } from '../view';

export type FlowState =
  | { name: 'welcome' }
  /** Only rests here when there is no content at all (data guidance); otherwise passes straight through. */
  | { name: 'dataCheck'; empty: true }
  | { name: 'startChoice'; fallback?: { requested: JlptLevel; offered: JlptLevel } }
  | { name: 'roadmap' }
  | { name: 'briefing'; ref: UnitRef; mode?: string }
  | { name: 'running'; ref: UnitRef; mode?: string; launch: LaunchSpec }
  | { name: 'result'; ref: UnitRef; view: ResultView }
  | { name: 'completed' };

export type FlowStateName = FlowState['name'];

/**
 * Events are screen-agnostic intents:
 * - enter: the one main action of the current screen; back: Esc, one level up (root screens ignore it);
 * - skip: "Lewati pengantar"; reset: restart the intro (progress is untouched, see engine.resetProgress());
 * - choose: pick a JLPT level (welcome / startChoice); open: pick a unit on the roadmap;
 * - setMode: change practice mode in briefing; toggleStrategy: `v` on the roadmap;
 * - pick: choose a result option; stop: end a running session without a result.
 */
export type FlowEvent =
  | { type: 'enter' }
  | { type: 'back' }
  | { type: 'skip' }
  | { type: 'reset' }
  | { type: 'choose'; level: JlptLevel }
  | { type: 'open'; ref: UnitRef }
  | { type: 'setMode'; mode: string }
  | { type: 'toggleStrategy' }
  | { type: 'pick'; option: ResultOptionId }
  | { type: 'stop' };

/** What the state machine needs from the engine: keeps `transition` pure and independent of providers/stores. */
export interface FlowContext {
  hasContent(): boolean;
  /** Level preselected by "Lewati pengantar" and plain Enter. */
  defaultLevel(): JlptLevel;
  setStartLevel(level: JlptLevel): { fellBack: boolean; requested: JlptLevel; effective: JlptLevel };
  markSeen(): void;
  /** undefined => the unit does not exist in the journey. */
  gateFor(ref: UnitRef): GateResult | undefined;
  next(): Step | null;
  stepAfter(ref: UnitRef): Step | null;
  isCompleted(): boolean;
  launch(ref: UnitRef, mode?: string): LaunchSpec;
  markStarted(ref: UnitRef): void;
  toggleStrategy(): void;
}
