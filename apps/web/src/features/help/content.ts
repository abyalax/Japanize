import type { RouteId } from '@japanize/router';

export interface HelpItem {
  title: string;
  body: string;
  /** halaman yang dibuka saat baris ditekan */
  route?: RouteId;
}

export const HELP: readonly HelpItem[] = [
  {
    title: 'Start a quiz',
    body: 'Tap the round Quiz button, or pick a lesson on Home and press Start Quiz.',
    route: 'dashboard',
  },
  {
    title: 'Answer a question',
    body: 'Choose, type, or use flashcards. With a keyboard, press a number key to pick a choice.',
  },
  {
    title: 'Change quiz options',
    body: 'Settings: direction, answer mode, lesson, number of questions and more.',
    route: 'settings',
  },
  { title: 'Review', body: 'Repeat words that are due. A dot on Review means something is waiting.', route: 'review' },
  { title: 'Weak words', body: 'Practise the words you often get wrong.', route: 'weak' },
  { title: 'Grammar practice', body: 'Build, translate and type sentences for each pattern.', route: 'grammar' },
  { title: 'Kana and kanji', body: 'Browse the charts and test your reading.', route: 'kana' },
  { title: 'Add words', body: 'Words, then Add word.', route: 'words' },
  {
    title: 'Import a deck',
    body: 'Settings, then Import deck. Use a CSV file with the columns id,word,category,subcategory,arti,lesson,notes.',
    route: 'settings',
  },
  {
    title: 'Back up your progress',
    body: 'Settings, then Export progress. You get a ZIP file. Clearing browser data erases your progress.',
    route: 'settings',
  },
  { title: 'Listen to a word', body: 'The Listen button appears only if your device has a Japanese voice.' },
  {
    title: 'Install and use offline',
    body: 'Choose Install app or Add to Home Screen in your browser. After the first visit it also works offline.',
  },
];
