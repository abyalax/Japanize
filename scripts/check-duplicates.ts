import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

interface CloneLocation {
  name: string;
  start: number;
  end: number;
}

interface Duplicate {
  format: string;
  kind: string;
  lines: number;
  tokens: number;
  similarity?: number;
  firstFile: CloneLocation;
  secondFile: CloneLocation;
}

interface JscpdReport {
  duplicates: Duplicate[];
  statistics: {
    total: {
      sources: number;
      lines: number;
      clones: number;
      duplicatedLines: number;
      percentage: number;
    };
  };
}

const ROOT = process.cwd();
const REPORT_DIR = resolve(ROOT, 'report');
const REPORT_FILE = resolve(REPORT_DIR, 'jscpd-report.json');

function runJscpd(): void {
  mkdirSync(REPORT_DIR, { recursive: true });

  // Remove stale reports so an unsuccessful scan cannot reuse old results.
  if (existsSync(REPORT_FILE)) {
    rmSync(REPORT_FILE);
  }

  console.log('\nScanning codebase with jscpd...\n');

  const result = spawnSync(
    'pnpm',
    [
      'exec',
      'jscpd',
      '.',
      '--pattern',
      '**/*.{ts,tsx,js,jsx}',
      '--ignore',
      '**/node_modules/**,**/dist/**,**/build/**,**/coverage/**,**/.turbo/**,**/.git/**',
      '--reporters',
      'json',
      '--output',
      REPORT_DIR,
    ],
    {
      cwd: ROOT,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    },
  );

  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`jscpd exited with code ${result.status}`);
  if (!existsSync(REPORT_FILE)) throw new Error('jscpd JSON report was not generated.');
}

function formatLocation(location: CloneLocation): string {
  return `${location.name}:${location.start}-${location.end}`;
}

function printReport(report: JscpdReport): void {
  const duplicates = [...report.duplicates].sort(
    (a, b) => b.lines - a.lines || b.tokens - a.tokens || a.firstFile.name.localeCompare(b.firstFile.name),
  );

  const stats = report.statistics.total;

  console.log('JAPANIZE - Duplicate Code Report');
  console.log(`\nTotal source files : ${stats.sources}`);
  console.log(`Total scanned lines: ${stats.lines}`);
  console.log(`Duplicate pairs    : ${stats.clones}`);
  console.log(`Duplicated lines   : ${stats.duplicatedLines}`);
  console.log(`Duplication ratio  : ${stats.percentage.toFixed(2)}%`);

  console.log('All Duplicates (Sorted By Duplicated Lines)');

  if (duplicates.length === 0) {
    console.log('\nNo duplicated code detected.\n');
    return;
  }

  for (const [index, duplicate] of duplicates.entries()) {
    console.log(`\n#${index + 1} | ${duplicate.lines} duplicated lines | ${duplicate.tokens} tokens`);
    console.log(`Type       : ${duplicate.kind}`);
    console.log(`Format     : ${duplicate.format}`);
    console.log(`Source     : ${formatLocation(duplicate.firstFile)}`);
    console.log(`Duplicate  : ${formatLocation(duplicate.secondFile)}`);

    if (duplicate.similarity !== undefined) {
      console.log(`Similarity : ${(duplicate.similarity * 100).toFixed(1)}%`);
    }
  }

  console.log(`\nTotal duplicate pairs displayed: ${duplicates.length}`);
  console.log(`Full JSON report: ${REPORT_FILE}\n`);
}

function main(): void {
  runJscpd();

  const report = JSON.parse(readFileSync(REPORT_FILE, 'utf-8')) as JscpdReport;

  printReport(report);
}

try {
  main();
} catch (error) {
  console.error('\nDuplicate scan failed:');
  console.error(error);
  process.exitCode = 1;
}
