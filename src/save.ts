/** Writes the result to the player's computer, with progress where the browser allows it. */

import type { SourceFile } from './check';
import { buildZip } from './disc/zip';
import { isPhone } from './platform';

const CHUNK = 16 << 20;

export interface SaveOptions {
  signal: AbortSignal;
  onProgress: (done: number, total: number) => void;
}

/** 'handed-over': the browser downloads it on its own and shows its own progress. */
export type SaveResult = 'saved' | 'handed-over' | 'cancelled';

export const canSaveFolders = () => 'showDirectoryPicker' in window;

const isAbort = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';

/** The player closing a dialog or pressing Cancel is an answer, not an error. */
async function orCancelled(work: () => Promise<SaveResult>): Promise<SaveResult> {
  try {
    return await work();
  } catch (error) {
    if (isAbort(error)) return 'cancelled';
    throw error;
  }
}

async function writeBlob(
  handle: FileSystemFileHandle,
  blob: Blob,
  signal: AbortSignal,
  onBytes: (n: number) => void,
) {
  const out = await handle.createWritable();
  try {
    for (let at = 0; at < blob.size; at += CHUNK) {
      signal.throwIfAborted();
      const part = blob.slice(at, at + CHUNK);
      await out.write(part);
      onBytes(part.size);
    }
    await out.close();
  } catch (error) {
    await out.abort().catch(() => {}); // the first error is the one that matters
    throw error;
  }
}

function counter(total: number, onProgress: SaveOptions['onProgress']) {
  let done = 0;
  return (bytes: number) => {
    done += bytes;
    onProgress(done, total);
  };
}

function download(name: string, blob: Blob): SaveResult {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  return 'handed-over'; // the URL stays alive: there is no event for the end of a download
}

export function saveFile(name: string, blob: Blob, { signal, onProgress }: SaveOptions): Promise<SaveResult> {
  return orCancelled(async () => {
    // Android's dialog writes the file twice and checks it in between: over 4 minutes for 5 GB, against 1
    if (isPhone() || !('showSaveFilePicker' in window)) return download(name, blob);
    const handle = await window.showSaveFilePicker({ suggestedName: name });
    await writeBlob(handle, blob, signal, counter(blob.size, onProgress));
    return 'saved';
  });
}

async function folderFor(
  root: FileSystemDirectoryHandle,
  path: string,
): Promise<[FileSystemDirectoryHandle, string]> {
  const parts = path.split('/');
  const name = parts.pop() ?? '';
  let folder = root;
  for (const part of parts) folder = await folder.getDirectoryHandle(part, { create: true });
  return [folder, name];
}

export function saveFolder(
  name: string,
  files: SourceFile[],
  { signal, onProgress }: SaveOptions,
): Promise<SaveResult> {
  return orCancelled(async () => {
    const chosen = await window.showDirectoryPicker({ mode: 'readwrite' });
    const root = await chosen.getDirectoryHandle(name, { create: true });
    const onBytes = counter(totalOf(files), onProgress);
    for (const { path, blob } of files) {
      const [folder, fileName] = await folderFor(root, path);
      await writeBlob(await folder.getFileHandle(fileName, { create: true }), blob, signal, onBytes);
    }
    return 'saved';
  });
}

const totalOf = (files: SourceFile[]) => files.reduce((total, f) => total + f.blob.size, 0);

/** For browsers that cannot write folders: one ZIP with the folder inside. */
export function saveZip(
  folder: string,
  files: SourceFile[],
  { signal, onProgress }: SaveOptions,
): Promise<SaveResult> {
  return orCancelled(async () => {
    const entries = files.map(({ path, blob }) => ({ path: `${folder}/${path}`, blob }));
    const zip = await buildZip(entries, counter(totalOf(files), onProgress), signal);
    return download(`${folder}.zip`, zip);
  });
}
