/** Turns what the browser gives (a file input or a drop) into a plain list of files with their paths. */

import type { SourceFile } from './check';

export function filesFromInput(list: FileList): SourceFile[] {
  return Array.from(list, (file) => ({ path: file.webkitRelativePath || file.name, blob: file }));
}

const readAll = (reader: FileSystemDirectoryReader) =>
  new Promise<FileSystemEntry[]>((resolve, reject) => {
    const found: FileSystemEntry[] = [];
    const next = () =>
      reader.readEntries((batch) => {
        if (!batch.length) return resolve(found); // it answers in batches until an empty one
        found.push(...batch);
        next();
      }, reject);
    next();
  });

async function filesOf(entry: FileSystemEntry): Promise<SourceFile[]> {
  if (entry.isFile) {
    const file = await new Promise<File>((ok, fail) => (entry as FileSystemFileEntry).file(ok, fail));
    return [{ path: entry.fullPath.replace(/^\//, ''), blob: file }];
  }
  const children = await readAll((entry as FileSystemDirectoryEntry).createReader());
  return (await Promise.all(children.map(filesOf))).flat();
}

/** Must be called while the drop event is being handled: the browser empties the list afterwards. */
export async function filesFromDrop(data: DataTransfer): Promise<SourceFile[]> {
  const entries = Array.from(data.items).flatMap((item) => item.webkitGetAsEntry() ?? []);
  if (!entries.length) return filesFromInput(data.files);
  return (await Promise.all(entries.map(filesOf))).flat();
}
