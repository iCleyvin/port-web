import { buildDisc, type DiscFile } from '../src/disc/xdvdfs';

export type Contents = Record<string, string>;

/** A made-up disc with these files. Nothing in the tests comes from a game. */
export function makeDisc(contents: Contents, time = new Uint8Array(8)): Blob {
  const files: DiscFile[] = [];
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0;
  for (const [path, text] of Object.entries(contents)) {
    const bytes = new TextEncoder().encode(text);
    files.push({ path, size: bytes.length, offset });
    parts.push(bytes);
    offset += bytes.length;
  }
  return buildDisc(new Blob(parts), files, time);
}

export const SANDS: Contents = {
  'default.xex': 'executable',
  'Data360.forge': 'world',
  'Videos/Intro.bik': 'video',
  '$SystemUpdate/su': 'x'.repeat(5000),
};

export const UNDERGROUND: Contents = {
  'SPEED2.EXE': 'executable',
  'server.cfg': 'cfg',
  'unins000.exe': 'junk',
  'cars/240SX/GEOMETRY.BIN': 'car',
  'FRONTEND/FrontA.bun': 'menu',
  'GLOBAL/GlobalB.lzc': 'global',
  'LANGUAGES/Spanish.bin': 'texto',
  'TRACKS/STREAML4RA.BUN': 'city',
  'Support/readme.txt': 'junk',
};
