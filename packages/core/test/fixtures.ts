import type { Card } from "@japanize/shared";
import { makeCard, parseSections } from "../src/index.js";

// Fixture yang sama dengan tests/conftest.py di versi Python (pelajaran 3 sengaja kurang satu baris).
const JA = `> header
----
# Pelajaran 1

わたし
あなた
あの　ひと　（かた）
せんせい
きょうし
コンピューター
ここ

# Pelajaran 2

これ
それ
あれ
ほん
`;

const ID = `> header
----
# Pelajaran 1

saya
anda
orang itu
guru, dosen
guru, dosen
komputer
sini

# Pelajaran 2

ini
itu
itu
buku
`;

/** 11 kartu (7 + 4): 2 pasang berprompt sama -> 9 soal setelah digabung. */
export function fixtureCards(): Card[] {
  const ja = parseSections(JA);
  const id = parseSections(ID);
  const cards: Card[] = [];
  for (const [lesson, jaLines] of ja) {
    jaLines.forEach((line, i) => cards.push(makeCard(lesson, i + 1, line, id.get(lesson)![i])));
  }
  return cards;
}
