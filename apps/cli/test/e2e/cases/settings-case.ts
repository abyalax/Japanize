import assert from 'node:assert/strict';
import { configDirectory } from '..';
import type { Case } from '.';

export interface Settings {
  dataDir: string;
  direction: string;
  lessons: string;
  mode: string;
  count: number;
  shuffle: boolean;
  typo: boolean;
  hints: boolean;
  strict: boolean;
  choices: number;
  timer: boolean;
  sound: boolean;
  audio: boolean;
  theme: string;
  hideRomaji: boolean;
}

type SettingDefinition<T extends object> = {
  [K in keyof T]: {
    key: K;
    cliValue: () => string;
    isPersisted: (settings: T) => boolean;
  };
}[keyof T];

export const settingKeys = [
  { key: 'dataDir', cliValue: () => configDirectory.deckDir, isPersisted: (s) => s.dataDir === configDirectory.deckDir },
  { key: 'direction', cliValue: () => 'ja-meaning', isPersisted: (s) => s.direction === 'ja-meaning' },
  { key: 'lessons', cliValue: () => '1-2', isPersisted: (s) => s.lessons === '1,2' },
  { key: 'mode', cliValue: () => 'choice', isPersisted: (s) => s.mode === 'choice' },
  { key: 'count', cliValue: () => '5', isPersisted: (s) => s.count === 5 },
  { key: 'shuffle', cliValue: () => 'off', isPersisted: (s) => s.shuffle === false },
  { key: 'typo', cliValue: () => 'off', isPersisted: (s) => s.typo === false },
  { key: 'hints', cliValue: () => 'off', isPersisted: (s) => s.hints === false },
  { key: 'strict', cliValue: () => 'off', isPersisted: (s) => s.strict === false },
  { key: 'choices', cliValue: () => '3', isPersisted: (s) => s.choices === 3 },
  { key: 'timer', cliValue: () => 'off', isPersisted: (s) => s.timer === false },
  { key: 'sound', cliValue: () => 'off', isPersisted: (s) => s.sound === false },
  { key: 'audio', cliValue: () => 'off', isPersisted: (s) => s.audio === false },
  { key: 'theme', cliValue: () => 'colorize', isPersisted: (s) => s.theme === 'colorize' },
  { key: 'hideRomaji', cliValue: () => 'on', isPersisted: (s) => s.hideRomaji === true },
] as const satisfies readonly SettingDefinition<Settings>[];

export function settingsCases(): Case[] {
  return [
    { path: 'count', build: () => ({ run: '/count' }), expect: { log: /Jumlah soal saat ini: semua/ } },
    { path: 'direction', build: () => ({ run: '/direction' }), expect: { log: /Arah saat ini/ } },
    { path: 'mode', build: () => ({ run: '/mode' }), expect: { log: /Mode saat ini/ } },
    ...(['name', 'handle'] as const).map(
      (field): Case => ({
        path: `set ${field}`,
        build: () => ({ run: `/set ${field} abyafunc`, after: ['/stats overview'] }),
        expect: {
          log: /disimpan: abyafunc/,
          check: (_s, after) => assert.match(JSON.stringify(after[0].view), /abyafunc/),
        },
      }),
    ),
    {
      path: 'set',
      build: () => ({ run: '/set' }),
      expect: { ok: false, error: 'usage', check: (s) => assert.match(JSON.stringify(s.error), /dataDir/) },
    },
    ...settingKeys.map(
      ({ key, cliValue, isPersisted }): Case => ({
        path: `set ${key}`,
        build: () => ({ run: `/set ${key} ${cliValue()}`, after: ['/settings'] }),
        expect: {
          log: /diubah/,
          check: (_s, after) => {
            assert.ok(
              isPersisted(after[0].view?.settings as Settings),
              `/set ${key} harus tersimpan dan muncul di /settings: ${JSON.stringify(after[0].view?.settings)}`,
            );
          },
        },
      }),
    ),
    {
      path: 'settings',
      build: () => ({ run: '/settings' }),
      expect: {
        view: 'settings',
        screen: 'settings',
        check: (s) => {
          const keys = Object.keys(s.view?.settings ?? {});
          for (const { key } of settingKeys) assert.ok(keys.includes(key), `/settings harus memuat ${key}`);
        },
      },
    },
    {
      path: 'switch',
      build: () => ({ run: '/switch', after: ['/direction'] }),
      expect: { log: /Arah diubah/, check: (_s, after) => assert.match(after[0].logs.join('\n'), /Jepang → Arti|ja-meaning/) },
    },
    ...(['default', 'colorize', 'agentic'] as const).map(
      (theme): Case => ({
        path: `set theme ${theme}`,
        build: () => ({ run: `/set theme ${theme}`, after: ['/settings'] }),
        expect: {
          log: /diubah/,
          check: (_s, after) => assert.equal(after[0].view?.settings.theme, theme),
        },
      }),
    ),
  ];
}
