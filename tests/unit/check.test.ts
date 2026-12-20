import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { checkDisc, checkFolder, type SourceFile } from '../../src/check';
import { readDisc } from '../../src/disc/xdvdfs';
import { type DiscGame, type FolderGame, findGame } from '../../src/games';
import { type Contents, makeDisc, SANDS, UNDERGROUND } from '../fixtures';

const sha256 = createHash('sha256').update('executable').digest('hex');

/** The real entry of the game, but expecting the made-up executable of the tests. */
function gameFor<T extends DiscGame | FolderGame>(id: string): T {
  const game = findGame(id) as T;
  return { ...game, executable: { ...game.executable, sha256 } };
}
const sands = gameFor<DiscGame>('forgotten-sands');
const underground = gameFor<FolderGame>('underground-2');

const listOf = (contents: Contents, prefix = ''): SourceFile[] =>
  Object.entries(contents).map(([path, text]) => ({ path: prefix + path, blob: new Blob([text]) }));

describe('checkDisc', () => {
  it('accepts the right disc and leaves out what the port does not use', async () => {
    const cargo = await checkDisc(sands, makeDisc(SANDS));
    const paths = (await readDisc(cargo.image as Blob)).files.map((f) => f.path);
    expect(paths.toSorted()).toEqual(['Data360.forge', 'Videos/Intro.bik', 'default.xex']);
    expect(cargo.size).toBe('executable'.length + 'world'.length + 'video'.length);
  });

  const withIso9660 = new Uint8Array(0x9000);
  withIso9660.set(new TextEncoder().encode('CD001'), 0x8001);
  it.each([
    ['another release', makeDisc({ ...SANDS, 'default.xex': 'other' }), 'other-release'],
    ['another game', makeDisc({ 'default.xex': 'executable' }), 'other-game'],
    ['a cut image', makeDisc(SANDS).slice(0, -2048), 'truncated'],
    ['a ZIP', new Blob(['PK\x03\x04....']), 'compressed'],
    ['a PC disc', new Blob([withIso9660]), 'other-console'],
    ['anything else', new Blob(['hello']), 'not-a-disc'],
  ])('rejects %s', async (_name, file, code) => {
    await expect(checkDisc(sands, file)).rejects.toMatchObject({ code });
  });
});

describe('checkFolder', () => {
  it('finds the game below the chosen folder and puts names as the port expects', async () => {
    const cargo = await checkFolder(underground, listOf(UNDERGROUND, 'EA Games/Underground 2/'));
    expect(cargo.files.map((f) => f.path)).toEqual([
      'SPEED2.EXE',
      'server.cfg',
      'CARS/240SX/GEOMETRY.BIN',
      'FRONTEND/FrontA.bun',
      'GLOBAL/GlobalB.lzc',
      'LANGUAGES/Spanish.bin',
      'TRACKS/STREAML4RA.BUN',
    ]);
  });

  it('names the folders that are missing', async () => {
    const { 'TRACKS/STREAML4RA.BUN': _, ...rest } = UNDERGROUND;
    await expect(checkFolder(underground, listOf(rest))).rejects.toMatchObject({
      code: 'missing-folders',
      detail: 'TRACKS',
    });
  });

  it('rejects a folder without the game, and another release', async () => {
    await expect(checkFolder(underground, listOf({ 'setup.exe': '' }))).rejects.toMatchObject({
      code: 'no-executable',
    });
    await expect(
      checkFolder(underground, listOf({ ...UNDERGROUND, 'SPEED2.EXE': 'other' })),
    ).rejects.toMatchObject({ code: 'other-release' });
  });

  it('rejects two files that are the same one for Windows and Android', async () => {
    const twice = [...listOf(UNDERGROUND), ...listOf({ 'speed2.exe': 'other' })];
    await expect(checkFolder(underground, twice)).rejects.toMatchObject({
      code: 'repeated',
      detail: 'SPEED2.EXE',
    });
  });

  it('leaves out names that would leave the folder when the ZIP is opened', async () => {
    const copy = listOf({ ...UNDERGROUND, 'CARS/..\\..\\x.bat': 'bad', 'CARS/../../y.bat': 'bad' });
    const cargo = await checkFolder(underground, copy);
    expect(cargo.files.filter((f) => f.path.endsWith('.bat'))).toEqual([]);
  });
});
