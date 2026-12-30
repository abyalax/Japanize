import { availableParallelism } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundledGrammar } from '../../src/shared/lib/grammar';
import type { JsonObject, StepResult } from './cases';

export const configDirectory = {
  workRoot: '',
  deckDir: '',
};

export const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO = resolve(HERE, '../../../..');
export const ENTRY = join(REPO, 'apps/cli/src/app/index.tsx');
export const SAMPLE_DECK = join(REPO, 'data/sample');
export const FIXED_NOW = '2026-01-01T00:00:00Z';
export const SEED = 7;
export const CONCURRENCY = Math.min(8, Math.max(2, availableParallelism()));
export const TIMEOUT_MS = 120_000;

export const resultsOf = (s: StepResult): JsonObject[] => (s.session?.results as JsonObject[]) ?? [];

/** Deck fixture: 2 pelajaran x 6 kata (cukup untuk quiz pilihan ganda 4 opsi dan -n 4). */
export const LESSON_FIXTURE_JSON = JSON.stringify(
  [
    {
      id: 3,
      topic: 'tanya_identitas',
      lesson: 1,
      slots: { subjek: { category: ['pronoun', 'person_generic'], exclude_subcategory: ['first_person'] } },
      variants: {
        base: { structure: [{ slot: 'subjek' }, { particle: 'は' }, { fixed: 'だれ' }, { ending: 'ですか' }] },
      },
    },
  ],
  null,
  2,
);

export const FIXTURE_CSV = [
  'id,word,category,subcategory,arti,lesson,notes',
  'a1,わたし,pronoun,first,saya,1,',
  'a2,あなた,pronoun,second,kamu,1,',
  'a3,せんせい,profession,x,guru,1,',
  'a4,がくせい,profession,x,mahasiswa,1,',
  'a5,ともだち,noun,x,teman,1,',
  'a6,にほん,country,x,jepang,1,',
  'b1,ねこ,noun,animal,kucing,2,',
  'b2,いぬ,noun,animal,anjing,2,',
  'b3,ほん,noun,thing,buku,2,',
  'b4,みず,noun,thing,air,2,',
  'b5,ごはん,noun,food,nasi,2,',
  'b6,さかな,noun,food,ikan,2,',
  '',
].join('\n');

export const EXTRA_CSV = [
  'id,word,category,subcategory,arti,lesson,notes',
  'x1,くるま,noun,vehicle,mobil,1,',
  'x2,でんしゃ,noun,vehicle,kereta listrik,1,',
  '',
].join('\n');

export const FIXTURE_WORDS = 40;
export const PATTERN_COUNT = bundledGrammar().length;
