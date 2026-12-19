/** An uncompressed ZIP made of slices of the original files: it takes no memory. Up to 4 GB in total. */

const MAX_SIZE = 0xffffffff;
const UTF8_NAMES = 0x0800;
const LOCAL_HEADER = 0x04034b50;
const CENTRAL_HEADER = 0x02014b50;
const END_OF_DIRECTORY = 0x06054b50;
const FIXED_DATE = ((2005 - 1980) << 9) | (1 << 5) | 1; // the same game always gives the same ZIP

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let bit = 0; bit < 8; bit++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});

/** CRC-32. `previous` is the result of the call before, for data that comes in chunks. */
export function crc32(bytes: Uint8Array, previous = 0): number {
  let c = ~previous;
  for (let i = 0; i < bytes.length; i++)
    c = (CRC_TABLE[(c ^ (bytes[i] as number)) & 255] as number) ^ (c >>> 8);
  return ~c >>> 0;
}

async function crcOf(blob: Blob, onBytes: (count: number) => void): Promise<number> {
  let crc = 0;
  const reader = blob.stream().getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return crc;
    crc = crc32(value, crc);
    onBytes(value.length);
  }
}

type Field = [width: 2 | 4, value: number];

function record(signature: number, fields: Field[], name = new Uint8Array()): Uint8Array<ArrayBuffer> {
  const head = fields.reduce((total, [width]) => total + width, 4);
  const bytes = new Uint8Array(head + name.length);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, signature, true);
  let at = 4;
  for (const [width, value] of fields) {
    if (width === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += width;
  }
  bytes.set(name, at);
  return bytes;
}

export interface ZipEntry {
  path: string;
  blob: Blob;
}

/** `onBytes` is told about every chunk read; `signal` stops it between files. */
export async function buildZip(
  entries: ZipEntry[],
  onBytes: (count: number) => void = () => {},
  signal?: AbortSignal,
): Promise<Blob> {
  const parts: BlobPart[] = [];
  const directory: Uint8Array<ArrayBuffer>[] = [];
  const encoder = new TextEncoder();
  let offset = 0;
  for (const { path, blob } of entries) {
    signal?.throwIfAborted();
    const name = encoder.encode(path);
    const crc = await crcOf(blob, onBytes);
    const common: Field[] = [
      [2, 20],
      [2, UTF8_NAMES],
      [2, 0],
      [2, 0],
      [2, FIXED_DATE],
      [4, crc],
      [4, blob.size],
      [4, blob.size],
      [2, name.length],
      [2, 0],
    ];
    const local = record(LOCAL_HEADER, common, name);
    const extra: Field[] = [
      [2, 0],
      [2, 0],
      [2, 0],
      [4, 0],
      [4, offset],
    ];
    directory.push(record(CENTRAL_HEADER, [[2, 20], ...common, ...extra], name));
    parts.push(local, blob);
    offset += local.length + blob.size;
    if (offset > MAX_SIZE) throw new RangeError('zip-too-big');
  }
  const end = record(END_OF_DIRECTORY, [
    [2, 0],
    [2, 0],
    [2, entries.length],
    [2, entries.length],
    [4, directory.reduce((total, r) => total + r.length, 0)],
    [4, offset],
    [2, 0],
  ]);
  return new Blob([...parts, ...directory, end], { type: 'application/zip' });
}
