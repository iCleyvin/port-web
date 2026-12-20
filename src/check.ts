/** Looks at what the player chose and says whether the port can use it. Nothing here touches the page. */

import { buildDisc, DiscError, type DiscFile, findRepeated, isSafeName, readDisc } from './disc/xdvdfs';
import type { DiscGame, FolderGame, Game } from './games';

export interface SourceFile {
  path: string;
  blob: Blob;
}

/** A copy that passed every check. */
export interface Cargo {
  files: SourceFile[];
  size: number;
  /** The trimmed disc image, for games that take one. */
  image: Blob | null;
}

export type ProblemCode =
  | 'compressed' // zip, 7z, rar
  | 'other-console' // a disc, but not of this console
  | 'not-a-disc'
  | 'other-game'
  | 'other-release'
  | 'truncated'
  | 'damaged'
  | 'no-executable'
  | 'missing-folders'
  | 'repeated' // two names that only differ in case
  | 'unreadable';

export class Problem extends Error {
  readonly code: ProblemCode;
  readonly detail: string;
  constructor(code: ProblemCode, detail = '') {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

async function sha256(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

const ISO9660_AT = 0x8001;
const ARCHIVES = ['PK\x03\x04', '7z\xbc\xaf', 'Rar!'];

async function startsWith(file: Blob, at: number, texts: string[]): Promise<boolean> {
  const bytes = new Uint8Array(await file.slice(at, at + 8).arrayBuffer());
  const found = String.fromCharCode(...bytes);
  return texts.some((text) => found.startsWith(text));
}

/** Not an Xbox disc: says what it is instead, when it can be told. */
async function explainUnknownFile(file: Blob): Promise<ProblemCode> {
  if (await startsWith(file, 0, ARCHIVES)) return 'compressed';
  if (await startsWith(file, ISO9660_AT, ['CD001'])) return 'other-console';
  return 'not-a-disc';
}

async function openDisc(file: Blob) {
  try {
    return await readDisc(file);
  } catch (error) {
    if (!(error instanceof DiscError)) throw new Problem('unreadable');
    throw new Problem(error.code === 'not-a-disc' ? await explainUnknownFile(file) : error.code);
  }
}

const samePath = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const sliceOf = (image: Blob, f: DiscFile) => image.slice(f.offset, f.offset + f.size);
const totalSize = (files: { size: number }[]) => files.reduce((total, f) => total + f.size, 0);

export async function checkDisc(game: DiscGame, file: Blob): Promise<Cargo> {
  const disc = await openDisc(file);
  const executable = disc.files.find((f) => samePath(f.path, game.executable.path));
  const isThisGame = disc.files.some((f) => game.landmark.test(f.path));
  if (!executable || !isThisGame) throw new Problem('other-game');

  const cut = disc.files.filter((f) => f.offset + f.size > file.size);
  if (cut.length) throw new Problem('truncated');
  if ((await sha256(sliceOf(file, executable))) !== game.executable.sha256)
    throw new Problem('other-release');

  const wanted = disc.files.filter((f) => !game.skip.test(f.path));
  return {
    files: wanted.map((f) => ({ path: f.path, blob: sliceOf(file, f) })),
    size: totalSize(wanted),
    image: buildDisc(file, wanted, disc.time),
  };
}

/** The folder that holds the executable, whatever folder the player chose above it. */
function findRoot(game: FolderGame, files: SourceFile[]): string {
  const name = game.executable.path.toLowerCase();
  const roots = files
    .filter((f) => f.path.toLowerCase().split('/').pop() === name)
    .map((f) => f.path.slice(0, -name.length))
    .sort((a, b) => a.length - b.length);
  if (roots[0] === undefined) throw new Problem('no-executable');
  return roots[0];
}

/**
 * The path the port expects, or null for something it does not use. Android can tell upper and lower case apart.
 * Nothing in the game has a name that Windows does not allow, and in a ZIP it could end outside its folder.
 */
function expectedPath(game: FolderGame, path: string): string | null {
  const [first = '', ...rest] = path.split('/');
  if (!rest.every(isSafeName)) return null;
  const known = (rest.length ? game.folders : game.files).find((name) => samePath(name, first));
  return known ? [known, ...rest].join('/') : null;
}

export async function checkFolder(game: FolderGame, chosen: SourceFile[]): Promise<Cargo> {
  const root = findRoot(game, chosen);
  const files = chosen.flatMap(({ path, blob }) => {
    const target = path.startsWith(root) ? expectedPath(game, path.slice(root.length)) : null;
    return target ? [{ path: target, blob }] : [];
  });
  const repeated = findRepeated(files);
  if (repeated) throw new Problem('repeated', repeated);

  const missing = game.required.filter((folder) => !files.some((f) => f.path.startsWith(`${folder}/`)));
  if (missing.length) throw new Problem('missing-folders', missing.join(', '));

  const executable = files.find((f) => f.path === game.executable.path);
  if (!executable || (await sha256(executable.blob)) !== game.executable.sha256)
    throw new Problem('other-release');
  return { files, size: totalSize(files.map((f) => f.blob)), image: null };
}

export function checkCopy(game: Game, chosen: SourceFile[]): Promise<Cargo> {
  if (game.source === 'folder') return checkFolder(game, chosen);
  const [file] = chosen;
  if (!file) return Promise.reject(new Problem('not-a-disc'));
  return checkDisc(game, file.blob);
}
