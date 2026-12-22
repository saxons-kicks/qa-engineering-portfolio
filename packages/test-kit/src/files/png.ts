export interface PngSize {
  width: number;
  height: number;
}

/**
 * Reads the width/height from the IHDR chunk of a PNG buffer without pulling in
 * an image-processing dependency. Useful for binary artifact assertions.
 */
export function readPngSize(buffer: Buffer): PngSize {
  const signature = buffer.subarray(0, 8);
  const expected = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  if (!signature.equals(expected)) {
    throw new Error('Buffer is not a PNG file');
  }

  if (buffer.length < 24) {
    throw new Error('PNG buffer is too short to contain an IHDR chunk');
  }

  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}
