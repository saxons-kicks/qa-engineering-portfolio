import { describe, expect, it } from 'vitest';
import { readPngSize } from './png';

function pngHeader(width: number, height: number): Buffer {
  const buffer = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buffer, 0);
  buffer.writeUInt32BE(13, 8);
  buffer.write('IHDR', 12, 'ascii');
  buffer.writeUInt32BE(width, 16);
  buffer.writeUInt32BE(height, 20);
  return buffer;
}

describe('readPngSize', () => {
  it('reads the 1920x1080 dimensions from the IHDR chunk', () => {
    expect(readPngSize(pngHeader(1920, 1080))).toEqual({ width: 1920, height: 1080 });
  });

  it('rejects buffers that are not PNG files', () => {
    expect(() => readPngSize(Buffer.from('not a png'))).toThrow(/not a PNG/);
  });
});
