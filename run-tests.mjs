// Run SQLite tests in a temporary directory. Windows releases native SQLite
// file handles when the test process exits, before the parent removes the files.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const dir = mkdtempSync(join(tmpdir(), 'campus-help-desk-test-'));
try {
  const testFile = fileURLToPath(new URL('./tests/desk.test.js', import.meta.url));
  const result = spawnSync(process.execPath, ['--test', testFile], { cwd: dir, stdio: 'inherit' });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
