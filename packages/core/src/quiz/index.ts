/**
 * Engine quiz (tanpa UI): membangun soal, menilai jawaban, mencatat skor.
 * Port dari kosakata/core/quiz.py (P1.3 Interactive quiz).
 */
import type { Card, Direction, Locale, Mode, QuizAnswer, QuizSessionSummary, Verdict } from '@japanize/shared';
import { cardKey } from '@japanize/shared';
import { canonJa, isAscii, romajiToKana } from '../kana/index.js';
import { canonId, editDistance, mask, squash } from '../vocabulary/text.js';
import { canonMeaning, meaningOf } from './meaning.js';
import { type Rng, shuffle } from './rng.js';

export { canonEn, canonMeaning, type Meaning, meaningOf } from './meaning.js';

export { type Rng, seededRng, shuffle } from './rng.js';

/** Arah soal yang sudah pasti (tidak ada "mixed"). */
export type QuestionDirection = Exclude<Direction, 'mixed'>;

/** Quiz tidak bisa dibuat (mis. tidak ada kata). */
export class QuizError extends Error {}

export interface QuizConfig {
  direction: Direction;
  /** bahasa arti (locale antarmuka); menentukan arti yang ditanyakan dan diterima */
  locale: Locale;
  /** null = semua pelajaran */
  lessons: readonly number[] | null;
  mode: Mode;
  /** 0 = semua soal */
  count: number;
  shuffle: boolean;
  /** hanya kata yang sering salah */
  weak: boolean;
  /** hanya kata yang sudah jatuh tempo menurut jadwal SRS (P3.5.2). Tidak boleh bersama `weak`. */
  due: boolean;
  typo: boolean;
  hints: boolean;
  choices: number;
}

export const DEFAULT_QUIZ_CONFIG: QuizConfig = {
  direction: 'meaning-ja',
  locale: 'id',
  lessons: null,
  mode: 'type',
  count: 0,
  shuffle: true,
  weak: false,
  due: false,
  typo: true,
  hints: true,
  choices: 4,
};

export function quizConfig(partial: Partial<QuizConfig> = {}): QuizConfig {
  return { ...DEFAULT_QUIZ_CONFIG, ...partial };
}

export interface Question {
  /** kata yang digabung (prompt sama -> jawaban gabungan) */
  cards: readonly Card[];
  direction: QuestionDirection;
  /** bahasa arti yang dipakai soal ini */
  locale: Locale;
  prompt: string;
  /** semua bentuk yang diterima (untuk penilaian) */
  answers: readonly string[];
  /** jawaban untuk ditampilkan ke pengguna */
  shown: readonly string[];
  /** pilihan ganda; kosong bila bukan mode choice / pengecoh tidak cukup */
  choices: readonly string[];
}

export function questionLessons(q: Question): number[] {
  return [...new Set(q.cards.map((c) => c.lesson))].sort((a, b) => a - b);
}

/** Hasil penilaian satu jawaban. `interpreted` = hasil konversi romaji -> kana (bila ada). */
export interface Judgement {
  kind: Verdict;
  interpreted: string;
}

/** Penyimpan statistik yang dibutuhkan engine (diimplementasi StatsStore di analytics). */
export interface QuizStats {
  /** catat verdict satu kata: statistik + jadwal SRS (hint menurunkan kualitas jawaban benar) */
  recordVerdict(key: string, verdict: Verdict, hints: number): void;
  weakCards(cards: readonly Card[], limit: number): Card[];
  dueCards(cards: readonly Card[], limit: number): Card[];
}

export const OK_KINDS: readonly Verdict[] = ['correct', 'close'];

export function isOk(verdict: Verdict): boolean {
  return OK_KINDS.includes(verdict);
}

function unique(items: Iterable<string>): string[] {
  return [...new Set([...items].filter(Boolean))];
}

/** Kanonikalisasi jawaban: Jepang untuk `meaning-ja`, arti (sesuai locale) untuk `ja-meaning`. */
function canonFor(direction: QuestionDirection, locale: Locale): (text: string) => string {
  return direction === 'meaning-ja' ? (t) => canonJa(t) : canonMeaning(locale);
}

/** Urutan deterministik seperti Deck.cards(): per pelajaran naik, lalu nomor urut. */
function ordered(cards: readonly Card[]): Card[] {
  return [...cards].sort((a, b) => a.lesson - b.lesson || a.index - b.index);
}

function selectCards(cards: readonly Card[], lessons: readonly number[] | null): Card[] {
  if (lessons === null) return ordered(cards);
  const wanted = new Set(lessons);
  return ordered(cards.filter((c) => wanted.has(c.lesson)));
}

// --------------------------------------------------------------------------------------
// Membangun soal
// --------------------------------------------------------------------------------------
function makeQuestion(direction: QuestionDirection, cards: readonly Card[], locale: Locale): Question {
  if (direction === 'meaning-ja') {
    const answers = unique(cards.flatMap((c) => c.jaVariants));
    return { cards, direction, locale, prompt: meaningOf(cards[0], locale).text, answers, shown: answers, choices: [] };
  }
  return {
    cards,
    direction,
    locale,
    prompt: cards[0].ja,
    answers: unique(cards.flatMap((c) => meaningOf(c, locale).variants)),
    shown: unique(cards.map((c) => squash(meaningOf(c, locale).text))),
    choices: [],
  };
}

/** Panjang awalan yang sama. */
function commonPrefix(a: string, b: string): number {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return i;
}

const reversed = (text: string): string => [...text].reverse().join('');

/**
 * Seberapa mirip `other` dengan `target` sebagai pengecoh: akhiran Jepang yang sama (…ようび, …がつ),
 * awalan Jepang yang sama, atau kata pertama Indonesia yang sama ("hari …"). 0 = tidak mirip.
 */
export function confusability(target: Card, other: Card): number {
  const a = canonJa(target.jaVariants[0]);
  const b = canonJa(other.jaVariants[0]);
  const suffix = commonPrefix(reversed(a), reversed(b));
  const prefix = commonPrefix(a, b);
  const [head, ...rest] = canonId(target.idn).split(' ');
  const sameHead = rest.length > 0 && canonId(other.idn).split(' ')[0] === head;
  return (suffix >= 2 ? suffix * 2 : 0) + (prefix >= 2 ? prefix : 0) + (sameHead ? 3 : 0);
}

function withChoices(q: Question, allCards: readonly Card[], n: number, rng: Rng): Question {
  const canon = canonFor(q.direction, q.locale);
  const canonArti = canonMeaning(q.locale);
  const lessons = new Set(questionLessons(q));
  const seen = new Set(q.answers.map(canon));
  // Kata lain yang artinya/tulisannya sama dengan soal juga benar, jadi tidak boleh jadi pengecoh.
  const meanings = new Set(q.cards.flatMap((c) => meaningOf(c, q.locale).variants.map(canonArti)));
  const spellings = new Set(q.cards.flatMap((c) => c.jaVariants.map((v) => canonJa(v))));
  const candidates: { text: string; score: number; sameLesson: boolean }[] = [];
  for (const card of ordered(allCards)) {
    if (meaningOf(card, q.locale).variants.some((v) => meanings.has(canonArti(v)))) continue;
    if (card.jaVariants.some((v) => spellings.has(canonJa(v)))) continue;
    const text = q.direction === 'meaning-ja' ? card.jaVariants[0] : squash(meaningOf(card, q.locale).text);
    const key = canon(text);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const score = Math.max(...q.cards.map((target) => confusability(target, card)));
    candidates.push({ text, score, sameLesson: lessons.has(card.lesson) });
  }
  // Acak dulu, lalu urutkan stabil: yang paling mirip menang, sisanya utamakan pelajaran yang sama.
  shuffle(candidates, rng);
  candidates.sort((a, b) => b.score - a.score || Number(b.sameLesson) - Number(a.sameLesson));
  const distractors = candidates.slice(0, Math.max(n - 1, 1)).map((c) => c.text);
  if (distractors.length === 0) return q;
  const options = shuffle([q.shown[0], ...distractors], rng);
  return { ...q, choices: options };
}

/**
 * Susun daftar soal dari kumpulan kartu.
 *
 * `cards` = seluruh kata (dipakai juga sebagai sumber pengecoh pilihan ganda); pemilihan pelajaran
 * mengikuti `config.lessons`. Kata dengan prompt sama digabung jadi satu soal.
 */
export function buildQuestions(
  cards: readonly Card[],
  config: QuizConfig,
  stats?: QuizStats,
  rng: Rng = Math.random,
): Question[] {
  if (config.weak && config.due) {
    throw new QuizError('Pilih salah satu: --weak (kata sering salah) atau --due (jatuh tempo), jangan keduanya.');
  }
  let pool = selectCards(cards, config.lessons);
  if (pool.length === 0) {
    throw new QuizError('Tidak ada kata pada pelajaran yang dipilih. Cek /lessons atau /data.');
  }
  if (config.weak) {
    if (!stats) throw new QuizError('Statistik tidak tersedia.');
    pool = stats.weakCards(pool, pool.length);
    if (pool.length === 0) {
      throw new QuizError('Belum ada kata lemah pada pilihan ini — kerjakan quiz biasa dulu.');
    }
  }
  if (config.due) {
    if (!stats) throw new QuizError('Statistik tidak tersedia.');
    pool = stats.dueCards(pool, pool.length);
    if (pool.length === 0) {
      throw new QuizError('Tidak ada kata yang jatuh tempo sekarang — kerjakan /quiz biasa, atau kembali nanti.');
    }
  }

  const groups = new Map<string, { direction: QuestionDirection; cards: Card[] }>();
  for (const card of pool) {
    const direction: QuestionDirection =
      config.direction === 'mixed' ? (rng() < 0.5 ? 'meaning-ja' : 'ja-meaning') : config.direction;
    const promptKey =
      direction === 'meaning-ja' ? canonMeaning(config.locale)(meaningOf(card, config.locale).text) : canonJa(card.ja);
    const key = `${direction}\u0000${promptKey}`;
    const group = groups.get(key);
    if (group) group.cards.push(card);
    else groups.set(key, { direction, cards: [card] });
  }
  let questions = [...groups.values()].map((g) => makeQuestion(g.direction, g.cards, config.locale));

  // Mode prioritas (--weak, --due): urutan paling mendesak dipertahankan saat `count` memotong daftar.
  const prioritized = config.weak || config.due;
  if (config.shuffle && !prioritized) shuffle(questions, rng);
  if (config.count > 0) questions = questions.slice(0, config.count);
  if (config.shuffle && prioritized) shuffle(questions, rng);

  if (config.mode === 'choice') {
    questions = questions.map((q) => withChoices(q, cards, config.choices, rng));
  }
  return questions;
}

// --------------------------------------------------------------------------------------
// Menilai jawaban
// --------------------------------------------------------------------------------------

/** Nilai jawaban ketikan. Arti -> Jepang menerima kana/katakana/romaji; Jepang -> arti menerima typo kecil. */
export function judge(q: Question, text: string, opts: { typo?: boolean } = {}): Judgement {
  const typo = opts.typo ?? true;
  const given = text.trim();
  if (!given) return { kind: 'wrong', interpreted: '' };

  if (q.direction === 'meaning-ja') {
    const accepted = new Set(q.answers.map((a) => canonJa(a)));
    const interpreted = isAscii(given) ? romajiToKana(given) : '';
    const kind: Verdict = accepted.has(canonJa(given, { romaji: true })) ? 'correct' : 'wrong';
    return { kind, interpreted };
  }

  const canon = canonMeaning(q.locale);
  const got = canon(given);
  const accepted = q.answers.map((t) => canon(t));
  if (accepted.includes(got)) return { kind: 'correct', interpreted: '' };
  if (typo && got) {
    for (const a of accepted) {
      const limit = a.length < 9 ? 1 : 2;
      if (a.length >= 4 && editDistance(got, a) <= limit) return { kind: 'close', interpreted: '' };
    }
  }
  return { kind: 'wrong', interpreted: '' };
}

/** Nilai pilihan ganda berdasarkan posisi (0-based) pada `q.choices`. */
export function judgeChoice(q: Question, position: number): Judgement {
  if (!Number.isInteger(position) || position < 0 || position >= q.choices.length) {
    throw new QuizError(`Pilihan ${position + 1} tidak ada.`);
  }
  const canon = canonFor(q.direction, q.locale);
  const accepted = new Set(q.answers.map(canon));
  return { kind: accepted.has(canon(q.choices[position])) ? 'correct' : 'wrong', interpreted: '' };
}

// --------------------------------------------------------------------------------------
// Sesi quiz berjalan
// --------------------------------------------------------------------------------------
export interface Result {
  question: Question;
  verdict: Verdict;
  given: string;
  interpreted: string;
  seconds: number;
  hints: number;
  points: number;
  /** ISO timestamp saat dijawab */
  answeredAt: string;
}

export function resultOk(result: Result): boolean {
  return isOk(result.verdict);
}

/** Skor: benar 1 poin (−0.25 per hint, maksimal 2 hint), hampir benar 0.5, selain itu 0. */
export function pointsFor(kind: Verdict, hints: number): number {
  if (kind === 'correct') return 1 - 0.25 * Math.min(hints, 2);
  if (kind === 'close') return 0.5;
  return 0;
}

export interface QuizRunOptions {
  /** detik, monoton; default performance.now()/1000 */
  clock?: () => number;
  /** waktu dinding untuk timestamp; default new Date() */
  now?: () => Date;
}

export class QuizRun {
  readonly questions: readonly Question[];
  readonly results: Result[] = [];
  /** ISO timestamp mulai sesi */
  readonly startedAt: string;
  streak = 0;
  bestStreak = 0;

  private readonly clock: () => number;
  private readonly now: () => Date;
  private readonly started: number;
  private questionStarted: number;
  private hintsUsed = 0;

  constructor(
    questions: readonly Question[],
    readonly config: QuizConfig,
    private readonly stats?: Pick<QuizStats, 'recordVerdict'>,
    options: QuizRunOptions = {},
  ) {
    this.questions = [...questions];
    this.clock = options.clock ?? (() => performance.now() / 1000);
    this.now = options.now ?? (() => new Date());
    this.started = this.clock();
    this.questionStarted = this.started;
    this.startedAt = this.now().toISOString();
  }

  // --- status -----------------------------------------------------------
  get total(): number {
    return this.questions.length;
  }

  /** Nomor soal (1-based) yang sedang dikerjakan. */
  get position(): number {
    return Math.min(this.results.length + 1, this.total);
  }

  get finished(): boolean {
    return this.results.length >= this.total;
  }

  get current(): Question {
    if (this.finished) throw new QuizError('Quiz sudah selesai.');
    return this.questions[this.results.length];
  }

  get points(): number {
    return this.results.reduce((sum, r) => sum + r.points, 0);
  }

  // --- aksi -------------------------------------------------------------
  /** Hint berikutnya untuk soal aktif; null bila hint dimatikan atau quiz selesai. */
  hint(): string | null {
    if (!this.config.hints || this.finished) return null;
    this.hintsUsed += 1;
    return mask(this.current.shown[0], this.hintsUsed);
  }

  submit(text: string): Result {
    const judgement = judge(this.current, text, { typo: this.config.typo });
    return this.finish(judgement.kind, text, judgement.interpreted);
  }

  submitChoice(position: number): Result {
    const q = this.current;
    const judgement = judgeChoice(q, position);
    return this.finish(judgement.kind, q.choices[position]);
  }

  /** Untuk mode flashcard: pengguna menilai dirinya sendiri. */
  grade(ok: boolean): Result {
    return this.finish(ok ? 'correct' : 'wrong');
  }

  skip(): Result {
    return this.finish('skipped');
  }

  private finish(kind: Verdict, given = '', interpreted = ''): Result {
    const q = this.current;
    const tick = this.clock();
    const result: Result = {
      question: q,
      verdict: kind,
      given,
      interpreted,
      seconds: tick - this.questionStarted,
      hints: this.hintsUsed,
      points: pointsFor(kind, this.hintsUsed),
      answeredAt: this.now().toISOString(),
    };
    this.results.push(result);
    if (isOk(kind)) {
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
    } else {
      this.streak = 0;
    }
    if (this.stats) {
      for (const card of q.cards) this.stats.recordVerdict(cardKey(card), kind, this.hintsUsed);
    }
    this.hintsUsed = 0;
    this.questionStarted = tick;
    return result;
  }

  // --- hasil ------------------------------------------------------------
  wrongQuestions(): Question[] {
    return this.results.filter((r) => !resultOk(r)).map((r) => r.question);
  }

  summary(): QuizSessionSummary {
    const { results } = this;
    const total = results.length;
    const count = (kind: Verdict) => results.filter((r) => r.verdict === kind).length;
    const ok = results.filter(resultOk).length;
    const seconds = this.clock() - this.started;
    return {
      total,
      correct: count('correct'),
      close: count('close'),
      wrong: count('wrong'),
      skipped: count('skipped'),
      points: this.points,
      accuracy: total ? (ok / total) * 100 : 0,
      seconds,
      average: total ? seconds / total : 0,
      bestStreak: this.bestStreak,
    };
  }
}

/**
 * Ubah hasil satu soal menjadi baris jawaban per kata (untuk tabel quiz_answers).
 * Soal gabungan punya >1 kata: semuanya dapat verdict yang sama, poin hanya dicatat di kata pertama
 * supaya jumlah poin sesi tetap sama dengan skor quiz.
 */
export function resultAnswers(result: Result): QuizAnswer[] {
  return result.question.cards.map((card, i) => ({
    cardKey: cardKey(card),
    verdict: result.verdict,
    givenText: result.given,
    seconds: result.seconds,
    hintsUsed: result.hints,
    points: i === 0 ? result.points : 0,
    answeredAt: result.answeredAt,
  }));
}
