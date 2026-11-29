import { afterEach, describe, expect, it, vi } from 'vitest';
import { shareGif } from './share.ts';

const gif = new Blob(['GIF89a'], { type: 'image/gif' });

function setShare(canShare: unknown, share: unknown): void {
  Object.defineProperty(navigator, 'canShare', { value: canShare, configurable: true });
  Object.defineProperty(navigator, 'share', { value: share, configurable: true });
}

afterEach(() => {
  setShare(undefined, undefined);
});

describe('shareGif', () => {
  it('shares the GIF as a file when the browser can share files', async () => {
    const share = vi.fn<(data: ShareData) => Promise<void>>().mockResolvedValue(undefined);
    setShare(() => true, share);

    expect(await shareGif(gif)).toBe('shared');
    const file = share.mock.calls[0]?.[0].files?.[0];
    expect(file?.type).toBe('image/gif');
    expect(file?.name).toBe('giffy.gif');
  });

  it('reports a dismissed share sheet as cancelled', async () => {
    setShare(() => true, () => Promise.reject(new DOMException('dismissed', 'AbortError')));
    expect(await shareGif(gif)).toBe('cancelled');
  });

  it('does not hide other share failures', async () => {
    setShare(() => true, () => Promise.reject(new DOMException('denied', 'NotAllowedError')));
    await expect(shareGif(gif)).rejects.toThrow('denied');
  });

  it.each([
    ['has no share API', undefined],
    ['cannot share files', () => false],
  ])('downloads the file when the browser %s', async (_name, canShare) => {
    setShare(canShare, undefined);
    const clicked: { download: string; href: string }[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push({ download: this.download, href: this.href });
    });
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:download');

    expect(await shareGif(gif)).toBe('downloaded');
    expect(clicked).toEqual([{ download: 'giffy.gif', href: 'blob:download' }]);
  });
});
