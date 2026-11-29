import { encodeGif, type RasterFrame } from '../core/gif.ts';
import { orderFrames } from '../core/sequence.ts';
import type { GifSettings } from '../core/settings.ts';
import { fitSize, type Size } from '../core/size.ts';
import { rasterize } from './rasterize.ts';
import { parseToWorker, type FromWorker } from './workerProtocol.ts';

function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * The encoder's brain, free of worker globals so it can be driven from any host.
 * It owns the decoded images. Only the newest `encode` request is ever completed:
 * older jobs stop at the next frame boundary, where the worker can hear the newer request.
 */
export function createEncoder(post: (message: FromWorker) => void): (data: unknown) => Promise<void> {
  const bitmaps = new Map<number, ImageBitmap>();
  let latestJob = 0;

  async function* rasterized(
    jobId: number,
    images: ImageBitmap[],
    size: Size,
    settings: GifSettings,
  ): AsyncGenerator<RasterFrame> {
    for (const image of orderFrames(images, settings.order)) {
      await yieldToEventLoop();
      if (jobId !== latestJob) return;
      yield rasterize(image, size);
    }
  }

  async function encode(jobId: number, settings: GifSettings): Promise<void> {
    latestJob = jobId;
    const images = [...bitmaps.values()];
    const first = images[0];
    try {
      if (!first) throw new Error('No frames to encode');
      const size = fitSize(first, settings.maxEdge);
      const bytes = await encodeGif({
        size,
        frames: rasterized(jobId, images, size, settings),
        fps: settings.fps,
        colors: settings.colors,
      });
      if (jobId === latestJob) post({ type: 'result', jobId, gif: new Blob([bytes], { type: 'image/gif' }) });
    } catch {
      // A superseded job may fail on images that were removed meanwhile; nobody is waiting for it.
      if (jobId === latestJob) post({ type: 'failed', jobId });
    }
  }

  return async (data) => {
    const message = parseToWorker(data);
    switch (message.type) {
      case 'add':
        latestJob = 0; // the image set changed, so any running job is outdated
        for (const { id, bitmap } of message.frames) bitmaps.set(id, bitmap);
        return;
      case 'remove':
        latestJob = 0;
        bitmaps.get(message.id)?.close();
        bitmaps.delete(message.id);
        return;
      case 'encode':
        return encode(message.jobId, message.settings);
    }
  };
}
