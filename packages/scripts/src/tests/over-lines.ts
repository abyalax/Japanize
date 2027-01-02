import { execFileSync } from 'node:child_process';

const WARNING_THRESHOLD = 450;
const MAX_LINES = 500;

const COLORS = {
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  reset: '\x1b[0m',
};

const EXTENSIONS = ['hpp', 'ts', 'tsx'];
const WORKSPACE_DIRS = ['apps', 'packages'];
const EXCLUDED_DIRS = ['node_modules', 'dist', 'build', 'coverage'];
const STAGED_ONLY = process.argv.includes('--staged') || process.argv.includes('--cached');

// GIT_DIR (di-set oleh hook pada linked worktree) membuat git salah menebak root.
// GIT_INDEX_FILE sengaja dipertahankan.
const env = { ...process.env };
delete env.GIT_DIR;
delete env.GIT_WORK_TREE;

function git(args: string[], cwd = process.cwd()): string {
  return execFileSync('git', args, {
    cwd,
    env,
    encoding: 'utf-8',
    maxBuffer: 64 * 1024 * 1024,
    timeout: 30_000,
  });
}

const ROOT = git(['rev-parse', '--show-toplevel']).trim();

const PATHSPECS = [
  ...WORKSPACE_DIRS.flatMap((dir) => EXTENSIONS.map((ext) => `${dir}/*.${ext}`)),
  ...WORKSPACE_DIRS.map((dir) => `:(exclude)${dir}/scripts/*`),
  ...EXCLUDED_DIRS.map((dir) => `:(exclude)*/${dir}/*`),
];

function getStagedFiles(): Set<string> {
  const out = git(['diff', '--cached', '--name-only', '--no-relative', '--diff-filter=ACMR', '-z'], ROOT);
  return new Set(out.split('\0').filter(Boolean));
}

/** Hitung baris semua file sekaligus lewat git grep (native dan multi-thread). */
function countLines(source: '--cached' | '--untracked'): [string, number][] {
  let out: string;
  try {
    out = git(['grep', source, '--count', '-I', '-z', '--no-color', '-e', '', '--', ...PATHSPECS], ROOT);
  } catch (error) {
    // exit code 1 = tidak ada file yang cocok, bukan kegagalan
    if ((error as { status?: number }).status === 1) return [];
    throw error;
  }

  return out
    .split('\n')
    .filter(Boolean)
    .map((record) => {
      const [file = '', count = '0'] = record.split('\0');
      return [file, Number(count)];
    });
}

function main(): void {
  console.log(STAGED_ONLY ? 'Checking only staged files...\n' : 'Checking all files in workspace...\n');

  const staged = STAGED_ONLY ? getStagedFiles() : null;

  if (staged && staged.size === 0) {
    console.log('No staged files to check.');
    return;
  }

  // --cached: isi yang akan di-commit. --untracked: working tree, mengikuti .gitignore.
  const files = countLines(staged ? '--cached' : '--untracked')
    .filter(([file]) => !staged || staged.has(file))
    .sort((a, b) => b[1] - a[1]);

  const warningFiles = files.filter(([, lines]) => lines > WARNING_THRESHOLD && lines <= MAX_LINES);

  const largeFiles = files.filter(([, lines]) => lines > MAX_LINES);

  if (warningFiles.length > 0) {
    console.warn(
      `${COLORS.yellow}⚠ Files approaching the ${MAX_LINES}-line limit (${WARNING_THRESHOLD}+ lines):${COLORS.reset}\n`,
    );

    for (const [file, lines] of warningFiles) {
      console.warn(`  ${COLORS.yellow}${file}: ${lines} lines${COLORS.reset}`);
    }

    console.warn(`\n${COLORS.yellow}Consider splitting these files by responsibility before they grow further.${COLORS.reset}\n`);
  }

  if (largeFiles.length === 0) {
    console.log(`✅ All files are within the ${MAX_LINES}-line limit.`);
    return;
  }

  console.error(`${COLORS.red}❌ Files exceeding ${MAX_LINES} lines:${COLORS.reset}\n`);

  for (const [file, lines] of largeFiles) {
    console.error(`  ${COLORS.red}${file}: ${lines} lines${COLORS.reset}`);
  }

  console.error(`\nTotal: ${largeFiles.length} oversized files.`);
  console.error('Pre-commit check failed: Some files exceed the line limit.');
  console.error('Please refactor large files before committing.');

  process.exitCode = 1;
}

try {
  main();
} catch (error) {
  console.error('Failed to check file line counts:', error);
  process.exitCode = 1;
}
