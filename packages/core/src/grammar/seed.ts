/**
 * Seed data pola grammar awal (P2.1.2) — pola N5 dasar, urutan belajar.
 *
 * Ditulis ringkas lewat helper `ex()`: potongan kalimat dipisah "/" (partikel dipisah dari
 * kata supaya penempatan partikel ikut diuji di sentence builder). `ja` default =
 * potongan digabung + "。"; isi manual hanya bila ingin spasi/koma untuk tampilan.
 *
 * Konsistensi data dijaga oleh `grammar.test.ts` (validatePattern untuk semua pola).
 */
import type { GrammarExample, GrammarLevel, GrammarPattern } from '@japanize/shared';

interface ExOpts {
  ja?: string;
  /** urutan alternatif yang benar, tiap urutan dipisah "/" */
  orders?: string[];
  jaAnswers?: string[];
  idAnswers?: string[];
}

type SeedExample = Omit<GrammarExample, 'id' | 'patternId'>;

function ex(tokens: string, idn: string, opts: ExOpts = {}): SeedExample {
  const parts = tokens.split('/');
  return {
    ja: opts.ja ?? `${parts.join('')}\u3002`,
    idn,
    tokens: parts,
    ...(opts.orders ? { acceptOrders: opts.orders.map((o) => o.split('/')) } : {}),
    ...(opts.jaAnswers ? { jaAnswers: opts.jaAnswers } : {}),
    ...(opts.idAnswers ? { idAnswers: opts.idAnswers } : {}),
  };
}

interface SeedPattern {
  id: string;
  title: string;
  formula: string;
  level: GrammarLevel;
  explanation: string;
  signature: string;
  examples: SeedExample[];
}

const SEED: SeedPattern[] = [
  {
    id: 'n-wa-n-desu',
    title: 'N1 は N2 です',
    formula: 'N1 + は + N2 + です',
    level: 'N5',
    explanation:
      "Pola paling dasar untuk 'A adalah B'. は (dibaca wa) menandai topik kalimat, です membuat kalimat " +
      "sopan. Tidak ada kata 'adalah' yang berdiri sendiri.",
    signature: '^.+は.+です$',
    examples: [
      ex('わたし/は/がくせい/です', 'Saya adalah mahasiswa.', {
        idAnswers: ['Saya mahasiswa'],
      }),
      ex('これ/は/ほん/です', 'Ini adalah buku.', { idAnswers: ['Ini buku'] }),
      ex('たなかさん/は/かいしゃいん/です', 'Tanaka adalah karyawan perusahaan.', {
        idAnswers: ['Tanaka karyawan perusahaan', 'Pak Tanaka adalah karyawan perusahaan'],
      }),
    ],
  },
  {
    id: 'n-dewa-arimasen',
    title: 'N1 は N2 では ありません',
    formula: 'N1 + は + N2 + では ありません',
    level: 'N5',
    explanation: "Bentuk negatif です: ではありません (percakapan: じゃありません). Dipakai untuk 'A bukan B'.",
    signature: '^.+は.+(では|じゃ)ありません$',
    examples: [
      ex('わたし/は/せんせい/では/ありません', 'Saya bukan guru.', {
        jaAnswers: ['わたしはせんせいじゃありません'],
        idAnswers: ['Saya bukan dosen'],
      }),
      ex('これ/は/じしょ/では/ありません', 'Ini bukan kamus.', {
        jaAnswers: ['これはじしょじゃありません'],
      }),
      ex('たなかさん/は/がくせい/では/ありません', 'Tanaka bukan mahasiswa.', {
        jaAnswers: ['たなかさんはがくせいじゃありません'],
        idAnswers: ['Pak Tanaka bukan mahasiswa'],
      }),
    ],
  },
  {
    id: 'ka-question',
    title: 'S か',
    formula: 'Kalimat + か',
    level: 'N5',
    explanation:
      'Tambahkan か di akhir kalimat untuk membuat pertanyaan (ya/tidak, atau dengan kata tanya seperti ' +
      "なん 'apa'). Tanda tanya biasanya tidak diperlukan.",
    signature: 'か$',
    examples: [
      ex('あなた/は/がくせい/です/か', 'Apakah Anda mahasiswa?', {
        idAnswers: ['Anda mahasiswa', 'Apakah kamu mahasiswa'],
      }),
      ex('これ/は/あなた/の/かさ/です/か', 'Apakah ini payung Anda?', {
        idAnswers: ['Ini payung Anda', 'Apakah ini payungmu'],
      }),
      ex('あれ/は/なん/です/か', 'Itu (di sana) apa?', {
        idAnswers: ['Itu apa', 'Apa itu', 'Apa itu di sana'],
      }),
    ],
  },
  {
    id: 'no-possessive',
    title: 'N1 の N2',
    formula: 'N1 + の + N2',
    level: 'N5',
    explanation:
      'の menghubungkan dua kata benda: N2 milik/berkaitan dengan N1 (kepunyaan, kategori, asal). ' +
      "Urutannya kebalikan bahasa Indonesia: 'saya の buku' = buku saya.",
    signature: '.の.',
    examples: [
      ex('これ/は/わたし/の/ほん/です', 'Ini buku saya.', { idAnswers: ['Ini adalah buku saya'] }),
      ex('これ/は/にほんご/の/ほん/です', 'Ini buku bahasa Jepang.', {
        idAnswers: ['Ini adalah buku bahasa Jepang'],
      }),
      ex('あれ/は/たなかさん/の/くるま/です', 'Itu mobil Tanaka.', {
        idAnswers: ['Itu adalah mobil Tanaka', 'Itu mobil Pak Tanaka'],
      }),
    ],
  },
  {
    id: 'wo-object',
    title: 'N を Vます',
    formula: '(N1 は) + N2 + を + Vます',
    level: 'N5',
    explanation:
      'を menandai objek langsung kata kerja. Susunan: (Subjek は) Objek を Kata kerja. Kata kerja selalu ' +
      'di akhir kalimat; bentuk ます adalah bentuk sopan non-lampau positif.',
    signature: 'を.*ます$',
    examples: [
      ex('わたし/は/みず/を/のみます', 'Saya minum air.', { idAnswers: ['Saya meminum air'] }),
      ex('わたし/は/パン/を/たべます', 'Saya makan roti.', { idAnswers: ['Saya memakan roti'] }),
      ex('まいあさ/しんぶん/を/よみます', 'Setiap pagi saya membaca koran.', {
        orders: ['しんぶん/を/まいあさ/よみます'],
        jaAnswers: ['わたしはまいあさしんぶんをよみます'],
        idAnswers: ['Setiap pagi membaca koran', 'Saya membaca koran setiap pagi', 'Tiap pagi saya membaca koran'],
      }),
    ],
  },
  {
    id: 'masen-negative',
    title: 'Vません',
    formula: '(N1 は) + N2 + を + Vません',
    level: 'N5',
    explanation: 'Negatif sopan kata kerja: ganti ます dengan ません (のみます → のみません). Objek tetap memakai を.',
    signature: 'ません$',
    examples: [
      ex('わたし/は/コーヒー/を/のみません', 'Saya tidak minum kopi.', {
        idAnswers: ['Saya tidak meminum kopi'],
      }),
      ex('わたし/は/さかな/を/たべません', 'Saya tidak makan ikan.', {
        idAnswers: ['Saya tidak memakan ikan'],
      }),
      ex('まいにち/テレビ/を/みません', 'Setiap hari saya tidak menonton TV.', {
        jaAnswers: ['わたしはまいにちテレビをみません'],
        idAnswers: ['Saya tidak menonton TV setiap hari', 'Setiap hari tidak menonton TV', 'Tiap hari saya tidak nonton TV'],
      }),
    ],
  },
  {
    id: 'past-mashita',
    title: 'Vました / Vませんでした',
    formula: '(Waktu) + (N を) + Vました / Vませんでした',
    level: 'N5',
    explanation:
      'Lampau sopan: positif ました, negatif ませんでした (みます → みました / みませんでした). Kata ' +
      'keterangan waktu (きのう, けさ) boleh dipindah, selama kata kerja tetap di akhir.',
    signature: '(ました|ませんでした)$',
    examples: [
      ex('きのう/わたし/は/えいが/を/みました', 'Kemarin saya menonton film.', {
        orders: ['わたし/は/きのう/えいが/を/みました'],
        idAnswers: ['Kemarin saya nonton film', 'Saya menonton film kemarin'],
      }),
      ex('けさ/なに/も/たべませんでした', 'Tadi pagi saya tidak makan apa-apa.', {
        jaAnswers: ['けさわたしはなにもたべませんでした'],
        idAnswers: ['Tadi pagi tidak makan apa pun', 'Tadi pagi saya tidak makan apapun', 'Pagi ini saya tidak makan apa-apa'],
      }),
      ex('せんしゅう/にほん/へ/いきました', 'Minggu lalu saya pergi ke Jepang.', {
        orders: ['にほん/へ/せんしゅう/いきました'],
        jaAnswers: ['せんしゅうにほんにいきました', 'わたしはせんしゅうにほんへいきました'],
        idAnswers: ['Minggu lalu pergi ke Jepang', 'Saya pergi ke Jepang minggu lalu'],
      }),
    ],
  },
  {
    id: 'ni-direction',
    title: 'N に いきます / きます / かえります',
    formula: '(N1 は) + Tempat + に/へ + いきます/きます/かえります',
    level: 'N5',
    explanation:
      'に/へ menandai tujuan gerak (pergi いきます, datang きます, pulang かえります). Pada tujuan, へ ' +
      '(dibaca e) dan に hampir sama; satu kalimat memakai salah satunya.',
    signature: '[にへ].*(いき|きま|かえり)',
    examples: [
      ex('わたし/は/がっこう/に/いきます', 'Saya pergi ke sekolah.', {
        jaAnswers: ['わたしはがっこうへいきます', 'がっこうにいきます', 'がっこうへいきます'],
        idAnswers: ['Saya ke sekolah'],
      }),
      ex('あした/うち/に/かえります', 'Besok saya pulang ke rumah.', {
        orders: ['うち/に/あした/かえります'],
        jaAnswers: ['あしたうちへかえります'],
        idAnswers: ['Besok pulang ke rumah', 'Saya akan pulang ke rumah besok'],
      }),
      ex('ともだち/は/あした/にほん/へ/きます', 'Teman akan datang ke Jepang besok.', {
        orders: ['ともだち/は/にほん/へ/あした/きます'],
        jaAnswers: ['ともだちはあしたにほんにきます'],
        idAnswers: ['Teman datang ke Jepang besok', 'Besok teman datang ke Jepang'],
      }),
    ],
  },
  {
    id: 'de-place',
    title: 'Tempat で Vます',
    formula: 'Tempat + で + (N を) + Vます',
    level: 'N5',
    explanation:
      'で menandai tempat berlangsungnya aktivitas (makan, membaca, belajar). Bandingkan: に = tujuan gerak ' +
      '(pergi ke), で = tempat melakukan sesuatu (di).',
    signature: 'で[^はす].*(ます|ました|ません)$',
    examples: [
      ex('わたし/は/としょかん/で/ほん/を/よみます', 'Saya membaca buku di perpustakaan.', {
        orders: ['わたし/は/ほん/を/としょかん/で/よみます'],
        idAnswers: ['Saya membaca buku di perpustakaan', 'Di perpustakaan saya membaca buku'],
      }),
      ex('レストラン/で/ごはん/を/たべます', 'Saya makan nasi di restoran.', {
        orders: ['ごはん/を/レストラン/で/たべます'],
        jaAnswers: ['わたしはレストランでごはんをたべます'],
        idAnswers: ['Makan nasi di restoran', 'Di restoran saya makan nasi'],
      }),
      ex('うち/で/テレビ/を/みます', 'Saya menonton TV di rumah.', {
        orders: ['テレビ/を/うち/で/みます'],
        jaAnswers: ['わたしはうちでテレビをみます'],
        idAnswers: ['Saya nonton TV di rumah', 'Menonton TV di rumah', 'Di rumah saya menonton TV'],
      }),
    ],
  },
  {
    id: 'ga-existence',
    title: 'Tempat に N が あります / います',
    formula: 'Tempat + に + N + が + あります/います',
    level: 'N5',
    explanation:
      'Menyatakan keberadaan: あります untuk benda mati, います untuk makhluk hidup (orang, hewan). ' +
      'Susunan: Tempat に Benda が あります/います. Negatif: ありません / いません.',
    signature: 'が(あります|います|ありません|いません)$',
    examples: [
      ex('つくえ/の/うえ/に/ほん/が/あります', 'Ada buku di atas meja.', {
        idAnswers: ['Di atas meja ada buku', 'Ada sebuah buku di atas meja'],
      }),
      ex('にわ/に/ねこ/が/います', 'Di taman ada kucing.', {
        idAnswers: ['Ada kucing di taman'],
      }),
      ex('かばん/の/なか/に/さいふ/が/あります', 'Di dalam tas ada dompet.', {
        idAnswers: ['Ada dompet di dalam tas'],
      }),
    ],
  },
  {
    id: 'tai-want',
    title: 'Vたいです',
    formula: '(N1 は) + N2 + を/が + V(stem) + たいです',
    level: 'N5',
    explanation:
      'Ubah kata kerja ます ke stem (みます → み, たべます → たべ) lalu tambah たいです = ingin/mau ' +
      'melakukan. Objek boleh memakai を atau が.',
    signature: 'たいです(か)?$',
    examples: [
      ex('わたし/は/にほん/へ/いき/たいです', 'Saya ingin pergi ke Jepang.', {
        jaAnswers: ['わたしはにほんにいきたいです', 'にほんへいきたいです', 'にほんにいきたいです'],
        idAnswers: ['Saya mau pergi ke Jepang', 'Saya ingin ke Jepang', 'Saya mau ke Jepang'],
      }),
      ex('わたし/は/みず/が/のみ/たいです', 'Saya ingin minum air.', {
        jaAnswers: ['わたしはみずをのみたいです', 'みずがのみたいです', 'みずをのみたいです'],
        idAnswers: ['Saya mau minum air', 'Saya ingin meminum air'],
      }),
      ex('なに/を/たべ/たいです/か', 'Kamu ingin makan apa?', {
        jaAnswers: ['あなたはなにをたべたいですか'],
        idAnswers: ['Mau makan apa', 'Ingin makan apa', 'Anda ingin makan apa', 'Kamu mau makan apa'],
      }),
    ],
  },
  {
    id: 'te-imasu',
    title: 'Vて います',
    formula: '(N1 は) + (N を) + Vて + います',
    level: 'N5',
    explanation:
      'Bentuk て + います = sedang melakukan, atau keadaan yang berlanjut (すんでいます = tinggal). Bentuk ' +
      "て: よみます → よんで, たべます → たべて. Untuk 'tinggal di', tempat ditandai に.",
    signature: '(て|で)います$',
    examples: [
      ex('わたし/は/いま/ほん/を/よんで/います', 'Sekarang saya sedang membaca buku.', {
        orders: ['わたし/は/ほん/を/いま/よんで/います', 'いま/わたし/は/ほん/を/よんで/います'],
        idAnswers: ['Saya sedang membaca buku sekarang', 'Sekarang saya membaca buku', 'Saya sedang membaca buku'],
      }),
      ex('たなかさん/は/ひるごはん/を/たべて/います', 'Tanaka sedang makan siang.', {
        idAnswers: ['Pak Tanaka sedang makan siang', 'Tanaka lagi makan siang'],
      }),
      ex('わたし/は/とうきょう/に/すんで/います', 'Saya tinggal di Tokyo.', {
        idAnswers: ['Saya bertempat tinggal di Tokyo'],
      }),
    ],
  },
  {
    id: 'kara-made',
    title: 'N1 から N2 まで',
    formula: 'N1 + から + N2 + まで',
    level: 'N5',
    explanation: 'Dari N1 sampai N2, untuk waktu maupun tempat. から = titik awal, まで = titik akhir.',
    signature: 'から.+まで',
    examples: [
      ex('わたし/は/9じ/から/5じ/まで/はたらきます', 'Saya bekerja dari jam 9 sampai jam 5.', {
        idAnswers: ['Saya bekerja jam 9 sampai jam 5', 'Saya bekerja dari jam 9 hingga jam 5'],
      }),
      ex('うち/から/がっこう/まで/あるきます', 'Saya berjalan kaki dari rumah sampai sekolah.', {
        jaAnswers: ['わたしはうちからがっこうまであるきます'],
        idAnswers: ['Saya berjalan dari rumah sampai sekolah', 'Berjalan kaki dari rumah sampai sekolah'],
      }),
    ],
  },
  {
    id: 'kara-reason',
    title: 'S1 から、S2',
    formula: 'Alasan (S1) + から、 + Akibat (S2)',
    level: 'N5',
    explanation:
      'S1 から、S2 = karena S1, maka S2. から diletakkan SETELAH alasan (bahasa Indonesia menaruh ' + "'karena' sebelum alasan).",
    signature: 'から.+(ます|です|ました|ません)$',
    examples: [
      ex('あした/しけん/が/あります/から/べんきょうします', 'Karena besok ada ujian, saya belajar.', {
        ja: 'あした しけんが ありますから、べんきょうします。',
        idAnswers: [
          'Besok ada ujian jadi saya belajar',
          'Karena besok ada ujian, saya akan belajar',
          'Besok ada ujian, makanya saya belajar',
        ],
      }),
      ex('のど/が/かわきました/から/みず/を/のみます', 'Karena haus, saya minum air.', {
        ja: 'のどが かわきましたから、みずを のみます。',
        idAnswers: ['Karena saya haus, saya minum air', 'Saya minum air karena haus', 'Saya haus jadi saya minum air'],
      }),
    ],
  },
  {
    id: 'to-and',
    title: 'N1 と N2',
    formula: 'N1 + と + N2',
    level: 'N5',
    explanation:
      "と menghubungkan dua kata benda secara lengkap ('A dan B'). Hanya untuk kata benda — bukan untuk " +
      'menyambung kalimat atau kata kerja.',
    signature: 'と.+(が|を)',
    examples: [
      ex('つくえ/の/うえ/に/ほん/と/ペン/が/あります', 'Di atas meja ada buku dan pena.', {
        orders: ['つくえ/の/うえ/に/ペン/と/ほん/が/あります'],
        idAnswers: ['Ada buku dan pena di atas meja', 'Di atas meja ada pena dan buku'],
      }),
      ex('パン/と/たまご/を/たべます', 'Saya makan roti dan telur.', {
        orders: ['たまご/と/パン/を/たべます'],
        jaAnswers: ['わたしはパンとたまごをたべます'],
        idAnswers: ['Makan roti dan telur', 'Saya memakan roti dan telur'],
      }),
    ],
  },
];

function build(seed: SeedPattern[]): GrammarPattern[] {
  return seed.map((p) => ({
    ...p,
    examples: p.examples.map((e, i): GrammarExample => ({ ...e, id: `${p.id}#${i + 1}`, patternId: p.id })),
  }));
}

/** Pola grammar bawaan, urutan = urutan belajar yang disarankan. */
export const GRAMMAR_SEED: readonly GrammarPattern[] = build(SEED);
