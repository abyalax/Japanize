import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { resolve } from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = resolve(process.cwd(), '../../');
const WORKSPACE_DIRS = ['apps', 'packages'].map((dir) => resolve(ROOT, dir));
const MAX_LINES = 500;
const EXTENSIONS = ['.hpp', '.ts', '.tsx'];
const EXCLUDED_DIRS = new Set(['node_modules', 'dist', 'build', 'coverage', '.git']);
const CHECK_STAGED_ONLY = process.argv.includes('--staged') || process.argv.includes('--cached');

interface FileInfo {
  path: string;
  lines: number;
}

async function findFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      files.push(...(await findFiles(fullPath)));
      continue;
    }

    if (entry.isFile() && EXTENSIONS.some((ext) => entry.name.endsWith(ext))) {
      files.push(fullPath);
    }
  }

  return files;
}

function getStagedFiles(): string[] {
  try {
    const stdout = execSync('git diff --cached --name-only --diff-filter=ACM', {
      cwd: ROOT,
      encoding: 'utf-8',
    });
    return stdout
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((line) => resolve(ROOT, line));
  } catch (error) {
    console.error('Failed to get staged files:', error);
    return [];
  }
}

async function main(): Promise<void> {
  const largeFiles: FileInfo[] = [];

  let filesToCheck: string[] = [];

  if (CHECK_STAGED_ONLY) {
    console.log('Checking only staged files...\n');
    filesToCheck = getStagedFiles();
    if (filesToCheck.length === 0) {
      console.log('No staged files to check.');
      return;
    }
  } else {
    console.log('Checking all files in workspace...\n');
    for (const workspaceDir of WORKSPACE_DIRS) {
      const packages = await readdir(workspaceDir, {
        withFileTypes: true,
      });

      for (const pkg of packages) {
        if (!pkg.isDirectory()) continue;

        // Skip the scripts package itself from line limit check
        if (pkg.name === 'scripts') continue;

        const packagePath = path.join(workspaceDir, pkg.name);
        const files = await findFiles(packagePath);
        filesToCheck.push(...files);
      }
    }
  }

  for (const file of filesToCheck) {
    // Filter by extension
    if (!EXTENSIONS.some((ext) => file.endsWith(ext))) continue;

    // Filter out excluded directories
    const relativePath = path.relative(ROOT, file);
    const pathParts = relativePath.split(path.sep);
    if (pathParts.some((part) => EXCLUDED_DIRS.has(part))) continue;

    // Skip the scripts package itself from line limit check
    if (relativePath.startsWith(path.join('packages', 'scripts') + path.sep)) continue;

    const content = await readFile(file, 'utf-8');
    const lines = content.split(/\r\n|\r|\n/).length;

    if (lines > MAX_LINES) {
      largeFiles.push({
        path: relativePath,
        lines,
      });
    }
  }

  largeFiles.sort((a, b) => b.lines - a.lines);

  if (largeFiles.length === 0) {
    console.log(`✅ All files are under ${MAX_LINES} lines.`);
    return;
  }

  console.log(`❌ Files exceeding ${MAX_LINES} lines:\n`);

  for (const file of largeFiles) {
    console.log(`  ${file.path}: ${file.lines} lines`);
  }

  console.log(`\nTotal: ${largeFiles.length} oversized files.`);
  console.error('Pre-commit check failed: Some files exceed the line limit.');
  console.error('Please refactor large files before committing.');
  process.exit(1);
}

main().catch((error: unknown) => {
  console.error('Failed to check file line counts:', error);
  process.exitCode = 1;
});
