/**
 * Reads and writes Xbox and Xbox 360 discs (XDVDFS) without loading the image into memory.
 *
 * A full disc image holds the game partition at a fixed offset; a trimmed one holds it at 0. Each folder is a binary
 * tree of entries: left and right child (u16, in units of 4 bytes), sector, size, attributes (0x10 = folder), name
 * length and name. Sectors are 2048 bytes, everything is little-endian.
 */

const SECTOR = 2048;
const PARTITIONS = [0, 0x2080000, 0xfd90000, 0x18300000];
const VOLUME = 32 * SECTOR;
const MAGIC = 'MICROSOFT*XBOX*MEDIA';
const MAGIC_END = 0x7ec;
const TIME_AT = 28;
const TIME_SIZE = 8;
const ENTRY_HEAD = 14;
const FOLDER = 0x10;
const NORMAL_FILE = 0x80;
/** What all the folder tables of a disc may take together. Real ones take a few hundred KB. */
const MAX_TABLES = 16 << 20;
const MAX_FILES = 100_000;
const MAX_PATH = 512;
const MAX_DEPTH = 32;
/** An entry points at the next ones with 16 bits, in units of 4 bytes. */
const MAX_ENTRY_AT = 0xffff * 4;

export interface DiscFile {
  path: string;
  size: number;
  /** Position in the image it was read from. */
  offset: number;
}

export interface Disc {
  files: DiscFile[];
  /** The disc's own creation time, as stored (FILETIME). */
  time: Uint8Array<ArrayBuffer>;
}

export type DiscErrorCode = 'not-a-disc' | 'truncated' | 'damaged';

export class DiscError extends Error {
  readonly code: DiscErrorCode;
  constructor(code: DiscErrorCode) {
    super(code);
    this.code = code;
  }
}

const latin1 = new TextDecoder('latin1');
const sectorsOf = (bytes: number) => Math.ceil(bytes / SECTOR);

async function bytesOf(blob: Blob, start: number, length: number): Promise<Uint8Array<ArrayBuffer>> {
  const part = blob.slice(start, start + length);
  if (part.size !== length) throw new DiscError('truncated');
  return new Uint8Array(await part.arrayBuffer());
}

async function findVolume(blob: Blob) {
  for (const base of PARTITIONS) {
    if (base + VOLUME + SECTOR > blob.size) continue;
    const volume = await bytesOf(blob, base + VOLUME, SECTOR);
    if (latin1.decode(volume.subarray(0, MAGIC.length)) === MAGIC) return { base, volume };
  }
  throw new DiscError('not-a-disc');
}

interface Entry {
  name: string;
  sector: number;
  size: number;
  folder: boolean;
}

function parseTable(table: Uint8Array): Entry[] {
  const view = new DataView(table.buffer, table.byteOffset, table.byteLength);
  const entries: Entry[] = [];
  const seen = new Set<number>();
  const pending = [0];
  for (let at = pending.pop(); at !== undefined; at = pending.pop()) {
    if (seen.has(at) || at + ENTRY_HEAD > table.length) continue;
    seen.add(at);
    const left = view.getUint16(at, true);
    const right = view.getUint16(at + 2, true);
    if (left === 0xffff) continue; // empty folder
    if (left) pending.push(left * 4);
    if (right) pending.push(right * 4);
    const nameAt = at + ENTRY_HEAD;
    const length = view.getUint8(at + 13);
    if (!length || nameAt + length > table.length) continue;
    entries.push({
      name: latin1.decode(table.subarray(nameAt, nameAt + length)),
      sector: view.getUint32(at + 4, true),
      size: view.getUint32(at + 8, true),
      folder: (view.getUint8(at + 12) & FOLDER) !== 0,
    });
  }
  return entries;
}

/** Windows also drops the dots and spaces at the end of a name: '.. ' would become '..'. */
export const isSafeName = (name: string) =>
  !/[/\\:*?"<>|]|[. ]$/.test(name) && ![...name].some((c) => c < ' ');

/** The first path that Windows and Android take for another one of the list: they ignore upper and lower case. */
export function findRepeated(files: { path: string }[]): string | undefined {
  const seen = new Set<string>();
  return files.find(({ path }) => {
    const key = path.toLowerCase();
    return seen.has(key) || !seen.add(key);
  })?.path;
}

/** Lists the files of a disc image. Throws DiscError. */
export async function readDisc(blob: Blob): Promise<Disc> {
  const { base, volume } = await findVolume(blob);
  const view = new DataView(volume.buffer);
  const files: DiscFile[] = [];
  let tables = 0;

  async function walk(sector: number, size: number, prefix: string, depth: number): Promise<void> {
    if (!size) return;
    // Whole sectors: folders that contain each other many times run out too, however small they are
    tables += sectorsOf(size) * SECTOR;
    if (depth > MAX_DEPTH || tables > MAX_TABLES || files.length > MAX_FILES) throw new DiscError('damaged');
    for (const entry of parseTable(await bytesOf(blob, base + sector * SECTOR, size))) {
      if (!isSafeName(entry.name)) continue;
      const path = prefix + entry.name;
      if (path.length > MAX_PATH) throw new DiscError('damaged');
      if (entry.folder) await walk(entry.sector, entry.size, `${path}/`, depth + 1);
      else files.push({ path, size: entry.size, offset: base + entry.sector * SECTOR });
    }
  }

  await walk(view.getUint32(20, true), view.getUint32(24, true), '', 0);
  if (findRepeated(files)) throw new DiscError('damaged');
  files.sort((a, b) => a.offset - b.offset);
  return { files, time: volume.slice(TIME_AT, TIME_AT + TIME_SIZE) };
}

// ---------------------------------------------------------------------------------------------- writing

interface FileNode {
  kind: 'file';
  name: string;
  size: number;
  sector: number;
  offset: number;
}

interface FolderNode {
  kind: 'folder';
  name: string;
  size: number;
  sector: number;
  children: TreeNode[];
  placed: Branch[];
}

type TreeNode = FileNode | FolderNode;

interface Branch {
  item: TreeNode;
  at: number;
  left: Branch | null;
  right: Branch | null;
}

const newFolder = (name: string): FolderNode => ({
  kind: 'folder',
  name,
  size: 0,
  sector: 0,
  children: [],
  placed: [],
});

function subfolder(parent: FolderNode, name: string): FolderNode {
  const existing = parent.children.find((c): c is FolderNode => c.kind === 'folder' && c.name === name);
  if (existing) return existing;
  const created = newFolder(name);
  parent.children.push(created);
  return created;
}

function buildTree(files: DiscFile[]): FolderNode {
  const root = newFolder('');
  for (const { path, size, offset } of files) {
    const parts = path.split('/');
    const name = parts.pop() ?? '';
    parts.reduce(subfolder, root).children.push({ kind: 'file', name, size, offset, sector: 0 });
  }
  return root;
}

function compareNames(a: TreeNode, b: TreeNode): number {
  const [x, y] = [a.name.toUpperCase(), b.name.toUpperCase()];
  return x < y ? -1 : x > y ? 1 : 0;
}

/** A balanced tree in name order: the console, and some ports, search it instead of reading it through. */
function balance(sorted: TreeNode[]): Branch | null {
  const middle = sorted.length >> 1;
  const item = sorted[middle];
  if (!item) return null;
  return { item, at: 0, left: balance(sorted.slice(0, middle)), right: balance(sorted.slice(middle + 1)) };
}

function placeEntries(folder: FolderNode): void {
  let at = 0;
  const place = (branch: Branch | null): void => {
    if (!branch) return;
    const length = (ENTRY_HEAD + branch.item.name.length + 3) & ~3;
    if ((at % SECTOR) + length > SECTOR) at = sectorsOf(at) * SECTOR; // an entry never crosses a sector
    if (at > MAX_ENTRY_AT) throw new RangeError('folder-too-big');
    branch.at = at;
    at += length;
    folder.placed.push(branch);
    place(branch.left);
    place(branch.right);
  };
  place(balance(folder.children.toSorted(compareNames)));
  folder.size = sectorsOf(at) * SECTOR;
}

function encodeTable(folder: FolderNode): Uint8Array<ArrayBuffer> {
  const table = new Uint8Array(folder.size).fill(0xff);
  const view = new DataView(table.buffer);
  for (const { item, at, left, right } of folder.placed) {
    view.setUint16(at, (left?.at ?? 0) / 4, true);
    view.setUint16(at + 2, (right?.at ?? 0) / 4, true);
    view.setUint32(at + 4, item.sector, true);
    view.setUint32(at + 8, item.size, true);
    view.setUint8(at + 12, item.kind === 'folder' ? FOLDER : NORMAL_FILE);
    view.setUint8(at + 13, item.name.length);
    for (let i = 0; i < item.name.length; i++) view.setUint8(at + ENTRY_HEAD + i, item.name.charCodeAt(i));
  }
  return table;
}

function allFolders(root: FolderNode): FolderNode[] {
  return [root, ...root.children.flatMap((c) => (c.kind === 'folder' ? allFolders(c) : []))];
}

function encodeVolume(root: FolderNode, time: Uint8Array): Uint8Array<ArrayBuffer> {
  const head = new Uint8Array(VOLUME + SECTOR);
  const view = new DataView(head.buffer, VOLUME);
  const magic = new TextEncoder().encode(MAGIC);
  head.set(magic, VOLUME);
  view.setUint32(20, root.sector, true);
  view.setUint32(24, root.size, true);
  head.set(time, VOLUME + TIME_AT);
  head.set(magic, VOLUME + MAGIC_END);
  return head;
}

/** A trimmed image with only `files`. The Blob points at slices of `source`, so it takes no memory. */
export function buildDisc(source: Blob, files: DiscFile[], time: Uint8Array): Blob {
  const root = buildTree(files);
  const folders = allFolders(root);
  let sector = VOLUME / SECTOR + 1;
  for (const folder of folders) {
    placeEntries(folder);
    folder.sector = sector;
    sector += folder.size / SECTOR;
  }
  const contents = folders
    .flatMap((f) => f.children.filter((c) => c.kind === 'file'))
    .sort((a, b) => a.offset - b.offset);
  for (const file of contents) {
    file.sector = file.size ? sector : 0;
    sector += sectorsOf(file.size);
  }

  const parts: BlobPart[] = [encodeVolume(root, time), ...folders.map(encodeTable)];
  for (const { offset, size } of contents) {
    parts.push(source.slice(offset, offset + size));
    const padding = sectorsOf(size) * SECTOR - size;
    if (padding) parts.push(new Uint8Array(padding));
  }
  return new Blob(parts, { type: 'application/octet-stream' });
}
