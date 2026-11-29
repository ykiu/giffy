import { parseSettings, type GifSettings } from '../core/settings.ts';

export interface FrameInit {
  id: number;
  bitmap: ImageBitmap;
}

/** Messages the page sends to the encoder worker. */
export type ToWorker =
  | { type: 'add'; frames: FrameInit[] }
  | { type: 'remove'; id: number }
  | { type: 'encode'; jobId: number; settings: GifSettings };

/** Messages the encoder worker sends back. */
export type FromWorker =
  | { type: 'result'; jobId: number; gif: Blob }
  | { type: 'failed'; jobId: number };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseInteger(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) throw new Error('Expected an integer');
  return value;
}

function parseFrameInit(value: unknown): FrameInit {
  if (!isRecord(value) || !(value['bitmap'] instanceof ImageBitmap)) throw new Error('Invalid frame');
  return { id: parseInteger(value['id']), bitmap: value['bitmap'] };
}

function parseGifSettings(value: unknown): GifSettings {
  if (!isRecord(value)) throw new Error('Invalid settings');
  return parseSettings({
    fps: String(value['fps']),
    maxEdge: String(value['maxEdge']),
    colors: String(value['colors']),
    order: String(value['order']),
  });
}

export function parseToWorker(data: unknown): ToWorker {
  if (!isRecord(data)) throw new Error('Invalid worker message');
  switch (data['type']) {
    case 'add': {
      const frames = data['frames'];
      if (!Array.isArray(frames)) throw new Error('Invalid frames');
      return { type: 'add', frames: frames.map(parseFrameInit) };
    }
    case 'remove':
      return { type: 'remove', id: parseInteger(data['id']) };
    case 'encode':
      return { type: 'encode', jobId: parseInteger(data['jobId']), settings: parseGifSettings(data['settings']) };
    default:
      throw new Error('Unknown worker message');
  }
}

export function parseFromWorker(data: unknown): FromWorker {
  if (!isRecord(data)) throw new Error('Invalid worker reply');
  switch (data['type']) {
    case 'result': {
      if (!(data['gif'] instanceof Blob)) throw new Error('Invalid GIF');
      return { type: 'result', jobId: parseInteger(data['jobId']), gif: data['gif'] };
    }
    case 'failed':
      return { type: 'failed', jobId: parseInteger(data['jobId']) };
    default:
      throw new Error('Unknown worker reply');
  }
}
