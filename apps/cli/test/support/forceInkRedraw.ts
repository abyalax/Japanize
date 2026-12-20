/**
 * Import this FIRST in any test that must exercise Ink's real terminal-redraw path (debug: false).
 *
 * Ink decides at import time (via `is-in-ci`) whether it runs in CI, and in CI it does not redraw the
 * terminal at all and never listens for 'resize'. Without this, such tests would pass vacuously on a CI
 * runner. ES module imports are evaluated in order, so importing this module before `ink` is enough.
 */
for (const key of Object.keys(process.env)) {
  if (key === 'CONTINUOUS_INTEGRATION' || key.startsWith('CI_')) delete process.env[key];
}
process.env.CI = 'false';
process.env.JAPANIZE_AUDIO = 'off';
process.env.FORCE_COLOR = '0';

export {};
