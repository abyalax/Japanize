/** File audio pilihan pengguna. Tidak di-upload dan tidak masuk bundle; salinannya ada di listeningStore. */
import { buildLibrary, type Catalog, MANIFEST_FILE, SIDECAR_FILE } from '@japanize/listening';

export interface ListeningFiles extends Catalog {
  audio: ReadonlyMap<string, File>;
}

let picked: ListeningFiles | null = null;

export const pickedListening = (): ListeningFiles | null => picked;

export const forgetListeningFiles = (): void => {
  picked = null;
};

export async function readListeningFiles(files: readonly File[]): Promise<ListeningFiles> {
  const byName = new Map(files.map((file) => [file.name, file]));
  const texts = new Map(
    await Promise.all(
      files.filter((f) => SIDECAR_FILE.test(f.name)).map(async (f) => [f.name.toLowerCase(), await f.text()] as const),
    ),
  );
  const manifest = await byName.get(MANIFEST_FILE)?.text();
  picked = { ...buildLibrary([...byName.keys()], texts, manifest), audio: byName };
  return picked;
}
