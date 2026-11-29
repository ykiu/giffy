import type { RasterFrame } from '../core/gif.ts';
import type { Size } from '../core/size.ts';

/** Draws the bitmap centered on white, scaled to fit inside `size` (letterboxed). */
export function rasterize(bitmap: ImageBitmap, size: Size): RasterFrame {
  const canvas = new OffscreenCanvas(size.width, size.height);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('2D canvas is not available');

  context.fillStyle = '#fff';
  context.fillRect(0, 0, size.width, size.height);

  const scale = Math.min(size.width / bitmap.width, size.height / bitmap.height);
  const width = bitmap.width * scale;
  const height = bitmap.height * scale;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, (size.width - width) / 2, (size.height - height) / 2, width, height);

  const { data } = context.getImageData(0, 0, size.width, size.height);
  return { width: size.width, height: size.height, rgba: data };
}
