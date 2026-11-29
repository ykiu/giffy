import { applyPalette, GIFEncoder, quantize } from 'gifenc';
import type { Size } from './size.ts';

export interface RasterFrame extends Size {
  /** RGBA, row-major, `width * height * 4` bytes. */
  rgba: Uint8ClampedArray;
}

interface EncodeInput {
  size: Size;
  frames: Iterable<RasterFrame> | AsyncIterable<RasterFrame>;
  fps: number;
  colors: number;
}

// Most viewers treat delays under 2 centiseconds as "slow down", so never go below that.
function delayMilliseconds(fps: number): number {
  return Math.max(2, Math.round(100 / fps)) * 10;
}

/** Encodes frames one at a time, so only one frame's pixels are held at once. Loops forever. */
export async function encodeGif({ size, frames, fps, colors }: EncodeInput): Promise<Uint8Array<ArrayBuffer>> {
  const encoder = GIFEncoder();
  const delay = delayMilliseconds(fps);
  let count = 0;

  for await (const frame of frames) {
    if (frame.width !== size.width || frame.height !== size.height) {
      throw new Error(`Frame is ${frame.width}x${frame.height}, expected ${size.width}x${size.height}`);
    }
    if (frame.rgba.length !== frame.width * frame.height * 4) {
      throw new Error('Frame pixel data does not match its dimensions');
    }
    const palette = quantize(frame.rgba, colors);
    const index = applyPalette(frame.rgba, palette);
    encoder.writeFrame(index, frame.width, frame.height, { palette, delay, repeat: 0 });
    count += 1;
  }

  if (count === 0) throw new Error('Cannot encode a GIF without frames');
  encoder.finish();
  return encoder.bytes();
}
