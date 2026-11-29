import { GifReader } from 'omggif';
import { describe, expect, it } from 'vitest';
import { encodeGif, type RasterFrame } from './gif.ts';

function solidFrame(width: number, height: number, [r, g, b]: [number, number, number]): RasterFrame {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < rgba.length; i += 4) {
    rgba[i] = r;
    rgba[i + 1] = g;
    rgba[i + 2] = b;
    rgba[i + 3] = 255;
  }
  return { width, height, rgba };
}

function gradientFrame(width: number, height: number): RasterFrame {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      rgba[i] = (x * 255) / width;
      rgba[i + 1] = (y * 255) / height;
      rgba[i + 2] = 128;
      rgba[i + 3] = 255;
    }
  }
  return { width, height, rgba };
}

const red = solidFrame(8, 6, [255, 0, 0]);
const blue = solidFrame(8, 6, [0, 0, 255]);

async function encodeAndRead(frames: RasterFrame[], fps = 10, colors = 16) {
  const bytes = await encodeGif({ size: { width: 8, height: 6 }, frames, fps, colors });
  return { bytes, reader: new GifReader(bytes) };
}

describe('encodeGif', () => {
  it('produces a GIF with the requested dimensions and frame count', async () => {
    const { bytes, reader } = await encodeAndRead([red, blue, red]);
    expect(String.fromCharCode(...bytes.slice(0, 6))).toBe('GIF89a');
    expect(reader.width).toBe(8);
    expect(reader.height).toBe(6);
    expect(reader.numFrames()).toBe(3);
  });

  it('loops forever', async () => {
    const { reader } = await encodeAndRead([red, blue]);
    expect(reader.loopCount()).toBe(0);
  });

  it.each([
    [10, 10],
    [5, 20],
    [1, 100],
  ])('at %i fps each frame lasts %i centiseconds', async (fps, centiseconds) => {
    const { reader } = await encodeAndRead([red, blue], fps);
    expect(reader.frameInfo(0).delay).toBe(centiseconds);
    expect(reader.frameInfo(1).delay).toBe(centiseconds);
  });

  it('reproduces solid colors', async () => {
    const { reader } = await encodeAndRead([red, blue]);
    const pixels = new Uint8Array(8 * 6 * 4);
    reader.decodeAndBlitFrameRGBA(0, pixels);
    expect([...pixels.slice(0, 4)]).toEqual([255, 0, 0, 255]);
    reader.decodeAndBlitFrameRGBA(1, pixels);
    expect([...pixels.slice(0, 4)]).toEqual([0, 0, 255, 255]);
  });

  it('limits the palette to the requested number of colors', async () => {
    const gradient = gradientFrame(8, 6);
    const { reader } = await encodeAndRead([gradient], 10, 4);
    const pixels = new Uint8Array(8 * 6 * 4);
    reader.decodeAndBlitFrameRGBA(0, pixels);
    const distinct = new Set<string>();
    for (let i = 0; i < pixels.length; i += 4) distinct.add(pixels.slice(i, i + 3).join(','));
    expect(distinct.size).toBeLessThanOrEqual(4);
    expect(distinct.size).toBeGreaterThan(1);
  });

  it('accepts frames from an async source', async () => {
    async function* source() {
      yield red;
      yield blue;
    }
    const bytes = await encodeGif({ size: { width: 8, height: 6 }, frames: source(), fps: 10, colors: 16 });
    expect(new GifReader(bytes).numFrames()).toBe(2);
  });

  it('rejects frames whose size differs from the declared size', async () => {
    await expect(encodeAndRead([red, solidFrame(4, 4, [0, 0, 0])])).rejects.toThrow();
  });

  it('rejects frames whose pixel data does not match their dimensions', async () => {
    const broken: RasterFrame = { width: 8, height: 6, rgba: new Uint8ClampedArray(10) };
    await expect(encodeAndRead([broken])).rejects.toThrow();
  });

  it('rejects an empty frame list', async () => {
    await expect(encodeAndRead([])).rejects.toThrow();
  });
});
