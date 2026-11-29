import { describe, expect, it } from 'vitest';
import { fakeImageFile } from '../testing/fakes.ts';
import { decodeImage } from './decode.ts';

describe('decodeImage', () => {
  it('decodes an image and provides a thumbnail', async () => {
    const result = await decodeImage(fakeImageFile('a.png', { width: 640, height: 480 }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect([result.bitmap.width, result.bitmap.height]).toEqual([640, 480]);
    expect(result.thumbnailUrl).toMatch(/^blob:/);
  });

  it.each([
    [4000, 3000, 1280, 960],
    [3000, 4000, 960, 1280],
    [1280, 1280, 1280, 1280],
  ])('limits a %ix%i image to %ix%i', async (width, height, expectedWidth, expectedHeight) => {
    const result = await decodeImage(fakeImageFile('big.png', { width, height }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect([result.bitmap.width, result.bitmap.height]).toEqual([expectedWidth, expectedHeight]);
  });

  it('rejects files that are not images', async () => {
    const result = await decodeImage(new File(['hello'], 'notes.txt', { type: 'text/plain' }));
    expect(result).toEqual({ ok: false, reason: 'not-an-image' });
  });

  it('rejects images that cannot be decoded', async () => {
    const result = await decodeImage(new File(['garbage'], 'broken.png', { type: 'image/png' }));
    expect(result).toEqual({ ok: false, reason: 'decode-failed' });
  });
});
