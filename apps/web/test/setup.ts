import { configure } from '@testing-library/dom';

// layar dimuat lazy: saat semua paket diuji paralel, import pertama bisa lebih dari 1 detik (default findBy*)
configure({ asyncUtilTimeout: 5000 });

// Bahasa tes. Default proyek adalah `id` (sama dengan CLI). Bahasa dipilih dari navigator.languages,
// karena itu pula yang dipakai DEFAULT_SETTINGS dan initialLocale; jsdom melapor `en-US`, jadi
// tanpa pin hasil tes bergantung lingkungan. Jalankan seluruh suite dalam Inggris dengan:
//   JAPANIZE_TEST_LOCALE=en pnpm test
const testLocale = process.env.JAPANIZE_TEST_LOCALE === 'en' ? 'en' : 'id';
Object.defineProperty(globalThis.navigator, 'languages', {
  configurable: true,
  get: () => (testLocale === 'id' ? ['id-ID', 'id'] : ['en-US', 'en']),
});
Object.defineProperty(globalThis.navigator, 'language', {
  configurable: true,
  get: () => (testLocale === 'id' ? 'id-ID' : 'en-US'),
});
