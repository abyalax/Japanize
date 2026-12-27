import type { StepResult } from '../../../../static/types';
import { renderView } from '.';
import { renderGrammar } from './renderGrammar';
import { renderQuiz } from './renderQuiz';

export function renderStep(r: StepResult): string {
  const out: string[] = [`$ ${r.input}`];
  out.push(...r.logs);
  if (r.view) out.push(...renderView(r.view));
  if (r.session) out.push(...(r.session.kind === 'quiz' ? renderQuiz(r.session) : renderGrammar(r.session)));
  if (r.error) {
    out.push(`Error (${r.error.kind}): ${r.error.message}`);
    if (r.error.hint) out.push(r.error.hint);
    if (r.error.stack) out.push(r.error.stack);
  }
  return out.join('\n');
}
