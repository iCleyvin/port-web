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

const SECTOR = 2048;

interface RawEntry {
  name: string;
  sector: number;
  size: number;
  folder: boolean;
}

/** A disc written by hand, one sector per folder: for the ones no writer would make. The first folder is the root. */
export function makeRawDisc(folders: RawEntry[][]): Blob {
  const bytes = new Uint8Array((33 + folders.length) * SECTOR);
  const view = new DataView(bytes.buffer);
  bytes.set(new TextEncoder().encode('MICROSOFT*XBOX*MEDIA'), 32 * SECTOR);
  view.setUint32(32 * SECTOR + 20, 33, true);
  view.setUint32(32 * SECTOR + 24, SECTOR, true);
  folders.forEach((entries, i) => {
    let at = 0;
    entries.forEach(({ name, sector, size, folder }, n) => {
      const start = (33 + i) * SECTOR + at;
      const length = (14 + name.length + 3) & ~3;
      at += length;
      view.setUint16(start + 2, n + 1 < entries.length ? at / 4 : 0, true);
      view.setUint32(start + 4, sector, true);
      view.setUint32(start + 8, size, true);
      view.setUint8(start + 12, folder ? 0x10 : 0x80);
      view.setUint8(start + 13, name.length);
      bytes.set(new TextEncoder().encode(name), start + 14);
    });
  });
  return new Blob([bytes]);
}

/** Every folder holds the next one twice: 33 sectors that would take 2^32 reads. */
export const makeEndlessDisc = (): Blob =>
  makeRawDisc(
    Array.from({ length: 33 }, (_, i) =>
      i === 32 ? [] : ['a', 'b'].map((name) => ({ name, sector: 34 + i, size: SECTOR, folder: true })),
    ),
  );
