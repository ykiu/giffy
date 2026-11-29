import { describe, expect, it } from 'vitest';
import { fakeImageFile } from '../testing/fakes.ts';
import { parseFromWorker, parseToWorker } from './workerProtocol.ts';

const settings = { fps: 10, maxEdge: 480, colors: 128, order: 'forward' };

describe('parseToWorker', () => {
  it('accepts well-formed messages', async () => {
    const bitmap = await createImageBitmap(fakeImageFile('a.png'));
    expect(parseToWorker({ type: 'add', frames: [{ id: 1, bitmap }] })).toEqual({ type: 'add', frames: [{ id: 1, bitmap }] });
    expect(parseToWorker({ type: 'remove', id: 2 })).toEqual({ type: 'remove', id: 2 });
    expect(parseToWorker({ type: 'encode', jobId: 3, settings })).toEqual({ type: 'encode', jobId: 3, settings });
  });

  it('normalizes out-of-range settings instead of trusting them', () => {
    const parsed = parseToWorker({ type: 'encode', jobId: 1, settings: { ...settings, fps: 9000, order: 'sideways' } });
    expect(parsed).toEqual({ type: 'encode', jobId: 1, settings: { ...settings, fps: 30 } });
  });

  it.each([
    ['null', null],
    ['a string', 'encode'],
    ['an unknown type', { type: 'explode' }],
    ['a missing type', { jobId: 1 }],
    ['add without frames', { type: 'add' }],
    ['add with a frame that is not a bitmap', { type: 'add', frames: [{ id: 1, bitmap: {} }] }],
    ['remove with a fractional id', { type: 'remove', id: 1.5 }],
    ['remove with a string id', { type: 'remove', id: '1' }],
    ['encode without settings', { type: 'encode', jobId: 1 }],
    ['encode with a non-integer job', { type: 'encode', jobId: 'x', settings }],
  ])('rejects %s', (_name, message) => {
    expect(() => parseToWorker(message)).toThrow();
  });
});

describe('parseFromWorker', () => {
  it('accepts well-formed replies', () => {
    const gif = new Blob(['x']);
    expect(parseFromWorker({ type: 'result', jobId: 1, gif })).toEqual({ type: 'result', jobId: 1, gif });
    expect(parseFromWorker({ type: 'failed', jobId: 2 })).toEqual({ type: 'failed', jobId: 2 });
  });

  it.each([
    ['undefined', undefined],
    ['an unknown type', { type: 'maybe', jobId: 1 }],
    ['a result without a blob', { type: 'result', jobId: 1, gif: 'bytes' }],
    ['a failure without a job', { type: 'failed' }],
  ])('rejects %s', (_name, reply) => {
    expect(() => parseFromWorker(reply)).toThrow();
  });
});
