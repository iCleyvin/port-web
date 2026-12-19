import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildZip, crc32 } from '../../src/disc/zip';

describe('zip', () => {
  it('matches the known CRC-32, whole and in chunks', () => {
    const bytes = new TextEncoder().encode('123456789');
    expect(crc32(bytes)).toBe(0xcbf43926);
    expect(crc32(bytes.subarray(3), crc32(bytes.subarray(0, 3)))).toBe(0xcbf43926);
  });

  it('is accepted by unzip, with accents and folders', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'port-'));
    const file = join(folder, 'a.zip');
    let read = 0;
    const entries = [
      { path: 'nfsu2/ñandú.txt', blob: new Blob(['uno']) },
      { path: 'nfsu2/CARS/b.bin', blob: new Blob([new Uint8Array(5000)]) },
    ];
    const zip = await buildZip(entries, (count) => {
      read += count;
    });
    await writeFile(file, new Uint8Array(await zip.arrayBuffer()));
    expect(execFileSync('unzip', ['-t', file]).toString()).toContain('No errors detected');
    expect(read).toBe(5003);
    await rm(folder, { recursive: true });
  });

  it('stops when asked to', async () => {
    const entries = [{ path: 'a', blob: new Blob(['a']) }];
    await expect(buildZip(entries, undefined, AbortSignal.abort())).rejects.toThrow();
  });
});
