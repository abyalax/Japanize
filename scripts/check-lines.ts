import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const WORKSPACE_DIRS = ['apps', 'packages'];
const MAX_LINES = 500;
const EXTENSIONS = ['.hpp', '.ts', '.tsx'];
const EXCLUDED_DIRS = new Set(['node_modules', 'dist', 'build', 'coverage', '.git']);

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

async function main(): Promise<void> {
  const largeFiles: FileInfo[] = [];

  for (const workspaceDir of WORKSPACE_DIRS) {
    const packages = await readdir(workspaceDir, {
      withFileTypes: true,
    });

    for (const pkg of packages) {
      if (!pkg.isDirectory()) continue;

      const packagePath = path.join(workspaceDir, pkg.name);
      const files = await findFiles(packagePath);

      for (const file of files) {
        const content = await readFile(file, 'utf-8');
        const lines = content.split(/\r\n|\r|\n/).length;

        if (lines > MAX_LINES) {
          largeFiles.push({
            path: path.relative(process.cwd(), file),
            lines,
          });
        }
      }
    }
  }

  largeFiles.sort((a, b) => b.lines - a.lines);

  if (largeFiles.length === 0) {
    console.log(`All files are under ${MAX_LINES} lines.`);
    return;
  }

  console.log(`Files exceeding ${MAX_LINES} lines:\n`);

  for (const file of largeFiles) {
    console.log(`  ${file.path}: ${file.lines} lines`);
  }

  console.log(`\nTotal: ${largeFiles.length} oversized files.`);
}

main().catch((error: unknown) => {
  console.error('Failed to check file line counts:', error);
  process.exitCode = 1;
});
