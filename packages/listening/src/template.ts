import { resolve } from 'node:path';
import { writeManifestTemplate } from './node.js';

const dir = process.argv[2];
if (!dir) {
  console.error('Pemakaian: pnpm --filter @japanize/listening manifest <folder-audio>');
  process.exit(1);
}
// pnpm --filter berjalan di folder package; INIT_CWD = folder tempat perintah diketik.
console.log(`Ditulis: ${writeManifestTemplate(resolve(process.env.INIT_CWD ?? '.', dir))}`);
