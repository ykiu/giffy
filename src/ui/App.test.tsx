import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GifReader } from 'omggif';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { blobForUrl, fakeImageFile } from '../testing/fakes.ts';
import { App } from './App.tsx';

async function readGif(img: HTMLElement): Promise<GifReader> {
  const url = img.getAttribute('src');
  if (!url) throw new Error('Preview has no source');
  return new GifReader(new Uint8Array(await blobForUrl(url).arrayBuffer()));
}

function chooseFiles(files: File[]): void {
  fireEvent.change(screen.getByTestId('file-input'), { target: { files } });
}

const previewImage = () => screen.findByRole('img', { name: 'Preview' });

function setSlider(label: string, value: number): void {
  fireEvent.change(screen.getByRole('slider', { name: label }), { target: { value: String(value) } });
}

const shareMock = vi.fn<(data: ShareData) => Promise<void>>();

function installShare(): void {
  shareMock.mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
  Object.defineProperty(navigator, 'share', { value: shareMock, configurable: true });
}

afterEach(() => {
  shareMock.mockReset();
});

describe('App', () => {
  it('starts empty, with nothing to share', () => {
    render(<App />);
    expect(screen.getByRole('button', { name: 'Add images' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Share' })).toHaveProperty('disabled', true);
  });

  it('previews a GIF made from the chosen images', async () => {
    render(<App />);
    chooseFiles([fakeImageFile('a.png'), fakeImageFile('b.png'), fakeImageFile('c.png')]);

    const gif = await readGif(await previewImage());
    expect(gif.numFrames()).toBe(3);
    expect([gif.width, gif.height]).toEqual([400, 300]);
    expect(screen.getByLabelText('Image count').textContent).toBe('3/60');
    expect(screen.getByRole('button', { name: 'Share' })).toHaveProperty('disabled', false);
  });

  it('skips files that are not images and says so', async () => {
    render(<App />);
    chooseFiles([fakeImageFile('a.png'), new File(['text'], 'notes.txt', { type: 'text/plain' })]);

    const gif = await readGif(await previewImage());
    expect(gif.numFrames()).toBe(1);
    expect(screen.getByRole('alert', { name: '1 images skipped' })).toBeTruthy();
  });

  it('applies setting changes to the preview', async () => {
    render(<App />);
    chooseFiles([fakeImageFile('a.png', { width: 1000, height: 500 }), fakeImageFile('b.png', { width: 1000, height: 500 })]);
    const before = await readGif(await previewImage());
    expect([before.width, before.height]).toEqual([480, 240]);
    expect(before.frameInfo(0).delay).toBe(10);

    setSlider('Size', 200);
    setSlider('Speed', 20);
    await waitFor(async () => {
      const gif = await readGif(await previewImage());
      expect([gif.width, gif.height]).toEqual([200, 100]);
      expect(gif.frameInfo(0).delay).toBe(5);
    });

    fireEvent.click(screen.getByRole('button', { name: 'reverse' }));
    expect(screen.getByRole('button', { name: 'reverse' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('plays ping-pong without repeating the turning frames', async () => {
    render(<App />);
    chooseFiles([fakeImageFile('a.png'), fakeImageFile('b.png'), fakeImageFile('c.png')]);
    await previewImage();

    fireEvent.click(screen.getByRole('button', { name: 'pingpong' }));
    await waitFor(async () => expect((await readGif(await previewImage())).numFrames()).toBe(4));
  });

  it('letterboxes images of different shapes on white', async () => {
    render(<App />);
    chooseFiles([
      fakeImageFile('wide.png', { width: 400, height: 200, color: [255, 0, 0] }),
      fakeImageFile('tall.png', { width: 200, height: 400, color: [0, 0, 255] }),
    ]);

    const gif = await readGif(await previewImage());
    expect([gif.width, gif.height]).toEqual([400, 200]);
    const pixels = new Uint8Array(gif.width * gif.height * 4);
    gif.decodeAndBlitFrameRGBA(1, pixels);
    expect([...pixels.slice(0, 3)]).toEqual([255, 255, 255]); // corner is padding
    const center = (100 * gif.width + 200) * 4;
    expect([...pixels.slice(center, center + 3)]).toEqual([0, 0, 255]);
  });

  it('removes an image and updates the preview', async () => {
    render(<App />);
    chooseFiles([fakeImageFile('a.png'), fakeImageFile('b.png'), fakeImageFile('c.png')]);
    await previewImage();

    fireEvent.click(screen.getByRole('button', { name: 'Remove b.png' }));
    await waitFor(async () => expect((await readGif(await previewImage())).numFrames()).toBe(2));
    expect(screen.getByLabelText('Image count').textContent).toBe('2/60');
  });

  it('returns to the empty state when the last image is removed', async () => {
    render(<App />);
    chooseFiles([fakeImageFile('a.png')]);
    await previewImage();

    fireEvent.click(screen.getByRole('button', { name: 'Remove a.png' }));
    await screen.findByRole('button', { name: 'Add images' });
    expect(screen.getByRole('button', { name: 'Share' })).toHaveProperty('disabled', true);
  });

  it('shares the GIF as a file', async () => {
    installShare();
    render(<App />);
    chooseFiles([fakeImageFile('a.png'), fakeImageFile('b.png')]);
    const shown = await readGif(await previewImage());

    fireEvent.click(screen.getByRole('button', { name: 'Share' }));
    await waitFor(() => expect(shareMock).toHaveBeenCalled());

    const files = shareMock.mock.calls[0]?.[0].files ?? [];
    expect(files).toHaveLength(1);
    expect(files[0]?.type).toBe('image/gif');
    expect(files[0]?.name).toBe('giffy.gif');
    const sharedFile = files[0];
    if (!sharedFile) throw new Error('Nothing was shared');
    const shared = new GifReader(new Uint8Array(await sharedFile.arrayBuffer()));
    expect(shared.numFrames()).toBe(shown.numFrames());
  });
});
