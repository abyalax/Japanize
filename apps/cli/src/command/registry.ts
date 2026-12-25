import { CommandRegistry } from '@japanize/shared';
import { registerBackupCommands } from './commands/backup.js';
import { registerDataCommands } from './commands/data.js';
import { registerGrammarCommands } from './commands/grammar.js';
import { registerKanaCommand } from './commands/kana.js';
import { registerKanaQuizCommand } from './commands/kanaquiz.js';
import { registerLearnCommands } from './commands/learn.js';
import { registerPreviewCommands } from './commands/preview.js';
import { registerQuizCommands } from './commands/quiz.js';
import { registerQuizControlsCommands } from './commands/quiz-controls.js';
import { registerStatisticsCommands } from './commands/statistics.js';
import { registerSystemCommands } from './commands/system.js';
import { registerVocabularyCommands } from './commands/vocabulary.js';
import { registerSettingsCommands } from './settings/index.js';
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
  registerKanaQuizCommand(registry);
  registerPreviewCommands(registry);
}

registerCommands();
