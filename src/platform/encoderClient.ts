import type { GifSettings } from '../core/settings.ts';
import { parseFromWorker, type FrameInit, type ToWorker } from './workerProtocol.ts';

export type EncodeOutcome = { kind: 'result'; gif: Blob } | { kind: 'failed' };

export interface EncoderClient {
  /** Hands decoded images over to the worker, which owns them from here on. */
  add(frames: FrameInit[]): void;
  remove(id: number): void;
  /** Starts encoding. Only the outcome of the most recent call is reported. */
  encode(settings: GifSettings): void;
  close(): void;
}

export function createEncoderClient(onOutcome: (outcome: EncodeOutcome) => void): EncoderClient {
  const worker = new Worker(new URL('./encoder.worker.ts', import.meta.url), { type: 'module' });
  let latestJob = 0;

  worker.addEventListener('message', (event) => {
    const reply = parseFromWorker(event.data);
    if (reply.jobId !== latestJob) return;
    onOutcome(reply.type === 'result' ? { kind: 'result', gif: reply.gif } : { kind: 'failed' });
  });

  // Changing the image set invalidates any running job, on both sides of the worker boundary.
  return {
    add: (frames) => {
      latestJob += 1;
      const message: ToWorker = { type: 'add', frames };
      worker.postMessage(message, frames.map((frame) => frame.bitmap));
    },
    remove: (id) => {
      latestJob += 1;
      const message: ToWorker = { type: 'remove', id };
      worker.postMessage(message);
    },
    encode: (settings) => {
      latestJob += 1;
      const message: ToWorker = { type: 'encode', jobId: latestJob, settings };
      worker.postMessage(message);
    },
    close: () => worker.terminate(),
  };
}
