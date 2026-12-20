import { describe, expect, it } from 'vitest';
import { buildDisc, readDisc } from '../../src/disc/xdvdfs';
import { makeDisc, makeEndlessDisc, makeRawDisc } from '../fixtures';

const manyFiles = Object.fromEntries(
  Array.from({ length: 700 }, (_, i) => [
    i % 3 ? `Folder${i % 5}/sub/name_${i}.bin` : `root_${i}.dat`,
    `file ${i} `.repeat(i + 1),
  ]),
);

describe('xdvdfs', () => {
  it('reads back what it writes, with folders over one sector', async () => {
    const time = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
    const image = makeDisc(manyFiles, time);
    const disc = await readDisc(image);
    expect(disc.time).toEqual(time);
    const read = await Promise.all(
      disc.files.map(async (f) => [f.path, await image.slice(f.offset, f.offset + f.size).text()]),
    );
    expect(Object.fromEntries(read)).toEqual(manyFiles);
  });

  it('finds the game partition of a full image', async () => {
    const full = new Blob([new Uint8Array(0x2080000), makeDisc({ 'default.xex': 'a' })]);
    expect((await readDisc(full)).files).toMatchObject([{ path: 'default.xex', size: 1 }]);
  });

  it('keeps every file aligned to a sector', async () => {
    const image = makeDisc({ a: 'x'.repeat(2049), b: 'y', empty: '' });
    expect(image.size % 2048).toBe(0);
    for (const f of (await readDisc(image)).files) expect(f.offset % 2048).toBe(0);
  });

  it('rejects what is not a disc', async () => {
    await expect(readDisc(new Blob(['hello']))).rejects.toMatchObject({ code: 'not-a-disc' });
    await expect(readDisc(new Blob([new Uint8Array(200_000)]))).rejects.toMatchObject({ code: 'not-a-disc' });
  });

  it('says the image is cut when its folder table is past the end', async () => {
    const image = makeDisc({ a: 'x' });
    await expect(readDisc(image.slice(0, 33 * 2048))).rejects.toMatchObject({ code: 'truncated' });
  });

  it('does not hang on a folder table that points at itself', async () => {
    const bytes = new Uint8Array(await makeDisc({ a: 'x' }).arrayBuffer());
    const root = new DataView(bytes.buffer).getUint32(32 * 2048 + 20, true) * 2048;
    bytes.set([1, 0, 1, 0], root); // left and right: the middle of the same entry
    await expect(readDisc(new Blob([bytes]))).rejects.toMatchObject({ code: 'damaged' });
  });

  it('does not hang on folders that multiply', async () => {
    await expect(readDisc(makeEndlessDisc())).rejects.toMatchObject({ code: 'damaged' });
  });

  it('rejects two names that Windows and Android take for the same file', async () => {
    const image = makeDisc({ 'Default.xex': 'good', 'default.xex': 'bad' });
    await expect(readDisc(image)).rejects.toMatchObject({ code: 'damaged' });
  });

  it.each(['..', '.. ', 'a.', 'a\\b', 'a\nb', 'a:b'])('leaves out the name %j', async (name) => {
    const file = { sector: 33, size: 1, folder: false };
    const disc = await readDisc(
      makeRawDisc([
        [
          { ...file, name },
          { ...file, name: 'good.bin' },
        ],
      ]),
    );
    expect(disc.files.map((f) => f.path)).toEqual(['good.bin']);
  });

  it('refuses to write a folder too big for the format instead of losing files', () => {
    const files = Array.from({ length: 20_000 }, (_, i) => ({ path: `name_${i}.bin`, size: 0, offset: 0 }));
    expect(() => buildDisc(new Blob(), files, new Uint8Array(8))).toThrow(RangeError);
  });
});
