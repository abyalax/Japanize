# CLI UI Design System

## 1. Design direction

The interface uses a dark, information-dense terminal aesthetic with
restrained accent colors. Its visual identity is built around:

-   A near-black terminal background.
-   Blue outlines and blue emphasis for primary interface elements.
-   Lavender for Japanese vocabulary and selected content.
-   Cyan for Indonesian translations and data values.
-   Gold for commands and actionable shortcuts.
-   Monospace typography and keyboard-first interaction.

The goal is to keep the interface readable, compact, and familiar to
terminal users without relying on excessive panels or decoration.

> **Color accuracy note:** The hexadecimal values in this document are
> representative values estimated from the supplied screenshots. They
> are not extracted from the application's source code or terminal
> configuration. Treat them as design tokens to validate against the
> actual implementation.

## 2. Color PALETTE.

### 2.1 Background and surfaces

  Token             Hex         Intended use
  ----------------- ----------- ------------------------------------------
  `terminal-bg`     `#131313`   Main terminal background
  `surface`         `#24283B`   Popup, autocomplete and highlighted rows
  `surface-hover`   `#25293C`   Secondary surface or selected row

### 2.2 Accent colors

  -----------------------------------------------------------------------
  Token                   Hex                     Intended use
  ----------------------- ----------------------- -----------------------
  `primary`               `#7AA2F7`               Main accent, prompt,
                                                  border and active state

  `lavender`              `#BB9AF7`               Japanese vocabulary and
                                                  language-specific
                                                  content

  `cyan`                  `#7DCFFF`               Indonesian translations
                                                  and data emphasis

  `gold`                  `#E0AF68`               Commands, shortcuts and
                                                  actionable hints
  -----------------------------------------------------------------------

### 2.3 Text colors

  Token          Hex         Intended use
  -------------- ----------- -----------------------------------------
  `foreground`   `#C0CAF5`   Main readable text
  `secondary`    `#9AA5CE`   Labels, metadata and supporting text
  `muted`        `#565F89`   De-emphasized text and inactive details

## 3. Semantic color mapping

Colors should communicate the role of information consistently. Avoid
assigning the same accent to unrelated content unless the interface
needs a deliberate exception.

  -----------------------------------------------------------------------
  Semantic role           Token                   Example
  ----------------------- ----------------------- -----------------------
  Primary interface       `primary`               Prompt marker, active
                                                  border, section
                                                  emphasis

  Japanese content        `lavender`              Japanese vocabulary in
                                                  `/words`

  Translation / data      `cyan`                  Indonesian meaning and
                                                  data values

  Command / action        `gold`                  `/quiz`, `/switch`,
                                                  `/help`

  Main text               `foreground`            Descriptions and
                                                  general content

  Metadata                `secondary`             Lesson number, labels
                                                  and counts

  Inactive detail         `muted`                 Less important hints
                                                  and separators

  Popup surface           `surface`               Command autocomplete
                                                  background
  -----------------------------------------------------------------------

### Example

``` text
/quiz       Mulai quiz dengan pengaturan aktif
/words      Lihat daftar kata
```

The command should use the gold accent, while its description uses the
regular foreground or secondary text.

## 4. Typography

### 4.1 Font family

Use a monospace font throughout the terminal interface. The font should
support:

-   Latin characters.
-   Japanese hiragana, katakana and kanji.
-   Consistent alignment for tables and columns.
-   Clear distinction between punctuation and similar-looking
    characters.

Use the terminal's configured monospace font where possible. Do not
assume every monospace font has equally good Japanese glyph coverage;
verify fallback behavior on the target environment.

### 4.2 Typography hierarchy

  Element                Treatment
  ---------------------- -------------------------------
  Application title      Bold, primary or accent color
  Section heading        Bold, primary color
  Japanese vocabulary    Lavender, medium or bold
  Translation            Cyan, medium or bold
  Command                Gold, bold
  Description            Foreground
  Metadata / labels      Secondary
  Hint / inactive text   Muted or secondary

Keep the hierarchy compact. Avoid large decorative headings that consume
terminal space.

## 5. Layout principles

### 5.1 Header panel

The header panel presents application identity and the current working
context.

Recommended information order:

1.  Application name and version.
2.  Data directory and dataset summary.
3.  Active language direction, selected lesson and quiz mode.
4.  Frequently used commands.

Example:

``` text
╭─────────────────────────────────────────────────────────────────────────────────────────╮
│         日本化  japanize   v0.1.0                                                       │
│  Data   C:\Users\abya\typescript\japanize\data  ·  6 pelajaran, 295 kata                │
│  Aktif  Indonesia → Jepang  ·  semua  ·  ketik                                          │
│         /quiz mulai   /switch balik arah   /lessons pilih pelajaran   /help bantuan     │
╰─────────────────────────────────────────────────────────────────────────────────────────╯
❯ /words
Daftar kata

  P    #   Jepang                                    Indonesia
 ───────────────────────────────────────────────────────────────────────────────────────────
  1    1   わたし                                    saya
  1    2   あなた                                    anda
  1    3   あの ひと （かた）                        orang itu
  1    4   ～ さん                                   saudara
  1    5   ～ ちゃん                                 adik
  1    6   ～ じん                                   warga negara, orang
  1    7   せんせい                                  guru, dosen

❯ /quiz

51 soal  ·  Jepang → Indonesia  ·  pelajaran 6  ·  ketik
? hint  /skip lewati  /stop selesai

╭────────────────────── Soal 1/51 ───────────────────────╮
│                                                        │
│                          なに                          │
│                                                        │
╰────────────────── Jepang → Indonesia ──────────────────╯
jawab (Indonesia) ❯ apa
  ✓ Benar  apa

╭────────────────────── Soal 2/51 ───────────────────────╮
│                                                        │
│                         ごはん                         │
│                                                        │
╰────────────────── Jepang → Indonesia ──────────────────╯
jawab (Indonesia) ❯ nasi
  ✓ Benar  nasi

jawab (Indonesia) ❯ ?
  hint: s _ _ _ _ _
jawab (Indonesia) ❯ ?
  hint: s e _ _ _ _
jawab (Indonesia) ❯ ?
  hint: s e l _ _ _
jawab (Indonesia) ❯ selalu
  ✓ Benar  selalu  (hint ×3, +0.5)  streak ×7

╭───────────────────────── Quiz selesai ──────────────────────────╮
│                                                                 │
│   Skor             41 / 51                                      │
│   Akurasi          86%                                          │
│   Rincian          44 benar  ·  0 hampir  ·  7 salah  ·  0      │
│                    lewat                                        │
│   Streak terbaik   14                                           │
│                                                                 │
╰───────────────── Bagus — tinggal sedikit lagi. ─────────────────╯
          Kata yang perlu diulang

  Soal           Jawaban
 ─────────────────────────────────────────
  さかな         ikan
  くだもの       buah-buahan
  たまご         telur
  それから       setelah itu, kemudian
  とります       mengambil
  ともだちに～   bertemu dengan teman
  しゃしんか     fotografer, photographer

Ulangi 7 kata yang salah sekarang? [y/N] ❯ y

7 soal  ·  Jepang → Indonesia  ·  pelajaran 6  ·  ketik
? hint  /skip lewati  /stop selesai
❯ /stats
11 sesi  ·  202 jawaban  ·  akurasi 85%
Pelajaran

      No   Kata   Akurasi   Status
 ──────────────────────────────────
  ●    1     37       94%   ok
  ●    2     45       90%   ok
  ●    3     46       89%   ok
  ●    4     56       92%   ok
  ●    5     59       85%   ok
  ●    6     52       80%   ok

Kata paling lemah

  P   Jepang           Indonesia                  Salah   Benar
 ───────────────────────────────────────────────────────────────
  2   この～           ini                            1       0
  3   エスカレーター   eskalator                      1       0
  4   すいようび       hari rabu                      1       0
  6   たまご           telur                          4       2
  6   しゃしんか       fotografer, photographer       2       1















 Jepang → Indonesia  │  pelajaran 6  │  ketik  │  295 kata  │  / perintah
```
last line on UI those is fixed UI label status

Use the primary color for the panel outline. Keep labels visually
quieter than their values.

### 5.2 Prompt area

The prompt should be easy to locate and should communicate the next
expected action.

-   Use the primary accent for the prompt marker.
-   Keep the input text in the main foreground color.
-   Use muted or secondary text for placeholder guidance.
-   Do not let hints visually compete with the user's input.

### 5.3 Command autocomplete

Autocomplete should behave as a compact overlay or panel near the
prompt.

-   Use the surface background.
-   Align command names and descriptions into stable columns.
-   Highlight the active selection clearly.
-   Keep command names visually stronger than their descriptions.
-   Support scrolling when the command list exceeds the available
    height.

### 5.4 Vocabulary table

The vocabulary list should prioritize scanning and column alignment.

Recommended columns:

  Column        Meaning
  ------------- ---------------------
  `P`           Lesson number
  `#`           Word index
  `Jepang`      Japanese vocabulary
  `Indonesia`   Indonesian meaning

Japanese entries use lavender. Indonesian meanings use cyan. Column
headings and row metadata use secondary text.

## 6. Component specifications

### 6.1 Header

**Purpose:** Show application identity, dataset status and common
actions.

**Visual rules:** - Primary-colored outline. - Compact padding. -
Application name emphasized. - Version and metadata de-emphasized. -
Commands highlighted in gold.

### 6.2 Command hint

**Purpose:** Show a command and its short explanation.

**Visual rules:** - Command: gold and bold. - Description: foreground or
secondary. - Keep the command and description on one line when possible.

### 6.3 Prompt

**Purpose:** Accept commands or user input.

**Visual rules:** - Primary prompt marker. - Foreground input text. -
Muted placeholder or contextual hint. - Active cursor must remain
visually distinguishable.

### 6.4 Autocomplete item

**Purpose:** Help users discover and select available commands.

**Visual rules:** - Surface background for the suggestion panel. -
Command name in a consistent left column. - Description in a consistent
right column. - Selected item uses a clearly differentiated background
or foreground treatment.

### 6.5 Vocabulary row

**Purpose:** Display a Japanese word and its Indonesian meaning.

**Visual rules:** - Fixed-width columns for lesson and index. - Japanese
content in lavender. - Indonesian meaning in cyan. - Long values should
be handled without breaking the alignment of other rows.

### 6.6 Status bar

**Purpose:** Keep current session context visible.

Example:

``` text
Jepang → Indonesia  |  pelajaran 6  |  ketik  |  295 kata  |  / perintah
```

Use a compact, full-width strip. Separate values consistently and keep
the text readable against its background.

## 7. Interaction patterns

### 7.1 Keyboard-first interaction

The CLI should be fully usable without a mouse.

-   Commands are entered through the prompt.
-   Suggestions should be navigable by keyboard.
-   Selection and cancellation behavior should be consistent across
    interactive screens.
-   Important shortcuts should be discoverable through `/help` or
    contextual hints.

### 7.2 Command discoverability

Frequently used commands may appear in the header. The complete command
list belongs in the help or autocomplete interface.

Do not display every available command in the persistent header; keep it
focused on the most common actions.

### 7.3 Information feedback

Use semantic colors consistently for success, warnings and errors. The
supplied screenshots do not establish dedicated success or error colors,
so those states should be specified separately rather than inferred from
the current PALETTE.

## 8. Screen inventory

The current reference screenshots establish these screens or UI states:

  -----------------------------------------------------------------------
  Screen / state                      Visible elements
  ----------------------------------- -----------------------------------
  Main / idle                         Header, prompt hint and status bar

  Command autocomplete                Header, prompt, command list and
                                      status bar

  Vocabulary list                     Header, `/words` command,
                                      vocabulary table and status bar
  -----------------------------------------------------------------------

Additional screens such as quiz questions, answer feedback, settings and
lesson selection should be documented when their actual UI is available.

## 9. Design tokens

The following CSS-style tokens can be used as a portable reference for
implementations or design documentation.

``` css
:root {
  /* Background */
  --terminal-bg: #131313;
  --surface: #24283B;
  --surface-hover: #25293C;

  /* Accent */
  --primary: #7AA2F7;
  --lavender: #BB9AF7;
  --cyan: #7DCFFF;
  --gold: #E0AF68;

  /* Text */
  --foreground: #C0CAF5;
  --secondary: #9AA5CE;
  --muted: #565F89;

  /* Semantic aliases */
  --border: var(--primary);
  --command: var(--gold);
  --japanese: var(--lavender);
  --translation: var(--cyan);
  --metadata: var(--secondary);
}
```

## 10. Implementation checklist

-   [ ] Main terminal background matches the dark reference.
-   [ ] Header border and prompt marker use the primary accent.
-   [ ] Japanese vocabulary consistently uses lavender.
-   [ ] Indonesian translations consistently use cyan.
-   [ ] Commands and shortcuts consistently use gold.
-   [ ] Labels and metadata use secondary text.
-   [ ] Tables preserve column alignment.
-   [ ] Autocomplete remains readable and keyboard-navigable.
-   [ ] Japanese glyphs render correctly in the selected terminal font.
-   [ ] Long content behaves correctly at narrow terminal widths.
-   [ ] Contrast is checked in the actual terminal emulator.
-   [ ] Success, warning and error states are documented from real
    implementation behavior.