#!/usr/bin/env node
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { restoreDatabaseFile } from '@japanize/database';
import { config } from 'dotenv';
import { render } from 'ink';
import { initContext, resolveDbPath } from '../shared/lib/db.js';
import { createFrameStdout } from '../shared/lib/frameStdout.js';
import { createMouseFilteredStdin } from '../shared/lib/mouse.js';
import { runStatic } from '../static/index.js';
import { App } from './App.js';

// Load .env from project root (not apps/cli directory)
const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, '../../../');
// quiet: dotenv mencetak banner ke stdout; itu merusak keluaran --json mode statis dan layar Ink.
config({ path: join(projectRoot, '.env'), quiet: true });

const rawArgs = process.argv.slice(2);

function startInteractive(): void {
  // --restore <file-backup>: pulihkan database SEBELUM dibuka (P4.4.2). Harus terjadi di sini,
  // bukan sebagai command /restore, karena better-sqlite3 cuma pegang satu koneksi seumur proses.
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

  // createFrameStdout: full-height frames make Ink wipe the terminal on every commit; overwrite in place instead.
  render(<App app={app} />, {
    stdout: createFrameStdout(process.stdout),
    stdin: createMouseFilteredStdin(process.stdin),
    exitOnCtrlC: false,
  });
}

// `japanize run ...` = mode statis (tanpa Ink/TTY) untuk AI agent & CI. Lihat docs/static-cli.md.
// Tidak memakai process.exit(): proses berakhir sendiri agar stdout (pipe) selesai di-flush.
if (rawArgs[0] === 'run') {
  process.exitCode = await runStatic(rawArgs.slice(1));
} else {
  startInteractive();
}
