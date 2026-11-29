import { createEncoder } from '../platform/encoder.ts';
import type { FromWorker } from '../platform/workerProtocol.ts';

// Stand-ins for the browser APIs that happy-dom lacks. They behave like the real thing
// where it matters: a drawn bitmap really fills its target rectangle with pixels.

type Color = [number, number, number];

class FakeImageBitmap {
  constructor(
    readonly width: number,
    readonly height: number,
    readonly color: Color,
  ) {}
  close(): void {}
}

interface ImageSpec {
  width: number;
  height: number;
  color: Color;
}

const imageSpecs = new WeakMap<File, ImageSpec>();

/** A File that the fake `createImageBitmap` decodes into a solid-color bitmap of the given size. */
export function fakeImageFile(name: string, spec: Partial<ImageSpec> = {}): File {
  const file = new File(['pixels'], name, { type: 'image/png' });
  imageSpecs.set(file, { width: 400, height: 300, color: [200, 30, 30], ...spec });
  return file;
}

async function fakeCreateImageBitmap(
  source: File | FakeImageBitmap,
  options: { resizeWidth?: number; resizeHeight?: number } = {},
): Promise<FakeImageBitmap> {
  if (source instanceof FakeImageBitmap) {
    return new FakeImageBitmap(options.resizeWidth ?? source.width, options.resizeHeight ?? source.height, source.color);
  }
  const spec = imageSpecs.get(source);
  if (!spec) throw new Error('Cannot decode this file');
  return new FakeImageBitmap(spec.width, spec.height, spec.color);
}

class FakeContext {
  fillStyle = '#000';
  imageSmoothingQuality = 'low';
  readonly pixels: Uint8ClampedArray;

  constructor(
    private readonly width: number,
    private readonly height: number,
  ) {
    this.pixels = new Uint8ClampedArray(width * height * 4);
  }

  private fill(x: number, y: number, width: number, height: number, [r, g, b]: Color): void {
    for (let row = Math.max(0, Math.round(y)); row < Math.min(this.height, Math.round(y + height)); row++) {
      for (let column = Math.max(0, Math.round(x)); column < Math.min(this.width, Math.round(x + width)); column++) {
        const index = (row * this.width + column) * 4;
        this.pixels.set([r, g, b, 255], index);
      }
    }
  }

  fillRect(x: number, y: number, width: number, height: number): void {
    this.fill(x, y, width, height, this.fillStyle === '#fff' ? [255, 255, 255] : [0, 0, 0]);
  }

  drawImage(bitmap: FakeImageBitmap, x: number, y: number, width: number, height: number): void {
    this.fill(x, y, width, height, bitmap.color);
  }

  getImageData(): { data: Uint8ClampedArray } {
    return { data: this.pixels };
  }
}

class FakeOffscreenCanvas {
  private readonly context: FakeContext;
  constructor(width: number, height: number) {
    this.context = new FakeContext(width, height);
  }
  getContext(): FakeContext {
    return this.context;
  }
}

type Listener = (event: { data: unknown }) => void;

/** Runs the real encoder in-process, on the other side of an asynchronous message boundary. */
class FakeWorker {
  private readonly listeners: Listener[] = [];
  private terminated = false;
  private readonly handle = createEncoder((message: FromWorker) => this.deliver(message));

  addEventListener(_type: 'message', listener: Listener): void {
    this.listeners.push(listener);
  }

  postMessage(message: unknown): void {
    setTimeout(() => {
      if (!this.terminated) void this.handle(message);
    }, 0);
  }

  terminate(): void {
    this.terminated = true;
  }

  private deliver(message: FromWorker): void {
    setTimeout(() => {
      if (!this.terminated) this.listeners.forEach((listener) => listener({ data: message }));
    }, 0);
  }
}

const blobs = new Map<string, Blob>();
let blobCount = 0;

/** The Blob behind an object URL created while the fakes were installed. */
export function blobForUrl(url: string): Blob {
  const blob = blobs.get(url);
  if (!blob) throw new Error(`No blob for ${url}`);
  return blob;
}

export function installBrowserFakes(stub: (name: string, value: unknown) => void): void {
  stub('ImageBitmap', FakeImageBitmap);
  stub('createImageBitmap', fakeCreateImageBitmap);
  stub('OffscreenCanvas', FakeOffscreenCanvas);
  stub('Worker', FakeWorker);
}

export function fakeObjectUrls(): { create: (blob: Blob) => string; revoke: (url: string) => void } {
  return {
    create: (blob) => {
      const url = `blob:fake/${(blobCount += 1)}`;
      blobs.set(url, blob);
      return url;
    },
    revoke: (url) => void blobs.delete(url),
  };
}
