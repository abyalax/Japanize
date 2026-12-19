import type { ResultOptionId } from '../view';
import { RETRY_COMMAND } from '../view';
import type { FlowContext, FlowEvent, FlowState } from './types';

export const INITIAL_INTRO_STATE: FlowState = { name: 'welcome' };

const EMPTY_STATE: FlowState = { name: 'dataCheck', empty: true };

/** Where the intro goes once the user wants to move on: data guidance if nothing is installed, else level choice. */
function afterIntro(ctx: FlowContext): FlowState {
  return ctx.hasContent() ? { name: 'startChoice' } : EMPTY_STATE;
}

function applyLevel(ctx: FlowContext, level: Parameters<FlowContext['setStartLevel']>[0]): FlowState {
  if (!ctx.hasContent()) return EMPTY_STATE;
  const plan = ctx.setStartLevel(level);
  if (plan.fellBack) return { name: 'startChoice', fallback: { requested: plan.requested, offered: plan.effective } };
  ctx.markSeen();
  return { name: 'roadmap' };
}

function skipIntro(ctx: FlowContext): FlowState {
  return applyLevel(ctx, ctx.defaultLevel());
}

function openUnit(ctx: FlowContext, ref: Parameters<FlowContext['gateFor']>[0]): FlowState {
  const gate = ctx.gateFor(ref);
  if (!gate || gate.verdict === 'unavailable') return { name: 'roadmap' };
  return { name: 'briefing', ref };
}

function afterJourneyStep(ctx: FlowContext, step: ReturnType<FlowContext['next']>): FlowState {
  if (step) return { name: 'briefing', ref: step.ref };
  return ctx.isCompleted() ? { name: 'completed' } : { name: 'roadmap' };
}

function pickResultOption(state: Extract<FlowState, { name: 'result' }>, option: ResultOptionId, ctx: FlowContext): FlowState {
  const { ref, view } = state;
  if (!view.options.some((o) => o.id === option)) return state;
  switch (option) {
    case 'continue':
      return afterJourneyStep(ctx, ctx.next());
    case 'continue-anyway': {
      const following = ctx.stepAfter(ref);
      return following ? { name: 'briefing', ref: following.ref } : { name: 'roadmap' };
    }
    case 'retry-weak':
      return { name: 'running', ref, mode: view.mode, launch: { command: RETRY_COMMAND, mode: view.mode } };
    case 'easier-mode': {
      const mode = view.options.find((o) => o.id === 'easier-mode')?.mode;
      ctx.markStarted(ref);
      return { name: 'running', ref, mode, launch: ctx.launch(ref, mode) };
    }
    case 'retry':
    case 'resume':
      ctx.markStarted(ref);
      return { name: 'running', ref, mode: view.mode, launch: ctx.launch(ref, view.mode) };
    case 'map':
      return { name: 'roadmap' };
  }
}

type StateOf<N extends FlowState['name']> = Extract<FlowState, { name: N }>;

function onWelcome(state: StateOf<'welcome'>, event: FlowEvent, ctx: FlowContext): FlowState {
  if (event.type === 'enter') return afterIntro(ctx);
  if (event.type === 'choose') return applyLevel(ctx, event.level);
  if (event.type === 'skip' || event.type === 'back') return skipIntro(ctx);
  return state;
}

function onDataCheck(state: StateOf<'dataCheck'>, event: FlowEvent, ctx: FlowContext): FlowState {
  // Root screen while content is missing: Esc is left to the host (it closes the view).
  return event.type === 'enter' ? afterIntro(ctx) : state;
}

function onStartChoice(state: StateOf<'startChoice'>, event: FlowEvent, ctx: FlowContext): FlowState {
  if (event.type === 'choose') return applyLevel(ctx, event.level);
  if (event.type === 'skip') return skipIntro(ctx);
  if (event.type === 'enter') return applyLevel(ctx, state.fallback ? state.fallback.offered : ctx.defaultLevel());
  if (event.type === 'back') return state.fallback ? { name: 'startChoice' } : INITIAL_INTRO_STATE;
  return state;
}

function onRoadmap(state: StateOf<'roadmap'>, event: FlowEvent, ctx: FlowContext): FlowState {
  if (event.type === 'open') return openUnit(ctx, event.ref);
  if (event.type === 'enter') return afterJourneyStep(ctx, ctx.next());
  if (event.type === 'toggleStrategy') {
    ctx.toggleStrategy();
    return { name: 'roadmap' };
  }
  return state;
}

function onBriefing(state: StateOf<'briefing'>, event: FlowEvent, ctx: FlowContext): FlowState {
  if (event.type === 'setMode') return { ...state, mode: event.mode };
  if (event.type === 'back') return { name: 'roadmap' };
  if (event.type !== 'enter') return state;
  const gate = ctx.gateFor(state.ref);
  if (!gate || gate.verdict === 'blocked' || gate.verdict === 'unavailable') return state;
  ctx.markStarted(state.ref);
  return { name: 'running', ref: state.ref, mode: state.mode, launch: ctx.launch(state.ref, state.mode) };
}

function onRunning(state: StateOf<'running'>, event: FlowEvent): FlowState {
  if (event.type === 'stop' || event.type === 'back') return { name: 'briefing', ref: state.ref, mode: state.mode };
  return state;
}

function onResult(state: StateOf<'result'>, event: FlowEvent, ctx: FlowContext): FlowState {
  if (event.type === 'pick') return pickResultOption(state, event.option, ctx);
  if (event.type === 'enter') {
    const first = state.view.options[0];
    return first ? pickResultOption(state, first.id, ctx) : { name: 'roadmap' };
  }
  if (event.type === 'back') return { name: 'roadmap' };
  return state;
}

function onCompleted(state: StateOf<'completed'>, event: FlowEvent): FlowState {
  return event.type === 'enter' || event.type === 'back' ? { name: 'roadmap' } : state;
}

/**
 * Pure state machine: (state, event) -> state. Side effects (persisting the level, marking a unit started,
 * flipping the strategy) go through `ctx`. Events a screen does not handle leave the state unchanged.
 */
export function transition(state: FlowState, event: FlowEvent, ctx: FlowContext): FlowState {
  if (event.type === 'reset') return INITIAL_INTRO_STATE;
  switch (state.name) {
    case 'welcome':
      return onWelcome(state, event, ctx);
    case 'dataCheck':
      return onDataCheck(state, event, ctx);
    case 'startChoice':
      return onStartChoice(state, event, ctx);
    case 'roadmap':
      return onRoadmap(state, event, ctx);
    case 'briefing':
      return onBriefing(state, event, ctx);
    case 'running':
      return onRunning(state, event);
    case 'result':
      return onResult(state, event, ctx);
    case 'completed':
      return onCompleted(state, event);
  }
}
