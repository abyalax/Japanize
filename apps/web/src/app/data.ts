import { createRepositoryLoader, openRepositories } from '@/data/repositories';

/** Data bawaan dimuat terpisah dari bundle utama. */
export const loadRepositories = createRepositoryLoader(async () => {
  const [vocabulary, grammar, sentences, kanji] = await Promise.all([
    import('../../../../data/kosakata.csv?raw'),
    import('../../../../data/grammar.json?raw'),
    import('../../../../data/lesson.json?raw'),
    import('../../../../data/kanji.json?raw'),
  ]);
  return openRepositories({
    vocabulary: vocabulary.default,
    grammar: grammar.default,
    sentences: sentences.default,
    kanji: kanji.default,
  });
});
