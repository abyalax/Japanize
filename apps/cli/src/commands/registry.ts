import { CommandRegistry } from '@japanize/shared';
import { registerGrammarCommands } from '../features/grammar/commands/grammar.js';
import { registerKanaCommand } from '../features/kana/commands/kana.js';
import { registerLearnCommands } from '../features/learn/commands/learn.js';
import { registerListeningCommand } from '../features/listening/commands/listening.js';
import { registerBackupCommands } from '../features/onboarding/commands/backup.js';
import { registerDataCommands } from '../features/onboarding/commands/data.js';
import { registerPreviewCommands } from '../features/onboarding/commands/preview.js';
import { registerSystemCommands } from '../features/onboarding/commands/system.js';
import { registerKanaQuizCommand } from '../features/quiz/commands/kanaquiz.js';
import { registerQuizCommands } from '../features/quiz/commands/quiz.js';
import { registerQuizControlsCommands } from '../features/quiz/commands/quiz-controls.js';
import { registerSettingsCommands } from '../features/settings/index.js';
import { registerStatisticsCommands } from '../features/statistics/commands/statistics.js';
import { registerVocabularyCommands } from '../features/words/commands/vocabulary.js';
import type { CliCtx } from './types.js';

export const registry = new CommandRegistry<CliCtx>();

let registered = false;

/** Register all PALETTE commands once on the shared registry. */
function registerCommands(): void {
  if (registered) return;
  registered = true;

  registerSettingsCommands(registry);
  registerDataCommands(registry);
  registerSystemCommands(registry);
  registerQuizCommands(registry);
  registerQuizControlsCommands(registry);
  registerVocabularyCommands(registry);
  registerStatisticsCommands(registry);
  registerGrammarCommands(registry);
  registerBackupCommands(registry);
  registerLearnCommands(registry);
  registerKanaCommand(registry);
  registerListeningCommand(registry);
  registerKanaQuizCommand(registry);
  registerPreviewCommands(registry);
}

registerCommands();
