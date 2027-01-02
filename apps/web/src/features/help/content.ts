import type { WebStringKey } from '@japanize/i18n';
import type { RouteId } from '@japanize/router';

/** Judul dan isi bantuan disimpan sebagai kunci WEB_STRINGS, lalu diterjemahkan saat ditampilkan. */
export interface HelpItem {
  title: WebStringKey;
  body: WebStringKey;
  /** halaman yang dibuka saat baris ditekan */
  route?: RouteId;
}

export const HELP: readonly HelpItem[] = [
  { title: 'helpStartT', body: 'helpStartB', route: 'dashboard' },
  { title: 'helpAnswerT', body: 'helpAnswerB' },
  { title: 'helpOptionsT', body: 'helpOptionsB', route: 'settings' },
  { title: 'helpReviewT', body: 'helpReviewB', route: 'review' },
  { title: 'helpWeakT', body: 'helpWeakB', route: 'weak' },
  { title: 'helpGrammarT', body: 'helpGrammarB', route: 'grammar' },
  { title: 'helpKanaT', body: 'helpKanaB', route: 'kana' },
  { title: 'helpWordsT', body: 'helpWordsB', route: 'words' },
  { title: 'helpImportT', body: 'helpImportB', route: 'settings' },
  { title: 'helpBackupT', body: 'helpBackupB', route: 'settings' },
  { title: 'helpListenT', body: 'helpListenB' },
  { title: 'helpOfflineT', body: 'helpOfflineB' },
];
