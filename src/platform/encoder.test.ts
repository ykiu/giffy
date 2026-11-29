import { GifReader } from 'omggif';
import { describe, expect, it } from 'vitest';
import { fakeImageFile } from '../testing/fakes.ts';
import { createEncoder } from './encoder.ts';
import type { FromWorker } from './workerProtocol.ts';

const settings = { fps: 10, maxEdge: 480, colors: 64, order: 'forward' } as const;

async function setup(count: number) {
  const replies: FromWorker[] = [];
  const handle = createEncoder((reply) => replies.push(reply));
  const frames = await Promise.all(
    Array.from({ length: count }, async (_, index) => ({
      id: index + 1,
      bitmap: await createImageBitmap(fakeImageFile(`${index}.png`)),
    })),
  );
  await handle({ type: 'add', frames });
  return { replies, handle };
}

async function frameCount(reply: FromWorker | undefined): Promise<number> {
  if (reply?.type !== 'result') throw new Error('Expected a result');
  return new GifReader(new Uint8Array(await reply.gif.arrayBuffer())).numFrames();
}

describe('encoder', () => {
  it('encodes the images it was given', async () => {
    const { replies, handle } = await setup(3);
    await handle({ type: 'encode', jobId: 1, settings });
    expect(replies).toHaveLength(1);
    expect(replies[0]).toMatchObject({ type: 'result', jobId: 1 });
    expect(await frameCount(replies[0])).toBe(3);
  });

  it('completes only the newest of overlapping jobs', async () => {
    const { replies, handle } = await setup(3);
    const first = handle({ type: 'encode', jobId: 1, settings });
    const second = handle({ type: 'encode', jobId: 2, settings: { ...settings, order: 'pingpong' } });
    await Promise.all([first, second]);

    expect(replies).toHaveLength(1);
    expect(replies[0]).toMatchObject({ type: 'result', jobId: 2 });
    expect(await frameCount(replies[0])).toBe(4);
  });

  it('drops a running job when the images change', async () => {
    const { replies, handle } = await setup(3);
    const running = handle({ type: 'encode', jobId: 1, settings });
    await handle({ type: 'remove', id: 2 });
    await running;
    expect(replies).toEqual([]);

    await handle({ type: 'encode', jobId: 2, settings });
    expect(await frameCount(replies[0])).toBe(2);
  });

  it('reports a failure when there is nothing to encode', async () => {
    const { replies, handle } = await setup(0);
    await handle({ type: 'encode', jobId: 1, settings });
    expect(replies).toEqual([{ type: 'failed', jobId: 1 }]);
  });

  it('rejects malformed messages', async () => {
    const { handle } = await setup(1);
    await expect(handle({ type: 'nonsense' })).rejects.toThrow();
  });
});
