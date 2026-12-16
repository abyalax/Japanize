#!/usr/bin/env node
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';

// Load .env from project root (not apps/cli directory)
const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, '../../../');
config({ path: join(projectRoot, '.env') });

import { render } from 'ink';
import { App } from './App.js';
import { initContext } from './lib/db.js';

const dataArg = process.argv.slice(2).find((a) => !a.startsWith('-'));
const app = initContext(dataArg);

render(<App app={app} />);
