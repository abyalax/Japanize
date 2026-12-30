/** Serahkan file ke pengguna lewat tautan unduh sementara. */
export function download(fileName: string, data: BlobPart, type: string): void {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // sebagian browser membaca blob setelah click() kembali
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
