/** Decoded images are kept no larger than this on their longer edge, which bounds memory. */
const WORKING_EDGE = 1280;

export type DecodeResult =
  | { ok: true; bitmap: ImageBitmap; thumbnailUrl: string }
  | { ok: false; reason: 'not-an-image' | 'decode-failed' };

/** Decodes an image file (honoring EXIF orientation) into a bitmap no larger than the working size. */
export async function decodeImage(file: File): Promise<DecodeResult> {
  if (!file.type.startsWith('image/')) return { ok: false, reason: 'not-an-image' };
  try {
    const full = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const longEdge = Math.max(full.width, full.height);
    if (longEdge <= WORKING_EDGE) return { ok: true, bitmap: full, thumbnailUrl: URL.createObjectURL(file) };

    const scale = WORKING_EDGE / longEdge;
    const bitmap = await createImageBitmap(full, {
      resizeWidth: Math.max(1, Math.round(full.width * scale)),
      resizeHeight: Math.max(1, Math.round(full.height * scale)),
      resizeQuality: 'high',
    });
    full.close();
    return { ok: true, bitmap, thumbnailUrl: URL.createObjectURL(file) };
  } catch {
    return { ok: false, reason: 'decode-failed' };
  }
}
