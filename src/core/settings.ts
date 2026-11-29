export const ORDERS = ['forward', 'reverse', 'pingpong'] as const;
export type Order = (typeof ORDERS)[number];

export interface GifSettings {
  fps: number;
  maxEdge: number;
  colors: number;
  order: Order;
}

/** Control values as they come out of form inputs. */
export interface RawSettings {
  fps: string;
  maxEdge: string;
  colors: string;
  order: string;
}

export const MAX_FRAMES = 60;

export const SETTING_LIMITS = {
  fps: { min: 1, max: 30 },
  maxEdge: { min: 64, max: 1280 },
  colors: { min: 2, max: 256 },
} as const;

export const DEFAULT_RAW_SETTINGS: RawSettings = {
  fps: '10',
  maxEdge: '480',
  colors: '128',
  order: 'forward',
};

function parseInteger(raw: string, limits: { min: number; max: number }, fallback: number): number {
  const value = raw.trim() === '' ? Number.NaN : Math.round(Number(raw));
  if (!Number.isFinite(value)) return fallback;
  return Math.min(limits.max, Math.max(limits.min, value));
}

function parseOrder(raw: string): Order {
  return ORDERS.find((order) => order === raw) ?? 'forward';
}

/** Turns raw control values into valid settings. Never throws: bad input falls back to defaults. */
export function parseSettings(raw: RawSettings): GifSettings {
  return {
    fps: parseInteger(raw.fps, SETTING_LIMITS.fps, 10),
    maxEdge: parseInteger(raw.maxEdge, SETTING_LIMITS.maxEdge, 480),
    colors: parseInteger(raw.colors, SETTING_LIMITS.colors, 128),
    order: parseOrder(raw.order),
  };
}
