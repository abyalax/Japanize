import assert from 'node:assert';
import { describe, it } from 'node:test';
import {
  CLI_TEXT,
  createT,
  detectLocale,
  en,
  id,
  type Locale,
  languagesFromEnv,
  pick,
  QUIZ_TEXT,
  WEB_TEXT,
} from '../src/index.js';

describe('i18n', () => {
  describe('createT', () => {
    it('should return Indonesian text for locale id', () => {
      const t = createT('id');
      assert.strictEqual(t('welcome'), 'Selamat datang di Japanize');
    });

    it('should return English text for locale en', () => {
      const t = createT('en');
      assert.strictEqual(t('welcome'), 'Welcome to Japanize');
    });

    it('should substitute {n} parameter', () => {
      const t = createT('id');
      assert.strictEqual(t('minLength', { n: 5 }), 'Minimal 5 karakter');
    });

    it('should substitute multiple parameters', () => {
      const t = createT('en');
      assert.strictEqual(t('minLength', { n: 10 }), 'Minimum 10 characters');
    });

    it('should handle parameter with number value', () => {
      const t = createT('id');
      assert.strictEqual(t('minLength', { n: 100 }), 'Minimal 100 karakter');
    });

    it('should return text without substitution when no params provided', () => {
      const t = createT('en');
      assert.strictEqual(t('welcome'), 'Welcome to Japanize');
    });

    it('should return text unchanged when param not found in template', () => {
      const t = createT('id');
      assert.strictEqual(t('welcome', { foo: 'bar' }), 'Selamat datang di Japanize');
    });
  });

  describe('key parity', () => {
    it('should have same keys in id and en catalogs', () => {
      const idKeys = Object.keys(id) as Array<keyof typeof id>;
      const enKeys = Object.keys(en) as Array<keyof typeof en>;

      assert.strictEqual(idKeys.length, enKeys.length, 'id and en should have same number of keys');

      for (const key of idKeys) {
        assert.ok(key in en, `Key "${key}" exists in id but not in en`);
      }

      for (const key of enKeys) {
        assert.ok(key in id, `Key "${key}" exists in en but not in id`);
      }
    });

    it('should have non-empty strings for all keys in id', () => {
      for (const [key, value] of Object.entries(id)) {
        assert.strictEqual(typeof value, 'string', `id.${key} should be a string`);
        assert.ok(value.length > 0, `id.${key} should not be empty`);
      }
    });

    it('should have non-empty strings for all keys in en', () => {
      for (const [key, value] of Object.entries(en)) {
        assert.strictEqual(typeof value, 'string', `en.${key} should be a string`);
        assert.ok(value.length > 0, `en.${key} should not be empty`);
      }
    });
  });

  describe('pick', () => {
    it('should return id text for locale id', () => {
      const text = { id: 'Halo', en: 'Hello', ja: '' };
      assert.strictEqual(pick(text, 'id'), 'Halo');
    });

    it('should return en text for locale en', () => {
      const text = { id: 'Halo', en: 'Hello', ja: '' };
      assert.strictEqual(pick(text, 'en'), 'Hello');
    });

    it('should return ja text for locale ja', () => {
      const text = { id: 'Halo', en: 'Hello', ja: '' };
      assert.strictEqual(pick(text, 'ja'), '');
    });

    it('should handle all locale types', () => {
      const text = { id: 'Indonesia', en: 'English', ja: 'Japanese' };
      const locales: Array<Locale | 'ja'> = ['id', 'en', 'ja'];
      for (const locale of locales) {
        const result = pick(text, locale);
        assert.strictEqual(typeof result, 'string');
        assert.ok(result.length > 0);
      }
    });
  });

  describe('feature catalogs', () => {
    for (const [name, catalog] of [
      ['cli', CLI_TEXT],
      ['web', WEB_TEXT],
    ] as const) {
      it(`${name}: id dan en punya key sama, tidak ada yang kosong`, () => {
        assert.deepStrictEqual(Object.keys(catalog.id).sort(), Object.keys(catalog.en).sort());
        for (const locale of ['id', 'en'] as const) {
          for (const [key, value] of Object.entries(catalog[locale])) {
            assert.ok(value.length > 0, `${name}.${locale}.${key} kosong`);
          }
        }
      });
    }

    it('quiz: id and en have the same keys and no empty strings', () => {
      assert.deepStrictEqual(Object.keys(QUIZ_TEXT.id).sort(), Object.keys(QUIZ_TEXT.en).sort());
      for (const locale of ['id', 'en'] as const) {
        for (const [key, value] of Object.entries(QUIZ_TEXT[locale])) {
          assert.ok(value.length > 0, `${locale}.${key} should not be empty`);
        }
      }
    });

    it('quiz: {answer} placeholder survives in both locales', () => {
      assert.ok(QUIZ_TEXT.id.yourAnswer.includes('{answer}'));
      assert.ok(QUIZ_TEXT.en.yourAnswer.includes('{answer}'));
    });
  });
});

describe('locale detection', () => {
  it('picks id for Indonesian system languages, with any region', () => {
    assert.strictEqual(detectLocale(['id-ID', 'en-US']), 'id');
    assert.strictEqual(detectLocale(['id']), 'id');
    assert.strictEqual(detectLocale(['in-ID']), 'id');
  });

  it('picks en for English system languages', () => {
    assert.strictEqual(detectLocale(['en-GB']), 'en');
    assert.strictEqual(detectLocale(['en_US']), 'en');
  });

  it('uses the first supported tag when several are listed', () => {
    assert.strictEqual(detectLocale(['ja-JP', 'en-US', 'id-ID']), 'en');
    assert.strictEqual(detectLocale(['fr-FR', 'id']), 'id');
  });

  it('falls back to en when no supported language matches', () => {
    assert.strictEqual(detectLocale(['ja-JP']), 'en');
    assert.strictEqual(detectLocale([]), 'en');
  });

  it('parses POSIX env vars into language tags', () => {
    assert.deepStrictEqual(languagesFromEnv({ LANG: 'id_ID.UTF-8' }), ['id-ID']);
    assert.deepStrictEqual(languagesFromEnv({ LANGUAGE: 'id:en', LANG: 'en_US.UTF-8' }), ['id', 'en', 'en-US']);
    assert.deepStrictEqual(languagesFromEnv({ LANG: 'C' }), []);
    assert.deepStrictEqual(languagesFromEnv({}), []);
  });
});
