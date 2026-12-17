#!/usr/bin/env node
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';

// Load .env from project root (not apps/cli directory)
const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, '../../../');
config({ path: join(projectRoot, '.env') });

import { restoreDatabaseFile } from '@japanize/database';
import { render } from 'ink';
import { App } from './App.js';
import { initContext, resolveDbPath } from './lib/db.js';

// --restore <file-backup>: pulihkan database SEBELUM dibuka (P4.4.2). Harus terjadi di sini,
// bukan sebagai command /restore, karena better-sqlite3 cuma pegang satu koneksi seumur proses.
const rawArgs = process.argv.slice(2);
const restoreIdx = rawArgs.indexOf('--restore');
if (restoreIdx !== -1) {
  const backupPath = rawArgs[restoreIdx + 1];
  if (!backupPath) {
    console.error('Pemakaian: japanize --restore <file-backup>');
    process.exit(1);
  }
  restoreDatabaseFile(resolve(backupPath), resolveDbPath());
  console.log(`Database dipulihkan dari: ${backupPath}`);
  rawArgs.splice(restoreIdx, 2);
}

const dataArg = rawArgs.find((a) => !a.startsWith('-'));
const app = initContext(dataArg);

render(<App app={app} />);
