import PptxGenJS from 'pptxgenjs';
import { PNG } from 'pngjs';

export const PPTX_MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

export async function createSyntheticPptxBuffer(
  title: string,
  slideTexts: string[],
  note: string,
): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';

  const cover = pptx.addSlide();
  cover.addText(title, { x: 1, y: 2, w: 11, h: 1.5 });
  cover.addNotes(note);

  for (const text of slideTexts) {
    const slide = pptx.addSlide();
    slide.addText(text, { x: 1, y: 1.5, w: 11, h: 2 });
    slide.addNotes(`Nota: ${text}`);
  }

  const buffer = (await pptx.write({ outputType: 'arraybuffer' })) as ArrayBuffer;
  return Buffer.from(buffer);
}

/**
 * Generates a 1920x1080 PNG with incompressible pixel data.
 * With deflateLevel 0 this lands in the 8–10 MB range, reproducing the
 * real-world slide images that exercises the PPTX importer.
 */
export function createNoisePng(width: number, height: number): Buffer {
  const png = new PNG({ width, height });
  let state = 0x12345678;

  for (let index = 0; index < png.data.length; index += 4) {
    state = (state * 1664525 + 1013904223) >>> 0;
    png.data[index] = state & 0xff;
    png.data[index + 1] = (state >>> 8) & 0xff;
    png.data[index + 2] = (state >>> 16) & 0xff;
    png.data[index + 3] = 0xff;
  }

  return PNG.sync.write(png, { colorType: 6, deflateLevel: 0 });
}

export async function createPptxWithImageBuffer(title: string, image: Buffer): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';

  const slide = pptx.addSlide();
  slide.addText(title, { x: 1, y: 0.5, w: 11, h: 1 });
  slide.addImage({
    data: `data:image/png;base64,${image.toString('base64')}`,
    x: 0.5,
    y: 1.8,
    w: 12.3,
    h: 5.2,
  });
  slide.addNotes('Nota do orador: imagem grande usada no teste de importação.');

  const buffer = (await pptx.write({ outputType: 'arraybuffer' })) as ArrayBuffer;
  return Buffer.from(buffer);
}
