// gifenc ships no types. This declares only the subset Giffy uses, with
// 'rgb565' / 'rgb444' formats, for which palettes are plain RGB triples.
declare module 'gifenc' {
  type Rgb = [number, number, number];
  type PaletteFormat = 'rgb565' | 'rgb444';

  export function quantize(
    rgba: Uint8Array | Uint8ClampedArray,
    maxColors: number,
    options?: { format?: PaletteFormat },
  ): Rgb[];

  export function applyPalette(
    rgba: Uint8Array | Uint8ClampedArray,
    palette: Rgb[],
    format?: PaletteFormat,
  ): Uint8Array;

  export function GIFEncoder(): {
    writeFrame(
      index: Uint8Array,
      width: number,
      height: number,
      options: { palette: Rgb[]; delay: number; repeat?: number },
    ): void;
    finish(): void;
    bytes(): Uint8Array<ArrayBuffer>;
  };
}
