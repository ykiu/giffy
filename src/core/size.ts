export interface Size {
  width: number;
  height: number;
}

/** Scales `source` down so its longer edge is at most `maxEdge`. Never upscales. */
export function fitSize(source: Size, maxEdge: number): Size {
  const scale = Math.min(1, maxEdge / Math.max(source.width, source.height));
  return {
    width: Math.max(1, Math.round(source.width * scale)),
    height: Math.max(1, Math.round(source.height * scale)),
  };
}
